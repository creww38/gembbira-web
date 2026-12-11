"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ClipboardCheck, Droplets, Home, Plus, Sprout, User, UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth, useCurrentUser } from "@/lib/auth";
import { listNotifications } from "@/lib/api";
import { useToast } from "./toast";
import { ConfigError } from "./ConfigError";

export { useCurrentUser };

const TABS = [
  { href: "/dashboard", label: "Beranda", icon: Home },
  { href: "/pakan", label: "Pakan", icon: UtensilsCrossed },
  { href: "/penyiraman", label: "Siram", icon: Droplets },
  { href: "/profil", label: "Profil", icon: User },
];

export function AppShell({ children, title, subtitle }: { children: ReactNode; title: string; subtitle?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, token, loading, configError, apiError } = useAuth();
  const toast = useToast();
  const [unread, setUnread] = useState(0);
  // ID notifikasi yang sudah dilihat — polling pertama jadi baseline (tidak
  // di-toast), polling berikutnya hanya me-toast notifikasi BARU yang belum dibaca.
  const seenIds = useRef<Set<string> | null>(null);

  useEffect(() => {
    // Tunggu pemeriksaan sesi selesai dulu: tanpa guard `loading`, halaman
    // yang dibuka langsung (mis. /riwayat setelah refresh) langsung
    // melempar ke /login padahal sesi masih diperiksa — pengguna merasa
    // "keluar dari aplikasi".
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (!token) return;
    let alive = true;
    const poll = async () => {
      try {
        const { items, unread: u } = await listNotifications(token);
        if (!alive) return;
        setUnread(u);
        const ids = new Set(items.map((n) => n.id));
        if (seenIds.current === null) {
          seenIds.current = ids;
        } else {
          const fresh = items.filter((n) => !n.is_read && !seenIds.current!.has(n.id));
          seenIds.current = ids;
          // Jangan toast saat pengguna sedang melihat halaman notifikasi.
          if (pathname !== "/notifikasi") {
            for (const n of fresh.slice(0, 3)) {
              toast(`${n.title} — ${n.message}`, "info", { href: "/notifikasi" });
            }
            if (fresh.length > 3) {
              toast(`${fresh.length - 3} notifikasi baru lainnya.`, "info", { href: "/notifikasi" });
            }
          }
        }
      } catch {
        /* badge diam-diam kosong bila Supabase belum terjangkau */
      }
    };
    void poll();
    const t = setInterval(poll, 30_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [token, toast, pathname]);

  if (configError.length > 0) return <ConfigError missing={configError} />;
  if (apiError) return <ConfigError apiError={apiError} />;
  if (loading || !user) {
    // Layar muat bermerek (hijau, bukan krem polos) — tidak pernah terlihat
    // seperti halaman putih kosong bila pemeriksaan sesi agak lama.
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-forest text-white">
        <span className="flex size-20 items-center justify-center rounded-3xl bg-white/15">
          <Sprout className="size-11" />
        </span>
        <p className="mt-5 text-2xl font-bold tracking-wide">GEMBBIRA</p>
        <p className="mt-1 text-sm text-white/80">Memuat…</p>
      </div>
    );
  }

  const initials = user.full_name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("");
  // Indeks tab aktif untuk gelembung indikator animasi (ala CodePen navbar):
  // 0 Beranda, 1 Pakan, 2 tombol tengah (Lapor/Verifikasi), 3 Siram, 4 Profil.
  // -1 bila halaman saat ini bukan salah satu tab (indikator disembunyikan).
  const activeIdx =
    pathname === "/dashboard"
      ? 0
      : pathname === "/pakan"
        ? 1
        : pathname === "/lapor" || pathname === "/verifikasi"
          ? 2
          : pathname === "/penyiraman"
            ? 3
            : pathname === "/profil"
              ? 4
              : -1;

  return (
    <div className="min-h-dvh bg-shell">
      <p className="hidden px-4 pb-1 pt-4 text-center text-xs text-muted sm:block">
        Dirancang untuk HP — buka di ponsel untuk pengalaman penuh
      </p>
      <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-cream shadow-[0_0_40px_rgba(23,37,28,0.12)] sm:min-h-[calc(100dvh-2rem)]">
        <header
          className="sticky top-0 z-30 border-b border-border bg-white/95 backdrop-blur"
          style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
        >
          <div className="flex items-center gap-3 px-4 py-3">
            <Link href="/dashboard" className="flex min-w-0 flex-1 items-center gap-2">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-forest text-white">
                <Sprout className="size-6" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-base font-bold leading-tight tracking-wide text-ink">
                  GEMBBIRA
                </span>
                <span className="block truncate text-xs leading-tight text-muted">{title}</span>
              </span>
            </Link>
            <button
              aria-label={`Notifikasi, ${unread} belum dibaca`}
              onClick={() => router.push("/notifikasi")}
              className="relative flex min-h-11 min-w-11 items-center justify-center rounded-full text-ink"
            >
              <Bell className="size-6" />
              {unread > 0 && (
                <span className="absolute right-0.5 top-0.5 flex size-5 items-center justify-center rounded-full bg-[#dc2626] text-[11px] font-bold text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </button>
            <Link
              href="/profil"
              aria-label="Profil"
              className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-forest text-sm font-bold text-white"
            >
              {user?.avatar_url ? (
                <Image src={user.avatar_url} alt="Foto profil" width={44} height={44} className="size-11 object-cover" unoptimized />
              ) : (
                initials
              )}
            </Link>
          </div>
          {subtitle && <p className="truncate px-4 pb-3 text-sm text-muted">{subtitle}</p>}
        </header>

        <main className="flex-1 px-4 pb-28 pt-5">{children}</main>

        <footer className="px-4 pb-28 text-center text-xs text-muted">
          GEMBBIRA · Grow Better, Build Smarter · Asia/Jakarta (WIB)
        </footer>

        <nav
          aria-label="Navigasi bawah"
          className="fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 border-t border-border bg-white"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        >
          <div className="relative grid grid-cols-5 items-end">
            {/* Gelembung indikator animasi (ala CodePen navbar): bergeser ke tab
                aktif, ikon tab aktif naik ke dalam gelembung dan memutih. Saat
                tab tengah aktif, gelembung bersembunyi di balik tombol + itu. */}
            <span
              aria-hidden
              className="pointer-events-none absolute z-0 size-14 -translate-x-1/2 rounded-full bg-primary ring-4 ring-cream transition-[left,opacity] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
              style={{ left: `${(Math.max(activeIdx, 0) + 0.5) * 20}%`, top: -12, opacity: activeIdx === -1 ? 0 : 1 }}
            />
            {TABS.slice(0, 2).map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative z-10 flex min-h-14 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold transition-colors duration-300",
                    active ? "text-primary" : "text-muted",
                  )}
                >
                  <item.icon
                    className={cn(
                      "size-6 transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
                      active && "-translate-y-2.5 text-white",
                    )}
                  />
                  {item.label}
                </Link>
              );
            })}
            {user?.role === "super_admin" ? (
              <Link
                href="/verifikasi"
                aria-label="Verifikasi laporan"
                className="relative z-10 flex flex-col items-center justify-center pb-2"
              >
                <span className="flex size-14 -translate-y-3 items-center justify-center rounded-full bg-primary text-white shadow-lg ring-4 ring-cream transition-transform duration-200 active:scale-90">
                  <ClipboardCheck className="size-7" />
                </span>
                <span className={cn("text-[11px] font-semibold", pathname === "/verifikasi" ? "text-primary" : "text-muted")}>
                  Verifikasi
                </span>
              </Link>
            ) : (
              <Link
                href="/lapor"
                aria-label="Lapor aktivitas"
                className="relative z-10 flex flex-col items-center justify-center pb-2"
              >
                <span className="flex size-14 -translate-y-3 items-center justify-center rounded-full bg-primary text-white shadow-lg ring-4 ring-cream transition-transform duration-200 active:scale-90">
                  <Plus className="size-7" />
                </span>
                <span className={cn("text-[11px] font-semibold", pathname === "/lapor" ? "text-primary" : "text-muted")}>
                  Lapor
                </span>
              </Link>
            )}
            {TABS.slice(2).map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative z-10 flex min-h-14 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold transition-colors duration-300",
                    active ? "text-primary" : "text-muted",
                  )}
                >
                  <item.icon
                    className={cn(
                      "size-6 transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
                      active && "-translate-y-2.5 text-white",
                    )}
                  />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
