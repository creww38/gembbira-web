import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { getAdmin } from "../lib/supabaseAdmin";
import { list, ok } from "../lib/http";
import { ApiError, badRequest, notFound } from "../middleware/error";
import { isAdminRole, requireRole } from "../middleware/auth";
import {
  activityLabel,
  loadMaps,
  logActivity,
  mapReport,
  photosForReports,
  targetName,
  type ReportRow,
} from "../lib/helpers";
import { notifyAdmins } from "../lib/notifications";
import { jakartaDateOf, jakartaParts } from "../lib/time";

export const reportsRouter = Router();

const activityTypeEnum = z.enum(["feeding", "watering", "cleaning", "egg_count", "weeding", "pest_monitoring"]);

/** Jumlah wajib untuk pakan & telur; air opsional; tugas lain tanpa jumlah. */
const QUANTITY_REQUIRED = ["feeding", "egg_count"] as const;

const createReportSchema = z
  .object({
    activity_type: activityTypeEnum,
    target_id: z.string().uuid("target_id tidak valid"),
    schedule_id: z.string().uuid().nullable().optional(),
    quantity: z.number().positive("quantity harus positif").nullable().optional(),
    unit: z.string().max(50).default(""),
    feed_type: z.string().max(100).optional(),
    plant_type: z.string().max(100).optional(),
    notes: z.string().max(500, "Catatan maksimal 500 karakter").default(""),
    performed_at: z.string().datetime("performed_at harus ISO datetime"),
    resubmission_of: z.string().uuid().nullable().optional(),
  })
  .superRefine((v, ctx) => {
    if ((QUANTITY_REQUIRED as readonly string[]).includes(v.activity_type) && v.quantity == null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["quantity"], message: "quantity wajib diisi untuk tugas ini" });
    }
    if (v.quantity != null && v.activity_type !== "feeding" && v.activity_type !== "watering" && v.activity_type !== "egg_count") {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["quantity"], message: "tugas ini tidak memakai quantity" });
    }
  });

function parseLimit(req: Request, def = 100): number {
  const n = Number(req.query.limit ?? def);
  if (!Number.isFinite(n) || n <= 0) return def;
  return Math.min(n, 500);
}

async function fetchEnrichedReports(
  // Postgrest query builder (thenable); sengaja `any` karena tipe generik
  // builder berubah di setiap rantai .eq/.limit.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  query: any,
) {
  const admin = getAdmin();
  const { data, error } = await query;
  if (error) throw new ApiError(400, error.message);
  const rows = (data ?? []) as ReportRow[];
  const maps = await loadMaps(admin);
  const photos = await photosForReports(
    admin,
    rows.map((r) => r.id),
  );
  return Promise.all(rows.map((r) => mapReport(admin, r, maps, photos)));
}

reportsRouter.get("/reports", async (req: Request, res: Response) => {
  const admin = getAdmin();
  const user = req.user!;
  const isAdmin = isAdminRole(user.role);

  let query = admin
    .from("activity_reports")
    .select(
      "id, schedule_id, activity_type, target_id, user_id, quantity, unit, feed_type, plant_type, notes, performed_at, submitted_at, status, created_at, resubmission_of",
    )
    .order("submitted_at", { ascending: false })
    .limit(parseLimit(req));

  if (typeof req.query.type === "string" && req.query.type) {
    query = query.eq("activity_type", req.query.type);
  }
  if (typeof req.query.status === "string" && req.query.status) {
    query = query.eq("status", req.query.status);
  }
  if (typeof req.query.from === "string" && req.query.from) {
    query = query.gte("submitted_at", req.query.from);
  }
  if (typeof req.query.to === "string" && req.query.to) {
    query = query.lte("submitted_at", req.query.to);
  }
  // Petugas dipaksa hanya melihat laporannya sendiri.
  if (!isAdmin) {
    query = query.eq("user_id", user.id);
  } else if (typeof req.query.user_id === "string" && req.query.user_id) {
    query = query.eq("user_id", req.query.user_id);
  }

  const data = await fetchEnrichedReports(query);
  list(res, data);
});

reportsRouter.post("/reports", async (req: Request, res: Response) => {
  const admin = getAdmin();
  const user = req.user!;
  const body = createReportSchema.parse(req.body);

  // Validasi resubmission: laporan lama harus milik pemanggil & berstatus rejected.
  if (body.resubmission_of) {
    const { data: old } = await admin
      .from("activity_reports")
      .select("id, user_id, status")
      .eq("id", body.resubmission_of)
      .single();
    if (!old || old.user_id !== user.id) {
      throw badRequest("Laporan asal resubmission tidak ditemukan");
    }
    if (old.status !== "rejected") {
      throw badRequest("Hanya laporan yang ditolak yang bisa diajukan ulang");
    }
  }

  const { data, error } = await admin
    .from("activity_reports")
    .insert({
      schedule_id: body.schedule_id ?? null,
      activity_type: body.activity_type,
      target_id: body.target_id,
      user_id: user.id,
      quantity: body.quantity ?? null,
      unit: body.unit,
      feed_type: body.feed_type ?? "",
      plant_type: body.plant_type ?? "",
      notes: body.notes,
      performed_at: body.performed_at,
      status: "pending_verification",
      resubmission_of: body.resubmission_of ?? null,
    })
    .select(
      "id, schedule_id, activity_type, target_id, user_id, quantity, unit, feed_type, plant_type, notes, performed_at, submitted_at, status, created_at, resubmission_of",
    )
    .single();
  if (error || !data) throw new ApiError(400, error?.message ?? "Gagal membuat laporan");

  const maps = await loadMaps(admin);
  const enriched = await mapReport(
    admin,
    data as ReportRow,
    maps,
    new Map(),
  );

  await notifyAdmins(
    admin,
    "Laporan baru menunggu verifikasi",
    `${user.full_name} mengirim laporan ${activityLabel(body.activity_type)} untuk ${targetName(maps, body.activity_type, body.target_id)}.`,
  );
  await logActivity(
    admin,
    user.id,
    "report.create",
    `${user.full_name} membuat laporan ${body.activity_type}`,
  );

  ok(res, enriched, 201);
});

