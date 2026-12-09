# Deploy GEMBBIRA ke Vercel — Frontend saja (v3.0 Supabase-only)

Panduan ini untuk hosting **frontend Next.js saja**. Backend Express
sudah **dihapus di v3.0** — aplikasi memanggil Supabase langsung dari
browser, jadi tidak ada server, function, atau env var backend lagi.

Tidak ada deploy live yang dilakukan dari mesin ini — semua langkah di bawah
dijalankan sendiri oleh kamu, dari akun GitHub dan Vercel kamu.

## 0. Gambaran arsitektur (v3.0)

```
Browser ──> https://gembbira-web.vercel.app/   (Next.js, frontend)
                        │
                        ▼
              Supabase (PostgreSQL + Auth + Storage)
```

Frontend memanggil Supabase langsung (PostgREST + Auth + Storage) lewat
supabase-js. Tidak ada CORS backend, tidak ada env var backend yang bisa
salah proyek — inilah alasan pindah ke Supabase saja: di v2.x, token
login sempat selalu ditolak (401 "Token tidak valid") karena env var
backend di Vercel menunjuk proyek Supabase yang berbeda dari frontend.

> **Kenapa folder `backend/` dan `api/` masih ada di repo?** GitHub App
> tidak bisa menghapus banyak file sekaligus, jadi keduanya dibiarkan
> di repo tapi **sudah tidak terpakai**: `vercel.json` hanya berisi
> framework `nextjs`, `package.json` sudah tidak berisi dependensi
> backend, dan `api/index.js` diganti penanda yang menjawab 410.
> Untuk membersihkan sepenuhnya, dari laptop jalankan di folder repo:
>
> ```bash
> rm -rf backend api
> git add -A && git commit -m "Hapus folder backend + api peninggalan v2.x" && git push origin main
> ```

## 1. Supabase dulu (sekali saja)

