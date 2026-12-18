"use client";
/**
 * GEMBBIRA — navbar bawah adaptasi web dari ExpoKit BottomNav varian
 * "floating": kapsul melayang, hanya tab aktif yang menampilkan label
 * (pil lembut melebar), tombol aksi tengah oranye pekat berpendar,
 * dan badge angka yang muncul dengan animasi pop.
 *
 * Tab: Beranda · Pakan · [Lapor/Verifikasi] · Siram · Profil.
 * Badge: Profil = notifikasi belum dibaca; tombol tengah super admin
 * = laporan menunggu verifikasi.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardCheck, Droplets, Home, Plus, User, UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { listNotifications, listReports } from "@/lib/api";

const LEFT_TABS = [
  { href: "/dashboard", label: "Beranda", icon: Home },
  { href: "/pakan", label: "Pakan", icon: UtensilsCrossed },
];
const RIGHT_TABS = [
  { href: "/penyiraman", label: "Siram", icon: Droplets },
  { href: "/profil", label: "Profil", icon: User },
];

export function BottomNav({
  previewPath,
  static: isStatic,
  previewBadges,
}: {
  previewPath?: string;
  static?: boolean;
  previewBadges?: { unread: number; pending: number };
} = {}) {
  const realPathname = usePathname();
  const pathname = previewPath ?? realPathname;
  const { user, token } = useAuth();
  const isSuperAdmin = previewBadges ? previewBadges.pending > 0 : user?.role === "super_admin";
  const [unread, setUnread] = useState(previewBadges?.unread ?? 0);
  const [pending, setPending] = useState(previewBadges?.pending ?? 0);

  // Badge: muat ulang tiap pindah halaman, gagal diam-diam (badge opsional).
  useEffect(() => {
    if (!token || previewPath) return;
    let alive = true;
    listNotifications(token)
      .then(({ unread: n }) => alive && setUnread(n))
      .catch(() => {});
    if (isSuperAdmin) {
      listReports(token, { limit: 500 })
        .then((reports) => alive && setPending(reports.filter((r) => r.status === "pending_verification").length))
        .catch(() => {});
    }
    return () => {
      alive = false;
    };
  }, [token, pathname, isSuperAdmin, previewPath]);

  return (
    <nav
      aria-label="Navigasi bawah"
      className={
        isStatic
          ? "relative mx-4 mb-6 w-[calc(100%-2rem)] rounded-full border border-border bg-card shadow-[0_12px_36px_rgba(28,25,23,0.18)]"
          : "fixed left-1/2 z-40 w-[calc(100%-2rem)] max-w-[448px] -translate-x-1/2 rounded-full border border-border bg-card/95 shadow-[0_12px_36px_rgba(28,25,23,0.18)] backdrop-blur"
      }
      style={isStatic ? undefined : { bottom: "calc(1rem + env(safe-area-inset-bottom, 0px))" }}
    >
      <div className="flex h-16 items-stretch px-1.5 py-1.5">
        {LEFT_TABS.map((item) => (
          <TabLink key={item.href} {...item} active={pathname === item.href} />
        ))}

        {/* Tombol aksi tengah: oranye pekat berpendar, tidak pernah jadi tab aktif */}
        <Link
          href={isSuperAdmin ? "/verifikasi" : "/lapor"}
          aria-label={isSuperAdmin ? "Verifikasi laporan" : "Lapor aktivitas"}
          className="relative flex w-16 shrink-0 flex-col items-center justify-center"
        >
          <span className="relative flex size-12 -translate-y-4 items-center justify-center rounded-full bg-primary text-white shadow-[0_10px_24px_rgba(249,115,22,0.55)] ring-4 ring-cream transition-transform duration-200 active:scale-90">
            {isSuperAdmin ? <ClipboardCheck className="size-6" /> : <Plus className="size-6" />}
            {isSuperAdmin && pending > 0 && <Badge count={pending} />}
          </span>
          <span
            className={cn(
              "absolute bottom-0.5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold",
              pathname === (isSuperAdmin ? "/verifikasi" : "/lapor") ? "text-primary" : "text-muted",
            )}
          >
            {isSuperAdmin ? "Verifikasi" : "Lapor"}
          </span>
        </Link>

        {RIGHT_TABS.map((item) => (
          <TabLink
            key={item.href}
            {...item}
            active={pathname === item.href}
            badge={item.href === "/profil" ? unread : 0}
          />
        ))}
      </div>
    </nav>
  );
}

function Badge({ count }: { count: number }) {
  return (
    <span
      aria-label={`${count} belum dibaca`}
      className="badge-pop absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#dc2626] px-1 text-[11px] font-bold text-white ring-2 ring-card"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

function TabLink({
  href,
  label,
  icon: Icon,
  active,
  badge = 0,
}: {
  href: string;
  label: string;
  icon: typeof Home;
  active: boolean;
  badge?: number;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex items-center justify-center gap-1.5 rounded-full transition-all duration-500 ease",
        active ? "flex-[1.7] bg-primary/10 text-primary" : "flex-1 text-muted",
      )}
    >
      <span className="relative">
        <Icon className={cn("size-6 transition-transform duration-500 ease", active && "scale-110")} />
        {badge > 0 && <Badge count={badge} />}
      </span>
      {/* Hanya label tab aktif yang tampil (ciri varian floating) */}
      <span
        className={cn(
          "overflow-hidden whitespace-nowrap text-[13px] font-bold transition-all duration-500 ease",
          active ? "max-w-24 opacity-100" : "max-w-0 opacity-0",
        )}
      >
        {label}
      </span>
    </Link>
  );
}
