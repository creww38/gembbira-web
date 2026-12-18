"use client";
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Camera, Check, ChevronRight, X } from "lucide-react";
import { AppShell, useCurrentUser } from "@/components/app-shell";
import { Button, Card, EmptyState, Field, StatusBadge, Textarea } from "@/components/ui";
import { useToast } from "@/components/toast";
import { useAuth } from "@/lib/auth";
import { listReports, listVerifications, verifyReport, type VerificationItem } from "@/lib/api";
import { fmtDateTime, withTimeout } from "@/lib/utils";
import { ACTIVITY_LABEL, type ActivityReport, type ActivityType } from "@/lib/types";
import { ReportForm } from "@/components/report-form";

export default function VerifikasiPage() {
  const { token } = useAuth();
  const user = useCurrentUser();
  const toast = useToast();
  const [pending, setPending] = useState<ActivityReport[]>([]);
  const [history, setHistory] = useState<VerificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [resubmit, setResubmit] = useState<{ id: string; type: ActivityType } | null>(null);
  /** Laporan yang sedang diperiksa di pop-up persetujuan. */
  const [selected, setSelected] = useState<ActivityReport | null>(null);
  const [deciding, setDeciding] = useState(false);
  const canVerify = user?.role === "admin" || user?.role === "super_admin";

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const [p, h] = await Promise.all([
        listReports(token, { status: "pending_verification", limit: 50 }),
        listVerifications(token),
      ]);
      setPending(p);
      setHistory(h);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal memuat verifikasi.", "err");
    } finally {
      setLoading(false);
    }
  }, [token, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  // Pop-up terbuka: kunci scroll latar + tombol Escape menutup.
  useEffect(() => {
    if (!selected) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !deciding) setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [selected, deciding]);

  async function decide(reportId: string, status: "approved" | "rejected") {
    if (!token || deciding) return;
    const note = notes[reportId] ?? "";
    if (status === "rejected" && !note.trim()) {
      toast("Tulis catatan penolakan dulu.", "err");
      return;
    }
    setDeciding(true);
    try {
      await withTimeout(
        verifyReport(token, reportId, { status, notes: status === "rejected" ? note : "Disetujui." }),
        30_000,
        "Koneksi terlalu lama merespons. Periksa sinyalmu lalu coba lagi.",
      );
      setNotes((prev) => ({ ...prev, [reportId]: "" }));
      setSelected(null);
      toast(status === "approved" ? "Laporan disetujui." : "Laporan ditolak dengan catatan.");
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal memverifikasi.", "err");
    } finally {
      setDeciding(false);
    }
  }

  if (!canVerify) {
    const mine = history.filter((v) => v.report_summary?.user_name === user?.full_name);
    return (
      <AppShell title="Verifikasi Laporan" subtitle="Hasil verifikasi laporan Anda.">
        <Card className="p-5">
          <h2 className="font-bold">Riwayat Verifikasi Laporan Saya</h2>
          {loading ? (
            <p className="py-6 text-center text-sm text-muted">Memuat…</p>
          ) : mine.length ? (
            <ul className="mt-3 space-y-2">
              {mine.map((v) => (
                <li key={v.id} className="rounded-xl border border-border px-4 py-3 text-sm">
                  <span className="font-semibold">
                    {v.report_summary ? `${ACTIVITY_LABEL[v.report_summary.activity_type]} · ${v.report_summary.target_name}` : v.report_id}
                  </span>{" "}
                  — {v.status === "approved" ? "Disetujui" : "Ditolak"}
                  <p className="mt-1 text-muted">
                    {v.verifier_name} · {fmtDateTime(v.verified_at)} · {v.notes}
                  </p>
                  {v.status === "rejected" && v.report_summary && (
                    <Button
                      size="sm"
                      className="mt-2"
                      onClick={() => setResubmit({ id: v.report_id, type: v.report_summary!.activity_type })}
                    >
                      Perbaiki &amp; Kirim Ulang
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Belum ada verifikasi" desc="Laporan Anda yang sudah diperiksa akan tampil di sini." />
          )}
          {resubmit && (
            <div className="mt-5 border-t border-border pt-5">
              <h3 className="mb-3 font-bold">Kirim Ulang dengan Dokumentasi Baru</h3>
              <p className="mb-3 text-sm text-muted">
                Laporan baru dibuat dengan tautan ke laporan lama (resubmission_of). Riwayat laporan lama tetap tersimpan.
              </p>
              <ReportForm type={resubmit.type} initialReportId={resubmit.id} />
            </div>
          )}
        </Card>
      </AppShell>
    );
  }

  const sel = selected;
  return (
    <AppShell title="Verifikasi Laporan" subtitle="Ketuk laporan untuk memeriksa foto, lalu setujui atau tolak.">
      {loading ? (
        <p className="py-8 text-center text-sm text-muted">Memuat…</p>
      ) : pending.length ? (
        <div className="space-y-3">
          <p className="text-sm text-muted">
            <strong className="text-ink">{pending.length} laporan</strong> menunggu verifikasi.
          </p>
          {pending.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelected(r)}
              className="flex w-full items-center gap-3 rounded-3xl border border-border bg-white p-3 text-left shadow-[0_2px_10px_rgba(28,25,23,0.06)] active:scale-[0.99]"
            >
              {r.photos[0] ? (
                <Image
                  src={r.photos[0].url}
                  alt="Foto bukti"
                  width={160}
                  height={120}
                  className="h-16 w-20 shrink-0 rounded-2xl object-cover"
                  unoptimized
                />
              ) : (
                <span className="flex h-16 w-20 shrink-0 items-center justify-center rounded-2xl bg-light text-forest">
                  <Camera className="size-6" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">
                  {ACTIVITY_LABEL[r.activity_type]} · {r.target_name}
                </span>
                <span className="block truncate text-sm text-muted">
                  {r.user_name} · {fmtDateTime(r.submitted_at)}
                </span>
                <span className="mt-1 block">
                  <StatusBadge status={r.status} />
                </span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted" />
            </button>
          ))}
        </div>
      ) : (
        <EmptyState title="Tidak ada laporan menunggu" desc="Semua laporan sudah diverifikasi. Kerja bagus!" />
      )}
      <Card className="mt-5 p-5">
        <h2 className="font-bold">Riwayat Verifikasi</h2>
        {history.length ? (
          <ul className="mt-3 space-y-2">
            {history.map((v) => (
              <li key={v.id} className="rounded-xl bg-cream px-4 py-3 text-sm">
                <span className="font-semibold">
                  {v.report_summary ? `${ACTIVITY_LABEL[v.report_summary.activity_type]} · ${v.report_summary.target_name}` : v.report_id}
                </span>{" "}
                — {v.status === "approved" ? "Disetujui" : "Ditolak"} oleh {v.verifier_name}
                <p className="text-muted">
                  {fmtDateTime(v.verified_at)} · {v.notes}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">Belum ada riwayat.</p>
        )}
      </Card>

      {/* Pop-up persetujuan laporan */}
      {sel && (
        <div
          className="sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/60"
          onClick={() => {
            if (!deciding) setSelected(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-label={`Periksa laporan ${ACTIVITY_LABEL[sel.activity_type]}`}
        >
          <div
            className="sheet-panel max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-3xl bg-white p-5"
            onClick={(e) => e.stopPropagation()}
            style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))" }}
          >
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-border" />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-bold leading-snug">
                  {ACTIVITY_LABEL[sel.activity_type]} · {sel.target_name}
                </h2>
                <p className="mt-0.5 text-sm text-muted">
                  {sel.user_name} · Dilaporkan {fmtDateTime(sel.submitted_at)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <StatusBadge status={sel.status} />
                <button
                  type="button"
                  aria-label="Tutup"
                  disabled={deciding}
                  onClick={() => setSelected(null)}
                  className="flex size-9 items-center justify-center rounded-full bg-cream text-ink"
                >
                  <X className="size-5" />
                </button>
              </div>
            </div>

            {sel.photos.length > 0 && (
              <div className={`mt-4 grid gap-2 ${sel.photos.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
                {sel.photos.map((p) => (
                  <Image
                    key={p.id}
                    src={p.url}
                    alt="Foto bukti"
                    width={600}
                    height={450}
                    className="aspect-[4/3] w-full rounded-2xl object-cover"
                    unoptimized
                  />
                ))}
              </div>
            )}

            <dl className="mt-4 space-y-1.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Dilaksanakan</dt>
                <dd className="text-right font-medium">{fmtDateTime(sel.performed_at)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">
                  {sel.activity_type === "growth_measurement" ? "Tinggi tanaman" : "Jumlah"}
                </dt>
                <dd className="font-medium">{sel.quantity != null ? `${sel.quantity} ${sel.unit}` : "—"}</dd>
              </div>
              {sel.activity_type === "growth_measurement" && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Helai daun</dt>
                  <dd className="font-medium">{sel.leaf_count != null ? `${sel.leaf_count} helai` : "—"}</dd>
                </div>
              )}
              {sel.feed_type && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Jenis pakan</dt>
                  <dd className="font-medium">{sel.feed_type}</dd>
                </div>
              )}
              {sel.plant_type && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Jenis tanaman</dt>
                  <dd className="font-medium">{sel.plant_type}</dd>
                </div>
              )}
              <div>
                <dt className="text-muted">Catatan petugas</dt>
                <dd className="mt-0.5">{sel.notes || "—"}</dd>
              </div>
            </dl>

            <div className="mt-4">
              <Field label="Catatan penolakan (wajib jika menolak)">
                <Textarea
                  value={notes[sel.id] ?? ""}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [sel.id]: e.target.value }))}
                  placeholder="cth: Foto terlalu gelap, mohon foto ulang dengan pencahayaan lebih baik."
                  disabled={deciding}
                />
              </Field>
            </div>
            <div className="mt-4 flex gap-2">
              <Button className="flex-1" pill loading={deciding} onClick={() => void decide(sel.id, "approved")}>
                {!deciding && <Check className="size-5" />} {deciding ? "Memproses" : "Setujui"}
              </Button>
              <Button className="flex-1" pill variant="danger" disabled={deciding} onClick={() => void decide(sel.id, "rejected")}>
                <X className="size-5" /> Tolak
              </Button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
