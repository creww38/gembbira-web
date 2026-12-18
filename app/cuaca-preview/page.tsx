"use client";
import { WeatherCard } from "@/components/weather-card";

/** Halaman pratinjau sementara untuk verifikasi visual kartu cuaca. */
export default function CuacaPreview() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-md bg-cream p-4">
      <WeatherCard />
    </main>
  );
}
