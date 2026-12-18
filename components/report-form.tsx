"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sprout } from "lucide-react";
import { Button, Field, Input, Select, Textarea } from "./ui";
import { PhotoUploader, type PendingPhoto } from "./photo-uploader";
import { useToast } from "./toast";
import { reportSchema } from "@/lib/validations";
import { createReport, lastGrowthMeasurement, listCoops, listPlots, uploadPhoto } from "@/lib/api";
import { harvestInfo } from "@/lib/harvest";
import { withTimeout } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { ACTIVITY_META, isChickenTask, type ActivityType } from "@/lib/types";

export function ReportForm({ type, initialReportId }: { type: ActivityType; initialReportId?: string }) {
  const { user, token } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const meta = ACTIVITY_META[type];
  const [targets, setTargets] = useState<
    { id: string; name: string; plant?: string; thumbnail?: string | null; planted_at?: string | null; harvest_days?: number | null }[]
  >([]);
  const [lastGrowth, setLastGrowth] = useState<{ quantity: number; leaf_count: number | null; performed_at: string } | null>(null);
  const [leafCount, setLeafCount] = useState("");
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
          setTargets(
            list.map((t) => ({
              id: t.id,
              name: t.name,
              plant: t.plant_type,
              thumbnail: t.thumbnail_url ?? null,
              planted_at: t.planted_at ?? null,
              harvest_days: t.harvest_days ?? null,
            })),
          );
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

  // Ukur pertumbuhan: tampilkan pengukuran terakhir lahan terpilih.
  useEffect(() => {
    if (type !== "growth_measurement" || !token || !targetId) {
      setLastGrowth(null);
      return;
    }
    let alive = true;
    lastGrowthMeasurement(token, targetId)
      .then((g) => {
        if (alive) setLastGrowth(g);
      })
      .catch(() => {
        if (alive) setLastGrowth(null);
      });
    return () => {
      alive = false;
    };
  }, [type, token, targetId]);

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
      leaf_count: type === "growth_measurement" && leafCount !== "" ? Number(leafCount) : null,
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
    let partialPhotoFailure = false;
    const work = (async () => {
      const report = await withTimeout(
        createReport(token, {
          activity_type: type,
          target_id: targetId,
          quantity: needsQuantity && quantity ? Number(quantity) : null,
          unit: needsQuantity ? unit : "",
          leaf_count: type === "growth_measurement" && leafCount !== "" ? Number(leafCount) : null,
          feed_type: isFeeding ? extra || undefined : undefined,
          plant_type: isPlantTask ? plantOf(targetId) || undefined : undefined,
          notes,
          performed_at: new Date(performedAt).toISOString(),
          ...(initialReportId ? { resubmission_of: initialReportId } : {}),
        }),
        30_000,
        "Koneksi terlalu lama merespons. Periksa sinyalmu, cek Riwayat (laporan mungkin sudah masuk), lalu coba lagi.",
      );
      let failed = 0;
      for (const p of photos) {
        try {
          await withTimeout(
            uploadPhoto(token, report.id, p.file, p.takenAt),
            60_000,
            "Unggahan foto terlalu lama (koneksi lambat).",
          );
        } catch {
          failed++;
        }
      }
      if (failed > 0) {
        partialPhotoFailure = true;
        const msg = `${failed} dari ${photos.length} foto gagal diunggah. Laporan tetap tersimpan — silakan kirim ulang foto lewat halaman dokumentasi atau laporkan ke admin.`;
        setPhotoError(msg);
        throw new Error(msg);
      }
    })();
    try {
      await toast.promise(
        work,
        {
          loading: initialReportId ? "Mengirim ulang laporan…" : "Mengirim laporan…",
          success: initialReportId
            ? "Laporan berhasil dikirim ulang."
            : "Laporan berhasil dikirim dan menunggu verifikasi.",
          error: (err) => (err instanceof Error ? err.message : "Gagal mengirim laporan."),
        },
        { description: `${photos.length} foto bukti · ${meta.label}` },
      );
      router.push("/dashboard");
    } catch {
      // Sebagian foto gagal: laporan tetap tersimpan, tetap ke dashboard
      // (toast error sudah menjelaskan). Gagal total: tetap di form.
      if (partialPhotoFailure) router.push("/dashboard");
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
                {t.plant ? `${t.name} — ${t.plant}` : t.name}
              </option>
            ))
          ) : (
            <option value="">Belum ada data — hubungi admin</option>
          )}
        </Select>
        {isPlantTask &&
          (() => {
            const sel = targets.find((t) => t.id === targetId);
            const info = sel ? harvestInfo(sel) : null;
            if (!info) return null;
            return (
              <span
                className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                  info.status === "growing"
                    ? "bg-light text-forest"
                    : info.status === "ready"
                      ? "bg-forest text-white"
                      : "bg-red-100 text-red-700"
                }`}
              >
                <Sprout className="size-3.5" />
                {info.label}
              </span>
            );
          })()}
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
      {type === "growth_measurement" && lastGrowth && (
        <p className="rounded-xl bg-light px-4 py-3 text-sm text-ink">
          Pengukuran terakhir lahan ini: <strong>{lastGrowth.quantity} cm</strong>
          {lastGrowth.leaf_count != null && (
            <>
              {" "}· <strong>{lastGrowth.leaf_count} helai daun</strong>
            </>
          )}{" "}
          ·{" "}
          {new Date(lastGrowth.performed_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
        </p>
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
              placeholder={type === "egg_count" ? "12" : type === "growth_measurement" ? "45" : "40"}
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
      {type === "growth_measurement" && (
        <Field label="Jumlah Helai Daun" hint="Hitung daun yang sudah tumbuh/terbuka pada tanaman contoh.">
          <div className="flex gap-2">
            <Input
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={leafCount}
              onChange={(e) => setLeafCount(e.target.value)}
              placeholder="12"
              required
            />
            <span className="flex w-28 shrink-0 items-center justify-center rounded-xl border border-border bg-cream text-sm font-semibold">
              helai
            </span>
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
      <Button type="submit" variant="accent" pill block size="lg" loading={busy} disabled={targetsLoading}>
        {busy ? "Mengirim" : initialReportId ? "Kirim Ulang Laporan" : "Kirim Laporan"}
      </Button>
    </form>
  );
}
