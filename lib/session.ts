"use client";
import type { Profile } from "./types";
import { DEMO_USERS } from "./demo-data";
const KEY = "gembbira-session";
export function getSession(): Profile | null {
  if (typeof window === "undefined") return null;
  try { const raw = localStorage.getItem(KEY); if (!raw) return null; const u = JSON.parse(raw) as Profile; return DEMO_USERS.find((d) => d.id === u.id) ?? u; } catch { return null; }
}
export function setSession(user: Profile) { localStorage.setItem(KEY, JSON.stringify(user)); }
export function clearSession() { localStorage.removeItem(KEY); }
export function findDemoUserByEmail(email: string): Profile | undefined {
  return DEMO_USERS.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
}
