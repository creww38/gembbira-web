-- GEMBBIRA — migrasi API v2
-- Menambah kolom yang dibutuhkan backend Express (feed_type, plant_type,
-- exif_taken_at, is_active, resubmission_of) + indeks pendukung.
-- Jalankan setelah 0001_init.sql. Aman dijalankan ulang (IF NOT EXISTS / guard DO).

-- activity_reports: jenis pakan & jenis tanaman per laporan, dan rujukan
-- laporan yang diajukan ulang (resubmission) setelah ditolak.
alter table activity_reports
  add column if not exists feed_type text not null default '';
alter table activity_reports
  add column if not exists plant_type text not null default '';
alter table activity_reports
  add column if not exists resubmission_of uuid references activity_reports(id) on delete set null;

-- activity_photos: waktu pengambilan foto dari EXIF (diisi client/backend saat upload).
alter table activity_photos
  add column if not exists exif_taken_at timestamptz;

-- profiles: penonaktifan akun tanpa menghapus pengguna.
alter table profiles
  add column if not exists is_active boolean not null default true;

create index if not exists idx_reports_submitted
  on activity_reports(submitted_at desc);
create index if not exists idx_notifications_user_read
  on notifications(user_id, is_read, created_at desc);
