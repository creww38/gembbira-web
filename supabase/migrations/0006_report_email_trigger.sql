-- GEMBBIRA — migrasi 0006: kirim email ke super_admin saat laporan baru masuk
-- Jalankan di Supabase SQL Editor SETELAH 0001, 0002, 0003, 0004, 0005.
-- Aman dijalankan ulang: memakai CREATE OR REPLACE / DROP TRIGGER IF EXISTS.
--
-- Cara kerja:
--   Setiap INSERT di activity_reports memicu trigger ini, yang memanggil
--   Edge Function notify-report lewat pg_net (asinkron — request HTTP
--   dikirim di latar belakang, jadi laporan TETAP tersimpan walau email
--   gagal). Function itu yang mengambil detail laporan + daftar email
--   super_admin, lalu mengirim email lewat Resend.
--
-- Prasyarat (dilakukan sekali, di luar SQL ini):
--   1. Daftar Resend (resend.com) dengan email yang SAMA dengan email
--      super_admin, buat API key (Sending access).
--   2. Deploy function-nya dari laptop (Supabase CLI):
--        supabase link --project-ref hmvnzjofberlrnifjnfb
--        supabase secrets set RESEND_API_KEY=re_xxx
--        supabase functions deploy notify-report
--   3. Baru jalankan migrasi ini.
--
-- Tentang kunci di bawah: itu adalah anon key (kunci publik) proyek ini —
-- SAMA dengan yang ada di bundle frontend aplikasi, jadi bukan rahasia.
-- Dipakai sebagai Bearer token agar Edge Function (verify_jwt = true)
-- menerima panggilan trigger. Bila anon key berubah (regenerate), ganti
-- nilai di bawah dan jalankan ulang migrasi ini.
--
-- Catatan: jalankan migrasi ini SETELAH seed data. Bila dijalankan sebelum
-- seed, laporan contoh dari seed ikut memicu email.

create extension if not exists pg_net;

create or replace function public.notify_report_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  req_id bigint;
begin
  select net.http_post(
    url := 'https://hmvnzjofberlrnifjnfb.supabase.co/functions/v1/notify-report',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhtdm56am9mYmVybHJuaWZqbmZiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzNzk2MjUsImV4cCI6MjExMTk1NTYyNX0.YJbAppSIMSijwgleI2ZP1AhurgHHb1MoyZBTv1ur6VY'
    ),
    body := jsonb_build_object('report_id', new.id::text)
  ) into req_id;
  return new;
exception when others then
  -- Email gagal tidak boleh menggagalkan penyimpanan laporan.
  return new;
end;
$$;

drop trigger if exists on_report_created_notify on activity_reports;
create trigger on_report_created_notify
  after insert on activity_reports
  for each row execute function public.notify_report_created();
