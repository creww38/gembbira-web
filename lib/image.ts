/** Kompres gambar di sisi klien: resize maks 1600px, JPEG kualitas 0.8. */
export async function compressImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const max = 1600;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale), h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d"); if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, w, h);
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.8));
  bitmap.close();
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" });
}
/** Baca EXIF DateTimeOriginal (tag 0x9003) dari JPEG, jika ada. Mengembalikan ISO atau null. */
export async function readExifTakenAt(file: File): Promise<string | null> {
  try {
    const buf = await file.slice(0, 131072).arrayBuffer();
    const view = new DataView(buf);
    if (view.getUint16(0) !== 0xffd8) return null;
    let off = 2;
    while (off < view.byteLength - 1) {
      if (view.getUint8(off) !== 0xff) break;
      const marker = view.getUint8(off + 1);
      const len = view.getUint16(off + 2);
      if (marker === 0xe1) {
        const head = String.fromCharCode(...new Uint8Array(buf, off + 4, 4));
        if (head === "Exif") {
          const tiff = off + 10;
          const little = view.getUint16(tiff) === 0x4949;
          const get16 = (o: number) => view.getUint16(o, little);
          const get32 = (o: number) => view.getUint32(o, little);
          const ifd0 = tiff + get32(tiff + 4);
          const entries = get16(ifd0);
          for (let i = 0; i < entries; i++) {
            const e = ifd0 + 2 + i * 12;
            if (get16(e) === 0x8769) {
              const exifOff = tiff + get32(e + 8);
              const n = get16(exifOff);
              for (let j = 0; j < n; j++) {
                const ee = exifOff + 2 + j * 12;
                if (get16(ee) === 0x9003) {
                  const count = get32(ee + 4); const valOff = tiff + get32(ee + 8);
                  let s = ""; for (let k = 0; k < count; k++) { const c = view.getUint8(valOff + k); if (!c) break; s += String.fromCharCode(c); }
                  const m = s.match(/(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/);
                  if (m) return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}+07:00`;
                }
              }
            }
          }
        }
      }
      off += 2 + len;
    }
  } catch { /* bukan JPEG / tanpa EXIF */ }
  return null;
}
