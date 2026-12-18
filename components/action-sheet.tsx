/**
 * GEMBBIRA — ActionSheet versi web, diadaptasi dari ExpoKit ActionSheet
 * (varian "inset" ala iOS): kartu membulat melayang di atas, judul +
 * pesan kecil di tengah, baris aksi dipisah garis rambut, dan kartu
 * Batal terpisah di bawahnya. Meluncur naik di atas latar yang memudar;
 * ketuk latar / tombol Escape / Batal untuk menutup.
 */
"use client";
import { useEffect, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ActionSheetAction {
  label: string;
  icon?: ReactNode;
  /** Warna merah untuk aksi menghapus / tidak bisa dibatalkan. */
  destructive?: boolean;
  disabled?: boolean;
  /** Kembalikan false untuk membiarkan lembar tetap terbuka. */
  onPress?: () => void | boolean;
}

export function ActionSheet({
  open,
  onOpenChange,
  title,
  message,
  actions,
  cancelLabel = "Batal",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  message?: string;
  actions: ActionSheetAction[];
  cancelLabel?: string | null;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={title ?? "Pilihan aksi"}>
      <button
        type="button"
        aria-label="Tutup"
        className="sheet-backdrop absolute inset-0 h-full w-full cursor-default bg-dark/50"
        onClick={() => onOpenChange(false)}
      />
      <div className="sheet-panel absolute inset-x-0 bottom-0 mx-auto w-full max-w-md px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="overflow-hidden rounded-3xl bg-card shadow-[0_12px_40px_rgba(28,25,23,0.25)]">
          {(title || message) && (
            <div className="border-b border-border px-5 py-3.5 text-center">
              {title && <p className="text-sm font-bold text-ink">{title}</p>}
              {message && <p className="mt-0.5 text-xs leading-relaxed text-muted">{message}</p>}
            </div>
          )}
          <div className="divide-y divide-border">
            {actions.map((a) => (
              <button
                key={a.label}
                type="button"
                disabled={a.disabled}
                onClick={() => {
                  if (a.onPress?.() !== false) onOpenChange(false);
                }}
                className={cn(
                  "flex h-14 w-full items-center justify-center gap-2.5 px-5 text-base font-semibold transition-colors active:bg-cream disabled:opacity-50",
                  a.destructive ? "text-[#dc2626]" : "text-primary",
                )}
              >
                {a.icon}
                {a.label}
              </button>
            ))}
          </div>
        </div>
        {cancelLabel && (
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="mt-2 flex h-14 w-full items-center justify-center rounded-3xl bg-card text-base font-bold text-primary shadow-[0_12px_40px_rgba(28,25,23,0.25)] transition-colors active:bg-cream"
          >
            {cancelLabel}
          </button>
        )}
      </div>
    </div>
  );
}
