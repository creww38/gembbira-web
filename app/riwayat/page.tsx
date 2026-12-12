"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { AppShell, useCurrentUser } from "@/components/app-shell";
import { Button, Card, Field, Input, Select } from "@/components/ui";
import { ReportList } from "@/components/report-list";
import { useToast } from "@/components/toast";
import { useAuth } from "@/lib/auth";
import { listReports, listUsers, listVerifications, type VerificationItem } from "@/lib/api";
import { fmtDateTime, todayISO } from "@/lib/utils";
import { ACTIVITY_LABEL, STATUS_LABEL, type ActivityReport, type Profile } from "@/lib/types";

export default function RiwayatPage() {
  const { token } = useAuth();
  const user = useCurrentUser();
  const toast = useToast();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [type, setType] = useState("semua");
  const [staff, setStaff] = useState("semua");
  const [reports, setReports] = useState<ActivityReport[]>([]);
  const [verifications, setVerifications] = useState<VerificationItem[]>([]);
  const [staffList, setStaffList] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [r, v] = await Promise.all([
        listReports(token, {
          limit: 100,
          ...(type !== "semua" ? { type } : {}),
          ...(staff !== "semua" ? { user_id: staff } : {}),
          ...(user?.role === "petugas" ? { user_id: user.id } : {}),
          ...(from ? { from } : {}),
          ...(to ? { to } : {}),
        }),
        listVerifications(token),
      ]);
      setReports(r.sort((a, b) => b.performed_at.localeCompare(a.performed_at)));
      setVerifications(v);
    } catch {
      setReports([]);
    } finally {
      setLoading(false);
    }
  }, [token, type, staff, from, to, user?.role, user?.id]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!token || user?.role === "petugas") return;
    listUsers(token)
      .then((u) => setStaffList(u.filter((x) => x.role === "petugas")))
      .catch(() => setStaffList([]));
  }, [token, user?.role]);

  /** Unduh laporan (sesuai filter saat ini) sebagai file Excel — super admin. */
  async function exportExcel() {
    if (!token || exporting) return;
    setExporting(true);
    try {
      const all = await listReports(token, {
        limit: 500,
        ...(type !== "semua" ? { type } : {}),
        ...(staff !== "semua" ? { user_id: staff } : {}),
        ...(from ? { from } : {}),
        ...(to ? { to } : {}),
      });
      const XLSX = await import("xlsx");
      const rows = all.map((r) => ({
        Tanggal: new Date(r.performed_at).toLocaleString("id-ID", {
          day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
        }),
        Petugas: r.user_name,
        "Jenis Tugas": ACTIVITY_LABEL[r.activity_type],
        Target: r.target_name,
        Jumlah: r.quantity ?? "",
        Satuan: r.unit ?? "",
        "Helai Daun": r.leaf_count ?? "",
        Status: STATUS_LABEL[r.status],
        Catatan: r.notes ?? "",
      }));
      const ws = XLSX.utils.json_to_sheet(rows);
      ws["!cols"] = [{ wch: 18 }, { wch: 24 }, { wch: 18 }, { wch: 20 }, { wch: 8 }, { wch: 8 }, { wch: 11 }, { wch: 20 }, { wch: 40 }];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Laporan");
      XLSX.writeFile(wb, `laporan-gembbira-${todayISO()}.xlsx`);
      toast(`Berhasil mengunduh ${rows.length} laporan (Excel).`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal mengunduh Excel.", "err");
    } finally {
      setExporting(false);
    }
  }

  const perDay = useMemo(() => {
    const m = new Map<string, number>();
    reports.forEach((r) => m.set(r.performed_at.slice(0, 10), (m.get(r.performed_at.slice(0, 10)) ?? 0) + 1));
    return [...m.entries()].sort().reverse();
  }, [reports]);

  return (
    <AppShell title="Riwayat Aktivitas" subtitle="Semua laporan 7 tugas piket dan verifikasi.">
      <Card className="mb-5 p-4">
        <div className="grid gap-3">
          <Field label="Dari Tanggal">
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="Sampai Tanggal">
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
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
        </div>
      </Card>
      <Card className="p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-bold">Daftar Laporan ({reports.length})</h2>
          {user?.role === "super_admin" && (
            <Button type="button" size="sm" disabled={exporting || loading} onClick={() => void exportExcel()}>
              <Download className="size-4" /> {exporting ? "Mengunduh…" : "Unduh Excel"}
            </Button>
          )}
        </div>
        <div className="mt-3">
          {loading ? <p className="py-6 text-center text-sm text-muted">Memuat…</p> : <ReportList reports={reports} />}
        </div>
      </Card>
      <Card className="mt-5 p-5">
        <h2 className="font-bold">Jumlah per Hari</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {perDay.length ? (
            perDay.map(([d, n]) => (
              <li key={d} className="flex justify-between">
                <span>{d}</span>
                <strong>{n} aktivitas</strong>
              </li>
            ))
          ) : (
            <li className="text-muted">Belum ada data.</li>
          )}
        </ul>
      </Card>
      <Card className="mt-5 p-5">
        <h2 className="font-bold">Riwayat Verifikasi</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {verifications.slice(0, 6).map((v) => (
            <li key={v.id} className="border-b border-border pb-2 last:border-0">
              {v.status === "approved" ? "Disetujui" : "Ditolak"} · {v.verifier_name}
              <span className="block text-xs text-muted">
                {fmtDateTime(v.verified_at)} · {v.notes}
              </span>
            </li>
          ))}
          {!verifications.length && <li className="text-muted">Belum ada riwayat verifikasi.</li>}
        </ul>
      </Card>
    </AppShell>
  );
}
