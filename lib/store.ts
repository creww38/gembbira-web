"use client";
import { useSyncExternalStore } from "react";
import type { ActivityLog, ActivityReport, ActivitySchedule, ActivityVerification, AppNotification, Coop, FarmPlot, Profile } from "./types";
import { DEMO_COOPS, DEMO_PLOTS, DEMO_USERS, demoReports, demoSchedules } from "./demo-data";
import { nowISO, uid } from "./utils";

export interface StoreState {
  users: Profile[]; coops: Coop[]; plots: FarmPlot[]; schedules: ActivitySchedule[];
  reports: ActivityReport[]; verifications: ActivityVerification[];
  notifications: AppNotification[]; logs: ActivityLog[];
}
const KEY = "gembbira-demo-v1";
let state: StoreState | null = null;
const listeners = new Set<() => void>();
function seed(): StoreState {
  return {
    users: DEMO_USERS, coops: DEMO_COOPS, plots: DEMO_PLOTS, schedules: demoSchedules(),
    reports: demoReports(),
    verifications: [
      { id: "ver-1", report_id: "rep-2", verifier_id: "u-admin", verifier_name: "Dewi Lestari", status: "approved", notes: "Foto jelas, jumlah sesuai.", verified_at: new Date().toISOString() },
      { id: "ver-2", report_id: "rep-3", verifier_id: "u-admin", verifier_name: "Dewi Lestari", status: "rejected", notes: "Foto terlalu gelap, mohon foto ulang.", verified_at: new Date().toISOString() },
      { id: "ver-3", report_id: "rep-4", verifier_id: "u-admin", verifier_name: "Dewi Lestari", status: "approved", notes: "Sudah jelas, terima kasih.", verified_at: new Date().toISOString() },
    ],
    notifications: [
      { id: "n-1", user_id: "u-budi", title: "Jadwal pakan pagi", message: "Kandang A — pukul 07:00 WIB.", is_read: false, created_at: new Date().toISOString() },
      { id: "n-2", user_id: "u-agus", title: "Laporan ditolak", message: "Laporan Kandang B perlu foto ulang.", is_read: false, created_at: new Date().toISOString() },
    ],
    logs: [{ id: "log-1", user_id: "u-admin", action: "verifikasi", description: "Menyetujui laporan Rina Marlina (Lahan Sayur).", created_at: new Date().toISOString() }],
  };
}
export function getStore(): StoreState {
  if (state) return state;
  if (typeof window !== "undefined") {
    try { const raw = localStorage.getItem(KEY); if (raw) { state = JSON.parse(raw) as StoreState; return state; } } catch { /* abaikan */ }
  }
  state = seed();
  return state;
}
function persist() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* penyimpanan penuh */ } listeners.forEach((l) => l()); }
export function useStore(): StoreState {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; },
    () => getStore(),
    () => seed(),
  );
}
export function updateStore(fn: (s: StoreState) => void) { const s = getStore(); fn(s); state = s; persist(); }
export function addLog(userId: string, action: string, description: string) {
  updateStore((s) => { s.logs.unshift({ id: uid(), user_id: userId, action, description, created_at: nowISO() }); });
}
export function addNotification(userId: string, title: string, message: string) {
  updateStore((s) => { s.notifications.unshift({ id: uid(), user_id: userId, title, message, is_read: false, created_at: nowISO() }); });
}
export function resetDemo() { state = seed(); if (typeof window !== "undefined") localStorage.removeItem(KEY); listeners.forEach((l) => l()); }
