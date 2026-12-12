-- GEMBBIRA v3.16 — jumlah helai daun pada pengukuran pertumbuhan.
-- Jalankan SETELAH 0011 di Supabase SQL Editor.
-- Prasyarat aplikasi: kode v3.16 (commit yang menyertakan migrasi ini).
--
-- activity_reports.leaf_count : jumlah helai daun yang sudah tumbuh,
-- diisi pada laporan Ukur Pertumbuhan (growth_measurement) bersama
-- tinggi tanaman (quantity, cm). Null untuk jenis tugas lain.
-- ---------------------------------------------------------------------------

alter table public.activity_reports add column if not exists leaf_count integer;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'activity_reports_leaf_count_check') then
    alter table public.activity_reports
      add constraint activity_reports_leaf_count_check
      check (leaf_count is null or leaf_count >= 0);
  end if;
end $$;
