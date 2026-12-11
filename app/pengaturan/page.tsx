"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck, CalendarCheck, CalendarRange, Camera, Crown, Flag, Flame, Gift,
  Sparkles, Trophy, Users,
} from "lucide-react";
import { AppShell, useCurrentUser } from "@/components/app-shell";
import { FotoProfilCard, TemaCard } from "@/components/profile-custom";
import { Button, Card, Field, Input } from "@/components/ui";
import { useToast } from "@/components/toast";
import { useAuth } from "@/lib/auth";
import {
  awardAchievements, claimQuest, createCoop, createPlot, deleteCoop, deletePlot, getHealth,
  getMyTeam, listAllQuestClaims, listCoops, listMyAchievements,
  listMyQuestClaims, listPhotos, listPlots, listReports, listSchedules, listUsers,
  type HealthStatus, type QuestClaim, type TeamInfo,
} from "@/lib/api";
import { supabaseUrl } from "@/lib/config";
import {
  ACHIEVEMENTS, WEEKDAY_NAMES, computeStats, computeTeamQuestProgress,
  currentMonthPeriod, earnedKeys, monthLabel, reportsInMonth,
  type TeamQuestDef, type TeamQuestProgress,
} from "@/lib/quests";
import type { Coop, FarmPlot, UserAchievement } from "@/lib/types";

const ACHIEVEMENT_ICONS: Record<string, typeof Flag> = {
  laporan_pertama: Flag,
  rajin_10: Flame,
  legenda_50: Crown,
  serba_bisa: Sparkles,
  beruntun_3: CalendarCheck,
  beruntun_7: CalendarRange,
  terpercaya_5: BadgeCheck,
  fotografer_10: Camera,
};

