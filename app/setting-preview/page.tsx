"use client";
import { useState } from "react";
import { Bell, BellRing, LogOut, Palette, Trophy, User } from "lucide-react";
import { ListGroup, ListItem, Switch } from "@/components/list-group";

/** Halaman pratinjau sementara untuk verifikasi visual menu pengaturan. */
export default function SettingPreview() {
  const [toastNotif, setToastNotif] = useState(true);
  return (
    <main className="mx-auto min-h-dvh w-full max-w-md bg-cream p-4">
      <ListGroup header="Akun">
        <ListItem icon={<User />} iconColor="#f97316" title="Profil" value="Amelia Hart" href="/profil" />
        <ListItem icon={<Bell />} iconColor="#ef4444" title="Notifikasi" href="/notifikasi" />
        <ListItem icon={<Palette />} iconColor="#0ea5e9" title="Tema" value="Kebun" onPress={() => {}} />
        <ListItem icon={<Trophy />} iconColor="#f59e0b" title="Pencapaian" value="3/8" onPress={() => {}} />
      </ListGroup>
      <ListGroup
        header="Preferensi"
        footer="Notifikasi melayang memberi tahu laporan dan kabar baru tanpa membuka halaman Notifikasi."
      >
        <ListItem
          icon={<BellRing />}
          iconColor="#22c55e"
          title="Notifikasi melayang"
          chevron={false}
          trailing={<Switch label="Notifikasi melayang" checked={toastNotif} onChange={setToastNotif} />}
        />
      </ListGroup>
      <ListGroup footer="Kamu perlu kata sandi untuk masuk lagi di perangkat ini.">
        <ListItem icon={<LogOut />} iconColor="#dc2626" title="Keluar" destructive chevron={false} onPress={() => {}} />
      </ListGroup>
    </main>
  );
}
