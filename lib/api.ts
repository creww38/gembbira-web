/**
 * GEMBBIRA v3.0 — Supabase-only.
 *
 * Frontend memanggil Supabase LANGSUNG (PostgREST + Auth + Storage) lewat
 * supabase-js. TIDAK ADA lagi backend Express / /api/v1 — jadi tidak ada
 * lagi token yang perlu diverifikasi backend lain. Keamanan dijaga oleh
 * Row Level Security (RLS) di database (lihat supabase/migrations/
 * 0004_supabase_only.sql): petugas hanya melihat datanya sendiri, hanya
 * admin yang bisa verifikasi, dan seterusnya.
 *
 * Nama + signature fungsi yang diekspor dipertahankan dari v2.x agar
 * page.tsx tidak perlu ditulis ulang. Parameter `token` dipertahankan di
 * signature (halaman masih mengopernya) tapi tidak lagi dipakai untuk
 * autentikasi — sesi Supabase di browser yang dipakai.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseBrowser } from "./supabase";
import { supabaseUrl } from "./config";
import { isValidTheme } from "./quests";
import { addDays, jakartaDateOf, jakartaDayStartUTC, jakartaParts, jakartaWeekdayISO, jakartaWeekdayShort } from "./time";
import {
  ACTIVITY_LABEL,
  STATUS_LABEL,
  type ActivityLog,
  type ActivityReport,
  type ActivitySchedule,
  type ActivityType,
  type ActivityVerification,
  type AppNotification,
  type Coop,
  type FarmPlot,
  type Profile,
  type UserAchievement,
} from "./types";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

export interface DashboardStats {
  today: {
    total: number;
    feeding: number;
    watering: number;
    /** Laporan hari ini di luar pakan & siram (bersihkan kotoran, telur, rumput, hama). */
    other: number;
    /** Jumlah laporan hari ini per jenis tugas (6 tugas piket). */
    byType: Record<ActivityType, number>;
    done: number;
    notDone: number;
    pendingVerification: number;
    activeStaff: number;
  };
  weekly: { date: string; label: string; feeding: number; watering: number; other: number }[];
  topStaff: { id: string; full_name: string; total: number; approved: number }[];
}

export interface PhotoWithReport {
  id: string;
  report_id: string;
  storage_path: string;
  original_filename: string;
  url: string;
  taken_at?: string | null;
  created_at: string;
  report: {
    activity_type: ActivityType;
    target_id: string;
    target_name: string;
    user_id: string;
    user_name: string;
    quantity: number | null;
    unit: string;
    notes: string;
    performed_at: string;
    submitted_at: string;
    status: string;
  };
}

export interface VerificationItem extends ActivityVerification {
  report_summary?: {
    activity_type: ActivityType;
    target_name: string;
    user_name: string;
  };
}

export interface HealthStatus {
  status: string;
  time?: string;
  supabaseConfigured?: boolean;
}

const PHOTOS_BUCKET = "activity-documentation";
const AVATARS_BUCKET = "avatars";
const PLOT_PHOTOS_BUCKET = "plot-photos";
const PROFILE_COLS = "id, full_name, email, role, is_active, created_at, avatar_url, theme";
const ACTIVITY_TYPES: ActivityType[] = ["feeding", "watering", "cleaning", "egg_count", "weeding", "pest_monitoring", "growth_measurement"];
const CHICKEN_TASKS = new Set<string>(["feeding", "cleaning", "egg_count"]);
const QUANTITY_REQUIRED = new Set<string>(["feeding", "egg_count", "growth_measurement"]);

