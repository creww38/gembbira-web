"use client";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ReportStatus } from "@/lib/types";
import { STATUS_LABEL } from "@/lib/types";

/**
 * Tombol GEMBBIRA, adaptasi web dari ExpoKit Button: varian accent,
 * bentuk pill, block (lebar penuh), dan keadaan loading — label
 * ditemani spinner dan tombol tidak bisa ditekan selama memuat.
 */
export function Button({
  className,
  variant = "primary",
  size = "md",
  loading = false,
  pill = false,
  block = false,
  disabled,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "accent" | "secondary" | "outline" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  pill?: boolean;
  block?: boolean;
}) {
  return (
    <button
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
        pill ? "rounded-full" : "rounded-xl",
        block && "w-full",
        size === "sm" && "min-h-11 px-3 text-sm", size === "md" && "h-12 px-4 text-base", size === "lg" && "h-14 px-6 text-base",
        (variant === "primary" || variant === "accent") &&
          "bg-primary text-white shadow-[0_8px_20px_rgba(249,115,22,0.35)] hover:bg-forest",
        variant === "secondary" && "bg-light text-forest hover:bg-light",
        variant === "outline" && "border border-border bg-white text-ink hover:bg-cream",
        variant === "danger" && "bg-[#dc2626] text-white hover:bg-[#b91c1c]",
        variant === "ghost" && "text-ink hover:bg-cream",
        className,
      )}
      {...props}
    >
      {loading && <Loader2 aria-hidden className="size-5 shrink-0 animate-spin" />}
      <span className={cn("inline-flex items-center gap-2", loading && "opacity-85")}>{children}</span>
    </button>
  );
}
export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-3xl border border-border bg-white shadow-[0_2px_10px_rgba(28,25,23,0.06)]", className)}>{children}</div>;
}
export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn("flex h-12 w-full rounded-xl border border-border bg-white px-3 text-base text-ink outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/20", className)} {...props} />;
}
export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn("flex h-12 w-full rounded-xl border border-border bg-white px-3 text-base text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/20", className)} {...props}>{children}</select>;
}
export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("flex min-h-24 w-full rounded-xl border border-border bg-white px-3 py-2 text-base text-ink outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/20", className)} {...props} />;
}
export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-ink">{children}</label>;
}
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <div><Label>{label}</Label>{children}{hint && <p className="mt-1 text-xs text-muted">{hint}</p>}</div>;
}
const STATUS_STYLE: Record<ReportStatus, string> = {
  scheduled: "bg-slate-100 text-slate-700", completed: "bg-sky-100 text-sky-800",
  pending_verification: "bg-amber-100 text-amber-800", approved: "bg-light text-forest",
  rejected: "bg-red-100 text-red-800", overdue: "bg-orange-100 text-orange-800",
};
export function StatusBadge({ status }: { status: ReportStatus }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold", STATUS_STYLE[status])}>{STATUS_LABEL[status]}</span>;
}
export function EmptyState({ title, desc }: { title: string; desc: string }) {
  return <div className="rounded-2xl border border-dashed border-border bg-cream/60 px-4 py-10 text-center"><p className="font-semibold text-ink">{title}</p><p className="mt-1 text-sm text-muted">{desc}</p></div>;
}
