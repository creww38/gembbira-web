#!/usr/bin/env bash
# GEMBBIRA — test-vercel.sh (v3.0 Supabase-only)
# Mengetes deployment Vercel TANPA login — hanya halaman yang wajib bisa
# dibuka. TIDAK ADA lagi endpoint /api/v1/* (backend Express sudah dihapus).
#
#   bash scripts/test-vercel.sh https://gembbira-web.vercel.app
#
# Keluar 0 bila semua cek PASS, 1 bila ada yang FAIL.
set -uo pipefail

BASE="${1:-}"
if [ -z "$BASE" ]; then
  echo "Pakai: bash scripts/test-vercel.sh <BASE_URL>"
  echo "Contoh: bash scripts/test-vercel.sh https://gembbira-web.vercel.app"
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
check "Halaman utama"                           GET  "$BASE/"                      200
check "Halaman login"                           GET  "$BASE/login"                 200
check "Halaman dashboard (redirect/200)"        GET  "$BASE/dashboard"             200
check "API lama sudah dimatikan (410)"          GET  "$BASE/api/index"             410

echo "----------------------------------------"
echo "PASS: $PASS  FAIL: $FAIL"
if [ "$FAIL" -gt 0 ]; then
  echo "Ada cek yang gagal — lihat DEPLOY_VERCEL.md bagian 'Kalau ada yang gagal'."
  exit 1
fi
echo "Semua cek lolos."
