/**
 * GEMBBIRA v3.3 — kartu kustomisasi profil yang dipakai di /pengaturan
 * DAN /profil: Foto Profil + Tema. Logika (upload, ganti tema, animasi)
 * tinggal di sini supaya kedua halaman selalu sama.
 */
"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { Camera, Images, Trash2 } from "lucide-react";
import { ActionSheet } from "@/components/action-sheet";
import { Card } from "@/components/ui";
import { useToast } from "@/components/toast";
import { useAuth, useCurrentUser } from "@/lib/auth";
import { removeAvatar, updateMe, uploadAvatar } from "@/lib/api";
import { compressImage } from "@/lib/image";
import { THEMES } from "@/lib/quests";
import { applyTheme } from "@/lib/theme";
import { validatePhotoFile } from "@/lib/validations";

export function FotoProfilCard() {
  const { token, refresh } = useAuth();
  const user = useCurrentUser();
  const toast = useToast();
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
      const compressed = await compressImage(file);
      await uploadAvatar(token, compressed);
      await refresh();
      toast("Foto profil diperbarui.");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal mengunggah foto profil.", "err");
    } finally {
      setBusy(false);
    }
  }

  async function clearAvatar() {
    if (!token || !user?.avatar_url || !confirm("Hapus foto profil?")) return;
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
    <Card className="mb-5 p-5">
      <h2 className="font-bold">Foto Profil</h2>
      <div className="mt-3 flex items-center gap-4">
        {/* Ketuk foto untuk membuka ActionSheet (pola ExpoKit). */}
        <button
          type="button"
          disabled={busy}
          onClick={() => setSheetOpen(true)}
          aria-label="Ganti foto profil"
          className="relative shrink-0 rounded-full ring-2 ring-primary ring-offset-2 transition-transform active:scale-95 disabled:opacity-60"
        >
          {user?.avatar_url ? (
            <Image
              src={user.avatar_url}
              alt="Foto profil"
              width={72}
              height={72}
              className="size-[72px] rounded-full object-cover"
              unoptimized
            />
          ) : (
            <span className="flex size-[72px] items-center justify-center rounded-full bg-forest text-2xl font-bold text-white">
              {user?.full_name.split(" ").map((w) => w[0]).slice(0, 2).join("") ?? "?"}
            </span>
          )}
          <span className="absolute -bottom-0.5 -right-0.5 flex size-6 items-center justify-center rounded-full border-2 border-white bg-primary text-white">
            <Camera className="size-3.5" />
          </span>
        </button>
        <div className="min-w-0">
          <p className="text-sm font-semibold">{user?.full_name}</p>
          <p className="truncate text-xs text-muted">{user?.email}</p>
          <p className="mt-1 text-xs text-muted">
            {busy ? "Mengunggah foto…" : "Ketuk foto untuk mengganti. Foto tampil di header, profil, dan verifikasi laporan."}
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