function sbOrThrow(): SupabaseClient {
  const sb = getSupabaseBrowser();
  if (!sb) {
    throw new ApiError(
      0,
      "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }
  return sb;
}

/** Pesan error PostgREST -> ApiError (RLS ditolak = 403). */
function toApiError(e: unknown, fallback = "Permintaan gagal."): ApiError {
  if (e instanceof ApiError) return e;
  const msg =
    (e as { message?: string } | null)?.message ??
    (typeof e === "string" ? e : "") ??
    "";
  if (/row-level security/i.test(msg)) {
    return new ApiError(403, "Akses ditolak (kebijakan keamanan Supabase).");
  }
  return new ApiError(400, msg || fallback);
}

async function currentUserId(sb: SupabaseClient): Promise<string> {
  const { data, error } = await sb.auth.getUser();
  if (error || !data.user) throw new ApiError(401, "Belum login. Silakan masuk kembali.");
  return data.user.id;
}

function isAdminRole(role: string | undefined): boolean {
  return role === "admin" || role === "super_admin";
}

// --- Peta pembantu (nama kandang/lahan/pengguna) ---

interface TargetMaps {
  coops: Map<string, string>;
  plots: Map<string, string>;
  profiles: Map<string, { full_name: string; email: string }>;
}

async function loadMaps(sb: SupabaseClient): Promise<TargetMaps> {
  const [coops, plots, profiles] = await Promise.all([
    sb.from("coops").select("id, name"),
    sb.from("farm_plots").select("id, name"),
    sb.from("profiles").select("id, full_name, email"),
  ]);
  const maps: TargetMaps = { coops: new Map(), plots: new Map(), profiles: new Map() };
  for (const c of coops.data ?? []) maps.coops.set(c.id as string, c.name as string);
  for (const p of plots.data ?? []) maps.plots.set(p.id as string, p.name as string);
  for (const p of profiles.data ?? []) {
    maps.profiles.set(p.id as string, { full_name: p.full_name as string, email: p.email as string });
  }
  return maps;
}

function targetName(maps: TargetMaps, activityType: string, targetId: string): string {
  if (CHICKEN_TASKS.has(activityType)) return maps.coops.get(targetId) ?? "";
  return maps.plots.get(targetId) ?? "";
}

function activityLabel(activityType: string): string {
  return ACTIVITY_LABEL[activityType as ActivityType] ?? activityType;
}

// --- Foto ---

interface PhotoRow {
  id: string;
  report_id: string;
  storage_path: string;
  original_filename: string;
  exif_taken_at?: string | null;
  created_at: string;
}

async function signedPhotoUrl(sb: SupabaseClient, storagePath: string): Promise<string> {
  const { data } = await sb.storage.from(PHOTOS_BUCKET).createSignedUrl(storagePath, 3600);
  return data?.signedUrl ?? "";
}

async function mapPhoto(
  sb: SupabaseClient,
  row: PhotoRow,
): Promise<{ id: string; report_id: string; storage_path: string; original_filename: string; url: string; taken_at: string | null; created_at: string }> {
  return {
    id: row.id,
    report_id: row.report_id,
    storage_path: row.storage_path,
    original_filename: row.original_filename,
    url: await signedPhotoUrl(sb, row.storage_path),
    taken_at: row.exif_taken_at ?? null,
    created_at: row.created_at,
  };
}

async function photosForReports(sb: SupabaseClient, reportIds: string[]): Promise<Map<string, PhotoRow[]>> {
  const map = new Map<string, PhotoRow[]>();
  if (reportIds.length === 0) return map;
  const { data } = await sb
    .from("activity_photos")
    .select("id, report_id, storage_path, original_filename, exif_taken_at, created_at")
    .in("report_id", reportIds)
    .order("created_at", { ascending: true });
  for (const p of (data ?? []) as PhotoRow[]) {
    const arr = map.get(p.report_id) ?? [];
    arr.push(p);
    map.set(p.report_id, arr);
  }
  return map;
}

type ReportRow = {
  id: string;
  schedule_id?: string | null;
  activity_type: string;
  target_id: string;
  user_id: string;
  quantity: number | null;
  unit: string;
  leaf_count?: number | null;
  feed_type?: string | null;
  plant_type?: string | null;
  notes: string;
  performed_at: string;
  submitted_at: string;
  status: string;
  created_at: string;
  resubmission_of?: string | null;
};

async function mapReport(
  sb: SupabaseClient,
  row: ReportRow,
  maps: TargetMaps,
  photosByReport: Map<string, PhotoRow[]>,
): Promise<ActivityReport> {
  const photos = photosByReport.get(row.id) ?? [];
  return {
    id: row.id,
    schedule_id: row.schedule_id ?? null,
    activity_type: row.activity_type as ActivityType,
    target_id: row.target_id,
    target_name: targetName(maps, row.activity_type, row.target_id),
    user_id: row.user_id,
    user_name: maps.profiles.get(row.user_id)?.full_name ?? "",
    quantity: row.quantity,
    unit: row.unit,
    leaf_count: row.leaf_count ?? null,
    feed_type: row.feed_type ?? "",
    plant_type: row.plant_type ?? "",
    notes: row.notes,
    performed_at: row.performed_at,
    submitted_at: row.submitted_at,
    status: row.status as ActivityReport["status"],
    created_at: row.created_at,
    photos: await Promise.all(photos.map((p) => mapPhoto(sb, p))),
    resubmission_of: row.resubmission_of ?? null,
  };
}

// --- Notifikasi & log (best effort: kegagalan tidak menggagalkan aksi utama) ---

async function notifyAdmins(sb: SupabaseClient, title: string, message: string): Promise<void> {
  try {
    const { data } = await sb.from("profiles").select("id").in("role", ["admin", "super_admin"]);
    if (!data?.length) return;
    await sb.from("notifications").insert(data.map((p) => ({ user_id: p.id, title, message })));
  } catch {
    /* notifikasi gagal terkirim — aksi utama tetap berhasil */
  }
}

async function notifyUser(sb: SupabaseClient, userId: string, title: string, message: string): Promise<void> {
  try {
    await sb.from("notifications").insert({ user_id: userId, title, message });
  } catch {
    /* best effort */
  }
}

async function logActivity(sb: SupabaseClient, userId: string | null, action: string, description: string): Promise<void> {
  try {
    await sb.from("activity_logs").insert({ user_id: userId, action, description });
  } catch {
    /* best effort */
  }
}

// --- Profil & kesehatan ---
export async function getHealth(): Promise<HealthStatus> {
  const sb = sbOrThrow();
  try {
    const { error } = await sb.from("profiles").select("id", { count: "exact", head: true }).limit(1);
    if (error) throw new Error(error.message);
    return { status: "ok", time: new Date().toISOString(), supabaseConfigured: true };
  } catch {
    throw new ApiError(0, "Tidak dapat terhubung ke Supabase.");
  }
}

export async function getMe(_token: string | null): Promise<Profile> {
  const sb = sbOrThrow();
  const uid = await currentUserId(sb);
  const { data, error } = await sb
    .from("profiles")
    .select(PROFILE_COLS)
    .eq("id", uid)
    .single();
  if (!error && data) return data as Profile;
  // Fallback: migrasi 0007 belum dijalankan (kolom avatar_url/theme belum
  // ada) — login & dashboard tetap jalan, fitur baru menunggu migrasi.
  const { data: legacy, error: legacyError } = await sb
    .from("profiles")
    .select("id, full_name, email, role, is_active, created_at")
    .eq("id", uid)
    .single();
  if (legacyError || !legacy) throw new ApiError(404, "Profil belum dibuat — hubungi admin");
  return legacy as Profile;
}

export async function updateMe(
  _token: string | null,
  body: { full_name?: string; avatar_url?: string | null; theme?: string },
): Promise<Profile> {
  const sb = sbOrThrow();
  const uid = await currentUserId(sb);
  const patch: Record<string, unknown> = {};
  if (body.full_name !== undefined) {
    const name = body.full_name?.trim() ?? "";
    if (!name) throw new ApiError(400, "Nama lengkap wajib diisi");
    if (name.length > 100) throw new ApiError(400, "Nama lengkap maksimal 100 karakter");
    patch.full_name = name;
  }
  if (body.avatar_url !== undefined) {
    const url = body.avatar_url?.trim() || null;
    if (url && url.length > 1000) throw new ApiError(400, "URL foto profil terlalu panjang");
    patch.avatar_url = url;
  }
  if (body.theme !== undefined) {
    if (!isValidTheme(body.theme)) throw new ApiError(400, "Tema tidak dikenal");
    patch.theme = body.theme;
  }
  if (Object.keys(patch).length === 0) throw new ApiError(400, "Tidak ada perubahan");
  const { data, error } = await sb
    .from("profiles")
    .update(patch)
    .eq("id", uid)
    .select(PROFILE_COLS)
    .single();
  if (error || !data) {
    if (error && /avatar_url|theme|user_achievements|column .* does not exist|relation .* does not exist/i.test(error.message)) {
      throw new ApiError(400, "Fitur ini butuh migrasi 0007 — jalankan supabase/migrations/0007_profile_custom.sql di Supabase SQL Editor.");
    }
    throw toApiError(error, "Gagal memperbarui profil");
  }
  return data as Profile;
}

// --- Foto profil (bucket PUBLIC 'avatars': <user_id>/avatar.jpg) ---
export async function uploadAvatar(_token: string | null, file: File): Promise<string> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  if (!file.type.startsWith("image/")) throw new ApiError(400, "Hanya file gambar yang diizinkan");
  if (file.size > 10 * 1024 * 1024) throw new ApiError(400, "File foto melebihi 10 MB");
  const path = `${me.id}/avatar.jpg`;
  const { error } = await sb.storage
    .from(AVATARS_BUCKET)
    .upload(path, file, { contentType: file.type || "image/jpeg", upsert: true });
  if (error) throw new ApiError(400, error.message);
  const url = `${supabaseUrl()}/storage/v1/object/public/${AVATARS_BUCKET}/${path}`;
  await updateMe(null, { avatar_url: url });
  return url;
}

export async function removeAvatar(_token: string | null): Promise<void> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  await sb.storage.from(AVATARS_BUCKET).remove([`${me.id}/avatar.jpg`]);
  await updateMe(null, { avatar_url: null });
}

// --- Pencapaian (tabel user_achievements) ---
export async function listMyAchievements(_token: string | null): Promise<UserAchievement[]> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  const { data, error } = await sb
    .from("user_achievements")
    .select("user_id, achievement_key, earned_at")
    .eq("user_id", me.id)
    .order("earned_at", { ascending: true });
  if (error) throw toApiError(error, "Gagal memuat pencapaian");
  return (data ?? []) as UserAchievement[];
}

/** Simpan lencana yang baru diraih (idempotent — kunci yang sudah ada dilewati). */
export async function awardAchievements(_token: string | null, keys: string[]): Promise<void> {
  if (!keys.length) return;
  const sb = sbOrThrow();
  const me = await getMe(null);
  const { error } = await sb.from("user_achievements").upsert(
    keys.map((k) => ({ user_id: me.id, achievement_key: k })),
    { onConflict: "user_id,achievement_key", ignoreDuplicates: true },
  );
  if (error) throw toApiError(error, "Gagal menyimpan pencapaian");
}

/** Semua pencapaian semua pengguna (RLS: hanya admin yang melihat semua). */
export async function listAllAchievements(_token: string | null): Promise<UserAchievement[]> {
  const sb = sbOrThrow();
  const { data, error } = await sb
    .from("user_achievements")
    .select("user_id, achievement_key, earned_at")
    .order("earned_at", { ascending: true });
  if (error) throw toApiError(error, "Gagal memuat pencapaian");
  return (data ?? []) as UserAchievement[];
}

