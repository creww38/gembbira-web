# GEMBBIRA v2 — Grow Better, Build Smarter

Platform monitoring pemberian pakan ayam dan penyiraman tanaman berbasis
dokumentasi foto. **v2 adalah versi produksi: mode demo sudah dihapus total.**
Tanpa Supabase dan backend Express yang terkonfigurasi, aplikasi menampilkan
layar error setup produksi — tidak ada data palsu.

> **Perubahan dari v1:** mode demo (localStorage, pengguna demo,
> foto picsum) dihapus. Semua data kini mengalir lewat backend Express API.
> Desain diubah menjadi **mobile-only**. Notifikasi dibuat server-side oleh API.

## Arsitektur

```
HP (pengguna, mayoritas mobile)
  └─> Next.js 15 — web app mobile-only (max 480px, bottom tab nav)
        └─> Express.js API  (/api/v1) — auth JWT, role, validasi, notifikasi
              ├─> Supabase Postgres  (9 tabel + RLS)
              ├─> Supabase Auth      (login, JWT)
              └─> Supabase Storage   (bucket private activity-documentation)
```

- **Frontend:** Next.js App Router + TypeScript + Tailwind CSS v4 +
  Lucide React + Recharts. Server Components default, Client Components
  hanya bila perlu (form, upload, chart).
- **Backend:** Express + TypeScript (`backend/`), `cors`, `helmet`,
  `express-rate-limit`, `multer`, `zod`, Supabase JS (service-role key
  **hanya** di backend).
- **Database:** Supabase PostgreSQL + RLS (lihat `supabase/migrations/`).
- **Zona waktu:** Asia/Jakarta (WIB) di seluruh aplikasi.

## Desain (mobile-only)

- Shell selebar HP: `max-w-[480px]` di tengah; di layar desktop tampil di
  tengah dengan latar muted dan catatan "Dirancang untuk HP".
- Bottom tab: **Beranda · Pakan · + Lapor · Siram · Profil**. Halaman lain
  (Jadwal, Dokumentasi, Verifikasi, Riwayat, Laporan, Petugas, Pengaturan,
  Notifikasi) dijangkau dari grid Menu di Dashboard dan menu Profil.
- Top bar: logo + lonceng notifikasi (badge belum dibaca, polling tiap 30 detik).
- Target sentuh minimal 44px, tombol aksi utama dalam jangkauan jempol,
  kamera HP (`capture="environment"`), preview foto sebelum kirim.
- Mengikuti skill `mobile-native`: `100dvh`, safe-area `env()`, input 16px
  anti-zoom iOS, `-webkit-tap-highlight: transparent`,
  `touch-action: manipulation`, **tanpa** `user-scalable=no`.
- Warna: Forest Green `#14532D`, Primary `#16A34A`, Light `#DCFCE7`,
  Cream `#FAFAF0`, Dark `#17251C`, Putih. Font Plus Jakarta Sans.
- Tanpa gradien ungu, tanpa estetika AI generik. Landing memakai timeline
  vertikal "Cara kerja" (Terjadwal → Dikirim → Terverifikasi) dan strip lebar
  Dokumentasi Foto — bukan kartu-kartu identik.
- **Belum diuji di HP fisik** — uji di Chrome Android + Safari iOS (keyboard
  terbuka, landscape sekali) sebelum dipakai lapangan.

## Fitur (19 halaman)

