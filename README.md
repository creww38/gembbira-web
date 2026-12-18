# GEMBBIRA v3.0 — Grow Better, Build Smarter (Supabase-only)

Platform monitoring pemberian pakan ayam dan penyiraman tanaman berbasis
dokumentasi foto. **v3.0 adalah versi Supabase-only: backend Express sudah
dihapus total.** Frontend memanggil Supabase langsung (PostgREST + Auth +
Storage); keamanan dijaga oleh Row Level Security (RLS) di database.
Tanpa Supabase yang terkonfigurasi, aplikasi menampilkan layar error
setup produksi — tidak ada data palsu.

> **Perubahan dari v2:** backend Express (`backend/` + `api/index.js`)
> dihapus karena env var backend di Vercel sempat menunjuk proyek Supabase
> yang berbeda dari frontend, sehingga token login selalu ditolak
> (401 "Token tidak valid"). Dengan Supabase saja, tidak ada lagi backend
> kedua yang bisa salah konfigurasi — login yang berhasil di Supabase
> langsung berlaku untuk semua fitur. Desain tetap **mobile-only**.
> Notifikasi event (laporan masuk/diverifikasi) tetap jalan; notifikasi
> pengingat jadwal berbasis cron **nonaktif** sampai ada Supabase Edge
> Function (lihat "Keterbatasan").

## Arsitektur

```
HP (pengguna, mayoritas mobile)
  └─> Next.js 15 — web app mobile-only (max 480px, bottom tab nav)
        └─> Supabase langsung (lib/api.ts, supabase-js)
              ├─> Supabase Postgres  (9 tabel + RLS, migrasi 0001–0004)
              ├─> Supabase Auth      (login, JWT, trigger profil otomatis)
              └─> Supabase Storage   (bucket private activity-documentation)
```

- **Frontend:** Next.js App Router + TypeScript + Tailwind CSS v4 +
  Lucide React + Recharts. Server Components default, Client Components
  hanya bila perlu (form, upload, chart).
- **Backend:** tidak ada. Semua akses data lewat supabase-js dari browser,
  dengan RLS sebagai penjaga keamanan (lihat `supabase/migrations/
  0004_supabase_only.sql`).
- **Database:** Supabase PostgreSQL + RLS (lihat `supabase/migrations/`).
- **Zona waktu:** Asia/Jakarta (WIB) di seluruh aplikasi.

## Desain (mobile-only)

- Shell selebar HP: `max-w-[480px]` di tengah; di layar desktop tampil di
  tengah dengan latar muted dan catatan "Dirancang untuk HP".
- Bottom tab: **Beranda · Pakan · + Lapor · Siram · Profil**. Halaman lain
  (Jadwal, Dokumentasi, Verifikasi, Riwayat, Laporan, Petugas, Pengaturan,
  Notifikasi) dijangkau dari grid Menu di Dashboard dan menu Profil.
- Top bar: logo + lonceng notifikasi (badge belum dibaca, polling tiap 30 detik).
- Target sentuh minimal 44px, tombol aksi utama dalam jangkauan jempol,
  kamera HP (`capture="environment"`), preview foto sebelum kirim.
- Mengikuti skill `mobile-native`: `100dvh`, safe-area `env()`, input 16px
  anti-zoom iOS, `-webkit-tap-highlight: transparent`,
  `touch-action: manipulation`, **tanpa** `user-scalable=no`.
- Warna: Forest Green `#14532D`, Primary `#16A34A`, Light `#DCFCE7`,
  Cream `#FAFAF0`, Dark `#17251C`, Putih. Font Plus Jakarta Sans.
- Tanpa gradien ungu, tanpa estetika AI generik. Landing memakai timeline
  vertikal "Cara kerja" (Terjadwal → Dikirim → Terverifikasi) dan strip lebar
  Dokumentasi Foto — bukan kartu-kartu identik.
- **Belum diuji di HP fisik** — uji di Chrome Android + Safari iOS (keyboard
  terbuka, landscape sekali) sebelum dipakai lapangan.

## Fitur (19 halaman)

| Halaman | Keterangan |
|---|---|
| `/` Landing | Hero mobile, contoh tampilan lapangan, strip Dokumentasi Foto, timeline cara kerja |
| `/login` | Supabase email + kata sandi (akun dibuat admin di Dashboard; tanpa akun demo) |
| `/dashboard` | 7 statistik, grafik mingguan, jadwal hari ini, aktivitas & foto terbaru, kinerja petugas, Menu |
| `/pakan` | Laporan pakan + foto bukti wajib (min 1, maks 5) |
| `/penyiraman` | Laporan siram + foto bukti |
| `/lapor` | Pilih cepat 6 tugas piket: Pakan / Siram / Bersihkan Kotoran / Catat Telur / Bersihkan Rumput / Pantau Hama |
| `/jadwal` | Roster piket MA & MTs TARBIYATUSSHIBYAN per hari (PJ, Pramuka Jumat–Sabtu) + jadwal Supabase; admin CRUD, petugas hanya tugasnya |
| `/bersihkan` | Laporan bersihkan kotoran ayam + foto bukti |
| `/telur` | Laporan catat telur (jumlah wajib, satuan butir) + foto bukti |
| `/rumput` | Laporan bersihkan rumput di area tanaman + foto bukti |
| `/hama` | Laporan pantau hama tanaman + foto bukti |
| `/dokumentasi` | Galeri foto + filter jenis/petugas/tanggal + detail (waktu server vs EXIF) |
| `/verifikasi` | Admin setujui/tolak (tolak wajib catatan); laporan ditolak bisa kirim ulang |
| `/riwayat` | Riwayat laporan + verifikasi, hitungan per hari |
| `/laporan` | Statistik mingguan/bulanan, Export CSV (dibangun di browser), cetak |
| `/petugas` | Daftar pengguna, aktif/nonaktif, peran (akun baru dibuat di Supabase Dashboard) |
| `/pengaturan` | Kandang, lahan, info Supabase/bucket/timezone, status Supabase |
| `/profil` | Profil, edit nama, statistik saya, keluar |
| `/notifikasi` | Daftar notifikasi, tandai dibaca / semua dibaca |

**Role:** `super_admin` (semua), `admin` (jadwal, verifikasi, pengguna),
`petugas` (jadwal & laporan miliknya sendiri). Ditegakkan di UI dan RLS
Supabase.

**Foto:** kompresi client (canvas, maks 1600px, JPEG 0.8), validasi gambar
saja maks 10 MB, EXIF `DateTimeOriginal` dibaca untuk membedakan waktu foto
dari waktu laporan server. Upload langsung dari browser ke bucket private
(path `<user_id>/<report_id>/<uuid>.jpg`) → galeri memakai signed URL
(1 jam). Foto **bukan** bukti lokasi/waktu yang terverifikasi.

**Tanpa IoT/sensor:** tidak ada ESP32, MQTT, suhu, kelembapan, atau kontrol
otomatis — sesuai brief.

## Jadwal Piket — MA & MTs TARBIYATUSSHIBYAN

Sumber: `JADWAL_PIKET_PEMELIHARAAN_AYAM_DAN_TANAMAN_HOLTIKU.docx`
(JADWAL PIKET PEMELIHARAAN AYAM DAN TANAMAN HOLTIKULTURA).