const verifySchema = z.object({
  status: z.enum(["approved", "rejected"]),
  notes: z.string().max(500).default(""),
});

reportsRouter.post(
  "/reports/:id/verify",
  requireRole("admin", "super_admin"),
  async (req: Request, res: Response) => {
    const admin = getAdmin();
    const user = req.user!;
    const body = verifySchema.parse(req.body);
    if (body.status === "rejected" && !body.notes.trim()) {
      throw badRequest("Catatan wajib diisi saat menolak laporan");
    }

    const { data: report, error: reportError } = await admin
      .from("activity_reports")
      .select(
        "id, schedule_id, activity_type, target_id, user_id, quantity, unit, feed_type, plant_type, notes, performed_at, submitted_at, status, created_at, resubmission_of",
      )
      .eq("id", req.params.id)
      .single();
    if (reportError || !report) throw notFound("Laporan tidak ditemukan");
    if (report.status !== "pending_verification") {
      throw badRequest("Laporan sudah diverifikasi sebelumnya");
    }

    const { data: verification, error: verError } = await admin
      .from("activity_verifications")
      .insert({
        report_id: report.id,
        verifier_id: user.id,
        status: body.status,
        notes: body.notes,
      })
      .select("id, report_id, verifier_id, status, notes, verified_at")
      .single();
    if (verError || !verification) {
      throw new ApiError(400, verError?.message ?? "Gagal menyimpan verifikasi");
    }

    const { data: updated } = await admin
      .from("activity_reports")
      .update({ status: body.status })
      .eq("id", report.id)
      .select(
        "id, schedule_id, activity_type, target_id, user_id, quantity, unit, feed_type, plant_type, notes, performed_at, submitted_at, status, created_at, resubmission_of",
      )
      .single();

    const maps = await loadMaps(admin);
    const photos = await photosForReports(admin, [report.id]);
    const enriched = await mapReport(
      admin,
      (updated ?? report) as ReportRow,
      maps,
      photos,
    );

    await admin.from("notifications").insert({
      user_id: report.user_id,
      title:
        body.status === "approved" ? "Laporan disetujui" : "Laporan ditolak",
      message:
        body.status === "approved"
          ? `Laporan Anda untuk ${targetName(maps, report.activity_type, report.target_id)} telah disetujui.`
          : `Laporan Anda untuk ${targetName(maps, report.activity_type, report.target_id)} ditolak${body.notes ? `: ${body.notes}` : "."}`,
    });

    await logActivity(
      admin,
      user.id,
      "report.verify",
      `${user.full_name} ${body.status === "approved" ? "menyetujui" : "menolak"} laporan ${maps.profiles.get(report.user_id)?.full_name ?? ""}`,
    );

    ok(res, {
      report: enriched,
      verification: {
        id: verification.id,
        report_id: verification.report_id,
        verifier_id: verification.verifier_id,
        verifier_name: user.full_name,
        status: verification.status,
        notes: verification.notes,
        verified_at: verification.verified_at,
      },
    });
  },
);

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

reportsRouter.get("/reports/export.csv", async (req: Request, res: Response) => {
  const admin = getAdmin();
  const user = req.user!;
  const isAdmin = isAdminRole(user.role);

  let query = admin
    .from("activity_reports")
    .select(
      "id, activity_type, target_id, user_id, quantity, unit, notes, performed_at, status",
    )
    .order("submitted_at", { ascending: false })
    .limit(1000);
  if (typeof req.query.type === "string" && req.query.type) {
    query = query.eq("activity_type", req.query.type);
  }
  if (typeof req.query.from === "string" && req.query.from) {
    query = query.gte("submitted_at", req.query.from);
  }
  if (typeof req.query.to === "string" && req.query.to) {
    query = query.lte("submitted_at", req.query.to);
  }
  if (!isAdmin) query = query.eq("user_id", user.id);

  const { data, error } = await query;
  if (error) throw new ApiError(400, error.message);

  const maps = await loadMaps(admin);
  const statusLabel: Record<string, string> = {
    scheduled: "Terjadwal",
    completed: "Selesai",
    pending_verification: "Menunggu Verifikasi",
    approved: "Disetujui",
    rejected: "Ditolak",
    overdue: "Terlewat",
  };
  const header = "tanggal,aktivitas,target,petugas,jumlah,status,catatan";
  const lines = (data ?? []).map((r) => {
    const jumlah =
      r.quantity !== null && r.quantity !== undefined
        ? `${r.quantity} ${r.unit ?? ""}`.trim()
        : "";
    return [
      jakartaDateOf(r.performed_at),
      activityLabel(r.activity_type),
      targetName(maps, r.activity_type, r.target_id),
      maps.profiles.get(r.user_id)?.full_name ?? "",
      jumlah,
      statusLabel[r.status] ?? r.status,
      r.notes ?? "",
    ]
      .map((v) => csvEscape(String(v)))
      .join(",");
  });
  const csv = [header, ...lines].join("\n");
  const today = jakartaParts().date;
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="gembbira-laporan-${today}.csv"`,
  );
  res.send(csv);
});
