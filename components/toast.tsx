"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCircle2, XCircle } from "lucide-react";
import { uid } from "@/lib/utils";

export type ToastKind = "ok" | "err" | "info";
export interface ToastOptions {
  /** Lama tampil (ms). Default 3500; notifikasi ("info") 6000. */
  durationMs?: number;
  /** Bila diisi, ketuk toast akan membuka halaman ini. */
  href?: string;
}
interface Toast { id: string; msg: string; kind: ToastKind; href?: string; }
const Ctx = createContext<(msg: string, kind?: ToastKind, opts?: ToastOptions) => void>(() => {});
export const useToast = () => useContext(Ctx);

/** Preferensi notifikasi melayang (diatur di Pengaturan). Default aktif. */
export const TOAST_NOTIF_KEY = "gembbira-toast-notif";
export function toastNotifEnabled(): boolean {
  try {
    return localStorage.getItem(TOAST_NOTIF_KEY) !== "off";
  } catch {
    return true;
  }
}
export function ToastProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((msg: string, kind: ToastKind = "ok", opts?: ToastOptions) => {
    // Notifikasi melayang bisa dimatikan di Pengaturan; umpan balik
    // berhasil/gagal (ok/err) selalu tampil.
    if (kind === "info" && !toastNotifEnabled()) return;
    const id = uid();
    setToasts((t) => [...t, { id, msg, kind, href: opts?.href }]);
    setTimeout(
      () => setToasts((t) => t.filter((x) => x.id !== id)),
      opts?.durationMs ?? (kind === "info" ? 6000 : 3500),
    );
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="fixed bottom-5 left-1/2 z-[100] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2" style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
        {toasts.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              if (t.href) router.push(t.href);
              setToasts((x) => x.filter((y) => y.id !== t.id));
            }}
            className="flex items-center gap-2 rounded-xl bg-dark px-4 py-3 text-left text-sm font-medium text-white shadow-lg"
          >
            {t.kind === "ok" ? (
              <CheckCircle2 className="size-5 shrink-0 text-[#4ade80]" />
            ) : t.kind === "info" ? (
              <Bell className="size-5 shrink-0 text-amber-300" />
            ) : (
              <XCircle className="size-5 shrink-0 text-red-400" />
            )}
            <span className="line-clamp-3">{t.msg}</span>
          </button>
        ))}
      </div>
    </Ctx.Provider>
  );
}