// --- Quest bulanan tim (v3.6) -------------------------------------------------
export interface TeamMember {
  id: string;
  full_name: string;
  isPj: boolean;
}
export interface TeamInfo {
  weekday: number;
  dayName: string;
  members: TeamMember[];
  pjNames: string[];
}
const TEAM_WEEKDAY_NAMES = ["", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

/**
 * Tim piket pengguna saat ini (weekday 1–4, Senin–Kamis) beserta PJ-nya.
 * PJ dikenali dari catatan jadwal ("PJ piket" di notes, lihat seed piket).
 * Mengembalikan null bila pengguna bukan siswa piket (admin/super_admin).
 * Sebelum migrasi 0009, anggota yang terlihat hanya diri sendiri.
 */
export async function getMyTeam(_token: string | null): Promise<TeamInfo | null> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  const { data: mine, error } = await sb
    .from("activity_schedules")
    .select("weekday")
    .eq("assigned_to", me.id)
    .limit(1);
  if (error) throw toApiError(error, "Gagal memuat tim");
  const weekday = (mine?.[0] as { weekday?: number } | undefined)?.weekday;
  if (!weekday || weekday < 1 || weekday > 4) return null;
  const { data: team, error: teamError } = await sb
    .from("activity_schedules")
    .select("assigned_to, notes")
    .eq("weekday", weekday);
  if (teamError) throw toApiError(teamError, "Gagal memuat tim");
  const rows = (team ?? []) as { assigned_to: string | null; notes: string | null }[];
  const memberIds = [...new Set(rows.map((r) => r.assigned_to).filter((x): x is string => !!x))];
  const pjIds = new Set(rows.filter((r) => r.notes?.includes("PJ piket")).map((r) => r.assigned_to));
  const { data: profs } = await sb.from("profiles").select("id, full_name").in("id", memberIds);
  const byId = new Map(((profs ?? []) as { id: string; full_name: string }[]).map((p) => [p.id, p.full_name]));
  const members: TeamMember[] = memberIds.map((id) => ({
    id,
    full_name: byId.get(id) ?? "Anggota",
    isPj: pjIds.has(id),
  }));
  return {
    weekday,
    dayName: TEAM_WEEKDAY_NAMES[weekday],
    members,
    pjNames: members.filter((m) => m.isPj).map((m) => m.full_name),
  };
}

export interface QuestClaim {
  user_id: string;
  quest_key: string;
  period: string;
  reward: string;
  claimed_at: string;
}

/** Klaim hadiah quest pengguna saat ini. */
export async function listMyQuestClaims(_token: string | null): Promise<QuestClaim[]> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  const { data, error } = await sb
    .from("user_quest_claims")
    .select("user_id, quest_key, period, reward, claimed_at")
    .eq("user_id", me.id)
    .order("claimed_at", { ascending: false });
  if (error) throw toApiError(error, "Gagal memuat klaim quest");
  return (data ?? []) as QuestClaim[];
}

/**
 * Klaim hadiah sebuah quest untuk periode bulan tertentu. Mengembalikan
 * true bila ini klaim baru, false bila quest itu sudah pernah diklaim
 * di bulan yang sama (idempotent — kunci unik user_id, quest_key, period).
 */
export async function claimQuest(
  _token: string | null,
  questKey: string,
  period: string,
  reward: string,
): Promise<boolean> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  const { data, error } = await sb
    .from("user_quest_claims")
    .upsert(
      { user_id: me.id, quest_key: questKey, period, reward },
      { onConflict: "user_id,quest_key,period", ignoreDuplicates: true },
    )
    .select("user_id");
  if (error) {
    if (/user_quest_claims|does not exist/i.test(error.message ?? "")) {
      throw new ApiError(
        400,
        "Klaim hadiah butuh migrasi 0009 — jalankan supabase/migrations/0009_monthly_team_quests.sql di Supabase SQL Editor.",
      );
    }
    throw toApiError(error, "Gagal mengklaim hadiah");
  }
  return (data?.length ?? 0) > 0;
}

/** Semua klaim quest semua pengguna (RLS: hanya admin yang melihat semua). */
export async function listAllQuestClaims(_token: string | null): Promise<QuestClaim[]> {
  const sb = sbOrThrow();
  const { data, error } = await sb
    .from("user_quest_claims")
    .select("user_id, quest_key, period, reward, claimed_at")
    .order("claimed_at", { ascending: false })
    .limit(200);
  if (error) throw toApiError(error, "Gagal memuat klaim quest");
  return (data ?? []) as QuestClaim[];
}

/**
 * Beri tahu semua super admin bahwa seorang siswa (petugas) baru saja login.
 * Dipanggil sekali per sesi browser dari AuthProvider saat SIGNED_IN.
 * RLS notifications_insert mengizinkan petugas memberi tahu super_admin.
 */
export async function notifyStudentLogin(): Promise<void> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  if (me.role !== "petugas") return;
  const { data: supers, error } = await sb
    .from("profiles")
    .select("id")
    .eq("role", "super_admin")
    .eq("is_active", true);
  if (error || !supers?.length) return;
  const rows = (supers as { id: string }[]).map((s) => ({
    user_id: s.id,
    title: "Siswa login",
    message: `${me.full_name} baru saja masuk ke aplikasi.`,
  }));
  const { error: insertError } = await sb.from("notifications").insert(rows);
  if (insertError) throw toApiError(insertError, "Gagal mengirim notifikasi login");
}

