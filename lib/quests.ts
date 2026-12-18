/**
 * GEMBBIRA v3.6 — tema, pencapaian (achievements) & quest bulanan tim.
 *
 * Pencapaian dihitung dari data laporan & foto pengguna sendiri dan yang
 * diraih disimpan permanen di tabel user_achievements (lib/api
 * awardAchievements). Quest bulanan tim dihitung live dari laporan SEMUA
 * anggota tim (PJ + anggota, satu weekday) di bulan berjalan WIB dan
 * reset tiap tanggal 1; hadiah yang diklaim disimpan di tabel
 * user_quest_claims (migrasi 0009).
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
  { id: "hutan", label: "Kebun", desc: "Gaya AgroPulse — langit biru & oranye", swatches: ["#15803D", "#F97316", "#E0F2FE", "#FFF9EF"] },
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
  /** Penjelasan lengkap cara meraihnya (tampil di akordeon Pengaturan). */
  detail: string;
  check: (s: UserStats) => boolean;
}
export const ACHIEVEMENTS: AchievementDef[] = [
  {
    key: "laporan_pertama", title: "Laporan Pertama", desc: "Kirim laporan pertamamu.",
    detail: "Langkah pertamamu di GEMBBIRA. Kirim satu laporan tugas apa pun — pakan, siram, atau lainnya — lengkap dengan foto bukti, dan lencana ini langsung jadi milikmu.",
    check: (s) => s.totalReports >= 1,
  },
  {
    key: "rajin_10", title: "Rajin Melapor", desc: "Kirim 10 laporan.",
    detail: "Kirim total 10 laporan dari jenis tugas apa pun. Yang dihitung adalah laporan yang berhasil terkirim, jadi rajin melapor setiap jadwal piketmu adalah cara tercepat meraihnya.",
    check: (s) => s.totalReports >= 10,
  },
  {
    key: "legenda_50", title: "Legenda Piket", desc: "Kirim 50 laporan.",
    detail: "Kirim total 50 laporan. Ini lencana ketekunan jangka panjang — hanya petugas paling rajin yang mencapainya. Terus melapor tiap giliran piket dan jangan lewatkan satu pun.",
    check: (s) => s.totalReports >= 50,
  },
  {
    key: "serba_bisa", title: "Serba Bisa", desc: "Kerjakan semua 7 jenis tugas.",
    detail: "Kerjakan ketujuh jenis tugas minimal sekali: Pemberian Pakan, Penyiraman, Bersihkan Kotoran, Catat Telur, Bersihkan Rumput, Pantau Hama, dan Ukur Pertumbuhan. Cocok buat yang mau menguasai kandang sekaligus kebun.",
    check: (s) => s.typesDone.size >= 7,
  },
  {
    key: "beruntun_3", title: "3 Hari Beruntun", desc: "Lapor 3 hari berturut-turut.",
    detail: "Kirim laporan pada 3 hari berturut-turut (zona waktu WIB). Satu hari terlewat akan mengulang hitungan dari awal, jadi usahakan melapor setiap hari piketmu.",
    check: (s) => s.streakDays >= 3,
  },
  {
    key: "beruntun_7", title: "7 Hari Beruntun", desc: "Lapor 7 hari berturut-turut.",
    detail: "Kirim laporan pada 7 hari berturut-turut tanpa putus. Tantangan konsistensi seminggu penuh — rencanakan laporanmu agar tidak ada hari yang kosong.",
    check: (s) => s.streakDays >= 7,
  },
  {
    key: "terpercaya_5", title: "Paling Terpercaya", desc: "5 laporanmu disetujui.",
    detail: "Lima laporanmu disetujui admin/super admin saat verifikasi. Pastikan foto bukti jelas, jumlah terisi benar, dan catatan jujur supaya laporanmu lolos verifikasi.",
    check: (s) => s.approvedReports >= 5,
  },
  {
    key: "fotografer_10", title: "Fotografer Andal", desc: "Unggah 10 foto bukti.",
    detail: "Unggah total 10 foto bukti lewat laporanmu. Foto yang jelas dan terang membantu verifikasi — ambil dari jarak cukup dekat agar hasil kerjamu terlihat.",
    check: (s) => s.photoCount >= 10,
  },
];
export function earnedKeys(stats: UserStats): string[] {
  return ACHIEVEMENTS.filter((a) => a.check(stats)).map((a) => a.key);
}

