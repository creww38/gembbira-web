-- GEMBBIRA — seed jadwal piket MA & MTs TARBIYATUSSHIBYAN
-- Sumber: JADWAL_PIKET_PEMELIHARAAN_AYAM_DAN_TANAMAN_HOLTIKU.docx
-- (40 siswa Senin–Kamis + Pramuka MTs YATASHI Jumat–Sabtu).
--
-- PENTING — BACA SEBELUM MENJALANKAN:
-- 1. Jalankan SETELAH supabase/seed.sql dan migrasi 0001, 0002, 0003.
-- 2. profile_id di bawah ini adalah UUID DETERMINISTIK (uuid v5 dari nama
--    siswa) — BUKAN akun Supabase Auth sungguhan. Saat akun Auth tiap
--    siswa dibuat (Dashboard > Authentication atau POST /api/v1/users),
--    GANTI profile_id di tabel profiles DAN assigned_to di activity_schedules
--    dengan auth.users.id yang asli. Jangan memakai UUID ini untuk login.
-- 3. email_placeholder adalah email TEMPAT (piket.gembbira.local) karena
--    dokumen tidak mencantumkan email. Ganti dengan email asli siswa.
-- 4. Waktu 07:00 / 15:00 WIB adalah WAKTU DEFAULT — dokumen TIDAK
--    mencantumkan jam. Ubah lewat halaman Jadwal (admin) bila jam aslinya beda.
-- 5. Jumat & Sabtu: ANGGOTA PRAMUKA MTs YATASHI — dokumen tidak mencantumkan
--    nama anggota. Jadwal grup dibuat tanpa assigned_to; isi nama anggota
--    dulu, baru buat akun + jadwal per siswa.
-- Aman dijalankan ulang: semua insert memakai ON CONFLICT DO NOTHING.

