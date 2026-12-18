"use client";
import { BadgeCheck, ClipboardCheck, LogIn, Trash2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/** Halaman pratinjau sementara untuk verifikasi visual daftar notifikasi. */
const SAMPLE = [
  {
    Icon: ClipboardCheck, color: "#f59e0b", unread: true, time: "5 mnt lalu",
    title: "Laporan baru menunggu verifikasi",
    message: "Zaini Miftah mengirim laporan Pemberian Pakan untuk Kandang A.",
  },
  {
    Icon: LogIn, color: "#0ea5e9", unread: true, time: "32 mnt lalu",
    title: "Siswa login",
    message: "Nurul Alpiani baru saja masuk ke aplikasi.",
  },
  {
    Icon: BadgeCheck, color: "#22c55e", unread: false, time: "2 jam lalu",
    title: "Laporan disetujui",
    message: "Laporan Anda untuk Kebun Tomat telah disetujui.",
  },
  {
    Icon: XCircle, color: "#ef4444", unread: false, time: "1 hari lalu",
    title: "Laporan ditolak",
    message: "Laporan Anda untuk Kandang B ditolak: foto bukti kurang jelas.",
  },
];

export default function NotifPreview() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-md bg-cream p-4">
      <ul className="overflow-hidden rounded-3xl border border-border bg-card shadow-[0_2px_10px_rgba(28,25,23,0.06)]">
        {SAMPLE.map((n) => (
          <li
            key={n.title}
            className={cn(
              "relative flex items-start gap-1 after:absolute after:bottom-0 after:left-[76px] after:right-0 after:h-px after:bg-border last:after:hidden",
              n.unread && "bg-light/40",
            )}
          >
            <button type="button" className="flex min-w-0 flex-1 items-start gap-3 p-4 text-left">
              <span
                aria-hidden
                className={cn(
                  "shrink-0 rounded-full p-[2.5px]",
                  n.unread ? "border-2 border-primary" : "border border-border",
                )}
              >
                <span
                  className="flex size-11 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: n.color }}
                >
                  <n.Icon className="size-5" />
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-start justify-between gap-2">
                  <span className={cn("text-[15px] text-ink", n.unread ? "font-bold" : "font-medium")}>{n.title}</span>
                  <span className="flex shrink-0 items-center gap-1.5 pt-0.5 text-xs text-muted">
                    {n.time}
                    {n.unread && <span aria-label="Belum dibaca" className="size-2.5 rounded-full bg-primary" />}
                  </span>
                </span>
                <span className="mt-0.5 block text-sm leading-relaxed text-muted">{n.message}</span>
              </span>
            </button>
            <button
              type="button"
              aria-label="Hapus notifikasi"
              className="mr-2 mt-3 shrink-0 rounded-lg p-2 text-muted hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="size-4" />
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
