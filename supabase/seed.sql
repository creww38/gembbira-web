-- GEMBBIRA v2 — data awal (jalankan setelah 0001_init.sql dan 0002_api.sql).
-- Hanya data referensi (kandang & lahan). Pengguna dibuat lewat Supabase Auth
-- + API POST /api/v1/users (super_admin), JANGAN sisipkan profil palsu di sini:
-- profiles.id harus sama dengan auth.users.id pengguna asli.
-- Jadwal dan laporan dibuat lewat aplikasi setelah pengguna ada.
insert into coops (id, name, description) values
  ('11111111-1111-1111-1111-1111111111a1','Kandang A','Ayam petelur, 120 ekor'),
  ('11111111-1111-1111-1111-1111111111a2','Kandang B','Ayam petelur, 95 ekor'),
  ('11111111-1111-1111-1111-1111111111a3','Kandang C','Ayam pedaging, 150 ekor')
on conflict (id) do nothing;
insert into farm_plots (id, name, description, plant_type) values
  ('22222222-2222-2222-2222-2222222222b1','Lahan Sayur','Bedeng sayur daun','Sawi & Bayam'),
  ('22222222-2222-2222-2222-2222222222b2','Kebun Cabai','Cabai rawit dan cabai merah','Cabai'),
  ('22222222-2222-2222-2222-2222222222b3','Taman Herbal','Tanaman obat keluarga','Jahe & Kunyit')
on conflict (id) do nothing;
