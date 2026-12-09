"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell, CalendarDays, Camera, CheckCircle2, ClipboardCheck, Clock, Droplets, FileText, History,
  Plus, Settings, Users, UtensilsCrossed,
} from "lucide-react";
import { AppShell, useCurrentUser } from "@/components/app-shell";
import { Card, EmptyState } from "@/components/ui";
import { PhotoStrip, ReportList } from "@/components/report-list";
import { WeeklyChart } from "@/components/weekly-chart";
import { useAuth } from "@/lib/auth";
import { getDashboardStats, listPhotos, listReports, listSchedules, type DashboardStats } from "@/lib/api";
import { fmtTime, todayISO } from "@/lib/utils";
import { ACTIVITY_LABEL, ACTIVITY_TYPES, type ActivityReport, type ActivitySchedule } from "@/lib/types";
import type { PhotoWithReport } from "@/lib/api";

const MENU = [
  { href: "/jadwal", label: "Jadwal", icon: CalendarDays },
  { href: "/dokumentasi", label: "Dokumentasi", icon: Camera },
  { href: "/verifikasi", label: "Verifikasi", icon: ClipboardCheck },
  { href: "/riwayat", label: "Riwayat", icon: History },
  { href: "/laporan", label: "Laporan", icon: FileText },
  { href: "/petugas", label: "Petugas", icon: Users },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings },
  { href: "/notifikasi", label: "Notifikasi", icon: Bell },
];

