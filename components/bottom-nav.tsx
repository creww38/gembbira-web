"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardCheck, Droplets, Home, Plus, Sprout, User, UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";

const TABS = [
  { href: "/dashboard", label: "Beranda", icon: Home },
  { href: "/pakan", label: "Pakan", icon: UtensilsCrossed },
  { href: "/penyiraman", label: "Siram", icon: Droplets },
  { href: "/profil", label: "Profil", icon: User },
];

/**
 * Navigasi bawah ala CodePen "Animated mobile navbar" — 4 tab + tombol
 * tengah (+) yang simetris di tengah (grid 5 kolom: 2 kiri, tombol, 2 kanan).
 * Gelembung oranye bergeser dengan transform ke tab aktif (mulus, GPU);
 * ikon tab aktif naik 35px ke dalam gelembung dan memutih, labelnya muncul
 * dari bawah. Di halaman non-tab gelembung menghilang.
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

  // Gelembung bergeser dengan transform (bukan left) supaya mulus (GPU).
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
  const bubbleX = (shownIdx + 0.5) * (navW / 5) - 32; // 32 = setengah gelembung 64px

  return (
    <nav
      aria-label="Navigasi bawah"
      className={
        isStatic
          ? "relative w-full border-t border-border bg-white"
          : "fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 border-t border-border bg-white"
      }
      style={isStatic ? undefined : { paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div ref={navRef} className="relative grid h-[70px] grid-cols-5">
        {navW > 0 && (
          <span
            aria-hidden
            className="nav-bubble pointer-events-none absolute left-0 z-0 size-16 transition-[transform,opacity] duration-500 ease"
            style={{ top: -32, transform: `translateX(${bubbleX}px)`, opacity: activeIdx === -1 ? 0 : 1 }}
          />
        )}
        {TABS.slice(0, 2).map((item) => (
          <TabLink key={item.href} href={item.href} label={item.label} icon={item.icon} active={pathname === item.href} />
        ))}
        {user?.role === "super_admin" ? (
          <Link
            href="/verifikasi"
            aria-label="Verifikasi laporan"
            className="relative z-10 flex h-[70px] flex-col items-center justify-center"
          >
            <span className="nav-bubble relative flex size-16 -translate-y-[35px] items-center justify-center text-white shadow-lg transition-transform duration-200 active:scale-90">
              <ClipboardCheck className="size-7" />
            </span>
            <span
              className={cn(
                "absolute bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold text-primary transition-all duration-500 ease",
                pathname === "/verifikasi" ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
              )}
            >
              Verifikasi
            </span>
          </Link>
        ) : (
          <Link
            href="/lapor"
            aria-label="Lapor aktivitas"
            className="relative z-10 flex h-[70px] flex-col items-center justify-center"
          >
            <span className="nav-bubble relative flex size-16 -translate-y-[35px] items-center justify-center text-white shadow-lg transition-transform duration-200 active:scale-90">
              <Plus className="size-7" />
            </span>
            <span
              className={cn(
                "absolute bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold text-primary transition-all duration-500 ease",
                pathname === "/lapor" ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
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
        "relative z-10 flex h-[70px] flex-col items-center justify-center",
        active ? "text-primary" : "text-muted",
      )}
    >
      <span
        className={cn(
          "block transition-all duration-500 ease",
          active ? "-translate-y-[35px] text-white" : "translate-y-0",
        )}
      >
        <Icon className="size-6" />
      </span>
      <span
        className={cn(
          "absolute bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold transition-all duration-500 ease",
          active ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
        )}
      >
        {label}
      </span>
    </Link>
  );
}
