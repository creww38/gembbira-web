-- GEMBBIRA — migrasi awal (Supabase PostgreSQL)
-- Jalankan di Supabase SQL Editor. Bucket `activity-documentation` dibuat
-- terpisah di Dashboard Storage sebagai PRIVATE bucket; foto diakses lewat
-- signed URL (lihat lib/supabase.ts). JANGAN pernah memakai service_role key di client.
create extension if not exists "pgcrypto";

do $$ begin
  create type user_role as enum ('super_admin','admin','petugas');
exception when duplicate_object then null; end $$;
do $$ begin
  create type activity_type as enum ('feeding','watering');
exception when duplicate_object then null; end $$;
do $$ begin
  create type report_status as enum ('scheduled','completed','pending_verification','approved','rejected','overdue');
exception when duplicate_object then null; end $$;
do $$ begin
  create type verification_status as enum ('approved','rejected');
exception when duplicate_object then null; end $$;

create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  full_name text not null, email text not null unique, role user_role not null default 'petugas',
  created_at timestamptz not null default now()
);
create table if not exists coops (
  id uuid primary key default gen_random_uuid(),
  name text not null, description text not null default '', created_at timestamptz not null default now()
);
create table if not exists farm_plots (
  id uuid primary key default gen_random_uuid(),
  name text not null, description text not null default '', plant_type text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists activity_schedules (
  id uuid primary key default gen_random_uuid(),
  activity_type activity_type not null, target_id uuid not null, assigned_to uuid references profiles(id) on delete set null,
  scheduled_time time not null, recurrence text not null default 'harian' check (recurrence in ('harian','mingguan','sekali')),
  is_active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists activity_reports (
  id uuid primary key default gen_random_uuid(),
  schedule_id uuid references activity_schedules(id) on delete set null,
  activity_type activity_type not null, target_id uuid not null, user_id uuid not null references profiles(id) on delete cascade,
  quantity numeric, unit text not null default '', notes text not null default '',
  performed_at timestamptz not null, submitted_at timestamptz not null default now(),
  status report_status not null default 'pending_verification', created_at timestamptz not null default now(),
  constraint quantity_positive check (quantity is null or quantity > 0)
);
create table if not exists activity_photos (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references activity_reports(id) on delete cascade,
  storage_path text not null, original_filename text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists activity_verifications (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references activity_reports(id) on delete cascade,
  verifier_id uuid not null references profiles(id) on delete cascade,
  status verification_status not null, notes text not null default '',
  verified_at timestamptz not null default now()
);
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null, message text not null default '', is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete set null,
  action text not null, description text not null default '', created_at timestamptz not null default now()
);

create index if not exists idx_reports_user on activity_reports(user_id);
create index if not exists idx_reports_type_time on activity_reports(activity_type, performed_at desc);
create index if not exists idx_reports_status on activity_reports(status);
create index if not exists idx_photos_report on activity_photos(report_id);
create index if not exists idx_schedules_assigned on activity_schedules(assigned_to);
create index if not exists idx_verifications_report on activity_verifications(report_id);
create index if not exists idx_notifications_user on notifications(user_id, is_read);

alter table profiles enable row level security;
alter table coops enable row level security;
alter table farm_plots enable row level security;
alter table activity_schedules enable row level security;
alter table activity_reports enable row level security;
alter table activity_photos enable row level security;
alter table activity_verifications enable row level security;
alter table notifications enable row level security;
alter table activity_logs enable row level security;

-- Helper: role pengguna yang sedang login (dibaca dari tabel profiles).
create or replace function public.current_role() returns text language sql stable as $$
  select role::text from public.profiles where id = auth.uid();
$$;
create or replace function public.is_admin() returns boolean language sql stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin','super_admin'));
$$;

-- profiles: semua pengguna terautentikasi bisa membaca; hanya super_admin yang mengelola.
drop policy if exists "profiles_read" on profiles; create policy "profiles_read" on profiles for select to authenticated using (true);
drop policy if exists "profiles_insert_self" on profiles; create policy "profiles_insert_self" on profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "profiles_manage_super" on profiles; create policy "profiles_manage_super" on profiles for all to authenticated using (public.current_role() = 'super_admin');

-- coops / farm_plots: baca semua, kelola oleh admin.
drop policy if exists "coops_read" on coops; create policy "coops_read" on coops for select to authenticated using (true);
drop policy if exists "coops_manage" on coops; create policy "coops_manage" on coops for all to authenticated using (public.is_admin());
drop policy if exists "plots_read" on farm_plots; create policy "plots_read" on farm_plots for select to authenticated using (true);
drop policy if exists "plots_manage" on farm_plots; create policy "plots_manage" on farm_plots for all to authenticated using (public.is_admin());

-- schedules: petugas hanya melihat jadwalnya sendiri; admin mengelola.
drop policy if exists "schedules_read" on activity_schedules; create policy "schedules_read" on activity_schedules for select to authenticated using (public.is_admin() or assigned_to = auth.uid());
drop policy if exists "schedules_manage" on activity_schedules; create policy "schedules_manage" on activity_schedules for all to authenticated using (public.is_admin());

-- reports: petugas hanya melihat/membuat laporan miliknya sendiri; admin melihat semua.
-- Petugas TIDAK boleh mengubah status verifikasi: update dibatasi hanya untuk admin,
-- dan insert memaksa user_id = auth.uid() serta status awal pending_verification.
drop policy if exists "reports_read" on activity_reports; create policy "reports_read" on activity_reports for select to authenticated using (public.is_admin() or user_id = auth.uid());
drop policy if exists "reports_insert_own" on activity_reports; create policy "reports_insert_own" on activity_reports for insert to authenticated with check (user_id = auth.uid() and status = 'pending_verification');
drop policy if exists "reports_update_admin" on activity_reports; create policy "reports_update_admin" on activity_reports for update to authenticated using (public.is_admin());
drop policy if exists "reports_delete_admin" on activity_reports; create policy "reports_delete_admin" on activity_reports for delete to authenticated using (public.is_admin());

-- photos: mengikuti laporan induknya (petugas hanya foto laporannya sendiri).
drop policy if exists "photos_read" on activity_photos; create policy "photos_read" on activity_photos for select to authenticated using (exists (select 1 from activity_reports r where r.id = report_id and (public.is_admin() or r.user_id = auth.uid())));
drop policy if exists "photos_insert_own" on activity_photos; create policy "photos_insert_own" on activity_photos for insert to authenticated with check (exists (select 1 from activity_reports r where r.id = report_id and r.user_id = auth.uid()));

-- verifications: hanya admin/super_admin yang boleh membuat; petugas membaca verifikasi laporannya.
drop policy if exists "verifications_read" on activity_verifications; create policy "verifications_read" on activity_verifications for select to authenticated using (public.is_admin() or exists (select 1 from activity_reports r where r.id = report_id and r.user_id = auth.uid()));
drop policy if exists "verifications_insert_admin" on activity_verifications; create policy "verifications_insert_admin" on activity_verifications for insert to authenticated with check (public.is_admin() and verifier_id = auth.uid());

-- notifications: hanya untuk pemiliknya.
drop policy if exists "notifications_own" on notifications; create policy "notifications_own" on notifications for select to authenticated using (user_id = auth.uid());
drop policy if exists "notifications_update_own" on notifications; create policy "notifications_update_own" on notifications for update to authenticated using (user_id = auth.uid());

-- logs: baca oleh admin; insert oleh siapa pun yang terautentikasi (server mencatat aksi).
drop policy if exists "logs_read_admin" on activity_logs; create policy "logs_read_admin" on activity_logs for select to authenticated using (public.is_admin());
drop policy if exists "logs_insert" on activity_logs; create policy "logs_insert" on activity_logs for insert to authenticated with check (true);

-- Storage: bucket `activity-documentation` (PRIVATE) harus dibuat di Dashboard > Storage.
-- Kebijakan storage (jalankan setelah bucket dibuat):
--   create policy "photos_read_own" on storage.objects for select to authenticated
--     using (bucket_id = 'activity-documentation');
--   create policy "photos_upload_own" on storage.objects for insert to authenticated
--     with check (bucket_id = 'activity-documentation');
-- Akses foto di aplikasi memakai signed URL (createSignedUrl), bukan URL publik.
