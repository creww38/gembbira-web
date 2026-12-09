/**
 * v3.0 Supabase-only — PENANDA, bukan backend.
 *
 * Backend Express sudah DIHAPUS. File ini hanya menggantikan api/index.js
 * lama agar Vercel tidak lagi menjalankan function Express peninggalan v2.x.
 * Aplikasi kini memanggil Supabase langsung dari browser (lib/api.ts).
 *
 * Folder api/ + backend/ akan dihapus dari repo sepenuhnya setelah Crew
 * menjalankan `rm -rf api backend` di laptopnya dan push (lihat README).
 */
module.exports = (_req, res) => {
  res.status(410).json({
    error: "Backend Express sudah dihapus (v3.0 Supabase-only). Aplikasi kini memanggil Supabase langsung.",
  });
};
