"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sprout } from "lucide-react";
import { Button, Card, Field, Input } from "@/components/ui";
import { useToast } from "@/components/toast";
import { useAuth } from "@/lib/auth";
import { getSupabaseBrowser } from "@/lib/supabase";
import { withTimeout } from "@/lib/utils";
import { ConfigError } from "@/components/ConfigError";

export default function LoginPage() {
  const router = useRouter();
  const toast = useToast();
  const { user, configError, refresh, loading: authLoading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  // Sudah masuk tapi nyasar ke /login (mis. redirect saat sesi diperiksa):
  // kembalikan ke dashboard, jangan tampilkan form login lagi.
  useEffect(() => {
    if (user) router.replace("/dashboard");
  }, [user, router]);

  if (configError.length > 0) return <ConfigError missing={configError} />;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const sb = getSupabaseBrowser();
    if (!sb) {
      toast("Supabase belum dikonfigurasi.", "err");
      setBusy(false);
      return;
    }
    try {
      const { data, error } = await withTimeout(
        sb.auth.signInWithPassword({ email, password }),
        30_000,
        "Koneksi terlalu lama merespons. Periksa sinyalmu lalu coba lagi.",
      );
      if (error || !data.user) {
        toast(error?.message ?? "Gagal masuk. Periksa email dan kata sandi.", "err");
        return;
      }
      await withTimeout(refresh(), 30_000, "Koneksi terlalu lama merespons. Periksa sinyalmu lalu coba lagi.");
      toast("Berhasil masuk.");
      router.push("/dashboard");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal masuk. Coba lagi.", "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center bg-shell px-4 py-8">
      <p className="absolute inset-x-0 top-4 hidden text-center text-xs text-muted sm:block">
        Dirancang untuk HP — buka di ponsel untuk pengalaman penuh
      </p>
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 flex items-center justify-center gap-2">
          <span className="flex size-11 items-center justify-center rounded-xl bg-forest text-white">
            <Sprout className="size-6" />
          </span>
          <span className="text-xl font-bold tracking-wide">GEMBBIRA</span>
        </Link>
        <Card className="p-6">
          <h1 className="text-xl font-bold">Masuk</h1>
          <p className="mt-1 text-sm text-muted">Masuk dengan akun Supabase Anda.</p>
          <form onSubmit={submit} className="mt-5 space-y-4">
            <Field label="Email">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@gembbira.id"
                autoComplete="email"
                enterKeyHint="next"
                required
              />
            </Field>
            <Field label="Kata Sandi">
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                enterKeyHint="go"
                required
              />
            </Field>
            <Button type="submit" variant="accent" pill block size="lg" loading={busy} disabled={authLoading}>
              {busy ? "Memproses" : "Masuk"}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted">
            Akun dibuat oleh admin — hubungi admin jika belum punya akun.
          </p>
        </Card>
      </div>
    </div>
  );
}
