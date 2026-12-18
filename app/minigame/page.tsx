"use client";
/**
 * GEMBBIRA — Minigame khusus petugas/admin: Harvest Hollow, game
 * bertani 3D ko-op dua pemain (MIT, github.com/KrasimirKralev/
 * harvest-hollow), dimainkan dari server resmi pembuatnya lewat
 * iframe. Game butuh server Node yang hidup 24/7, jadi tidak bisa
 * ditanam langsung di GEMBBIRA (Supabase + Vercel); kebun permainan
 * tersimpan di server game dan terhapus bila 7 hari tidak dikunjungi.
 */
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Gamepad2, Loader2, Users } from "lucide-react";
import { AppShell, useCurrentUser } from "@/components/app-shell";
import { Alert } from "@/components/alert";
import { Button, Card } from "@/components/ui";

const GAME_URL = "https://harvest-hollow.up.railway.app";

export default function MinigamePage() {
  const user = useCurrentUser();
  const router = useRouter();
  const [loaded, setLoaded] = useState(false);

  // Khusus petugas/admin — super admin fokus monitoring (seperti Quest).
  useEffect(() => {
    if (user?.role === "super_admin") router.replace("/dashboard");
  }, [user, router]);

  if (!user || user.role === "super_admin") return null;

  return (
    <AppShell title="Minigame Kebun" subtitle="Istirahat sejenak, bertani virtual bareng teman.">
      <Alert
        variant="info"
        className="mb-4"
        title="Harvest Hollow — bertani berdua"
        description="Tanam, panen, pelihara hewan, dan bangun lembah bersama satu teman secara real-time. Buat kebun, lalu bagikan tautan undangannya ke teman piketmu."
        actions={{
          primary: {
            label: "Buka Layar Penuh",
            onPress: () => window.open(GAME_URL, "_blank", "noopener,noreferrer"),
          },
        }}
      />

      <Card className="relative overflow-hidden">
        {!loaded && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-cream text-muted">
            <Loader2 className="size-8 animate-spin text-primary" />
            <p className="text-sm font-medium">Memuat kebun virtual…</p>
          </div>
        )}
        <iframe
          src={GAME_URL}
          title="Harvest Hollow — minigame bertani"
          className="h-[68dvh] w-full border-0"
          allow="fullscreen; autoplay"
          onLoad={() => setLoaded(true)}
        />
      </Card>

      <div className="mt-4 space-y-3">
        <p className="flex items-start gap-2 text-sm leading-relaxed text-muted">
          <Users className="mt-0.5 size-4 shrink-0 text-primary" />
          Game ini untuk dua pemain dalam satu kebun yang sama. Undang teman lewat tautan di dalam game —
          satu menanam, satu memanen.
        </p>
        <p className="flex items-start gap-2 text-sm leading-relaxed text-muted">
          <Gamepad2 className="mt-0.5 size-4 shrink-0 text-primary" />
          Kebun permainan tersimpan di server game (bukan di GEMBBIRA) dan terhapus bila 7 hari tidak
          dikunjungi. Poin dan laporan piketmu tidak terpengaruh.
        </p>
        <Button
          variant="outline"
          pill
          block
          onClick={() => window.open(GAME_URL, "_blank", "noopener,noreferrer")}
        >
          <ExternalLink className="size-4" /> Main di Tab Baru
        </Button>
        <p className="text-center text-xs text-muted">
          Harvest Hollow oleh Krasimir Kralev, lisensi MIT.
        </p>
      </div>
    </AppShell>
  );
}
