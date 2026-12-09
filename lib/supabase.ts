import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** Supabase (Auth + Database + Storage) — satu-satunya backend aplikasi (v3.0). */
export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

let browserClient: SupabaseClient | null = null;

export function getSupabaseBrowser(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  // Singleton disimpan di globalThis (bukan hanya variabel modul) supaya
  // tetap satu instance walau modul dievaluasi ulang (Fast Refresh / HMR)
  // — dua GoTrueClient dengan storage key yang sama akan saling berebut
  // sesi dan memicu peringatan "Multiple GoTrueClient instances".
  const g = globalThis as unknown as { __gembbira_sb?: SupabaseClient };
  if (!g.__gembbira_sb) {
    g.__gembbira_sb = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );
  }
  browserClient = g.__gembbira_sb;
  return browserClient;
}

/** Token JWT sesi aktif (dipakai halaman sebagai bukti login; API Supabase
 *  membaca sesi dari client yang sama). */
export async function getAccessToken(): Promise<string | null> {
  const sb = getSupabaseBrowser();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session?.access_token ?? null;
}

export async function signOut(): Promise<void> {
  const sb = getSupabaseBrowser();
  if (sb) await sb.auth.signOut();
  // JANGAN null-kan client: instance lama masih punya interval refresh yang
  // hidup; membuat client baru setelah logout = dua GoTrueClient aktif
  // dengan storage key yang sama (peringatan "Multiple GoTrueClient").
  // signOut() di atas sudah menghapus sesi dari storage.
}
