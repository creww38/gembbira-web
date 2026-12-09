-- GEMBBIRA — migrasi 0005: super admin hanya memverifikasi laporan
-- Jalankan di Supabase SQL Editor SETELAH 0001, 0002, 0003, 0004 (berurutan).
-- Aman dijalankan ulang: semua pernyataan memakai DROP POLICY IF EXISTS.
--
-- Yang berubah:
--  1. Super admin TIDAK BOLEH lagi membuat laporan (insert activity_reports).
--     Laporan hanya dibuat oleh petugas dan admin. Penegakan di database
--     (RLS) — jadi berlaku walau ada yang memanggil API Supabase langsung.
--     Aplikasi juga sudah memblokirnya di lib/api.ts (createReport) dan
--     menyembunyikan tombol Lapor untuk super_admin.
--  2. Super admin juga tidak bisa mengunggah foto bukti (insert
--     activity_photos) — foto hanya diunggah pemilik laporan atau admin.
--  3. Verifikasi TIDAK berubah: admin dan super_admin tetap bisa
--     menyetujui/menolak laporan (policy reports_update_admin +
--     verifications_insert_admin dari 0004 tetap berlaku).
--  4. Laporan yang sudah dibuat super_admin SEBELUM migrasi ini (bila ada)
--     tetap bisa dibaca dan diverifikasi seperti biasa.

-- Laporan baru: hanya petugas/admin, milik sendiri, status awal pending.
drop policy if exists "reports_insert_own" on activity_reports;
create policy "reports_insert_own" on activity_reports for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending_verification'
    and not public.is_super_admin()
  );

-- Foto bukti: hanya admin (bukan super_admin) atau pemilik laporan.
drop policy if exists "photos_insert_own" on activity_photos;
create policy "photos_insert_own" on activity_photos for insert to authenticated
  with check (
    public.current_role() = 'admin'
    or exists (
      select 1 from activity_reports r
      where r.id = report_id and r.user_id = auth.uid()
    )
  );
