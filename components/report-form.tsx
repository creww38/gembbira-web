"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, Select, Textarea } from "./ui";
import { PhotoUploader, type PendingPhoto } from "./photo-uploader";
import { useToast } from "./toast";
import { reportSchema } from "@/lib/validations";
import { createReport, listCoops, listPlots, uploadPhoto } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ACTIVITY_META, isChickenTask, type ActivityType } from "@/lib/types";

export function ReportForm({ type, initialReportId }: { type: ActivityType; initialReportId?: string }) {
  const { user, token } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const meta = ACTIVITY_META[type];
  const [targets, setTargets] = useState<{ id: string; name: string; plant?: string }[]>([]);
  const [targetsLoading, setTargetsLoading] = useState(true);
  const [targetId, setTargetId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState(meta.defaultUnit);
  const [extra, setExtra] = useState("");
  const [notes, setNotes] = useState("");
  const [performedAt, setPerformedAt] = useState(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  });
  const [photos, setPhotos] = useState<PendingPhoto[]>([]);
  const [busy, setBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const isFeeding = type === "feeding";
  const isPlantTask = !isChickenTask(type);
  const isSuperAdmin = user?.role === "super_admin";
  const plantOf = (id: string) => targets.find((t) => t.id === id)?.plant ?? "";
  const needsQuantity = meta.quantity !== "none";

  useEffect(() => {
    if (!token) return;
    let alive = true;
    (async () => {
      try {
        if (meta.target === "coop") {
          const list = await listCoops(token);
          if (!alive) return;
          setTargets(list.map((t) => ({ id: t.id, name: t.name })));
        } else {
          const list = await listPlots(token);
          if (!alive) return;
          setTargets(list.map((t) => ({ id: t.id, name: t.name, plant: t.plant_type })));
        }
      } catch (e) {
        toast(e instanceof Error ? e.message : "Gagal memuat daftar target.", "err");
      } finally {
        if (alive) setTargetsLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, type]);

  useEffect(() => {
    if (targets.length && !targetId) setTargetId(targets[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targets]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !token) {
      toast("Sesi berakhir, silakan login ulang.", "err");
      return;
    }
    const parsed = reportSchema.safeParse({
      activity_type: type,
      target_id: targetId,
      quantity: needsQuantity && quantity ? Number(quantity) : null,
      unit: needsQuantity ? unit : "",
      feed_type: isFeeding ? extra : undefined,
      plant_type: isPlantTask ? plantOf(targetId) : undefined,
      notes,
      performed_at: performedAt,
      photo_count: photos.length,
    });
    if (!parsed.success) {
      toast(parsed.error.issues[0]?.message ?? "Periksa isian form.", "err");
      return;
    }
    setBusy(true);
    setPhotoError(null);
    try {
      const report = await createReport(token, {
        activity_type: type,
        target_id: targetId,
        quantity: needsQuantity && quantity ? Number(quantity) : null,
        unit: needsQuantity ? unit : "",
        feed_type: isFeeding ? extra || undefined : undefined,
        plant_type: isPlantTask ? plantOf(targetId) || undefined : undefined,
        notes,
        performed_at: new Date(performedAt).toISOString(),
        ...(initialReportId ? { resubmission_of: initialReportId } : {}),
      });
      let failed = 0;
      for (const p of photos) {
        try {
          await uploadPhoto(token, report.id, p.file, p.takenAt);
        } catch {
          failed++;
        }
      }
      if (failed > 0) {
        const msg = `${failed} dari ${photos.length} foto gagal diunggah. Laporan tetap tersimpan — silakan kirim ulang foto lewat halaman dokumentasi atau laporkan ke admin.`;
        setPhotoError(msg);
        toast(msg, "err");
      } else {
        toast(initialReportId ? "Laporan berhasil dikirim ulang." : "Laporan berhasil dikirim dan menunggu verifikasi.");
      }
      router.push("/dashboard");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal mengirim laporan.", "err");
    } finally {
      setBusy(false);
    }
  }

  // Super admin hanya memverifikasi laporan — form tidak ditampilkan.
  if (isSuperAdmin) {
    return (
      <div className="space-y-4 rounded-3xl border border-border bg-white p-5 shadow-sm">
        <p className="text-[15px] leading-relaxed text-ink">
          <strong>Super admin hanya memverifikasi laporan.</strong> Laporan {meta.label.toLowerCase()} dikirim
          oleh petugas dan admin. Silakan periksa laporan yang menunggu di halaman Verifikasi.
        </p>
        <button
          type="button"
          onClick={() => router.push("/verifikasi")}
          className="flex min-h-12 w-full items-center justify-center rounded-xl bg-forest px-4 font-semibold text-white"
        >
          Buka Verifikasi
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label={meta.targetLabel}>
        <Select value={targetId} onChange={(e) => setTargetId(e.target.value)} disabled={targetsLoading}>
          {targetsLoading ? (
            <option>Memuat…</option>
          ) : targets.length ? (
            targets.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))
          ) : (
            <option value="">Belum ada data — hubungi admin</option>
          )}
        </Select>
      </Field>
      {isFeeding && (
        <Field label="Jenis Pakan">
          <Input value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="cth: Konsentrat Petelur" required />
        </Field>
      )}
      {isPlantTask && (
        <Field label="Jenis Tanaman">
          <Input value={plantOf(targetId)} readOnly />
        </Field>
      )}
      {needsQuantity && (
        <Field label={meta.quantityLabel + (meta.quantity === "optional" ? " (opsional)" : "")} hint={meta.quantity === "optional" ? "Boleh dikosongkan." : undefined}>
          <div className="flex gap-2">
            <Input
              type="number"
              min="0"
              step={type === "egg_count" ? "1" : "0.1"}
              inputMode="decimal"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder={type === "egg_count" ? "12" : "40"}
              required={meta.quantity === "required"}
            />
            {meta.units.length > 1 ? (
              <Select value={unit} onChange={(e) => setUnit(e.target.value)} className="w-28 shrink-0">
                {meta.units.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </Select>
            ) : (
              <span className="flex w-28 shrink-0 items-center justify-center rounded-xl border border-border bg-cream text-sm font-semibold">
                {meta.units[0]}
              </span>
            )}
          </div>
        </Field>
      )}
      <Field label="Waktu Pelaksanaan">
        <Input type="datetime-local" value={performedAt} onChange={(e) => setPerformedAt(e.target.value)} required />
      </Field>
      <Field label="Foto Bukti (wajib, minimal 1)">
        <PhotoUploader photos={photos} onChange={setPhotos} />
      </Field>
      {photoError && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{photoError}</p>}
      <Field label="Catatan Tambahan">
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Catatan singkat untuk admin…" maxLength={500} />
      </Field>
      <div className="rounded-xl bg-cream px-4 py-3 text-sm text-muted">
        Pelapor: <strong className="text-ink">{user?.full_name ?? "-"}</strong> (otomatis dari akun login, tidak bisa
        diubah). Waktu laporan dicatat server saat dikirim.
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={busy || targetsLoading}>
        {busy ? "Mengirim…" : initialReportId ? "Kirim Ulang Laporan" : "Kirim Laporan"}
      </Button>
    </form>
  );
}
