export type Role = "super_admin" | "admin" | "petugas";
export type ActivityType =
  | "feeding"
  | "watering"
  | "cleaning"
  | "egg_count"
  | "weeding"
  | "pest_monitoring"
  | "growth_measurement";
export type ReportStatus =
  | "scheduled" | "completed" | "pending_verification" | "approved" | "rejected" | "overdue";

export interface Profile { id: string; full_name: string; email: string; role: Role; is_active: boolean; created_at: string; avatar_url?: string | null; theme?: string | null; }
export interface UserAchievement { user_id: string; achievement_key: string; earned_at: string; }
export interface Coop { id: string; name: string; description: string; created_at: string; }
export interface FarmPlot { id: string; name: string; description: string; plant_type: string; thumbnail_url?: string | null; planted_at?: string | null; harvest_days?: number | null; created_at: string; }
export interface ActivitySchedule {
  id: string; activity_type: ActivityType; target_id: string; target_name: string;
  assigned_to: string | null; assigned_name?: string; scheduled_time: string; recurrence: "harian" | "mingguan" | "sekali";
  /** 1 = Senin .. 7 = Minggu (ISO). null = berlaku setiap hari. */
  weekday?: number | null;
  notes?: string;
  is_active: boolean; created_at: string;
}
export interface ActivityPhoto {
  id: string; report_id: string; storage_path: string; original_filename: string;
  url: string; taken_at?: string | null; created_at: string;
}
export interface ActivityReport {
  id: string; schedule_id?: string | null; activity_type: ActivityType; target_id: string; target_name: string;
  user_id: string; user_name: string; quantity: number | null; unit: string;
  leaf_count?: number | null;
  feed_type?: string; plant_type?: string; notes: string;
  performed_at: string; submitted_at: string; status: ReportStatus; created_at: string;
  photos: ActivityPhoto[]; resubmission_of?: string | null;
}
export interface ActivityVerification { id: string; report_id: string; verifier_id: string; verifier_name: string; status: "approved" | "rejected"; notes: string; verified_at: string; report_summary?: { activity_type: ActivityType; target_name: string; user_name: string }; }
export interface AppNotification { id: string; user_id: string; title: string; message: string; is_read: boolean; created_at: string; }
export interface ActivityLog { id: string; user_id: string; action: string; description: string; created_at: string; }

export const ROLE_LABEL: Record<Role, string> = { super_admin: "Super Admin", admin: "Admin", petugas: "Petugas" };
export const STATUS_LABEL: Record<ReportStatus, string> = {
  scheduled: "Terjadwal", completed: "Selesai", pending_verification: "Menunggu Verifikasi",
  approved: "Disetujui", rejected: "Ditolak", overdue: "Terlewat",
};

/** 7 tugas rutin piket — MA & MTs TARBIYATUSSHIBYAN (lihat lib/piket.ts). */
export const ACTIVITY_LABEL: Record<ActivityType, string> = {
  feeding: "Pemberian Pakan",
  watering: "Penyiraman",
  cleaning: "Bersihkan Kotoran",
  egg_count: "Catat Telur",
  weeding: "Bersihkan Rumput",
  pest_monitoring: "Pantau Hama",
  growth_measurement: "Ukur Pertumbuhan",
};

export type ActivityTarget = "coop" | "plot";
export type QuantityRule = "required" | "optional" | "none";

export interface ActivityMeta {
  label: string;
  /** Tugas ayam -> kandang, tugas tanaman -> lahan. */
  target: ActivityTarget;
  targetLabel: string;
  quantity: QuantityRule;
  quantityLabel: string;
  units: string[];
  defaultUnit: string;
  /** Keterangan singkat untuk kartu lapor. */
  hint: string;
}

export const ACTIVITY_META: Record<ActivityType, ActivityMeta> = {
  feeding: {
    label: "Pemberian Pakan", target: "coop", targetLabel: "Kandang",
    quantity: "required", quantityLabel: "Jumlah Pakan",
    units: ["kg", "gram", "karung"], defaultUnit: "kg",
    hint: "Pemberian pakan + isi ulang air minum ayam per kandang, lengkap dengan foto bukti.",
  },
  watering: {
    label: "Penyiraman", target: "plot", targetLabel: "Area / Lahan",
    quantity: "optional", quantityLabel: "Jumlah Air",
    units: ["liter", "ember"], defaultUnit: "liter",
    hint: "Penyiraman tanaman Holtikultura di kebun, lengkap dengan foto bukti.",
  },
  cleaning: {
    label: "Bersihkan Kotoran", target: "coop", targetLabel: "Kandang",
    quantity: "none", quantityLabel: "",
    units: [], defaultUnit: "",
    hint: "Membersihkan kotoran ayam di kandang, lengkap dengan foto bukti.",
  },
  egg_count: {
    label: "Catat Telur", target: "coop", targetLabel: "Kandang",
    quantity: "required", quantityLabel: "Jumlah Telur",
    units: ["butir"], defaultUnit: "butir",
    hint: "Mencatat telur yang keluar dari kandang, lengkap dengan foto bukti.",
  },
  weeding: {
    label: "Bersihkan Rumput", target: "plot", targetLabel: "Area / Lahan",
    quantity: "none", quantityLabel: "",
    units: [], defaultUnit: "",
    hint: "Membersihkan rumput yang tumbuh di area tanaman Holtikultura.",
  },
  pest_monitoring: {
    label: "Pantau Hama", target: "plot", targetLabel: "Area / Lahan",
    quantity: "none", quantityLabel: "",
    units: [], defaultUnit: "",
    hint: "Memantau pertumbuhan tanaman Holtikultura dari hama tanaman.",
  },
  growth_measurement: {
    label: "Ukur Pertumbuhan", target: "plot", targetLabel: "Area / Lahan",
    quantity: "required", quantityLabel: "Tinggi Tanaman",
    units: ["cm"], defaultUnit: "cm",
    hint: "Mengukur tinggi tanaman (cm) dan menghitung helai daun yang sudah tumbuh, lengkap dengan foto bukti.",
  },
};

export const ACTIVITY_TYPES = Object.keys(ACTIVITY_META) as ActivityType[];

/** Tugas ayam (target kandang) vs tugas tanaman (target lahan). */
export function isChickenTask(type: ActivityType): boolean {
  return ACTIVITY_META[type].target === "coop";
}

export const WEEKDAY_LABEL: Record<number, string> = {
  1: "Senin", 2: "Selasa", 3: "Rabu", 4: "Kamis", 5: "Jumat", 6: "Sabtu", 7: "Minggu",
};
