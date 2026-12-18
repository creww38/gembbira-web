"use client";
import { Alert } from "@/components/alert";

/** Halaman pratinjau sementara untuk verifikasi visual Alert. */
export default function AlertPreview() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-md space-y-2.5 bg-cream p-4">
      <Alert
        variant="warning"
        title="3 laporan menunggu verifikasi"
        description="Terbaru: Zaini Miftah · Pemberian Pakan — Kandang A. Periksa dan setujui agar poin petugas tercatat."
        actions={{
          primary: { label: "Periksa Sekarang", onPress: () => {} },
          secondary: { label: "Nanti", onPress: () => {} },
        }}
        dismissible
        onDismiss={() => {}}
      />
      <Alert
        variant="info"
        title="Update available"
        description="Version 3.2 is ready. Restart to finish installing."
        actions={{
          primary: { label: "Restart", onPress: () => {} },
          secondary: { label: "Later", onPress: () => {} },
        }}
      />
      <Alert
        variant="danger"
        title="Payment declined"
        description="Your Visa ending 4242 was declined. Pro features pause on May 12."
        actions={{
          primary: { label: "Update card", onPress: () => {} },
          secondary: { label: "Contact bank", onPress: () => {} },
        }}
        dismissible
      />
    </main>
  );
}
