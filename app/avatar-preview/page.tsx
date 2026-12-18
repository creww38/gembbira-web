"use client";
import Image from "next/image";
import { BadgeCheck } from "lucide-react";
import { Card } from "@/components/ui";

/** Halaman pratinjau sementara untuk verifikasi visual kepala profil. */
export default function AvatarPreview() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-md bg-cream p-4">
      <Card className="mb-5 px-4 py-5">
        <div className="flex flex-col items-center gap-3">
          <button type="button" aria-label="Ganti foto profil" className="relative shrink-0">
            <span className="block rounded-full border-[3px] border-primary p-[3px] shadow-[0_10px_24px_rgba(28,25,23,0.22)]">
              <Image
                src="/images/thumb-ayam.webp"
                alt="Foto profil"
                width={88}
                height={88}
                className="size-[88px] rounded-full object-cover"
              />
            </span>
            <BadgeCheck aria-label="Akun terverifikasi" className="absolute bottom-0.5 right-0.5 size-7 rounded-full bg-card fill-primary text-white" />
          </button>
          <div className="flex max-w-full flex-col items-center gap-0.5 text-center">
            <p className="max-w-full truncate text-[19px] font-semibold tracking-[-0.3px]">Crew</p>
            <p className="max-w-[300px] truncate text-sm text-muted">Super Admin · creww810@gmail.com</p>
            <p className="mt-1 text-xs text-muted">Ketuk foto untuk mengganti.</p>
          </div>
        </div>
      </Card>
      <Card className="px-4 py-5">
        <div className="flex flex-col items-center gap-3">
          <button type="button" aria-label="Ganti foto profil" className="relative shrink-0">
            <span className="block rounded-full border-[3px] border-primary p-[3px] shadow-[0_10px_24px_rgba(28,25,23,0.22)]">
              <span className="flex size-[88px] items-center justify-center rounded-full bg-forest text-3xl font-bold text-white">
                ZM
              </span>
            </span>
          </button>
          <div className="flex max-w-full flex-col items-center gap-0.5 text-center">
            <p className="max-w-full truncate text-[19px] font-semibold tracking-[-0.3px]">Zaini Miftah</p>
            <p className="max-w-[300px] truncate text-sm text-muted">Petugas · zaini@piket.gembbira.local</p>
            <p className="mt-1 text-xs text-muted">Ketuk foto untuk mengganti.</p>
          </div>
        </div>
      </Card>
    </main>
  );
}
