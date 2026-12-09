"use client";
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, ChevronRight } from "lucide-react";
import { AppShell, useCurrentUser } from "@/components/app-shell";
import { FotoProfilCard, TemaCard } from "@/components/profile-custom";
import { Button, Card, Field, Input } from "@/components/ui";
import { useToast } from "@/components/toast";
import { useAuth } from "@/lib/auth";
import { listNotifications, listReports, updateMe } from "@/lib/api";
import { ROLE_LABEL } from "@/lib/types";
import type { AppNotification } from "@/lib/types";

export default function ProfilPage() {
  const { token, refresh, signOut } = useAuth();
  const user = useCurrentUser();
  const toast = useToast();
  const router = useRouter();
  const [name, setName] = useState("");
  const [nameSet, setNameSet] = useState(false);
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
      setNotifs(items.slice(0, 5));
    } catch {
      setNotifs([]);
    }
  }, [token, user]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !name.trim()) return;
    try {
      await updateMe(token, { full_name: name.trim() });
      await refresh();
      toast("Profil berhasil diperbarui.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal memperbarui profil.", "err");
    }
  }

  async function logout() {
    await signOut();
    router.replace("/login");
  }

  if (!user) return null;
  return (
    <AppShell title="Profil Pengguna" subtitle="Informasi akun dan aktivitas Anda.">
      <Card className="p-5">
        <div className="flex items-center gap-4">
          {user.avatar_url ? (
            <Image
              src={user.avatar_url}
              alt="Foto profil"
              width={64}
              height={64}
              className="size-16 shrink-0 rounded-full object-cover"
              unoptimized
            />
          ) : (
            <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-forest text-xl font-bold text-white">
              {user.full_name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-lg font-bold">{user.full_name}</p>
            <p className="truncate text-sm text-muted">{user.email}</p>
            <span className="mt-1 inline-block rounded-full bg-light px-2.5 py-0.5 text-xs font-semibold text-forest">
              {ROLE_LABEL[user.role]}
            </span>
          </div>
        </div>
        <form onSubmit={save} className="mt-5 space-y-3">
          <Field label="Nama Lengkap">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Button type="submit">Simpan Perubahan</Button>
        </form>
        <div className="mt-5 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-cream p-3">
            <p className="text-2xl font-bold">{total}</p>
            <p className="text-xs text-muted">Laporan</p>
          </div>
          <div className="rounded-xl bg-cream p-3">
            <p className="text-2xl font-bold">{approved}</p>
            <p className="text-xs text-muted">Disetujui</p>
          </div>
          <div className="rounded-xl bg-cream p-3">
            <p className="text-2xl font-bold">{pending}</p>
            <p className="text-xs text-muted">Menunggu</p>
          </div>
        </div>
      </Card>

      <div className="mt-5">
        <FotoProfilCard />
        <TemaCard />
      </div>

      <Card className="p-5">
        <Link href="/notifikasi" className="flex min-h-12 items-center justify-between">
          <span className="flex items-center gap-2 font-bold">
            <Bell className="size-5 text-primary" /> Notifikasi
          </span>
          <ChevronRight className="size-5 text-muted" />
        </Link>
        {notifs.length ? (
          <ul className="mt-2 space-y-2">
            {notifs.map((n) => (
              <li key={n.id} className="rounded-xl bg-cream px-4 py-3 text-sm">
                <strong>{n.title}</strong>
                <p className="text-muted">{n.message}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">Belum ada notifikasi.</p>
        )}
      </Card>

      <Button variant="outline" className="mt-5 w-full" size="lg" onClick={() => void logout()}>
        Keluar
      </Button>
    </AppShell>
  );
}
