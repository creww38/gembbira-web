"use client";
import { CheckCircle2, Flag, Flame, Lock, Trophy } from "lucide-react";
import { Accordion, AccordionItem } from "@/components/accordion";
import { Card } from "@/components/ui";
import { ACHIEVEMENTS } from "@/lib/quests";

/** Halaman pratinjau sementara untuk verifikasi visual akordeon pencapaian. */
export default function AchievePreview() {
  const earned = new Map<string, string>([
    ["laporan_pertama", "2026-12-10T00:00:00+07:00"],
    ["rajin_10", "2026-12-15T00:00:00+07:00"],
  ]);
  const icons: Record<string, typeof Flag> = { laporan_pertama: Flag, rajin_10: Flame };
  return (
    <main className="mx-auto min-h-dvh w-full max-w-md bg-cream p-4">
      <Card className="p-5">
        <h2 className="flex items-center gap-2 font-bold">
          <Trophy className="size-5 text-primary" /> Pencapaian
        </h2>
        <p className="mt-1 text-xs text-muted">
          Lencana diraih otomatis dari laporanmu — {earned.size} dari {ACHIEVEMENTS.length} sudah diraih.
          Ketuk lencana untuk membaca penjelasan cara meraihnya.
        </p>
        <Accordion
          className="mt-2"
          defaultValue={[ACHIEVEMENTS.find((a) => !earned.has(a.key))?.key ?? ACHIEVEMENTS[0].key]}
        >
          {ACHIEVEMENTS.map((a) => {
            const Icon = icons[a.key] ?? Trophy;
            const when = earned.get(a.key);
            return (
              <AccordionItem
                key={a.key}
                value={a.key}
                title={a.title}
                subtitle={a.desc}
                icon={
                  <span
                    aria-hidden
                    className={`flex size-9 shrink-0 items-center justify-center rounded-xl border-2 ${
                      when ? "border-primary/50 bg-light text-primary" : "border-border bg-cream text-muted"
                    }`}
                  >
                    <Icon className="size-5" />
                  </span>
                }
                trailing={
                  when ? (
                    <CheckCircle2 aria-label="Sudah diraih" className="size-5 shrink-0 text-forest" />
                  ) : (
                    <Lock aria-label="Belum diraih" className="size-4 shrink-0 text-muted/60" />
                  )
                }
              >
                <p>{a.detail}</p>
                <p className={`mt-2 text-[13px] font-semibold ${when ? "text-primary" : "text-muted"}`}>
                  {when
                    ? `Diraih ${new Date(when).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`
                    : "Belum diraih — semangat, kamu bisa!"}
                </p>
              </AccordionItem>
            );
          })}
        </Accordion>
      </Card>
    </main>
  );
}
