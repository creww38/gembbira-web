"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Printer } from "lucide-react";
import { AppShell, useCurrentUser } from "@/components/app-shell";
import { Button, Card, Field, Input, Select } from "@/components/ui";
import { ReportList } from "@/components/report-list";
import { WeeklyChart } from "@/components/weekly-chart";
import { useToast } from "@/components/toast";
import { useAuth } from "@/lib/auth";
import { exportReportsCsv, listReports } from "@/lib/api";
import { todayISO } from "@/lib/utils";
import { ACTIVITY_LABEL, ACTIVITY_TYPES, type ActivityReport } from "@/lib/types";

export default function LaporanPage() {
  const { token } = useAuth();
  const user = useCurrentUser();
  const toast = useToast();
  const [from, setFrom] = useState("");
  const [type, setType] = useState("semua");
  const [reports, setReports] = useState<ActivityReport[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const r = await listReports(token, {
        limit: 200,
        ...(type !== "semua" ? { type } : {}),
        ...(from ? { from } : {}),
        ...(user?.role === "petugas" ? { user_id: user.id } : {}),
      });
      setReports(r);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal memuat laporan.", "err");
    } finally {
      setLoading(false);
    }
  }, [token, type, from, user?.role, user?.id, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const month = useMemo(() => reports.filter((r) => r.performed_at.slice(0, 7) === todayISO().slice(0, 7)), [reports]);

  async function exportCSV() {
    if (!token) return;
    try {
      const blob = await exportReportsCsv(token, { ...(type !== "semua" ? { type } : {}), ...(from ? { from } : {}) });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `gembbira-laporan-${todayISO()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast("CSV berhasil diunduh.");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Export CSV gagal.", "err");
    }
  }

  return (
    <AppShell title="Laporan & Statistik" subtitle="Statistik mingguan dan bulanan, export CSV, dan cetak laporan.">
      <div className="mb-5 flex gap-2 no-print">
        <Button className="flex-1" onClick={() => void exportCSV()}>
          Export CSV
        </Button>
        <Button variant="outline" className="flex-1" onClick={() => window.print()}>
          <Printer className="size-4" /> Cetak Laporan
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[
          ["Total Laporan", reports.length],
          ["Pakan", reports.filter((r) => r.activity_type === "feeding").length],
          ["Penyiraman", reports.filter((r) => r.activity_type === "watering").length],
          ["Bulan Ini", month.length],
        ].map(([label, v]) => (
          <Card key={label as string} className="p-4">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-1 text-3xl font-bold">{v}</p>
          </Card>
        ))}
      </div>
      <Card className="mt-5 p-5">
        <h2 className="font-bold">Per Tugas Piket</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {ACTIVITY_TYPES.map((t) => (
            <li key={t} className="flex justify-between">
              <span>{ACTIVITY_LABEL[t]}</span>
              <strong>{reports.filter((r) => r.activity_type === t).length} laporan</strong>
            </li>
          ))}
        </ul>
      </Card>
      <Card className="mt-5 p-5">
        <h2 className="font-bold">Grafik Mingguan</h2>
        <div className="mt-3">
          <WeeklyChart reports={reports} />
        </div>
      </Card>
      <Card className="mt-5 p-4">
        <div className="grid gap-3">
          <Field label="Dari Tanggal">
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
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
        </div>
      </Card>
      <Card className="mt-5 p-5">
        <h2 className="font-bold">Detail Laporan ({reports.length})</h2>
        <div className="mt-3">
          {loading ? <p className="py-6 text-center text-sm text-muted">Memuat…</p> : <ReportList reports={reports} />}
        </div>
      </Card>
    </AppShell>
  );
}
