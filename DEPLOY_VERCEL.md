# Deploy GEMBBIRA ke Vercel — Frontend (Next.js) + Backend (Express) dalam SATU proyek

Panduan ini untuk hosting **satu proyek Vercel** yang berisi keduanya:

- **Frontend** Next.js (halaman-halaman GEMBBIRA).
- **Backend** Express di `backend/` yang jalan sebagai serverless function
  lewat `api/index.js` — di domain yang **sama** dengan frontend, di
  `https://<domain-kamu>/api/v1/...`.

Tidak ada deploy live yang dilakukan dari mesin ini — semua langkah di bawah
dijalankan sendiri oleh kamu, dari akun GitHub dan Vercel kamu.

## 0b. Perbaikan v2.3 — kenapa backend sempat mati di Vercel (9 Des 2026)

Deploy pertama (4 Des 2026) berhasil untuk frontend, tapi backend mati:
`GET /api/v1/health` → 404 (halaman 404 Next.js) dan `GET /api/index` →
500. Dua penyebabnya, keduanya sudah diperbaiki di v2.3:

1. **Entry ESM crash di runtime (penyebab 500).** `api/index.ts`
   memakai `import { createApp } from "../backend/src/app"`. Log runtime
   Vercel: `/var/task/api/index.js:1 SyntaxError: Cannot use import
   statement outside a module`. Vercel mentranspile file itu dengan
   import ESM tetap utuh, tapi Node memuat hasilnya sebagai CommonJS
   (root `package.json` tidak punya `"type": "module"`), jadi function
   crash di setiap pemanggilan. **Perbaikan:** entry diganti ke
   `api/index.js` (CommonJS polos):
   `require("../backend/dist/app")` lalu `module.exports = createApp()`.
   Tidak ada `listen()` — Vercel yang memanggil handler.
2. **Routing tidak pernah sampai ke Express (penyebab 404).**
   `api/index.ts` hanya terpetakan ke path `/api/index`, bukan ke
   `/api/v1/*` — jadi sekalipun function-nya jalan, request
   `/api/v1/health` tidak akan pernah sampai ke Express.
   **Perbaikan:** `vercel.json` sekarang berisi rewrite
   `{ "source": "/api/v1/:path*", "destination": "/api/index" }`.
   Rewrite memilih function tujuannya, tapi function tetap menerima
   path asli (`/api/v1/health`), jadi route Express cocok. Path
   `/api/index` sendiri tetap memanggil function yang sama.

Agar `api/index.js` bisa me-`require` backend, build Vercel harus
mengkompilasi backend dulu: `vercel.json` kini berisi
`"buildCommand": "npm run build:vercel"`, dan root `package.json`
punya script `"build:vercel": "npx tsc -p backend/tsconfig.json &&
next build"` (memakai TypeScript yang sudah ada di devDependencies
root; tidak ada langkah `npm install` backend terpisah). `backend/dist/`
tetap di-`.gitignore` — file itu dibuat saat build, bukan di-commit.

## 0. Gambaran arsitektur

```
Browser ──> https://gembbira.vercel.app/            (Next.js, frontend)
         └─> https://gembbira.vercel.app/api/v1/*    (Express, api/index.js)
                        │
                        ▼
              Supabase (PostgreSQL + Auth + Storage)
```

Frontend memanggil API lewat URL relatif `/api/v1`, jadi tidak ada masalah
CORS dan tidak perlu domain backend terpisah. Di lokal, frontend memakai
API yang sudah live di `https://gembbira-web.vercel.app/api/v1` secara default
(lihat `lib/config.ts`) — backend lokal di `http://localhost:4000` hanya
diperlukan kalau memang mau mengembangkan backend-nya. Supaya frontend lokal
bisa memanggil API Vercel, backend mengizinkan origin `http://localhost:3000`
di CORS (lihat `backend/src/app.ts`).

