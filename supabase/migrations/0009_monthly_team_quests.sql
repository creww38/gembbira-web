-- GEMBBIRA migrasi 0009 — quest bulanan tim + klaim hadiah TKK (v3.6).
-- JALANKAN DI SUPABASE SQL EDITOR setelah 0005, 0007, 0008.
--
-- 1. Tabel user_quest_claims: mencatat klaim hadiah quest per pengguna
--    per bulan (periode 'YYYY-MM' WIB). Satu pengguna hanya bisa mengklaim
--    satu quest sekali per bulan (primary key user_id, quest_key, period).
-- 2. Tim piket bisa saling melihat jadwal & laporan teman satu tim
--    (weekday yang sama, Senin–Kamis) supaya progres quest tim bisa
--    dihitung di aplikasi. Artinya: anggota tim dapat melihat laporan
--    anggota timnya (bukan laporan tim lain). Admin tetap melihat semua.
--    Fungsi pembantu memakai SECURITY DEFINER agar pengecekan tim tidak
--    terkena rekursi RLS pada tabel yang sama.

-- --- Tabel klaim quest ---
create table if not exists public.user_quest_claims (
  user_id uuid not null references public.profiles (id) on delete cascade,
  quest_key text not null,
  period text not null,
  reward text not null,
  claimed_at timestamptz not null default now(),
  primary key (user_id, quest_key, period)
);
alter table public.user_quest_claims enable row level security;

drop policy if exists "quest_claims_read_own_or_admin" on public.user_quest_claims;
create policy "quest_claims_read_own_or_admin" on public.user_quest_claims
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "quest_claims_insert_own" on public.user_quest_claims;
create policy "quest_claims_insert_own" on public.user_quest_claims
  for insert to authenticated with check (user_id = auth.uid());

-- --- Fungsi pembantu tim (SECURITY DEFINER: lewati RLS di dalamnya) ---
create or replace function public.my_team_weekdays()
returns integer[]
language sql stable security definer
set search_path = public
as $$
  select coalesce(array_agg(distinct weekday), '{}'::integer[])
  from public.activity_schedules
  where assigned_to = auth.uid() and weekday between 1 and 4;
$$;

create or replace function public.my_team_member_ids()
returns uuid[]
language sql stable security definer
set search_path = public
as $$
  select coalesce(array_agg(distinct assigned_to), '{}'::uuid[])
  from public.activity_schedules
  where weekday = any(public.my_team_weekdays()) and assigned_to is not null;
$$;

-- --- Kebijakan baca tim (OR dengan kebijakan lama: admin / milik sendiri) ---
drop policy if exists "schedules_read_team" on activity_schedules;
create policy "schedules_read_team" on activity_schedules
  for select to authenticated using (weekday = any(public.my_team_weekdays()));

drop policy if exists "reports_read_team" on activity_reports;
create policy "reports_read_team" on activity_reports
  for select to authenticated using (user_id = any(public.my_team_member_ids()));
