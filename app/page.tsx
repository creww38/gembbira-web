import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Brush,
  Bug,
  CalendarDays,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Droplets,
  Egg,
  FileSpreadsheet,
  Leaf,
  Ruler,
  Sprout,
  UtensilsCrossed,
} from "lucide-react";
import { Button } from "@/components/ui";

const FITUR = [
  {
    icon: UtensilsCrossed,
    title: "Monitoring Pakan",
    desc: "Laporan pemberian pakan per kandang, lengkap dengan jenis dan jumlah pakan.",
  },
  {
    icon: Droplets,
    title: "Monitoring Penyiraman",
    desc: "Laporan penyiraman per lahan dan jenis tanaman, dengan jumlah air.",
  },
  {
    icon: ClipboardCheck,
    title: "Verifikasi Admin",
    desc: "Admin memeriksa foto dan menyetujui atau menolak laporan dengan catatan.",
  },
  {
    icon: Camera,
    title: "Dokumentasi Foto",
    desc: "Setiap aktivitas wajib foto bukti dari HP — tercatat waktunya oleh server.",
  },
  {
    icon: CalendarDays,
    title: "Jadwal Piket",
    desc: "Jadwal piket Senin–Sabtu tersusun rapi; setiap siswa tahu gilirannya.",
  },
  {
    icon: FileSpreadsheet,
    title: "Laporan & Unduhan",
    desc: "Riwayat lengkap dengan filter, plus unduh laporan sebagai Excel atau CSV.",
  },
];

const TUGAS = [
  { icon: UtensilsCrossed, label: "Pemberian Pakan" },
  { icon: Droplets, label: "Penyiraman" },
  { icon: Brush, label: "Bersihkan Kotoran" },
  { icon: Egg, label: "Catat Telur" },
  { icon: Leaf, label: "Bersihkan Rumput" },
  { icon: Bug, label: "Pantau Hama" },
  { icon: Ruler, label: "Ukur Pertumbuhan" },
];

const LANGKAH = [
  {
    n: 1,
    title: "Terjadwal",
    desc: "Admin menyusun jadwal pakan pagi/sore dan siram pagi/sore untuk setiap petugas.",
  },
  {
    n: 2,
    title: "Dikirim",
    desc: "Petugas mengerjakan tugas, lalu mengirim laporan dengan foto bukti dari HP.",
  },
  {
    n: 3,
    title: "Terverifikasi",
    desc: "Admin memeriksa foto dan menyetujui atau menolak — riwayat tetap tersimpan.",
  },
];

const PIKET = [
  { hari: "Senin", pj: "Zaini Miftah & Nurul Alpiani" },
  { hari: "Selasa", pj: "Abdul Aziz & Ardila Pasha" },
  { hari: "Rabu", pj: "Revan Sukma Muchlisin & Alifia Zahra Asita" },
  { hari: "Kamis", pj: "Zaenul Asikin & Intan Ramadhani" },
];

