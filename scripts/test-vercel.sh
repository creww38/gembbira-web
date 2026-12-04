#!/usr/bin/env bash
# GEMBBIRA — test-vercel.sh
# Mengetes deployment (Vercel atau lokal) TANPA login — hanya endpoint publik
# dan endpoint yang wajib menolak tanpa token.
#
#   bash scripts/test-vercel.sh https://gembbira.vercel.app
#   bash scripts/test-vercel.sh http://localhost:4000 --api-only
#       (backend lokal saja — tidak ada halaman utama di port backend)
#
# Keluar 0 bila semua cek PASS, 1 bila ada yang FAIL.
set -uo pipefail

BASE="${1:-}"
API_ONLY="${2:-}"
if [ -z "$BASE" ]; then
  echo "Pakai: bash scripts/test-vercel.sh <BASE_URL> [--api-only]"
  echo "Contoh: bash scripts/test-vercel.sh https://gembbira.vercel.app"
  echo "         bash scripts/test-vercel.sh http://localhost:4000 --api-only"
  exit 2
fi
BASE="${BASE%/}"

PASS=0
FAIL=0

check() {
  local name="$1" method="$2" url="$3" expect="$4"
  local code
  code="$(curl -s -o /dev/null -w "%{http_code}" -X "$method" "$url" 2>/dev/null || echo "000")"
  if [ "$code" = "$expect" ]; then
    echo "PASS  [$code] $name"
    PASS=$((PASS + 1))
  else
    echo "FAIL  [$code, harap $expect] $name"
    FAIL=$((FAIL + 1))
  fi
}

echo "== GEMBBIRA — tes deployment: $BASE =="
check "API health (tanpa login)"                GET  "$BASE/api/v1/health"        200
check "Laporan tanpa token (wajib ditolak)"      GET  "$BASE/api/v1/reports"        401
check "Notifikasi tanpa token (wajib ditolak)"   GET  "$BASE/api/v1/notifications"  401
if [ "$API_ONLY" = "--api-only" ]; then
  echo "SKIP  Halaman utama (mode --api-only: base ini hanya backend)"
else
  check "Halaman utama"                         GET  "$BASE/"                      200
fi

echo "----------------------------------------"
echo "PASS: $PASS  FAIL: $FAIL"
if [ "$FAIL" -gt 0 ]; then
  echo "Ada cek yang gagal — lihat DEPLOY_VERCEL.md bagian 'Kalau ada yang gagal'."
  exit 1
fi
echo "Semua cek lolos."
