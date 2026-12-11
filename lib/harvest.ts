import { addDays } from "./time";
import { todayISO } from "./utils";
import type { FarmPlot } from "./types";

export interface HarvestInfo {
  /** Tanggal panen (YYYY-MM-DD) = planted_at + harvest_days. */
  harvestDate: string;
  /** Sisa hari menuju panen. 0 = hari ini, negatif = sudah lewat. */
  daysLeft: number;
  /** Kemajuan masa tanam 0..1 (untuk bilah progres). */
  progress: number;
  status: "growing" | "ready" | "overdue";
  /** Label siap tampil, cth: "Panen 23 hari lagi", "Siap panen hari ini!". */
  label: string;
}

function daysBetween(a: string, b: string): number {
  const ms = Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

/**
 * Hitung mundur masa panen satu lahan. Null bila tanggal tanam / umur
 * panen belum diisi admin. Semua tanggal dalam zona Asia/Jakarta.
 */
export function harvestInfo(
  plot: Pick<FarmPlot, "planted_at" | "harvest_days">,
  today: string = todayISO(),
): HarvestInfo | null {
  if (!plot.planted_at || !plot.harvest_days || plot.harvest_days <= 0) return null;
  const planted = plot.planted_at.slice(0, 10);
  const harvestDate = addDays(planted, plot.harvest_days);
  const daysLeft = daysBetween(today, harvestDate);
  const elapsed = daysBetween(planted, today);
  const progress = Math.min(1, Math.max(0, elapsed / plot.harvest_days));
  const status = daysLeft > 0 ? "growing" : daysLeft === 0 ? "ready" : "overdue";
  const label =
    status === "growing"
      ? `Panen ${daysLeft} hari lagi`
      : status === "ready"
        ? "Siap panen hari ini!"
        : `Lewat masa panen ${-daysLeft} hari`;
  return { harvestDate, daysLeft, progress, status, label };
}

/** Tanggal Indonesia singkat: "15 Jan 2027". */
export function fmtDateShort(dateStr: string): string {
  return new Date(`${dateStr.slice(0, 10)}T00:00:00+07:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
}
