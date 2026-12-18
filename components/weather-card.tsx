/**
 * GEMBBIRA — kartu cuaca Bogor, adaptasi web dari ExpoKit
 * WeatherDaySwitcher: langit gradien berubah mengikuti kondisi, hujan
 * beranimasi saat hujan/badai, suhu besar + ikon, dan tab hari di bawah
 * untuk berpindah hari. Data nyata dari Open-Meteo (tanpa kunci API),
 * di-cache 30 menit di sessionStorage. Gagal memuat = kartu disembunyikan
 * agar dashboard tidak terganggu.
 */
"use client";
import { useEffect, useState } from "react";
import { Cloud, CloudLightning, CloudRain, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

type Sky = "cerah" | "berawan" | "hujan" | "badai";

interface ForecastDay {
  date: string; // YYYY-MM-DD (WIB)
  sky: Sky;
  temp: number;
  high: number;
  low: number;
}

const SKY_LABEL: Record<Sky, string> = {
  cerah: "Cerah",
  berawan: "Berawan",
  hujan: "Hujan",
  badai: "Badai Petir",
};

/** Palet langit ExpoKit: [atas, tengah, bawah, kabut cahaya]. */
const SKY_PALETTE: Record<Sky, [string, string, string, string]> = {
  cerah: ["#1e6ece", "#3484dd", "#468fe1", "#91abba"],
  berawan: ["#4d6984", "#637f98", "#849bb0", "#91a6b9"],
  hujan: ["#3d5063", "#4e6276", "#65798d", "#798da0"],
  badai: ["#303945", "#434d5b", "#515d6d", "#687482"],
};

const SKY_ADVICE: Record<Sky, string> = {
  cerah: "Pastikan air minum ayam cukup dan lahan tersiram pagi/sore.",
  berawan: "Enak buat piket — penyiraman tetap seperti biasa.",
  hujan: "Penyiraman bisa dikurangi, pastikan kandang tetap kering.",
  badai: "Tunda kerja di lahan terbuka, amankan kandang lebih dulu.",
};

function SkyIcon({ sky, className }: { sky: Sky; className?: string }) {
  const Icon = sky === "cerah" ? Sun : sky === "berawan" ? Cloud : sky === "hujan" ? CloudRain : CloudLightning;
  return <Icon className={className} strokeWidth={2.1} />;
}

/** Kode cuaca WMO dari Open-Meteo → kategori langit kartu. */
function skyFromCode(code: number): Sky {
  if (code <= 1) return "cerah";
  if (code === 2 || code === 3 || code === 45 || code === 48) return "berawan";
  if (code >= 95) return "badai";
  return "hujan";
}

const CACHE_KEY = "gembbira-cuaca-bogor";
const CACHE_MS = 30 * 60 * 1000;

async function loadForecast(): Promise<ForecastDay[]> {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (raw) {
      const cached = JSON.parse(raw) as { at: number; days: ForecastDay[] };
      if (Date.now() - cached.at < CACHE_MS && cached.days.length) return cached.days;
    }
  } catch {
    /* cache rusak — ambil ulang */
  }
  const res = await fetch(
    "https://api.open-meteo.com/v1/forecast?latitude=-6.595&longitude=106.8166" +
      "&current=temperature_2m,weather_code" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,temperature_2m_mean" +
      "&timezone=Asia%2FJakarta&forecast_days=5",
  );
  if (!res.ok) throw new Error("cuaca tidak tersedia");
  const data = (await res.json()) as {
    current: { temperature_2m: number; weather_code: number };
    daily: {
      time: string[];
      weather_code: number[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
      temperature_2m_mean: number[];
    };
  };
  const days: ForecastDay[] = data.daily.time.map((date, i) => ({
    date,
    sky: i === 0 ? skyFromCode(data.current.weather_code) : skyFromCode(data.daily.weather_code[i]),
    temp: Math.round(i === 0 ? data.current.temperature_2m : data.daily.temperature_2m_mean[i]),
    high: Math.round(data.daily.temperature_2m_max[i]),
    low: Math.round(data.daily.temperature_2m_min[i]),
  }));
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), days }));
  } catch {
    /* abaikan */
  }
  return days;
}

function dayLabel(date: string, index: number): string {
  const d = new Date(`${date}T12:00:00+07:00`);
  const full = d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Jakarta" });
  return index === 0 ? `Hari ini · ${full}` : full;
}

