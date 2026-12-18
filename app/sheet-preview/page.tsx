"use client";
import { useState } from "react";
import { Camera, Images, Trash2 } from "lucide-react";
import { ActionSheet } from "@/components/action-sheet";
import { Card } from "@/components/ui";

/** Halaman pratinjau sementara untuk verifikasi visual ActionSheet. */
export default function SheetPreview() {
  const [open, setOpen] = useState(true);
  return (
    <main className="mx-auto min-h-dvh w-full max-w-md bg-cream p-4">
      <Card className="p-5">
        <h2 className="font-bold">Foto Profil</h2>
        <div className="mt-3 flex items-center gap-4">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="relative shrink-0 rounded-full ring-2 ring-primary ring-offset-2"
          >
            <span className="flex size-[72px] items-center justify-center rounded-full bg-forest text-2xl font-bold text-white">
              MP
            </span>
            <span className="absolute -bottom-0.5 -right-0.5 flex size-6 items-center justify-center rounded-full border-2 border-white bg-primary text-white">
              <Camera className="size-3.5" />
            </span>
          </button>
          <div>
            <p className="text-sm font-semibold">Maya Patel</p>
            <p className="text-xs text-muted">maya@contoh.id</p>
            <p className="mt-1 text-xs text-muted">Ketuk foto untuk mengganti.</p>
          </div>
        </div>
      </Card>
      <ActionSheet
        open={open}
        onOpenChange={setOpen}
        title="Foto Profil"
        message="Foto tampil di header, profil, dan verifikasi laporan."
        actions={[
          { label: "Ambil Foto", icon: <Camera className="size-5" /> },
          { label: "Pilih dari Galeri", icon: <Images className="size-5" /> },
          { label: "Hapus Foto", icon: <Trash2 className="size-5" />, destructive: true },
        ]}
      />
    </main>
  );
}
