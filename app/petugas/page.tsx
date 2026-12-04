"use client";
import { useCallback, useEffect, useState } from "react";
import { AppShell, useCurrentUser } from "@/components/app-shell";
import { Button, Card, EmptyState, Field, Input, Select } from "@/components/ui";
import { useToast } from "@/components/toast";
import { useAuth } from "@/lib/auth";
import { createUser, listReports, listUsers, updateUser } from "@/lib/api";
import { ROLE_LABEL, type Profile, type Role } from "@/lib/types";

export default function PetugasPage() {
  const { token } = useAuth();
  const user = useCurrentUser();
  const toast = useToast();
  const canManage = user?.role === "admin" || user?.role === "super_admin";
  const [users, setUsers] = useState<Profile[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("petugas");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const u = await listUsers(token);
      setUsers(u);
      setDenied(false);
      const reports = await listReports(token, { limit: 200 });
      const c: Record<string, number> = {};
      reports.forEach((r) => {
        c[r.user_id] = (c[r.user_id] ?? 0) + 1;
      });
      setCounts(c);
    } catch (e) {
      setDenied(true);
      toast(e instanceof Error ? e.message : "Gagal memuat pengguna.", "err");
    } finally {
      setLoading(false);
    }
  }, [token, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    if (!name.trim() || !email.includes("@") || password.length < 6) {
      toast("Isi nama, email valid, dan kata sandi minimal 6 karakter.", "err");
      return;
    }
    try {
      await createUser(token, { full_name: name.trim(), email: email.trim(), password, role });
      setName("");
      setEmail("");
      setPassword("");
      toast("Pengguna berhasil ditambahkan.");
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal menambah pengguna.", "err");
    }
  }

  async function toggle(u: Profile) {
    if (!token) return;
    try {
      await updateUser(token, u.id, { is_active: !u.is_active });
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal mengubah status.", "err");
    }
  }

  if (!canManage) {
    return (
      <AppShell title="Petugas" subtitle="Daftar petugas aktif.">
        <Card className="p-5">
          <h2 className="font-bold">Petugas Aktif</h2>
          {loading ? (
            <p className="py-6 text-center text-sm text-muted">Memuat…</p>
          ) : denied ? (
            <p className="mt-3 text-sm text-muted">Daftar pengguna hanya tersedia untuk admin.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {users
                .filter((u) => u.is_active)
                .map((u) => (
                  <li key={u.id} className="rounded-xl bg-cream px-4 py-3 text-sm">
                    <strong>{u.full_name}</strong> · {ROLE_LABEL[u.role]}
                    <span className="block text-muted">
                      {u.email} · {counts[u.id] ?? 0} laporan
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell title="Manajemen Petugas" subtitle="Kelola akun pengguna, role, dan status aktif.">
      <Card className="mb-5 p-5">
        <h2 className="mb-4 font-bold">Tambah Pengguna</h2>
        <form onSubmit={add} className="grid gap-4">
          <Field label="Nama Lengkap">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="cth: Joko Susilo" required />
          </Field>
          <Field label="Email">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@gembbira.id" required />
          </Field>
          <Field label="Kata Sandi (min. 6 karakter)">
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
          </Field>
          <Field label="Role">
            <Select value={role} onChange={(e) => setRole(e.target.value as Role)}>
              <option value="petugas">Petugas</option>
              <option value="admin">Admin</option>
              <option value="super_admin">Super Admin</option>
            </Select>
          </Field>
          <Button type="submit">Tambah</Button>
        </form>
      </Card>
      <Card className="p-5">
        <h2 className="font-bold">Daftar Pengguna ({users.length})</h2>
        {loading ? (
          <p className="py-6 text-center text-sm text-muted">Memuat…</p>
        ) : users.length ? (
          <ul className="mt-3 space-y-2">
            {users.map((u) => (
              <li key={u.id} className="rounded-xl border border-border px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-light text-sm font-bold text-forest">
                    {u.full_name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{u.full_name}</span>
                    <span className="text-sm text-muted">
                      {u.email} · {ROLE_LABEL[u.role]} · {counts[u.id] ?? 0} laporan
                    </span>
                  </span>
                </div>
                <Button size="sm" variant="outline" className="mt-2 w-full" onClick={() => void toggle(u)}>
                  {u.is_active ? "Nonaktifkan" : "Aktifkan"}
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="Belum ada pengguna" desc="Tambahkan pengguna pertama." />
        )}
      </Card>
    </AppShell>
  );
}
