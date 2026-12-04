import type { SupabaseClient } from "@supabase/supabase-js";
import { activityLabel } from "./helpers";
import {
  addDays,
  jakartaDayStartUTC,
  jakartaParts,
  jakartaWeekdayISO,
  timeToMinutes,
} from "./time";

async function createNotification(
  admin: SupabaseClient,
  userId: string,
  title: string,
  message: string,
): Promise<void> {
  await admin
    .from("notifications")
    .insert({ user_id: userId, title, message });
}

/** Kirim satu notifikasi ke semua admin & super_admin. */
export async function notifyAdmins(
  admin: SupabaseClient,
  title: string,
  message: string,
): Promise<void> {
  const { data } = await admin
    .from("profiles")
    .select("id")
    .in("role", ["admin", "super_admin"]);
  for (const p of data ?? []) {
    await createNotification(admin, p.id, title, message);
  }
}

export interface CheckSchedulesResult {
  created: number;
  overdue: number;
}

/** Periksa jadwal aktif hari ini (Asia/Jakarta):
 *  - jadwal yang jatuh tempo dalam 60 menit ke depan dan belum ada laporan
 *    hari ini -> "Jadwal segera"
 *  - jadwal yang sudah lewat >30 menit dan belum ada laporan hari ini
 *    -> "Jadwal terlewat"
 *  Deduplikasi: satu notifikasi per judul + pengguna + hari. */
export async function checkSchedules(
  admin: SupabaseClient,
): Promise<CheckSchedulesResult> {
  const now = jakartaParts();
  const today = now.date;
  const nowMinutes = now.hour * 60 + now.minute;
  const dayStart = jakartaDayStartUTC(today).toISOString();
  const dayEnd = jakartaDayStartUTC(addDays(today, 1)).toISOString();

  const { data: schedules } = await admin
    .from("activity_schedules")
    .select("id, activity_type, target_id, assigned_to, scheduled_time, weekday")
    .eq("is_active", true)
    .not("assigned_to", "is", null);

  const { data: reportsToday } = await admin
    .from("activity_reports")
    .select("schedule_id, activity_type, target_id")
    .gte("submitted_at", dayStart)
    .lt("submitted_at", dayEnd);

  const { data: todaysNotifications } = await admin
    .from("notifications")
    .select("user_id, title")
    .gte("created_at", dayStart)
    .lt("created_at", dayEnd);

  const notified = new Set(
    (todaysNotifications ?? []).map((n) => `${n.user_id}|${n.title}`),
  );

  const hasReportToday = (s: {
    id: string;
    activity_type: string;
    target_id: string;
  }): boolean =>
    (reportsToday ?? []).some(
      (r) =>
        (r.schedule_id && r.schedule_id === s.id) ||
        (r.activity_type === s.activity_type && r.target_id === s.target_id),
    );

  let created = 0;
  let overdue = 0;

  for (const s of schedules ?? []) {
    if (!s.assigned_to) continue;
    // Jadwal mingguan hanya berlaku di harinya (weekday null = setiap hari).
    if (s.weekday != null && s.weekday !== jakartaWeekdayISO(today)) continue;
    if (hasReportToday(s)) continue;

    const schedMinutes = timeToMinutes(s.scheduled_time);
    const diff = schedMinutes - nowMinutes; // >0: belum waktunya; <0: sudah lewat

    if (diff >= 0 && diff <= 60) {
      const title = "Jadwal segera";
      const key = `${s.assigned_to}|${title}`;
      if (notified.has(key)) continue;
      await createNotification(
        admin,
        s.assigned_to,
        title,
        `Jadwal ${activityLabel(s.activity_type)} pukul ${s.scheduled_time} WIB akan segera tiba.`,
      );
      notified.add(key);
      created++;
    } else if (diff < 0 && -diff > 30) {
      const title = "Jadwal terlewat";
      const key = `${s.assigned_to}|${title}`;
      if (notified.has(key)) continue;
      await createNotification(
        admin,
        s.assigned_to,
        title,
        `Jadwal ${activityLabel(s.activity_type)} pukul ${s.scheduled_time} WIB hari ini belum dilaporkan.`,
      );
      notified.add(key);
      created++;
      overdue++;
    }
  }

  return { created, overdue };
}
