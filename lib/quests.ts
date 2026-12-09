/**
 * GEMBBIRA v3.2 — tema, pencapaian (achievements) & quest mingguan.
 *
 * Semua dihitung dari data laporan & foto pengguna sendiri (tidak ada
 * tabel progress quest — quest mingguan dihitung live dari performed_at
 * minggu berjalan WIB; pencapaian yang diraih disimpan permanen di tabel
 * user_achievements lewat lib/api awardAchievements).
 */
import { addDays, jakartaDateOf, jakartaParts, jakartaWeekdayISO } from "./time";
import type { ActivityReport, ActivityType } from "./types";

// --- Tema ------------------------------------------------------------------
export interface ThemeDef {
  id: string;
  label: string;
  desc: string;
  /** Warna contoh untuk swatch di Pengaturan (forest, primary, light, latar). */
  swatches: [string, string, string, string];
}
export const THEMES: ThemeDef[] = [
  { id: "hutan", label: "Hutan", desc: "Hijau khas GEMBBIRA", swatches: ["#14532D", "#16A34A", "#DCFCE7", "#FAFAF0"] },
  { id: "laut", label: "Laut", desc: "Biru segar", swatches: ["#0c4a6e", "#0284c7", "#e0f2fe", "#EDF5FA"] },
  { id: "senja", label: "Senja", desc: "Oranye hangat", swatches: ["#7c2d12", "#ea580c", "#ffedd5", "#FDF3E7"] },
  { id: "anggur", label: "Anggur", desc: "Ungu lembut", swatches: ["#581c87", "#9333ea", "#f3e8ff", "#F6F0FA"] },
];
export const THEME_IDS = THEMES.map((t) => t.id);
export function isValidTheme(v: string | null | undefined): v is string {
  return !!v && THEME_IDS.includes(v);
}

// --- Statistik pengguna (dari laporan + foto) -------------------------------
export interface UserStats {
  totalReports: number;
  approvedReports: number;
  /** Jenis tugas yang pernah dikerjakan. */
  typesDone: Set<ActivityType>;
  /** Jumlah foto bukti yang pernah diunggah. */
  photoCount: number;
  /** Rentetan hari berturut-turut ada laporan (berakhir hari ini/kemarin). */
  streakDays: number;
  /** Laporan minggu berjalan (Senin–Minggu WIB). */
  weekReports: number;
  weekTypes: Set<ActivityType>;
  weekDays: number;
}

export function computeStats(reports: ActivityReport[], photoCount: number): UserStats {
  const totalReports = reports.length;
  const approvedReports = reports.filter((r) => r.status === "approved").length;
  const typesDone = new Set(reports.map((r) => r.activity_type));

  // Tanggal kerja (WIB) unik, urut naik.
  const dates = [...new Set(reports.map((r) => jakartaDateOf(r.performed_at)))].sort();

  // Streak: mundur dari hari ini (atau kemarin bila hari ini belum lapor).
  const today = jakartaParts().date;
  const dateSet = new Set(dates);
  let streakDays = 0;
  let cursor = dateSet.has(today) ? today : addDays(today, -1);
  while (dateSet.has(cursor)) {
    streakDays += 1;
    cursor = addDays(cursor, -1);
  }

  // Minggu berjalan (Senin–Minggu WIB).
  const weekday = jakartaWeekdayISO(today); // 1 = Senin .. 7 = Minggu
  const weekStart = addDays(today, -(weekday - 1));
  const week = reports.filter((r) => jakartaDateOf(r.performed_at) >= weekStart);
  const weekReports = week.length;
  const weekTypes = new Set(week.map((r) => r.activity_type));
  const weekDays = new Set(week.map((r) => jakartaDateOf(r.performed_at))).size;

  return { totalReports, approvedReports, typesDone, photoCount, streakDays, weekReports, weekTypes, weekDays };
}

// --- Pencapaian --------------------------------------------------------------
export interface AchievementDef {
  key: string;
  title: string;
  desc: string;
  check: (s: UserStats) => boolean;
}
export const ACHIEVEMENTS: AchievementDef[] = [
  { key: "laporan_pertama", title: "Laporan Pertama", desc: "Kirim laporan pertamamu.", check: (s) => s.totalReports >= 1 },
  { key: "rajin_10", title: "Rajin Melapor", desc: "Kirim 10 laporan.", check: (s) => s.totalReports >= 10 },
  { key: "legenda_50", title: "Legenda Piket", desc: "Kirim 50 laporan.", check: (s) => s.totalReports >= 50 },
  { key: "serba_bisa", title: "Serba Bisa", desc: "Kerjakan semua 6 jenis tugas.", check: (s) => s.typesDone.size >= 6 },
  { key: "beruntun_3", title: "3 Hari Beruntun", desc: "Lapor 3 hari berturut-turut.", check: (s) => s.streakDays >= 3 },
  { key: "beruntun_7", title: "7 Hari Beruntun", desc: "Lapor 7 hari berturut-turut.", check: (s) => s.streakDays >= 7 },
  { key: "terpercaya_5", title: "Paling Terpercaya", desc: "5 laporanmu disetujui.", check: (s) => s.approvedReports >= 5 },
  { key: "fotografer_10", title: "Fotografer Andal", desc: "Unggah 10 foto bukti.", check: (s) => s.photoCount >= 10 },
];
export function earnedKeys(stats: UserStats): string[] {
  return ACHIEVEMENTS.filter((a) => a.check(stats)).map((a) => a.key);
}

// --- Quest mingguan (reset tiap Senin, dihitung live) ------------------------
export interface QuestDef {
  key: string;
  title: string;
  desc: string;
  target: number;
  progress: (s: UserStats) => number;
}
export const WEEKLY_QUESTS: QuestDef[] = [
  { key: "quest_5", title: "Kirim 5 laporan minggu ini", desc: "Laporan apa pun, tugas apa pun.", target: 5, progress: (s) => s.weekReports },
  { key: "quest_types", title: "Kerjakan semua 6 jenis tugas", desc: "Pakan, siram, bersih, telur, rumput, hama.", target: 6, progress: (s) => s.weekTypes.size },
  { key: "quest_days", title: "Aktif 3 hari minggu ini", desc: "Lapor di 3 hari berbeda.", target: 3, progress: (s) => s.weekDays },
];
