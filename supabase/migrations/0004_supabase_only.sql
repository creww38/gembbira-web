-- GEMBBIRA — migrasi Supabase-only v3.0
-- Jalankan di Supabase SQL Editor SETELAH 0001_init.sql, 0002_api.sql,
-- dan 0003_piket.sql (berurutan). Aman dijalankan ulang: semua pernyataan
-- memakai IF EXISTS / CREATE OR REPLACE / DROP POLICY IF EXISTS.
--
-- Yang berubah di v3.0:
--  1. Backend Express DIHAPUS. Frontend memanggil Supabase langsung
--     (PostgREST + Auth + Storage) — jadi Row Level Security (RLS) di
--     bawah ini adalah SATU-SATUNYA penjaga keamanan data.
--  2. Trigger handle_new_user(): setiap akun baru yang dibuat di
--     Authentication > Users otomatis mendapat baris profiles
--     (role 'petugas', is_active true). Profil yang SUDAH ADA — termasuk
--     super_admin yang dibuat manual — TIDAK tersentuh trigger ini.
--  3. Kebijakan storage untuk bucket PRIVATE 'activity-documentation':
--     upload hanya ke path berawalan user_id sendiri; baca hanya pemilik
--     atau admin. Bucketnya sendiri harus sudah dibuat di Dashboard >
--     Storage (dibuat sekali saat setup awal).
--  4. Notifikasi pengingat jadwal berbasis cron (check-schedules)
--     NONAKTIF di v3.0 sampai ada Supabase Edge Function. Notifikasi event
--     (laporan masuk, laporan disetujui/ditolak) tetap jalan karena
--     dibuat langsung oleh aplikasi saat aksi terjadi.

-- ---------------------------------------------------------------------------
-- Helper tambahan (0001 sudah punya current_role() dan is_admin()).
-- ---------------------------------------------------------------------------
create or replace function public.is_super_admin() returns boolean language sql stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'super_admin');
$$;

-- Role / status aktif sebuah profil (dipakai policy agar pengguna tidak bisa
-- menaikkan role atau mengaktifkan diri sendiri lewat update).
create or replace function public.profile_role(p_id uuid) returns text language sql stable as $$
  select role::text from public.profiles where id = p_id;
$$;
create or replace function public.profile_is_active(p_id uuid) returns boolean language sql stable as $$
  select is_active from public.profiles where id = p_id;
$$;

-- ---------------------------------------------------------------------------
-- Trigger: profil otomatis untuk pengguna Auth yang baru dibuat.
-- SECURITY DEFINER agar insert melewati RLS; ON CONFLICT DO NOTHING agar
-- pembuatan akun tidak pernah gagal hanya karena profilnya sudah ada
-- (mis. dibuat manual sebelumnya atau email dipakai ulang).
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role, is_active)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(new.email, '@', 1)),
    new.email,
    'petugas',
    true
  )
  on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- RLS: profiles
--  - baca: semua pengguna login (dibutuhkan untuk nama petugas/verifikator).
--  - insert: baris sendiri (cadangan bila trigger terlewat).
--  - update diri sendiri: hanya full_name; role & is_active tidak boleh berubah.
--  - update oleh admin: hanya baris petugas, tanpa mengubah role.
--  - kelola penuh: hanya super_admin.
-- ---------------------------------------------------------------------------
drop policy if exists "profiles_read" on profiles;
create policy "profiles_read" on profiles for select to authenticated using (true);
drop policy if exists "profiles_insert_self" on profiles;
create policy "profiles_insert_self" on profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "profiles_update_self" on profiles;
create policy "profiles_update_self" on profiles for update to authenticated
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role::text = public.profile_role(id)
    and is_active = public.profile_is_active(id)
  );
drop policy if exists "profiles_update_admin" on profiles;
create policy "profiles_update_admin" on profiles for update to authenticated
  using (public.is_admin() and role = 'petugas')
  with check (role = 'petugas');
drop policy if exists "profiles_manage_super" on profiles;
create policy "profiles_manage_super" on profiles for all to authenticated using (public.current_role() = 'super_admin');

-- ---------------------------------------------------------------------------
-- RLS: coops / farm_plots — baca semua yang login, tulis hanya admin.
-- ---------------------------------------------------------------------------
drop policy if exists "coops_read" on coops;
create policy "coops_read" on coops for select to authenticated using (true);
drop policy if exists "coops_manage" on coops;
create policy "coops_manage" on coops for all to authenticated using (public.is_admin());
drop policy if exists "plots_read" on farm_plots;
create policy "plots_read" on farm_plots for select to authenticated using (true);
drop policy if exists "plots_manage" on farm_plots;
create policy "plots_manage" on farm_plots for all to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- RLS: activity_schedules — petugas hanya melihat jadwalnya sendiri;
-- admin melihat semua + CRUD.
-- ---------------------------------------------------------------------------
drop policy if exists "schedules_read" on activity_schedules;
create policy "schedules_read" on activity_schedules for select to authenticated using (public.is_admin() or assigned_to = auth.uid());
drop policy if exists "schedules_manage" on activity_schedules;
create policy "schedules_manage" on activity_schedules for all to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- RLS: activity_reports
--  - baca: admin semua, petugas hanya miliknya.
--  - insert: hanya laporan sendiri dengan status awal pending_verification.
--    (Resubmission = laporan BARU dengan resubmission_of menunjuk laporan
--    lama yang ditolak; riwayat laporan lama tetap tersimpan.)
--  - update oleh admin: untuk verifikasi (ubah status).
--  - update oleh petugas: hanya laporan MILIKNYA yang berstatus rejected,
--    dan status akhirnya hanya boleh tetap rejected atau pending_verification
--    (mengajukan ulang tanpa mengubah status verifikasi sendiri).
--  - delete: hanya admin.
-- ---------------------------------------------------------------------------
drop policy if exists "reports_read" on activity_reports;
create policy "reports_read" on activity_reports for select to authenticated using (public.is_admin() or user_id = auth.uid());
drop policy if exists "reports_insert_own" on activity_reports;
create policy "reports_insert_own" on activity_reports for insert to authenticated with check (user_id = auth.uid() and status = 'pending_verification');
drop policy if exists "reports_update_admin" on activity_reports;
create policy "reports_update_admin" on activity_reports for update to authenticated using (public.is_admin());
drop policy if exists "reports_update_own_rejected" on activity_reports;
create policy "reports_update_own_rejected" on activity_reports for update to authenticated
  using (user_id = auth.uid() and status = 'rejected')
  with check (user_id = auth.uid() and status in ('rejected', 'pending_verification'));