-- 40 siswa piket sebagai profiles (role petugas).
insert into profiles (id, full_name, email, role, is_active) values
  ('b190fa58-af7e-5873-83e2-7e05b49089ab', 'YUDHA ARDIANSYAH', 'yudha-ardiansyah@piket.gembbira.local', 'petugas', true),
  ('93c4a971-d43f-5747-8283-45a651b564fa', 'M RAISHA PUTRA FEBIAN', 'm-raisha-putra-febian@piket.gembbira.local', 'petugas', true),
  ('f3835f92-835a-5c1c-8a2a-f1abe155303f', 'ZAINI MIFTAH', 'zaini-miftah@piket.gembbira.local', 'petugas', true),
  ('74677989-c35b-512d-8ccd-a3756a11aa8e', 'ADILLA RASYIDA', 'adilla-rasyida@piket.gembbira.local', 'petugas', true),
  ('2424111f-c696-5d6d-914e-112812f02dca', 'ADIVA FIRZANA SUDIHARTO', 'adiva-firzana-sudiharto@piket.gembbira.local', 'petugas', true),
  ('5bff7f88-f55c-5bb0-bf3f-370c3842fcd0', 'RABIA KAYLA PUTRI', 'rabia-kayla-putri@piket.gembbira.local', 'petugas', true),
  ('0448785d-d115-5674-9d25-03199996e1b0', 'ASKIA KAMELIA NURSIRI', 'askia-kamelia-nursiri@piket.gembbira.local', 'petugas', true),
  ('5458ec87-f7af-5b02-913c-4d73542a0af5', 'INTAN ARSYAKI', 'intan-arsyaki@piket.gembbira.local', 'petugas', true),
  ('0b39cbb0-af66-59a7-af88-ed5f6984b911', 'AULIA KUSNANDAR', 'aulia-kusnandar@piket.gembbira.local', 'petugas', true),
  ('abcf87b7-d0b8-5f47-b882-97be1e9e0880', 'NURUL ALPIANI', 'nurul-alpiani@piket.gembbira.local', 'petugas', true),
  ('c8588ac5-84bd-544d-8e78-12255a1749e2', 'PUTRA PRATAMA', 'putra-pratama@piket.gembbira.local', 'petugas', true),
  ('5fb2dc27-c4d2-5717-a816-69e89b2fc1b7', 'M RIZKI MAULANA', 'm-rizki-maulana@piket.gembbira.local', 'petugas', true),
  ('c1b51505-1925-5f70-9a99-7b205a8d721b', 'ABDUL AZIZ', 'abdul-aziz@piket.gembbira.local', 'petugas', true),
  ('1b6d777d-5ee0-5c80-bbe7-4c092c15e7fa', 'ALIYA MUFIDAH', 'aliya-mufidah@piket.gembbira.local', 'petugas', true),
  ('b58ca0c1-c848-5134-91fa-2f9fba539130', 'RINA RAHMAWATI', 'rina-rahmawati@piket.gembbira.local', 'petugas', true),
  ('729f075c-0744-567b-bbde-643c1f00fca1', 'SILVIA ANGGELINA', 'silvia-anggelina@piket.gembbira.local', 'petugas', true),
  ('c6084349-0d20-5520-b908-3d9c9adac39b', 'NADINE RASYA RAMADHANI', 'nadine-rasya-ramadhani@piket.gembbira.local', 'petugas', true),
  ('53e408c8-7207-5bd6-8239-29ac553c1f27', 'ARDILA PASHA', 'ardila-pasha@piket.gembbira.local', 'petugas', true),
  ('456447f7-b97b-55a4-af1e-cf2bdd33249f', 'SITI AISAH', 'siti-aisah@piket.gembbira.local', 'petugas', true),
  ('ed2ccf8d-f4e5-50e5-a1df-c0284742e1ab', 'DIVA KHALISAH NASUTION', 'diva-khalisah-nasution@piket.gembbira.local', 'petugas', true),
  ('be95eecd-0ca4-56a1-bf11-75db1d5d2094', 'MUHAMAD ARZA SAPUTRA', 'muhamad-arza-saputra@piket.gembbira.local', 'petugas', true),
  ('20217069-1ef2-59a6-86f8-229311d90f89', 'REVAN SUKMA MUCHLISIN', 'revan-sukma-muchlisin@piket.gembbira.local', 'petugas', true),
  ('c4027f32-fb7a-537c-8a76-42b1e842efda', 'MUHAMAD IRFAN', 'muhamad-irfan@piket.gembbira.local', 'petugas', true),
  ('e6855b92-7a58-58bb-af61-234cb0566359', 'MUHAMMAD RASYA HENDRIAN', 'muhammad-rasya-hendrian@piket.gembbira.local', 'petugas', true),
  ('156cbb1a-d1fd-5bfd-bf86-b3217720fc4e', 'NAJLA MEISYA GINA AGIAN', 'najla-meisya-gina-agian@piket.gembbira.local', 'petugas', true),
  ('7cd3e120-05b6-5d73-9886-7e2489998a1c', 'NUR FADILASARI', 'nur-fadilasari@piket.gembbira.local', 'petugas', true),
  ('f0938fca-e81d-5e63-ae86-5c90ec165b6b', 'ANGGIA', 'anggia@piket.gembbira.local', 'petugas', true),
  ('8854730e-6e21-57d0-bed1-15e38b291028', 'CAHAYA DAVIRA', 'cahaya-davira@piket.gembbira.local', 'petugas', true),
  ('fa3bf448-77c3-5310-9ddc-07f9412cc813', 'ALIFIA ZAHRA ASITA', 'alifia-zahra-asita@piket.gembbira.local', 'petugas', true),
  ('98d89643-0ca7-52d2-8ac9-2551165f1040', 'ILYA ANASTA', 'ilya-anasta@piket.gembbira.local', 'petugas', true),
  ('72f7ea91-a5a8-50ae-ab42-890ed2bc4d69', 'HABIL HAWARI', 'habil-hawari@piket.gembbira.local', 'petugas', true),
  ('08164249-e223-5715-991f-77d267814463', 'MUHAMMAD HAIFAN WAFA', 'muhammad-haifan-wafa@piket.gembbira.local', 'petugas', true),
  ('9b3a68be-9739-5fa2-ae51-0ad774245ded', 'ZAENUL ASIKIN', 'zaenul-asikin@piket.gembbira.local', 'petugas', true),
  ('e51e390a-88be-5c0b-a7bf-1d616d0a50c2', 'AURELIA PUTRI RILIANA', 'aurelia-putri-riliana@piket.gembbira.local', 'petugas', true),
  ('89e92c35-0d25-5f5a-be89-fe043b01b571', 'INTAN ALMAAS BADRIYYAH', 'intan-almaas-badriyyah@piket.gembbira.local', 'petugas', true),
  ('a6e83177-4d6a-50fe-a79c-78add4b23436', 'ISNA REGINA PUTRI', 'isna-regina-putri@piket.gembbira.local', 'petugas', true),
  ('b52744ce-64f9-597c-ba1b-090a4e4475d9', 'ATIQASARI', 'atiqasari@piket.gembbira.local', 'petugas', true),
  ('3cb62c25-17df-53b0-972b-cb24c2b98564', 'SITI RAHMAWATI', 'siti-rahmawati@piket.gembbira.local', 'petugas', true),
  ('09bb5e22-ea44-5fb4-8ffe-871a689c836f', 'AN NURI AULIA ZAHRA', 'an-nuri-aulia-zahra@piket.gembbira.local', 'petugas', true),
  ('f6449ef2-5086-52b2-87e8-db29992d4c64', 'INTAN RAMADHANI', 'intan-ramadhani@piket.gembbira.local', 'petugas', true)
