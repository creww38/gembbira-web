# Edge Function `notify-report` — email laporan baru ke super_admin

Setiap laporan baru yang masuk ke `activity_reports` memicu trigger database
(migrasi `0006_report_email_trigger.sql`), yang memanggil function ini. Function
mengambil detail laporan + semua email super_admin yang aktif, lalu mengirim
email lewat **Resend**.

## Sekali setup (di laptop)

### 1. Daftar Resend

- Buka https://resend.com, daftar dengan **email yang sama dengan email super_admin** (`creww810@gmail.com`).
  Alasannya: pengirim yang dipakai adalah `onboarding@resend.dev` (bawaan Resend,
  tanpa verifikasi domain). Di paket gratis, pengirim itu hanya boleh mengirim
  ke alamat email pemilik akun Resend. Bila nanti mau mengirim ke alamat lain,
  verifikasi domain sendiri di Resend dan ganti `FROM` di `index.ts`.
- Buat API key: Resend Dashboard → **API Keys** → **Create API Key** (permission
  **Sending access**). Salin key-nya (`re_...`).

### 2. Install Supabase CLI lalu deploy

```bash
npm install -g supabase
supabase login
supabase link --project-ref hmvnzjofberlrnifjnfb
supabase secrets set RESEND_API_KEY=re_xxx
supabase functions deploy notify-report
```

`SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` sudah tersedia otomatis di
Edge Function — tidak perlu di-set manual.

### 3. Jalankan migrasi 0006

Di Supabase Dashboard → SQL Editor, jalankan
`supabase/migrations/0006_report_email_trigger.sql` (setelah 0001–0005).

## Tes

1. Login sebagai petugas/admin, kirim satu laporan (dengan foto).
2. Cek Gmail super_admin (`creww810@gmail.com`): subjek
   "Laporan baru menunggu verifikasi — …".
3. Bila email tidak sampai, cek log: Supabase Dashboard → **Edge Functions** →
   **notify-report** → **Logs**, dan Resend Dashboard → **Emails**.

## Catatan

- Paket gratis Resend: 100 email/hari — cukup untuk laporan piket harian.
- Trigger memakai `pg_net` (asinkron): laporan tetap tersimpan walau email gagal.
- Function hanya mengirim untuk laporan `pending_verification` dan hanya ke
  super_admin yang `is_active = true`.