| Halaman | Keterangan |
|---|---|
| `/` Landing | Hero mobile, contoh tampilan lapangan, strip Dokumentasi Foto, timeline cara kerja |
| `/login` | Supabase email + kata sandi (akun dibuat admin; tanpa akun demo) |
| `/dashboard` | 7 statistik, grafik mingguan, jadwal hari ini, aktivitas & foto terbaru, kinerja petugas, Menu |
| `/pakan` | Laporan pakan + foto bukti wajib (min 1, maks 5) |
| `/penyiraman` | Laporan siram + foto bukti |
| `/lapor` | Pilih cepat 6 tugas piket: Pakan / Siram / Bersihkan Kotoran / Catat Telur / Bersihkan Rumput / Pantau Hama |
| `/jadwal` | Roster piket MA & MTs TARBIYATUSSHIBYAN per hari (PJ, Pramuka Jumat–Sabtu) + jadwal API; admin CRUD, petugas hanya tugasnya |
| `/bersihkan` | Laporan bersihkan kotoran ayam + foto bukti |
| `/telur` | Laporan catat telur (jumlah wajib, satuan butir) + foto bukti |
| `/rumput` | Laporan bersihkan rumput di area tanaman + foto bukti |
| `/hama` | Laporan pantau hama tanaman + foto bukti |
| `/dokumentasi` | Galeri foto + filter jenis/petugas/tanggal + detail (waktu server vs EXIF) |
| `/verifikasi` | Admin setujui/tolak (tolak wajib catatan); laporan ditolak bisa kirim ulang |
| `/riwayat` | Riwayat laporan + verifikasi, hitungan per hari |
| `/laporan` | Statistik mingguan/bulanan, Export CSV (via API), cetak |
| `/petugas` | Manajemen pengguna & role (admin/super_admin) |
| `/pengaturan` | Kandang, lahan, info API/bucket/timezone, status backend |
| `/profil` | Profil, edit nama, statistik saya, keluar |
| `/notifikasi` | (baru) Daftar notifikasi, tandai dibaca / semua dibaca |

**Role:** `super_admin` (semua), `admin` (jadwal, verifikasi, pengguna),
`petugas` (jadwal & laporan miliknya sendiri). Ditegakkan di UI, middleware
API, dan RLS Supabase.

**Foto:** kompresi client (canvas, maks 1600px, JPEG 0.8), validasi gambar
saja maks 10 MB, EXIF `DateTimeOriginal` dibaca untuk membedakan waktu foto
dari waktu laporan server. Upload lewat `POST /photos/upload` (multipart) ke
backend → backend simpan ke bucket private → galeri memakai signed URL
(1 jam). Foto **bukan** bukti lokasi/waktu yang terverifikasi.

**Tanpa IoT/sensor:** tidak ada ESP32, MQTT, suhu, kelembapan, atau kontrol
otomatis — sesuai brief.

## Jadwal Piket — MA & MTs TARBIYATUSSHIBYAN

Sumber: `JADWAL_PIKET_PEMELIHARAAN_AYAM_DAN_TANAMAN_HOLTIKU.docx`
(JADWAL PIKET PEMELIHARAAN AYAM DAN TANAMAN HOLTIKULTURA).

**6 tugas rutin piket** (semua laporan wajib foto bukti, min. 1):

1. Memberi makan dan mengisi ulang air minum ayam di kandang — jumlah pakan wajib.
2. Membersihkan kotoran ayam — tanpa jumlah, foto + catatan.
3. Mencatat telur yang keluar — jumlah wajib, satuan **butir**.
4. Menyiram tanaman Holtikultura di kebun — jumlah air opsional.
5. Membersihkan rumput yang tumbuh di area tanaman Holtikultura — tanpa jumlah.
6. Memantau pertumbuhan tanaman Holtikultura dari hama tanaman — tanpa jumlah.

**Roster (40 siswa, 10 per hari):**

| Hari | Anggota | PJ |
|---|---|---|
| Senin | Yudha Ardiansyah (X), M Raisha Putra Febian (XI), Zaini Miftah (XI), Adilla Rasyida (X), Adiva Firzana Sudiharto (X), Rabia Kayla Putri (X), Askia Kamelia Nursiri (XII), Intan Arsyaki (XII), Aulia Kusnandar (XII), Nurul Alpiani (XII) | Zaini Miftah & Nurul Alpiani |
| Selasa | Putra Pratama (X), M Rizki Maulana (XI), Abdul Aziz (XII), Aliya Mufidah (X), Rina Rahmawati (X), Silvia Anggelina (X), Nadine Rasya Ramadhani (X), Ardila Pasha (XII), Siti Aisah (XII), Diva Khalisah Nasution (XII) | Abdul Aziz & Ardila Pasha |
| Rabu | Muhamad Arza Saputra (X), Revan Sukma Muchlisin (XI), Muhamad Irfan (XII), Muhammad Rasya Hendrian (XII), Najla Meisya Gina Agian (X), Nur Fadilasari (X), Anggia (XI), Cahaya Davira (XII), Alifia Zahra Asita (XII), Ilya Anasta (XII) | Revan Sukma Muchlisin & Alifia Zahra Asita |
| Kamis | Habil Hawari (X), Muhammad Haifan Wafa (XI), Zaenul Asikin (XII), Aurelia Putri Riliana (X), Intan Almaas Badriyyah (X), Isna Regina Putri (XI), Atiqasari (XII), Siti Rahmawati (XII), An Nuri Aulia Zahra (XII), Intan Ramadhani (XII) | Zaenul Asikin & Intan Ramadhani |
| Jumat & Sabtu | **Anggota Pramuka MTs YATASHI** — nama anggota **tidak ada di dokumen**. Jadwal grup dibuat tanpa petugas; isi nama anggota dulu sebelum membuat akun + jadwal per siswa. | — |