**6 tugas rutin piket** (semua laporan wajib foto bukti, min. 1):

1. Memberi makan dan mengisi ulang air minum ayam di kandang — jumlah pakan wajib.
2. Membersihkan kotoran ayam — tanpa jumlah, foto + catatan.
3. Mencatat telur yang keluar — jumlah wajib, satuan **butir**.
4. Menyiram tanaman Holtikultura di kebun — jumlah air opsional.
5. Membersihkan rumput yang tumbuh di area tanaman Holtikultura — tanpa jumlah.
6. Memantau pertumbuhan tanaman Holtikultura dari hama tanaman — tanpa jumlah.

**Roster (40 siswa, 10 per hari):**

| Hari | Anggota | PJ |
|---|---|---|
| Senin | Yudha Ardiansyah (X), M Raisha Putra Febian (XI), Zaini Miftah (XI), Adilla Rasyida (X), Adiva Firzana Sudiharto (X), Rabia Kayla Putri (X), Askia Kamelia Nursiri (XII), Intan Arsyaki (XII), Aulia Kusnandar (XII), Nurul Alpiani (XII) | Zaini Miftah & Nurul Alpiani |
| Selasa | Putra Pratama (X), M Rizki Maulana (XI), Abdul Aziz (XII), Aliya Mufidah (X), Rina Rahmawati (X), Silvia Anggelina (X), Nadine Rasya Ramadhani (X), Ardila Pasha (XII), Siti Aisah (XII), Diva Khalisah Nasution (XII) | Abdul Aziz & Ardila Pasha |
| Rabu | Muhamad Arza Saputra (X), Revan Sukma Muchlisin (XI), Muhamad Irfan (XII), Muhammad Rasya Hendrian (XII), Najla Meisya Gina Agian (X), Nur Fadilasari (X), Anggia (XI), Cahaya Davira (XII), Alifia Zahra Asita (XII), Ilya Anasta (XII) | Revan Sukma Muchlisin & Alifia Zahra Asita |
| Kamis | Habil Hawari (X), Muhammad Haifan Wafa (XI), Zaenul Asikin (XII), Aurelia Putri Riliana (X), Intan Almaas Badriyyah (X), Isna Regina Putri (XI), Atiqasari (XII), Siti Rahmawati (XII), An Nuri Aulia Zahra (XII), Intan Ramadhani (XII) | Zaenul Asikin & Intan Ramadhani |
| Jumat & Sabtu | **Anggota Pramuka MTs YATASHI** — nama anggota **tidak ada di dokumen**. Jadwal grup dibuat tanpa petugas; isi nama anggota dulu sebelum membuat akun + jadwal per siswa. | — |

Daftar lengkap (nama, kelas, hari, PJ) ada di `supabase/piket/siswa_piket.csv`;
cerminan untuk tampilan roster di `lib/piket.ts`. Halaman `/jadwal` menandai
piket hari ini (Asia/Jakarta) di bagian atas.

**Waktu default — belum ada di dokumen:** dokumen tidak mencantumkan jam.
Dipakai waktu default pagi **07:00** dan sore **15:00 WIB** (label jelas di
aplikasi dan di seed). Admin bisa mengubah jam tiap jadwal di halaman Jadwal.

**Akun login siswa (40 akun sekaligus):** jalankan
`node supabase/piket/create_student_accounts.mjs` dari folder repo (butuh
`SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` di environment — kunci hanya
dipakai di laptopmu, jangan dikirim ke chat atau di-commit). Script membuat
akun Auth tiap siswa (email dari CSV, kata sandi acak), memetakan
`activity_schedules.assigned_to` dari UUID placeholder ke id akun asli, dan
menulis daftar akun ke `akun_siswa.csv` untuk dibagikan. Pratinjau dulu
dengan `--dry-run`. Syarat: migrasi 0003 + 0004 sudah dijalankan. Aman
dijalankan ulang (akun yang sudah ada dipakai lagi).

```bash
# 1. Jalankan migrasi 0001, 0002, 0003, lalu 0004 (di Supabase SQL Editor)
# 2. Jalankan supabase/seed.sql (kandang & lahan)
# 3. Jalankan supabase/piket/seed_piket.sql
#    -> 40 profil siswa (role petugas) + 84 jadwal
#       (80 jadwal siswa: 2 per siswa per hari — kelompok ayam 07:00,
#        kelompok tanaman 15:00 — + 4 jadwal grup Pramuka Jumat/Sabtu)
```

**PENTING — akun siswa:** `profile_id` di seed adalah UUID deterministik
(uuid v5 dari nama siswa), **bukan** akun Supabase Auth sungguhan, dan
`email_placeholder` (`nama@piket.gembbira.local`) bukan email asli. Jangan
memakai UUID seed untuk login. Cara otomatis: jalankan
`node supabase/piket/create_student_accounts.mjs` (lihat di atas) — script
itu membuat akun Auth-nya dan memetakan `profiles.id` + `assigned_to` ke
`auth.users.id` yang asli. Cara manual: buat akun di Dashboard >
Authentication > Users (profil dibuat otomatis oleh trigger), lalu ganti
`profiles.id` dan `assigned_to` di `activity_schedules` dengan id asli,
serta ganti emailnya.

**Penandatangan dokumen (arsip, bukan pengguna aplikasi):** Pembina Pramuka
Muhammad Ridloi, S.Pd.I; Waka Kesiswaan Arsad Hapandy, S.Pd; Kepala MA
H. Badru Salam, M.Ag (NIP 198101122007101002).

## Supabase langsung (tanpa backend) — `lib/api.ts`

Semua fungsi di `lib/api.ts` memanggil Supabase dari browser dengan
sesi pengguna yang sedang login. Nama + signature fungsi dipertahankan
dari v2.x agar halaman tidak perlu ditulis ulang.

| Area | Perilaku |
|---|---|
| `getHealth()` | Cek ringan ke Supabase → `{status:"ok", supabaseConfigured:true}` |
| `getMe()` / `updateMe()` | Profil dari tabel `profiles` (id = `auth.uid()`); edit hanya nama |
| `getDashboardStats()` | Agregasi di browser: laporan hari ini (WIB), mingguan 7 hari, staf aktif, top 5 petugas |
| `listReports()` / `createReport()` | Filter type/status/user/tanggal; petugas otomatis hanya miliknya (RLS). Laporan baru → notifikasi ke semua admin |
| `verifyReport()` | Admin saja: simpan verifikasi + ubah status laporan + notifikasi ke pelapor |
| `exportReportsCsv()` | CSV dibangun di browser dari laporan yang sama |
| `listVerifications()` | Riwayat verifikasi + ringkasan laporan |
| `listSchedules()` + CRUD | Jadwal (tulis: admin); petugas hanya jadwalnya |
| `listPhotos()` / `uploadPhoto()` | Galeri + filter; upload langsung ke Storage, path `<user_id>/<report_id>/<uuid>.jpg` |
| `listNotifications()` + tandai dibaca | Notifikasi milik sendiri; badge polling tiap 30 detik |
| `listUsers()` / `updateUser()` | Admin saja (ubah peran hanya super_admin; admin hanya kelola petugas) |
| `createUser()` | **Tidak bisa dari browser** (butuh Admin API) — selalu menolak dengan panduan ke Dashboard |
| `listCoops()` / `listPlots()` + CRUD | Kandang & lahan (tulis: admin) |
| `listLogs()` | Log aktivitas (admin saja) |

