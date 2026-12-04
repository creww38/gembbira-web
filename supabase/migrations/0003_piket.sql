-- GEMBBIRA — migrasi piket v2.1 (MA & MTs TARBIYATUSSHIBYAN)
-- Jalankan SETELAH 0001_init.sql dan 0002_api.sql.
-- Catatan: perintah ALTER TYPE ... ADD VALUE tidak boleh berada di dalam
-- blok transaksi. Supabase SQL Editor menjalankan tiap pernyataan secara
-- terpisah, jadi aman; bila dijalankan lewat psql, jangan bungkus file ini
-- dalam BEGIN/COMMIT.

-- 1. Perluas enum activity_type dari 2 menjadi 6 tugas rutin piket.
alter type activity_type add value if not exists 'cleaning';
alter type activity_type add value if not exists 'egg_count';
alter type activity_type add value if not exists 'weeding';
alter type activity_type add value if not exists 'pest_monitoring';

-- 2. Jadwal piket mingguan: hari (1 = Senin .. 7 = Minggu, ISO) dan catatan.
--    weekday NULL = jadwal berlaku setiap hari (perilaku lama).
--    notes dipakai untuk "Piket Senin — ..." dan "PJ: ..." serta catatan
--    grup Pramuka Jumat/Sabtu yang namanya belum ada di dokumen.
alter table activity_schedules
  add column if not exists weekday smallint check (weekday is null or (weekday between 1 and 7));
alter table activity_schedules
  add column if not exists notes text not null default '';

create index if not exists idx_schedules_weekday
  on activity_schedules(weekday, scheduled_time);