Daftar lengkap (nama, kelas, hari, PJ) ada di `supabase/piket/siswa_piket.csv`;
cerminan untuk tampilan roster di `lib/piket.ts`. Halaman `/jadwal` menandai
piket hari ini (Asia/Jakarta) di bagian atas.

**Waktu default — belum ada di dokumen:** dokumen tidak mencantumkan jam.
Dipakai waktu default pagi **07:00** dan sore **15:00 WIB** (label jelas di
aplikasi dan di seed). Admin bisa mengubah jam tiap jadwal di halaman Jadwal.

**Cara import (produksi, tanpa data demo):**

```bash
# 1. Jalankan migrasi 0001, 0002, lalu 0003 (di Supabase SQL Editor)
# 2. Jalankan supabase/seed.sql (kandang & lahan)
# 3. Jalankan supabase/piket/seed_piket.sql
#    -> 40 profil siswa (role petugas) + 84 jadwal
#       (80 jadwal siswa: 2 per siswa per hari — kelompok ayam 07:00,
#        kelompok tanaman 15:00 — + 4 jadwal grup Pramuka Jumat/Sabtu)
```

**PENTING — akun siswa:** `profile_id` di seed adalah UUID deterministik
(uuid v5 dari nama siswa), **bukan** akun Supabase Auth sungguhan, dan
`email_placeholder` (`nama@piket.gembbira.local`) bukan email asli. Saat akun
Auth tiap siswa dibuat (Dashboard > Authentication atau `POST /api/v1/users`
sebagai super_admin), **ganti `profiles.id` dan `assigned_to` di
`activity_schedules` dengan `auth.users.id` yang asli**, serta ganti emailnya.
Jangan memakai UUID seed untuk login.

**Penandatangan dokumen (arsip, bukan pengguna aplikasi):** Pembina Pramuka
Muhammad Ridloi, S.Pd.I; Waka Kesiswaan Arsad Hapandy, S.Pd; Kepala MA
H. Badru Salam, M.Ag (NIP 198101122007101002).

## API backend (`backend/`)

Base URL: `https://gembbira-web.vercel.app/api/v1` (env `NEXT_PUBLIC_API_URL`).
Lokal tetap bisa memakai `http://localhost:4000/api/v1` bila backend lokal dijalankan.
Auth: `Authorization: Bearer <token Supabase>` di semua route kecuali
`GET /health`. Respons sukses `{data}` / `{data, meta}`; error `{error}`.

