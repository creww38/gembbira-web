// Halaman pratinjau visual SEMENTARA untuk memeriksa animasi navbar.
// Menampilkan kelima keadaan navbar (tiap tab aktif) sekaligus agar bisa
// dicek lewat screenshot. HAPUS file ini sebelum push ke GitHub.
import { BottomNav } from "@/components/bottom-nav";

const STATES = [
  { path: "/dashboard", label: "Beranda aktif" },
  { path: "/pakan", label: "Pakan aktif" },
  { path: "/lapor", label: "Lapor aktif (tombol +)" },
  { path: "/penyiraman", label: "Siram aktif" },
  { path: "/profil", label: "Profil aktif" },
];

export default function NavPreviewPage() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-[480px] bg-cream px-4 py-6">
      <h1 className="text-lg font-bold">Pratinjau navbar mengambang (5 keadaan)</h1>
      <p className="mb-6 text-sm text-muted">
        Bar putih membulat yang melayang di atas konten; hanya tombol + yang oranye pekat. Tab aktif ditandai
        pil oranye muda yang bergeser, ikonnya naik sedikit + jadi oranye.
      </p>
      <div className="space-y-10">
        {STATES.map((s) => (
          <section key={s.path} className="pt-8">
            <p className="mb-10 text-xs font-semibold text-muted">{s.label}</p>
            <BottomNav previewPath={s.path} static />
          </section>
        ))}
      </div>
    </main>
  );
}
