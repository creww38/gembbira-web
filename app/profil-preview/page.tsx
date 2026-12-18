"use client";
import { BadgeCheck, Bell, ClipboardCheck, History, LogOut, Settings, Trophy } from "lucide-react";
import { ListGroup, ListItem } from "@/components/list-group";
import { Button, Card, Field, Input } from "@/components/ui";

/** Halaman pratinjau sementara: replika tata letak Profil gaya ExpoKit. */
export default function ProfilPreview() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-md bg-cream p-4">
      <Card className="mb-5 px-4 py-5">
        <div className="flex flex-col items-center gap-3">
          <span className="relative">
            <span className="flex size-[88px] items-center justify-center rounded-full bg-forest text-2xl font-bold text-white shadow-[0_0_0_3px_var(--color-card),0_0_0_6px_var(--color-primary)]">
              CR
            </span>
            <BadgeCheck className="absolute -bottom-0.5 -right-0.5 size-6 fill-primary text-card" />
          </span>
          <div className="text-center">
            <p className="text-[19px] font-medium tracking-tight text-ink">Crew</p>
            <p className="text-sm text-muted">Super Admin · creww810@gmail.com</p>
            <p className="mt-1 text-xs text-muted">Ketuk foto untuk mengganti.</p>
          </div>
        </div>
      </Card>

      <Card className="mb-5 px-4 py-4">
        <div className="flex items-start justify-around">
          {(
            [
              [24, "Laporan"],
              [18, "Disetujui"],
              [2, "Menunggu"],
            ] as [number, string][]
          ).map(([n, label]) => (
            <div key={label} className="flex flex-col items-center">
              <span className="text-xl font-bold tabular-nums text-ink">{n}</span>
              <span className="text-xs text-muted">{label}</span>
            </div>
          ))}
        </div>
      </Card>

      <ListGroup header="Akun">
        <ListItem icon={<Bell className="size-[18px]" />} iconColor="#f97316" title="Notifikasi" value="2 baru" href="/notifikasi" />
        <ListItem icon={<History className="size-[18px]" />} iconColor="#0284c7" title="Riwayat Laporan" href="/riwayat" />
        <ListItem icon={<Trophy className="size-[18px]" />} iconColor="#d97706" title="Quest Tim" href="/quest" />
        <ListItem icon={<Settings className="size-[18px]" />} iconColor="#57534e" title="Pengaturan" href="/pengaturan" />
      </ListGroup>

      <Card className="mb-5 p-5">
        <form className="space-y-3" onSubmit={(e) => e.preventDefault()}>
          <Field label="Nama yang tampil di laporan">
            <Input defaultValue="Crew" />
          </Field>
          <Button type="submit" variant="accent" pill block size="lg">
            Simpan Perubahan
          </Button>
        </form>
      </Card>

      <Card className="mb-5 overflow-hidden">
        <div className="flex items-center justify-between px-4 pt-4">
          <h2 className="font-bold text-ink">Notifikasi Terbaru</h2>
          <span className="text-sm font-semibold text-primary">Lihat semua</span>
        </div>
        <ul className="mt-1 divide-y divide-border">
          <li className="flex items-center gap-3 px-4 py-3">
            <span
              className="flex size-11 shrink-0 items-center justify-center rounded-full"
              style={{ backgroundColor: "#fef3c7", color: "#d97706", boxShadow: "0 0 0 2.5px var(--color-primary), 0 0 0 5px var(--color-card)" }}
            >
              <ClipboardCheck className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold text-ink">Laporan baru menunggu verifikasi</span>
              <span className="block truncate text-[13px] text-muted">Zaini Miftah · Pemberian Pakan</span>
            </span>
            <span className="ml-auto size-2.5 shrink-0 rounded-full bg-primary" />
          </li>
          <li className="flex items-center gap-3 px-4 py-3">
            <span
              className="flex size-11 shrink-0 items-center justify-center rounded-full"
              style={{ backgroundColor: "#dcfce7", color: "#16a34a", boxShadow: "0 0 0 1.5px var(--color-border)" }}
            >
              <BadgeCheck className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-ink">Laporan disetujui</span>
              <span className="block truncate text-[13px] text-muted">Penyiraman · Lahan Cabai</span>
            </span>
          </li>
        </ul>
      </Card>

      <ListGroup footer="Kamu perlu kata sandi untuk masuk lagi di perangkat ini.">
        <ListItem icon={<LogOut className="size-[18px]" />} iconColor="#dc2626" title="Keluar" destructive chevron={false} />
      </ListGroup>
    </main>
  );
}
