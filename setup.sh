#!/usr/bin/env bash
# GEMBBIRA v3.0 — setup.sh (PRODUKSI, Supabase-only, tanpa mode demo)
# Penggunaan:
#   ./setup.sh            # install dependensi + siapkan file .env + cek env var
#   ./setup.sh --build    # + build frontend (verifikasi)
#   ./setup.sh --dev      # + jalankan frontend (http://localhost:3000)
set -euo pipefail
cd "$(dirname "$0")"

echo "== GEMBBIRA v3.0 — Setup (Produksi, Supabase-only) =="
command -v node >/dev/null 2>&1 || { echo "ERROR: Node.js tidak ditemukan. Pasang Node.js >= 18 dulu: https://nodejs.org"; exit 1; }
NODE_MAJOR="$(node -v | sed 's/v//; s/\..*//')"
if [ "$NODE_MAJOR" -lt 18 ]; then echo "ERROR: Node.js >= 18 diperlukan (terdeteksi: $(node -v))."; exit 1; fi
echo "Node $(node -v) · npm $(npm -v) — OK"

echo "-> Menginstal dependensi frontend…"
if [ ! -d node_modules ]; then npm install; else echo "   node_modules frontend sudah ada, lewati install."; fi

if [ ! -f .env.local ]; then cp .env.example .env.local; echo "-> .env.local dibuat dari .env.example — ISI DENGAN NILAI ASLI (lihat bawah)."; else echo "-> .env.local sudah ada."; fi

# --- Validasi env var (tanpa pernah mencetak nilainya) ---
# v3.0 hanya butuh DUA var frontend — tidak ada lagi backend Express.
missing_front=()
for v in NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_ANON_KEY; do
  val="$(grep -E "^${v}=" .env.local 2>/dev/null | cut -d= -f2- | tr -d ' "' || true)"
  case "$val" in *your-project*|*example.*) val="";; esac
  [ -z "${val:-}" ] && missing_front+=("$v")
done

echo ""
echo "== Cek konfigurasi produksi =="
if [ "${#missing_front[@]}" -eq 0 ]; then echo "   Frontend (.env.local): OK — semua env var terisi."
else echo "   Frontend (.env.local) BELUM LENGKAP, yang kosong: ${missing_front[*]}"; fi
if [ "${#missing_front[@]}" -gt 0 ]; then
  echo ""
  echo "   APLIKASI TIDAK AKAN MENAMPILKAN DATA PALSU."
  echo "   Tanpa env var di atas, frontend menampilkan layar error setup produksi."
  echo "   Langkah Supabase (sekali saja):"
  echo "     1. Buat project di https://supabase.com/dashboard"
  echo "     2. SQL Editor > jalankan berurutan: supabase/migrations/0001_init.sql,"
  echo "        0002_api.sql, 0003_piket.sql, lalu 0004_supabase_only.sql"
  echo "     3. (Opsional) jalankan supabase/seed.sql untuk kandang/lahan awal"
  echo "     4. Storage > buat bucket PRIVATE bernama: activity-documentation"
  echo "     5. Buat pengguna pertama di Authentication > Users (centang Auto Confirm User)"
  echo "        — profil dibuat otomatis oleh trigger; ubah role di Table Editor > profiles"
  echo "     6. Isi .env.local: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY"
  echo "        (JANGAN pernah isi service_role key di frontend)"
  echo ""
  echo "   Deploy produksi:"
  echo "     - Frontend (Next.js) -> Vercel: import repo, set 2 env var di atas."
  echo "     - Tidak ada backend untuk di-hosting. Notifikasi pengingat jadwal"
  echo "       (cron) nonaktif di v3.0 sampai ada Supabase Edge Function."
fi

RUN_BUILD=false; RUN_DEV=false
for arg in "$@"; do case "$arg" in
  --build) RUN_BUILD=true;;
  --dev) RUN_DEV=true;;
  *) echo "Argumen tidak dikenal: $arg (pakai --build atau --dev)"; exit 1;;
esac; done

if [ "$RUN_BUILD" = true ]; then
  echo "-> Build frontend…"; npm run build
  echo "Build selesai."
fi
if [ "$RUN_DEV" = true ]; then
  echo "-> Menjalankan frontend di http://localhost:3000 (Ctrl+C untuk berhenti)…"
  npm run dev
fi

echo ""
echo "Selesai. Jalankan './setup.sh --dev' untuk menjalankan frontend."
