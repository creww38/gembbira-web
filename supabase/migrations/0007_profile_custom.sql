-- GEMBBIRA v3.2 — kustomisasi profil (foto profil, tema) + pencapaian & quest.
-- Jalankan SETELAH 0001–0006 di Supabase SQL Editor.
-- Prasyarat aplikasi: kode v3.2 (commit yang menyertakan migrasi ini).
--
-- 1) profiles: kolom avatar_url (URL publik foto profil) + theme.
--    RLS profiles_update_self (0004) hanya mengunci role & is_active,
--    jadi avatar_url/theme boleh diubah pengguna sendiri.
-- 2) user_achievements: lencana yang sudah diraih (sekali per kunci).
-- 3) bucket PUBLIC 'avatars': foto profil dibaca publik (header, profil),
--    tulis hanya ke folder milik sendiri (<user_id>/avatar.jpg).
-- ---------------------------------------------------------------------------

-- profiles.avatar_url + theme
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists theme text not null default 'hutan';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_theme_check') then
    alter table public.profiles
      add constraint profiles_theme_check check (theme in ('hutan', 'laut', 'senja', 'anggur'));
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- user_achievements — lencana yang sudah diraih pengguna.
-- Kunci lencana didefinisikan di aplikasi (lib/quests.ts); server hanya
-- menyimpan (user_id, achievement_key, earned_at). Idempotent: PK gabungan.
-- ---------------------------------------------------------------------------
create table if not exists public.user_achievements (
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_key text not null,
  earned_at timestamptz not null default now(),
  primary key (user_id, achievement_key)
);
alter table public.user_achievements enable row level security;
drop policy if exists "achievements_read_own_or_admin" on public.user_achievements;
create policy "achievements_read_own_or_admin" on public.user_achievements
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "achievements_insert_own" on public.user_achievements;
create policy "achievements_insert_own" on public.user_achievements
  for insert to authenticated
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Storage: bucket PUBLIC 'avatars'.
-- Path avatar di aplikasi: <user_id>/avatar.jpg — segmen pertama path
-- SELALU user_id pemiliknya, jadi kebijakan bisa mengandalkan itu.
-- Bucket dibuat di sini (insert ke storage.buckets) supaya tidak perlu
-- dibuat manual di Dashboard.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = true;

drop policy if exists "avatars_upload_own" on storage.objects;
create policy "avatars_upload_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and split_part(name, '/', 1) = auth.uid()::text);
drop policy if exists "avatars_read_public" on storage.objects;
create policy "avatars_read_public" on storage.objects for select to authenticated
  using (bucket_id = 'avatars');
drop policy if exists "avatars_update_own" on storage.objects;
create policy "avatars_update_own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and split_part(name, '/', 1) = auth.uid()::text);
drop policy if exists "avatars_delete_own" on storage.objects;
create policy "avatars_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and split_part(name, '/', 1) = auth.uid()::text);
