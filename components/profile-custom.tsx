/**
 * GEMBBIRA v3.3 — kartu kustomisasi profil yang dipakai di /pengaturan
 * DAN /profil: Foto Profil + Tema. Logika (upload, ganti tema, animasi)
 * tinggal di sini supaya kedua halaman selalu sama.
 */
"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { Camera, Images, Trash2 } from "lucide-react";
import { Button, Card } from "@/components/ui";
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
        {user?.avatar_url ? (
          <Image
            src={user.avatar_url}
            alt="Foto profil"
            width={64}
            height={64}
            className="size-16 shrink-0 rounded-full object-cover"
            unoptimized
          />
        ) : (
          <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-forest text-xl font-bold text-white">
            {user?.full_name.split(" ").map((w) => w[0]).slice(0, 2).join("") ?? "?"}
          </span>
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold">{user?.full_name}</p>
          <p className="truncate text-xs text-muted">{user?.email}</p>
          <p className="mt-1 text-xs text-muted">Foto tampil di header, profil, dan verifikasi laporan.</p>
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
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="button" disabled={busy} onClick={() => inputRef.current?.click()}>
          <Images className="size-4" /> {busy ? "Mengunggah…" : user?.avatar_url ? "Ganti dari Galeri" : "Dari Galeri"}
        </Button>
        <Button type="button" variant="secondary" disabled={busy} onClick={() => cameraRef.current?.click()}>
          <Camera className="size-4" /> Ambil Foto
        </Button>
        {user?.avatar_url && (
          <Button type="button" variant="danger" disabled={busy} onClick={() => void clearAvatar()}>
            <Trash2 className="size-4" /> Hapus
          </Button>
        )}
      </div>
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
