import dotenv from "dotenv";

dotenv.config();

export const env = {
  SUPABASE_URL: process.env.SUPABASE_URL || "",
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || "",
  PORT: Number(process.env.PORT || 4000),
  CORS_ORIGIN: process.env.CORS_ORIGIN || "http://localhost:3000",
  CRON_SECRET: process.env.CRON_SECRET || "",
};

/** Daftar variabel wajib yang belum terisi. Tidak melempar error agar
 *  server tetap bisa boot (mis. untuk /health) dengan nilai placeholder. */
export function missingRequiredEnv(): string[] {
  const required: (keyof typeof env)[] = [
    "SUPABASE_URL",
    "SUPABASE_SERVICE_ROLE_KEY",
    "SUPABASE_ANON_KEY",
  ];
  return required.filter((k) => !env[k]);
}

export function isSupabaseConfigured(): boolean {
  return missingRequiredEnv().length === 0;
}
