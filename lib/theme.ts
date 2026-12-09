/**
 * GEMBBIRA v3.3 — pergantian tema dengan animasi.
 *
 * Jalur utama: View Transitions API (Chrome/Edge/Safari modern) — tema baru
 * "menyapu" masuk sebagai lingkaran yang mengembang dari titik yang diketuk
 * (lihat keyframes `theme-wipe` di globals.css, titiknya dari --tx/--ty).
 * Browser yang belum mendukung memakai fallback: class `theme-animating`
 * yang menghidupkan transisi warna 0,5 detik di seluruh elemen.
 */
export function applyTheme(themeId: string, x?: number, y?: number) {
  const root = document.documentElement;
  const run = () => {
    root.dataset.theme = themeId;
  };
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => void;
  };
  if (typeof doc.startViewTransition === "function") {
    root.style.setProperty("--tx", `${x ?? window.innerWidth / 2}px`);
    root.style.setProperty("--ty", `${y ?? window.innerHeight / 2}px`);
    doc.startViewTransition(run);
  } else {
    root.classList.add("theme-animating");
    run();
    window.setTimeout(() => root.classList.remove("theme-animating"), 650);
  }
}
