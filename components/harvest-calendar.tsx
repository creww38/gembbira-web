/**
 * GEMBBIRA — kalender pengingat panen, adaptasi web dari ExpoKit Calendar
 * (demo "Marked"): hari panen terisi penuh warna, hari tanam diberi titik
 * di bawah angka, ada legenda, dan ketuk tanggal untuk melihat rinciannya.
 * Minggu dimulai Senin; selalu 6 baris agar tinggi tidak berubah.
 */
"use client";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Sprout, Wheat } from "lucide-react";
import { harvestInfo } from "@/lib/harvest";
import { addDays } from "@/lib/time";
import { todayISO } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { FarmPlot } from "@/lib/types";

/** Warna penanda dari demo ExpoKit: TRIP / DUE / DONE. */
const COLOR_PANEN = "#f59e0b";
const COLOR_LEWAT = "#ef4444";
const COLOR_TANAM = "#22c55e";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

interface DayEvent {
  kind: "panen" | "tanam";
  plot: FarmPlot;
  /** Sisa hari ke panen (negatif = lewat); hanya untuk kind panen. */
  daysLeft?: number;
}

function dateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function HarvestCalendar({ plots }: { plots: FarmPlot[] }) {
  const today = todayISO();
  const [cursor, setCursor] = useState(() => {
    const [y, m] = today.split("-").map(Number);
    return { year: y, month: m - 1 };
  });
  const [selected, setSelected] = useState(today);

  /** Peta tanggal → kejadian tanam/panen semua lahan. */
  const events = useMemo(() => {
    const map = new Map<string, DayEvent[]>();
    const push = (key: string, ev: DayEvent) => {
      const list = map.get(key) ?? [];
      list.push(ev);
      map.set(key, list);
    };
    for (const plot of plots) {
      const info = harvestInfo(plot, today);
      if (!info || !plot.planted_at) continue;
      push(plot.planted_at.slice(0, 10), { kind: "tanam", plot });
      push(info.harvestDate, { kind: "panen", plot, daysLeft: info.daysLeft });
    }
    return map;
  }, [plots, today]);

  /** 42 sel (6 minggu) mulai Senin pada/ sebelum tanggal 1. */
  const cells = useMemo(() => {
    const first = dateKey(cursor.year, cursor.month, 1);
    const dow = new Date(`${first}T12:00:00+07:00`).getDay(); // 0=Minggu
    const start = addDays(first, -((dow + 6) % 7));
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }, [cursor]);

  const moveMonth = (delta: number) =>
    setCursor(({ year, month }) => {
      const next = month + delta;
      return { year: year + Math.floor(next / 12), month: ((next % 12) + 12) % 12 };
    });

  const isCurrentMonth =
    cursor.year === Number(today.slice(0, 4)) && cursor.month === Number(today.slice(5, 7)) - 1;
  const selectedEvents = events.get(selected) ?? [];
  const selectedLabel = new Date(`${selected}T12:00:00+07:00`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });

  return (
    <div className="mt-5 border-t border-border/60 pt-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[17px] tracking-[-0.3px]">
          {MONTHS[cursor.month]} {cursor.year}
        </p>
        <div className="flex items-center gap-1">
          {!isCurrentMonth && (
            <button
              type="button"
              onClick={() => {
                const [y, m] = today.split("-").map(Number);
                setCursor({ year: y, month: m - 1 });
                setSelected(today);
              }}
              className="mr-1 rounded-full bg-cream px-3 py-1.5 text-[13px] font-semibold text-forest active:bg-light"
            >
              Hari ini
            </button>
          )}
          <button
            type="button"
            aria-label="Bulan sebelumnya"
            onClick={() => moveMonth(-1)}
            className="flex size-8 items-center justify-center rounded-full text-ink active:bg-cream"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Bulan berikutnya"
            onClick={() => moveMonth(1)}
            className="flex size-8 items-center justify-center rounded-full text-ink active:bg-cream"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-7">
        {WEEKDAYS.map((d) => (
          <span key={d} className="py-1 text-center text-[13px] tracking-[0.2px] text-muted">
            {d}
          </span>
        ))}
        {cells.map((key) => {
          const dayEvents = events.get(key) ?? [];
          const harvest = dayEvents.find((e) => e.kind === "panen");
          const planted = dayEvents.some((e) => e.kind === "tanam");
          const inMonth = Number(key.slice(5, 7)) - 1 === cursor.month;
          const isToday = key === today;
          const isSelected = key === selected;
          const overdue = harvest !== undefined && (harvest.daysLeft ?? 0) < 0;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelected(key)}
              aria-pressed={isSelected}
              aria-label={`${key}${harvest ? ", hari panen" : ""}${planted ? ", hari tanam" : ""}`}
              className="flex flex-col items-center py-0.5"
            >
              <span
                className={cn(
                  "flex size-9 items-center justify-center rounded-full text-[15px] [font-variant-numeric:tabular-nums] transition-transform active:scale-90",
                  !inMonth && "text-muted/40",
                  harvest && "font-bold text-white",
                  isSelected && !harvest && "bg-primary font-bold text-white",
                  isSelected && harvest && "ring-2 ring-primary ring-offset-2",
                  isToday && !isSelected && "font-bold text-primary ring-2 ring-primary/60",
                )}
                style={harvest ? { backgroundColor: overdue ? COLOR_LEWAT : COLOR_PANEN } : undefined}
              >
                {Number(key.slice(8, 10))}
              </span>
              <span
                aria-hidden
                className="mt-0.5 size-[5px] rounded-full"
                style={{ backgroundColor: planted ? COLOR_TANAM : "transparent" }}
              />
            </button>
          );
        })}
      </div>

      {/* Legenda ala demo ExpoKit */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5">
        {[
          ["Panen", COLOR_PANEN],
          ["Lewat panen", COLOR_LEWAT],
          ["Tanam", COLOR_TANAM],
        ].map(([label, color]) => (
          <span key={label} className="flex items-center gap-1.5 text-[13px] text-muted">
            <span className="size-2 rounded-full" style={{ backgroundColor: color }} />
            {label}
          </span>
        ))}
        <span className="flex items-center gap-1.5 text-[13px] text-muted">
          <span className="size-2 rounded-full ring-2 ring-primary/60" />
          Hari ini
        </span>
      </div>

      {/* Rincian tanggal terpilih */}
      <div className="mt-3 rounded-2xl bg-cream px-4 py-3">
        <p className="text-sm font-bold">{selectedLabel}</p>
        {selectedEvents.length ? (
          <ul className="mt-1.5 space-y-1.5">
            {selectedEvents.map((ev, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                {ev.kind === "panen" ? (
                  <Wheat className="mt-0.5 size-4 shrink-0" style={{ color: (ev.daysLeft ?? 0) < 0 ? COLOR_LEWAT : COLOR_PANEN }} />
                ) : (
                  <Sprout className="mt-0.5 size-4 shrink-0" style={{ color: COLOR_TANAM }} />
                )}
                <span>
                  {ev.kind === "panen" ? "Panen" : "Tanam"}{" "}
                  <strong>
                    {ev.plot.name}
                    {ev.plot.plant_type ? ` · ${ev.plot.plant_type}` : ""}
                  </strong>
                  {ev.kind === "panen" &&
                    ((ev.daysLeft ?? 0) > 0
                      ? ` — ${ev.daysLeft} hari lagi`
                      : ev.daysLeft === 0
                        ? " — siap panen hari ini!"
                        : ` — sudah lewat ${-(ev.daysLeft ?? 0)} hari`)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-muted">Tidak ada jadwal tanam/panen pada tanggal ini.</p>
        )}
      </div>
    </div>
  );
}
