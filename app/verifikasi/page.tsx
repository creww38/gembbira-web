"use client";
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { AppShell, useCurrentUser } from "@/components/app-shell";
import { Button, Card, EmptyState, Field, StatusBadge, Textarea } from "@/components/ui";
import { useToast } from "@/components/toast";
import { useAuth } from "@/lib/auth";
import { listReports, listVerifications, verifyReport, type VerificationItem } from "@/lib/api";
import { fmtDateTime } from "@/lib/utils";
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

  async function decide(reportId: string, status: "approved" | "rejected") {
    if (!token) return;
    const note = notes[reportId] ?? "";
    if (status === "rejected" && !note.trim()) {
      toast("Tulis catatan penolakan dulu.", "err");
      return;
    }
    try {
      await verifyReport(token, reportId, { status, notes: status === "rejected" ? note : "Disetujui." });
      setNotes((prev) => ({ ...prev, [reportId]: "" }));
      toast(status === "approved" ? "Laporan disetujui." : "Laporan ditolak dengan catatan.");
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal memverifikasi.", "err");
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

  return (
    <AppShell title="Verifikasi Laporan" subtitle="Periksa foto, lalu setujui atau tolak dengan catatan.">
      {loading ? (
        <p className="py-8 text-center text-sm text-muted">Memuat…</p>
      ) : pending.length ? (
        <div className="space-y-4">
          {pending.map((r) => (
            <Card key={r.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-bold">
                    {ACTIVITY_LABEL[r.activity_type]} · {r.target_name}
                  </h2>
                  <p className="text-sm text-muted">
                    {r.user_name} · Dilaporkan {fmtDateTime(r.submitted_at)} · Dilaksanakan {fmtDateTime(r.performed_at)}
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {r.photos.map((p) => (
                  <Image key={p.id} src={p.url} alt="Foto bukti" width={400} height={300} className="aspect-[4/3] w-full rounded-xl object-cover" unoptimized />
                ))}
              </div>
              <p className="mt-3 text-sm">
                <span className="font-semibold">Jumlah:</span> {r.quantity != null ? `${r.quantity} ${r.unit}` : "—"} ·{" "}
                <span className="font-semibold">Catatan:</span> {r.notes || "—"}
              </p>
              {r.feed_type && (
                <p className="text-sm">
                  <span className="font-semibold">Jenis pakan:</span> {r.feed_type}
                </p>
              )}
              {r.plant_type && (
                <p className="text-sm">
                  <span className="font-semibold">Jenis tanaman:</span> {r.plant_type}
                </p>
              )}
              <div className="mt-4">
                <Field label="Catatan penolakan (wajib jika menolak)">
                  <Textarea
                    value={notes[r.id] ?? ""}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [r.id]: e.target.value }))}
                    placeholder="cth: Foto terlalu gelap, mohon foto ulang dengan pencahayaan lebih baik."
                  />
                </Field>
              </div>
              <div className="mt-3 flex gap-2">
                <Button className="flex-1" onClick={() => void decide(r.id, "approved")}>
                  Setujui
                </Button>
                <Button className="flex-1" variant="danger" onClick={() => void decide(r.id, "rejected")}>
                  Tolak
                </Button>
              </div>
            </Card>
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
    </AppShell>
  );
}
