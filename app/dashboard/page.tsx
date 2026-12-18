"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell, Brush, Bug, CalendarDays, Camera, CheckCircle2, ClipboardCheck, Clock, Coins, Droplets,
  Egg, FileText, Gamepad2, Gift, History, Leaf, Medal, Ruler, Settings, Sprout, Trophy, Users, UtensilsCrossed,
} from "lucide-react";
import { AppShell, useCurrentUser } from "@/components/app-shell";
import { Button, Card, EmptyState } from "@/components/ui";
import { PhotoStrip, ReportList } from "@/components/report-list";
import { WeeklyChart } from "@/components/weekly-chart";
import { WeatherCard } from "@/components/weather-card";
import { Alert } from "@/components/alert";
import { HarvestCalendar } from "@/components/harvest-calendar";
import { useAuth } from "@/lib/auth";
import { getDashboardStats, listPhotos, listPlots, listReports, listSchedules, type DashboardStats } from "@/lib/api";
import { fmtDateShort, harvestInfo } from "@/lib/harvest";
import { computePoints, memberTier, POINTS_APPROVED } from "@/lib/points";
import { jakartaWeekdayISO } from "@/lib/time";
import { fmtTime, todayISO } from "@/lib/utils";
import { ACTIVITY_LABEL, ACTIVITY_TYPES, type ActivityReport, type ActivitySchedule, type ActivityType, type FarmPlot } from "@/lib/types";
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

/** Halaman lapor per jenis tugas (dipakai kartu tugas & aksi cepat). */
const TASK_HREF: Record<ActivityType, string> = {
  feeding: "/pakan",
  watering: "/penyiraman",
  cleaning: "/bersihkan",
  egg_count: "/telur",
  weeding: "/rumput",
  pest_monitoring: "/hama",
  growth_measurement: "/pertumbuhan",
};
const TASK_ICON: Record<ActivityType, typeof Droplets> = {
  feeding: UtensilsCrossed,
  watering: Droplets,
  cleaning: Brush,
  egg_count: Egg,
  weeding: Leaf,
  pest_monitoring: Bug,
  growth_measurement: Ruler,
};

/** Miniatur gambar per jenis tugas (ilustrasi raster ala kit). */
function taskThumbSrc(type: ActivityType): string {
  return type === "watering" || type === "weeding" || type === "pest_monitoring" || type === "growth_measurement"
    ? "/images/thumb-tanaman.webp"
    : "/images/thumb-ayam.webp";
}

