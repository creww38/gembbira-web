"use client";
import { Button } from "@/components/ui";
import { useToast } from "@/components/toast";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const fail = (ms: number) =>
  new Promise<void>((_, reject) => setTimeout(() => reject(new Error("timeout")), ms));

/** Halaman pratinjau sementara untuk verifikasi visual toast promise. */
export default function ToastPreview() {
  const toast = useToast();
  return (
    <main className="mx-auto min-h-dvh w-full max-w-md bg-cream p-4">
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          onClick={() =>
            void toast.promise(
              wait(1800),
              { loading: "Mengunggah laporan…", success: "Laporan terkirim", error: "Unggahan gagal" },
              { description: "2 foto bukti · Pemberian Pakan" },
            )
          }
        >
          Unggah (berhasil)
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            void toast
              .promise(fail(1800), {
                loading: "Menerbitkan…",
                success: "Terbit",
                error: "Gagal menerbitkan: waktu habis",
              })
              .catch(() => {})
          }
        >
          Terbitkan (gagal)
        </Button>
        <Button size="sm" variant="secondary" onClick={() => toast("Tema diubah ke Kebun.")}>
          Toast biasa
        </Button>
      </div>
    </main>
  );
}
