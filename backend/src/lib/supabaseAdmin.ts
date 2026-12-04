import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "../config";

let adminClient: SupabaseClient | null = null;
let anonClient: SupabaseClient | null = null;

/** Client service-role (bypass RLS). Dipakai untuk semua akses data server.
 *  Dibuat lazy agar server tetap boot walau env masih placeholder.
 *  JANGAN PERNAH log key di sini. */
export function getAdmin(): SupabaseClient {
  if (!adminClient) {
    adminClient = createClient(
      env.SUPABASE_URL || "https://placeholder.supabase.co",
      env.SUPABASE_SERVICE_ROLE_KEY || "placeholder",
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
  }
  return adminClient;
}

/** Client anon — hanya untuk memverifikasi JWT pengguna (auth.getUser). */
export function getAnon(): SupabaseClient {
  if (!anonClient) {
    anonClient = createClient(
      env.SUPABASE_URL || "https://placeholder.supabase.co",
      env.SUPABASE_ANON_KEY || "placeholder",
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
  }
  return anonClient;
}

export const PHOTOS_BUCKET = "activity-documentation";
