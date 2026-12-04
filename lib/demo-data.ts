import type { ActivityPhoto, ActivityReport, ActivitySchedule, Coop, FarmPlot, Profile } from "./types";
import { todayISO } from "./utils";

const pic = (seed: string) => `https://picsum.photos/seed/${seed}/800/600`;
const at = (date: string, hhmm: string) => `${date}T${hhmm}:00+07:00`;
const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return todayISO(d); };

export const DEMO_USERS: Profile[] = [
  { id: "u-super", full_name: "Sari Wijaya", email: "super@gembbira.id", role: "super_admin", is_active: true, created_at: "2026-11-01T00:00:00+07:00" },
  { id: "u-admin", full_name: "Dewi Lestari", email: "admin@gembbira.id", role: "admin", is_active: true, created_at: "2026-11-01T00:00:00+07:00" },
  { id: "u-budi", full_name: "Budi Santoso", email: "budi@gembbira.id", role: "petugas", is_active: true, created_at: "2026-11-02T00:00:00+07:00" },
  { id: "u-agus", full_name: "Agus Prasetyo", email: "agus@gembbira.id", role: "petugas", is_active: true, created_at: "2026-11-02T00:00:00+07:00" },
  { id: "u-rina", full_name: "Rina Marlina", email: "rina@gembbira.id", role: "petugas", is_active: true, created_at: "2026-11-03T00:00:00+07:00" },
];
export const DEMO_COOPS: Coop[] = [
  { id: "coop-a", name: "Kandang A", description: "Ayam petelur, 120 ekor", created_at: "2026-11-01T00:00:00+07:00" },
  { id: "coop-b", name: "Kandang B", description: "Ayam petelur, 95 ekor", created_at: "2026-11-01T00:00:00+07:00" },
  { id: "coop-c", name: "Kandang C", description: "Ayam pedaging, 150 ekor", created_at: "2026-11-01T00:00:00+07:00" },
];
export const DEMO_PLOTS: FarmPlot[] = [
  { id: "plot-1", name: "Lahan Sayur", description: "Bedeng sayur daun", plant_type: "Sawi & Bayam", created_at: "2026-11-01T00:00:00+07:00" },
  { id: "plot-2", name: "Kebun Cabai", description: "Cabai rawit dan cabai merah", plant_type: "Cabai", created_at: "2026-11-01T00:00:00+07:00" },
  { id: "plot-3", name: "Taman Herbal", description: "Tanaman obat keluarga", plant_type: "Jahe & Kunyit", created_at: "2026-11-01T00:00:00+07:00" },
];
export function demoSchedules(): ActivitySchedule[] {
  const t = todayISO();
  return [
    { id: "sch-1", activity_type: "feeding", target_id: "coop-a", target_name: "Kandang A", assigned_to: "u-budi", scheduled_time: "07:00", recurrence: "harian", is_active: true, created_at: t },
    { id: "sch-2", activity_type: "feeding", target_id: "coop-b", target_name: "Kandang B", assigned_to: "u-agus", scheduled_time: "07:00", recurrence: "harian", is_active: true, created_at: t },
    { id: "sch-3", activity_type: "watering", target_id: "plot-1", target_name: "Lahan Sayur", assigned_to: "u-rina", scheduled_time: "06:30", recurrence: "harian", is_active: true, created_at: t },
    { id: "sch-4", activity_type: "feeding", target_id: "coop-a", target_name: "Kandang A", assigned_to: "u-budi", scheduled_time: "16:00", recurrence: "harian", is_active: true, created_at: t },
    { id: "sch-5", activity_type: "watering", target_id: "plot-2", target_name: "Kebun Cabai", assigned_to: "u-agus", scheduled_time: "16:30", recurrence: "harian", is_active: true, created_at: t },
    { id: "sch-6", activity_type: "feeding", target_id: "coop-c", target_name: "Kandang C", assigned_to: "u-rina", scheduled_time: "07:00", recurrence: "harian", is_active: true, created_at: t },
    { id: "sch-7", activity_type: "watering", target_id: "plot-3", target_name: "Taman Herbal", assigned_to: "u-budi", scheduled_time: "06:30", recurrence: "mingguan", is_active: true, created_at: t },
  ];
}
function photo(reportId: string, seed: string, file: string, taken?: string): ActivityPhoto {
  return { id: `ph-${seed}`, report_id: reportId, storage_path: `activity-documentation/${reportId}/${file}`, original_filename: file, url: pic(seed), taken_at: taken ?? null, created_at: new Date().toISOString() };
}
export function demoReports(): ActivityReport[] {
  const t = todayISO();
  const mk = (p: Partial<ActivityReport> & { id: string }): ActivityReport => ({
    schedule_id: null, quantity: null, unit: "kg", notes: "", resubmission_of: null,
    created_at: new Date().toISOString(), ...p,
  } as ActivityReport);
  const r1 = mk({ id: "rep-1", activity_type: "feeding", target_id: "coop-a", target_name: "Kandang A", user_id: "u-budi", user_name: "Budi Santoso", quantity: 12, unit: "kg", feed_type: "Konsentrat Petelur", notes: "Pakan pagi, ayam makan dengan lahap.", performed_at: at(t, "07:05"), submitted_at: at(t, "07:12"), status: "pending_verification", photos: [photo("rep-1", "gembbira-pakan-a", "pakan-a1.jpg", at(t, "07:05")), photo("rep-1", "gembbira-pakan-a2", "pakan-a2.jpg", at(t, "07:06"))] });
  const r2 = mk({ id: "rep-2", activity_type: "watering", target_id: "plot-1", target_name: "Lahan Sayur", user_id: "u-rina", user_name: "Rina Marlina", quantity: 40, unit: "liter", plant_type: "Sawi & Bayam", notes: "Tanah sudah lembap merata.", performed_at: at(t, "06:40"), submitted_at: at(t, "06:48"), status: "approved", photos: [photo("rep-2", "gembbira-siram-1", "siram-1.jpg", at(t, "06:40"))] });
  const r3 = mk({ id: "rep-3", activity_type: "feeding", target_id: "coop-b", target_name: "Kandang B", user_id: "u-agus", user_name: "Agus Prasetyo", quantity: 10, unit: "kg", feed_type: "Jagung Giling", notes: "Foto agak gelap, akan diperbaiki.", performed_at: at(daysAgo(1), "07:10"), submitted_at: at(daysAgo(1), "07:20"), status: "rejected", photos: [photo("rep-3", "gembbira-pakan-b", "pakan-b1.jpg", at(daysAgo(1), "07:10"))] });
  const r4 = mk({ id: "rep-4", activity_type: "feeding", target_id: "coop-b", target_name: "Kandang B", user_id: "u-agus", user_name: "Agus Prasetyo", quantity: 10, unit: "kg", feed_type: "Jagung Giling", notes: "Kirim ulang dengan foto yang lebih jelas.", performed_at: at(t, "07:15"), submitted_at: at(t, "07:22"), status: "approved", resubmission_of: "rep-3", photos: [photo("rep-4", "gembbira-pakan-b2", "pakan-b2.jpg", at(t, "07:15"))] });
  const r5 = mk({ id: "rep-5", activity_type: "watering", target_id: "plot-2", target_name: "Kebun Cabai", user_id: "u-agus", user_name: "Agus Prasetyo", quantity: 25, unit: "liter", plant_type: "Cabai", notes: "Penyiraman sore, hindari daun terlalu basah.", performed_at: at(daysAgo(1), "16:35"), submitted_at: at(daysAgo(1), "16:42"), status: "approved", photos: [photo("rep-5", "gembbira-siram-2", "siram-2.jpg", at(daysAgo(1), "16:35"))] });
  const r6 = mk({ id: "rep-6", activity_type: "feeding", target_id: "coop-c", target_name: "Kandang C", user_id: "u-rina", user_name: "Rina Marlina", quantity: 15, unit: "kg", feed_type: "Konsentrat Pedaging", notes: "Stok pakan menipis, perlu pemesanan.", performed_at: at(daysAgo(2), "07:08"), submitted_at: at(daysAgo(2), "07:15"), status: "approved", photos: [photo("rep-6", "gembbira-pakan-c", "pakan-c.jpg", at(daysAgo(2), "07:08"))] });
  const r7 = mk({ id: "rep-7", activity_type: "watering", target_id: "plot-3", target_name: "Taman Herbal", user_id: "u-budi", user_name: "Budi Santoso", quantity: 15, unit: "liter", plant_type: "Jahe & Kunyit", notes: "Siram secukupnya, rimpang tidak boleh tergenang.", performed_at: at(daysAgo(2), "06:45"), submitted_at: at(daysAgo(2), "06:50"), status: "pending_verification", photos: [photo("rep-7", "gembbira-siram-3", "siram-3.jpg", at(daysAgo(2), "06:45"))] });
  return [r1, r2, r3, r4, r5, r6, r7];
}
