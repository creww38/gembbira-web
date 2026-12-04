"use client";
import Link from "next/link";
import { CalendarDays, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { ACTIVITY_META, ACTIVITY_TYPES } from "@/lib/types";
import { ACTIVITY_ICON } from "@/components/report-list";

const HREF: Record<string, string> = {
  feeding: "/pakan",
  watering: "/penyiraman",
  cleaning: "/bersihkan",
  egg_count: "/telur",
  weeding: "/rumput",
  pest_monitoring: "/hama",
};

export default function LaporPage() {
  return (
    <AppShell title="Lapor Aktivitas" subtitle="Pilih jenis tugas piket yang baru saja Anda kerjakan. Foto bukti wajib.">
      <div className="space-y-4">
        {ACTIVITY_TYPES.map((t) => {
          const Icon = ACTIVITY_ICON[t];
          const meta = ACTIVITY_META[t];
          return (
            <Link
              key={t}
              href={HREF[t]}
              className="flex min-h-24 items-center gap-4 rounded-3xl border border-border bg-white p-5 shadow-sm active:scale-[0.99]"
            >
              <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-light text-forest">
                <Icon className="size-8" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-bold text-ink">{meta.label}</span>
                <span className="mt-0.5 block text-sm leading-relaxed text-muted">{meta.hint}</span>
              </span>
              <ChevronRight className="size-6 shrink-0 text-muted" />
            </Link>
          );
        })}
        <Link
          href="/jadwal"
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-border bg-white px-4 py-3 text-[15px] font-semibold text-forest"
        >
          <CalendarDays className="size-5" /> Lihat jadwal piket saya
        </Link>
      </div>
    </AppShell>
  );
}