### Alur notifikasi (dibuat aplikasi saat kejadian, tanpa layanan push eksternal)

- Laporan dikirim → notifikasi ke semua admin/super_admin.
- Laporan disetujui/ditolak → notifikasi ke pelapor (beserta catatan penolakan).
- Siswa (petugas) login → notifikasi "Siswa login" ke semua super_admin aktif
  (sekali per sesi browser; lihat v3.4).
- Laporan dikirim → **email ke Gmail super_admin** (Edge Function
  `notify-report` + trigger migrasi 0006, lewat Resend — lihat
  `supabase/functions/notify-report/README.md` untuk setup sekali saja).
- Jadwal segera/terlewat → **NONAKTIF di v3.0** (dulu via cron
  `check-schedules` di backend; perlu Supabase Edge Function untuk
  menghidupkannya lagi).
- Frontend polling notifikasi tiap 30 detik → badge lonceng + halaman
  `/notifikasi`; tandai dibaca dari aplikasi. Notifikasi baru juga muncul
  sebagai toast (ketuk → buka `/notifikasi`); notifikasi bisa dihapus
  per item atau semua yang sudah dibaca sekaligus (migrasi 0008, v3.5).
- **Langkah lanjut (belum ada):** Web Push (VAPID + service worker) — perlu
  kunci VAPID dan penyimpanan subscription per pengguna.

### Minigame Kebun (v3.33, tanpa migrasi)

- Halaman `/minigame` khusus petugas/admin (super admin diarahkan ke
  dashboard): Harvest Hollow, game bertani 3D ko-op dua pemain
  (MIT, KrasimirKralev/harvest-hollow), dimainkan lewat iframe dari
  server resmi pembuatnya karena game butuh server Node 24/7.
  Pintu masuk di Aksi Cepat dashboard dan menu Akun Profil.

### Switch material (v3.32, tanpa migrasi)

- Sakelar kini gaya ExpoKit Switch varian material (Material 3):
  trek berbingkai, jempol kecil abu saat mati, jempol besar putih
  bercentang saat menyala. Dipakai sakelar Notifikasi melayang.

### Navbar floating ExpoKit (v3.31, tanpa migrasi)

- Navbar bawah kini BottomNav varian floating: kapsul melayang,
  hanya tab aktif berlabel dalam pil lembut yang melebar, tombol aksi
  tengah oranye berpendar, badge pop — Profil = notifikasi belum
  dibaca, tombol Verifikasi super admin = laporan menunggu.

### Profil gaya ExpoKit (v3.30, tanpa migrasi)

- Halaman Profil dirombak memakai kit: kepala avatar cincin story,
  statistik Laporan/Disetujui/Menunggu, menu Akun ListGroup
  (Notifikasi, Riwayat, Quest, Pengaturan), simpan nama dengan tombol
  pill loading + toast promise, pratinjau notifikasi gaya avatar, dan
  Keluar ListGroup merah dengan Dialog konfirmasi.

### Batas waktu jaringan (v3.29.1, tanpa migrasi)

- Perbaikan laporan pengguna "statusnya memproses terus": kirim
  laporan, unggah foto, masuk, verifikasi, dan unggah foto profil kini
  berbatas waktu (30–60 detik). Koneksi macet tidak lagi membuat
  tombol berputar selamanya — muncul pesan jelas dan bisa dicoba lagi.

### Dialog konfirmasi (v3.29, tanpa migrasi)

- `Dialog` + `useConfirm` gaya ExpoKit (ikon halo per nada, tombol
  pill) menggantikan `confirm()` bawaan browser di hapus foto profil,
  hapus kandang, hapus lahan, dan hapus jadwal.

### Button loading pill (v3.28, tanpa migrasi)

- `Button` kini mendukung gaya ExpoKit: `variant="accent"`, `pill`,
  `block`, dan `loading` (spinner + label, tidak bisa ditekan).
  Dipakai tombol Kirim Laporan, Masuk, dan Setujui/Tolak verifikasi.

### Toast promise morph (v3.27, tanpa migrasi)

- Toast kini gaya ExpoKit: kapsul satu baris / kartu berdeskripsi,
  ikon status, bilah waktu menyusut, dan `toast.promise` yang berubah
  dari spinner loading menjadi sukses/gagal di tempat yang sama.
  Dipakai saat mengirim laporan (deskripsi jumlah foto · jenis tugas)
  dan mengunggah foto profil.

### Alert permintaan verifikasi (v3.26, tanpa migrasi)

- Dashboard admin/super admin kini menampilkan **Alert** (adaptasi
  ExpoKit Alert gaya soft: ikon halo, aksi kapsul, bisa ditutup) bila
  ada laporan menunggu verifikasi: jumlah + laporan terbaru, tombol
  **Periksa Sekarang** ke /verifikasi dan **Nanti** untuk menunda
  (muncul lagi bila ada laporan baru).

### Notifikasi gaya avatar (v3.25, tanpa migrasi)

- Daftar notifikasi kini satu kartu berkelompok dengan avatar ikon
  per jenis (verifikasi amber, disetujui hijau, ditolak merah, login
  biru) ala ExpoKit Avatar: cincin story oranye = belum dibaca, cincin
  tenang = sudah dibaca, plus waktu relatif ("5 mnt lalu").

### Kepala profil avatar besar (v3.24, tanpa migrasi)

- Kartu Foto Profil (Pengaturan & Profil) kini kepala profil tengah
  ala ExpoKit ProfileHeader tanpa statistik pengikut: avatar 88px
  cincin story aksen + bayangan, segel terverifikasi untuk admin/super
  admin, nama besar, peran · email, dan petunjuk ketuk foto (tetap
  membuka ActionSheet ganti foto).

### Penjelasan pencapaian akordeon (v3.23, tanpa migrasi)

- Pencapaian di Pengaturan kini berbentuk **akordeon** (adaptasi ExpoKit
  Accordion): tiap lencana bisa diketuk untuk membuka deskripsi
  penjelasan cara meraihnya, lengkap status diraih/belum dan tanggal
  diraih. Lencana pertama yang belum diraih terbuka otomatis.

### Menu pengaturan ala iOS (v3.22, tanpa migrasi)

- Pengaturan kini dibuka menu daftar berkelompok (adaptasi ExpoKit
  ListGroup/ListItem/Switch): grup **Akun** (Profil, Notifikasi, Tema,
  Pencapaian — dengan nilai & chevron), grup **Preferensi** berisi
  sakelar **Notifikasi melayang** yang benar-benar mematikan toast
  notifikasi (tersimpan di perangkat), dan grup **Keluar** destruktif
  di paling bawah dengan teks kaki. Kartu-kartu lama tetap di bawahnya.

### Kalender pengingat panen (v3.21, tanpa migrasi)

