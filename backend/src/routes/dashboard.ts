import { Router, type Request, type Response } from "express";
import { getAdmin } from "../lib/supabaseAdmin";
import { ok } from "../lib/http";
import { isAdminRole } from "../middleware/auth";
import {
  addDays,
  jakartaDateOf,
  jakartaDayStartUTC,
  jakartaParts,
  jakartaWeekdayISO,
  jakartaWeekdayShort,
} from "../lib/time";

export const dashboardRouter = Router();

dashboardRouter.get("/dashboard/stats", async (req: Request, res: Response) => {
  const admin = getAdmin();
  const user = req.user!;
  const isAdmin = isAdminRole(user.role);
  const today = jakartaParts().date;
  const dayStart = jakartaDayStartUTC(today).toISOString();
  const dayEnd = jakartaDayStartUTC(addDays(today, 1)).toISOString();

  // Laporan hari ini (petugas: hanya milik sendiri).
  let todayQuery = admin
    .from("activity_reports")
    .select("id, schedule_id, activity_type, target_id, status, user_id, submitted_at")
    .gte("submitted_at", dayStart)
    .lt("submitted_at", dayEnd);
  if (!isAdmin) todayQuery = todayQuery.eq("user_id", user.id);
  const { data: todayReports } = await todayQuery;

  const reports = todayReports ?? [];
  const total = reports.length;
  const byType: Record<string, number> = {
    feeding: 0, watering: 0, cleaning: 0, egg_count: 0, weeding: 0, pest_monitoring: 0,
  };
  for (const r of reports) {
    if (r.activity_type in byType) byType[r.activity_type]++;
  }
  const feeding = byType.feeding;
  const watering = byType.watering;
  const other = total - feeding - watering;
  const done = reports.filter((r) => r.status === "approved").length;
  const pendingVerification = reports.filter(
    (r) => r.status === "pending_verification",
  ).length;

  // Jadwal aktif hari ini tanpa laporan (petugas: hanya jadwal sendiri).
  // Jadwal mingguan hanya dihitung di harinya (weekday null = setiap hari).
  let schedQuery = admin
    .from("activity_schedules")
    .select("id, activity_type, target_id, weekday")
    .eq("is_active", true);
  if (!isAdmin) schedQuery = schedQuery.eq("assigned_to", user.id);
  const { data: schedules } = await schedQuery;
  const todayWeekday = jakartaWeekdayISO(today);
  const notDone = (schedules ?? [])
    .filter((s) => s.weekday == null || s.weekday === todayWeekday)
    .filter((s) => {
    return !reports.some(
      (r) =>
        r.schedule_id === s.id ||
        (r.activity_type === s.activity_type && r.target_id === s.target_id),
    );
  }).length;

  // 7 hari terakhir (termasuk hari ini) berdasarkan tanggal Jakarta.
  const weekStart = jakartaDayStartUTC(addDays(today, -6)).toISOString();
  let weekQuery = admin
    .from("activity_reports")
    .select("activity_type, submitted_at")
    .gte("submitted_at", weekStart)
    .lt("submitted_at", dayEnd);
  if (!isAdmin) weekQuery = weekQuery.eq("user_id", user.id);
  const { data: weekReports } = await weekQuery;
  const weekly = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    const dayReports = (weekReports ?? []).filter(
      (r) => jakartaDateOf(r.submitted_at) === date,
    );
    return {
      date,
      label: jakartaWeekdayShort(date),
      feeding: dayReports.filter((r) => r.activity_type === "feeding").length,
      watering: dayReports.filter((r) => r.activity_type === "watering")
        .length,
      other: dayReports.filter(
        (r) => r.activity_type !== "feeding" && r.activity_type !== "watering",
      ).length,
    };
  });

  // Staf aktif (petugas dengan is_active true).
  const { count: activeStaff } = await admin
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "petugas")
    .eq("is_active", true);

  // Peringkat staf: total & disetujui sepanjang waktu (petugas: hanya diri sendiri).
  let allQuery = admin
    .from("activity_reports")
    .select("user_id, status")
    .limit(5000);
  if (!isAdmin) allQuery = allQuery.eq("user_id", user.id);
  const { data: allReports } = await allQuery;
  const byUser = new Map<string, { total: number; approved: number }>();
  for (const r of allReports ?? []) {
    const entry = byUser.get(r.user_id) ?? { total: 0, approved: 0 };
    entry.total++;
    if (r.status === "approved") entry.approved++;
    byUser.set(r.user_id, entry);
  }
  const { data: profiles } = await admin
    .from("profiles")
    .select("id, full_name")
    .in("id", [...byUser.keys()]);
  const nameById = new Map(
    (profiles ?? []).map((p) => [p.id as string, p.full_name as string]),
  );
  const topStaff = [...byUser.entries()]
    .map(([id, v]) => ({
      id,
      full_name: nameById.get(id) ?? "",
      total: v.total,
      approved: v.approved,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  ok(res, {
    today: {
      total,
      feeding,
      watering,
      other,
      byType,
      done,
      notDone,
      pendingVerification,
      activeStaff: activeStaff ?? 0,
    },
    weekly,
    topStaff,
  });
});
