"use client";
import { BottomNav } from "@/components/bottom-nav";

/** Halaman pratinjau sementara: navbar floating dalam beberapa keadaan. */
export default function NavPreview() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-md space-y-8 bg-cream py-8">
      <div>
        <p className="mb-2 px-4 text-sm font-semibold text-muted">Petugas — Beranda aktif, badge notifikasi</p>
        <BottomNav static previewPath="/dashboard" previewBadges={{ unread: 3, pending: 0 }} />
      </div>
      <div>
        <p className="mb-2 px-4 text-sm font-semibold text-muted">Petugas — Siram aktif</p>
        <BottomNav static previewPath="/penyiraman" previewBadges={{ unread: 0, pending: 0 }} />
      </div>
      <div>
        <p className="mb-2 px-4 text-sm font-semibold text-muted">Super admin — badge laporan menunggu</p>
        <BottomNav static previewPath="/profil" previewBadges={{ unread: 5, pending: 7 }} />
      </div>
    </main>
  );
}
