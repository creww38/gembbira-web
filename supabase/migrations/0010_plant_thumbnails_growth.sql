-- GEMBBIRA v3.12 — thumbnail lahan tanaman + pengukuran pertumbuhan.
-- Jalankan SETELAH 0001–0009 di Supabase SQL Editor.
-- Prasyarat aplikasi: kode v3.12 (commit yang menyertakan migrasi ini).
--
-- 1) Jenis tugas baru 'growth_measurement' (Ukur Pertumbuhan, satuan cm).
-- 2) farm_plots.thumbnail_url — foto lahan agar siswa mengenali area yang
--    baru disiram / dibersihkan rumputnya (lahan/sawah ada banyak).
-- 3) Bucket PUBLIC 'plot-photos': foto lahan dibaca publik (thumbnail di
--    form lapor), tulis hanya admin/super admin.
--    Path foto di aplikasi: <plot_id>/thumbnail.jpg
-- ---------------------------------------------------------------------------

-- 1) Jenis tugas baru: ukur pertumbuhan tanaman (tinggi dalam cm).
alter type activity_type add value if not exists 'growth_measurement';

-- 2) Kolom thumbnail lahan.
alter table public.farm_plots add column if not exists thumbnail_url text;

-- 3) Storage: bucket PUBLIC 'plot-photos'.
insert into storage.buckets (id, name, public)
values ('plot-photos', 'plot-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "plot_photos_read_public" on storage.objects;
create policy "plot_photos_read_public" on storage.objects for select to authenticated
  using (bucket_id = 'plot-photos');

drop policy if exists "plot_photos_upload_admin" on storage.objects;
create policy "plot_photos_upload_admin" on storage.objects for insert to authenticated
  with check (bucket_id = 'plot-photos' and public.is_admin());

drop policy if exists "plot_photos_update_admin" on storage.objects;
create policy "plot_photos_update_admin" on storage.objects for update to authenticated
  using (bucket_id = 'plot-photos' and public.is_admin())
  with check (bucket_id = 'plot-photos' and public.is_admin());

drop policy if exists "plot_photos_delete_admin" on storage.objects;
create policy "plot_photos_delete_admin" on storage.objects for delete to authenticated
  using (bucket_id = 'plot-photos' and public.is_admin());
