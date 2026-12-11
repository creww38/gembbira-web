-- ============================================================================
-- GEMBBIRA — Hapus DATA TEST (laporan percobaan) agar database bersih.
-- !!!!! PERHATIAN: TIDAK BISA DIBATALKAN !!!!!
-- Jalankan SATU KALI di Supabase SQL Editor, lalu periksa hasilnya.
-- BUKAN migrasi — jangan taruh file ini di supabase/migrations/ dan
-- jangan jalankan lewat `supabase db push`.
--
-- CATATAN: file foto di Storage TIDAK BISA dihapus lewat SQL (Supabase
-- memblokir DELETE langsung ke storage.objects — error 42501). Hapus
-- file fotonya lewat Dashboard → Storage → bucket
-- "activity-documentation" → pilih semua file → Delete. Baris foto di
-- database tetap dihapus script ini, jadi file yang tersisa tidak lagi
-- terhubung ke laporan apa pun.
--
-- CATATAN: tabel user_achievements baru ada SETELAH migrasi 0007 jalan.
-- Supaya script ini tetap jalan walau 0007 belum dijalankan, hapusan
-- lencana dibungkus pengecekan IF EXISTS di bawah — tidak perlu urutan khusus.
-- ============================================================================
-- YANG DIHAPUS (semua data hasil uji coba):
--   activity_verifications  — persetujuan/penolakan laporan test
--   activity_photos         — baris foto laporan test
--   activity_reports        — semua laporan test (6 tugas piket)
--   notifications           — semua notifikasi (laporan masuk, verifikasi, login)
--   activity_logs           — semua log aktivitas
--   user_achievements       — semua lencana (dihitung dari laporan test)
--
-- YANG TETAP (TIDAK DIHAPUS):
--   profiles                — semua akun (super admin, admin, 40 siswa)
--   activity_schedules      — jadwal piket 84 baris (40 siswa + Pramuka)
--   coops, farm_plots       — kandang & lahan
--   Storage bucket avatars  — foto profil pengguna
--   File foto di bucket activity-documentation — hapus manual lewat
--   Dashboard → Storage (lihat catatan di atas)
-- ============================================================================

begin;

delete from activity_verifications;
delete from activity_photos;
delete from activity_reports;
delete from notifications;
delete from activity_logs;
-- user_achievements hanya ada bila migrasi 0007 sudah jalan — hapus
-- bersyarat supaya script tidak gagal bila 0007 belum dijalankan.
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'user_achievements') then
    delete from user_achievements;
  end if;
end $$;

commit;

-- Verifikasi setelah jalan (harus 0 semua; baris achievements hanya
-- bila migrasi 0007 sudah jalan, kalau belum lewati baris terakhir):
-- select 'reports' as tabel, count(*) from activity_reports
-- union all select 'photos', count(*) from activity_photos
-- union all select 'verifications', count(*) from activity_verifications
-- union all select 'notifications', count(*) from notifications
-- union all select 'logs', count(*) from activity_logs
-- union all select 'achievements', count(*) from user_achievements;
