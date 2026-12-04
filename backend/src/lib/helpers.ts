import type { SupabaseClient } from "@supabase/supabase-js";
import { PHOTOS_BUCKET } from "./supabaseAdmin";

/** Peta pembantu untuk memperkaya baris laporan/foto dengan nama target & pengguna. */

export interface TargetMaps {
  coops: Map<string, string>;
  plots: Map<string, string>;
  profiles: Map<string, { full_name: string; email: string }>;
}

export async function loadMaps(admin: SupabaseClient): Promise<TargetMaps> {
  const [coops, plots, profiles] = await Promise.all([
    admin.from("coops").select("id, name"),
    admin.from("farm_plots").select("id, name"),
    admin.from("profiles").select("id, full_name, email"),
  ]);
  const maps: TargetMaps = {
    coops: new Map(),
    plots: new Map(),
    profiles: new Map(),
  };
  for (const c of coops.data ?? []) maps.coops.set(c.id, c.name);
  for (const p of plots.data ?? []) maps.plots.set(p.id, p.name);
  for (const p of profiles.data ?? [])
    maps.profiles.set(p.id, { full_name: p.full_name, email: p.email });
  return maps;
}

/** Tugas ayam (kandang) vs tugas tanaman (lahan). */
const CHICKEN_TASKS = new Set(["feeding", "cleaning", "egg_count"]);

export function targetName(
  maps: TargetMaps,
  activityType: string,
  targetId: string,
): string {
  if (CHICKEN_TASKS.has(activityType)) return maps.coops.get(targetId) ?? "";
  return maps.plots.get(targetId) ?? "";
}

/** Label Indonesia untuk 6 tugas rutin piket. */
export const ACTIVITY_LABEL_BACKEND: Record<string, string> = {
  feeding: "Pemberian Pakan",
  watering: "Penyiraman",
  cleaning: "Bersihkan Kotoran",
  egg_count: "Catat Telur",
  weeding: "Bersihkan Rumput",
  pest_monitoring: "Pantau Hama",
};

export function activityLabel(activityType: string): string {
  return ACTIVITY_LABEL_BACKEND[activityType] ?? activityType;
}

export async function signedPhotoUrl(
  admin: SupabaseClient,
  storagePath: string,
): Promise<string> {
  const { data } = await admin.storage
    .from(PHOTOS_BUCKET)
    .createSignedUrl(storagePath, 3600);
  return data?.signedUrl ?? "";
}

export interface PhotoRow {
  id: string;
  report_id: string;
  storage_path: string;
  original_filename: string;
  exif_taken_at?: string | null;
  created_at: string;
}

export async function mapPhoto(
  admin: SupabaseClient,
  row: PhotoRow,
): Promise<Record<string, unknown>> {
  return {
    id: row.id,
    report_id: row.report_id,
    storage_path: row.storage_path,
    original_filename: row.original_filename,
    url: await signedPhotoUrl(admin, row.storage_path),
    taken_at: row.exif_taken_at ?? null,
    created_at: row.created_at,
  };
}

export interface ReportRow {
  id: string;
  schedule_id?: string | null;
  activity_type: string;
  target_id: string;
  user_id: string;
  quantity: number | null;
  unit: string;
  feed_type?: string | null;
  plant_type?: string | null;
  notes: string;
  performed_at: string;
  submitted_at: string;
  status: string;
  created_at: string;
  resubmission_of?: string | null;
}

export async function mapReport(
  admin: SupabaseClient,
  row: ReportRow,
  maps: TargetMaps,
  photosByReport: Map<string, PhotoRow[]>,
): Promise<Record<string, unknown>> {
  const photos = photosByReport.get(row.id) ?? [];
  return {
    id: row.id,
    schedule_id: row.schedule_id ?? null,
    activity_type: row.activity_type,
    target_id: row.target_id,
    target_name: targetName(maps, row.activity_type, row.target_id),
    user_id: row.user_id,
    user_name: maps.profiles.get(row.user_id)?.full_name ?? "",
    quantity: row.quantity,
    unit: row.unit,
    feed_type: row.feed_type ?? "",
    plant_type: row.plant_type ?? "",
    notes: row.notes,
    performed_at: row.performed_at,
    submitted_at: row.submitted_at,
    status: row.status,
    created_at: row.created_at,
    photos: await Promise.all(photos.map((p) => mapPhoto(admin, p))),
    resubmission_of: row.resubmission_of ?? null,
  };
}

/** Ambil semua foto untuk daftar laporan, dikelompokkan per report_id. */
export async function photosForReports(
  admin: SupabaseClient,
  reportIds: string[],
): Promise<Map<string, PhotoRow[]>> {
  const map = new Map<string, PhotoRow[]>();
  if (reportIds.length === 0) return map;
  const { data } = await admin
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

export async function logActivity(
  admin: SupabaseClient,
  userId: string | null,
  action: string,
  description: string,
): Promise<void> {
  await admin
    .from("activity_logs")
    .insert({ user_id: userId, action, description });
}