drop policy if exists "reports_delete_admin" on activity_reports;
create policy "reports_delete_admin" on activity_reports for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- RLS: activity_photos — mengikuti laporan induknya.
--  - baca: admin atau pemilik laporan.
--  - insert: pemilik laporan, atau admin.
-- ---------------------------------------------------------------------------
drop policy if exists "photos_read" on activity_photos;
create policy "photos_read" on activity_photos for select to authenticated using (exists (select 1 from activity_reports r where r.id = report_id and (public.is_admin() or r.user_id = auth.uid())));
drop policy if exists "photos_insert_own" on activity_photos;
create policy "photos_insert_own" on activity_photos for insert to authenticated with check (public.is_admin() or exists (select 1 from activity_reports r where r.id = report_id and r.user_id = auth.uid()));

-- ---------------------------------------------------------------------------
-- RLS: activity_verifications — hanya admin/super_admin yang boleh membuat;
-- petugas membaca verifikasi laporannya sendiri.
-- ---------------------------------------------------------------------------
drop policy if exists "verifications_read" on activity_verifications;
create policy "verifications_read" on activity_verifications for select to authenticated using (public.is_admin() or exists (select 1 from activity_reports r where r.id = report_id and r.user_id = auth.uid()));
drop policy if exists "verifications_insert_admin" on activity_verifications;
create policy "verifications_insert_admin" on activity_verifications for insert to authenticated with check (public.is_admin() and verifier_id = auth.uid());

-- ---------------------------------------------------------------------------
-- RLS: notifications
--  - baca & update (tandai dibaca): hanya pemiliknya.
--  - insert: admin (memberi tahu reporter saat verifikasi) ATAU siapa pun
--    yang memberi tahu admin/super_admin (laporan baru masuk).
-- ---------------------------------------------------------------------------
drop policy if exists "notifications_own" on notifications;
create policy "notifications_own" on notifications for select to authenticated using (user_id = auth.uid());
drop policy if exists "notifications_insert" on notifications;
create policy "notifications_insert" on notifications for insert to authenticated with check (
  public.is_admin()
  or exists (select 1 from public.profiles where id = notifications.user_id and role in ('admin', 'super_admin'))
);
drop policy if exists "notifications_update_own" on notifications;
create policy "notifications_update_own" on notifications for update to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- RLS: activity_logs — baca oleh admin; insert oleh siapa pun yang login.
-- ---------------------------------------------------------------------------
drop policy if exists "logs_read_admin" on activity_logs;
create policy "logs_read_admin" on activity_logs for select to authenticated using (public.is_admin());
drop policy if exists "logs_insert" on activity_logs;
create policy "logs_insert" on activity_logs for insert to authenticated with check (true);

-- ---------------------------------------------------------------------------
-- Storage: bucket PRIVATE 'activity-documentation'.
-- Path foto di aplikasi: <user_id>/<report_id>/<uuid>.jpg — segmen pertama
-- path SELALU user_id pemiliknya, jadi kebijakan bisa mengandalkan itu.
-- (Bucket harus sudah ada; kebijakan ini hanya mengatur akses objeknya.)
-- ---------------------------------------------------------------------------
drop policy if exists "photos_upload_own" on storage.objects;
create policy "photos_upload_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'activity-documentation' and split_part(name, '/', 1) = auth.uid()::text);
drop policy if exists "photos_read_own_or_admin" on storage.objects;
create policy "photos_read_own_or_admin" on storage.objects for select to authenticated
  using (bucket_id = 'activity-documentation' and (split_part(name, '/', 1) = auth.uid()::text or public.is_admin()));
drop policy if exists "photos_update_own_or_admin" on storage.objects;
create policy "photos_update_own_or_admin" on storage.objects for update to authenticated
  using (bucket_id = 'activity-documentation' and (split_part(name, '/', 1) = auth.uid()::text or public.is_admin()));
drop policy if exists "photos_delete_own_or_admin" on storage.objects;
create policy "photos_delete_own_or_admin" on storage.objects for delete to authenticated
  using (bucket_id = 'activity-documentation' and (split_part(name, '/', 1) = auth.uid()::text or public.is_admin()));
