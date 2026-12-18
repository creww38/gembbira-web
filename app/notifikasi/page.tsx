"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { Button, EmptyState } from "@/components/ui";
import { useToast } from "@/components/toast";
import { useAuth } from "@/lib/auth";
import { listNotifications, markAllNotificationsRead, markNotificationRead, deleteNotification, clearReadNotifications } from "@/lib/api";
import { fmtDateTime } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/lib/types";
import { BadgeCheck, Bell, ChevronLeft, ClipboardCheck, LogIn, Trash2, XCircle } from "lucide-react";

/**
 * Gaya avatar notifikasi ala ExpoKit Avatar: lingkaran ikon dengan cincin
 * story oranye saat belum dibaca, cincin rambut tenang saat sudah dibaca
 * (ring "seen"). Warna/ikon mengikuti jenis notifikasi.
 */
function notifStyle(title: string): { Icon: typeof Bell; color: string } {
  if (title.includes("menunggu verifikasi")) return { Icon: ClipboardCheck, color: "#f59e0b" };
  if (title.includes("disetujui")) return { Icon: BadgeCheck, color: "#22c55e" };
  if (title.includes("ditolak")) return { Icon: XCircle, color: "#ef4444" };
  if (title.includes("login")) return { Icon: LogIn, color: "#0ea5e9" };
  return { Icon: Bell, color: "#f97316" };
}

function relativeTime(iso: string): string {
  const diffMin = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (diffMin < 1) return "Baru saja";
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} hari lalu`;
  return fmtDateTime(iso);
}

export default function NotifikasiPage() {
  const { token } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const { items: list, unread: u } = await listNotifications(token);
      setItems(list);
      setUnread(u);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat notifikasi.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, [load]);

  async function open(item: AppNotification) {
    if (!token || item.is_read) return;
    try {
      await markNotificationRead(token, item.id);
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)));
      setUnread((u) => Math.max(0, u - 1));
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menandai dibaca.", "err");
    }
  }

  async function markAll() {
    if (!token) return;
    try {
      await markAllNotificationsRead(token);
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnread(0);
      toast("Semua notifikasi ditandai dibaca.");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menandai semua dibaca.", "err");
    }
  }

  async function removeItem(item: AppNotification) {
    if (!token) return;
    try {
      await deleteNotification(token, item.id);
      setItems((prev) => prev.filter((n) => n.id !== item.id));
      if (!item.is_read) setUnread((u) => Math.max(0, u - 1));
      toast("Notifikasi dihapus.");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menghapus notifikasi.", "err");
    }
  }

  async function clearRead() {
    if (!token) return;
    try {
      const n = await clearReadNotifications(token);
      setItems((prev) => prev.filter((x) => !x.is_read));
      toast(n > 0 ? `${n} notifikasi yang sudah dibaca dihapus.` : "Tidak ada notifikasi yang sudah dibaca.");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menghapus notifikasi.", "err");
    }
  }

  const readCount = items.filter((n) => n.is_read).length;

  return (
    <AppShell title="Notifikasi" subtitle={unread > 0 ? `${unread} belum dibaca` : "Semua notifikasi sudah dibaca."}>
      <Link href="/dashboard" className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary">
        <ChevronLeft className="size-5" /> Kembali ke Beranda
      </Link>
      {(unread > 0 || readCount > 0) && (
        <div className="mb-4 flex gap-2">
          {unread > 0 && (
            <Button variant="outline" className="flex-1" onClick={() => void markAll()}>
              Tandai semua dibaca
            </Button>
          )}
          {readCount > 0 && (
            <Button variant="outline" className="flex-1" onClick={() => void clearRead()}>
              <Trash2 className="size-4" /> Hapus sudah dibaca ({readCount})
            </Button>
          )}
        </div>
      )}
      {loading ? (
        <p className="py-8 text-center text-sm text-muted">Memuat notifikasi…</p>
      ) : error ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>
      ) : items.length ? (
        <ul className="overflow-hidden rounded-3xl border border-border bg-card shadow-[0_2px_10px_rgba(28,25,23,0.06)]">
          {items.map((n) => {
            const { Icon, color } = notifStyle(n.title);
            return (
              <li
                key={n.id}
                className={cn(
                  "relative flex items-start gap-1 after:absolute after:bottom-0 after:left-[76px] after:right-0 after:h-px after:bg-border last:after:hidden",
                  !n.is_read && "bg-light/40",
                )}
              >
                <button onClick={() => void open(n)} className="flex min-w-0 flex-1 items-start gap-3 p-4 text-left">
                  {/* Avatar notifikasi: cincin story = belum dibaca */}
                  <span
                    aria-hidden
                    className={cn(
                      "shrink-0 rounded-full p-[2.5px]",
                      n.is_read ? "border border-border" : "border-2 border-primary",
                    )}
                  >
                    <span
                      className="flex size-11 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: color }}
                    >
                      <Icon className="size-5" />
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                      <span className={cn("text-[15px] text-ink", n.is_read ? "font-medium" : "font-bold")}>
                        {n.title}
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5 pt-0.5 text-xs text-muted">
                        {relativeTime(n.created_at)}
                        {!n.is_read && <span aria-label="Belum dibaca" className="size-2.5 rounded-full bg-primary" />}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-muted">{n.message}</span>
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="Hapus notifikasi"
                  onClick={() => void removeItem(n)}
                  className="mr-2 mt-3 shrink-0 rounded-lg p-2 text-muted hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title="Tidak ada notifikasi" desc="Notifikasi verifikasi dan jadwal akan muncul di sini." />
      )}
    </AppShell>
  );
}