// --- Dashboard ---
export async function getDashboardStats(_token: string | null): Promise<DashboardStats> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  const isAdmin = isAdminRole(me.role);
  const today = jakartaParts().date;
  const dayStart = jakartaDayStartUTC(today).toISOString();
  const dayEnd = jakartaDayStartUTC(addDays(today, 1)).toISOString();

  // Laporan hari ini (RLS: petugas otomatis hanya miliknya sendiri).
  const { data: todayReports } = await sb
    .from("activity_reports")
    .select("id, schedule_id, activity_type, target_id, status, user_id, submitted_at")
    .gte("submitted_at", dayStart)
    .lt("submitted_at", dayEnd);
  const reports = (todayReports ?? []) as { id: string; schedule_id: string | null; activity_type: string; target_id: string; status: string; user_id: string; submitted_at: string }[];
  const total = reports.length;
  const byType: Record<ActivityType, number> = {
    feeding: 0, watering: 0, cleaning: 0, egg_count: 0, weeding: 0, pest_monitoring: 0, growth_measurement: 0,
  };
  for (const r of reports) {
    if (r.activity_type in byType) byType[r.activity_type as ActivityType]++;
  }
  const feeding = byType.feeding;
  const watering = byType.watering;
  const other = total - feeding - watering;
  const done = reports.filter((r) => r.status === "approved").length;
  const pendingVerification = reports.filter((r) => r.status === "pending_verification").length;

  // Jadwal aktif hari ini tanpa laporan (RLS: petugas otomatis hanya jadwalnya).
  const { data: schedules } = await sb
    .from("activity_schedules")
    .select("id, activity_type, target_id, weekday")
    .eq("is_active", true);
  const todayWeekday = jakartaWeekdayISO(today);
  const notDone = (schedules ?? [])
    .filter((s) => (s.weekday as number | null) == null || (s.weekday as number) === todayWeekday)
    .filter(
      (s) =>
        !reports.some(
          (r) =>
            r.schedule_id === (s.id as string) ||
            (r.activity_type === (s.activity_type as string) && r.target_id === (s.target_id as string)),
        ),
    ).length;

  // 7 hari terakhir (termasuk hari ini) berdasarkan tanggal Jakarta.
  const weekStart = jakartaDayStartUTC(addDays(today, -6)).toISOString();
  const { data: weekReports } = await sb
    .from("activity_reports")
    .select("activity_type, submitted_at")
    .gte("submitted_at", weekStart)
    .lt("submitted_at", dayEnd);
  const weekly = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    const dayReports = (weekReports ?? []).filter((r) => jakartaDateOf(r.submitted_at as string) === date);
    return {
      date,
      label: jakartaWeekdayShort(date),
      feeding: dayReports.filter((r) => r.activity_type === "feeding").length,
      watering: dayReports.filter((r) => r.activity_type === "watering").length,
      other: dayReports.filter((r) => r.activity_type !== "feeding" && r.activity_type !== "watering").length,
    };
  });

  // Staf aktif (petugas dengan is_active true).
  const { count: activeStaff } = await sb
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "petugas")
    .eq("is_active", true);

  // Peringkat staf: total & disetujui sepanjang waktu (petugas: hanya diri sendiri via RLS).
  const { data: allReports } = await sb.from("activity_reports").select("user_id, status").limit(5000);
  const byUser = new Map<string, { total: number; approved: number }>();
  for (const r of allReports ?? []) {
    const entry = byUser.get(r.user_id as string) ?? { total: 0, approved: 0 };
    entry.total++;
    if (r.status === "approved") entry.approved++;
    byUser.set(r.user_id as string, entry);
  }
  const nameById = new Map<string, string>();
  if (byUser.size > 0) {
    const { data: profiles } = await sb
      .from("profiles")
      .select("id, full_name")
      .in("id", [...byUser.keys()]);
    for (const p of profiles ?? []) nameById.set(p.id as string, p.full_name as string);
  }
  const topStaff = [...byUser.entries()]
    .map(([id, v]) => ({ id, full_name: nameById.get(id) ?? "", total: v.total, approved: v.approved }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  return {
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
  };
}

// --- Laporan ---
const REPORT_COLS =
  "id, schedule_id, activity_type, target_id, user_id, quantity, unit, feed_type, plant_type, notes, performed_at, submitted_at, status, created_at, resubmission_of";
/** Sama + leaf_count (migrasi 0012); dipakai dengan fallback ke REPORT_COLS. */
const REPORT_COLS_LEAF = `${REPORT_COLS}, leaf_count`;

function parseLimit(n: number | undefined, def = 100): number {
  if (!Number.isFinite(n) || (n ?? 0) <= 0) return def;
  return Math.min(n as number, 500);
}

export async function listReports(
  _token: string | null,
  params?: { type?: string; status?: string; user_id?: string; user_ids?: string[]; from?: string; to?: string; limit?: number },
): Promise<ActivityReport[]> {
  const sb = sbOrThrow();
  const build = (cols: string) => {
    let query = sb
      .from("activity_reports")
      .select(cols)
      .order("submitted_at", { ascending: false })
      .limit(parseLimit(params?.limit));
    if (params?.type) query = query.eq("activity_type", params.type);
    if (params?.status) query = query.eq("status", params.status);
    if (params?.from) query = query.gte("submitted_at", params.from);
    if (params?.to) query = query.lte("submitted_at", params.to);
    if (params?.user_id) query = query.eq("user_id", params.user_id);
    if (params?.user_ids?.length) query = query.in("user_id", params.user_ids);
    return query;
  };
  let { data, error } = await build(REPORT_COLS_LEAF);
  if (error && /leaf_count/i.test(error.message)) {
    // Migrasi 0012 belum jalan — daftar laporan tetap tampil tanpa helai daun.
    ({ data, error } = await build(REPORT_COLS));
  }
  if (error) throw toApiError(error, "Gagal memuat laporan");
  const rows = (data ?? []) as unknown as ReportRow[];
  const maps = await loadMaps(sb);
  const photos = await photosForReports(
    sb,
    rows.map((r) => r.id),
  );
  return Promise.all(rows.map((r) => mapReport(sb, r, maps, photos)));
}

function validateReportBody(body: {
  activity_type: string;
  target_id: string;
  quantity?: number | null;
  unit: string;
  leaf_count?: number | null;
  notes?: string;
  performed_at: string;
}): void {
  if (!ACTIVITY_TYPES.includes(body.activity_type as ActivityType)) {
    throw new ApiError(400, "Jenis aktivitas tidak valid");
  }
  if (!body.target_id) throw new ApiError(400, "Pilih kandang / lahan");
  if (QUANTITY_REQUIRED.has(body.activity_type) && body.quantity == null) {
    throw new ApiError(400, "Jumlah wajib diisi untuk tugas ini");
  }
  if (
    body.quantity != null &&
    body.activity_type !== "feeding" &&
    body.activity_type !== "watering" &&
    body.activity_type !== "egg_count" &&
    body.activity_type !== "growth_measurement"
  ) {
    throw new ApiError(400, "Tugas ini tidak memakai jumlah");
  }
  if (body.quantity != null && !(body.quantity > 0)) {
    throw new ApiError(400, "Jumlah harus lebih dari 0");
  }
  if (body.activity_type === "growth_measurement" && body.leaf_count == null) {
    throw new ApiError(400, "Isi jumlah helai daun yang sudah tumbuh");
  }
  if (body.leaf_count != null && (!Number.isInteger(body.leaf_count) || body.leaf_count < 0)) {
    throw new ApiError(400, "Helai daun harus bilangan bulat 0 atau lebih");
  }
  if ((body.unit ?? "").length > 50) throw new ApiError(400, "Satuan maksimal 50 karakter");
  if ((body.notes ?? "").length > 500) throw new ApiError(400, "Catatan maksimal 500 karakter");
  if (!body.performed_at || Number.isNaN(Date.parse(body.performed_at))) {
    throw new ApiError(400, "Waktu pelaksanaan tidak valid");
  }
}

export async function createReport(
  _token: string | null,
  body: {
    activity_type: string;
    target_id: string;
    schedule_id?: string | null;
    quantity?: number | null;
    unit: string;
    leaf_count?: number | null;
    feed_type?: string;
    plant_type?: string;
    notes?: string;
    performed_at: string;
    resubmission_of?: string;
  },
): Promise<ActivityReport> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  // Super admin hanya memverifikasi laporan — tidak mengirim laporan.
  // (Juga ditegakkan oleh RLS di migrasi 0005.)
  if (me.role === "super_admin") {
    throw new ApiError(403, "Super admin hanya memverifikasi laporan — laporan dikirim oleh petugas atau admin.");
  }
  validateReportBody(body);

  // Validasi resubmission: laporan lama harus milik pemanggil & berstatus rejected.
  if (body.resubmission_of) {
    const { data: old } = await sb
      .from("activity_reports")
      .select("id, user_id, status")
      .eq("id", body.resubmission_of)
      .single();
    if (!old || (old.user_id as string) !== me.id) {
      throw new ApiError(400, "Laporan asal resubmission tidak ditemukan");
    }
    if (old.status !== "rejected") {
      throw new ApiError(400, "Hanya laporan yang ditolak yang bisa diajukan ulang");
    }
  }

  const { data, error } = await sb
    .from("activity_reports")
    .insert({
      schedule_id: body.schedule_id ?? null,
      activity_type: body.activity_type,
      target_id: body.target_id,
      user_id: me.id,
      quantity: body.quantity ?? null,
      unit: body.unit,
      feed_type: body.feed_type ?? "",
      plant_type: body.plant_type ?? "",
      notes: body.notes ?? "",
      performed_at: body.performed_at,
      status: "pending_verification",
      resubmission_of: body.resubmission_of ?? null,
      ...(body.leaf_count != null ? { leaf_count: body.leaf_count } : {}),
    })
    .select(REPORT_COLS)
    .single();
  if (error || !data) {
    // Jenis tugas baru butuh nilai enum dari migrasi 0010.
    if (error && /invalid input value for enum|growth_measurement/i.test(error.message)) {
      throw new ApiError(400, "Jenis tugas ini butuh migrasi 0010 — minta admin menjalankan migrasi 0010 di Supabase SQL Editor.");
    }
    if (error && /leaf_count/i.test(error.message)) {
      throw new ApiError(400, "Helai daun butuh migrasi 0012 — minta admin menjalankan migrasi 0012 di Supabase SQL Editor.");
    }
    throw toApiError(error, "Gagal membuat laporan");
  }

  const maps = await loadMaps(sb);
  const enriched = await mapReport(sb, data as ReportRow, maps, new Map());
  if (body.leaf_count != null) enriched.leaf_count = body.leaf_count;

  await notifyAdmins(
    sb,
    "Laporan baru menunggu verifikasi",
    `${me.full_name} mengirim laporan ${activityLabel(body.activity_type)} untuk ${targetName(maps, body.activity_type, body.target_id)}.`,
  );
  await logActivity(sb, me.id, "report.create", `${me.full_name} membuat laporan ${body.activity_type}`);

  return enriched;
}

