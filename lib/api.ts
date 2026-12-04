import { apiUrl } from "./config";
import type {
  ActivityLog,
  ActivityReport,
  ActivitySchedule,
  ActivityType,
  ActivityVerification,
  AppNotification,
  Coop,
  FarmPlot,
  Profile,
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

type FetchOpts = {
  method?: string;
  body?: unknown;
  token?: string | null;
  isFormData?: boolean;
};

function buildQuery(params?: Record<string, string | number | undefined | null>): string {
  if (!params) return "";
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}

export async function apiFetch<T>(path: string, opts: FetchOpts = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (!opts.isFormData) headers["Content-Type"] = "application/json";
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  let res: Response;
  try {
    res = await fetch(`${apiUrl()}${path}`, {
      method: opts.method ?? "GET",
      headers,
      body: opts.isFormData
        ? (opts.body as FormData)
        : opts.body !== undefined
          ? JSON.stringify(opts.body)
          : undefined,
    });
  } catch {
    throw new ApiError(0, `Tidak dapat terhubung ke backend di ${apiUrl()}. Pastikan backend Express berjalan.`);
  }
  const text = await res.text();
  let json: { data?: T; error?: string } | null = null;
  try {
    json = text ? (JSON.parse(text) as { data?: T; error?: string }) : null;
  } catch {
    json = null;
  }
  if (!res.ok) {
    throw new ApiError(res.status, json?.error || `Permintaan gagal (${res.status}).`);
  }
  // Sukses: envelope {data} atau objek mentah (mis. /health).
  if (json && "data" in json) return json.data as T;
  return (json ?? ({} as T)) as T;
}

async function list<T>(path: string, token: string | null): Promise<T[]> {
  const data = await apiFetch<T[] | { data: T[] }>(path, { token });
  return Array.isArray(data) ? data : [];
}

// --- Profil & kesehatan ---
export async function getHealth(): Promise<HealthStatus> {
  return apiFetch<HealthStatus>("/health");
}
export async function getMe(token: string | null): Promise<Profile> {
  return apiFetch<Profile>("/me", { token });
}
export async function updateMe(token: string | null, body: { full_name: string }): Promise<Profile> {
  return apiFetch<Profile>("/me", { method: "PUT", body, token });
}

// --- Dashboard ---
export async function getDashboardStats(token: string | null): Promise<DashboardStats> {
  return apiFetch<DashboardStats>("/dashboard/stats", { token });
}

// --- Laporan ---
export async function listReports(
  token: string | null,
  params?: { type?: string; status?: string; user_id?: string; from?: string; to?: string; limit?: number },
): Promise<ActivityReport[]> {
  return list<ActivityReport>(`/reports${buildQuery(params)}`, token);
}

export async function createReport(
  token: string | null,
  body: {
    activity_type: string;
    target_id: string;
    schedule_id?: string | null;
    quantity?: number | null;
    unit: string;
    feed_type?: string;
    plant_type?: string;
    notes?: string;
    performed_at: string;
    resubmission_of?: string;
  },
): Promise<ActivityReport> {
  return apiFetch<ActivityReport>("/reports", { method: "POST", body, token });
}

export async function verifyReport(
  token: string | null,
  reportId: string,
  body: { status: "approved" | "rejected"; notes?: string },
): Promise<{ report: ActivityReport; verification: ActivityVerification }> {
  return apiFetch(`/reports/${reportId}/verify`, { method: "POST", body, token });
}

export async function exportReportsCsv(token: string | null, params?: { type?: string; from?: string; to?: string }): Promise<Blob> {
  const res = await fetch(`${apiUrl()}/reports/export.csv${buildQuery(params)}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new ApiError(res.status, `Export CSV gagal (${res.status}).`);
  return res.blob();
}

// --- Verifikasi ---
export async function listVerifications(token: string | null): Promise<VerificationItem[]> {
  return list<VerificationItem>("/verifications", token);
}

// --- Jadwal ---
export async function listSchedules(token: string | null): Promise<ActivitySchedule[]> {
  return list<ActivitySchedule>("/schedules", token);
}
export async function createSchedule(
  token: string | null,
  body: { activity_type: string; target_id: string; assigned_to: string | null; scheduled_time: string; recurrence: string; weekday?: number | null; notes?: string },
): Promise<ActivitySchedule> {
  return apiFetch<ActivitySchedule>("/schedules", { method: "POST", body, token });
}
export async function updateSchedule(
  token: string | null,
  id: string,
  body: Partial<{ activity_type: string; target_id: string; assigned_to: string | null; scheduled_time: string; recurrence: string; weekday: number | null; notes: string; is_active: boolean }>,
): Promise<ActivitySchedule> {
  return apiFetch<ActivitySchedule>(`/schedules/${id}`, { method: "PUT", body, token });
}
export async function deleteSchedule(token: string | null, id: string): Promise<void> {
  await apiFetch(`/schedules/${id}`, { method: "DELETE", token });
}

// --- Foto ---
export async function listPhotos(
  token: string | null,
  params?: { type?: string; user_id?: string; date?: string; limit?: number },
): Promise<PhotoWithReport[]> {
  return list<PhotoWithReport>(`/photos${buildQuery(params)}`, token);
}
export async function uploadPhoto(
  token: string | null,
  reportId: string,
  file: File,
  takenAt?: string | null,
): Promise<unknown> {
  const form = new FormData();
  form.append("photo", file);
  form.append("report_id", reportId);
  if (takenAt) form.append("taken_at", takenAt);
  return apiFetch("/photos/upload", { method: "POST", body: form, token, isFormData: true });
}

// --- Notifikasi ---
export async function listNotifications(token: string | null): Promise<{ items: AppNotification[]; unread: number }> {
  const res = await fetch(`${apiUrl()}/notifications`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    const j = await res.json().catch(() => null);
    throw new ApiError(res.status, j?.error || `Gagal memuat notifikasi (${res.status}).`);
  }
  const json = (await res.json()) as { data: AppNotification[]; meta?: { unread?: number } };
  return { items: json.data ?? [], unread: json.meta?.unread ?? json.data.filter((n) => !n.is_read).length };
}
export async function markNotificationRead(token: string | null, id: string): Promise<void> {
  await apiFetch(`/notifications/${id}/read`, { method: "POST", token });
}
export async function markAllNotificationsRead(token: string | null): Promise<void> {
  await apiFetch("/notifications/read-all", { method: "POST", token });
}

// --- Pengguna (admin) ---
export async function listUsers(token: string | null): Promise<Profile[]> {
  return list<Profile>("/users", token);
}
export async function createUser(
  token: string | null,
  body: { full_name: string; email: string; password: string; role: string },
): Promise<Profile> {
  return apiFetch<Profile>("/users", { method: "POST", body, token });
}
export async function updateUser(
  token: string | null,
  id: string,
  body: { full_name?: string; role?: string; is_active?: boolean },
): Promise<Profile> {
  return apiFetch<Profile>(`/users/${id}`, { method: "PUT", body, token });
}

// --- Kandang & lahan ---
export async function listCoops(token: string | null): Promise<Coop[]> {
  return list<Coop>("/coops", token);
}
export async function createCoop(token: string | null, body: { name: string; description?: string }): Promise<Coop> {
  return apiFetch<Coop>("/coops", { method: "POST", body, token });
}
export async function updateCoop(token: string | null, id: string, body: { name?: string; description?: string }): Promise<Coop> {
  return apiFetch<Coop>(`/coops/${id}`, { method: "PUT", body, token });
}
export async function deleteCoop(token: string | null, id: string): Promise<void> {
  await apiFetch(`/coops/${id}`, { method: "DELETE", token });
}
export async function listPlots(token: string | null): Promise<FarmPlot[]> {
  return list<FarmPlot>("/plots", token);
}
export async function createPlot(
  token: string | null,
  body: { name: string; description?: string; plant_type?: string },
): Promise<FarmPlot> {
  return apiFetch<FarmPlot>("/plots", { method: "POST", body, token });
}
export async function updatePlot(
  token: string | null,
  id: string,
  body: { name?: string; description?: string; plant_type?: string },
): Promise<FarmPlot> {
  return apiFetch<FarmPlot>(`/plots/${id}`, { method: "PUT", body, token });
}
export async function deletePlot(token: string | null, id: string): Promise<void> {
  await apiFetch(`/plots/${id}`, { method: "DELETE", token });
}

// --- Log (admin) ---
export async function listLogs(token: string | null): Promise<ActivityLog[]> {
  return list<ActivityLog>("/logs", token);
}
