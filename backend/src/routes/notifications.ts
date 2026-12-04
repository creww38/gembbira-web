import { Router, type NextFunction, type Request, type Response } from "express";
import { env } from "../config";
import { getAdmin } from "../lib/supabaseAdmin";
import { list, ok } from "../lib/http";
import { ApiError, notFound } from "../middleware/error";
import { requireAuth, requireRole } from "../middleware/auth";
import { checkSchedules } from "../lib/notifications";

export const notificationsRouter = Router();

notificationsRouter.get("/notifications", async (req: Request, res: Response) => {
  const admin = getAdmin();
  const { data, error } = await admin
    .from("notifications")
    .select("id, user_id, title, message, is_read, created_at")
    .eq("user_id", req.user!.id)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new ApiError(400, error.message);
  const unread = (data ?? []).filter((n) => !n.is_read).length;
  list(res, data ?? [], { unread });
});

notificationsRouter.post(
  "/notifications/:id/read",
  async (req: Request, res: Response) => {
    const admin = getAdmin();
    const { data, error } = await admin
      .from("notifications")
      .update({ is_read: true })
      .eq("id", req.params.id)
      .eq("user_id", req.user!.id)
      .select("id, user_id, title, message, is_read, created_at")
      .single();
    if (error || !data) throw notFound("Notifikasi tidak ditemukan");
    ok(res, data);
  },
);

notificationsRouter.post(
  "/notifications/read-all",
  async (req: Request, res: Response) => {
    const admin = getAdmin();
    const { error } = await admin
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", req.user!.id)
      .eq("is_read", false);
    if (error) throw new ApiError(400, error.message);
    ok(res, { updated: true });
  },
);

/** Boleh diakses admin yang login, ATAU pemanggil cron tanpa token yang
 *  membawa header x-cron-secret yang cocok (bila CRON_SECRET diset). */
async function cronOrAdminAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (env.CRON_SECRET && req.headers["x-cron-secret"] === env.CRON_SECRET) {
    next();
    return;
  }
  await requireAuth(req, res, (err?: unknown) => {
    if (err) return next(err);
    requireRole("admin", "super_admin")(req, res, next);
  });
}

/** Router khusus check-schedules: auth sendiri (cron secret atau admin login).
 *  Dipasang di server di luar requireAuth global agar cron tanpa token bisa
 *  memanggilnya. */
export const checkSchedulesRouter = Router();

checkSchedulesRouter.post(
  "/notifications/check-schedules",
  cronOrAdminAuth,
  async (_req: Request, res: Response) => {
    const result = await checkSchedules(getAdmin());
    ok(res, result);
  },
);