function tabLabel(date: string): string {
  const d = new Date(`${date}T12:00:00+07:00`);
  return d.toLocaleDateString("id-ID", { weekday: "short", timeZone: "Asia/Jakarta" }).slice(0, 3);
}

/** Tetes hujan deterministik (posisi sama tiap render). */
const RAIN_DROPS = Array.from({ length: 28 }, (_, i) => ({
  left: (i * 137) % 100,
  height: 7 + (i % 9),
  opacity: 0.12 + (i % 5) * 0.05,
  duration: 0.9 + (i % 7) * 0.12,
  delay: -((i * 0.37) % 1.4),
}));

export function WeatherCard() {
  const [days, setDays] = useState<ForecastDay[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    let alive = true;
    loadForecast()
      .then((d) => alive && setDays(d))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  if (failed) return null;
  if (!days) {
    return <div aria-hidden className="mt-4 h-[272px] animate-pulse rounded-[28px] bg-light" />;
  }

  const day = days[selected] ?? days[0];
  const [top, middle, base, glow] = SKY_PALETTE[day.sky];
  const rainy = day.sky === "hujan" || day.sky === "badai";

  return (
    <section
      aria-label="Cuaca Bogor"
      className="relative mt-4 overflow-hidden rounded-[28px] text-white shadow-[0_10px_30px_rgba(28,25,23,0.18)]"
      style={{ backgroundColor: "#59758e" }}
    >
      {/* Langit: gradien + kabut cahaya kanan bawah, memudar saat ganti hari */}
      <div
        key={day.sky}
        aria-hidden
        className="weather-fade absolute inset-0"
        style={{
          background:
            `radial-gradient(55% 55% at 100% 98%, ${glow} 0%, transparent 100%), ` +
            `linear-gradient(to bottom, ${top} 0%, ${middle} 70%, ${base} 100%)`,
        }}
      />
      {rainy && (
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          {RAIN_DROPS.map((drop, i) => (
            <span
              key={i}
              className="weather-rain-drop absolute top-0 w-[1.5px] rounded-full bg-white"
              style={{
                left: `${drop.left}%`,
                height: drop.height,
                opacity: drop.opacity,
                animationDuration: `${drop.duration}s`,
                animationDelay: `${drop.delay}s`,
              }}
            />
          ))}
        </div>
      )}

      <div className="relative px-6 pb-4 pt-6" aria-live="polite">
        <p className="text-base font-medium">Bogor</p>
        <p key={`label-${selected}`} className="weather-swap text-xs text-white/85">
          {dayLabel(day.date, selected)}
        </p>
        <div className="flex items-center justify-between pr-2.5">
          <p
            key={`temp-${selected}`}
            className="weather-swap text-[60px] font-medium leading-[80px] tracking-[-2px] [font-variant-numeric:tabular-nums]"
          >
            {day.temp}°
          </p>
          <SkyIcon
            sky={day.sky}
            className={cn("size-11", day.sky === "cerah" || day.sky === "badai" ? "text-[#ffda64]" : "text-white")}
          />
        </div>
        <p key={`sky-${selected}`} className="weather-swap text-[13px] font-medium">
          {SKY_LABEL[day.sky]}
        </p>
        <p className="text-xs text-white/85 [font-variant-numeric:tabular-nums]">
          H:{day.high}°&nbsp;&nbsp;L:{day.low}°
        </p>
        <p key={`advice-${selected}`} className="weather-swap mt-1.5 text-xs leading-relaxed text-white/85">
          {SKY_ADVICE[day.sky]}
        </p>
      </div>

      {/* Tab hari ala BottomNav folio ExpoKit */}
      <div className="relative flex border-t border-white/15 bg-black/10">
        {days.map((d, i) => (
          <button
            key={d.date}
            type="button"
            onClick={() => setSelected(i)}
            aria-pressed={i === selected}
            aria-label={dayLabel(d.date, i)}
            className={cn(
              "flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] transition-colors",
              i === selected ? "bg-white/20 font-bold text-white" : "text-white/75 active:bg-white/10",
            )}
          >
            <SkyIcon sky={d.sky} className="size-4" />
            {tabLabel(d.date)}
          </button>
        ))}
      </div>
    </section>
  );
}