## 1. Supabase dulu (sekali saja)

Kalau belum ada proyek Supabase, buat dulu di
[supabase.com/dashboard](https://supabase.com/dashboard) → New project.
Lalu, di **SQL Editor** proyek itu, jalankan **berurutan**:

1. `supabase/migrations/0001_init.sql`
2. `supabase/migrations/0002_api.sql`
3. `supabase/migrations/0003_piket.sql`

Lalu:

4. **Storage** → Create bucket → nama `activity-documentation`,
   **Private** (bukan Public).
5. **Authentication** → Add user → buat akun pertama (mis. email kamu),
   lalu di SQL Editor buat baris `profiles` dengan `id` yang **sama persis**
   dengan `auth.users.id` akun itu, `role = 'super_admin'`. (Detail langkah
   ini ada di README bagian "Menjalankan lokal".)
6. (Opsional, untuk jadwal piket) Jalankan `supabase/seed.sql` (kandang &
   lahan) lalu `supabase/piket/seed_piket.sql` (40 siswa + 84 jadwal).
   Perhatian: UUID siswa di seed adalah placeholder — ganti dengan
   `auth.users.id` asli setelah akun siswa dibuat.

Catat dari **Settings → API**: Project URL dan `anon` key, serta
**service_role key** (hanya untuk backend, jangan pernah dibagikan).

## 2. Push ke GitHub dulu

Vercel mengimpor proyek dari GitHub, jadi repo harus sudah ada di GitHub.
Repo lokal di mesin ini sudah di-`stage` (`git add -A`, 81+ file), tapi
**belum ada commit dan belum ada remote**. Langkah persisnya ada di
`PUSH_TO_GITHUB.md` — ringkasnya:

```bash
cd ~/workspace/gembbira   # di mesin ini; di laptopmu: folder proyekmu
git config user.name "Nama Kamu"
git config user.email "email@kamu.com"
git commit -m "Initial commit: GEMBBIRA monitoring pakan & penyiraman"
git branch -M main
git remote add origin https://github.com/<username>/gembbira.git
git push -u origin main
```

Ganti `<username>` dengan username GitHub kamu, dan buat dulu repo kosong
bernama `gembbira` di github.com/new (tanpa README, .gitignore, atau
license). Jangan menebak-nebak URL repo — pakai URL repo yang kamu buat.

## 3. Impor ke Vercel

1. Buka [vercel.com](https://vercel.com) → **Add New → Project** →
   **Import** repo `gembbira` dari GitHub.
2. **Root Directory**: biarkan di root repo (tempat `package.json`,
   `vercel.json`, dan `api/` berada). Jangan isi `backend/`.
3. **Framework Preset**: `Next.js` (terdeteksi otomatis).
4. **Build Command / Output Directory**: `vercel.json` sudah mengatur
   `buildCommand` ke `npm run build:vercel` (kompilasi backend dulu,
   lalu `next build`). Kalau di dashboard tertulis lain, samakan dengan
   itu — jangan biarkan default `npm run build`, karena backend tidak
   akan terkompilasi dan `api/index.js` akan gagal `require`.
5. Isi **Environment Variables** (tabel di bawah), lalu **Deploy**.

## 4. Environment Variables (di Vercel → Settings → Environment Variables)

| Nama | Nilai | Keterangan |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL proyek Supabase | Dipakai frontend (auth). |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `anon` key Supabase | Dipakai frontend (auth). |
| `NEXT_PUBLIC_API_URL` | `/api/v1` | **Relatif, tanpa domain.** Frontend memanggil API di domain yang sama. Jangan isi `http://localhost:4000` di sini. |
| `SUPABASE_URL` | URL proyek Supabase | Dipakai backend (server-side). |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key | **Hanya backend. JANGAN pernah** jadikan `NEXT_PUBLIC_` dan jangan dibagikan. |
| `SUPABASE_ANON_KEY` | `anon` key Supabase | Dipakai backend untuk verifikasi JWT. |
| `CORS_ORIGIN` | `https://<domain-vercel-kamu>` | Ganti dengan domain Vercel kamu, mis. `https://gembbira.vercel.app`. |
| `CRON_SECRET` | string acak yang panjang | Secret untuk cron notifikasi (langkah 5). Buat sendiri, mis. dari `openssl rand -hex 32`. |

Catatan:

- `PORT` **tidak perlu** di Vercel — serverless tidak memakai `listen()`.
- Setelah menambah/mengubah env var, lakukan **Redeploy** (Deployments →
  ⋯ → Redeploy) agar berlaku.
- Env var `NEXT_PUBLIC_*` ikut ter-build ke dalam JavaScript frontend,
  jadi jangan pernah menaruh secret di variabel berawalan itu.

## 5. Cron notifikasi (tiap 15 menit)

Notifikasi pengingat jadwal & laporan terlambat dibuat oleh endpoint
`POST /api/v1/notifications/check-schedules`. Endpoint ini **tidak bisa**
dipanggil Vercel Cron, karena Vercel Cron tidak bisa mengirim header
`x-cron-secret` kustom — dan autentikasi endpoint ini **sengaja tidak**
dilonggarkan ke query param (secret di URL akan bocor di log).

Pakai cron eksternal gratis, mis. [cron-job.org](https://cron-job.org):

1. Buat akun → **Create cronjob**.
2. **URL**: `https://<domain-vercel-kamu>/api/v1/notifications/check-schedules`
3. **Method**: `POST`.
4. **Headers**: tambahkan `x-cron-secret: <CRON_SECRET yang sama dengan di Vercel>`.
5. **Schedule**: tiap 15 menit.
6. Simpan, lalu tekan **Run now** sekali untuk memastikan responsnya `200`.

Alternatif yang sama (bisa header kustom): UptimeRobot (keyword monitor
tidak cukup — perlu HTTP monitor dengan header), EasyCron, atau cron di
VPS kamu sendiri (`curl -X POST -H "x-cron-secret: ..." ...`).

## 6. Tes sendiri (tester)

### Tes otomatis — tanpa login

Dari terminal (di mana saja, tidak harus di folder proyek):

```bash
bash scripts/test-vercel.sh https://<domain-vercel-kamu>
```

Script ini mengecek 4 hal dan mencetak PASS/FAIL per cek:

| Cek | Harapan |
| --- | --- |
| `GET /api/v1/health` | `200` |
| `GET /api/v1/reports` tanpa token | `401` (wajib ditolak) |
| `GET /api/v1/notifications` tanpa token | `401` (wajib ditolak) |
| `GET /` (halaman utama) | `200` |

Kalau ada FAIL, script keluar dengan kode 1. Contoh untuk backend lokal
(mode `--api-only`, karena di port backend tidak ada halaman utama):
`bash scripts/test-vercel.sh http://localhost:4000 --api-only`.

### Checklist manual — dengan login

1. Buka `https://<domain>/login`, masuk sebagai **super_admin** yang
   dibuat di langkah 1. Dashboard harus menampilkan statistik (bukan layar
   error setup).
2. Buka **/jadwal** — roster piket hari ini (Asia/Jakarta) tersorot.
3. Buka **/lapor**, isi laporan pakan + foto (foto dikompres otomatis di
   browser, maks. 1600px JPEG 0.8). Kirim.
4. Sebagai admin, buka **/verifikasi**, setujui laporan tadi. Status
   laporan berubah jadi disetujui.
5. Buka **/notifikasi** — notifikasi laporan masuk & hasil verifikasi ada.
6. Buka **/telur**, kirim laporan pencatatan telur — jumlahnya dalam
   **butir**.
7. Buka **/dokumentasi** — foto laporan tampil dengan signed URL.

## 7. Kalau ada yang gagal

| Gejala | Kemungkinan penyebab |
| --- | --- |
| Layar error setup "env var belum diisi" | `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` belum diset di Vercel, atau belum Redeploy setelah diset. |
| `GET /api/v1/health` 404 | Deploy gagal / `api/index.js` tidak ikut ter-build, atau rewrite `/api/v1/*` di `vercel.json` hilang. Cek log Build di Vercel. |
| `GET /api/v1/health` 500 dengan `Cannot use import statement outside a module` di log | Entry lama `api/index.ts` (ESM) masih ter-deploy. Pastikan repo sudah di v2.3 (`api/index.js` + `build:vercel`) dan deploy ulang. |
| `GET /api/v1/health` 500 (bukan SyntaxError) | Env var backend (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`) kosong/salah. Cek log Function di Vercel. Catatan: `/health` sendiri tidak butuh Supabase — kalau env kosong, ia tetap 200 dengan `supabaseConfigured: false`. Jadi 500 di sini berarti crash lain, bukan env kosong. |
| Login gagal / 403 "Profil belum dibuat" | Akun Auth ada tapi baris `profiles` belum dibuat / `id`-nya tidak sama dengan `auth.users.id`. |
| Foto gagal diunggah | Foto melebihi batas body serverless (lihat "Keterbatasan"). Coba foto yang lebih kecil — kompresi otomatis di `lib/image.ts` biasanya sudah cukup. |
| Notifikasi pengingat tidak muncul | Cron eksternal belum jalan / `CRON_SECRET` di cron tidak sama dengan di Vercel / jadwal di Supabase belum ada. |
| `CORS` error di browser | `CORS_ORIGIN` di Vercel tidak sama persis dengan domain (termasuk `https://`, tanpa `/` di akhir). |

## 8. Keterbatasan (jujur)

- **Cold start**: serverless function "tidur" bila lama tidak dipakai;
  request pertama setelah idle bisa lambat beberapa detik. Request
  berikutnya normal.
- **Rate limit di memori, per instance**: `express-rate-limit` menghitung
  per serverless instance, bukan global. Di trafik kecil (sekolah) ini
  cukup; bukan proteksi DDoS.
- **Tidak ada server yang jalan terus**: tidak ada proses background,
  WebSocket, atau cron internal. Semua yang berkala harus lewat cron
  eksternal (langkah 5).
- **Batas ukuran body request serverless ~4,5 MB**: Vercel menolak body
  lebih besar sebelum sampai ke kode. Upload foto lewat API dibatasi
  multer 10 MB secara lokal, tapi di Vercel yang berlaku batas ~4,5 MB
  itu. Praktiknya aman: foto dikompres di browser dulu (maks. 1600px,
  JPEG kualitas 0.8, lihat `lib/image.ts`) sehingga umumnya di bawah
  1 MB. Upload via `POST /photos/upload-url` (signed URL langsung ke
  Supabase Storage) tidak kena batas ini.
- **Filesystem read-only** (kecuali `/tmp`): tidak ada file yang disimpan
  di server. Upload foto sudah memakai `multer.memoryStorage()` (di
  memori, lalu langsung ke Supabase Storage), jadi aman.
- **Fungsi `api/index.js` maxDuration 10 detik** (aman untuk paket Hobby
  Vercel). Query Supabase yang berat bisa timeout — sejauh ini query
  GEMBBIRA ringan.

## 9. Alternatif (kalau tidak mau serverless)

Backend tetap bisa di-host terpisah seperti semula (Render / Railway /
Fly.io / VPS) dan frontend tetap di Vercel — caranya: set
`NEXT_PUBLIC_API_URL` ke URL backend itu (mis.
`https://gembbira-api.onrender.com/api/v1`) dan `CORS_ORIGIN` ke domain
Vercel. Lihat README bagian "Deploy produksi". Cara ini tidak memakai
`api/index.js` sama sekali.