export async function verifyReport(
  _token: string | null,
  reportId: string,
  body: { status: "approved" | "rejected"; notes?: string },
): Promise<{ report: ActivityReport; verification: ActivityVerification }> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  if (!isAdminRole(me.role)) throw new ApiError(403, "Akses ditolak");
  if (body.status !== "approved" && body.status !== "rejected") {
    throw new ApiError(400, "Status verifikasi tidak valid");
  }
  if (body.status === "rejected" && !(body.notes ?? "").trim()) {
    throw new ApiError(400, "Catatan wajib diisi saat menolak laporan");
  }

  const { data: report, error: reportError } = await sb
    .from("activity_reports")
    .select(REPORT_COLS)
    .eq("id", reportId)
    .single();
  if (reportError || !report) throw new ApiError(404, "Laporan tidak ditemukan");
  if (report.status !== "pending_verification") {
    throw new ApiError(400, "Laporan sudah diverifikasi sebelumnya");
  }

  const { data: verification, error: verError } = await sb
    .from("activity_verifications")
    .insert({ report_id: report.id, verifier_id: me.id, status: body.status, notes: body.notes ?? "" })
    .select("id, report_id, verifier_id, status, notes, verified_at")
    .single();
  if (verError || !verification) throw toApiError(verError, "Gagal menyimpan verifikasi");

  const { data: updated } = await sb
    .from("activity_reports")
    .update({ status: body.status })
    .eq("id", report.id)
    .select(REPORT_COLS)
    .single();

  const maps = await loadMaps(sb);
  const photos = await photosForReports(sb, [report.id]);
  const enriched = await mapReport(sb, (updated ?? report) as ReportRow, maps, photos);

  await notifyUser(
    sb,
    report.user_id as string,
    body.status === "approved" ? "Laporan disetujui" : "Laporan ditolak",
    body.status === "approved"
      ? `Laporan Anda untuk ${targetName(maps, report.activity_type as string, report.target_id as string)} telah disetujui.`
      : `Laporan Anda untuk ${targetName(maps, report.activity_type as string, report.target_id as string)} ditolak${body.notes ? `: ${body.notes}` : "."}`,
  );
  await logActivity(
    sb,
    me.id,
    "report.verify",
    `${me.full_name} ${body.status === "approved" ? "menyetujui" : "menolak"} laporan ${maps.profiles.get(report.user_id as string)?.full_name ?? ""}`,
  );

  return {
    report: enriched,
    verification: {
      id: verification.id as string,
      report_id: verification.report_id as string,
      verifier_id: verification.verifier_id as string,
      verifier_name: me.full_name,
      status: verification.status as "approved" | "rejected",
      notes: verification.notes as string,
      verified_at: verification.verified_at as string,
    },
  };
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export async function exportReportsCsv(
  _token: string | null,
  params?: { type?: string; from?: string; to?: string },
): Promise<Blob> {
  const sb = sbOrThrow();
  let query = sb
    .from("activity_reports")
    .select("id, activity_type, target_id, user_id, quantity, unit, notes, performed_at, status")
    .order("submitted_at", { ascending: false })
    .limit(1000);
  if (params?.type) query = query.eq("activity_type", params.type);
  if (params?.from) query = query.gte("submitted_at", params.from);
  if (params?.to) query = query.lte("submitted_at", params.to);
  const { data, error } = await query;
  if (error) throw toApiError(error, "Export CSV gagal");
  const maps = await loadMaps(sb);
  const header = "tanggal,aktivitas,target,petugas,jumlah,status,catatan";
  const lines = (data ?? []).map((r) => {
    const jumlah =
      r.quantity !== null && r.quantity !== undefined ? `${r.quantity} ${r.unit ?? ""}`.trim() : "";
    return [
      jakartaDateOf(r.performed_at as string),
      activityLabel(r.activity_type as string),
      targetName(maps, r.activity_type as string, r.target_id as string),
      maps.profiles.get(r.user_id as string)?.full_name ?? "",
      jumlah,
      STATUS_LABEL[(r.status as keyof typeof STATUS_LABEL)] ?? (r.status as string),
      r.notes ?? "",
    ]
      .map((v) => csvEscape(String(v)))
      .join(",");
  });
  return new Blob([[header, ...lines].join("\n")], { type: "text/csv; charset=utf-8" });
}

// --- Verifikasi ---
export async function listVerifications(_token: string | null): Promise<VerificationItem[]> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  const isAdmin = isAdminRole(me.role);
  const { data, error } = await sb
    .from("activity_verifications")
    .select("id, report_id, verifier_id, status, notes, verified_at")
    .order("verified_at", { ascending: false })
    .limit(100);
  if (error) throw toApiError(error, "Gagal memuat verifikasi");
  const rows = (data ?? []) as { id: string; report_id: string; verifier_id: string; status: string; notes: string; verified_at: string }[];
  const reportIds = [...new Set(rows.map((v) => v.report_id))];
  const reportById = new Map<string, { id: string; activity_type: string; target_id: string; user_id: string }>();
  if (reportIds.length > 0) {
    const { data: reports } = await sb
      .from("activity_reports")
      .select("id, activity_type, target_id, user_id")
      .in("id", reportIds);
    for (const r of reports ?? []) {
      reportById.set(r.id as string, {
        id: r.id as string,
        activity_type: r.activity_type as string,
        target_id: r.target_id as string,
        user_id: r.user_id as string,
      });
    }
  }
  const maps = await loadMaps(sb);
  return rows
    .filter((v) => {
      if (isAdmin) return true;
      const r = reportById.get(v.report_id);
      return r?.user_id === me.id;
    })
    .map((v) => {
      const r = reportById.get(v.report_id);
      return {
        id: v.id,
        report_id: v.report_id,
        verifier_id: v.verifier_id,
        verifier_name: maps.profiles.get(v.verifier_id)?.full_name ?? "",
        status: v.status as "approved" | "rejected",
        notes: v.notes,
        verified_at: v.verified_at,
        report_summary: r
          ? {
              activity_type: r.activity_type as ActivityType,
              target_name: targetName(maps, r.activity_type, r.target_id),
              user_name: maps.profiles.get(r.user_id)?.full_name ?? "",
            }
          : undefined,
      };
    });
}

// --- Jadwal ---
const SCHEDULE_COLS =
  "id, activity_type, target_id, assigned_to, scheduled_time, recurrence, weekday, notes, is_active, created_at";