- Kartu Jadwal Panen di dashboard kini dilengkapi **kalender bulanan**
  (adaptasi ExpoKit Calendar demo "Marked"): hari panen terisi penuh
  amber, lewat panen merah, hari tanam bertitik hijau, hari ini
  bercincin, lengkap dengan legenda dan rincian saat tanggal diketuk.
  Navigasi bulan + tombol "Hari ini"; minggu dimulai Senin.

### Kartu cuaca Bogor (v3.20, tanpa migrasi)

- Dashboard kini punya kartu cuaca **Bogor 5 hari**, adaptasi web dari
  ExpoKit WeatherDaySwitcher: langit gradien berubah mengikuti kondisi
  (cerah/berawan/hujan/badai petir), hujan beranimasi, suhu besar + ikon,
  H/L, saran piket singkat, dan tab hari di bawah kartu.
- Data nyata dari Open-Meteo (tanpa kunci API), diambil di browser dan
  di-cache 30 menit; gagal memuat = kartu disembunyikan.

### ActionSheet foto profil (v3.19, tanpa migrasi)

- Komponen `components/action-sheet.tsx`: adaptasi web dari ExpoKit
  ActionSheet varian "inset" (kartu membulat melayang, judul + pesan,
  baris aksi bergaris rambut, kartu Batal terpisah, aksi destruktif
  merah). Dipakai ulang untuk pilihan aksi lain nanti.
- Foto Profil (Pengaturan & Profil): foto kini bisa **diketuk** (cincin
  aksen + lencana kamera) untuk membuka ActionSheet **Ambil Foto /
  Pilih dari Galeri / Hapus Foto**, menggantikan baris tiga tombol.

### Lahan ringkas + pilih lahan dropdown (v3.18, tanpa migrasi)

- Pengaturan → Lahan: tiap lahan kini **2 baris ringkas** (foto kecil +
  nama + lencana panen; info tanam/panen + tombol Kamera/Galeri/Panen/
  Hapus). Editor tanggal tanam + umur panen terlipat di balik tombol
  **Panen**. Form Tambah Lahan di paling atas kartu dengan dua kolom
  (Nama | Jenis Tanaman) — admin langsung bisa menambah lahan tanpa
  menggulir melewati daftar lahan.
- Form lapor tugas tanaman: pilihan lahan kembali ke **dropdown**
  "Nama Lahan — Jenis Tanaman" (grid thumbnail terasa sempit dan harus
  menggulir). Lencana hitung mundur panen lahan terpilih tetap tampil di
  bawah dropdown. Foto lahan tetap dipakai di Pengaturan dan kartu
  Jadwal Panen dashboard.

### Opsi kamera / galeri saat unggah foto (v3.17, tanpa migrasi)

- Semua unggah foto kini punya **dua tombol eksplisit**: **Ambil Foto**
  (langsung membuka kamera) dan **Dari Galeri** (memilih foto tersimpan):
  foto bukti laporan, foto profil, dan foto lahan di Pengaturan.
- Menggantikan perilaku lama satu tombol `capture="environment"` yang di
  sebagian HP langsung membuka kamera tanpa pilihan.

### Helai daun pada pengukuran pertumbuhan (v3.16, migrasi 0012)

- Laporan Ukur Pertumbuhan kini mencatat **dua detail**: tinggi tanaman
  (cm) **dan jumlah helai daun** yang sudah tumbuh (wajib diisi).
- Detail tampil di: petunjuk pengukuran terakhir pada form, daftar laporan
  (riwayat & halaman pertumbuhan: "45 cm · 12 helai daun"), pop-up
  verifikasi (baris Tinggi tanaman + Helai daun), dan kolom **Helai Daun**
  pada unduhan Excel.
- **Migrasi 0012** (`0012_growth_leaf_count.sql`): kolom
  `activity_reports.leaf_count`. Tanpa migrasi, laporan pertumbuhan gagal
  dengan pesan jelas; daftar laporan lain tetap tampil normal.

### Galeri halaman depan pakai foto asli (v3.15, tanpa migrasi)

- Galeri Dokumentasi Foto di halaman depan kini memakai **foto asli**
  sekolah (kandang ayam, lahan bedengan, gedung sekolah —
  `public/images/foto-kandang.webp`, `foto-lahan.webp`, `foto-sekolah.webp`,
  dipotong 3:2) menggantikan ilustrasi. Ilustrasi lama tetap dipakai di
  dalam aplikasi (hero, banner dashboard, thumbnail tugas).

### Pop-up persetujuan laporan (v3.14, tanpa migrasi)

- Halaman Verifikasi (admin & super admin): daftar laporan menunggu kini
  ringkas (thumbnail foto + tugas + pelapor). Ketuk laporan → **pop-up
  bottom sheet** meluncur naik berisi foto bukti, detail laporan, catatan
  penolakan, dan tombol **Setujui / Tolak**. Pop-up menutup otomatis
  setelah keputusan; ketuk latar / tombol X / Escape untuk batal.

### Hitung mundur masa panen (v3.13, migrasi 0011)

- Tiap lahan bisa diisi **tanggal tanam + umur panen (hari)** oleh admin di
  Pengaturan → Lahan. Aplikasi menghitung tanggal panen dan menampilkan
  **hitung mundur** ("Panen 23 hari lagi" / "Siap panen hari ini!" /
  "Lewat masa panen 3 hari") + bilah progres masa tanam.
- Tampil di tiga tempat: kartu **Jadwal Panen** di dashboard (semua peran,
  terdekat dulu, maks. 5 lahan), tiap lahan di Pengaturan, dan lencana
  kecil pada kartu thumbnail lahan di form lapor tanaman.
- **Migrasi 0011** (`0011_harvest_countdown.sql`): kolom
  `farm_plots.planted_at` + `harvest_days`. Tanpa migrasi, fitur panen
  tidak tampil dan menyimpan jadwal panen gagal dengan pesan jelas.

### Thumbnail lahan + ukur pertumbuhan tanaman (v3.12, migrasi 0010)

- **Thumbnail lahan**: tiap lahan/sawah bisa diberi foto (admin/super admin
  mengunggah di Pengaturan → Lahan / Area Tanam → Tambah/Ganti Foto; bucket
  publik `plot-photos`, kolom `farm_plots.thumbnail_url`). Di form lapor
  tugas tanaman (penyiraman, rumput, hama, pertumbuhan), pilihan lahan kini
  berupa **grid kartu foto** — siswa mengetuk foto area yang baru dikerjakan
  agar tidak salah lahan. Lahan tanpa foto memakai ilustrasi tanaman bawaan.
  Sebelum migrasi 0010 jalan, daftar lahan tetap tampil (tanpa thumbnail).
- **Ukur Pertumbuhan** — jenis tugas ke-7 (`growth_measurement`, halaman
  `/pertumbuhan`): catat **tinggi tanaman dalam cm** (wajib) + foto bukti.
  Form menampilkan pengukuran terakhir lahan terpilih. Muncul di Aksi Cepat
  dashboard, halaman Lapor, jadwal, riwayat, laporan, dan unduhan Excel.
  Quest "Tim Serba Bisa" dan pencapaian "Serba Bisa" kini 7 jenis tugas.