export default function Landing() {
  return (
    <div className="min-h-dvh bg-cream">
      {/* Header web biasa: logo + navigasi + tombol masuk */}
      <header className="sticky top-0 z-40 border-b border-border bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex size-10 items-center justify-center rounded-xl bg-forest text-white">
              <Sprout className="size-6" />
            </span>
            <span className="text-lg font-bold tracking-wide text-ink">GEMBBIRA</span>
          </Link>
          <nav className="hidden items-center gap-7 text-[15px] font-semibold text-muted md:flex">
            <a href="#fitur" className="transition-colors hover:text-ink">
              Fitur
            </a>
            <a href="#dokumentasi" className="transition-colors hover:text-ink">
              Dokumentasi
            </a>
            <a href="#cara-kerja" className="transition-colors hover:text-ink">
              Cara Kerja
            </a>
            <a href="#jadwal" className="transition-colors hover:text-ink">
              Jadwal Piket
            </a>
          </nav>
          <Link href="/login">
            <Button>Masuk</Button>
          </Link>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="bg-gradient-to-b from-sky-200 via-sky-100 to-cream">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:py-20">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-sm font-semibold text-sky-800">
                <Leaf className="size-4" /> Peternakan &amp; Pertanian
              </p>
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl">
                Selamat Datang
                <br />
                di GEMBBIRA
              </h1>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink/70">
                Grow Better, Build Smarter — pantau pemberian pakan ayam dan penyiraman tanaman, dengan dokumentasi
                foto sebagai bukti kerja petugas di lapangan.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/login">
                  <Button size="lg" className="gap-2">
                    Mulai <ArrowRight className="size-5" />
                  </Button>
                </Link>
                <a href="#cara-kerja">
                  <Button size="lg" variant="outline">
                    Lihat cara kerja
                  </Button>
                </a>
              </div>
              <p className="mt-5 flex items-start gap-2 text-sm text-ink/60">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                Tanpa IoT, tanpa sensor — fokus pada aktivitas, dokumentasi, dan verifikasi.
              </p>
            </div>
            <div className="relative">
              <div className="overflow-hidden rounded-3xl shadow-xl">
                <Image
                  src="/images/hero-welcome.webp"
                  alt="Ilustrasi rumah kaca, petani bertopi memegang HP, dan drone membawa paket"
                  width={1200}
                  height={900}
                  priority
                  className="w-full"
                />
              </div>
              <div className="absolute -bottom-4 left-4 flex items-center gap-3 rounded-2xl border border-border bg-white px-4 py-3 shadow-lg sm:left-6">
                <UtensilsCrossed className="size-5 shrink-0 text-primary" />
                <div>
                  <p className="text-sm font-bold text-ink">Pakan pagi · Kandang A</p>
                  <p className="text-xs font-semibold text-forest">Terverifikasi</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Statistik singkat */}
        <section className="border-b border-border bg-white">
          <div className="mx-auto grid w-full max-w-6xl grid-cols-3 divide-x divide-border px-4 sm:px-6">
            {[
              { n: "40", label: "Siswa piket Senin–Kamis" },
              { n: "7", label: "Jenis tugas piket" },
              { n: "6 hari", label: "Jadwal piket per minggu" },
            ].map((s) => (
              <div key={s.label} className="px-3 py-6 text-center sm:py-8">
                <p className="text-2xl font-extrabold text-ink sm:text-3xl">{s.n}</p>
                <p className="mt-1 text-xs font-medium text-muted sm:text-sm">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Fitur */}
        <section id="fitur" className="scroll-mt-20">
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
            <h2 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Fitur utama</h2>
            <p className="mt-2 max-w-2xl text-muted">
              Semua yang dibutuhkan untuk memantau pemeliharaan ayam dan tanaman holtikultura — dari jadwal sampai
              laporan terverifikasi.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FITUR.map((f) => (
                <div key={f.title} className="rounded-3xl border border-border bg-white p-6 shadow-sm">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-light text-forest">
                    <f.icon className="size-6" />
                  </span>
                  <h3 className="mt-4 font-bold text-ink">{f.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{f.desc}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-2">
              {TUGAS.map((t) => (
                <span
                  key={t.label}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3.5 py-2 text-sm font-semibold text-ink"
                >
                  <t.icon className="size-4 text-primary" />
                  {t.label}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Dokumentasi foto */}
        <section id="dokumentasi" className="scroll-mt-20 border-y border-border bg-white">
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
            <h2 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Dokumentasi Foto</h2>
            <p className="mt-2 max-w-2xl text-muted">
              Setiap aktivitas wajib foto bukti — kandang, lahan, dan lingkungan sekolah terdokumentasi.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                { src: "/images/thumb-ayam.webp", alt: "Ilustrasi kandang ayam", label: "Kandang ayam" },
                { src: "/images/thumb-tanaman.webp", alt: "Ilustrasi rumah kaca dan tanaman", label: "Lahan tanaman" },
                { src: "/images/banner-farm.webp", alt: "Ilustrasi lumbung dan ladang", label: "Lingkungan sekolah" },
              ].map((g) => (
                <figure key={g.label} className="overflow-hidden rounded-3xl border border-border bg-cream">
                  <Image src={g.src} alt={g.alt} width={800} height={533} className="aspect-[3/2] w-full object-cover" />
                  <figcaption className="bg-white px-4 py-3 text-sm font-semibold text-ink">{g.label}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* Cara kerja */}
        <section id="cara-kerja" className="scroll-mt-20">
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
            <h2 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Cara kerja</h2>
            <p className="mt-2 max-w-2xl text-muted">Tiga langkah sederhana dari jadwal sampai laporan terverifikasi.</p>
            <ol className="mt-8 grid gap-4 lg:grid-cols-3">
              {LANGKAH.map((s) => (
                <li key={s.title} className="rounded-3xl border border-border bg-white p-6 shadow-sm">
                  <span className="flex size-10 items-center justify-center rounded-full bg-forest text-base font-bold text-white">
                    {s.n}
                  </span>
                  <h3 className="mt-4 font-bold text-ink">{s.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{s.desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Jadwal piket */}
        <section id="jadwal" className="scroll-mt-20 border-y border-border bg-white">
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
            <h2 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Jadwal Piket</h2>
            <p className="mt-2 max-w-2xl text-muted">
              Senin–Kamis: 10 siswa piket per hari, 2 penanggung jawab (PJ) per hari. Jumat–Sabtu: Pramuka MTs
              Yatashi.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PIKET.map((d) => (
                <div key={d.hari} className="rounded-3xl border border-border bg-cream p-5">
                  <p className="text-sm font-semibold text-primary">{d.hari}</p>
                  <p className="mt-2 text-sm font-bold leading-snug text-ink">PJ: {d.pj}</p>
                  <p className="mt-1 text-xs text-muted">10 siswa piket</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section>
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
            <div className="rounded-3xl bg-forest px-6 py-10 text-white sm:px-10">
              <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
                <div>
                  <h2 className="text-2xl font-bold sm:text-3xl">Mulai pantau aktivitas hari ini.</h2>
                  <p className="mt-2 max-w-xl text-white/80">
                    Masuk dengan akun yang dibuat admin. Belum punya akun? Hubungi admin GEMBBIRA.
                  </p>
                </div>
                <Link href="/login" className="shrink-0">
                  <Button size="lg" className="bg-white text-forest hover:bg-cream">
                    Masuk
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
          <div>
            <Link href="/" className="flex items-center gap-2">
              <span className="flex size-10 items-center justify-center rounded-xl bg-forest text-white">
                <Sprout className="size-6" />
              </span>
              <span className="text-lg font-bold tracking-wide text-ink">GEMBBIRA</span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
              Grow Better, Build Smarter — monitoring pemeliharaan ayam dan tanaman holtikultura MA &amp; MTs
              Tarbiyatussyibyan.
            </p>
          </div>
          <nav className="flex flex-col gap-2 text-sm font-semibold text-muted">
            <a href="#fitur" className="transition-colors hover:text-ink">
              Fitur
            </a>
            <a href="#dokumentasi" className="transition-colors hover:text-ink">
              Dokumentasi
            </a>
            <a href="#cara-kerja" className="transition-colors hover:text-ink">
              Cara Kerja
            </a>
            <a href="#jadwal" className="transition-colors hover:text-ink">
              Jadwal Piket
            </a>
          </nav>
          <div className="text-sm text-muted">
            <p className="font-semibold text-ink">MA &amp; MTs Tarbiyatussyibyan</p>
            <p className="mt-1">Kayumanis, Kec. Tanah Sareal, Kota Bogor</p>
            <p className="mt-1">Asia/Jakarta (WIB)</p>
          </div>
        </div>
        <div className="border-t border-border py-4 text-center text-xs text-muted">
          GEMBBIRA · Grow Better, Build Smarter
        </div>
      </footer>
    </div>
  );
}
