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
import { ChevronLeft, Trash2 } from "lucide-react";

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
        <ul className="space-y-3">
          {items.map((n) => (
            <li
              key={n.id}
              className={cn(
                "flex items-start gap-1 rounded-2xl border border-border bg-white",
                !n.is_read && "border-primary/40 bg-light/40",
              )}
            >
              <button
                onClick={() => void open(n)}
                className="min-w-0 flex-1 p-4 text-left"
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="font-bold text-ink">{n.title}</span>
                  {!n.is_read && <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-primary" />}
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-muted">{n.message}</span>
                <span className="mt-1.5 block text-xs text-muted">{fmtDateTime(n.created_at)}</span>
              </button>
              <button
                type="button"
                aria-label="Hapus notifikasi"
                onClick={() => void removeItem(n)}
                className="mt-3 mr-2 shrink-0 rounded-lg p-2 text-muted hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Tidak ada notifikasi" desc="Notifikasi verifikasi dan jadwal akan muncul di sini." />
      )}
    </AppShell>
  );
}