export default function PengaturanPage() {
  const { token } = useAuth();
  const user = useCurrentUser();
  const toast = useToast();
  const canManage = user?.role !== "petugas";
  const [coops, setCoops] = useState<Coop[]>([]);
  const [plots, setPlots] = useState<FarmPlot[]>([]);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [coopName, setCoopName] = useState("");
  const [coopDesc, setCoopDesc] = useState("");
  const [plotName, setPlotName] = useState("");
  const [plotPlant, setPlotPlant] = useState("");
  const [earned, setEarned] = useState<Map<string, string>>(new Map());
  // Quest bulanan tim: undefined = memuat, null = bukan siswa piket.
  const [team, setTeam] = useState<TeamInfo | null | undefined>(undefined);
  const [teamQuests, setTeamQuests] = useState<TeamQuestProgress[] | null>(null);
  const [claims, setClaims] = useState<Map<string, QuestClaim>>(new Map());
  const [claiming, setClaiming] = useState<string | null>(null);
  const [teamProgress, setTeamProgress] = useState<
    {
      weekday: number;
      dayName: string;
      memberCount: number;
      pjNames: string[];
      totalReports: number;
      doneCount: number;
      claimsCount: number;
      progress: TeamQuestProgress[];
    }[] | null
  >(null);
  const period = currentMonthPeriod();

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const [c, p] = await Promise.all([listCoops(token), listPlots(token)]);
      setCoops(c);
      setPlots(p);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal memuat pengaturan.", "err");
    }
    try {
      setHealth(await getHealth());
      setHealthError(null);
    } catch (e) {
      setHealth(null);
      setHealthError(e instanceof Error ? e.message : "Supabase tidak terjangkau.");
    }
    // Statistik untuk quest & pencapaian (opsional — gagal diam-diam).
    if (user?.id) {
      try {
        const [reports, photos, mine] = await Promise.all([
          listReports(token, { user_id: user.id, limit: 500 }),
          listPhotos(token, { limit: 500 }),
          listMyAchievements(token),
        ]);
        const s = computeStats(reports, photos.length);
        const have = new Map<string, string>(mine.map((a: UserAchievement) => [a.achievement_key, a.earned_at]));
        setEarned(have);
        const fresh = earnedKeys(s).filter((k) => !have.has(k));
        if (fresh.length) {
          await awardAchievements(token, fresh);
          const names = fresh
            .map((k) => ACHIEVEMENTS.find((a) => a.key === k)?.title)
            .filter(Boolean)
            .join(", ");
          const next = new Map(have);
          for (const k of fresh) next.set(k, new Date().toISOString());
          setEarned(next);
          toast(`Pencapaian baru diraih: ${names}!`);
        }
      } catch {
        /* quest/pencapaian opsional */
      }
    }
    // Quest bulanan tim pengguna — siswa piket (PJ + anggota satu weekday).
    try {
      const t = await getMyTeam(token);
      setTeam(t ?? null);
      if (t) {
        const month = currentMonthPeriod();
        const teamReports = await listReports(token, {
          user_ids: t.members.map((m) => m.id),
          limit: 500,
        });
        setTeamQuests(computeTeamQuestProgress(reportsInMonth(teamReports, month)));
        const mine = await listMyQuestClaims(token).catch(() => []);
        setClaims(new Map(mine.filter((c) => c.period === month).map((c) => [c.quest_key, c])));
      }
    } catch {
      setTeam(null);
    }
    // Progres quest semua tim — hanya untuk admin/super_admin.
    if (user?.role && user.role !== "petugas") {
      try {
        const month = currentMonthPeriod();
        const [users, allReports, schedules] = await Promise.all([
          listUsers(token),
          listReports(token, { limit: 500 }),
          listSchedules(token),
        ]);
        const allClaims = await listAllQuestClaims(token).catch(() => []);
        const monthReports = reportsInMonth(allReports, month);
        const nameById = new Map(users.map((u) => [u.id, u.full_name]));
        const teams = [1, 2, 3, 4].map((wd) => {
          const rows = schedules.filter((s) => s.weekday === wd);
          const memberIds = [...new Set(rows.map((s) => s.assigned_to).filter((x): x is string => !!x))];
          const pjNames = [
            ...new Set(
              rows
                .filter((s) => s.notes?.includes("PJ piket"))
                .map((s) => nameById.get(s.assigned_to ?? "") ?? "")
                .filter(Boolean),
            ),
          ];
          const teamReports = monthReports.filter((r) => memberIds.includes(r.user_id));
          const progress = computeTeamQuestProgress(teamReports);
          return {
            weekday: wd,
            dayName: WEEKDAY_NAMES[wd],
            memberCount: memberIds.length,
            pjNames,
            totalReports: teamReports.length,
            doneCount: progress.filter((p) => p.done).length,
            claimsCount: allClaims.filter((c) => c.period === month && memberIds.includes(c.user_id)).length,
            progress,
          };
        });
        setTeamProgress(teams);
      } catch {
        /* progres tim opsional */
      }
    }
  }, [token, toast, user?.id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function claimReward(quest: TeamQuestDef) {
    if (!token || !team) return;
    setClaiming(quest.key);
    try {
      const month = currentMonthPeriod();
      const fresh = await claimQuest(token, quest.key, month, quest.rewards.join(" + "));
      if (fresh) {
        const mine = await listMyQuestClaims(token).catch(() => []);
        setClaims(new Map(mine.filter((c) => c.period === month).map((c) => [c.quest_key, c])));
        toast(`Hadiah diklaim: ${quest.rewards.join(" + ")}!`);
      } else {
        toast("Quest ini sudah pernah diklaim bulan ini.");
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal mengklaim hadiah.", "err");
    } finally {
      setClaiming(null);
    }
  }

  async function addCoop(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !coopName.trim()) return;
    try {
      await createCoop(token, { name: coopName.trim(), description: coopDesc.trim() });
      setCoopName("");
      setCoopDesc("");
      toast("Kandang ditambahkan.");
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal menambah kandang.", "err");
    }
  }

  async function addPlot(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !plotName.trim()) return;
    try {
      await createPlot(token, { name: plotName.trim(), description: "", plant_type: plotPlant.trim() || "Campuran" });
      setPlotName("");
      setPlotPlant("");
      toast("Lahan ditambahkan.");
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal menambah lahan.", "err");
    }
  }

  return (
    <AppShell title="Pengaturan" subtitle="Foto profil, tema, pencapaian, kandang, dan lahan.">
      <FotoProfilCard />
      <TemaCard />

      <Card className="mb-5 p-5">
        <h2 className="flex items-center gap-2 font-bold">
          <Gift className="size-5 text-primary" /> Quest Bulanan Tim
        </h2>
        <p className="mt-1 text-xs text-muted">
          Progres bersama PJ & anggota timmu — reset tiap tanggal 1. Selesaikan quest lalu klaim hadiah TKK.
        </p>
        {team === undefined ? (
          <p className="mt-3 text-sm text-muted">Memuat tim…</p>
        ) : team === null ? (
          <p className="mt-3 text-sm text-muted">Quest tim hanya untuk siswa piket Senin–Kamis.</p>
        ) : (
          <>
            <p className="mt-3 text-sm font-bold">
              Tim {team.dayName} · {monthLabel(period)}
            </p>
            <p className="text-xs text-muted">
              PJ: {team.pjNames.join(" & ") || "—"} · {team.members.length} anggota
            </p>
            <ul className="mt-3 space-y-2">
              {(teamQuests ?? []).map(({ quest, progress, done }) => {
                const claim = claims.get(quest.key);
                const pct = Math.min(100, Math.round((progress / quest.target) * 100));
                return (
                  <li key={quest.key} className="rounded-xl bg-cream px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{quest.title}</span>
                      <span className="shrink-0 rounded-full bg-light px-2 py-0.5 text-xs font-semibold text-forest">
                        {quest.rewards.join(" + ")}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted">{quest.desc}</p>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-light">
                      <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="text-xs text-muted">
                        {Math.min(progress, quest.target)}/{quest.target}{" "}
                        {quest.mode === "types" ? "jenis" : "laporan"} · Tim {team.dayName}
                      </span>
                      {claim ? (
                        <span className="text-xs font-semibold text-primary">
                          Diklaim ✓{" "}
                          {new Date(claim.claimed_at).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      ) : done ? (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => void claimReward(quest)}
                          disabled={claiming === quest.key}
                        >
                          {claiming === quest.key ? "Mengklaim…" : "Klaim Hadiah"}
                        </Button>
                      ) : (
                        <span className="text-xs text-muted">Belum selesai</span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Card>

      <Card className="mb-5 p-5">
        <h2 className="flex items-center gap-2 font-bold">
          <Trophy className="size-5 text-primary" /> Pencapaian
        </h2>
        <p className="mt-1 text-xs text-muted">
          Lencana diraih otomatis dari laporanmu — {earned.size} dari {ACHIEVEMENTS.length} sudah diraih.
        </p>
        <ul className="mt-3 grid grid-cols-2 gap-2">
          {ACHIEVEMENTS.map((a) => {
            const Icon = ACHIEVEMENT_ICONS[a.key] ?? Flag;
            const when = earned.get(a.key);
            return (
              <li
                key={a.key}
                className={`rounded-xl border-2 p-3 ${when ? "border-primary/50 bg-light" : "border-border bg-cream opacity-60"}`}
              >
                <Icon className={`size-6 ${when ? "text-primary" : "text-muted"}`} />
                <p className="mt-2 text-sm font-bold">{a.title}</p>
                <p className="text-xs leading-snug text-muted">{a.desc}</p>
                {when && (
                  <p className="mt-1 text-[11px] font-semibold text-primary">
                    Diraih {new Date(when).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      {user?.role !== "petugas" && (
        <Card className="mb-5 p-5">
          <h2 className="flex items-center gap-2 font-bold">
            <Users className="size-5 text-primary" /> Progres Quest Tim
          </h2>
          <p className="mt-1 text-xs text-muted">
            Quest bulanan tiap tim piket ({monthLabel(period)}) — pantau tim mana yang sudah menyelesaikan quest dan
            mengklaim hadiah.
          </p>
          {teamProgress === null ? (
            <p className="mt-3 text-sm text-muted">Memuat progres tim…</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {teamProgress.map((t) => (
                <li key={t.weekday} className="rounded-xl bg-cream px-4 py-3">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-semibold">Tim {t.dayName}</span>
                    <span className="shrink-0 text-muted">
                      {t.doneCount}/{t.progress.length} quest · {t.claimsCount} hadiah diklaim
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted">
                    PJ: {t.pjNames.join(" & ") || "—"} · {t.memberCount} anggota · {t.totalReports} laporan bulan ini
                  </p>
                  <div className="mt-2 flex gap-1">
                    {t.progress.map((p) => (
                      <span
                        key={p.quest.key}
                        title={`${p.quest.title}: ${Math.min(p.progress, p.quest.target)}/${p.quest.target}`}
                        className={`h-2 flex-1 rounded-full ${p.done ? "bg-primary" : "bg-light"}`}
                      />
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <Card className="mb-5 p-5">
        <h2 className="font-bold">Kandang Ayam</h2>
        <ul className="mt-3 space-y-2">
          {coops.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-2 rounded-xl bg-cream px-4 py-3 text-sm">
              <span>
                <strong>{c.name}</strong>
                <span className="block text-muted">{c.description}</span>
              </span>
              {canManage && (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    if (!token || !confirm(`Hapus ${c.name}?`)) return;
                    deleteCoop(token, c.id)
                      .then(() => load())
                      .catch((e: unknown) => toast(e instanceof Error ? e.message : "Gagal menghapus.", "err"));
                  }}
                >
                  Hapus
                </Button>
              )}
            </li>
          ))}
          {!coops.length && <li className="text-sm text-muted">Belum ada kandang.</li>}
        </ul>
        {canManage && (
          <form className="mt-4 space-y-3" onSubmit={addCoop}>
            <Field label="Nama Kandang">
              <Input value={coopName} onChange={(e) => setCoopName(e.target.value)} placeholder="cth: Kandang D" />
            </Field>
            <Field label="Deskripsi">
              <Input value={coopDesc} onChange={(e) => setCoopDesc(e.target.value)} placeholder="cth: Ayam petelur, 80 ekor" />
            </Field>
            <Button type="submit">Tambah Kandang</Button>
          </form>
        )}
      </Card>

      <Card className="mb-5 p-5">
        <h2 className="font-bold">Lahan / Area Tanam</h2>
        <ul className="mt-3 space-y-2">
          {plots.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2 rounded-xl bg-cream px-4 py-3 text-sm">
              <span>
                <strong>{p.name}</strong>
                <span className="block text-muted">
                  {p.plant_type} · {p.description}
                </span>
              </span>
              {canManage && (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    if (!token || !confirm(`Hapus ${p.name}?`)) return;
                    deletePlot(token, p.id)
                      .then(() => load())
                      .catch((e: unknown) => toast(e instanceof Error ? e.message : "Gagal menghapus.", "err"));
                  }}
                >
                  Hapus
                </Button>
              )}
            </li>
          ))}
          {!plots.length && <li className="text-sm text-muted">Belum ada lahan.</li>}
        </ul>
        {canManage && (
          <form className="mt-4 space-y-3" onSubmit={addPlot}>
            <Field label="Nama Lahan">
              <Input value={plotName} onChange={(e) => setPlotName(e.target.value)} placeholder="cth: Kebun Tomat" />
            </Field>
            <Field label="Jenis Tanaman">
              <Input value={plotPlant} onChange={(e) => setPlotPlant(e.target.value)} placeholder="cth: Tomat" />
            </Field>
            <Button type="submit">Tambah Lahan</Button>
          </form>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="font-bold">Penyimpanan &amp; Server</h2>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Supabase</dt>
            <dd className="break-all text-right font-semibold">{supabaseUrl()}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Status Supabase</dt>
            <dd className="font-semibold">
              {health ? `OK — ${health.status}` : healthError ?? "Memeriksa…"}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Bucket foto</dt>
            <dd className="font-semibold">activity-documentation (private) · avatars (publik)</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Zona waktu</dt>
            <dd className="font-semibold">Asia/Jakarta (WIB)</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Jenis aktivitas</dt>
            <dd className="font-semibold">Pakan · Siram · Bersih · Telur · Rumput · Hama</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Foto diunggah langsung ke bucket Storage private{" "}
          <code className="font-mono">activity-documentation</code>; URL foto yang ditampilkan adalah signed URL
          (berlaku 1 jam). Lihat <Link href="/profil" className="font-semibold text-primary">Profil</Link> untuk
          keluar dari akun.
        </p>
      </Card>
    </AppShell>
  );
}
