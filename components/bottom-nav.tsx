"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardCheck, Droplets, Home, Plus, User, UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";

const TABS = [
  { href: "/dashboard", label: "Beranda", icon: Home },
  { href: "/pakan", label: "Pakan", icon: UtensilsCrossed },
  { href: "/penyiraman", label: "Siram", icon: Droplets },
  { href: "/profil", label: "Profil", icon: User },
];

/**
 * Navbar mengambang (floating pill): bar putih membulat yang melayang di
 * atas konten, tidak menempel ke tepi bawah layar.
 *
 * Hanya tombol tengah (+) yang oranye pekat. Sorotan tab aktif dibuat
 * lembut — pil oranye muda yang bergeser dengan transform (mulus, GPU) —
 * supaya tidak ada dua warna mencolok yang berebut perhatian. Ikon tab
 * aktif naik sedikit + membesar + jadi oranye.
 *
 * Props previewPath/static hanya untuk halaman pratinjau visual (/nav-preview):
 * previewPath menggantikan pathname agar tiap keadaan tab bisa dilihat,
 * static menampilkan nav di alur normal (bukan fixed).
 */
export function BottomNav({ previewPath, static: isStatic }: { previewPath?: string; static?: boolean } = {}) {
  const realPathname = usePathname();
  const pathname = previewPath ?? realPathname;
  const { user } = useAuth();

  // 0 Beranda, 1 Pakan, 2 tombol tengah, 3 Siram, 4 Profil; -1 = bukan tab.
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

  // Pil sorotan bergeser dengan transform (bukan left) supaya mulus (GPU).
  // Lebar nav diukur agar posisi tiap tab didapat dalam px.
  const navRef = useRef<HTMLDivElement>(null);
  const [navW, setNavW] = useState(0);
  const [lastIdx, setLastIdx] = useState(0);
  useEffect(() => {
    if (activeIdx !== -1) setLastIdx(activeIdx);
  }, [activeIdx]);
  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const measure = () => setNavW(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const shownIdx = activeIdx === -1 ? lastIdx : activeIdx;
  const colW = navW / 5;
  const pillX = shownIdx * colW + 6; // pil selebar kolom minus inset 6px
  const pillW = colW - 12;

  return (
    <nav
      aria-label="Navigasi bawah"
      className={
        isStatic
          ? "relative mx-4 mb-6 w-[calc(100%-2rem)] rounded-full border border-border bg-white shadow-[0_10px_30px_rgba(28,25,23,0.15)]"
          : "fixed left-1/2 z-40 w-[calc(100%-2rem)] max-w-[448px] -translate-x-1/2 rounded-full border border-border bg-white shadow-[0_10px_30px_rgba(28,25,23,0.15)]"
      }
      style={isStatic ? undefined : { bottom: "calc(1rem + env(safe-area-inset-bottom, 0px))" }}
    >
      <div ref={navRef} className="relative grid h-16 grid-cols-5">
        {navW > 0 && (
          <span
            aria-hidden
            className="pointer-events-none absolute left-0 top-2 z-0 rounded-full bg-primary/10 transition-[transform,opacity] duration-500 ease"
            style={{
              width: pillW,
              height: 48,
              transform: `translateX(${pillX}px)`,
              opacity: activeIdx === -1 || activeIdx === 2 ? 0 : 1,
            }}
          />
        )}
        {TABS.slice(0, 2).map((item) => (
          <TabLink key={item.href} href={item.href} label={item.label} icon={item.icon} active={pathname === item.href} />
        ))}
        {user?.role === "super_admin" ? (
          <Link
            href="/verifikasi"
            aria-label="Verifikasi laporan"
            className="relative z-10 flex h-16 flex-col items-center justify-center"
          >
            <span className="relative flex size-14 -translate-y-8 items-center justify-center rounded-full bg-primary text-white shadow-lg ring-4 ring-cream transition-transform duration-200 active:scale-90">
              <ClipboardCheck className="size-7" />
            </span>
            <span
              className={cn(
                "absolute bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold",
                pathname === "/verifikasi" ? "text-primary" : "text-muted",
              )}
            >
              Verifikasi
            </span>
          </Link>
        ) : (
          <Link
            href="/lapor"
            aria-label="Lapor aktivitas"
            className="relative z-10 flex h-16 flex-col items-center justify-center"
          >
            <span className="relative flex size-14 -translate-y-8 items-center justify-center rounded-full bg-primary text-white shadow-lg ring-4 ring-cream transition-transform duration-200 active:scale-90">
              <Plus className="size-7" />
            </span>
            <span
              className={cn(
                "absolute bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold",
                pathname === "/lapor" ? "text-primary" : "text-muted",
              )}
            >
              Lapor
            </span>
          </Link>
        )}
        {TABS.slice(2).map((item) => (
          <TabLink key={item.href} href={item.href} label={item.label} icon={item.icon} active={pathname === item.href} />
        ))}
      </div>
    </nav>
  );
}

function TabLink({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: typeof Home;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "relative z-10 flex h-16 flex-col items-center justify-center gap-0.5",
        active ? "text-primary" : "text-muted",
      )}
    >
      <Icon
        className={cn(
          "size-6 transition-all duration-500 ease",
          active && "-translate-y-1.5 scale-110",
        )}
      />
      <span className="text-[11px] font-semibold leading-none">{label}</span>
    </Link>
  );
}
