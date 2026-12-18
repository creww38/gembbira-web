"use client";
/**
 * GEMBBIRA — halaman Profil gaya ExpoKit: kepala profil avatar cincin
 * story (FotoProfilCard), statistik laporan, menu ListGroup iOS,
 * pratinjau notifikasi gaya avatar, dan Keluar dengan Dialog.
 */
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck, Bell, ClipboardCheck, Gamepad2, History, LogIn, LogOut, Settings, Trophy, User, XCircle,
} from "lucide-react";
import { AppShell, useCurrentUser } from "@/components/app-shell";
import { useConfirm } from "@/components/dialog";
import { ListGroup, ListItem } from "@/components/list-group";
import { FotoProfilCard, TemaCard } from "@/components/profile-custom";
import { Button, Card, Field, Input } from "@/components/ui";
import { useToast } from "@/components/toast";
import { useAuth } from "@/lib/auth";
import { listNotifications, listReports, updateMe } from "@/lib/api";
import { withTimeout } from "@/lib/utils";
import type { AppNotification } from "@/lib/types";

function notifAvatar(title: string): { Icon: typeof Bell; bg: string; color: string } {
  const t = title.toLowerCase();
  if (t.includes("menunggu verifikasi")) return { Icon: ClipboardCheck, bg: "#fef3c7", color: "#d97706" };
  if (t.includes("disetujui")) return { Icon: BadgeCheck, bg: "#dcfce7", color: "#16a34a" };
  if (t.includes("ditolak")) return { Icon: XCircle, bg: "#fee2e2", color: "#dc2626" };
  if (t.includes("login")) return { Icon: LogIn, bg: "#e0f2fe", color: "#0284c7" };
  return { Icon: Bell, bg: "#ffedd5", color: "#ea580c" };
}

