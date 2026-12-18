"use client";
import { useState } from "react";
import { BellRing } from "lucide-react";
import { ListGroup, ListItem, Switch } from "@/components/list-group";

/** Halaman pratinjau sementara untuk verifikasi visual Switch material. */
export default function SwitchPreview() {
  const [a, setA] = useState(true);
  const [b, setB] = useState(false);
  const [c, setC] = useState(true);
  return (
    <main className="mx-auto min-h-dvh w-full max-w-md bg-cream p-4">
      <div className="flex items-center gap-5 rounded-3xl border border-border bg-card p-5">
        <Switch checked={a} onChange={setA} label="Sakelar satu" />
        <Switch checked={b} onChange={setB} label="Sakelar dua" />
        <Switch checked={c} onChange={setC} label="Sakelar tiga" />
      </div>
      <div className="mt-5">
        <ListGroup header="Preferensi">
          <ListItem
            icon={<BellRing className="size-[18px]" />}
            iconColor="#f97316"
            title="Notifikasi melayang"
            subtitle="Toast saat laporan baru masuk"
            chevron={false}
            trailing={<Switch checked={a} onChange={setA} label="Notifikasi melayang" />}
          />
        </ListGroup>
      </div>
    </main>
  );
}
