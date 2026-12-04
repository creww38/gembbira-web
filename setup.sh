#!/usr/bin/env bash
# GEMBBIRA v2 — setup.sh (PRODUKSI, tanpa mode demo)
# Penggunaan:
#   ./setup.sh            # install dependensi + siapkan file .env + cek env var
#   ./setup.sh --build    # + build frontend dan backend (verifikasi)
#   ./setup.sh --dev      # + jalankan backend (4000) dan frontend (3000) bersamaan
#   ./setup.sh --api      # + jalankan backend saja (http://localhost:4000/api/v1/health)
set -euo pipefail
cd "$(dirname "$0")"

echo "== GEMBBIRA v2 — Setup (Produksi) =="
command -v node >/dev/null 2>&1 || { echo "ERROR: Node.js tidak ditemukan. Pasang Node.js >= 18 dulu: https://nodejs.org"; exit 1; }
NODE_MAJOR="$(node -v | sed 's/v//; s/\..*//')"
if [ "$NODE_MAJOR" -lt 18 ]; then echo "ERROR: Node.js >= 18 diperlukan (terdeteksi: $(node -v))."; exit 1; fi
echo "Node $(node -v) · npm $(npm -v) — OK"

echo "-> Menginstal dependensi frontend…"
if [ ! -d node_modules ]; then npm install; else echo "   node_modules frontend sudah ada, lewati install."; fi
echo "-> Menginstal dependensi backend…"
if [ ! -d backend/node_modules ]; then (cd backend && npm install); else echo "   node_modules backend sudah ada, lewati install."; fi

if [ ! -f .env.local ]; then cp .env.example .env.local; echo "-> .env.local dibuat dari .env.example — ISI DENGAN NILAI ASLI (lihat bawah)."; else echo "-> .env.local sudah ada."; fi
if [ ! -f backend/.env ]; then cp backend/.env.example backend/.env; echo "-> backend/.env dibuat dari backend/.env.example — ISI DENGAN NILAI ASLI (lihat bawah)."; else echo "-> backend/.env sudah ada."; fi

# --- Validasi env var (tanpa pernah mencetak nilainya) ---
missing_front=()
for v in NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_ANON_KEY NEXT_PUBLIC_API_URL; do
  val="$(grep -E "^${v}=" .env.local 2>/dev/null | cut -d= -f2- | tr -d ' "' || true)"
  [ -z "${val:-}" ] && missing_front+=("$v")
done
missing_back=()
for v in SUPABASE_URL SUPABASE_SERVICE_ROLE_KEY SUPABASE_ANON_KEY; do
  val="$(grep -E "^${v}=" backend/.env 2>/dev/null | cut -d= -f2- | tr -d ' "' || true)"
  case "$val" in *your-project*|*example.*) val="";; esac
  [ -z "${val:-}" ] && missing_back+=("$v")
done

echo ""
echo "== Cek konfigurasi produksi =="
if [ "${#missing_front[@]}" -eq 0 ]; then echo "   Frontend (.env.local): OK — semua env var terisi."
else echo "   Frontend (.env.local) BELUM LENGKAP, yang kosong: ${missing_front[*]}"; fi
if [ "${#missing_back[@]}" -eq 0 ]; then echo "   Backend (backend/.env): OK — semua env var terisi."
else echo "   Backend (backend/.env) BELUM LENGKAP, yang kosong: ${missing_back[*]}"; fi
if [ "${#missing_front[@]}" -gt 0 ] || [ "${#missing_back[@]}" -gt 0 ]; then
  echo ""
  echo "   APLIKASI TIDAK AKAN MENAMPILKAN DATA PALSU."
  echo "   Tanpa env var di atas, frontend menampilkan layar error setup produksi."
  echo "   Langkah Supabase (sekali saja):"
  echo "     1. Buat project di https://supabase.com/dashboard"
  echo "     2. SQL Editor > jalankan supabase/migrations/0001_init.sql, lalu 0002_api.sql"
  echo "     3. (Opsional) jalankan supabase/seed.sql untuk kandang/lahan awal"
  echo "     4. Storage > buat bucket PRIVATE bernama: activity-documentation"
  echo "     5. Buat pengguna pertama di Authentication > Users, lalu isi tabel profiles"
  echo "        (atau buat lewat API: POST /api/v1/users sebagai super_admin)"
  echo "     6. Isi .env.local: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,"
  echo "        NEXT_PUBLIC_API_URL (misal http://localhost:4000/api/v1)"
  echo "     7. Isi backend/.env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,"
  echo "        SUPABASE_ANON_KEY, PORT=4000, CORS_ORIGIN=http://localhost:3000"
  echo "        (service_role key HANYA di backend — jangan pernah isi di frontend)"
  echo ""
  echo "   Deploy produksi:"
  echo "     - Frontend (Next.js) -> Vercel: import repo, set env var frontend di atas."
  echo "     - Backend (Express) -> Render/Railway/Fly.io/VPS: set env var backend di atas,"
  echo "       start command: npm run build && npm start (PORT dari hosting)."
  echo "     - Notifikasi jadwal: panggil POST /api/v1/notifications/check-schedules"
  echo "       dari cron hosting (header x-cron-secret: CRON_SECRET) tiap 15 menit."
fi

RUN_BUILD=false; RUN_DEV=false; RUN_API=false
for arg in "$@"; do case "$arg" in
  --build) RUN_BUILD=true;;
  --dev) RUN_DEV=true;;
  --api) RUN_API=true;;
  *) echo "Argumen tidak dikenal: $arg (pakai --build, --dev, atau --api)"; exit 1;;
esac; done

if [ "$RUN_BUILD" = true ]; then
  echo "-> Build backend…"; (cd backend && npm run build)
  echo "-> Build frontend…"; npm run build
  echo "Build selesai (frontend + backend)."
fi
if [ "$RUN_API" = true ]; then
  echo "-> Menjalankan backend di http://localhost:4000 (Ctrl+C untuk berhenti)…"
  (cd backend && npm run dev)
fi
if [ "$RUN_DEV" = true ]; then
  echo "-> Menjalankan backend (4000) + frontend (3000) bersamaan (Ctrl+C untuk berhenti)…"
  (cd backend && npm run dev) &
  BACKEND_PID=$!
  trap 'kill $BACKEND_PID 2>/dev/null || true' EXIT
  sleep 2
  npm run dev
fi

echo ""
echo "Selesai. Jalankan './setup.sh --dev' untuk menjalankan keduanya, atau './setup.sh --api' untuk backend saja."