export default function DashboardPage() {
  const { token } = useAuth();
  const user = useCurrentUser();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [reports, setReports] = useState<ActivityReport[]>([]);
  const [schedules, setSchedules] = useState<ActivitySchedule[]>([]);
  const [photos, setPhotos] = useState<PhotoWithReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const today = todayISO();
  const isPetugas = user?.role === "petugas";
  const isSuperAdmin = user?.role === "super_admin";

  useEffect(() => {
    if (!token) return;
    let alive = true;
    (async () => {
      try {
        const [s, r, sc, ph] = await Promise.all([
          getDashboardStats(token),
          listReports(token, { limit: 5, ...(isPetugas && user ? { user_id: user.id } : {}) }),
          listSchedules(token),
          listPhotos(token, { limit: 6 }),
        ]);
        if (!alive) return;
        setStats(s);
        setReports(r);
        setSchedules(sc);
        setPhotos(ph);
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : "Gagal memuat dashboard.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const t = stats?.today;
  const statCards = [
    { label: "Aktivitas Hari Ini", value: t?.total ?? 0, icon: Clock },
    { label: "Pemberian Pakan", value: t?.feeding ?? 0, icon: UtensilsCrossed },
    { label: "Penyiraman", value: t?.watering ?? 0, icon: Droplets },
    { label: "Selesai", value: t?.done ?? 0, icon: CheckCircle2 },
    { label: "Belum Dikerjakan", value: t?.notDone ?? 0, icon: Clock },
    { label: "Menunggu Verifikasi", value: t?.pendingVerification ?? 0, icon: Camera },
    { label: "Petugas Aktif", value: t?.activeStaff ?? 0, icon: Users },
  ];
  const mySchedules = isPetugas
    ? schedules.filter((s) => s.assigned_to === user?.id && s.is_active)
    : schedules.filter((s) => s.is_active);

  return (
    <AppShell title="Dashboard" subtitle={`Selamat datang, ${user?.full_name ?? ""} — ringkasan aktivitas hari ini (WIB).`}>
      <div className="mb-5 flex gap-2 no-print">
        {isSuperAdmin ? (
          <Link href="/verifikasi" className="flex-1">
            <span className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-forest px-4 font-semibold text-white">
              <ClipboardCheck className="size-5" /> Verifikasi Laporan
            </span>
          </Link>
        ) : (
          <>
            <Link href="/pakan" className="flex-1">
              <span className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-4 font-semibold text-white">
                <Plus className="size-5" /> Lapor Pakan
              </span>
            </Link>
            <Link href="/penyiraman" className="flex-1">
              <span className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-light px-4 font-semibold text-forest">
                <Plus className="size-5" /> Lapor Siram
              </span>
            </Link>
          </>
        )}
      </div>

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            {statCards.map((s) => (
              <Card key={s.label} className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-muted">{s.label}</span>
                  <s.icon className="size-5 text-primary" />
                </div>
                <p className="mt-2 text-3xl font-bold">{s.value}</p>
              </Card>
            ))}
          </div>

          <Card className="mt-5 p-5">
            <h2 className="font-bold">Per Tugas Hari Ini</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {ACTIVITY_TYPES.map((t) => (
                <li key={t} className="flex justify-between">
                  <span>{ACTIVITY_LABEL[t]}</span>
                  <strong>{stats?.today.byType?.[t] ?? 0} laporan</strong>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="mt-5 p-5">
            <h2 className="font-bold">Aktivitas Mingguan</h2>
            <p className="text-sm text-muted">Jumlah laporan per hari, 7 hari terakhir.</p>
            <div className="mt-3">
              <WeeklyChart data={stats?.weekly ?? []} />
            </div>
          </Card>

          <Card className="mt-5 p-5">
            <h2 className="font-bold">Jadwal Hari Ini</h2>
            {mySchedules.length ? (
              <ul className="mt-3 space-y-2">
                {mySchedules.map((s) => (
                  <li key={s.id} className="flex items-center justify-between rounded-xl bg-cream px-3 py-2.5 text-sm">
                    <span>
                      <span className="block font-semibold">
                        {ACTIVITY_LABEL[s.activity_type]} · {s.target_name}
                      </span>
                      <span className="text-muted">{s.assigned_name ?? ""}</span>
                    </span>
                    <span className="font-bold text-forest">{fmtTime(`${today}T${s.scheduled_time}:00+07:00`)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="Tidak ada jadwal" desc="Belum ada jadwal aktif untuk hari ini." />
            )}
          </Card>

          <Card className="mt-5 p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">Aktivitas Terbaru</h2>
              <Link href="/riwayat" className="text-sm font-semibold text-primary">
                Lihat semua
              </Link>
            </div>
            <div className="mt-3">
              <ReportList reports={reports} />
            </div>
          </Card>

          <Card className="mt-5 p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">Dokumentasi Terbaru</h2>
              <Link href="/dokumentasi" className="text-sm font-semibold text-primary">
                Galeri
              </Link>
            </div>
            <div className="mt-3">
              <PhotoStrip reports={photos.map((p) => ({ ...photoToReport(p) }))} />
            </div>
          </Card>

          <Card className="mt-5 p-5">
            <h2 className="font-bold">Ringkasan Kinerja Petugas</h2>
            {stats?.topStaff.length ? (
              <ul className="mt-3 space-y-3">
                {stats.topStaff.map((p) => (
                  <li key={p.id}>
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">{p.full_name}</span>
                      <span className="text-muted">
                        {p.approved}/{p.total} disetujui
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-cream">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${p.total ? Math.round((p.approved / p.total) * 100) : 0}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted">Belum ada data kinerja.</p>
            )}
          </Card>

          <Card className="mt-5 p-5">
            <h2 className="font-bold">Menu</h2>
            <div className="mt-3 grid grid-cols-4 gap-3">
              {MENU.map((m) => (
                <Link key={m.href} href={m.href} className="flex flex-col items-center gap-1.5 rounded-2xl bg-cream px-1 py-3 text-center">
                  <m.icon className="size-6 text-forest" />
                  <span className="text-xs font-semibold text-ink">{m.label}</span>
                </Link>
              ))}
            </div>
          </Card>
        </>
      )}
    </AppShell>
  );
}

/** Skeleton saat dashboard memuat — bentuknya mengikuti layout asli. */
function DashboardSkeleton() {
  const bar = "rounded bg-border";
  return (
    <div className="animate-pulse" aria-label="Memuat dashboard" aria-busy="true">
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 7 }).map((_, i) => (
          <Card key={i} className="p-4">
            <div className="flex items-center justify-between">
              <div className={`h-4 w-2/3 ${bar}`} />
              <div className="size-5 rounded-full bg-border" />
            </div>
            <div className={`mt-3 h-8 w-1/2 ${bar}`} />
          </Card>
        ))}
      </div>
      <Card className="mt-5 p-5">
        <div className={`h-5 w-40 ${bar}`} />
        <div className="mt-3 space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex justify-between">
              <div className={`h-4 w-32 ${bar}`} />
              <div className={`h-4 w-16 ${bar}`} />
            </div>
          ))}
        </div>
      </Card>
      <Card className="mt-5 p-5">
        <div className={`h-5 w-40 ${bar}`} />
        <div className={`mt-2 h-4 w-56 ${bar}`} />
        <div className="mt-3 h-56 rounded-xl bg-border/60" />
      </Card>
      <Card className="mt-5 p-5">
        <div className={`h-5 w-36 ${bar}`} />
        <div className="mt-3 space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-12 rounded-xl bg-border/60" />
          ))}
        </div>
      </Card>
      <Card className="mt-5 p-5">
        <div className={`h-5 w-36 ${bar}`} />
        <div className="mt-3 space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex gap-3">
              <div className="size-12 shrink-0 rounded-xl bg-border" />
              <div className="flex-1 space-y-2">
                <div className={`h-4 w-3/4 ${bar}`} />
                <div className={`h-3 w-1/2 ${bar}`} />
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card className="mt-5 p-5">
        <div className={`h-5 w-40 ${bar}`} />
        <div className="mt-3 grid grid-cols-3 gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="aspect-square rounded-xl bg-border" />
          ))}
        </div>
      </Card>
      <Card className="mt-5 p-5">
        <div className={`h-5 w-44 ${bar}`} />
        <div className="mt-3 space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i}>
              <div className="flex justify-between">
                <div className={`h-4 w-28 ${bar}`} />
                <div className={`h-4 w-16 ${bar}`} />
              </div>
              <div className="mt-2 h-2 rounded-full bg-border/60" />
            </div>
          ))}
        </div>
      </Card>
      <Card className="mt-5 p-5">
        <div className={`h-5 w-16 ${bar}`} />
        <div className="mt-3 grid grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2 rounded-2xl bg-cream px-1 py-3">
              <div className="size-6 rounded-full bg-border" />
              <div className={`h-3 w-10 ${bar}`} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function photoToReport(p: PhotoWithReport): ActivityReport {
  return {
    id: p.report_id,
    activity_type: p.report.activity_type,
    target_id: p.report.target_id,
    target_name: p.report.target_name,
    user_id: p.report.user_id,
    user_name: p.report.user_name,
    quantity: p.report.quantity,
    unit: p.report.unit,
    notes: p.report.notes,
    performed_at: p.report.performed_at,
    submitted_at: p.report.submitted_at,
    status: p.report.status as ActivityReport["status"],
    created_at: p.created_at,
    photos: [{ id: p.id, report_id: p.report_id, storage_path: p.storage_path, original_filename: p.original_filename, url: p.url, taken_at: p.taken_at, created_at: p.created_at }],
  };
}