async function enrichSchedule(
  s: Record<string, unknown>,
  maps: TargetMaps,
): Promise<ActivitySchedule> {
  return {
    id: s.id as string,
    activity_type: s.activity_type as ActivityType,
    target_id: s.target_id as string,
    target_name: targetName(maps, s.activity_type as string, s.target_id as string),
    assigned_to: (s.assigned_to as string | null) ?? null,
    assigned_name:
      s.assigned_to != null ? (maps.profiles.get(s.assigned_to as string)?.full_name ?? "") : "",
    scheduled_time: s.scheduled_time as string,
    recurrence: s.recurrence as ActivitySchedule["recurrence"],
    weekday: (s.weekday as number | null) ?? null,
    notes: (s.notes as string) ?? "",
    is_active: s.is_active as boolean,
    created_at: s.created_at as string,
  };
}

export async function listSchedules(_token: string | null): Promise<ActivitySchedule[]> {
  const sb = sbOrThrow();
  const { data, error } = await sb
    .from("activity_schedules")
    .select(SCHEDULE_COLS)
    .order("scheduled_time", { ascending: true });
  if (error) throw toApiError(error, "Gagal memuat jadwal");
  const maps = await loadMaps(sb);
  return Promise.all(((data ?? []) as Record<string, unknown>[]).map((s) => enrichSchedule(s, maps)));
}

function validateScheduleBody(body: {
  activity_type?: string;
  target_id?: string;
  scheduled_time?: string;
  recurrence?: string;
  weekday?: number | null;
  notes?: string;
}): void {
  if (body.activity_type !== undefined && !ACTIVITY_TYPES.includes(body.activity_type as ActivityType)) {
    throw new ApiError(400, "Jenis aktivitas tidak valid");
  }
  if (body.target_id !== undefined && !body.target_id) throw new ApiError(400, "Pilih kandang / lahan");
  if (
    body.scheduled_time !== undefined &&
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(body.scheduled_time)
  ) {
    throw new ApiError(400, "scheduled_time harus format HH:MM");
  }
  if (
    body.recurrence !== undefined &&
    !["harian", "mingguan", "sekali"].includes(body.recurrence)
  ) {
    throw new ApiError(400, "recurrence tidak valid");
  }
  if (body.weekday !== undefined && body.weekday !== null && (body.weekday < 1 || body.weekday > 7)) {
    throw new ApiError(400, "weekday harus 1-7");
  }
  if (body.notes !== undefined && body.notes.length > 500) {
    throw new ApiError(400, "Catatan maksimal 500 karakter");
  }
}

export async function createSchedule(
  _token: string | null,
  body: { activity_type: string; target_id: string; assigned_to: string | null; scheduled_time: string; recurrence: string; weekday?: number | null; notes?: string },
): Promise<ActivitySchedule> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  if (!isAdminRole(me.role)) throw new ApiError(403, "Akses ditolak");
  validateScheduleBody(body);
  const { data, error } = await sb
    .from("activity_schedules")
    .insert({
      activity_type: body.activity_type,
      target_id: body.target_id,
      assigned_to: body.assigned_to ?? null,
      scheduled_time: body.scheduled_time,
      recurrence: body.recurrence || "harian",
      weekday: body.weekday ?? null,
      notes: body.notes ?? "",
      is_active: true,
    })
    .select(SCHEDULE_COLS)
    .single();
  if (error || !data) throw toApiError(error, "Gagal membuat jadwal");
  await logActivity(sb, me.id, "schedule.create", `${me.full_name} membuat jadwal ${body.activity_type} pukul ${body.scheduled_time}`);
  const maps = await loadMaps(sb);
  return enrichSchedule(data as Record<string, unknown>, maps);
}

export async function updateSchedule(
  _token: string | null,
  id: string,
  body: Partial<{ activity_type: string; target_id: string; assigned_to: string | null; scheduled_time: string; recurrence: string; weekday: number | null; notes: string; is_active: boolean }>,
): Promise<ActivitySchedule> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  if (!isAdminRole(me.role)) throw new ApiError(403, "Akses ditolak");
  if (Object.keys(body).length === 0) throw new ApiError(400, "Tidak ada data untuk diubah");
  validateScheduleBody(body);
  const { data, error } = await sb
    .from("activity_schedules")
    .update(body)
    .eq("id", id)
    .select(SCHEDULE_COLS)
    .single();
  if (error || !data) throw new ApiError(404, "Jadwal tidak ditemukan");
  const maps = await loadMaps(sb);
  return enrichSchedule(data as Record<string, unknown>, maps);
}

export async function deleteSchedule(_token: string | null, id: string): Promise<void> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  if (!isAdminRole(me.role)) throw new ApiError(403, "Akses ditolak");
  const { error } = await sb.from("activity_schedules").delete().eq("id", id);
  if (error) throw toApiError(error, "Gagal menghapus jadwal");
  await logActivity(sb, me.id, "schedule.delete", `Jadwal ${id} dihapus`);
}

