/**
 * Lapisan data: memakai Supabase saat env var tersedia, jika tidak memakai
 * data demo dari lib/store.ts (mode demo, tanpa konfigurasi).
 * Fungsi-fungsi Supabase di bawah ini adalah jalur nyata saat terhubung;
 * halaman-halaman memakai store demo di sisi klien agar tetap berfungsi penuh.
 */
import { getSupabaseBrowser, isSupabaseConfigured } from "./supabase";
import type { ActivityReport } from "./types";

export async function fetchReportsFromSupabase(): Promise<ActivityReport[]> {
  const sb = getSupabaseBrowser();
  if (!sb) return [];
  const { data, error } = await sb.from("activity_reports").select("*, activity_photos(*)").order("submitted_at", { ascending: false }).limit(100);
  if (error) throw error;
  return (data ?? []).map((r: Record<string, unknown>) => ({
    id: String(r.id), schedule_id: (r.schedule_id as string) ?? null, activity_type: r.activity_type as ActivityReport["activity_type"],
    target_id: String(r.target_id), target_name: "", user_id: String(r.user_id), user_name: "",
    quantity: (r.quantity as number) ?? null, unit: (r.unit as string) ?? "", notes: (r.notes as string) ?? "",
    performed_at: String(r.performed_at), submitted_at: String(r.submitted_at), status: r.status as ActivityReport["status"],
    created_at: String(r.created_at), photos: [],
  }));
}
export function usingSupabase(): boolean { return isSupabaseConfigured(); }
