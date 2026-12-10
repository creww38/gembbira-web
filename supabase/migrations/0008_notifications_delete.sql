-- GEMBBIRA migrasi 0008 — hapus notifikasi (v3.5).
-- Pengguna hanya boleh menghapus notifikasi MILIKNYA SENDIRI (user_id = auth.uid()).
-- Dipakai fitur "Hapus notifikasi" dan "Hapus sudah dibaca" di /notifikasi,
-- serta mencegah tumpukan notifikasi lama.
-- JALANKAN DI SUPABASE SQL EDITOR setelah 0005 + 0007. Tanpa migrasi ini,
-- tombol hapus akan gagal dengan pesan "butuh migrasi 0008".

drop policy if exists "notifications_delete_own" on notifications;
create policy "notifications_delete_own" on notifications for delete to authenticated using (user_id = auth.uid());
