"use client";
/**
 * GEMBBIRA — toast adaptasi web dari ExpoKit Toast: kapsul satu baris,
 * kartu membulat bila ada deskripsi, ikon status (spinner saat memuat),
 * bilah waktu di tepi bawah, dan toast.promise yang berubah bentuk
 * (morph) dari loading menjadi sukses/gagal di tempat yang sama.
 */
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCircle2, Loader2, XCircle } from "lucide-react";
import { uid } from "@/lib/utils";
import { cn } from "@/lib/utils";

export type ToastKind = "ok" | "err" | "info" | "loading";
export interface ToastOptions {
  /** Lama tampil (ms). Default 3500; notifikasi ("info") 6000. */
  durationMs?: number;
  /** Bila diisi, ketuk toast akan membuka halaman ini. */
  href?: string;
  /** Baris kedua kecil di bawah judul. */
  description?: string;
}
export interface ToastPromiseMessages<T> {
  loading: string;
  success: string | ((result: T) => string);
  error: string | ((err: unknown) => string);
}
export interface ToastApi {
  (msg: string, kind?: ToastKind, opts?: ToastOptions): void;
  promise<T>(work: Promise<T>, messages: ToastPromiseMessages<T>, opts?: ToastOptions): Promise<T>;
}
interface Toast {
  id: string;
  msg: string;
  kind: ToastKind;
  href?: string;
  description?: string;
  durationMs: number;
}
const Ctx = createContext<ToastApi>(
  Object.assign(() => {}, { promise: async <T,>(work: Promise<T>) => work }),
);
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

const KIND_STYLE: Record<ToastKind, { color: string; Icon: typeof Bell }> = {
  ok: { color: "#16a34a", Icon: CheckCircle2 },
  err: { color: "#dc2626", Icon: XCircle },
  info: { color: "#d97706", Icon: Bell },
  loading: { color: "#f97316", Icon: Loader2 },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const schedule = useCallback(
    (id: string, durationMs: number) => {
      const old = timers.current.get(id);
      if (old) clearTimeout(old);
      timers.current.set(id, setTimeout(() => dismiss(id), durationMs));
    },
    [dismiss],
  );

  const push = useCallback(
    (msg: string, kind: ToastKind = "ok", opts?: ToastOptions) => {
      // Notifikasi melayang bisa dimatikan di Pengaturan; umpan balik
      // berhasil/gagal (ok/err) selalu tampil.
      if (kind === "info" && !toastNotifEnabled()) return;
      const id = uid();
      const durationMs = opts?.durationMs ?? (kind === "info" ? 6000 : 3500);
      setToasts((t) => [...t.slice(-2), { id, msg, kind, href: opts?.href, description: opts?.description, durationMs }]);
      if (kind !== "loading") schedule(id, durationMs);
      return id;
    },
    [schedule],
  );

  const promise = useCallback(
    async <T,>(work: Promise<T>, messages: ToastPromiseMessages<T>, opts?: ToastOptions): Promise<T> => {
      const id = uid();
      setToasts((t) => [
        ...t.slice(-2),
        { id, msg: messages.loading, kind: "loading" as ToastKind, description: opts?.description, durationMs: 3500 },
      ]);
      try {
        const result = await work;
        const msg = typeof messages.success === "function" ? messages.success(result) : messages.success;
        setToasts((t) => t.map((x) => (x.id === id ? { ...x, msg, kind: "ok" as ToastKind } : x)));
        schedule(id, opts?.durationMs ?? 3500);
        return result;
      } catch (err) {
        const msg = typeof messages.error === "function" ? messages.error(err) : messages.error;
        setToasts((t) => t.map((x) => (x.id === id ? { ...x, msg, kind: "err" as ToastKind, durationMs: 6000 } : x)));
        schedule(id, 6000);
        throw err;
      }
    },
    [schedule],
  );

  const api = useRef<ToastApi>(Object.assign(push, { promise }));
  api.current = Object.assign(push, { promise });

  return (
    <Ctx.Provider value={api.current}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-5 left-1/2 z-[100] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col items-center gap-2"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        {toasts.map((t) => {
          const { color, Icon } = KIND_STYLE[t.kind];
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                if (t.kind === "loading") return;
                if (t.href) router.push(t.href);
                dismiss(t.id);
              }}
              className={cn(
                "toast-in pointer-events-auto relative flex max-w-full items-center gap-2.5 overflow-hidden border border-border bg-card py-2.5 pl-3 pr-4 text-left shadow-[0_12px_32px_rgba(28,25,23,0.22)]",
                t.description ? "w-full rounded-[20px]" : "rounded-full",
              )}
            >
              <span
                aria-hidden
                className="flex size-7 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: `${color}1f`, color }}
              >
                <Icon className={cn("size-4", t.kind === "loading" && "animate-spin")} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-ink">{t.msg}</span>
                {t.description && (
                  <span className="block truncate text-[13px] text-muted">{t.description}</span>
                )}
              </span>
              {t.kind !== "loading" && (
                <span
                  aria-hidden
                  className="toast-bar absolute bottom-0 left-0 h-[2.5px] rounded-full"
                  style={{ backgroundColor: color, animationDuration: `${t.durationMs}ms` }}
                />
              )}
            </button>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}
