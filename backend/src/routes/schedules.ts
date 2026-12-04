import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { getAdmin } from "../lib/supabaseAdmin";
import { list, ok } from "../lib/http";
import { ApiError, badRequest, notFound } from "../middleware/error";
import { requireRole } from "../middleware/auth";
import { loadMaps, logActivity, targetName } from "../lib/helpers";

export const schedulesRouter = Router();

const scheduleSchema = z.object({
  activity_type: z.enum(["feeding", "watering", "cleaning", "egg_count", "weeding", "pest_monitoring"]),
  target_id: z.string().uuid("target_id tidak valid"),
  /** null = jadwal grup tanpa petugas tertentu (mis. Pramuka Jumat/Sabtu). */
  assigned_to: z.string().uuid("assigned_to tidak valid").nullable().optional(),
  scheduled_time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "scheduled_time harus format HH:MM"),
  recurrence: z.enum(["harian", "mingguan", "sekali"]).default("harian"),
  /** 1 = Senin .. 7 = Minggu (ISO). null = berlaku setiap hari. */
  weekday: z.number().int().min(1).max(7).nullable().optional(),
  notes: z.string().max(500).default(""),
  is_active: z.boolean().default(true),
});

const scheduleUpdateSchema = scheduleSchema.partial();

const selectCols =
  "id, activity_type, target_id, assigned_to, scheduled_time, recurrence, weekday, notes, is_active, created_at";

async function enrichSchedules(rows: Record<string, unknown>[]) {
  const admin = getAdmin();
  const maps = await loadMaps(admin);
  return rows.map((s) => ({
    id: s.id,
    activity_type: s.activity_type,
    target_id: s.target_id,
    target_name: targetName(
      maps,
      s.activity_type as string,
      s.target_id as string,
    ),
    assigned_to: s.assigned_to,
    assigned_name:
      s.assigned_to != null
        ? (maps.profiles.get(s.assigned_to as string)?.full_name ?? "")
        : "",
    scheduled_time: s.scheduled_time,
    recurrence: s.recurrence,
    weekday: s.weekday ?? null,
    notes: s.notes ?? "",
    is_active: s.is_active,
    created_at: s.created_at,
  }));
}

schedulesRouter.get("/schedules", async (req: Request, res: Response) => {
  const admin = getAdmin();
  const user = req.user!;
  let query = admin
    .from("activity_schedules")
    .select(selectCols)
    .order("scheduled_time", { ascending: true });
  if (user.role === "petugas") query = query.eq("assigned_to", user.id);
  const { data, error } = await query;
  if (error) throw new ApiError(400, error.message);
  list(res, await enrichSchedules((data ?? []) as Record<string, unknown>[]));
});

schedulesRouter.post(
  "/schedules",
  requireRole("admin", "super_admin"),
  async (req: Request, res: Response) => {
    const admin = getAdmin();
    const body = scheduleSchema.parse(req.body);
    const { data, error } = await admin
      .from("activity_schedules")
      .insert(body)
      .select(selectCols)
      .single();
    if (error || !data) {
      throw new ApiError(400, error?.message ?? "Gagal membuat jadwal");
    }
    await logActivity(
      admin,
      req.user!.id,
      "schedule.create",
      `${req.user!.full_name} membuat jadwal ${body.activity_type} pukul ${body.scheduled_time}`,
    );
    const [enriched] = await enrichSchedules([data as Record<string, unknown>]);
    ok(res, enriched, 201);
  },
);

schedulesRouter.put(
  "/schedules/:id",
  requireRole("admin", "super_admin"),
  async (req: Request, res: Response) => {
    const admin = getAdmin();
    const body = scheduleUpdateSchema.parse(req.body);
    if (Object.keys(body).length === 0) throw badRequest("Tidak ada data untuk diubah");
    const { data, error } = await admin
      .from("activity_schedules")
      .update(body)
      .eq("id", req.params.id)
      .select(selectCols)
      .single();
    if (error || !data) throw notFound("Jadwal tidak ditemukan");
    const [enriched] = await enrichSchedules([data as Record<string, unknown>]);
    ok(res, enriched);
  },
);

schedulesRouter.delete(
  "/schedules/:id",
  requireRole("admin", "super_admin"),
  async (req: Request, res: Response) => {
    const admin = getAdmin();
    const { error } = await admin
      .from("activity_schedules")
      .delete()
      .eq("id", req.params.id);
    if (error) throw new ApiError(400, error.message);
    await logActivity(admin, req.user!.id, "schedule.delete", `Jadwal ${req.params.id} dihapus`);
    ok(res, { deleted: true });
  },
);
