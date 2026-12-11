import Image from "next/image";
import Link from "next/link";
import { Camera, CheckCircle2, ClipboardCheck, Droplets, Leaf, Sprout, UtensilsCrossed } from "lucide-react";
import { Button } from "@/components/ui";

const CONTOH = [
  { icon: UtensilsCrossed, text: "Pakan pagi · Kandang A", ok: "Terverifikasi" },
  { icon: Droplets, text: "Siram pagi · Lahan Sayur", ok: "Disetujui" },
  { icon: Camera, text: "Laporan menunggu verifikasi", ok: "Menunggu" },
];

const LANGKAH = [
  { title: "Terjadwal", desc: "Admin menyusun jadwal pakan pagi/sore dan siram pagi/sore untuk setiap petugas." },
  { title: "Dikirim", desc: "Petugas mengerjakan tugas, lalu mengirim laporan dengan foto bukti dari HP." },
  { title: "Terverifikasi", desc: "Admin memeriksa foto dan menyetujui atau menolak — riwayat tetap tersimpan." },
];

export default function Landing() {
  return (
    <div className="min-h-dvh bg-shell">
      <p className="hidden px-4 pb-1 pt-4 text-center text-xs text-muted sm:block">
        Dirancang untuk HP — buka di ponsel untuk pengalaman penuh
      </p>
      <div className="mx-auto w-full max-w-[480px] bg-cream shadow-[0_0_40px_rgba(23,37,28,0.08)]">
        <header className="flex items-center justify-between px-4 py-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex size-10 items-center justify-center rounded-xl bg-forest text-white">
              <Sprout className="size-6" />
            </span>
            <span className="text-lg font-bold tracking-wide text-ink">GEMBBIRA</span>
          </Link>
          <Link href="/login">
            <Button>Masuk</Button>
          </Link>
        </header>

        <main className="px-4 pb-10">
          <section className="mt-2 overflow-hidden rounded-3xl bg-gradient-to-b from-sky-300 via-sky-200 to-sky-100">
            <div className="px-5 pt-6">
              <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-sm font-semibold text-sky-800">
                <Leaf className="size-4" /> Peternakan &amp; Pertanian
              </p>
              <h1 className="mt-4 text-[2.6rem] font-extrabold leading-[1.05] tracking-tight text-ink">
                Selamat Datang
                <br />
                di GEMBBIRA
              </h1>
              <p className="mt-3 text-lg leading-relaxed text-ink/70">
                Grow Better, Build Smarter — pantau pemberian pakan ayam dan penyiraman tanaman, dengan dokumentasi
                foto sebagai bukti kerja petugas di lapangan.
              </p>
            </div>
            <div className="relative mt-4">
              <Image
                src="/images/hero-welcome.webp"
                alt="Ilustrasi rumah kaca, petani bertopi memegang HP, dan drone membawa paket"
                width={1200}
                height={900}
                priority
                className="w-full"
              />
              <div className="absolute inset-x-0 bottom-4 flex justify-center px-5">
                <Link href="/login" className="block w-full max-w-[320px]">
                  <span className="block rounded-full bg-white py-3.5 text-center text-lg font-bold text-ink shadow-lg">
                    Mulai
                  </span>
                </Link>
              </div>
            </div>
            <div className="space-y-3 px-5 pb-6 pt-4">
              <a href="#cara-kerja" className="block">
                <Button size="lg" variant="outline" className="w-full">
                  Lihat cara kerja
                </Button>
              </a>
              <p className="text-center text-sm text-ink/60">
                Tanpa IoT, tanpa sensor — fokus pada aktivitas, dokumentasi, dan verifikasi.
              </p>
            </div>
          </section>

          <section className="mt-6 rounded-3xl border border-border bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-muted">Hari ini, di lapangan</p>
              <span className="rounded-full bg-light px-2.5 py-1 text-xs font-semibold text-forest">Contoh tampilan</span>
            </div>
            <div className="mt-3 space-y-3">
              {CONTOH.map((r) => (
                <div key={r.text} className="flex items-center gap-3 rounded-xl bg-cream px-3 py-3">
                  <r.icon className="size-5 shrink-0 text-primary" />
                  <span className="flex-1 text-[15px] font-medium">{r.text}</span>
                  <span className="rounded-full bg-light px-2 py-0.5 text-xs font-semibold text-forest">{r.ok}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 flex items-start gap-2 text-sm text-muted">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
              Setiap laporan tercatat waktunya oleh server dan terhubung ke foto bukti — bukan sekadar klaim.
            </p>
            <p className="mt-2 text-xs text-muted">
              Ini contoh tampilan antarmuka. Data asli baru muncul setelah Anda masuk dengan akun Anda.
            </p>
          </section>

          <section className="mt-8">
            <h2 className="text-xl font-bold text-ink">Dokumentasi Foto</h2>
            <div className="mt-3 overflow-hidden rounded-3xl border border-border bg-light">
              <div className="grid grid-cols-3 gap-1 p-1">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl bg-card text-forest">
                    <Camera className="size-7" />
                    <span className="text-[11px] font-semibold">Foto bukti {i + 1}</span>
                  </div>
                ))}
              </div>
              <p className="bg-white px-4 py-3 text-sm font-medium text-ink">
                Setiap aktivitas wajib foto bukti
              </p>
            </div>
            <ul className="mt-2 divide-y divide-border rounded-2xl border border-border bg-white">
              {[
                { icon: UtensilsCrossed, title: "Monitoring Pakan", desc: "Laporan pemberian pakan per kandang, lengkap dengan jenis dan jumlah pakan." },
                { icon: Droplets, title: "Monitoring Penyiraman", desc: "Laporan penyiraman per lahan dan jenis tanaman, dengan jumlah air." },
                { icon: ClipboardCheck, title: "Verifikasi Admin", desc: "Admin memeriksa foto dan menyetujui atau menolak laporan dengan catatan." },
              ].map((f) => (
                <li key={f.title} className="flex gap-3 px-4 py-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-light text-forest">
                    <f.icon className="size-6" />
                  </span>
                  <span>
                    <span className="block font-bold text-ink">{f.title}</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-muted">{f.desc}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section id="cara-kerja" className="mt-8">
            <h2 className="text-xl font-bold text-ink">Cara kerja</h2>
            <ol className="relative mt-5 space-y-6 border-l-2 border-forest/30 pl-6">
              {LANGKAH.map((s, i) => (
                <li key={s.title} className="relative">
                  <span className="absolute -left-[37px] flex size-8 items-center justify-center rounded-full bg-forest text-sm font-bold text-white">
                    {i + 1}
                  </span>
                  <h3 className="font-bold text-ink">{s.title}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-muted">{s.desc}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="mt-8 rounded-3xl bg-forest px-6 py-8 text-white">
            <h2 className="text-2xl font-bold">Mulai pantau aktivitas hari ini.</h2>
            <p className="mt-2 text-white/80">
              Masuk dengan akun yang dibuat admin. Belum punya akun? Hubungi admin GEMBBIRA.
            </p>
            <Link href="/login" className="mt-5 block">
              <Button size="lg" className="w-full bg-white text-forest">
                Masuk
              </Button>
            </Link>
          </section>
        </main>
        <footer className="border-t border-border px-4 py-6 text-center text-sm text-muted">
          GEMBBIRA · Grow Better, Build Smarter · Asia/Jakarta (WIB)
        </footer>
      </div>
    </div>
  );
}
