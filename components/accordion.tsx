/**
 * GEMBBIRA — akordeon adaptasi web dari ExpoKit Accordion: baris judul
 * diketuk untuk membuka penjelasan, chevron berputar 180°, dan isi
 * mengembang halus mengikuti tinggi kontennya. Banyak item boleh
 * terbuka sekaligus (defaultValue berupa daftar).
 */
"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const AccordionCtx = createContext<{
  open: string[];
  toggle: (value: string) => void;
}>({ open: [], toggle: () => {} });

export function Accordion({
  defaultValue = [],
  children,
  className,
}: {
  defaultValue?: string[];
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState<string[]>(defaultValue);
  const toggle = (value: string) =>
    setOpen((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));
  return (
    <AccordionCtx.Provider value={{ open, toggle }}>
      <div className={className}>{children}</div>
    </AccordionCtx.Provider>
  );
}

export function AccordionItem({
  value,
  title,
  subtitle,
  icon,
  trailing,
  children,
}: {
  value: string;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  trailing?: ReactNode;
  children: ReactNode;
}) {
  const { open, toggle } = useContext(AccordionCtx);
  const isOpen = open.includes(value);
  return (
    <div className="relative after:absolute after:bottom-0 after:left-0 after:right-0 after:h-px after:bg-border last:after:hidden">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => toggle(value)}
        className="flex min-h-14 w-full items-center gap-3 py-3.5 text-left transition-colors active:bg-cream/60"
      >
        {icon}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15.5px] tracking-[-0.1px] text-ink">{title}</span>
          {subtitle && <span className="block truncate text-[13px] leading-[18px] text-muted">{subtitle}</span>}
        </span>
        {trailing}
        <ChevronDown
          aria-hidden
          className={cn(
            "size-[18px] shrink-0 transition-transform duration-300",
            isOpen ? "rotate-180 text-primary" : "text-muted/60",
          )}
        />
      </button>
      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]",
          isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="overflow-hidden">
          <div className={cn("pb-4 text-[14.5px] leading-[21px] text-muted", icon && "pl-12")}>{children}</div>
        </div>
      </div>
    </div>
  );
}
