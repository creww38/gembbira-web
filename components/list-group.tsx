/**
 * GEMBBIRA — daftar berkelompok ala iOS, adaptasi web dari ExpoKit
 * ListGroup / ListItem / Switch: judul grup huruf kapital kecil, kartu
 * membulat berisi baris berubin ikon warna, nilai abu di kanan, chevron,
 * garis pemisah menjorok mulai dari teks, baris destruktif merah, dan
 * teks kaki grup. Switch gaya Material 3 (varian material ExpoKit).
 */
"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function ListGroup({
  header,
  footer,
  children,
  className,
}: {
  header?: string;
  footer?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("mb-5", className)}>
      {header && (
        <h2 className="mb-1.5 px-4 text-[12.5px] font-semibold uppercase tracking-[0.6px] text-muted">
          {header}
        </h2>
      )}
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_2px_10px_rgba(28,25,23,0.06)]">
        {children}
      </div>
      {footer && <p className="mt-1.5 px-4 text-[12.5px] leading-[17px] text-muted">{footer}</p>}
    </section>
  );
}

export function ListItem({
  icon,
  iconColor = "#78716c",
  title,
  subtitle,
  value,
  destructive = false,
  chevron = true,
  trailing,
  href,
  onPress,
}: {
  icon?: ReactNode;
  iconColor?: string;
  title: string;
  subtitle?: string;
  value?: string;
  destructive?: boolean;
  chevron?: boolean;
  trailing?: ReactNode;
  href?: string;
  onPress?: () => void;
}) {
  const rowClass = cn(
    "relative flex min-h-[52px] w-full items-center gap-3 px-4 py-2 text-left",
    "after:absolute after:bottom-0 after:left-[58px] after:right-0 after:h-px after:bg-border last:after:hidden",
    (href || onPress) && "transition-colors active:bg-cream",
  );
  const content = (
    <>
      {icon && (
        <span
          aria-hidden
          className="flex size-[30px] shrink-0 items-center justify-center rounded-lg text-white [&>svg]:size-[18px]"
          style={{ backgroundColor: iconColor }}
        >
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            "block truncate text-[15px] tracking-[-0.2px]",
            destructive ? "font-semibold text-[#dc2626]" : "text-ink",
          )}
        >
          {title}
        </span>
        {subtitle && <span className="block truncate text-[13px] text-muted">{subtitle}</span>}
      </span>
      {value && <span className="max-w-[42%] shrink-0 truncate text-[15px] text-muted">{value}</span>}
      {trailing}
      {chevron && (href || onPress) && <ChevronRight aria-hidden className="size-4 shrink-0 text-muted/60" />}
    </>
  );
  if (href) {
    return (
      <Link href={href} className={rowClass}>
        {content}
      </Link>
    );
  }
  if (onPress) {
    return (
      <button type="button" onClick={onPress} className={rowClass}>
        {content}
      </button>
    );
  }
  return <div className={rowClass}>{content}</div>;
}

/**
 * Sakelar adaptasi web dari ExpoKit Switch varian "material" (Material 3):
 * trek berbingkai 2px, jempol kecil abu saat mati, jempol besar putih
 * bercentang saat menyala, dan meregang sesaat ketika ditekan.
 */
export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "group relative h-8 w-[52px] shrink-0 rounded-full border-2 transition-colors duration-300",
        checked ? "border-primary bg-primary" : "border-muted bg-muted/10",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute top-1/2 flex -translate-y-1/2 items-center justify-center rounded-full transition-all duration-300 ease-[cubic-bezier(.34,1.4,.64,1)] group-active:scale-x-125",
          checked
            ? "left-[22px] size-6 bg-white text-primary shadow-[0_1px_4px_rgba(28,25,23,0.3)]"
            : "left-[6px] size-4 bg-muted",
        )}
      >
        {checked && <Check className="size-4" strokeWidth={3} />}
      </span>
    </button>
  );
}
