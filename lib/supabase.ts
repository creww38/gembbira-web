import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** Supabase (Auth + Database + Storage) — satu-satunya backend aplikasi (v3.0). */
export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

let browserClient: SupabaseClient | null = null;

export function getSupabaseBrowser(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!browserClient) {
    browserClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );
  }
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
  browserClient = null;
}
