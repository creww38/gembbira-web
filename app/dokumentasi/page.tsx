"use client";
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { AppShell, useCurrentUser } from "@/components/app-shell";
import { Card, EmptyState, Field, Input, Select, StatusBadge } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { listPhotos, listUsers, type PhotoWithReport } from "@/lib/api";
import { fmtDateTime } from "@/lib/utils";
import { ACTIVITY_LABEL } from "@/lib/types";
import type { Profile } from "@/lib/types";

export default function DokumentasiPage() {
  const { token } = useAuth();
  const user = useCurrentUser();
  const [type, setType] = useState("semua");
  const [staff, setStaff] = useState("semua");
  const [date, setDate] = useState("");
  const [photos, setPhotos] = useState<PhotoWithReport[]>([]);
  const [staffList, setStaffList] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const list = await listPhotos(token, {
        limit: 60,
        ...(type !== "semua" ? { type } : {}),
        ...(staff !== "semua" ? { user_id: staff } : {}),
        ...(date ? { date } : {}),
        ...(user?.role === "petugas" ? { user_id: user.id } : {}),
      });
      setPhotos(list);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat foto.");
    } finally {
      setLoading(false);
    }
  }, [token, type, staff, date, user?.role, user?.id]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!token || user?.role === "petugas") return;
    listUsers(token)
      .then((u) => setStaffList(u.filter((x) => x.role === "petugas")))
      .catch(() => setStaffList([]));
  }, [token, user?.role]);

  const sel = photos.find((p) => p.id === selected);

  return (
    <AppShell title="Dokumentasi Foto" subtitle="Galeri foto bukti. Setiap foto terhubung ke laporan aktivitas.">
      <Card className="mb-5 p-4">
        <div className="grid gap-3">
          <Field label="Jenis Aktivitas">
            <Select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="semua">Semua</option>
              {Object.entries(ACTIVITY_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          {user?.role !== "petugas" && (
            <Field label="Petugas">
              <Select value={staff} onChange={(e) => setStaff(e.target.value)}>
                <option value="semua">Semua petugas</option>
                {staffList.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Tanggal">
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>
      </Card>
      {loading ? (
        <p className="py-8 text-center text-sm text-muted">Memuat foto…</p>
      ) : error ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>
      ) : photos.length ? (
        <div className="grid grid-cols-2 gap-3">
          {photos.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelected(p.id)}
              className="overflow-hidden rounded-2xl border border-border bg-white text-left"
            >
              <Image src={p.url} alt={`Dokumentasi ${p.report.target_name}`} width={400} height={300} className="aspect-[4/3] w-full object-cover" unoptimized />
              <div className="px-3 py-2.5 text-xs">
                <p className="truncate text-sm font-semibold">
                  {ACTIVITY_LABEL[p.report.activity_type]} · {p.report.target_name}
                </p>
                <p className="text-muted">
                  {p.report.user_name} · {fmtDateTime(p.report.submitted_at)}
                </p>
                <div className="mt-1.5">
                  <StatusBadge status={p.report.status as never} />
                </div>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <EmptyState title="Tidak ada foto" desc="Ubah filter atau kirim laporan baru dengan foto bukti." />
      )}
      {sel && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0" onClick={() => setSelected(null)}>
          <div
            className="max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-3xl bg-white p-4"
            onClick={(e) => e.stopPropagation()}
            style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom, 0px))" }}
          >
            <Image src={sel.url} alt="Detail dokumentasi" width={800} height={600} className="w-full rounded-2xl object-cover" unoptimized />
            <h2 className="mt-4 text-lg font-bold">
              {ACTIVITY_LABEL[sel.report.activity_type]} · {sel.report.target_name}
            </h2>
            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Petugas</dt>
                <dd className="font-medium">{sel.report.user_name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Waktu laporan (server)</dt>
                <dd className="font-medium">{fmtDateTime(sel.report.submitted_at)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Waktu pelaksanaan</dt>
                <dd className="font-medium">{fmtDateTime(sel.report.performed_at)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Waktu foto (EXIF)</dt>
                <dd className="font-medium">{sel.taken_at ? fmtDateTime(sel.taken_at) : "Tidak tersedia — bukan bukti waktu yang terverifikasi"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Jumlah</dt>
                <dd className="font-medium">{sel.report.quantity != null ? `${sel.report.quantity} ${sel.report.unit}` : "—"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Status</dt>
                <dd>
                  <StatusBadge status={sel.report.status as never} />
                </dd>
              </div>
              <div>
                <dt className="text-muted">Catatan</dt>
                <dd className="mt-0.5">{sel.report.notes || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">File</dt>
                <dd className="break-all text-xs">
                  {sel.original_filename} · {sel.storage_path}
                </dd>
              </div>
            </dl>
            <p className="mt-3 rounded-xl bg-cream px-3 py-2 text-xs text-muted">
              Foto bukan bukti lokasi atau waktu pengambilan yang terverifikasi. Waktu laporan dan waktu asli pengambilan
              foto dibedakan bila metadata EXIF tersedia.
            </p>
            <button onClick={() => setSelected(null)} className="mt-4 min-h-12 w-full rounded-xl bg-forest font-semibold text-white">
              Tutup
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
