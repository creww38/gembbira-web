/** Konfigurasi frontend: cek env wajib + URL backend. */
export function missingVars(): string[] {
  const missing: string[] = [];
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  return missing;
}

export function apiUrl(): string {
  // Default: backend yang sudah live di Vercel. Frontend lokal tanpa
  // .env.local pun langsung memakai API deploy, bukan localhost:4000.
  // (Di Vercel, NEXT_PUBLIC_API_URL=/api/v1 dari env var — lihat DEPLOY_VERCEL.md.)
  return process.env.NEXT_PUBLIC_API_URL || "https://gembbira-web.vercel.app/api/v1";
}

export function supabaseUrl(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
}

export function supabaseAnonKey(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
}