on conflict (id) do nothing;

-- Jadwal piket: 2 jadwal per siswa per hari (kelompok ayam 07:00, kelompok tanaman 15:00).
-- recurrence 'mingguan' + kolom weekday (1=Senin .. 6=Sabtu) menandai hari piket.
insert into activity_schedules (id, activity_type, target_id, assigned_to, scheduled_time, recurrence, weekday, notes, is_active) values
  ('dcbec1d5-a280-5250-9862-22d0ac89d13c', 'feeding', '11111111-1111-1111-1111-1111111111a1', 'b190fa58-af7e-5873-83e2-7e05b49089ab', '07:00', 'mingguan', 1, 'Piket Senin — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('2ffe6f94-1d6b-556e-bbc6-18d9da75b289', 'watering', '22222222-2222-2222-2222-2222222222b1', 'b190fa58-af7e-5873-83e2-7e05b49089ab', '15:00', 'mingguan', 1, 'Piket Senin — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('d2f75367-2b45-505d-8162-ced792599142', 'feeding', '11111111-1111-1111-1111-1111111111a1', '93c4a971-d43f-5747-8283-45a651b564fa', '07:00', 'mingguan', 1, 'Piket Senin — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('eb8e1a49-6f97-5564-9940-2ba3778c0905', 'watering', '22222222-2222-2222-2222-2222222222b1', '93c4a971-d43f-5747-8283-45a651b564fa', '15:00', 'mingguan', 1, 'Piket Senin — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('6d38f943-89f8-5706-9279-698c28438b2e', 'feeding', '11111111-1111-1111-1111-1111111111a1', 'f3835f92-835a-5c1c-8a2a-f1abe155303f', '07:00', 'mingguan', 1, 'Piket Senin — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur · PJ piket', true),
  ('b7f228ec-5d55-54b6-9ec7-41aa8f4ad488', 'watering', '22222222-2222-2222-2222-2222222222b1', 'f3835f92-835a-5c1c-8a2a-f1abe155303f', '15:00', 'mingguan', 1, 'Piket Senin — tugas tanaman: siram, bersihkan rumput, pantau hama · PJ piket', true),
  ('4588766d-ff1b-5e21-8cd1-e3daf9c83cb3', 'feeding', '11111111-1111-1111-1111-1111111111a1', '74677989-c35b-512d-8ccd-a3756a11aa8e', '07:00', 'mingguan', 1, 'Piket Senin — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('4c4c7e82-f3c4-5cc9-8cf5-c54f19ae054e', 'watering', '22222222-2222-2222-2222-2222222222b1', '74677989-c35b-512d-8ccd-a3756a11aa8e', '15:00', 'mingguan', 1, 'Piket Senin — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('259e87d3-0301-51dd-b990-bbff897c04d8', 'feeding', '11111111-1111-1111-1111-1111111111a1', '2424111f-c696-5d6d-914e-112812f02dca', '07:00', 'mingguan', 1, 'Piket Senin — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('9ac2a906-3d1a-530c-a17e-bc12d9ed94c8', 'watering', '22222222-2222-2222-2222-2222222222b1', '2424111f-c696-5d6d-914e-112812f02dca', '15:00', 'mingguan', 1, 'Piket Senin — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('892ef9db-b02d-56bb-b7f2-766174669a30', 'feeding', '11111111-1111-1111-1111-1111111111a1', '5bff7f88-f55c-5bb0-bf3f-370c3842fcd0', '07:00', 'mingguan', 1, 'Piket Senin — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('4636d5e1-1aa5-50fe-9e59-de3b4b057656', 'watering', '22222222-2222-2222-2222-2222222222b1', '5bff7f88-f55c-5bb0-bf3f-370c3842fcd0', '15:00', 'mingguan', 1, 'Piket Senin — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('7973ccaa-0be1-5081-829b-d9d9349541e1', 'feeding', '11111111-1111-1111-1111-1111111111a1', '0448785d-d115-5674-9d25-03199996e1b0', '07:00', 'mingguan', 1, 'Piket Senin — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('088eb393-ad71-57ca-a338-4e31aebc070c', 'watering', '22222222-2222-2222-2222-2222222222b1', '0448785d-d115-5674-9d25-03199996e1b0', '15:00', 'mingguan', 1, 'Piket Senin — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('f9ad063b-d561-5214-861a-8bba0c2eb0d1', 'feeding', '11111111-1111-1111-1111-1111111111a1', '5458ec87-f7af-5b02-913c-4d73542a0af5', '07:00', 'mingguan', 1, 'Piket Senin — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('9f0c2a94-53b3-5afa-a3ba-81324ebda1d4', 'watering', '22222222-2222-2222-2222-2222222222b1', '5458ec87-f7af-5b02-913c-4d73542a0af5', '15:00', 'mingguan', 1, 'Piket Senin — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('c124f0cc-2c13-5abb-9a47-5be1970ee88e', 'feeding', '11111111-1111-1111-1111-1111111111a1', '0b39cbb0-af66-59a7-af88-ed5f6984b911', '07:00', 'mingguan', 1, 'Piket Senin — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('e2a0a941-4cdc-5e36-bcaa-e5e25addd081', 'watering', '22222222-2222-2222-2222-2222222222b1', '0b39cbb0-af66-59a7-af88-ed5f6984b911', '15:00', 'mingguan', 1, 'Piket Senin — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('b2f8b3fb-cd9c-533a-a546-24dd5930097f', 'feeding', '11111111-1111-1111-1111-1111111111a1', 'abcf87b7-d0b8-5f47-b882-97be1e9e0880', '07:00', 'mingguan', 1, 'Piket Senin — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur · PJ piket', true),
  ('7e80bd60-de44-5d97-aadd-d7000ad91174', 'watering', '22222222-2222-2222-2222-2222222222b1', 'abcf87b7-d0b8-5f47-b882-97be1e9e0880', '15:00', 'mingguan', 1, 'Piket Senin — tugas tanaman: siram, bersihkan rumput, pantau hama · PJ piket', true),
  ('4192407a-1a3a-505b-a641-a18c371929db', 'feeding', '11111111-1111-1111-1111-1111111111a1', 'c8588ac5-84bd-544d-8e78-12255a1749e2', '07:00', 'mingguan', 2, 'Piket Selasa — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('9cd131e0-4386-56f1-848e-71bbcab17da6', 'watering', '22222222-2222-2222-2222-2222222222b1', 'c8588ac5-84bd-544d-8e78-12255a1749e2', '15:00', 'mingguan', 2, 'Piket Selasa — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('cb4b12c3-fc9c-52a7-bf5d-1e6639ae5d3c', 'feeding', '11111111-1111-1111-1111-1111111111a1', '5fb2dc27-c4d2-5717-a816-69e89b2fc1b7', '07:00', 'mingguan', 2, 'Piket Selasa — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('4bed7c7d-cc5c-5766-a4d0-734d6b6912c5', 'watering', '22222222-2222-2222-2222-2222222222b1', '5fb2dc27-c4d2-5717-a816-69e89b2fc1b7', '15:00', 'mingguan', 2, 'Piket Selasa — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('ce24a554-f4fc-53a0-bcc9-a46465e6eb2c', 'feeding', '11111111-1111-1111-1111-1111111111a1', 'c1b51505-1925-5f70-9a99-7b205a8d721b', '07:00', 'mingguan', 2, 'Piket Selasa — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur · PJ piket', true),
  ('61e2f4f0-670e-5726-ad25-f1aa4c5f9232', 'watering', '22222222-2222-2222-2222-2222222222b1', 'c1b51505-1925-5f70-9a99-7b205a8d721b', '15:00', 'mingguan', 2, 'Piket Selasa — tugas tanaman: siram, bersihkan rumput, pantau hama · PJ piket', true),
  ('27e5948c-7031-5011-9547-535802c503ab', 'feeding', '11111111-1111-1111-1111-1111111111a1', '1b6d777d-5ee0-5c80-bbe7-4c092c15e7fa', '07:00', 'mingguan', 2, 'Piket Selasa — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('772efc84-7534-5410-ae6f-7f073237b35b', 'watering', '22222222-2222-2222-2222-2222222222b1', '1b6d777d-5ee0-5c80-bbe7-4c092c15e7fa', '15:00', 'mingguan', 2, 'Piket Selasa — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('24e38161-ab3a-55f5-9cc2-2328d131bbfd', 'feeding', '11111111-1111-1111-1111-1111111111a1', 'b58ca0c1-c848-5134-91fa-2f9fba539130', '07:00', 'mingguan', 2, 'Piket Selasa — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('68d68813-a13a-5ba1-8523-f5af314f6b97', 'watering', '22222222-2222-2222-2222-2222222222b1', 'b58ca0c1-c848-5134-91fa-2f9fba539130', '15:00', 'mingguan', 2, 'Piket Selasa — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('659769e0-8a77-5efc-a385-fe2d4915f95f', 'feeding', '11111111-1111-1111-1111-1111111111a1', '729f075c-0744-567b-bbde-643c1f00fca1', '07:00', 'mingguan', 2, 'Piket Selasa — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('f1761f92-811a-53fe-a01b-7af1d090c745', 'watering', '22222222-2222-2222-2222-2222222222b1', '729f075c-0744-567b-bbde-643c1f00fca1', '15:00', 'mingguan', 2, 'Piket Selasa — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('001e415b-a01f-5484-b23b-6d16e37b3da5', 'feeding', '11111111-1111-1111-1111-1111111111a1', 'c6084349-0d20-5520-b908-3d9c9adac39b', '07:00', 'mingguan', 2, 'Piket Selasa — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('bd150ad5-fb15-5627-bd5d-4f0f931151c5', 'watering', '22222222-2222-2222-2222-2222222222b1', 'c6084349-0d20-5520-b908-3d9c9adac39b', '15:00', 'mingguan', 2, 'Piket Selasa — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('9736ec66-0199-5dfb-8c41-f828ea917c8c', 'feeding', '11111111-1111-1111-1111-1111111111a1', '53e408c8-7207-5bd6-8239-29ac553c1f27', '07:00', 'mingguan', 2, 'Piket Selasa — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur · PJ piket', true),
  ('7a82ecda-df5c-57ba-9bd4-4b685a15daae', 'watering', '22222222-2222-2222-2222-2222222222b1', '53e408c8-7207-5bd6-8239-29ac553c1f27', '15:00', 'mingguan', 2, 'Piket Selasa — tugas tanaman: siram, bersihkan rumput, pantau hama · PJ piket', true),
  ('2fa77409-c4d7-5d11-a739-0fb938c9ef0e', 'feeding', '11111111-1111-1111-1111-1111111111a1', '456447f7-b97b-55a4-af1e-cf2bdd33249f', '07:00', 'mingguan', 2, 'Piket Selasa — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('47aad9e4-f513-5ace-b01b-565b6991ce5a', 'watering', '22222222-2222-2222-2222-2222222222b1', '456447f7-b97b-55a4-af1e-cf2bdd33249f', '15:00', 'mingguan', 2, 'Piket Selasa — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('79a34efd-5065-50e9-b63a-277a012ae7e0', 'feeding', '11111111-1111-1111-1111-1111111111a1', 'ed2ccf8d-f4e5-50e5-a1df-c0284742e1ab', '07:00', 'mingguan', 2, 'Piket Selasa — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('bfd51227-fb5e-5ad3-a41e-4c03e051a27d', 'watering', '22222222-2222-2222-2222-2222222222b1', 'ed2ccf8d-f4e5-50e5-a1df-c0284742e1ab', '15:00', 'mingguan', 2, 'Piket Selasa — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('aa6ff02f-5785-55c8-8c8d-99d7e3066f63', 'feeding', '11111111-1111-1111-1111-1111111111a1', 'be95eecd-0ca4-56a1-bf11-75db1d5d2094', '07:00', 'mingguan', 3, 'Piket Rabu — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('417d00bf-89ad-5013-9a3c-76edcee53361', 'watering', '22222222-2222-2222-2222-2222222222b1', 'be95eecd-0ca4-56a1-bf11-75db1d5d2094', '15:00', 'mingguan', 3, 'Piket Rabu — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('7f186bb2-75e2-578b-8f95-314a84b0d7a2', 'feeding', '11111111-1111-1111-1111-1111111111a1', '20217069-1ef2-59a6-86f8-229311d90f89', '07:00', 'mingguan', 3, 'Piket Rabu — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur · PJ piket', true),
  ('6a5ac62c-878d-56ae-9c93-2a7e53ebbd9d', 'watering', '22222222-2222-2222-2222-2222222222b1', '20217069-1ef2-59a6-86f8-229311d90f89', '15:00', 'mingguan', 3, 'Piket Rabu — tugas tanaman: siram, bersihkan rumput, pantau hama · PJ piket', true),
  ('94736a89-218d-5249-ae05-e2bee9507a79', 'feeding', '11111111-1111-1111-1111-1111111111a1', 'c4027f32-fb7a-537c-8a76-42b1e842efda', '07:00', 'mingguan', 3, 'Piket Rabu — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('75181c92-e203-5080-9c4f-2079e1bf3f52', 'watering', '22222222-2222-2222-2222-2222222222b1', 'c4027f32-fb7a-537c-8a76-42b1e842efda', '15:00', 'mingguan', 3, 'Piket Rabu — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('4519204a-8a47-598a-b8ff-ea2238e731dc', 'feeding', '11111111-1111-1111-1111-1111111111a1', 'e6855b92-7a58-58bb-af61-234cb0566359', '07:00', 'mingguan', 3, 'Piket Rabu — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('d3c8dc7b-93d0-5b9e-a1a6-78c5975aef86', 'watering', '22222222-2222-2222-2222-2222222222b1', 'e6855b92-7a58-58bb-af61-234cb0566359', '15:00', 'mingguan', 3, 'Piket Rabu — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('3a7a5179-94ea-5946-abe8-f43d8585d794', 'feeding', '11111111-1111-1111-1111-1111111111a1', '156cbb1a-d1fd-5bfd-bf86-b3217720fc4e', '07:00', 'mingguan', 3, 'Piket Rabu — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('a32e34bf-4758-50a0-b9d5-4f9fde24abe3', 'watering', '22222222-2222-2222-2222-2222222222b1', '156cbb1a-d1fd-5bfd-bf86-b3217720fc4e', '15:00', 'mingguan', 3, 'Piket Rabu — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('0c78ebe4-6d49-5043-942a-a550499e5632', 'feeding', '11111111-1111-1111-1111-1111111111a1', '7cd3e120-05b6-5d73-9886-7e2489998a1c', '07:00', 'mingguan', 3, 'Piket Rabu — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('83ca07c8-e3f9-547d-ac3c-f7f42c7e7b18', 'watering', '22222222-2222-2222-2222-2222222222b1', '7cd3e120-05b6-5d73-9886-7e2489998a1c', '15:00', 'mingguan', 3, 'Piket Rabu — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('5c7dfdec-6cb5-5ba6-9b31-60d7ca42fe82', 'feeding', '11111111-1111-1111-1111-1111111111a1', 'f0938fca-e81d-5e63-ae86-5c90ec165b6b', '07:00', 'mingguan', 3, 'Piket Rabu — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('3f69b7e2-8daf-50ee-aa0b-e030873a7bc0', 'watering', '22222222-2222-2222-2222-2222222222b1', 'f0938fca-e81d-5e63-ae86-5c90ec165b6b', '15:00', 'mingguan', 3, 'Piket Rabu — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('84ac5c61-73e2-52f4-99f1-841bebf0126e', 'feeding', '11111111-1111-1111-1111-1111111111a1', '8854730e-6e21-57d0-bed1-15e38b291028', '07:00', 'mingguan', 3, 'Piket Rabu — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('4681d653-a1a7-5469-ad74-f0594e1a0096', 'watering', '22222222-2222-2222-2222-2222222222b1', '8854730e-6e21-57d0-bed1-15e38b291028', '15:00', 'mingguan', 3, 'Piket Rabu — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('36db4d6d-492d-5ac6-8682-60fd23ed87d1', 'feeding', '11111111-1111-1111-1111-1111111111a1', 'fa3bf448-77c3-5310-9ddc-07f9412cc813', '07:00', 'mingguan', 3, 'Piket Rabu — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur · PJ piket', true),
  ('59f62e3a-44c1-5427-b146-9fdcceb59995', 'watering', '22222222-2222-2222-2222-2222222222b1', 'fa3bf448-77c3-5310-9ddc-07f9412cc813', '15:00', 'mingguan', 3, 'Piket Rabu — tugas tanaman: siram, bersihkan rumput, pantau hama · PJ piket', true),
  ('f237a5b1-772f-55b2-89d6-8096b4396336', 'feeding', '11111111-1111-1111-1111-1111111111a1', '98d89643-0ca7-52d2-8ac9-2551165f1040', '07:00', 'mingguan', 3, 'Piket Rabu — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('10e27743-935e-5de4-9723-37eec3fed324', 'watering', '22222222-2222-2222-2222-2222222222b1', '98d89643-0ca7-52d2-8ac9-2551165f1040', '15:00', 'mingguan', 3, 'Piket Rabu — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('f73e4641-78da-537b-bb81-a7f6ff7d7115', 'feeding', '11111111-1111-1111-1111-1111111111a1', '72f7ea91-a5a8-50ae-ab42-890ed2bc4d69', '07:00', 'mingguan', 4, 'Piket Kamis — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('081010ee-fca9-5eca-ae3a-8d5263cbcab6', 'watering', '22222222-2222-2222-2222-2222222222b1', '72f7ea91-a5a8-50ae-ab42-890ed2bc4d69', '15:00', 'mingguan', 4, 'Piket Kamis — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('c546ecf3-b026-5090-9068-447e30997091', 'feeding', '11111111-1111-1111-1111-1111111111a1', '08164249-e223-5715-991f-77d267814463', '07:00', 'mingguan', 4, 'Piket Kamis — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('80369f35-bf37-5407-aa34-c5126d63feec', 'watering', '22222222-2222-2222-2222-2222222222b1', '08164249-e223-5715-991f-77d267814463', '15:00', 'mingguan', 4, 'Piket Kamis — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('42fddac5-8bab-5995-a4ca-9e9629ec6903', 'feeding', '11111111-1111-1111-1111-1111111111a1', '9b3a68be-9739-5fa2-ae51-0ad774245ded', '07:00', 'mingguan', 4, 'Piket Kamis — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur · PJ piket', true),
  ('968ffe4e-32f1-5b63-8126-768a44f7e3c0', 'watering', '22222222-2222-2222-2222-2222222222b1', '9b3a68be-9739-5fa2-ae51-0ad774245ded', '15:00', 'mingguan', 4, 'Piket Kamis — tugas tanaman: siram, bersihkan rumput, pantau hama · PJ piket', true),
  ('d65534f1-c239-5fb4-97de-3b76d8a828ef', 'feeding', '11111111-1111-1111-1111-1111111111a1', 'e51e390a-88be-5c0b-a7bf-1d616d0a50c2', '07:00', 'mingguan', 4, 'Piket Kamis — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('efdc28c5-9664-504d-ab21-16ee50e6992e', 'watering', '22222222-2222-2222-2222-2222222222b1', 'e51e390a-88be-5c0b-a7bf-1d616d0a50c2', '15:00', 'mingguan', 4, 'Piket Kamis — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('61aef6d3-e639-5811-b2be-8136b28013cd', 'feeding', '11111111-1111-1111-1111-1111111111a1', '89e92c35-0d25-5f5a-be89-fe043b01b571', '07:00', 'mingguan', 4, 'Piket Kamis — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('6770e32f-1df1-59dc-a422-6d10486634f7', 'watering', '22222222-2222-2222-2222-2222222222b1', '89e92c35-0d25-5f5a-be89-fe043b01b571', '15:00', 'mingguan', 4, 'Piket Kamis — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('a021dac7-2588-502f-9ce8-7b392975737e', 'feeding', '11111111-1111-1111-1111-1111111111a1', 'a6e83177-4d6a-50fe-a79c-78add4b23436', '07:00', 'mingguan', 4, 'Piket Kamis — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('512f7283-4252-5d74-b1ce-6562bca9afed', 'watering', '22222222-2222-2222-2222-2222222222b1', 'a6e83177-4d6a-50fe-a79c-78add4b23436', '15:00', 'mingguan', 4, 'Piket Kamis — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('452de34f-5315-5228-8743-52d8e55fb87b', 'feeding', '11111111-1111-1111-1111-1111111111a1', 'b52744ce-64f9-597c-ba1b-090a4e4475d9', '07:00', 'mingguan', 4, 'Piket Kamis — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('6e68d488-b514-53ce-b3f9-f96d57cd0ef1', 'watering', '22222222-2222-2222-2222-2222222222b1', 'b52744ce-64f9-597c-ba1b-090a4e4475d9', '15:00', 'mingguan', 4, 'Piket Kamis — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('0bcbad92-54ed-5c92-bdcb-5fee46d73217', 'feeding', '11111111-1111-1111-1111-1111111111a1', '3cb62c25-17df-53b0-972b-cb24c2b98564', '07:00', 'mingguan', 4, 'Piket Kamis — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('1eab9899-a6dd-5a88-9b85-61c4d6c8f279', 'watering', '22222222-2222-2222-2222-2222222222b1', '3cb62c25-17df-53b0-972b-cb24c2b98564', '15:00', 'mingguan', 4, 'Piket Kamis — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('fd9c1b97-666e-5f2c-9691-a2a77e67d6d9', 'feeding', '11111111-1111-1111-1111-1111111111a1', '09bb5e22-ea44-5fb4-8ffe-871a689c836f', '07:00', 'mingguan', 4, 'Piket Kamis — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur', true),
  ('89b61f8b-cdad-5e3a-a7ae-1b7e52278c9c', 'watering', '22222222-2222-2222-2222-2222222222b1', '09bb5e22-ea44-5fb4-8ffe-871a689c836f', '15:00', 'mingguan', 4, 'Piket Kamis — tugas tanaman: siram, bersihkan rumput, pantau hama', true),
  ('7fe546b2-ea92-5af0-a108-04263ccdc97b', 'feeding', '11111111-1111-1111-1111-1111111111a1', 'f6449ef2-5086-52b2-87e8-db29992d4c64', '07:00', 'mingguan', 4, 'Piket Kamis — tugas ayam: pakan + air minum, bersihkan kotoran, catat telur · PJ piket', true),
  ('8412db50-067d-5b97-bd89-d131771032d2', 'watering', '22222222-2222-2222-2222-2222222222b1', 'f6449ef2-5086-52b2-87e8-db29992d4c64', '15:00', 'mingguan', 4, 'Piket Kamis — tugas tanaman: siram, bersihkan rumput, pantau hama · PJ piket', true),
  ('308bc194-9a75-52ad-9496-3aad1a427027', 'feeding', '11111111-1111-1111-1111-1111111111a1', NULL, '07:00', 'mingguan', 5, 'Pramuka MTs YATASHI — nama anggota belum ada di dokumen; waktu default, bisa diubah admin', true),
  ('0feac82d-2dc6-55d1-8d40-930c5125c374', 'watering', '22222222-2222-2222-2222-2222222222b1', NULL, '15:00', 'mingguan', 5, 'Pramuka MTs YATASHI — nama anggota belum ada di dokumen; waktu default, bisa diubah admin', true),
  ('638ee3c3-e618-53cb-9b59-33686e643093', 'feeding', '11111111-1111-1111-1111-1111111111a1', NULL, '07:00', 'mingguan', 6, 'Pramuka MTs YATASHI — nama anggota belum ada di dokumen; waktu default, bisa diubah admin', true),
  ('17680a86-ce50-5826-a021-9fee04b27e84', 'watering', '22222222-2222-2222-2222-2222222222b1', NULL, '15:00', 'mingguan', 6, 'Pramuka MTs YATASHI — nama anggota belum ada di dokumen; waktu default, bisa diubah admin', true)
on conflict (id) do nothing;

-- Total: 40 profil siswa, 84 jadwal (80 piket siswa + 4 grup Pramuka).
