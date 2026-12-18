"use client";
import { HarvestCalendar } from "@/components/harvest-calendar";
import { Card } from "@/components/ui";
import { addDays } from "@/lib/time";
import { todayISO } from "@/lib/utils";
import type { FarmPlot } from "@/lib/types";

/** Halaman pratinjau sementara untuk verifikasi visual kalender panen. */
export default function KalenderPreview() {
  const today = todayISO();
  const plots: FarmPlot[] = [
    {
      id: "1", name: "Kebun Kangkung", description: "", plant_type: "Kangkung",
      planted_at: addDays(today, -20), harvest_days: 25, created_at: today,
    },
    {
      id: "2", name: "Kebun Bayam", description: "", plant_type: "Bayam",
      planted_at: addDays(today, -40), harvest_days: 30, created_at: today,
    },
    {
      id: "3", name: "Kebun Cabai", description: "", plant_type: "Cabai",
      planted_at: today, harvest_days: 90, created_at: today,
    },
  ];
  return (
    <main className="mx-auto min-h-dvh w-full max-w-md bg-cream p-4">
      <Card className="p-5">
        <h2 className="font-bold">Jadwal Panen</h2>
        <HarvestCalendar plots={plots} />
      </Card>
    </main>
  );
}
