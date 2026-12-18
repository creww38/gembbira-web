"use client";
import { useState } from "react";
import { Button } from "@/components/ui";

/** Halaman pratinjau sementara untuk verifikasi visual Button loading. */
export default function ButtonPreview() {
  const [busy, setBusy] = useState(false);
  return (
    <main className="mx-auto min-h-dvh w-full max-w-md space-y-3 bg-cream p-4">
      <Button
        variant="accent"
        pill
        block
        size="lg"
        loading={busy}
        onClick={() => {
          setBusy(true);
          setTimeout(() => setBusy(false), 1600);
        }}
      >
        {busy ? "Menyimpan" : "Simpan perubahan"}
      </Button>
      <div className="flex gap-2">
        <Button className="flex-1" pill loading>
          Memproses
        </Button>
        <Button className="flex-1" pill variant="danger">
          Tolak
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" pill>
          Kecil
        </Button>
        <Button size="sm" variant="outline" pill>
          Outline
        </Button>
        <Button size="sm" variant="secondary" pill>
          Sekunder
        </Button>
      </div>
    </main>
  );
}
