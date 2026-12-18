"use client";
import { useState } from "react";
import { Button } from "@/components/ui";
import { Dialog, useConfirm } from "@/components/dialog";
import { useToast } from "@/components/toast";

/** Halaman pratinjau sementara untuk verifikasi visual Dialog. */
export default function DialogPreview() {
  const [open, setOpen] = useState(false);
  const [confirm, confirmDialog] = useConfirm();
  const toast = useToast();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center gap-3 bg-cream p-4">
      <Button variant="accent" pill onClick={() => setOpen(true)}>
        Aktifkan notifikasi
      </Button>
      <Button
        variant="danger"
        pill
        onClick={async () => {
          const ok = await confirm({
            title: "Hapus Lahan Cabai?",
            description: "Lahan ini beserta foto dan jadwal panennya akan dihapus permanen.",
            confirmLabel: "Hapus",
            destructive: true,
          });
          toast(ok ? "Dihapus (pratinjau)." : "Batal (pratinjau).", ok ? "ok" : "info");
        }}
      >
        Hapus lahan
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        tone="info"
        title="Aktifkan notifikasi?"
        description="Dapat kabar saat laporan baru masuk, disetujui, atau ditolak."
        cancelLabel="Nanti saja"
        confirmLabel="Izinkan"
        onConfirm={() => toast("Notifikasi diaktifkan (pratinjau).")}
      />
      {confirmDialog}
    </main>
  );
}
