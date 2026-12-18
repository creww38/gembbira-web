/**
 * GEMBBIRA v3.3 — kartu kustomisasi profil yang dipakai di /pengaturan
 * DAN /profil: Foto Profil + Tema. Logika (upload, ganti tema, animasi)
 * tinggal di sini supaya kedua halaman selalu sama.
 */
"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { BadgeCheck, Camera, Images, Trash2 } from "lucide-react";
import { ActionSheet } from "@/components/action-sheet";
import { useConfirm } from "@/components/dialog";
import { Card } from "@/components/ui";
import { useToast } from "@/components/toast";
import { useAuth, useCurrentUser } from "@/lib/auth";
import { removeAvatar, updateMe, uploadAvatar } from "@/lib/api";
import { compressImage } from "@/lib/image";
import { THEMES } from "@/lib/quests";
import { ROLE_LABEL } from "@/lib/types";
import { applyTheme } from "@/lib/theme";
import { validatePhotoFile } from "@/lib/validations";
import { withTimeout } from "@/lib/utils";

export function FotoProfilCard() {
  const { token, refresh } = useAuth();
  const user = useCurrentUser();
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [busy, setBusy] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  async function changeAvatar(file: File | undefined) {
    if (!token || !file) return;
    const err = validatePhotoFile(file);
    if (err) {
      toast(err, "err");
      return;
    }
    setBusy(true);
    try {
      await toast.promise(
        (async () => {
          const compressed = await compressImage(file);
          await withTimeout(
            uploadAvatar(token, compressed),
            60_000,
            "Unggahan foto terlalu lama (koneksi lambat). Coba lagi dengan sinyal lebih baik.",
          );
          await refresh();
        })(),
        {
          loading: "Mengunggah foto profil…",
          success: "Foto profil diperbarui.",
          error: (e) => (e instanceof Error ? e.message : "Gagal mengunggah foto profil."),
        },
      );
    } catch {
      /* pesan gagal sudah tampil di toast */
    } finally {
      setBusy(false);
    }
  }

  async function clearAvatar() {
    if (!token || !user?.avatar_url) return;
    const ok = await confirm({
      title: "Hapus foto profil?",
      description: "Foto profilmu akan dihapus dan diganti inisial nama. Kamu bisa mengunggah foto baru kapan saja.",
      confirmLabel: "Hapus",
      destructive: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      await removeAvatar(token);
      await refresh();
      toast("Foto profil dihapus.");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menghapus foto profil.", "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="mb-5 px-4 py-5">
      <h2 className="sr-only">Foto Profil</h2>
      {/* Kepala profil tengah ala ExpoKit ProfileHeader (tanpa statistik
          pengikut): avatar besar cincin story + segel terverifikasi untuk
          admin/super admin, nama, dan peran · email. Ketuk foto untuk
          membuka ActionSheet ganti foto. */}
      <div className="flex flex-col items-center gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => setSheetOpen(true)}
          aria-label="Ganti foto profil"
          className="relative shrink-0 transition-transform active:scale-95 disabled:opacity-60"
        >
          <span className="block rounded-full border-[3px] border-primary p-[3px] shadow-[0_10px_24px_rgba(28,25,23,0.22)]">
            {user?.avatar_url ? (
              <Image
                src={user.avatar_url}
                alt="Foto profil"
                width={88}
                height={88}
                className="size-[88px] rounded-full object-cover"
                unoptimized
              />
            ) : (
              <span className="flex size-[88px] items-center justify-center rounded-full bg-forest text-3xl font-bold text-white">
                {user?.full_name.split(" ").map((w) => w[0]).slice(0, 2).join("") ?? "?"}
              </span>
            )}
          </span>
          {user && user.role !== "petugas" && (
            <BadgeCheck
              aria-label="Akun terverifikasi"
              className="absolute bottom-0.5 right-0.5 size-7 rounded-full bg-card fill-primary text-white"
            />
          )}
        </button>
        <div className="flex max-w-full flex-col items-center gap-0.5 text-center">
          <p className="max-w-full truncate text-[19px] font-semibold tracking-[-0.3px]">{user?.full_name}</p>
          <p className="max-w-[300px] truncate text-sm text-muted">
            {user ? `${ROLE_LABEL[user.role]} · ${user.email}` : ""}
          </p>
          <p className="mt-1 text-xs text-muted">
            {busy ? "Mengunggah foto…" : "Ketuk foto untuk mengganti."}
          </p>
        </div>
      </div>
      {/* Galeri: foto tersimpan. Kamera: foto langsung. */}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void changeAvatar(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="user"
        className="hidden"
        onChange={(e) => {
          void changeAvatar(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <ActionSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="Foto Profil"
        message="Foto tampil di header, profil, dan verifikasi laporan."
        actions={[
          {
            label: "Ambil Foto",
            icon: <Camera className="size-5" />,
            disabled: busy,
            onPress: () => cameraRef.current?.click(),
          },
          {
            label: "Pilih dari Galeri",
            icon: <Images className="size-5" />,
            disabled: busy,
            onPress: () => inputRef.current?.click(),
          },
          ...(user?.avatar_url
            ? [
                {
                  label: "Hapus Foto",
                  icon: <Trash2 className="size-5" />,
                  destructive: true,
                  disabled: busy,
                  onPress: () => void clearAvatar(),
                },
              ]
            : []),
        ]}
      />
      {confirmDialog}
    </Card>
  );
}

export function TemaCard() {
  const { token, refresh } = useAuth();
  const user = useCurrentUser();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const currentTheme = user?.theme && THEMES.some((t) => t.id === user.theme) ? user.theme : "hutan";

  async function changeTheme(themeId: string, e: React.MouseEvent<HTMLButtonElement>) {
    if (!token || themeId === currentTheme) return;
    setBusy(true);
    try {
      // Animasi lingkaran mengembang dari tombol yang diketuk.
      applyTheme(themeId, e.clientX, e.clientY);
      await updateMe(token, { theme: themeId });
      await refresh();
      toast(`Tema diubah ke ${THEMES.find((t) => t.id === themeId)?.label ?? themeId}.`);
    } catch (err) {
      document.documentElement.dataset.theme = currentTheme;
      toast(err instanceof Error ? err.message : "Gagal mengubah tema.", "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="mb-5 p-5">
      <h2 className="font-bold">Tema</h2>
      <p className="mt-1 text-xs text-muted">
        Warna aplikasi berubah seketika dengan animasi — latar, kartu, teks, dan tombol ikut berubah — dan tersimpan di akunmu.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            disabled={busy}
            onClick={(e) => void changeTheme(t.id, e)}
            className={`flex items-center gap-3 rounded-xl border-2 px-3 py-3 text-left transition-colors disabled:opacity-60 ${
              currentTheme === t.id ? "border-primary bg-light" : "border-border bg-white hover:bg-cream"
            }`}
          >
            <span className="flex shrink-0 -space-x-1.5">
              {t.swatches.map((c) => (
                <span key={c} className="size-5 rounded-full border-2 border-white" style={{ background: c }} />
              ))}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold">{t.label}</span>
              <span className="block truncate text-xs text-muted">{t.desc}</span>
            </span>
          </button>
        ))}
      </div>
    </Card>
  );
}