Kalau belum ada proyek Supabase, buat dulu di
[supabase.com/dashboard](https://supabase.com/dashboard) → New project.
Lalu, di **SQL Editor** proyek itu, jalankan **berurutan**:

1. `supabase/migrations/0001_init.sql`
2. `supabase/migrations/0002_api.sql`
3. `supabase/migrations/0003_piket.sql`
4. **`supabase/migrations/0004_supabase_only.sql`** — trigger profil
   otomatis + RLS lengkap + kebijakan Storage (WAJIB di v3.0; tanpa
   migrasi ini, pembuatan akun otomatis dan sebagian kebijakan keamanan
   belum ada).

Lalu:

5. **Storage** → Create bucket → nama `activity-documentation`,
   **Private** (bukan Public).
6. **Authentication** → Users → **Add user** → buat akun pertama (mis.
   email kamu), centang **Auto Confirm User**. Profil dibuat otomatis
   oleh trigger (role `petugas`); ubah `role` menjadi `super_admin` di
   Table Editor → `profiles` (atau lewat SQL:
   `update profiles set role = 'super_admin' where email = 'email@kamu';`).
7. (Opsional, untuk jadwal piket) Jalankan `supabase/seed.sql` (kandang &
   lahan) lalu `supabase/piket/seed_piket.sql` (40 siswa + 84 jadwal).
   Perhatian: UUID siswa di seed adalah placeholder — ganti dengan
   `auth.users.id` asli setelah akun siswa dibuat.

Catat dari **Settings → API**: Project URL dan `anon` key. **Tidak ada**
service_role key yang dibutuhkan di v3.0 — jangan pernah menaruhnya di
frontend atau di Vercel.

## 2. Push ke GitHub dulu

Vercel mengimpor proyek dari GitHub, jadi repo harus sudah ada di GitHub.
Repo `creww38/gembbira-web` sudah ada dan sudah terhubung ke Vercel —
setiap push ke `main` otomatis memicu deployment baru. Langkah push ada
di `PUSH_TO_GITHUB.md`.

## 3. Impor ke Vercel

(Proyek `gembbira-web` sudah ada — langkah ini hanya untuk referensi
bila membuat proyek baru.)

1. Buka [vercel.com](https://vercel.com) → **Add New → Project** →
   **Import** repo `gembbira-web` dari GitHub.
2. **Root Directory**: biarkan di root repo (tempat `package.json` dan
   `vercel.json` berada).
3. **Framework Preset**: `Next.js` (terdeteksi otomatis).
4. **Build Command / Output Directory**: biarkan default (`next build`).
5. Isi **Environment Variables** (tabel di bawah), lalu **Deploy**.

## 4. Environment Variables (di Vercel → Settings → Environment Variables)

Hanya DUA — keduanya untuk frontend:

| Nama | Nilai | Keterangan |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL proyek Supabase | Dipakai frontend (auth + data). |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `anon` key Supabase | Dipakai frontend (auth + data). |

Catatan:

- **Hapus** env var lama v2.x bila masih ada (`NEXT_PUBLIC_API_URL`,
  `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`,
  `CORS_ORIGIN`, `CRON_SECRET`) — sudah tidak dibaca aplikasi.
  Service_role key **tidak boleh** ada di Vercel untuk proyek ini lagi.
- Setelah menambah/mengubah env var, lakukan **Redeploy** (Deployments →
  ⋯ → Redeploy) agar berlaku.
- Env var `NEXT_PUBLIC_*` ikut ter-build ke dalam JavaScript frontend,
  jadi jangan pernah menaruh secret di variabel berawalan itu.

## 5. Cron notifikasi — NONAKTIF di v3.0

Notifikasi pengingat jadwal ("Jadwal segera" / "Jadwal terlewat") dulu
dibuat oleh endpoint backend `POST /api/v1/notifications/check-schedules`
yang dipanggil cron eksternal tiap 15 menit. Endpoint itu **sudah tidak
ada** di v3.0.

Untuk menghidupkannya lagi, dibutuhkan **Supabase Edge Function**
(atau pg_cron) yang memeriksa jadwal dan menulis ke tabel
`notifications` — belum dibuat. Notifikasi event tetap jalan tanpa cron:
laporan masuk → admin diberi tahu; laporan disetujui/ditolak → pelapor
diberi tahu. Keduanya dibuat langsung oleh aplikasi saat aksinya terjadi.

## 6. Tes sendiri (tester)

### Tes otomatis — tanpa login

Dari terminal (di mana saja, tidak harus di folder proyek):

```bash
bash scripts/test-vercel.sh https://<domain-vercel-kamu>
```

Script ini mengecek 4 hal dan mencetak PASS/FAIL per cek:

| Cek | Harapan |
| --- | --- |
| `GET /` (halaman utama) | `200` |
| `GET /login` | `200` |
| `GET /dashboard` | `200` (redirect ke login dilakukan oleh JavaScript) |
| `GET /api/index` | `410` (backend lama sudah dimatikan) |

Kalau ada FAIL, script keluar dengan kode 1.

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
8. Buka **/petugas** — buat akun baru HANYA lewat Supabase Dashboard
   (Authentication → Users); akun baru muncul di daftar setelah dibuat,
   dan peran diubah lewat Table Editor → `profiles`.

## 7. Kalau ada yang gagal

| Gejala | Kemungkinan penyebab |
| --- | --- |
| Layar error setup "env var belum diisi" | `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` belum diset di Vercel, atau belum Redeploy setelah diset. |
| Login gagal "Invalid login credentials" | Email/kata sandi salah, atau akun belum dibuat di Authentication → Users, atau email belum dikonfirmasi (buat ulang dengan Auto Confirm User). |
| Login berhasil, lalu "Profil belum dibuat — hubungi admin" | Akun Auth ada tapi baris `profiles` belum ada — migrasi **0004** belum dijalankan (trigger pembuat profil), atau trigger gagal. Jalankan 0004 di SQL Editor, lalu buat ulang akunnya (atau insert profil manual dengan `id = auth.users.id`). |
| Foto gagal diunggah | Bucket `activity-documentation` belum dibuat / bukan private / kebijakan Storage belum ada (migrasi 0004 belum dijalankan). Periksa juga ukuran file (maks 10 MB, sudah dikompres otomatis). |
| Notifikasi pengingat tidak muncul | Memang nonaktif di v3.0 (lihat langkah 5). Notifikasi event tetap jalan. |
| `GET /api/index` bukan 410 | Deployment yang live masih dari sebelum v3.0. Pastikan push v3.0 sudah masuk `main` dan deployment terbaru READY. |

## 8. Keterbatasan (jujur)

- **Tidak ada server yang jalan terus**: tidak ada proses background,
  WebSocket, atau cron internal. Semua yang berkala butuh Supabase Edge
  Function / pg_cron (belum ada).
- **Semua query berjalan dari browser**: agregasi dashboard dihitung di
  klien (bukan di server). Untuk skala sekolah ini cukup; query dibatasi
  (laporan maks. 500/baris, top staf dari 5000 laporan terakhir).
- **Keamanan sepenuhnya di RLS**: bila kebijakan RLS dihapus/diubah
  sembarangan di Dashboard, data bisa terbuka. Jangan mengubah policy
  di `0004_supabase_only.sql` tanpa memahami dampaknya.
- **Pembuatan akun hanya lewat Dashboard**: aplikasi tidak bisa membuat
  akun (butuh Admin API / service_role key yang tidak boleh ada di
  browser).
