# Push GEMBBIRA ke GitHub (lalu Vercel + hosting backend)

> **v2 (3 Des 2026):** Mode demo sudah DIHAPUS total — aplikasi tidak lagi jalan
> tanpa Supabase + backend Express. Repo ini sekarang berisi frontend Next.js
> (`app/`, `components/`, `lib/`) **dan** backend Express (`backend/`).
> Env var frontend untuk Vercel: `NEXT_PUBLIC_SUPABASE_URL`,
> `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_API_URL` (URL API backend yang
> sudah di-deploy, misal `https://gembbira-api.onrender.com/api/v1`).
> Backend di-deploy terpisah (Render/Railway/Fly.io/VPS) dengan env var di
> `backend/.env.example` — service_role key HANYA di backend.
>
> **v2.1 (3 Des 2026):** Jadwal piket asli MA & MTs TARBIYATUSSHIBYAN
> terintegrasi — 6 tugas piket, 40 siswa Senin–Kamis + Pramuka Jumat–Sabtu,
> migrasi `0003_piket.sql`, `supabase/piket/seed_piket.sql`.

Kenapa file ini ada: link download `gembbira.zip` yang diberikan 3 Des 2026
berlaku hanya sampai **5 Desember 2026 pukul 16.24 WIB**. Push ke GitHub
membuat proyek ini punya salinan permanen yang bisa di-`clone` kapan saja,
dan menjadi jalan ke deploy Vercel.

Repo lokal sudah disiapkan: `git init` sudah dijalankan dan 86 file sudah
di-`stage` (`git add -A`, diperbarui 3 Des 2026 22:10 WIB setelah v2.2
Vercel — termasuk `api/index.ts`, `vercel.json`, `DEPLOY_VERCEL.md`,
`scripts/test-vercel.sh`, dan `backend/src/app.ts`). Yang **tidak** ikut:
`node_modules/`, `.next/`, dan `.env.local` — semuanya sudah di
`.gitignore`. Belum ada commit, karena identitas git (nama/email) belum
diatur di mesin ini.

## Langkah 1 — Buat repo kosong di GitHub

1. Buka https://github.com/new
2. Repository name: `gembbira` (boleh nama lain)
3. Pilih **Public** atau **Private** — jangan centang "Add a README",
   ".gitignore", atau "license". Repo harus kosong.
4. Create repository, lalu salin URL-nya, misal
   `https://github.com/<username>/gembbira.git`

## Langkah 2 — Commit & push dari folder ini

Di terminal, dari folder `gembbira`:

```bash
# Sekali saja, kalau git belum kenal kamu di mesin ini:
git config user.name "Nama Kamu"
git config user.email "email@kamu.com"

git commit -m "Initial commit: GEMBBIRA monitoring pakan & penyiraman"
git branch -M main
git remote add origin https://github.com/<username>/gembbira.git
git push -u origin main
```

## Langkah 3 — Ambil di komputermu / Muse Code

```bash
git clone https://github.com/<username>/gembbira.git
cd gembbira
./setup.sh --dev
# lalu: muse
```

## Langkah 4 — Deploy (frontend Vercel + backend terpisah)

1. **Frontend:** Import repo di https://vercel.com (Framework: Next.js).
   Set environment variables: `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_API_URL` (URL backend produksi).
2. **Backend:** Deploy folder `backend/` di Render/Railway/Fly.io/VPS
   (start command: `npm run build && npm start`). Set env var backend dari
   `backend/.env.example` — service_role key HANYA di backend.
3. Detail Supabase ada di `README.md` bagian "Supabase": jalankan migrasi
   `supabase/migrations/0001_init.sql` lalu `0002_api.sql` lalu `0003_piket.sql`,
   jalankan `supabase/piket/seed_piket.sql` untuk jadwal piket, buat bucket private
   `activity-documentation`, jangan pernah memasukkan `service_role` key ke frontend.
