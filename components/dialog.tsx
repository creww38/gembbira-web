"use client";
/**
 * GEMBBIRA — dialog konfirmasi adaptasi web dari ExpoKit Dialog: kartu
 * tengah dengan ikon nada dalam halo, judul + deskripsi, tombol pill
 * batal/konfirmasi, animasi skala masuk, backdrop & Escape untuk batal.
 * `useConfirm` memberi API promise pengganti window.confirm.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, Bell, CheckCircle2, Info, XCircle } from "lucide-react";
import { Button } from "@/components/ui";

export type DialogTone = "info" | "success" | "warning" | "danger";

const TONES: Record<DialogTone, { color: string; Icon: typeof Info }> = {
  info: { color: "#2563eb", Icon: Info },
  success: { color: "#16a34a", Icon: CheckCircle2 },
  warning: { color: "#d97706", Icon: AlertTriangle },
  danger: { color: "#dc2626", Icon: XCircle },
};

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tone?: DialogTone;
  title: string;
  description?: string;
  cancelLabel?: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm?: () => void;
  icon?: ReactNode;
}

export function Dialog({
  open,
  onOpenChange,
  tone,
  title,
  description,
  cancelLabel = "Batal",
  confirmLabel = "Ya",
  destructive = false,
  onConfirm,
  icon,
}: DialogProps) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onOpenChange]);

  if (!open) return null;
  const effectiveTone = tone ?? (destructive ? "danger" : undefined);
  const toneStyle = effectiveTone ? TONES[effectiveTone] : null;
  const Icon = toneStyle?.Icon ?? Bell;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-6" role="presentation">
      <button
        type="button"
        aria-label="Tutup dialog"
        className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
        onClick={() => onOpenChange(false)}
      />
      <div
        role={destructive || effectiveTone === "danger" || effectiveTone === "warning" ? "alertdialog" : "dialog"}
        aria-modal="true"
        aria-label={title}
        className="dialog-in relative w-full max-w-xs rounded-[24px] border border-border bg-card p-5 text-center shadow-[0_24px_60px_rgba(28,25,23,0.35)]"
      >
        {(toneStyle || icon) && (
          <span
            aria-hidden
            className="mx-auto mb-3 flex size-14 items-center justify-center rounded-full"
            style={
              toneStyle
                ? { backgroundColor: `${toneStyle.color}14`, boxShadow: `0 0 0 6px ${toneStyle.color}0d`, color: toneStyle.color }
                : undefined
            }
          >
            {icon ?? <Icon className="size-7" />}
          </span>
        )}
        <p className="text-[17px] font-bold leading-snug text-ink">{title}</p>
        {description && <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>}
        <div className="mt-5 flex gap-2">
          <Button pill variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
            {cancelLabel}
          </Button>
          <Button
            pill
            variant={destructive ? "danger" : "accent"}
            className="flex-1"
            onClick={() => {
              onOpenChange(false);
              onConfirm?.();
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export interface ConfirmOptions {
  title: string;
  description?: string;
  tone?: DialogTone;
  cancelLabel?: string;
  confirmLabel?: string;
  destructive?: boolean;
}

/** Pengganti window.confirm: `if (!(await confirm({...}))) return;` */
export function useConfirm(): [(options: ConfirmOptions) => Promise<boolean>, ReactNode] {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolveRef = useRef<((value: boolean) => void) | null>(null);

  const confirm = useCallback((opts: ConfirmOptions) => {
    setOptions(opts);
    return new Promise<boolean>((resolve) => {
      resolveRef.current = resolve;
    });
  }, []);

  const settle = useCallback((value: boolean) => {
    setOptions(null);
    resolveRef.current?.(value);
    resolveRef.current = null;
  }, []);

  const element = options ? (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) settle(false);
      }}
      tone={options.tone}
      title={options.title}
      description={options.description}
      cancelLabel={options.cancelLabel}
      confirmLabel={options.confirmLabel}
      destructive={options.destructive}
      onConfirm={() => settle(true)}
    />
  ) : null;

  return [confirm, element];
}
