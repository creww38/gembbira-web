"use client";
import Image from "next/image";
import Link from "next/link";
import { Brush, Bug, Droplets, Egg, Leaf, Ruler, UtensilsCrossed } from "lucide-react";
import { ACTIVITY_LABEL, type ActivityReport, type ActivityType } from "@/lib/types";
import { fmtDateTime } from "@/lib/utils";
import { StatusBadge } from "./ui";

export const ACTIVITY_ICON: Record<ActivityType, typeof Droplets> = {
  feeding: UtensilsCrossed,
  watering: Droplets,
  cleaning: Brush,
  egg_count: Egg,
  weeding: Leaf,
  pest_monitoring: Bug,
  growth_measurement: Ruler,
};

/** Daftar laporan sebagai kartu mobile — bukan tabel. */
export function ReportList({ reports, showUser = true }: { reports: ActivityReport[]; showUser?: boolean }) {
  if (!reports.length) return <p className="py-6 text-center text-sm text-muted">Belum ada laporan.</p>;
  return (
    <ul className="space-y-3">
      {reports.map((r) => {
        const Icon = ACTIVITY_ICON[r.activity_type] ?? Droplets;
        return (
        <li key={r.id} className="rounded-2xl border border-border bg-white p-4">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-light text-forest">
              <Icon className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold leading-snug">
                {ACTIVITY_LABEL[r.activity_type]} · {r.target_name}
              </p>
              {showUser && <p className="text-sm text-muted">{r.user_name}</p>}
              <p className="mt-0.5 text-sm text-muted">
                {r.quantity != null ? `${r.quantity} ${r.unit}` : "Tanpa jumlah"}
                {r.activity_type === "growth_measurement" && r.leaf_count != null
                  ? ` · ${r.leaf_count} helai daun`
                  : ""}{" "}
                · {fmtDateTime(r.performed_at)}
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <StatusBadge status={r.status} />
            {r.photos.length > 0 && <span className="text-xs text-muted">{r.photos.length} foto</span>}
          </div>
        </li>
        );
      })}
    </ul>
  );
}

/** Alias lama (dipakai halaman v1) — kini juga kartu mobile. */
export const ReportTable = ReportList;

export function PhotoStrip({ reports }: { reports: ActivityReport[] }) {
  const photos = reports.flatMap((r) => r.photos.map((p) => ({ ...p, report: r })));
  if (!photos.length) return <p className="py-6 text-center text-sm text-muted">Belum ada foto dokumentasi.</p>;
  return (
    <div className="grid grid-cols-2 gap-3">
      {photos.slice(0, 6).map((p) => (
        <Link key={p.id} href="/dokumentasi" className="overflow-hidden rounded-xl border border-border bg-white">
          <Image
            src={p.url}
            alt={`Dokumentasi ${p.report.target_name}`}
            width={400}
            height={300}
            className="aspect-[4/3] w-full object-cover"
            unoptimized
          />
          <div className="px-2.5 py-2 text-xs">
            <p className="truncate font-semibold">{p.report.target_name} · {p.report.user_name}</p>
            <p className="text-muted">{fmtDateTime(p.report.submitted_at)}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