// --- Quest bulanan tim (reset tiap tanggal 1, progres bersama PJ + anggota) ---
// Hadiahnya TKK Pramuka: TKK Berkebun (tugas tanaman) dan Juru Ayam
// (tugas ayam). Quest dihitung live dari laporan tim di bulan berjalan WIB;
// yang sudah diklaim disimpan permanen di tabel user_quest_claims lewat
// lib/api claimQuest (migrasi 0009).
export type QuestReward = "TKK Berkebun" | "Juru Ayam";
export interface TeamQuestDef {
  key: string;
  title: string;
  desc: string;
  /** "count": jumlah laporan jenis tertentu; "types": jumlah jenis tugas berbeda. */
  mode: "count" | "types";
  types: ActivityType[];
  target: number;
  rewards: QuestReward[];
}
export const MONTHLY_TEAM_QUESTS: TeamQuestDef[] = [
  { key: "pakan-teratur", title: "Pakan Teratur", desc: "Tim mengirim 12 laporan pemberian pakan dalam sebulan.", mode: "count", types: ["feeding"], target: 12, rewards: ["Juru Ayam"] },
  { key: "telur-tercatat", title: "Telur Tercatat", desc: "Tim mencatat telur 4 kali dalam sebulan.", mode: "count", types: ["egg_count"], target: 4, rewards: ["Juru Ayam"] },
  { key: "kebun-tersiram", title: "Kebun Tersiram", desc: "Tim menyiram tanaman 12 kali dalam sebulan.", mode: "count", types: ["watering"], target: 12, rewards: ["TKK Berkebun"] },
  { key: "kebun-terawat", title: "Kebun Terawat", desc: "Tim membersihkan rumput & memantau hama 6 kali dalam sebulan.", mode: "count", types: ["weeding", "pest_monitoring"], target: 6, rewards: ["TKK Berkebun"] },
  { key: "tim-serba-bisa", title: "Tim Serba Bisa", desc: "Tim menyelesaikan semua 7 jenis tugas dalam sebulan.", mode: "types", types: ["feeding", "watering", "cleaning", "egg_count", "weeding", "pest_monitoring", "growth_measurement"], target: 7, rewards: ["TKK Berkebun", "Juru Ayam"] },
];

/** Nama hari piket (weekday ISO 1 = Senin .. 7 = Minggu). */
export const WEEKDAY_NAMES = ["", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

/** Periode bulan berjalan WIB, format "YYYY-MM". */
export function currentMonthPeriod(now = new Date()): string {
  const p = jakartaParts(now);
  return `${p.year}-${String(p.month).padStart(2, "0")}`;
}
/** Label bulan Indonesia, mis. "Desember 2026". */
export function monthLabel(period: string): string {
  const [y, m] = period.split("-").map(Number);
  return new Date(y, (m || 1) - 1, 1).toLocaleDateString("id-ID", { month: "long", year: "numeric" });
}
/** Laporan yang performed_at-nya jatuh di bulan periode (WIB). */
export function reportsInMonth(reports: ActivityReport[], period: string): ActivityReport[] {
  return reports.filter((r) => jakartaDateOf(r.performed_at).slice(0, 7) === period);
}

export interface TeamQuestProgress {
  quest: TeamQuestDef;
  progress: number;
  done: boolean;
}
/** Progres quest tim dari laporan tim di bulan berjalan (laporan ditolak tidak dihitung). */
export function computeTeamQuestProgress(
  reports: ActivityReport[],
  quests: TeamQuestDef[] = MONTHLY_TEAM_QUESTS,
): TeamQuestProgress[] {
  const valid = reports.filter((r) => r.status !== "rejected");
  return quests.map((q) => {
    const progress =
      q.mode === "types"
        ? new Set(valid.filter((r) => q.types.includes(r.activity_type)).map((r) => r.activity_type)).size
        : valid.filter((r) => q.types.includes(r.activity_type)).length;
    return { quest: q, progress, done: progress >= q.target };
  });
}
