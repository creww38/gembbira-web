"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AppShell, useCurrentUser } from "@/components/app-shell";
import { Button, Card, Field, Input } from "@/components/ui";
import { useToast } from "@/components/toast";
import { useAuth } from "@/lib/auth";
import {
  createCoop, createPlot, deleteCoop, deletePlot, getHealth, listCoops, listPlots, type HealthStatus,
} from "@/lib/api";
import { apiUrl } from "@/lib/config";
import type { Coop, FarmPlot } from "@/lib/types";

export default function PengaturanPage() {
  const { token } = useAuth();
  const user = useCurrentUser();
  const toast = useToast();
  const canManage = user?.role !== "petugas";
  const [coops, setCoops] = useState<Coop[]>([]);
  const [plots, setPlots] = useState<FarmPlot[]>([]);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [coopName, setCoopName] = useState("");
  const [coopDesc, setCoopDesc] = useState("");
  const [plotName, setPlotName] = useState("");
  const [plotPlant, setPlotPlant] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const [c, p] = await Promise.all([listCoops(token), listPlots(token)]);
      setCoops(c);
      setPlots(p);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal memuat pengaturan.", "err");
    }
    try {
      setHealth(await getHealth());
      setHealthError(null);
    } catch (e) {
      setHealth(null);
      setHealthError(e instanceof Error ? e.message : "Backend tidak terjangkau.");
    }
  }, [token, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  async function addCoop(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !coopName.trim()) return;
    try {
      await createCoop(token, { name: coopName.trim(), description: coopDesc.trim() });
      setCoopName("");
      setCoopDesc("");
      toast("Kandang ditambahkan.");
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal menambah kandang.", "err");
    }
  }

  async function addPlot(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !plotName.trim()) return;
    try {
      await createPlot(token, { name: plotName.trim(), description: "", plant_type: plotPlant.trim() || "Campuran" });
      setPlotName("");
      setPlotPlant("");
      toast("Lahan ditambahkan.");
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal menambah lahan.", "err");
    }
  }

  return (
    <AppShell title="Pengaturan" subtitle="Kelola kandang, lahan, dan informasi penyimpanan.">
      <Card className="mb-5 p-5">
        <h2 className="font-bold">Kandang Ayam</h2>
        <ul className="mt-3 space-y-2">
          {coops.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-2 rounded-xl bg-cream px-4 py-3 text-sm">
              <span>
                <strong>{c.name}</strong>
                <span className="block text-muted">{c.description}</span>
              </span>
              {canManage && (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    if (!token || !confirm(`Hapus ${c.name}?`)) return;
                    deleteCoop(token, c.id)
                      .then(() => load())
                      .catch((e: unknown) => toast(e instanceof Error ? e.message : "Gagal menghapus.", "err"));
                  }}
                >
                  Hapus
                </Button>
              )}
            </li>
          ))}
          {!coops.length && <li className="text-sm text-muted">Belum ada kandang.</li>}
        </ul>
        {canManage && (
          <form className="mt-4 space-y-3" onSubmit={addCoop}>
            <Field label="Nama Kandang">
              <Input value={coopName} onChange={(e) => setCoopName(e.target.value)} placeholder="cth: Kandang D" />
            </Field>
            <Field label="Deskripsi">
              <Input value={coopDesc} onChange={(e) => setCoopDesc(e.target.value)} placeholder="cth: Ayam petelur, 80 ekor" />
            </Field>
            <Button type="submit">Tambah Kandang</Button>
          </form>
        )}
      </Card>

      <Card className="mb-5 p-5">
        <h2 className="font-bold">Lahan / Area Tanam</h2>
        <ul className="mt-3 space-y-2">
          {plots.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2 rounded-xl bg-cream px-4 py-3 text-sm">
              <span>
                <strong>{p.name}</strong>
                <span className="block text-muted">
                  {p.plant_type} · {p.description}
                </span>
              </span>
              {canManage && (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    if (!token || !confirm(`Hapus ${p.name}?`)) return;
                    deletePlot(token, p.id)
                      .then(() => load())
                      .catch((e: unknown) => toast(e instanceof Error ? e.message : "Gagal menghapus.", "err"));
                  }}
                >
                  Hapus
                </Button>
              )}
            </li>
          ))}
          {!plots.length && <li className="text-sm text-muted">Belum ada lahan.</li>}
        </ul>
        {canManage && (
          <form className="mt-4 space-y-3" onSubmit={addPlot}>
            <Field label="Nama Lahan">
              <Input value={plotName} onChange={(e) => setPlotName(e.target.value)} placeholder="cth: Kebun Tomat" />
            </Field>
            <Field label="Jenis Tanaman">
              <Input value={plotPlant} onChange={(e) => setPlotPlant(e.target.value)} placeholder="cth: Tomat" />
            </Field>
            <Button type="submit">Tambah Lahan</Button>
          </form>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="font-bold">Penyimpanan &amp; Server</h2>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">API backend</dt>
            <dd className="break-all text-right font-semibold">{apiUrl()}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Status backend</dt>
            <dd className="font-semibold">
              {health ? `OK — ${health.status}${health.supabaseConfigured === false ? " (Supabase belum dikonfigurasi di backend)" : ""}` : healthError ?? "Memeriksa…"}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Bucket foto</dt>
            <dd className="font-semibold">activity-documentation (private)</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Zona waktu</dt>
            <dd className="font-semibold">Asia/Jakarta (WIB)</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Jenis aktivitas</dt>
            <dd className="font-semibold">Pemberian Pakan · Penyiraman</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Foto diunggah lewat backend (multipart <code className="font-mono">/photos/upload</code>) ke bucket private;
          URL foto yang ditampilkan berasal dari backend. Lihat <Link href="/profil" className="font-semibold text-primary">Profil</Link> untuk
          keluar dari akun.
        </p>
      </Card>
    </AppShell>
  );
}