export default function DashboardPage() {
  const { token } = useAuth();
  const router = useRouter();
  const user = useCurrentUser();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [reports, setReports] = useState<ActivityReport[]>([]);
  const [schedules, setSchedules] = useState<ActivitySchedule[]>([]);
  const [photos, setPhotos] = useState<PhotoWithReport[]>([]);
  const [pointsReports, setPointsReports] = useState<ActivityReport[]>([]);
  const [plots, setPlots] = useState<FarmPlot[]>([]);
  const [showHowToEarn, setShowHowToEarn] = useState(false);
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
        const [s, r, sc, ph, pr, pl] = await Promise.all([
          getDashboardStats(token),
          listReports(token, { limit: 5, ...(isPetugas && user ? { user_id: user.id } : {}) }),
          listSchedules(token),
          listPhotos(token, { limit: 6 }),
          // Poin: laporan sendiri (petugas) atau semua laporan (admin).
          listReports(token, { limit: 500, ...(isPetugas && user ? { user_id: user.id } : {}) }),
          listPlots(token).catch(() => [] as FarmPlot[]),
        ]);
        if (!alive) return;
        setStats(s);
        setReports(r);
        setSchedules(sc);
        setPhotos(ph);
        setPointsReports(pr);
        setPlots(pl);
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
  // Tugas piket hari ini (weekday hari ini; null = berlaku setiap hari).
  const todayWeekday = jakartaWeekdayISO(today);
  const todayTasks = mySchedules.filter((s) => s.weekday == null || s.weekday === todayWeekday);
  // Status kandang hari ini: Optimal bila semua laporan hari ini sudah disetujui.
  const kandangStatus =
    (t?.total ?? 0) === 0
      ? "Belum ada laporan"
      : (t?.pendingVerification ?? 0) > 0
        ? "Menunggu verifikasi"
        : "Optimal";
  const points = computePoints(pointsReports);
  const tier = memberTier(points);
  // Alert permintaan verifikasi (admin/super admin): laporan menunggu
  // diperiksa. Ditutup = ingat jumlahnya; laporan baru memunculkannya lagi.
  const pendingReports = isPetugas
    ? []
    : pointsReports.filter((r) => r.status === "pending_verification");
  const [alertDismissedAt, setAlertDismissedAt] = useState(0);
  useEffect(() => {
    try {
      setAlertDismissedAt(Number(sessionStorage.getItem("gembbira-alert-verifikasi") ?? 0));
    } catch {
      /* abaikan */
    }
  }, []);
  const dismissVerifyAlert = () => {
    setAlertDismissedAt(pendingReports.length);
    try {
      sessionStorage.setItem("gembbira-alert-verifikasi", String(pendingReports.length));
    } catch {
      /* abaikan */
    }
  };
  const latestPending = pendingReports[0];
  // Jadwal panen: lahan yang sudah diisi tanggal tanam, terdekat dulu.
  const harvestPlots = plots
    .map((p) => ({ plot: p, info: harvestInfo(p, today) }))
    .filter((x): x is { plot: FarmPlot; info: NonNullable<ReturnType<typeof harvestInfo>> } => x.info !== null)
    .sort((a, b) => a.info.daysLeft - b.info.daysLeft)
    .slice(0, 5);
  const firstName = user?.full_name?.split(" ")[0] ?? "";
  const todayLabel = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const quickActions = isSuperAdmin
    ? [
        { href: "/verifikasi", label: "Verifikasi Laporan", desc: "Periksa & setujui laporan", icon: ClipboardCheck, pts: null },
        { href: "/riwayat", label: "Lihat Riwayat", desc: "Semua laporan masuk", icon: History, pts: null },
      ]
    : [
        ...ACTIVITY_TYPES.map((type) => ({
          href: TASK_HREF[type],
          label: `Lapor ${ACTIVITY_LABEL[type]}`,
          desc: `Kirim laporan ${ACTIVITY_LABEL[type].toLowerCase()}`,
          icon: TASK_ICON[type],
          pts: POINTS_APPROVED,
        })),
        // Quest hanya di sini (tidak di navbar): progres tim & klaim hadiah TKK.
        { href: "/quest", label: "Quest Bulanan Tim", desc: "Progres tim & klaim hadiah TKK", icon: Trophy, pts: null },
        // Minigame khusus petugas/admin: Harvest Hollow (bertani berdua).
        { href: "/minigame", label: "Minigame Kebun", desc: "Bertani virtual bareng teman piket", icon: Gamepad2, pts: null },
      ];

  return (
    <AppShell title="Dashboard" subtitle="Ringkasan aktivitas hari ini (WIB).">
      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>
      ) : (
        <>
          {/* Alert permintaan verifikasi (adaptasi ExpoKit Alert) */}
          {pendingReports.length > alertDismissedAt && latestPending && (
            <Alert
              variant="warning"
              className="mb-4"
              title={`${pendingReports.length} laporan menunggu verifikasi`}
              description={`Terbaru: ${latestPending.user_name} · ${ACTIVITY_LABEL[latestPending.activity_type]} — ${latestPending.target_name}. Periksa dan setujui agar poin petugas tercatat.`}
              actions={{
                primary: { label: "Periksa Sekarang", onPress: () => router.push("/verifikasi") },
                secondary: { label: "Nanti", onPress: dismissVerifyAlert },
              }}
              dismissible
              onDismiss={dismissVerifyAlert}
            />
          )}

          {/* Spanduk sapaan ala kit — tidak untuk super admin (fokus monitoring) */}
          {!isSuperAdmin && (
            <section className="relative flex h-60 flex-col justify-between overflow-hidden rounded-3xl">
            <Image
              src="/images/banner-farm.webp"
              alt="Ilustrasi ladang: lumbung merah, traktor, sapi, dan petani"
              fill
              priority
              className="object-cover"
            />
            <div className="relative px-5 pt-5">
              <p className="text-sm font-medium text-white drop-shadow">Hai, selamat datang kembali</p>
              <h1 className="mt-0.5 text-2xl font-extrabold leading-tight text-white drop-shadow">{firstName}</h1>
              <p className="mt-0.5 text-sm text-white/85 drop-shadow">{todayLabel}</p>
            </div>
            <div className="relative flex gap-2 px-5 pb-4">
              <span className="rounded-2xl bg-white/95 px-3 py-2 text-xs font-semibold shadow">
                <span className="block text-muted">Kondisi Kandang</span>
                <span className="text-sm font-bold text-forest">{kandangStatus}</span>
              </span>
              <span className="rounded-2xl bg-white/95 px-3 py-2 text-xs font-semibold shadow">
                <span className="block text-muted">Jadwal Hari Ini</span>
                <span className="text-sm font-bold text-forest">{todayTasks.length} tugas</span>
              </span>
            </div>
            </section>
          )}

          {/* Kartu poin & tingkat keanggotaan — tidak untuk super admin */}
          {!isSuperAdmin && (
          <Card className="mt-4 p-5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-amber-700">
                <Medal className="size-5" /> {tier.current.name} member
              </span>
              <Link href="/quest" className="text-sm font-semibold text-primary">
                Lihat Hadiah ›
              </Link>
            </div>
            <p className="mt-2 text-4xl font-bold">
              {points.toLocaleString("id-ID")}
              <span className="ml-1 text-base font-semibold text-muted">pts</span>
            </p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream">
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round(tier.progress * 100)}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-muted">
              {tier.next
                ? `${tier.toNext.toLocaleString("id-ID")} poin lagi ke ${tier.next.name} Member`
                : "Tingkat tertinggi tercapai!"}
            </p>
            <div className="mt-3 flex gap-2">
              <Button variant="outline" size="sm" className="flex-1 rounded-full" onClick={() => setShowHowToEarn((v) => !v)}>
                Cara dapat poin
              </Button>
              <Link href="/quest" className="flex-1">
                <Button size="sm" className="w-full rounded-full">
                  <Gift className="size-4" /> Tukar Hadiah
                </Button>
              </Link>
            </div>
            {showHowToEarn && (
              <p className="mt-3 rounded-xl bg-cream px-3 py-2 text-xs leading-relaxed text-muted">
                +{POINTS_APPROVED} poin untuk setiap laporan yang disetujui, +10 poin untuk laporan yang terkirim.
                Hadiah TKK (TKK Berkebun &amp; Juru Ayam) diklaim lewat quest bulanan tim di halaman Quest.
              </p>
            )}
          </Card>
          )}

          {/* Cuaca Bogor 5 hari (adaptasi ExpoKit WeatherDaySwitcher) */}
          <WeatherCard />

          {/* Aksi cepat — baris ala kit, dengan lencana poin */}
          <h2 className="mt-5 font-bold">Aksi Cepat</h2>
          <div className="mt-2 space-y-2.5">
            {quickActions.map((a) => (
              <Link
                key={a.href}
                href={a.href}
                className="flex items-center gap-3 rounded-2xl border border-border bg-white p-3 shadow-[0_2px_10px_rgba(28,25,23,0.06)]"
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-light text-forest">
                  <a.icon className="size-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold">{a.label}</span>
                  <span className="block truncate text-xs text-muted">{a.desc}</span>
                </span>
                {a.pts != null && (
                  <span className="flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">
                    <Coins className="size-3.5" /> +{a.pts} pts
                  </span>
                )}
              </Link>
            ))}
          </div>

          {/* Tugas piket hari ini */}
          <div className="mt-5 flex items-center justify-between">
            <h2 className="font-bold">Tugas Piket Hari Ini</h2>
            <Link href="/jadwal" className="text-sm font-semibold text-primary">
              Lihat jadwal
            </Link>
          </div>
          {todayTasks.length ? (
            <div className="-mx-4 mt-2 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
              {todayTasks.map((s) => {
                const done = (stats?.today.byType?.[s.activity_type] ?? 0) > 0;
                return (
                  <Link
                    key={s.id}
                    href={TASK_HREF[s.activity_type]}
                    className="w-44 shrink-0 snap-start overflow-hidden rounded-3xl border border-border bg-white shadow-[0_2px_10px_rgba(28,25,23,0.06)]"
                  >
                    <div className="relative">
                      <Image
                        src={taskThumbSrc(s.activity_type)}
                        alt={`Ilustrasi ${ACTIVITY_LABEL[s.activity_type].toLowerCase()}`}
                        width={800}
                        height={533}
                        className="h-24 w-full object-cover"
                      />
                      <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-xs font-bold text-amber-800">
                        <Coins className="size-3.5" /> {POINTS_APPROVED} pts
                      </span>
                    </div>
                    <div className="p-3">
                      <div className="flex items-center justify-between">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${done ? "bg-light text-forest" : "bg-amber-100 text-amber-800"}`}
                        >
                          <span className={`size-1.5 rounded-full ${done ? "bg-forest" : "bg-amber-500"}`} />
                          {done ? "Selesai" : "Berjalan"}
                        </span>
                        <span className="text-[11px] font-semibold text-primary">Lihat detail ›</span>
                      </div>
                      <p className="mt-1.5 text-sm font-bold leading-snug">
                        {ACTIVITY_LABEL[s.activity_type]} — {s.target_name}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                        <Clock className="size-3.5" /> {fmtTime(`${today}T${s.scheduled_time}:00+07:00`)} WIB
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <EmptyState title="Tidak ada tugas hari ini" desc="Belum ada jadwal aktif untuk hari ini." />
          )}

          {/* Jadwal panen (hitung mundur masa panen per lahan) */}
          {harvestPlots.length > 0 && (
            <Card className="mt-5 p-5">
              <h2 className="flex items-center gap-2 font-bold">
                <Sprout className="size-5 text-forest" /> Jadwal Panen
              </h2>
              <ul className="mt-3 space-y-3">
                {harvestPlots.map(({ plot, info }) => (
                  <li key={plot.id} className="flex items-center gap-3">
                    <span className="relative block h-12 w-16 shrink-0 overflow-hidden rounded-xl">
                      <Image
                        src={plot.thumbnail_url || "/images/thumb-tanaman.webp"}
                        alt={`Foto ${plot.name}`}
                        fill
                        sizes="64px"
                        className="object-cover"
                        unoptimized={Boolean(plot.thumbnail_url)}
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <strong className="truncate text-sm">
                          {plot.name}
                          {plot.plant_type ? <span className="font-normal text-muted"> · {plot.plant_type}</span> : null}
                        </strong>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            info.status === "growing"
                              ? "bg-light text-forest"
                              : info.status === "ready"
                                ? "bg-forest text-white"
                                : "bg-red-100 text-red-700"
                          }`}
                        >
                          {info.label}
                        </span>
                      </span>
                      <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-border/60">
                        <span
                          className={`block h-full rounded-full ${info.status === "overdue" ? "bg-red-500" : "bg-forest"}`}
                          style={{ width: `${Math.round(info.progress * 100)}%` }}
                        />
                      </span>
                      <span className="mt-1 block text-xs text-muted">
                        Tanam {fmtDateShort(plot.planted_at!)} · Panen {fmtDateShort(info.harvestDate)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              {/* Kalender pengingat panen (adaptasi ExpoKit Calendar) */}
              <HarvestCalendar plots={harvestPlots.map(({ plot }) => plot)} />
            </Card>
          )}

          <div className="mt-5 grid grid-cols-2 gap-3">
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
      <div className="h-56 rounded-3xl bg-border/60" />
      <Card className="mt-4 p-5">
        <div className={`h-5 w-32 ${bar}`} />
        <div className={`mt-3 h-10 w-40 ${bar}`} />
        <div className="mt-3 h-2 rounded-full bg-border/60" />
        <div className="mt-3 flex gap-2">
          <div className="h-11 flex-1 rounded-xl bg-border/60" />
          <div className="h-11 flex-1 rounded-xl bg-border/60" />
        </div>
      </Card>
      <div className={`mt-5 h-5 w-28 ${bar}`} />
      <div className="mt-2 space-y-2.5">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-[68px] rounded-2xl bg-border/60" />
        ))}
      </div>
      <div className={`mt-5 h-5 w-44 ${bar}`} />
      <div className="mt-2 flex gap-3 overflow-hidden">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-44 w-44 shrink-0 rounded-3xl bg-border/60" />
        ))}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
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
          {Array.from({ length: 7 }).map((_, i) => (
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