export default function ProfilPage() {
  const { token, refresh, signOut } = useAuth();
  const user = useCurrentUser();
  const toast = useToast();
  const router = useRouter();
  const [confirm, confirmDialog] = useConfirm();
  const [name, setName] = useState("");
  const [nameSet, setNameSet] = useState(false);
  const [saving, setSaving] = useState(false);
  const [total, setTotal] = useState(0);
  const [approved, setApproved] = useState(0);
  const [pending, setPending] = useState(0);
  const [notifs, setNotifs] = useState<AppNotification[]>([]);

  useEffect(() => {
    if (user && !nameSet) {
      setName(user.full_name);
      setNameSet(true);
    }
  }, [user, nameSet]);

  const load = useCallback(async () => {
    if (!token || !user) return;
    try {
      const reports = await listReports(token, { user_id: user.id, limit: 200 });
      setTotal(reports.length);
      setApproved(reports.filter((r) => r.status === "approved").length);
      setPending(reports.filter((r) => r.status === "pending_verification").length);
    } catch {
      /* statistik opsional */
    }
    try {
      const { items } = await listNotifications(token);
      setNotifs(items.slice(0, 3));
    } catch {
      setNotifs([]);
    }
  }, [token, user]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !name.trim() || saving) return;
    setSaving(true);
    try {
      await toast.promise(
        (async () => {
          await withTimeout(
            updateMe(token, { full_name: name.trim() }),
            30_000,
            "Koneksi terlalu lama merespons. Periksa sinyalmu lalu coba lagi.",
          );
          await refresh();
        })(),
        {
          loading: "Menyimpan profil…",
          success: "Profil berhasil diperbarui.",
          error: (err) => (err instanceof Error ? err.message : "Gagal memperbarui profil."),
        },
      );
    } catch {
      /* pesan gagal sudah tampil di toast */
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    const ok = await confirm({
      title: "Keluar dari GEMBBIRA?",
      description: "Kamu perlu kata sandi untuk masuk lagi di perangkat ini.",
      confirmLabel: "Keluar",
      destructive: true,
    });
    if (!ok) return;
    await signOut();
    router.replace("/login");
  }

  if (!user) return null;
  const unread = notifs.filter((n) => !n.is_read).length;
  const stats: [number, string][] = [
    [total, "Laporan"],
    [approved, "Disetujui"],
    [pending, "Menunggu"],
  ];

  return (
    <AppShell title="Profil" subtitle="Akun dan aktivitasmu.">
      {/* Kepala profil: avatar cincin story + segel terverifikasi */}
      <FotoProfilCard />

      {/* Statistik laporan ala baris angka ProfileHeader (data nyata) */}
      <Card className="mb-5 px-4 py-4">
        <div className="flex items-start justify-around">
          {stats.map(([n, label]) => (
            <div key={label} className="flex flex-col items-center">
              <span className="text-xl font-bold tabular-nums text-ink">{n}</span>
              <span className="text-xs text-muted">{label}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Menu akun gaya iOS ListGroup */}
      <ListGroup header="Akun" className="mb-5">
        <ListItem
          icon={<Bell className="size-[18px]" />}
          iconColor="#f97316"
          title="Notifikasi"
          value={unread > 0 ? `${unread} baru` : undefined}
          href="/notifikasi"
        />
        <ListItem
          icon={<History className="size-[18px]" />}
          iconColor="#0284c7"
          title="Riwayat Laporan"
          href="/riwayat"
        />
        {user.role !== "super_admin" && (
          <ListItem
            icon={<Trophy className="size-[18px]" />}
            iconColor="#d97706"
            title="Quest Tim"
            href="/quest"
          />
        )}
        {user.role !== "super_admin" && (
          <ListItem
            icon={<Gamepad2 className="size-[18px]" />}
            iconColor="#16a34a"
            title="Minigame Kebun"
            href="/minigame"
          />
        )}
        <ListItem
          icon={<Settings className="size-[18px]" />}
          iconColor="#57534e"
          title="Pengaturan"
          href="/pengaturan"
        />
      </ListGroup>

      {/* Ubah nama */}
      <Card className="mb-5 p-5">
        <h2 className="mb-3 flex items-center gap-2 font-bold text-ink">
          <User className="size-5 text-primary" /> Nama Lengkap
        </h2>
        <form onSubmit={save} className="space-y-3">
          <Field label="Nama yang tampil di laporan">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Button type="submit" variant="accent" pill block size="lg" loading={saving}>
            {saving ? "Menyimpan" : "Simpan Perubahan"}
          </Button>
        </form>
      </Card>

      <TemaCard />

      {/* Pratinjau notifikasi gaya avatar */}
      <Card className="mb-5 overflow-hidden">
        <div className="flex items-center justify-between px-4 pt-4">
          <h2 className="font-bold text-ink">Notifikasi Terbaru</h2>
          <Link href="/notifikasi" className="text-sm font-semibold text-primary">
            Lihat semua
          </Link>
        </div>
        {notifs.length ? (
          <ul className="mt-1 divide-y divide-border">
            {notifs.map((n) => {
              const { Icon, bg, color } = notifAvatar(n.title);
              return (
                <li key={n.id} className="flex items-center gap-3 px-4 py-3">
                  <span
                    aria-hidden
                    className="flex size-11 shrink-0 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: bg,
                      color,
                      boxShadow: n.is_read
                        ? "0 0 0 1.5px var(--color-border)"
                        : "0 0 0 2.5px var(--color-primary), 0 0 0 5px var(--color-card)",
                    }}
                  >
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className={`block truncate text-sm text-ink ${n.is_read ? "font-medium" : "font-bold"}`}>
                      {n.title}
                    </span>
                    <span className="block truncate text-[13px] text-muted">{n.message}</span>
                  </span>
                  {!n.is_read && <span aria-hidden className="ml-auto size-2.5 shrink-0 rounded-full bg-primary" />}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="px-4 pb-4 pt-2 text-sm text-muted">Belum ada notifikasi.</p>
        )}
      </Card>

      {/* Keluar */}
      <ListGroup footer="Kamu perlu kata sandi untuk masuk lagi di perangkat ini.">
        <ListItem
          icon={<LogOut className="size-[18px]" />}
          iconColor="#dc2626"
          title="Keluar"
          destructive
          chevron={false}
          onPress={() => void logout()}
        />
      </ListGroup>
      {confirmDialog}
    </AppShell>
  );
}
