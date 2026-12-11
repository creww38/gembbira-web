-- GEMBBIRA v3.13 — hitung mundur masa panen per lahan.
-- Jalankan SETELAH 0010 di Supabase SQL Editor.
-- Prasyarat aplikasi: kode v3.13 (commit yang menyertakan migrasi ini).
--
-- farm_plots.planted_at   : tanggal tanam (diisi admin di Pengaturan).
-- farm_plots.harvest_days : umur panen dalam hari sejak tanam
--                           (cth: kangkung ±25, bayam ±30, tomat ±70,
--                            cabai ±90, padi ±110).
-- Tanggal panen & hitung mundur dihitung di aplikasi:
--   panen = planted_at + harvest_days.
-- ---------------------------------------------------------------------------

alter table public.farm_plots add column if not exists planted_at date;
alter table public.farm_plots add column if not exists harvest_days integer;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'farm_plots_harvest_days_check') then
    alter table public.farm_plots
      add constraint farm_plots_harvest_days_check
      check (harvest_days is null or (harvest_days > 0 and harvest_days <= 730));
  end if;
end $$;
