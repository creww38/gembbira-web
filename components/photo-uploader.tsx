"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { Camera, Images, ImagePlus, Trash2 } from "lucide-react";
import { compressImage, readExifTakenAt } from "@/lib/image";
import { MAX_PHOTOS, validatePhotoFile } from "@/lib/validations";
import { useToast } from "./toast";

export interface PendingPhoto { id: string; file: File; preview: string; takenAt: string | null; }
export function PhotoUploader({ photos, onChange }: { photos: PendingPhoto[]; onChange: (p: PendingPhoto[]) => void }) {
  const toast = useToast();
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  async function handleFiles(list: FileList | null) {
    if (!list) return;
    if (photos.length + list.length > MAX_PHOTOS) { toast(`Maksimal ${MAX_PHOTOS} foto per laporan.`, "err"); return; }
    setBusy(true);
    const next = [...photos];
    for (const raw of Array.from(list)) {
      const err = validatePhotoFile(raw); if (err) { toast(err, "err"); continue; }
      const takenAt = await readExifTakenAt(raw);
      const file = await compressImage(raw);
      next.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, file, preview: URL.createObjectURL(file), takenAt });
    }
    onChange(next); setBusy(false);
  }
  const btnClass =
    "flex min-h-16 w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed px-3 py-4 transition-colors active:scale-[0.99] disabled:opacity-60";
  return (
    <div>
      {/* Kamera: langsung membuka kamera belakang HP. */}
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" multiple className="hidden"
        onChange={(e) => { void handleFiles(e.target.files); e.target.value = ""; }} />
      {/* Galeri: memilih foto yang sudah tersimpan di HP. */}
      <input ref={galleryRef} type="file" accept="image/*" multiple className="hidden"
        onChange={(e) => { void handleFiles(e.target.files); e.target.value = ""; }} />
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={() => cameraRef.current?.click()} disabled={busy}
          className={`${btnClass} border-primary/50 bg-light/60 text-forest hover:bg-light`}>
          <Camera className="size-7" />
          <span className="text-base font-bold">{busy ? "Memproses…" : photos.length ? "Tambah dari Kamera" : "Ambil Foto"}</span>
          <span className="text-xs text-muted">Kamera HP</span>
        </button>
        <button type="button" onClick={() => galleryRef.current?.click()} disabled={busy}
          className={`${btnClass} border-border bg-cream text-ink hover:bg-light/60`}>
          <Images className="size-7 text-forest" />
          <span className="text-base font-bold">{busy ? "Memproses…" : photos.length ? "Tambah dari Galeri" : "Dari Galeri"}</span>
          <span className="text-xs text-muted">Foto tersimpan</span>
        </button>
      </div>
      <p className="mt-2 text-xs text-muted">Maks {MAX_PHOTOS} foto, maks 10 MB/foto · dikompres otomatis maks 1600px.</p>
      {photos.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((p) => (
            <figure key={p.id} className="relative overflow-hidden rounded-xl border border-border bg-white">
              <Image src={p.preview} alt="Preview foto bukti" width={400} height={300} className="aspect-[4/3] w-full object-cover" unoptimized />
              <button type="button" aria-label="Hapus foto" onClick={() => onChange(photos.filter((x) => x.id !== p.id))}
                className="absolute right-2 top-2 flex min-h-11 min-w-11 items-center justify-center rounded-full bg-dark/70 text-white"><Trash2 className="size-4" /></button>
              <figcaption className="px-2 py-1.5 text-[11px] leading-tight text-muted">
                {p.takenAt ? `Diambil: ${new Date(p.takenAt).toLocaleString("id-ID")}` : "Waktu foto (EXIF) tidak tersedia — memakai waktu laporan."}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted"><ImagePlus className="size-4" /> Minimal 1 foto. Foto dikompres sebelum dikirim agar hemat kuota.</p>
    </div>
  );
}
