"use client";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ActivityReport } from "@/lib/types";
import { todayISO } from "@/lib/utils";

export interface WeeklyDatum {
  date?: string;
  label: string;
  feeding: number;
  watering: number;
  /** Tugas piket lain: bersihkan kotoran, catat telur, bersihkan rumput, pantau hama. */
  other: number;
}

type DayRow = { label: string; Pakan: number; Siram: number; Lainnya: number };

export function WeeklyChart({
  reports,
  data,
}: {
  reports?: ActivityReport[];
  data?: WeeklyDatum[];
}) {
  const days: DayRow[] =
    data?.map((d) => ({ label: d.label, Pakan: d.feeding, Siram: d.watering, Lainnya: d.other ?? 0 })) ??
    (() => {
      const out: DayRow[] = [];
      const list = reports ?? [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const iso = todayISO(d);
        const label = new Intl.DateTimeFormat("id-ID", { weekday: "short", timeZone: "Asia/Jakarta" }).format(d);
        out.push({
          label,
          Pakan: list.filter((r) => r.activity_type === "feeding" && r.performed_at.slice(0, 10) === iso).length,
          Siram: list.filter((r) => r.activity_type === "watering" && r.performed_at.slice(0, 10) === iso).length,
          Lainnya: list.filter(
            (r) => r.activity_type !== "feeding" && r.activity_type !== "watering" && r.performed_at.slice(0, 10) === iso,
          ).length,
        });
      }
      return out;
    })();

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={days} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--color-muted)" }} interval={0} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--color-muted)" }} width={32} />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="Pakan" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
          <Bar dataKey="Siram" fill="var(--color-forest)" radius={[6, 6, 0, 0]} />
          <Bar dataKey="Lainnya" fill="#65A30D" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
