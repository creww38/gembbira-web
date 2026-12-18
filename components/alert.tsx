/**
 * GEMBBIRA — banner peringatan inline, adaptasi web dari ExpoKit Alert
 * (gaya "soft"): kartu netral, ikon berwarna di dalam halo, judul +
 * deskripsi, tombol aksi kapsul (utama terisi warna nada, kedua
 * transparan), dan tombol tutup bila dismissible.
 */
"use client";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type AlertVariant = "info" | "success" | "warning" | "danger";

const TONES: Record<AlertVariant, { color: string; Icon: typeof Info }> = {
  info: { color: "#2563eb", Icon: Info },
  success: { color: "#16a34a", Icon: CheckCircle2 },
  warning: { color: "#d97706", Icon: AlertTriangle },
  danger: { color: "#dc2626", Icon: XCircle },
};

export interface AlertAction {
  label: string;
  onPress: () => void;
}

export function Alert({
  variant = "info",
  title,
  description,
  actions,
  dismissible = false,
  onDismiss,
  className,
}: {
  variant?: AlertVariant;
  title: string;
  description?: string;
  actions?: { primary?: AlertAction; secondary?: AlertAction };
  dismissible?: boolean;
  onDismiss?: () => void;
  className?: string;
}) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  const { color, Icon } = TONES[variant];

  const dismiss = () => {
    setHidden(true);
    onDismiss?.();
  };

  return (
    <div
      role="alert"
      className={cn(
        "relative flex gap-3 rounded-2xl border border-border bg-card p-4 shadow-[0_2px_10px_rgba(28,25,23,0.06)]",
        className,
      )}
    >
      {/* Ikon dalam halo: cakram warna nada 14% + cincin 8% */}
      <span
        aria-hidden
        className="flex size-11 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: `${color}14`, boxShadow: `0 0 0 5px ${color}0d` }}
      >
        <span
          className="flex size-9 items-center justify-center rounded-full"
          style={{ backgroundColor: `${color}24`, color }}
        >
          <Icon className="size-5" />
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <p className="pr-6 text-[15px] font-bold leading-snug text-ink">{title}</p>
        {description && <p className="mt-0.5 text-sm leading-relaxed text-muted">{description}</p>}
        {actions && (actions.primary || actions.secondary) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {actions.primary && (
              <button
                type="button"
                onClick={actions.primary.onPress}
                className="min-h-9 rounded-full px-4 text-sm font-semibold text-white transition-transform active:scale-95"
                style={{ backgroundColor: color }}
              >
                {actions.primary.label}
              </button>
            )}
            {actions.secondary && (
              <button
                type="button"
                onClick={() => {
                  actions.secondary?.onPress();
                  if (onDismiss) setHidden(true);
                }}
                className="min-h-9 rounded-full bg-ink/[0.06] px-4 text-sm font-semibold text-ink transition-transform active:scale-95"
              >
                {actions.secondary.label}
              </button>
            )}
          </div>
        )}
      </div>
      {dismissible && (
        <button
          type="button"
          aria-label="Tutup peringatan"
          onClick={dismiss}
          className="absolute right-2 top-2 rounded-full p-1.5 text-muted transition-colors active:bg-cream"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}
