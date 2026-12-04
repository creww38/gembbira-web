import { Router, type Request, type Response } from "express";
import multer from "multer";
import { z } from "zod";
import { getAdmin, PHOTOS_BUCKET } from "../lib/supabaseAdmin";
import { list, ok } from "../lib/http";
import { ApiError, badRequest, notFound } from "../middleware/error";
import { isAdminRole } from "../middleware/auth";
import {
  loadMaps,
  mapPhoto,
  targetName,
  type PhotoRow,
} from "../lib/helpers";
import { jakartaDateOf } from "../lib/time";

export const photosRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new ApiError(400, "Hanya file gambar yang diizinkan"));
  },
});

/** Ambil laporan & pastikan pemanggil berhak (pemilik laporan atau admin). */
async function requireReportAccess(
  reportId: string,
  user: { id: string; role: import("../middleware/auth").Role },
) {
  const admin = getAdmin();
  const { data: report, error } = await admin
    .from("activity_reports")
    .select("id, user_id")
    .eq("id", reportId)
    .single();
  if (error || !report) throw notFound("Laporan tidak ditemukan");
  if (!isAdminRole(user.role) && report.user_id !== user.id) {
    throw new ApiError(403, "Akses ditolak");
  }
  return report;
}

photosRouter.get("/photos", async (req: Request, res: Response) => {
  const admin = getAdmin();
  const user = req.user!;
  const isAdmin = isAdminRole(user.role);
  const limit = Math.min(
    Math.max(Number(req.query.limit ?? 100) || 100, 1),
    500,
  );

  const { data: photos, error } = await admin
    .from("activity_photos")
    .select(
      "id, report_id, storage_path, original_filename, exif_taken_at, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new ApiError(400, error.message);

  const reportIds = [...new Set((photos ?? []).map((p) => p.report_id))];
  const { data: reports } = await admin
    .from("activity_reports")
    .select(
      "id, activity_type, target_id, user_id, quantity, unit, notes, performed_at, submitted_at, status",
    )
    .in("id", reportIds);
  const reportById = new Map((reports ?? []).map((r) => [r.id as string, r]));
  const maps = await loadMaps(admin);

  const typeFilter =
    typeof req.query.type === "string" ? req.query.type : "";
  const userFilter =
    typeof req.query.user_id === "string" ? req.query.user_id : "";
  const dateFilter = typeof req.query.date === "string" ? req.query.date : "";

  const result: Record<string, unknown>[] = [];
  for (const p of (photos ?? []) as PhotoRow[]) {
    const r = reportById.get(p.report_id);
    if (!r) continue;
    if (!isAdmin && r.user_id !== user.id) continue;
    if (isAdmin && userFilter && r.user_id !== userFilter) continue;
    if (typeFilter && r.activity_type !== typeFilter) continue;
    if (
      dateFilter &&
      jakartaDateOf(p.exif_taken_at ?? p.created_at) !== dateFilter
    ) {
      continue;
    }
    result.push({
      ...(await mapPhoto(admin, p)),
      report: {
        activity_type: r.activity_type,
        target_id: r.target_id,
        target_name: targetName(maps, r.activity_type, r.target_id),
        user_id: r.user_id,
        user_name: maps.profiles.get(r.user_id)?.full_name ?? "",
        quantity: r.quantity,
        unit: r.unit,
        notes: r.notes,
        performed_at: r.performed_at,
        submitted_at: r.submitted_at,
        status: r.status,
      },
    });
  }
  list(res, result);
});

const uploadUrlSchema = z.object({
  report_id: z.string().uuid("report_id tidak valid"),
  filename: z.string().trim().min(1, "filename wajib diisi").max(200),
  content_type: z.string().default("image/jpeg"),
});

photosRouter.post("/photos/upload-url", async (req: Request, res: Response) => {
  const admin = getAdmin();
  const body = uploadUrlSchema.parse(req.body);
  await requireReportAccess(body.report_id, req.user!);

  const safeName = body.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${body.report_id}/${Date.now()}-${safeName}`;
  const { data, error } = await admin.storage
    .from(PHOTOS_BUCKET)
    .createSignedUploadUrl(path);
  if (error || !data) {
    throw new ApiError(400, error?.message ?? "Gagal membuat signed upload URL");
  }
  ok(res, { path: data.path, signedUrl: data.signedUrl, token: data.token });
});

photosRouter.post(
  "/photos/upload",
  upload.single("photo"),
  async (req: Request, res: Response) => {
    const admin = getAdmin();
    const body = z
      .object({
        report_id: z.string().uuid("report_id tidak valid"),
        taken_at: z.string().datetime().optional(),
      })
      .parse(req.body);
    if (!req.file) throw badRequest("File foto (field 'photo') wajib diisi");

    await requireReportAccess(body.report_id, req.user!);

    const safeName = req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${body.report_id}/${Date.now()}-${safeName}`;
    const { error: uploadError } = await admin.storage
      .from(PHOTOS_BUCKET)
      .upload(path, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false,
      });
    if (uploadError) {
      throw new ApiError(400, uploadError.message);
    }

    const { data, error } = await admin
      .from("activity_photos")
      .insert({
        report_id: body.report_id,
        storage_path: path,
        original_filename: req.file.originalname,
        exif_taken_at: body.taken_at ?? null,
      })
      .select(
        "id, report_id, storage_path, original_filename, exif_taken_at, created_at",
      )
      .single();
    if (error || !data) {
      throw new ApiError(400, error?.message ?? "Gagal menyimpan foto");
    }
    ok(res, await mapPhoto(admin, data as PhotoRow), 201);
  },
);

const registerSchema = z.object({
  report_id: z.string().uuid("report_id tidak valid"),
  storage_path: z.string().trim().min(1, "storage_path wajib diisi"),
  original_filename: z.string().max(200).default(""),
  taken_at: z.string().datetime().optional(),
});

photosRouter.post("/photos", async (req: Request, res: Response) => {
  const admin = getAdmin();
  const body = registerSchema.parse(req.body);
  await requireReportAccess(body.report_id, req.user!);

  const { data, error } = await admin
    .from("activity_photos")
    .insert({
      report_id: body.report_id,
      storage_path: body.storage_path,
      original_filename: body.original_filename,
      exif_taken_at: body.taken_at ?? null,
    })
    .select(
      "id, report_id, storage_path, original_filename, exif_taken_at, created_at",
    )
    .single();
  if (error || !data) {
    throw new ApiError(400, error?.message ?? "Gagal menyimpan foto");
  }
  ok(res, await mapPhoto(admin, data as PhotoRow), 201);
});