- **Migrasi 0010** (`0010_plant_thumbnails_growth.sql`): nilai enum baru,
  kolom `thumbnail_url`, bucket + kebijakan `plot-photos`. Tanpa migrasi,
  laporan pertumbuhan dan unggah foto lahan gagal dengan pesan jelas.

### Halaman depan jadi web biasa (v3.11, tanpa migrasi)

- Halaman utama (`/`) kini seperti web pada umumnya: header lengket dengan
  logo + menu navigasi (Fitur, Dokumentasi, Cara Kerja, Jadwal Piket) +
  tombol Masuk; hero dua kolom (teks + ilustrasi + kartu contoh laporan);
  strip statistik (40 siswa piket, 6 jenis tugas, 6 hari jadwal); grid 6
  kartu fitur + chip 6 jenis tugas; galeri Dokumentasi Foto (3 ilustrasi);
  Cara Kerja 3 langkah; Jadwal Piket 4 hari + PJ; CTA hijau; footer
  multi-kolom. Lebar penuh desktop (max-w-6xl), responsif di HP.
- Kolom aplikasi 480px & petunjuk "Dirancang untuk HP" dihapus dari halaman
  depan — hanya berlaku untuk halaman aplikasi setelah login.

### Animasi navbar ala CodePen, tombol + simetris, quest hanya di Aksi Cepat (v3.10, tanpa migrasi)

