"use client";
import { useEffect, useState } from "react";
import { AppShell, useCurrentUser } from "@/components/app-shell";
import { Card } from "@/components/ui";
import { ReportForm } from "@/components/report-form";
import { ReportList } from "@/components/report-list";
import { useAuth } from "@/lib/auth";
import { listReports } from "@/lib/api";
import type { ActivityReport } from "@/lib/types";

export default function TelurPage() {
  const { token } = useAuth();
  const user = useCurrentUser();
  const [reports, setReports] = useState<ActivityReport[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!token) return;
    listReports(token, { type: "egg_count", limit: 8, ...(user?.role === "petugas" ? { user_id: user.id } : {}) })
      .then(setReports)
      .catch(() => setReports([]))
      .finally(() => setLoading(false));
  }, [token, user?.role, user?.id]);
  return (
    <AppShell title="Catat Telur" subtitle="Laporkan jumlah telur yang keluar dengan foto bukti. Minimal 1 foto per laporan.">
      <Card className="p-5">
        <h2 className="mb-4 font-bold">Tambah Laporan Catat Telur</h2>
        <ReportForm type="egg_count" />
      </Card>
      <Card className="mt-5 p-5">
        <h2 className="font-bold">Laporan Catat Telur Terbaru</h2>
        <div className="mt-3">
          {loading ? <p className="py-6 text-center text-sm text-muted">Memuat…</p> : <ReportList reports={reports} showUser={user?.role !== "petugas"} />}
        </div>
      </Card>
    </AppShell>
  );
}
