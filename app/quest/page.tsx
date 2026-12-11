"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Gift, Trophy, Users } from "lucide-react";
import { AppShell, useCurrentUser } from "@/components/app-shell";
import { Button, Card, EmptyState } from "@/components/ui";
import { useToast } from "@/components/toast";
import { useAuth } from "@/lib/auth";
import {
  claimQuest, getMyTeam, listAllQuestClaims, listMyQuestClaims, listReports,
  listSchedules, listUsers, type QuestClaim, type TeamInfo,
} from "@/lib/api";
import {
  WEEKDAY_NAMES, computeTeamQuestProgress, currentMonthPeriod, monthLabel,
  reportsInMonth, type TeamQuestDef, type TeamQuestProgress,
} from "@/lib/quests";

export default function QuestPage() {
  const router = useRouter();
  const { token } = useAuth();
  const user = useCurrentUser();
  const toast = useToast();
  const isSuperAdmin = user?.role === "super_admin";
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

  // Super admin fokus monitoring — tidak ada quest; kembalikan ke dashboard.
  useEffect(() => {
    if (isSuperAdmin) router.replace("/dashboard");
  }, [isSuperAdmin, router]);

  const load = useCallback(async () => {
    if (!token) return;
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
    // Progres quest semua tim — hanya untuk admin (super admin tidak masuk sini).
    if (user?.role === "admin") {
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
  }, [token, user?.role]);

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

  if (isSuperAdmin) return null;

  return (
    <AppShell title="Quest" subtitle="Quest bulanan tim & klaim hadiah TKK.">
      <Card className="mb-5 p-5">
        <h2 className="flex items-center gap-2 font-bold">
          <Gift className="size-5 text-primary" /> Quest Bulanan Tim
        </h2>
        <p className="mt-1 text-xs text-muted">
          Progres bersama PJ &amp; anggota timmu — reset tiap tanggal 1. Selesaikan quest lalu klaim hadiah TKK.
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

      {user?.role === "admin" && (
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

      {user?.role === "petugas" && team === null && (
        <EmptyState title="Bukan siswa piket" desc="Quest tim hanya untuk siswa piket Senin–Kamis." />
      )}
      <p className="flex items-center gap-2 text-center text-xs leading-relaxed text-muted">
        <Trophy className="size-4 shrink-0 text-primary" />
        Hadiah TKK Berkebun &amp; Juru Ayam diklaim di sini setelah quest tim selesai.
      </p>
    </AppShell>
  );
}