| Route | Keterangan |
|---|---|
| `GET /health` | `{status:"ok", time, supabaseConfigured}` (tanpa auth) |
| `GET /me`, `PUT /me` | Profil sendiri |
| `GET /dashboard/stats` | Statistik hari ini, mingguan 7 hari, kinerja petugas |
| `GET /reports`, `POST /reports` | Filter type/status/user/date; petugas dipaksa own |
| `POST /reports/:id/verify` | Setujui/tolak (admin), buat verifikasi + notifikasi + log |
| `GET /reports/export.csv` | CSV laporan |
| `GET /verifications` | Riwayat verifikasi |
| `GET/POST/PUT/DELETE /schedules` | Jadwal (tulis: admin) |
| `GET /photos` | Galeri + filter |
| `POST /photos/upload-url` | Signed upload URL Storage |
| `POST /photos/upload` | Multipart (field `photo`, maks 10 MB, image/*) |
| `POST /photos` | Registrasi foto setelah upload langsung |
| `GET /notifications`, `POST /notifications/:id/read`, `POST /notifications/read-all` | Notifikasi milik sendiri |
| `POST /notifications/check-schedules` | Admin login atau header `x-cron-secret` (cron) |
| `GET/POST/PUT /users` | Manajemen pengguna via Supabase Admin API |
| `GET/POST/PUT/DELETE /coops`, `/plots` | Kandang & lahan |
| `GET /logs` | Log aktivitas (admin) |

### Alur notifikasi (server-side, tanpa layanan push eksternal)

API membuat baris `notifications` pada setiap kejadian:

- Laporan dikirim → notifikasi ke semua admin/super_admin.
- Laporan disetujui/ditolak → notifikasi ke pelapor (beserta catatan penolakan).
- Jadwal segera/terlewat → `POST /notifications/check-schedules` memeriksa
  jadwal aktif: jatuh tempo ≤ 60 menit ke depan → "Jadwal segera"; lewat
  > 30 menit tanpa laporan → "Jadwal terlewat" (dedupe per judul+pengguna+hari).
  Panggil endpoint ini dari **cron hosting tiap 15 menit** dengan header
  `x-cron-secret: <CRON_SECRET>`.
- Frontend polling `GET /notifications` tiap 30 detik → badge lonceng +
  halaman `/notifikasi`; tandai dibaca via API.
- **Langkah lanjut (belum ada):** Web Push (VAPID + service worker) — perlu
  kunci VAPID dan penyimpanan subscription per pengguna.

## Menjalankan lokal

```bash
./setup.sh            # install frontend + backend, salin .env bila belum ada, cek env var
./setup.sh --dev      # backend :4000 + frontend :3000
./setup.sh --api      # backend saja
./setup.sh --build    # build keduanya (verifikasi)
./run.sh              # sama dengan ./setup.sh --dev
```

### 1. Supabase (sekali saja)

1. Buat project di https://supabase.com/dashboard
2. SQL Editor → jalankan `supabase/migrations/0001_init.sql`, lalu
   `supabase/migrations/0002_api.sql`, lalu `supabase/migrations/0003_piket.sql`
   (6 jenis tugas piket + kolom `weekday`/`notes` di jadwal).
3. (Opsional) `supabase/seed.sql` untuk kandang/lahan awal.
4. (Piket) `supabase/piket/seed_piket.sql` untuk 40 siswa + 84 jadwal —
   baca peringatan akun siswa di bagian "Jadwal Piket" di atas.
4. Storage → buat bucket **PRIVATE** `activity-documentation`.
5. Authentication → buat pengguna pertama (super_admin), lalu isi baris
   `profiles` dengan id yang sama dengan `auth.users.id`
   (atau buat pengguna lewat `POST /api/v1/users` sebagai super_admin).

### 2. Env var

Frontend (`.env.local`, dari `.env.example`):

```
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
NEXT_PUBLIC_API_URL=https://gembbira-web.vercel.app/api/v1
```

Backend (`backend/.env`, dari `backend/.env.example`):

```
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service_role key — HANYA di backend>
SUPABASE_ANON_KEY=<anon key>
PORT=4000
CORS_ORIGIN=http://localhost:3000
CRON_SECRET=<rahasia cron, opsional>
```

Tanpa nilai ini, frontend menampilkan **layar error setup produksi**
(menyebut env yang hilang dan tempat mengisinya) — tidak ada data palsu.

## Deploy ke Vercel

Frontend (Next.js) **dan** backend (Express) bisa jalan dalam **satu proyek
Vercel** — backend jadi serverless function lewat `api/index.js`
(CommonJS, `createApp()` dari hasil kompilasi `backend/dist/app.js`), di
domain yang sama (`/api/v1`). Panduan lengkap, tabel env var, cron
notifikasi, dan test kit
ada di **[DEPLOY_VERCEL.md](DEPLOY_VERCEL.md)**. Ringkasnya: push ke
GitHub → Import di Vercel → set `NEXT_PUBLIC_API_URL=/api/v1` (relatif) →
Deploy → tes dengan `bash scripts/test-vercel.sh https://<domain-kamu>`.

> **Perbaikan v2.3 (9 Des 2026):** backend sempat mati di Vercel
> (`/api/v1/health` 404, `/api/index` 500) karena dua hal — (1)
> `api/index.ts` memakai `import` ESM yang crash di runtime Node
> Vercel ("Cannot use import statement outside a module"), dan (2)
> `api/index.ts` hanya terpetakan ke `/api/index`, bukan ke
> `/api/v1/*`. Diperbaiki dengan entry CommonJS `api/index.js`,
> build Vercel yang mengkompilasi backend dulu
> (`npm run build:vercel`), dan rewrite `/api/v1/:path*` →
> `/api/index` di `vercel.json`. Detailnya di DEPLOY_VERCEL.md
> bagian 0. Env var Supabase (8 var) tetap harus diisi di Settings
> Vercel sebelum login/data bisa jalan.

## Deploy produksi

- **Satu proyek Vercel (disarankan):** lihat "Deploy ke Vercel" di atas
  dan `DEPLOY_VERCEL.md`.
- **Alternatif — backend terpisah:** frontend (Next.js) → Vercel, set
  `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  `NEXT_PUBLIC_API_URL` (URL backend produksi, misal
  `https://gembbira-api.onrender.com/api/v1`). Backend (Express) →
  Render / Railway / Fly.io / VPS: deploy folder `backend/`, start
  command `npm run build && npm start`, set env var backend di atas
  (PORT dari hosting). Contoh Render: Web Service, Root Directory
  `backend`, Build `npm install && npm run build`, Start `npm start`.
- **Cron notifikasi:** jadwalkan `POST /api/v1/notifications/check-schedules`
  tiap 15 menit dari cron eksternal (header `x-cron-secret`) — di Vercel
  tidak bisa pakai Vercel Cron karena tidak bisa kirim header kustom,
  lihat `DEPLOY_VERCEL.md` langkah 5.
- Lihat juga `PUSH_TO_GITHUB.md` untuk langkah push ke GitHub.

## Struktur

```
app/            # landing, login, dashboard, pakan, penyiraman, lapor,
                # jadwal, dokumentasi, verifikasi, riwayat, laporan,
                # petugas, pengaturan, profil, notifikasi
components/     # ui, app-shell (mobile), toast, photo-uploader,
                # report-form, report-list, weekly-chart, ConfigError
lib/            # types, utils, validations, image (kompres+EXIF),
                # supabase (auth only), config, api (typed client), auth
api/            # serverless entry Vercel: api/index.js (CommonJS, Express, /api/v1)
backend/        # Express API: src/app.ts (createApp), src/server.ts (lokal),
                # src/routes/*.ts, src/middleware/auth.ts, src/lib/ (supabaseAdmin,
                # notifications, helpers, time, http)
vercel.json     # framework nextjs, buildCommand npm run build:vercel,
                # api/index.js maxDuration 10, rewrite /api/v1/* -> /api/index
scripts/test-vercel.sh # tes deployment (health 200, 401 tanpa token, / 200)
DEPLOY_VERCEL.md # panduan deploy Vercel (satu proyek) + cron + checklist tes
supabase/       # migrations/0001_init.sql, 0002_api.sql, seed.sql
setup.sh run.sh # setup & jalankan (frontend + backend)
```

## Verifikasi (3 Des 2026, dilakukan di mesin ini)

- Frontend `npm run build` (env placeholder): **lolos, 18/18 halaman**
  (15 route konten + `_not-found`; angka 18 adalah total halaman yang
  di-generate Next, termasuk duplikasi internal saat generate).
- Backend `npm run build` (`tsc`): **lolos**.
- Backend `npm start` (env placeholder, port 4001): `GET /api/v1/health` →
  **200** `{"status":"ok",...}`; `GET /api/v1/reports` tanpa token → **401**;
  `POST /notifications/check-schedules` tanpa secret/token → **401**.
- Frontend `next start`: `/`, `/login`, `/dashboard`, `/lapor`, `/notifikasi`
  → **HTTP 200**; landing memuat "GEMBBIRA".
- Grep penghapusan demo di `app/ lib/ components/ backend/src`
  (pola: referensi data demo / pengguna demo / picsum / localStorage buatan
  sendiri) → **tidak ada hasil**;
  `100vh|user-scalable` → **tidak ada hasil**.

## Keterbatasan

- Butuh project Supabase asli + backend yang berjalan untuk menampilkan data;
  seluruh route API yang menyentuh database/Storage/Auth **belum diuji
  end-to-end dengan Supabase asli** (hanya env placeholder).
- Notifikasi masih in-app (polling 30 detik); belum ada Web Push.
- Perilaku di HP asli (kamera, safe-area, keyboard) belum diuji di perangkat
  fisik — hanya dari sisi kode mengikuti skill `mobile-native`.
- Tidak di-deploy ke Vercel/GitHub (tidak ada kredensial) — kode deploy-ready.
