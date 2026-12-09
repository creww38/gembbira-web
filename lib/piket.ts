// Jadwal piket MA & MTs TARBIYATUSSHIBYAN — cerminan supabase/piket/siswa_piket.csv.
// Sumber: JADWAL_PIKET_PEMELIHARAAN_AYAM_DAN_TANAMAN_HOLTIKU.docx.
// Data ini HANYA untuk tampilan roster di halaman Jadwal; data operasional
// (akun, jadwal, laporan) tetap berasal dari Supabase langsung (v3.0, tanpa backend Express).
// Jumat & Sabtu: ANGGOTA PRAMUKA MTs YATASHI — nama anggota tidak ada di dokumen.

export const PIKET_SCHOOL = "MA & MTs TARBIYATUSSHIBYAN";
export const PIKET_PRAMUKA = "ANGGOTA PRAMUKA MTs YATASHI";

export interface PiketStudent { name: string; kelas: string; pj: boolean }
export interface PiketDay { day: string; weekday: number; students: PiketStudent[]; pj: string[] }

export const PIKET_DAYS: PiketDay[] = [
  { day: "Senin", weekday: 1, students: [
    { name: "YUDHA ARDIANSYAH", kelas: "X", pj: false },
    { name: "M RAISHA PUTRA FEBIAN", kelas: "XI", pj: false },
    { name: "ZAINI MIFTAH", kelas: "XI", pj: true },
    { name: "ADILLA RASYIDA", kelas: "X", pj: false },
    { name: "ADIVA FIRZANA SUDIHARTO", kelas: "X", pj: false },
    { name: "RABIA KAYLA PUTRI", kelas: "X", pj: false },
    { name: "ASKIA KAMELIA NURSIRI", kelas: "XII", pj: false },
    { name: "INTAN ARSYAKI", kelas: "XII", pj: false },
    { name: "AULIA KUSNANDAR", kelas: "XII", pj: false },
    { name: "NURUL ALPIANI", kelas: "XII", pj: true },
  ],
    pj: ["ZAINI MIFTAH", "NURUL ALPIANI"] },
  { day: "Selasa", weekday: 2, students: [
    { name: "PUTRA PRATAMA", kelas: "X", pj: false },
    { name: "M RIZKI MAULANA", kelas: "XI", pj: false },
    { name: "ABDUL AZIZ", kelas: "XII", pj: true },
    { name: "ALIYA MUFIDAH", kelas: "X", pj: false },
    { name: "RINA RAHMAWATI", kelas: "X", pj: false },
    { name: "SILVIA ANGGELINA", kelas: "X", pj: false },
    { name: "NADINE RASYA RAMADHANI", kelas: "X", pj: false },
    { name: "ARDILA PASHA", kelas: "XII", pj: true },
    { name: "SITI AISAH", kelas: "XII", pj: false },
    { name: "DIVA KHALISAH NASUTION", kelas: "XII", pj: false },
  ],
    pj: ["ABDUL AZIZ", "ARDILA PASHA"] },
  { day: "Rabu", weekday: 3, students: [
    { name: "MUHAMAD ARZA SAPUTRA", kelas: "X", pj: false },
    { name: "REVAN SUKMA MUCHLISIN", kelas: "XI", pj: true },
    { name: "MUHAMAD IRFAN", kelas: "XII", pj: false },
    { name: "MUHAMMAD RASYA HENDRIAN", kelas: "XII", pj: false },
    { name: "NAJLA MEISYA GINA AGIAN", kelas: "X", pj: false },
    { name: "NUR FADILASARI", kelas: "X", pj: false },
    { name: "ANGGIA", kelas: "XI", pj: false },
    { name: "CAHAYA DAVIRA", kelas: "XII", pj: false },
    { name: "ALIFIA ZAHRA ASITA", kelas: "XII", pj: true },
    { name: "ILYA ANASTA", kelas: "XII", pj: false },
  ],
    pj: ["REVAN SUKMA MUCHLISIN", "ALIFIA ZAHRA ASITA"] },
  { day: "Kamis", weekday: 4, students: [
    { name: "HABIL HAWARI", kelas: "X", pj: false },
    { name: "MUHAMMAD HAIFAN WAFA", kelas: "XI", pj: false },
    { name: "ZAENUL ASIKIN", kelas: "XII", pj: true },
    { name: "AURELIA PUTRI RILIANA", kelas: "X", pj: false },
    { name: "INTAN ALMAAS BADRIYYAH", kelas: "X", pj: false },
    { name: "ISNA REGINA PUTRI", kelas: "XI", pj: false },
    { name: "ATIQASARI", kelas: "XII", pj: false },
    { name: "SITI RAHMAWATI", kelas: "XII", pj: false },
    { name: "AN NURI AULIA ZAHRA", kelas: "XII", pj: false },
    { name: "INTAN RAMADHANI", kelas: "XII", pj: true },
  ],
    pj: ["ZAENUL ASIKIN", "INTAN RAMADHANI"] },
];

export const PIKET_PRAMUKA_DAYS = ["Jumat", "Sabtu"];

export const PIKET_TASKS = [
  "Memberi makan dan mengisi ulang air minum ayam di kandang",
  "Membersihkan kotoran ayam",
  "Mencatat telur yang keluar",
  "Menyiram tanaman Holtikultura di kebun",
  "Membersihkan rumput yang tumbuh di area tanaman Holtikultura",
  "Memantau pertumbuhan tanaman Holtikultura dari hama tanaman",
];

// Waktu default (dokumen TIDAK mencantumkan jam) — bisa diubah admin di halaman Jadwal.
export const PIKET_DEFAULT_TIMES = { pagi: "07:00", sore: "15:00" };

/** Nomor hari ISO (1 = Senin .. 7 = Minggu) untuk tanggal di Asia/Jakarta. */
export function jakartaIsoWeekday(now = new Date()): number {
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now); // YYYY-MM-DD
  const utcDay = new Date(`${date}T12:00:00+07:00`).getUTCDay(); // 0 = Minggu .. 6 = Sabtu
  return utcDay === 0 ? 7 : utcDay;
}

/** Hari piket hari ini (Asia/Jakarta), atau null bila Jumat/Sabtu/Minggu. */
export function todayPiketDay(now = new Date()): PiketDay | null {
  return PIKET_DAYS.find((d) => d.weekday === jakartaIsoWeekday(now)) ?? null;
}

export function isPramukaDay(now = new Date()): boolean {
  const iso = jakartaIsoWeekday(now);
  return iso === 5 || iso === 6;
}
