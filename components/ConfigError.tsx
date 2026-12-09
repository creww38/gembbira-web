"use client";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "./ui";

/**
 * Layar error konfigurasi: env Supabase hilang, atau Supabase tidak terjangkau.
 */
export function ConfigError({
  missing,
  apiError,
}: {
  missing?: string[];
  apiError?: string | null;
}) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-cream px-4 py-8">
      <div className="w-full max-w-md rounded-2xl border border-border bg-white p-6 text-center shadow-sm">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-100 text-red-700">
          <AlertTriangle className="size-6" />
        </span>
        <h1 className="mt-4 text-xl font-bold text-ink">Aplikasi belum bisa dibuka</h1>
        {apiError ? (
          <p className="mt-2 text-sm leading-relaxed text-muted">{apiError}</p>
        ) : (
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Variabel environment berikut belum diatur, jadi aplikasi tidak bisa terhubung ke Supabase:
          </p>
        )}
        {missing && missing.length > 0 && (
          <ul className="mt-4 space-y-2 text-left">
            {missing.map((v) => (
              <li key={v} className="rounded-xl bg-cream px-3 py-2.5 font-mono text-sm font-semibold text-ink">
                {v}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4 rounded-xl bg-cream px-4 py-3 text-left text-sm leading-relaxed text-muted">
          <p className="font-semibold text-ink">Cara memperbaikinya</p>
          <p className="mt-1">
            Isi di <code className="font-mono text-xs">.env.local</code> (frontend):
          </p>
          <p className="mt-1 font-mono text-xs">
            NEXT_PUBLIC_SUPABASE_URL
            <br />
            NEXT_PUBLIC_SUPABASE_ANON_KEY
          </p>
          {apiError && (
            <p className="mt-2">
              Supabase tidak dapat dijangkau dari aplikasi — periksa URL dan
              anon key di atas, lalu coba lagi.
            </p>
          )}
        </div>
        <Button className="mt-5 w-full" size="lg" onClick={() => window.location.reload()}>
          <RefreshCw className="size-5" /> Coba lagi
        </Button>
      </div>
    </div>
  );
}