// --- Foto ---
export async function listPhotos(
  _token: string | null,
  params?: { type?: string; user_id?: string; date?: string; limit?: number },
): Promise<PhotoWithReport[]> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  const isAdmin = isAdminRole(me.role);
  const limit = Math.min(Math.max(params?.limit ?? 100, 1), 500);
  const { data: photos, error } = await sb
    .from("activity_photos")
    .select("id, report_id, storage_path, original_filename, exif_taken_at, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw toApiError(error, "Gagal memuat foto");
  const rows = (photos ?? []) as PhotoRow[];
  const reportIds = [...new Set(rows.map((p) => p.report_id))];
  const reportById = new Map<string, ReportRow>();
  if (reportIds.length > 0) {
    const { data: reports } = await sb
      .from("activity_reports")
      .select(REPORT_COLS)
      .in("id", reportIds);
    for (const r of (reports ?? []) as ReportRow[]) reportById.set(r.id, r);
  }
  const maps = await loadMaps(sb);
  const result: PhotoWithReport[] = [];
  for (const p of rows) {
    const r = reportById.get(p.report_id);
    if (!r) continue;
    if (!isAdmin && r.user_id !== me.id) continue;
    if (isAdmin && params?.user_id && r.user_id !== params.user_id) continue;
    if (params?.type && r.activity_type !== params.type) continue;
    if (params?.date && jakartaDateOf(p.exif_taken_at ?? p.created_at) !== params.date) continue;
    const mapped = await mapPhoto(sb, p);
    result.push({
      ...mapped,
      report: {
        activity_type: r.activity_type as ActivityType,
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
  return result;
}

export async function uploadPhoto(
  _token: string | null,
  reportId: string,
  file: File,
  takenAt?: string | null,
): Promise<unknown> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  if (!file.type.startsWith("image/")) throw new ApiError(400, "Hanya file gambar yang diizinkan");
  if (file.size > 10 * 1024 * 1024) throw new ApiError(400, "File foto melebihi 10 MB");

  // RLS: petugas hanya melihat laporannya sendiri; admin melihat semua.
  const { data: report } = await sb
    .from("activity_reports")
    .select("id, user_id")
    .eq("id", reportId)
    .single();
  if (!report) throw new ApiError(404, "Laporan tidak ditemukan");
  if (!isAdminRole(me.role) && (report.user_id as string) !== me.id) {
    throw new ApiError(403, "Akses ditolak");
  }

  // Path storage: <user_id>/<report_id>/<uuid>.jpg — kebijakan storage
  // hanya mengizinkan upload ke path berawalan user_id sendiri.
  const ext = (file.name.split(".").pop() || "jpg").replace(/[^a-zA-Z0-9]/g, "") || "jpg";
  const path = `${me.id}/${reportId}/${crypto.randomUUID()}.${ext}`;
  const { error: uploadError } = await sb.storage
    .from(PHOTOS_BUCKET)
    .upload(path, file, { contentType: file.type || "image/jpeg", upsert: false });
  if (uploadError) throw new ApiError(400, uploadError.message);

  const { data, error } = await sb
    .from("activity_photos")
    .insert({
      report_id: reportId,
      storage_path: path,
      original_filename: file.name,
      exif_taken_at: takenAt ?? null,
    })
    .select("id, report_id, storage_path, original_filename, exif_taken_at, created_at")
    .single();
  if (error || !data) throw toApiError(error, "Gagal menyimpan foto");
  return mapPhoto(sb, data as PhotoRow);
}

// --- Notifikasi ---
export async function listNotifications(_token: string | null): Promise<{ items: AppNotification[]; unread: number }> {
  const sb = sbOrThrow();
  const uid = await currentUserId(sb);
  const { data, error } = await sb
    .from("notifications")
    .select("id, user_id, title, message, is_read, created_at")
    .eq("user_id", uid)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw toApiError(error, "Gagal memuat notifikasi");
  const items = (data ?? []) as AppNotification[];
  return { items, unread: items.filter((n) => !n.is_read).length };
}

export async function markNotificationRead(_token: string | null, id: string): Promise<void> {
  const sb = sbOrThrow();
  const uid = await currentUserId(sb);
  const { data, error } = await sb
    .from("notifications")
    .update({ is_read: true })
    .eq("id", id)
    .eq("user_id", uid)
    .select("id")
    .single();
  if (error || !data) throw new ApiError(404, "Notifikasi tidak ditemukan");
}

export async function markAllNotificationsRead(_token: string | null): Promise<void> {
  const sb = sbOrThrow();
  const uid = await currentUserId(sb);
  const { error } = await sb
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", uid)
    .eq("is_read", false);
  if (error) throw toApiError(error, "Gagal menandai notifikasi");
}

/**
 * Hapus satu notifikasi milik pengguna. Butuh migrasi 0008
 * (kebijakan notifications_delete_own) — tanpa itu RLS menolak hapusan.
 */
export async function deleteNotification(_token: string | null, id: string): Promise<void> {
  const sb = sbOrThrow();
  const uid = await currentUserId(sb);
  const { error } = await sb.from("notifications").delete().eq("id", id).eq("user_id", uid);
  if (error) {
    if (/row-level security/i.test(error.message ?? "")) {
      throw new ApiError(
        403,
        "Hapus notifikasi butuh migrasi 0008 — jalankan supabase/migrations/0008_notifications_delete.sql di Supabase SQL Editor.",
      );
    }
    throw toApiError(error, "Gagal menghapus notifikasi");
  }
}

/** Hapus semua notifikasi yang sudah dibaca milik pengguna; mengembalikan jumlah yang dihapus. */
export async function clearReadNotifications(_token: string | null): Promise<number> {
  const sb = sbOrThrow();
  const uid = await currentUserId(sb);
  const { data, error } = await sb
    .from("notifications")
    .delete()
    .eq("user_id", uid)
    .eq("is_read", true)
    .select("id");
  if (error) {
    if (/row-level security/i.test(error.message ?? "")) {
      throw new ApiError(
        403,
        "Hapus notifikasi butuh migrasi 0008 — jalankan supabase/migrations/0008_notifications_delete.sql di Supabase SQL Editor.",
      );
    }
    throw toApiError(error, "Gagal menghapus notifikasi");
  }
  return data?.length ?? 0;
}

// --- Pengguna (admin) ---
export async function listUsers(_token: string | null): Promise<Profile[]> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  if (!isAdminRole(me.role)) throw new ApiError(403, "Akses ditolak");
  const { data, error } = await sb
    .from("profiles")
    .select("id, full_name, email, role, is_active, created_at")
    .order("created_at", { ascending: false });
  if (error) throw toApiError(error, "Gagal memuat pengguna");
  return (data ?? []) as Profile[];
}

/**
 * Pembuatan akun TIDAK BISA dari browser (butuh Supabase Admin API /
 * service_role key yang tidak boleh ada di frontend). Akun dibuat di
 * Supabase Dashboard → Authentication → Users; profil dibuat otomatis
 * oleh trigger handle_new_user() (migrasi 0004). Fungsi ini dipertahankan
 * agar impor lama tidak rusak, tapi selalu menolak dengan penjelasan.
 */
export async function createUser(
  _token: string | null,
  _body: { full_name: string; email: string; password: string; role: string },
): Promise<Profile> {
  throw new ApiError(
    400,
    "Buat akun di Supabase Dashboard → Authentication → Users (profil dibuat otomatis).",
  );
}

export async function updateUser(
  _token: string | null,
  id: string,
  body: { full_name?: string; role?: string; is_active?: boolean },
): Promise<Profile> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  if (!isAdminRole(me.role)) throw new ApiError(403, "Akses ditolak");
  if (Object.keys(body).length === 0) throw new ApiError(400, "Tidak ada data untuk diubah");

  const { data: target } = await sb
    .from("profiles")
    .select("id, full_name, email, role, is_active, created_at")
    .eq("id", id)
    .single();
  if (!target) throw new ApiError(404, "Pengguna tidak ditemukan");

  // Perubahan peran hanya oleh super_admin.
  if (body.role !== undefined && me.role !== "super_admin") {
    throw new ApiError(403, "Hanya super_admin yang dapat mengubah peran");
  }
  // Admin biasa hanya boleh mengelola petugas.
  if (me.role === "admin" && (target.role as string) !== "petugas") {
    throw new ApiError(403, "Admin hanya dapat mengelola petugas");
  }
  if (body.full_name !== undefined) {
    const name = body.full_name.trim();
    if (!name || name.length > 100) throw new ApiError(400, "Nama lengkap wajib diisi (maks. 100 karakter)");
    body = { ...body, full_name: name };
  }

  const { data, error } = await sb
    .from("profiles")
    .update(body)
    .eq("id", id)
    .select("id, full_name, email, role, is_active, created_at")
    .single();
  if (error || !data) throw toApiError(error, "Gagal memperbarui pengguna");
  await logActivity(sb, me.id, "user.update", `${me.full_name} memperbarui pengguna ${target.full_name as string}`);
  return data as Profile;
}

// --- Kandang & lahan ---
export async function listCoops(_token: string | null): Promise<Coop[]> {
  const sb = sbOrThrow();
  const { data, error } = await sb
    .from("coops")
    .select("id, name, description, created_at")
    .order("name", { ascending: true });
  if (error) throw toApiError(error, "Gagal memuat kandang");
  return (data ?? []) as Coop[];
}

export async function createCoop(_token: string | null, body: { name: string; description?: string }): Promise<Coop> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  if (!isAdminRole(me.role)) throw new ApiError(403, "Akses ditolak");
  const name = body.name?.trim() ?? "";
  if (!name || name.length > 100) throw new ApiError(400, "Nama wajib diisi (maks. 100 karakter)");
  if ((body.description ?? "").length > 500) throw new ApiError(400, "Deskripsi maksimal 500 karakter");
  const { data, error } = await sb
    .from("coops")
    .insert({ name, description: body.description ?? "" })
    .select("id, name, description, created_at")
    .single();
  if (error || !data) throw toApiError(error, "Gagal membuat kandang");
  await logActivity(sb, me.id, "coops.create", `${me.full_name} membuat kandang ${name}`);
  return data as Coop;
}

export async function updateCoop(_token: string | null, id: string, body: { name?: string; description?: string }): Promise<Coop> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  if (!isAdminRole(me.role)) throw new ApiError(403, "Akses ditolak");
  if (Object.keys(body).length === 0) throw new ApiError(400, "Tidak ada data untuk diubah");
  if (body.name !== undefined && (!body.name.trim() || body.name.trim().length > 100)) {
    throw new ApiError(400, "Nama wajib diisi (maks. 100 karakter)");
  }
  const { data, error } = await sb
    .from("coops")
    .update(body)
    .eq("id", id)
    .select("id, name, description, created_at")
    .single();
  if (error || !data) throw new ApiError(404, "Kandang tidak ditemukan");
  return data as Coop;
}

