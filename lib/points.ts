/**
 * GEMBBIRA v3.7 — sistem poin gaya AgroPulse.
 *
 * Poin dihitung live dari laporan (tidak ada tabel baru):
 * laporan disetujui = 25 poin, laporan terkirim (menunggu verifikasi) = 10
 * poin, laporan ditolak = 0. Poin menentukan tingkat keanggotaan
 * (Bronze → Silver → Gold → Platinum) yang tampil di dashboard.
 * Hadiah TKK (quest bulanan tim, v3.6) tetap diklaim terpisah di /pengaturan.
 */
import type { ActivityReport } from "./types";

export const POINTS_APPROVED = 25;
export const POINTS_SUBMITTED = 10;

export interface TierDef {
  name: string;
  min: number;
}
export const MEMBER_TIERS: TierDef[] = [
  { name: "Bronze", min: 0 },
  { name: "Silver", min: 500 },
  { name: "Gold", min: 1000 },
  { name: "Platinum", min: 2500 },
];

export function computePoints(reports: ActivityReport[]): number {
  let total = 0;
  for (const r of reports) {
    if (r.status === "approved") total += POINTS_APPROVED;
    else if (r.status === "pending_verification") total += POINTS_SUBMITTED;
  }
  return total;
}

export interface TierProgress {
  current: TierDef;
  next: TierDef | null;
  /** 0..1 menuju tingkat berikutnya (1 bila sudah Platinum). */
  progress: number;
  /** Poin yang masih kurang ke tingkat berikutnya (0 bila sudah Platinum). */
  toNext: number;
}

export function memberTier(points: number): TierProgress {
  let current = MEMBER_TIERS[0];
  let next: TierDef | null = null;
  for (let i = 0; i < MEMBER_TIERS.length; i++) {
    if (points >= MEMBER_TIERS[i].min) current = MEMBER_TIERS[i];
    else {
      next = MEMBER_TIERS[i];
      break;
    }
  }
  if (!next) return { current, next: null, progress: 1, toNext: 0 };
  return {
    current,
    next,
    progress: Math.min(1, Math.max(0, (points - current.min) / (next.min - current.min))),
    toNext: next.min - points,
  };
}
