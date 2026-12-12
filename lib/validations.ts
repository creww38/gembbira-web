import { z } from "zod";

export const ACTIVITY_TYPES = ["feeding", "watering", "cleaning", "egg_count", "weeding", "pest_monitoring", "growth_measurement"] as const;

/** Jumlah wajib hanya untuk pakan, telur & ukur pertumbuhan; air opsional; sisanya tanpa jumlah. */
const QUANTITY_REQUIRED = ["feeding", "egg_count", "growth_measurement"] as const;

export const reportSchema = z
  .object({
    activity_type: z.enum(ACTIVITY_TYPES),
    target_id: z.string().min(1, "Pilih kandang / lahan."),
    quantity: z.number().positive("Jumlah harus lebih dari 0.").nullable(),
    unit: z.string(),
    leaf_count: z.number().int("Helai daun harus bilangan bulat.").min(0, "Helai daun tidak boleh negatif.").nullable().optional(),
    feed_type: z.string().optional(),
    plant_type: z.string().optional(),
    notes: z.string().max(500, "Catatan maksimal 500 karakter."),
    performed_at: z.string().min(1, "Isi waktu pelaksanaan."),
    photo_count: z.number().min(1, "Minimal satu foto bukti wajib diunggah."),
  })
  .superRefine((v, ctx) => {
    if ((QUANTITY_REQUIRED as readonly string[]).includes(v.activity_type) && v.quantity == null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["quantity"], message: "Jumlah wajib diisi." });
    }
    if (v.quantity != null && v.activity_type !== "feeding" && v.activity_type !== "watering" && v.activity_type !== "egg_count" && v.activity_type !== "growth_measurement") {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["quantity"], message: "Tugas ini tidak memakai jumlah." });
    }
    if (v.activity_type === "growth_measurement" && v.leaf_count == null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["leaf_count"], message: "Isi jumlah helai daun yang sudah tumbuh." });
    }
  });
export type ReportFormValues = z.infer<typeof reportSchema>;
export const MAX_PHOTOS = 5;
export const MAX_FILE_MB = 10;
export function validatePhotoFile(file: File): string | null {
  if (!file.type.startsWith("image/")) return `File ${file.name} bukan gambar.`;
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `File ${file.name} melebihi ${MAX_FILE_MB} MB.`;
  return null;
}