- **Animasi navbar** (`components/app-shell.tsx`, dari contoh "Animated mobile
  navbar" CodePen yang dikirim Crew): gelembung oranye meluncur ke tab aktif
  (transisi 0,5 dtk dengan easing pegas), ikon tab aktif naik ke dalam
  gelembung dan memutih, label aktif jadi oranye; di halaman yang bukan tab
  (mis. /jadwal) gelembung menghilang. Tombol tengah (Lapor/Verifikasi) ikut
  mengecil saat ditekan (`active:scale-90`).
- **v3.10.1 — perbaikan animasi (persis contoh)**: gelembung kini bergeser
  dengan `transform` (bukan `left`) sehingga mulus (GPU), memakai easing
  `ease` 0,5 dtk seperti contoh (bukan pegas); gelembung separuh di atas bar
  (`top: -32px`) dengan lekuk cekung ala contoh (border krim + bayangan,
  class `.nav-bubble` di `globals.css`, dipakai juga oleh tombol tengah);
  ikon tab aktif naik penuh 35px (setengah tinggi bar 70px) ke tengah
  gelembung dan memutih; label tab yang tidak aktif disembunyikan dan muncul
  naik dari bawah saat aktif — persis contoh. Navbar dipindah ke komponen
  sendiri `components/bottom-nav.tsx` (bar 70px). Diverifikasi visual lewat
  halaman pratinjau /nav-preview: gelembung + ikon + label + tombol tengah
  lolos di semua keadaan; lekuk luar di tab tepi (Beranda/Profil) terpotong
  tepi bar — sama seperti contoh aslinya.
- **v3.10.2 — label tombol tengah ikut sembunyi saat tidak aktif** (persis
  contoh) + rapikan pratinjau.
- **v3.10.3 — navbar mengambang (floating pill)**: Crew menilai dua lingkaran
  oranye (gelembung + tombol +) terlihat aneh. Bar kini pil putih membulat
  yang melayang di atas konten (tidak menempel ke tepi bawah, bayangan
  lembut); hanya tombol tengah (+) yang oranye pekat; tab aktif ditandai pil
  oranye muda yang bergeser dengan transform + ikon naik sedikit + membesar +
  jadi oranye. Class `.nav-bubble` dihapus.
- **Tombol + tepat di tengah**: tab Quest dihapus dari navbar — kini kembali
  4 tab + tombol tengah dalam grid 5 kolom (2 kiri, tombol tengah, 2 kanan),
  jadi simetris. Sebelumnya 6 kolom (Quest menambah 1 di kanan) membuat
  tombol + bergeser dari tengah.
- **Quest hanya di Aksi Cepat**: baris "Quest Bulanan Tim" ditambahkan di
  Aksi Cepat dashboard (petugas/admin) dengan ikon Trophy — tidak lagi di
  navbar maupun grid Menu. Halaman /quest tetap ada; super admin tetap
  tanpa quest & banner.

### Quest jadi halaman sendiri & super admin fokus monitoring (v3.9, tanpa migrasi)

- **Halaman Quest sendiri** (`/quest`, ikon Trophy di navigasi bawah untuk
  petugas & admin, plus di grid Menu dashboard): kartu "Quest Bulanan Tim"
  (progres tim + klaim hadiah TKK) dan "Progres Quest Tim" (admin) pindah dari
  /pengaturan ke sini. Tombol "Tukar Hadiah" / "Lihat Hadiah" di kartu poin
  kini mengarah ke /quest.
- **Super admin tanpa quest & tanpa banner**: dashboard super admin tidak
  lagi menampilkan spanduk sapaan maupun kartu poin — fokus monitoring
  (statistik, verifikasi, laporan, kinerja petugas). Buka /quest sebagai
  super admin langsung dialihkan ke /dashboard. /pengaturan tidak lagi
  menampilkan kartu quest (pencapaian tetap di sana).
- **Layar putih di laptop**: halaman utama & login kini memakai latar biru
  muda (`bg-shell`) di luar kolom 480px — sebelumnya krem yang hampir putih
  sehingga kolom aplikasi nyaris tak terlihat di layar lebar — plus petunjuk
  "Dirancang untuk HP". Layar "Memuat…" di AppShell diganti layar bermerek
  hijau (logo + "Memuat GEMBBIRA…") agar tidak terlihat seperti halaman
  putih kosong bila pemeriksaan sesi agak lama. Bila layar tetap putih,
  coba muat ulang keras (Ctrl+Shift+R) — chunk JS lama yang tersimpan bisa
  membuat halaman gagal tampil setelah deploy baru.

### UI/UX kit AgroPulse — ilustrasi gambar raster, layout persis kit (v3.8, tanpa migrasi)

- **Bukan SVG lagi**: seluruh ilustrasi kini gambar raster (WebP, gaya
  ilustrasi datar yang sama dengan kit) di `public/images/` — `hero-welcome`
  (rumah kaca, petani bertopi memegang HP, drone membawa paket, tanah bibit),
  `banner-farm` (lumbung merah, traktor, sapi, petani, pegunungan),
  `thumb-ayam` (kandang ayam merah + ayam + tempat pakan) dan `thumb-tanaman`
  (rumah kaca + gembor menyiram). `components/farm-illustration.tsx` dihapus.
  Gambar dibuat dari gambar contoh kit sebagai referensi gaya, bukan aset
  asli kit — jadi tampilannya sangat mirip, bukan 100% piksel-identik.
- **Halaman utama ala layar 1 kit**: judul besar ekstra tebal
  ("Selamat Datang di GEMBBIRA"), gambar hero memenuhi kartu, tombol "Mulai"
  berupa pil putih yang menempel di bawah gambar (seperti tombol "Get Started"
  di kit), lalu "Lihat cara kerja".
- **Dashboard ala layar 2–3 kit**: spanduk berupa gambar ladang penuh dengan
  sapaan "Hai, {nama}" + tanggal berwarna putih di atas gambar, chip
  "Kondisi Kandang" dan "Jadwal Hari Ini" menempel di bawah gambar;
  "Aksi Cepat" kini baris vertikal (ikon lingkaran, judul + deskripsi,
  lencana "+25 pts" di kanan) seperti "Quick Actions" kit; kartu poin dengan
  tombol pil ("Cara dapat poin" outline, "Tukar Hadiah" oranye); kartu tugas
  piket memakai miniatur gambar + lencana poin + status (titik hijau
  "Berjalan"/"Selesai") + tautan "Lihat detail ›" + jam piket.
- Font tetap Plus Jakarta Sans (sudah mirip font kit); palet dan sistem poin
  sama seperti v3.7.

### UI/UX kit AgroPulse — poin, tingkat member & ilustrasi ladang (v3.7, tanpa migrasi)

- **Gaya visual kit**: palet dasar (tema "Kebun", dulu "Hutan") kini langit
  biru + tombol oranye + hijau status + krem hangat; kartu membulat
  (`rounded-3xl`), tombol lapor di tengah navigasi bawah jadi oranye.
  Tema Laut/Senja/Anggur tetap sebagai pilihan dan menimpa token yang sama.
- **Ilustrasi SVG asli** (`components/farm-illustration.tsx`): adegan
  sambutan (petani bertopi, rumah kaca, drone, ayam), spanduk dashboard
  (lumbung merah, ladang, pagar), dan miniatur kartu tugas (kandang ayam /
  rumah kaca). Warna ilustrasi sengaja tetap, tidak mengikuti tema profil.
- **Halaman utama**: hero jadi kartu langit biru berilustrasi dengan judul
  "Selamat Datang di GEMBBIRA" dan tombol oranye "Mulai".
- **Dashboard gaya kit**: spanduk sapaan "Hai, {nama}" + tanggal + chip
  "Kondisi Kandang" (Optimal / Menunggu verifikasi / Belum ada laporan) dan
  "Jadwal Hari Ini"; kartu poin dengan tingkat member; "Aksi Cepat" 6 jenis
  tugas (atau Verifikasi/Riwayat untuk super admin) dengan lencana "+25 pts";
  "Tugas Piket Hari Ini" sebagai kartu geser horizontal berminiatur, lencana
  poin, status Selesai/Berjalan, dan jam piket (hanya jadwal weekday hari ini).
- **Sistem poin** (`lib/points.ts`, dihitung live, tanpa tabel baru):
  laporan disetujui = 25 poin, terkirim = 10 poin, ditolak = 0. Tingkat:
  Bronze 0, Silver 500, Gold 1000, Platinum 2500; kartu menampilkan progres
  ke tingkat berikutnya. Untuk petugas poinnya dari laporan sendiri; untuk
  admin/super_admin dari semua laporan ("Poin Tim"). Tombol "Tukar Hadiah"
  mengarah ke quest bulanan tim di /pengaturan (hadiah TKK tetap diklaim di sana).
- Skeleton dashboard mengikuti layout baru (spanduk, kartu poin, aksi cepat,
  kartu tugas).

### Quest bulanan tim + klaim hadiah TKK (migrasi 0009, v3.6)

- **Quest tim, bukan perorangan**: progres quest dihitung dari laporan
  SEMUA anggota satu tim piket (PJ + anggota, satu weekday Senin–Kamis)
  dalam bulan berjalan WIB. PJ dan anggota melihat progres yang sama di
  `/pengaturan` (kartu "Quest Bulanan Tim" — nama tim, PJ, jumlah anggota).
- **Reset tiap tanggal 1**: quest dihitung live dari `performed_at` bulan
  berjalan; tanggal 1 bulan berikutnya progres kembali 0 dan quest bisa
  diklaim lagi.
- **5 quest bulanan** (`lib/quests.ts` `MONTHLY_TEAM_QUESTS`, laporan
  ditolak tidak dihitung):
  - Pakan Teratur — tim 12 laporan pakan → hadiah **Juru Ayam**
  - Telur Tercatat — tim 4 laporan catat telur → **Juru Ayam**
  - Kebun Tersiram — tim 12 laporan penyiraman → **TKK Berkebun**
  - Kebun Terawat — tim 6 laporan rumput + hama → **TKK Berkebun**
  - Tim Serba Bisa — tim menyelesaikan 6 jenis tugas → **TKK Berkebun + Juru Ayam**
- **Klaim hadiah**: bila quest selesai, tombol "Klaim Hadiah" muncul;
  klaim tercatat di tabel `user_quest_claims` (satu pengguna, satu quest,
  sekali per bulan — kunci unik `user_id, quest_key, period`). Klaim
  kedua di bulan yang sama ditolak halus ("sudah pernah diklaim").
  Kartu menampilkan "Diklaim ✓ tanggal" sesudahnya.
- **Tim bisa saling melihat**: migrasi 0009 menambah kebijakan RLS
  `schedules_read_team` dan `reports_read_team` — anggota tim dapat
  melihat jadwal & laporan teman satu timnya (bukan tim lain), lewat
  fungsi `SECURITY DEFINER` `my_team_weekdays()` /
  `my_team_member_ids()` agar tidak rekursi RLS. Admin tetap melihat semua.
- **Pantauan admin**: kartu "Progres Quest Tim" di `/pengaturan`
  (admin/super_admin) menampilkan keempat tim dengan PJ, jumlah anggota,
  laporan bulan ini, quest selesai x/5, dan hadiah yang sudah diklaim.
- Quest mingguan lama (reset Senin, perorangan) diganti sistem ini.
  Pencapaian (8 lencana permanen) tidak berubah. Tim Pramuka Jumat–Sabtu
  tidak punya quest tim karena tidak ada akun siswa perorangan.

### Notifikasi jadi toast + hapus notifikasi (migrasi 0008, v3.5)

- **Notifikasi sebagai toast**: notifikasi baru yang masuk selagi aplikasi
  dibuka langsung muncul sebagai toast (ikon lonceng, tampil 6 detik,
  ketuk untuk membuka `/notifikasi`). `AppShell` memeriksa notifikasi tiap
  30 detik; polling pertama jadi baseline sehingga notifikasi lama tidak
  ikut muncul sebagai toast, dan saat pengguna sedang di halaman
  `/notifikasi` toast tidak ditampilkan (daftarnya sudah terlihat).
- **Hapus notifikasi**: tiap item di `/notifikasi` punya tombol tempat
  sampah; ada juga tombol "Hapus sudah dibaca" untuk membersihkan semua
  notifikasi yang sudah dibaca sekaligus — supaya daftar tidak menumpuk.
  Hanya notifikasi milik sendiri yang bisa dihapus (RLS).
- **Migrasi 0008** (`supabase/migrations/0008_notifications_delete.sql`):
  menambahkan kebijakan `notifications_delete_own` (delete hanya
  `user_id = auth.uid()`). Jalankan di Supabase SQL Editor — tanpa itu,
  tombol hapus gagal dengan pesan "butuh migrasi 0008".

### Splash screen, notifikasi login siswa, progres quest siswa, Excel Riwayat & perbaikan logout Riwayat (v3.4)

- **Perbaikan bug "keluar dari aplikasi" di Riwayat super admin**: `AppShell`
  sebelumnya mengarahkan ke `/login` begitu halaman dibuka, sebelum pemeriksaan
  sesi selesai (`user` masih `null` saat `loading`). Sekarang pengalihan
  menunggu `loading` selesai (`!loading && !user`); halaman `/login` juga
  mengembalikan pengguna yang sudah masuk ke `/dashboard`. Selain itu,
  `AuthProvider` tidak lagi menghapus profil saat `getMe` gagal sesaat
  (mis. Supabase lambat) — profil hanya dihapus bila sesi benar-benar
  tidak valid (401) atau profil belum ada (404).
- **Splash screen**: saat aplikasi dibuka, tampil layar hijau GEMBBIRA
  (logo Sprout + tagline + bilah loading) selama sesi diperiksa (minimal
  ~0,9 detik), lalu menghilang dengan fade. Komponen `components/splash.tsx`
  dipasang di root layout sehingga muncul di semua halaman.
- **Notifikasi login siswa ke super admin**: saat seorang siswa (petugas)
  login sungguhan (`SIGNED_IN`), aplikasi menyisipkan notifikasi
  "Siswa login — \<nama\> baru saja masuk ke aplikasi" untuk semua super
  admin aktif (fungsi `notifyStudentLogin()` di `lib/api.ts`; RLS
  `notifications_insert` memang mengizinkan petugas memberi tahu
  super_admin). Sekali per sesi browser (penanda `sessionStorage`,
  dihapus saat logout) — lanjutkan sesi / refresh token tidak memicu
  notifikasi lagi.
- **Progres Quest Siswa di Pengaturan (admin/super_admin)**: kartu baru yang
  menampilkan semua siswa beserta progres quest mingguan mereka
  (laporan x/5, jenis tugas x/6, hari aktif x/3, total & disetujui, jumlah
  lencana x/8) dengan bilah progres, diurutkan dari yang paling aktif.
  Dihitung dari laporan, foto, dan `user_achievements` lewat fungsi baru
  `listAllAchievements()`.
- **Unduh Excel di Riwayat (super admin)**: tombol "Unduh Excel" di kartu
  Daftar Laporan — mengunduh laporan sesuai filter saat ini (jenis,
  petugas, tanggal; maks. 500 baris) sebagai `.xlsx` (paket `xlsx`,
  dimuat dinamis agar tidak membebani bundle awal). Kolom: Tanggal,
  Petugas, Jenis Tugas, Target, Jumlah, Satuan, Status, Catatan; nama
  file `laporan-gembbira-YYYY-MM-DD.xlsx`.

### Kustomisasi profil di Profil juga + animasi tema + skeleton dashboard (v3.3)

- Kartu **Foto Profil** dan **Tema** dipindah ke komponen bersama
  `components/profile-custom.tsx` sehingga tersedia identik di `/pengaturan`
  dan `/profil` (tidak ada duplikasi logika).
- **Tema kini spesifik per pilihan**: setiap tema menimpa seluruh token —
  latar (`cream`), kartu (`card`), teks (`ink`), teks redup (`muted`),
  garis (`border`), aksen (`forest`/`primary`/`light`), dan latar luar
  (`shell`) — jadi Laut terasa biru, Senja hangat, Anggur ungu, bukan
  sekadar tombol berubah warna. Warna hardcoded yang tersisa (badge merah,
  hijau toast, seri "Lainnya" di grafik) memang sengaja tetap.
- **Animasi ganti tema** (`lib/theme.ts`): di browser modern memakai View
  Transitions API — tema baru menyapu masuk sebagai lingkaran yang
  mengembang dari tombol yang diketuk (keyframes `theme-wipe` di
  `globals.css`); browser lama memakai fallback transisi warna 0,5 detik
  lewat class `theme-animating`.
- **Skeleton dashboard**: saat memuat, `/dashboard` menampilkan blok
  berdenyut (`animate-pulse`) yang mengikuti bentuk layout asli — 7 kartu
  statistik, kartu per-tugas, grafik, jadwal, aktivitas, dokumentasi,
  kinerja, dan menu — bukan lagi teks "Memuat dashboard…".

### Kustomisasi profil, tema, pencapaian & quest (migrasi 0007, v3.2)

Semua diatur di `/pengaturan`:

- **Foto profil**: unggah gambar (dikompres otomatis) ke bucket PUBLIC
  `avatars` dengan path `<user_id>/avatar.jpg`; URL publiknya disimpan di
  `profiles.avatar_url` dan tampil di header, halaman Profil, dan
  verifikasi laporan. Bisa diganti atau dihapus kapan saja.
- **Tema**: 4 pilihan warna — Hutan (default), Laut, Senja, Anggur.
  Disimpan di `profiles.theme`, diterapkan lewat `data-theme` di `<html>`
  dan menimpa token warna Tailwind (`--color-forest`, `--color-primary`,
  `--color-light`) di `globals.css`. Seluruh aplikasi ikut berubah warna.
- **Pencapaian** (8 lencana, definisi di `lib/quests.ts`): Laporan Pertama,
  Rajin Melapor (10), Legenda Piket (50), Serba Bisa (6 jenis tugas),
  3/7 Hari Beruntun, Paling Terpercaya (5 disetujui), Fotografer Andal
  (10 foto). Dihitung dari laporan & foto pengguna; yang baru diraih
  disimpan permanen di tabel `user_achievements` (RLS: baca milik sendiri
  atau admin, tulis milik sendiri).
- **Quest mingguan** (reset tiap Senin, dihitung live dari `performed_at`
  minggu berjalan WIB): 5 laporan, semua 6 jenis tugas, aktif 3 hari.
  Ditampilkan sebagai bilah progres di `/pengaturan`.

### Super admin hanya memverifikasi (migrasi 0005)

- Super admin **tidak bisa mengirim laporan**: tombol Lapor di navigasi
  diganti tombol Verifikasi, halaman `/lapor` dan form laporan menampilkan
  arahan ke Verifikasi, dan `createReport` menolak dengan 403.
- Aturan ditegakkan juga di database (RLS migrasi 0005): insert
  `activity_reports` dan `activity_photos` ditolak untuk super_admin.
- Verifikasi tidak berubah: admin dan super_admin tetap bisa menyetujui /
  menolak laporan di `/verifikasi`.

### Keamanan — RLS adalah satu-satunya penjaga (migrasi 0004)

Karena tidak ada backend, semua aturan akses tinggal di database:

- Petugas hanya membaca/membuat laporan miliknya; hanya admin yang bisa
  mengubah status laporan + membuat verifikasi.
- Petugas boleh mengubah laporannya sendiri yang berstatus `rejected`
  (dan mengembalikannya ke `pending_verification`).
- Jadwal: petugas hanya jadwalnya; admin CRUD semua. Sejak v3.6, anggota
  tim piket juga bisa membaca jadwal & laporan teman satu timnya (weekday
  yang sama) untuk progres quest tim.
- Kandang/lahan: baca semua yang login, tulis hanya admin.
- Notifikasi: baca hanya milik sendiri; insert hanya oleh admin, atau
  siapa pun yang memberi tahu admin/super_admin.
- Foto Storage: upload hanya ke path berawalan `user_id` sendiri; baca
  hanya pemilik atau admin.
- Profil: pengguna hanya boleh mengubah nama, foto profil, dan tema
  sendiri (role & status aktif tidak bisa diubah sendiri); admin hanya
  mengelola petugas; super_admin mengelola semua.
- Foto profil (bucket `avatars`, publik): upload/update/hapus hanya ke
  path berawalan `user_id` sendiri; baca publik (tampil di header).
- Pencapaian: baca milik sendiri atau admin; tulis hanya milik sendiri.
- Klaim quest: baca milik sendiri atau admin; tulis (klaim) hanya milik
  sendiri, sekali per quest per bulan.
- Trigger `handle_new_user()`: akun Auth baru otomatis mendapat profil
  (role `petugas`, aktif). Profil yang sudah ada tidak tersentuh.

## Menjalankan lokal

```bash
./setup.sh            # install frontend, salin .env bila belum ada, cek env var
./setup.sh --dev      # frontend :3000
./setup.sh --build    # build frontend (verifikasi)
./run.sh              # sama dengan ./setup.sh --dev
```

### 1. Supabase (sekali saja)

1. Buat project di https://supabase.com/dashboard
2. SQL Editor → jalankan **berurutan**: `supabase/migrations/0001_init.sql`,
   `0002_api.sql`, `0003_piket.sql`, `0004_supabase_only.sql`, lalu
   **`0005_super_admin_verify_only.sql`** (super admin hanya memverifikasi),
   **`0006_report_email_trigger.sql`** (email laporan baru — jalankan
   setelah Edge Function `notify-report` di-deploy, lihat
   `supabase/functions/notify-report/README.md`), dan
   **`0007_profile_custom.sql`** (foto profil, tema, pencapaian —
   migrasi ini membuat bucket `avatars` sendiri, tidak perlu dibuat manual).
3. (Opsional) `supabase/seed.sql` untuk kandang/lahan awal.
4. (Piket) `supabase/piket/seed_piket.sql` untuk 40 siswa + 84 jadwal —
   baca peringatan akun siswa di bagian "Jadwal Piket" di atas.
4. Storage → buat bucket **PRIVATE** `activity-documentation`.
5. Authentication → Users → **Add user** → buat pengguna pertama, centang
   **Auto Confirm User**. Profil dibuat otomatis oleh trigger; ubah
   `role` menjadi `super_admin` di Table Editor → `profiles`
   (atau lewat SQL: `update profiles set role = 'super_admin' where
   email = 'email@kamu';`).

### 2. Env var

Hanya DUA variabel, di frontend (`.env.local`, dari `.env.example`):

```
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
```

Tanpa nilai ini, frontend menampilkan **layar error setup produksi**
(menyebut env yang hilang dan tempat mengisinya) — tidak ada data palsu.
**Jangan pernah** menaruh service_role key di frontend.

## Deploy ke Vercel

Hanya frontend (Next.js) yang di-deploy — tidak ada backend. Panduan
lengkap, tabel env var, dan test kit ada di
**[DEPLOY_VERCEL.md](DEPLOY_VERCEL.md)**. Ringkasnya: push ke GitHub →
Import di Vercel → set 2 env var di atas → Deploy → tes dengan
`bash scripts/test-vercel.sh https://<domain-kamu>`.

> **Catatan v3.0 (9 Des 2026):** folder `backend/` dan `api/` di repo ini
> adalah **peninggalan v2.x yang belum terhapus** (GitHub App tidak bisa
> menghapus banyak file sekaligus). Keduanya **sudah tidak terpakai**:
> `vercel.json` hanya berisi framework `nextjs`, `package.json` sudah
> tidak berisi dependensi backend, dan `api/index.js` diganti penanda
> 410. Untuk membersihkan sepenuhnya, dari laptop jalankan di folder repo:
>
> ```bash
> rm -rf backend api
> git add -A && git commit -m "Hapus folder backend + api peninggalan v2.x" && git push origin main
> ```
>
> Folder `backend/` di mesin ini juga masih berisi `node_modules/` dan
> `dist/` lokal (tidak ter-commit) — hapus sekalian bila tidak perlu.

## Struktur

```
app/            # landing, login, dashboard, pakan, penyiraman, lapor,
                # jadwal, dokumentasi, verifikasi, riwayat, laporan,
                # petugas, pengaturan, profil, notifikasi
components/     # ui, app-shell (mobile), toast, photo-uploader,
                # report-form, report-list, weekly-chart, ConfigError
lib/            # types, utils, validations, image (kompres+EXIF),
                # supabase (Auth+DB+Storage), config, api (Supabase
                # langsung, tanpa backend), auth, time (zona WIB)
api/            # PENINGGALAN v2.x: api/index.js kini hanya penanda 410
                # (lihat catatan v3.0 di atas; akan dihapus)
backend/        # PENINGGALAN v2.x: kode Express lama, sudah tidak terpakai
                # (lihat catatan v3.0 di atas; akan dihapus)
vercel.json     # framework nextjs saja (tanpa buildCommand/functions/rewrites)
scripts/test-vercel.sh # tes deployment (halaman 200, /api/index 410)
DEPLOY_VERCEL.md # panduan deploy Vercel (frontend saja) + checklist tes
supabase/       # migrations/0001_init.sql, 0002_api.sql, 0003_piket.sql,
                # 0004_supabase_only.sql, seed.sql, piket/
setup.sh run.sh # setup & jalankan frontend saja
```

## Verifikasi (9 Des 2026, v3.0, dilakukan di mesin ini)

- Frontend `npm run build`: **lolos, 22/22 halaman** (termasuk
  `_not-found`; 19 halaman konten + duplikasi internal saat generate).
- Grep di `app/ lib/ components/` (pola: `localhost:4000`, `/api/v1`,
  `NEXT_PUBLIC_API_URL`, referensi backend fungsional) → **tidak ada
  hasil** (yang tersisa hanya komentar yang menjelaskan penghapusan).
- `createUser` hanya tersisa sebagai stub penolak di `lib/api.ts`;
  tidak ada halaman yang mengimpornya.
- Dependensi backend (`express`, `cors`, `helmet`, `multer`,
  `express-rate-limit`, `dotenv`, `@types/*` terkait) sudah dihapus
  dari root `package.json`; script `build:vercel` dihapus.
- Deploy Vercel + tes live menyusul setelah push (lihat laporan v3.0).

## Keterbatasan

- Butuh project Supabase asli + migrasi 0004 untuk menampilkan data;
  tanpa migrasi 0004, trigger profil & kebijakan RLS/Storage baru belum ada.
- Notifikasi pengingat jadwal (cron) **nonaktif** di v3.0 — perlu Supabase
  Edge Function (atau pg_cron) untuk menghidupkannya lagi. Notifikasi
  event (laporan masuk/diverifikasi) tetap jalan.
- Notifikasi masih in-app (polling 30 detik); belum ada Web Push.
- Pembuatan akun hanya lewat Supabase Dashboard (tidak bisa dari aplikasi).
- Perilaku di HP asli (kamera, safe-area, keyboard) belum diuji di perangkat
  fisik — hanya dari sisi kode mengikuti skill `mobile-native`.