export async function deleteCoop(_token: string | null, id: string): Promise<void> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  if (!isAdminRole(me.role)) throw new ApiError(403, "Akses ditolak");
  const { error } = await sb.from("coops").delete().eq("id", id);
  if (error) throw toApiError(error, "Gagal menghapus kandang");
  await logActivity(sb, me.id, "coops.delete", `Kandang ${id} dihapus`);
}

export async function listPlots(_token: string | null): Promise<FarmPlot[]> {
  const sb = sbOrThrow();
  // Coba kolom terlengkap dulu; turun bertahap bila migrasi 0011/0010
  // belum jalan agar daftar lahan tetap tampil.
  const full = await sb
    .from("farm_plots")
    .select("id, name, description, plant_type, thumbnail_url, planted_at, harvest_days, created_at")
    .order("name", { ascending: true });
  if (!full.error) return (full.data ?? []) as FarmPlot[];
  const withThumb = await sb
    .from("farm_plots")
    .select("id, name, description, plant_type, thumbnail_url, created_at")
    .order("name", { ascending: true });
  if (!withThumb.error) return (withThumb.data ?? []) as FarmPlot[];
  const { data, error } = await sb
    .from("farm_plots")
    .select("id, name, description, plant_type, created_at")
    .order("name", { ascending: true });
  if (error) throw toApiError(error, "Gagal memuat lahan");
  return (data ?? []) as FarmPlot[];
}

/**
 * Unggah foto lahan (thumbnail) agar siswa mengenali area yang disiram /
 * dibersihkan rumputnya. Bucket PUBLIC 'plot-photos', path <plot_id>/thumbnail.jpg.
 */
export async function uploadPlotThumbnail(_token: string | null, plotId: string, file: File): Promise<string> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  if (!isAdminRole(me.role)) throw new ApiError(403, "Akses ditolak");
  if (!file.type.startsWith("image/")) throw new ApiError(400, "Hanya file gambar yang diizinkan");
  if (file.size > 10 * 1024 * 1024) throw new ApiError(400, "File foto melebihi 10 MB");
  const path = `${plotId}/thumbnail.jpg`;
  const { error: upErr } = await sb.storage
    .from(PLOT_PHOTOS_BUCKET)
    .upload(path, file, { contentType: file.type || "image/jpeg", upsert: true });
  if (upErr) {
    throw new ApiError(400, "Gagal mengunggah foto lahan — pastikan migrasi 0010 sudah dijalankan di Supabase SQL Editor.");
  }
  const url = `${supabaseUrl()}/storage/v1/object/public/${PLOT_PHOTOS_BUCKET}/${path}?v=${Date.now()}`;
  const { error } = await sb.from("farm_plots").update({ thumbnail_url: url }).eq("id", plotId);
  if (error) {
    throw new ApiError(400, "Foto terunggah tapi gagal disimpan — pastikan migrasi 0010 sudah dijalankan di Supabase SQL Editor.");
  }
  await logActivity(sb, me.id, "farm_plots.thumbnail", `${me.full_name} memperbarui foto lahan ${plotId}`);
  return url;
}

/** Pengukuran pertumbuhan terakhir untuk satu lahan (tinggi cm, helai daun, tanggal). */
export async function lastGrowthMeasurement(
  _token: string | null,
  plotId: string,
): Promise<{ quantity: number; leaf_count: number | null; performed_at: string } | null> {
  const sb = sbOrThrow();
  const build = (cols: string) =>
    sb
      .from("activity_reports")
      .select(cols)
      .eq("activity_type", "growth_measurement")
      .eq("target_id", plotId)
      .neq("status", "rejected")
      .order("performed_at", { ascending: false })
      .limit(1);
  let { data, error } = await build("quantity, leaf_count, performed_at");
  if (error && /leaf_count/i.test(error.message)) {
    ({ data, error } = await build("quantity, performed_at"));
  }
  if (error || !data?.length) return null;
  const row = data[0] as unknown as { quantity: number | null; leaf_count?: number | null; performed_at: string };
  if (row.quantity == null) return null;
  return { quantity: row.quantity, leaf_count: row.leaf_count ?? null, performed_at: row.performed_at };
}

export async function createPlot(
  _token: string | null,
  body: { name: string; description?: string; plant_type?: string },
): Promise<FarmPlot> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  if (!isAdminRole(me.role)) throw new ApiError(403, "Akses ditolak");
  const name = body.name?.trim() ?? "";
  if (!name || name.length > 100) throw new ApiError(400, "Nama wajib diisi (maks. 100 karakter)");
  if ((body.description ?? "").length > 500) throw new ApiError(400, "Deskripsi maksimal 500 karakter");
  if ((body.plant_type ?? "").length > 100) throw new ApiError(400, "Jenis tanaman maksimal 100 karakter");
  const { data, error } = await sb
    .from("farm_plots")
    .insert({ name, description: body.description ?? "", plant_type: body.plant_type ?? "" })
    .select("id, name, description, plant_type, created_at")
    .single();
  if (error || !data) throw toApiError(error, "Gagal membuat lahan");
  await logActivity(sb, me.id, "farm_plots.create", `${me.full_name} membuat lahan ${name}`);
  return data as FarmPlot;
}

export async function updatePlot(
  _token: string | null,
  id: string,
  body: { name?: string; description?: string; plant_type?: string; planted_at?: string | null; harvest_days?: number | null },
): Promise<FarmPlot> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  if (!isAdminRole(me.role)) throw new ApiError(403, "Akses ditolak");
  if (Object.keys(body).length === 0) throw new ApiError(400, "Tidak ada data untuk diubah");
  if (body.name !== undefined && (!body.name.trim() || body.name.trim().length > 100)) {
    throw new ApiError(400, "Nama wajib diisi (maks. 100 karakter)");
  }
  if (body.harvest_days != null && (!Number.isInteger(body.harvest_days) || body.harvest_days <= 0 || body.harvest_days > 730)) {
    throw new ApiError(400, "Umur panen harus 1–730 hari");
  }
  const { data, error } = await sb
    .from("farm_plots")
    .update(body)
    .eq("id", id)
    .select("id, name, description, plant_type, created_at")
    .single();
  if (error || !data) {
    if (error && /planted_at|harvest_days|column/i.test(error.message)) {
      throw new ApiError(400, "Hitung mundur panen butuh migrasi 0011 — jalankan migrasi 0011 di Supabase SQL Editor.");
    }
    throw new ApiError(404, "Lahan tidak ditemukan");
  }
  return data as FarmPlot;
}

export async function deletePlot(_token: string | null, id: string): Promise<void> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  if (!isAdminRole(me.role)) throw new ApiError(403, "Akses ditolak");
  const { error } = await sb.from("farm_plots").delete().eq("id", id);
  if (error) throw toApiError(error, "Gagal menghapus lahan");
  await logActivity(sb, me.id, "farm_plots.delete", `Lahan ${id} dihapus`);
}

// --- Log (admin) ---
export async function listLogs(_token: string | null): Promise<ActivityLog[]> {
  const sb = sbOrThrow();
  const me = await getMe(null);
  if (!isAdminRole(me.role)) throw new ApiError(403, "Akses ditolak");
  const { data, error } = await sb
    .from("activity_logs")
    .select("id, user_id, action, description, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw toApiError(error, "Gagal memuat log");
  return (data ?? []) as ActivityLog[];
}
