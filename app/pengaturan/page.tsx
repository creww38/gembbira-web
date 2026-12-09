"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BadgeCheck, CalendarCheck, CalendarRange, Camera, Crown, Flag, Flame,
  Sparkles, Trash2, Trophy,
} from "lucide-react";
import { AppShell, useCurrentUser } from "@/components/app-shell";
import { Button, Card, Field, Input } from "@/components/ui";
import { useToast } from "@/components/toast";
import { useAuth } from "@/lib/auth";
import {
  awardAchievements, createCoop, createPlot, deleteCoop, deletePlot, getHealth,
  listCoops, listMyAchievements, listPhotos, listPlots, listReports,
  removeAvatar, updateMe, uploadAvatar, type HealthStatus,
} from "@/lib/api";
import { supabaseUrl } from "@/lib/config";
import { compressImage } from "@/lib/image";
import { ACHIEVEMENTS, THEMES, WEEKLY_QUESTS, computeStats, earnedKeys, type UserStats } from "@/lib/quests";
import { validatePhotoFile } from "@/lib/validations";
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
  const { token, refresh } = useAuth();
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
  const [stats, setStats] = useState<UserStats | null>(null);
  const [earned, setEarned] = useState<Map<string, string>>(new Map());
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [themeBusy, setThemeBusy] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const currentTheme = user?.theme && THEMES.some((t) => t.id === user.theme) ? user.theme : "hutan";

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
        setStats(s);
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
  }, [token, toast, user?.id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function changeAvatar(file: File | undefined) {
    if (!token || !file) return;
    const err = validatePhotoFile(file);
    if (err) {
      toast(err, "err");
      return;
    }
    setAvatarBusy(true);
    try {
      const compressed = await compressImage(file);
      await uploadAvatar(token, compressed);
      await refresh();
      toast("Foto profil diperbarui.");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal mengunggah foto profil.", "err");
    } finally {
      setAvatarBusy(false);
    }
  }

  async function clearAvatar() {
    if (!token || !user?.avatar_url || !confirm("Hapus foto profil?")) return;
    setAvatarBusy(true);
    try {
      await removeAvatar(token);
      await refresh();
      toast("Foto profil dihapus.");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menghapus foto profil.", "err");
    } finally {
      setAvatarBusy(false);
    }
  }

  async function changeTheme(themeId: string) {
    if (!token || themeId === currentTheme) return;
    setThemeBusy(true);
    try {
      document.documentElement.dataset.theme = themeId;
      await updateMe(token, { theme: themeId });
      await refresh();
      toast(`Tema diubah ke ${THEMES.find((t) => t.id === themeId)?.label ?? themeId}.`);
    } catch (e) {
      document.documentElement.dataset.theme = currentTheme;
      toast(e instanceof Error ? e.message : "Gagal mengubah tema.", "err");
    } finally {
      setThemeBusy(false);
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
      <Card className="mb-5 p-5">
        <h2 className="font-bold">Foto Profil</h2>
        <div className="mt-3 flex items-center gap-4">
          {user?.avatar_url ? (
            <Image
              src={user.avatar_url}
              alt="Foto profil"
              width={64}
              height={64}
              className="size-16 shrink-0 rounded-full object-cover"
              unoptimized
            />
          ) : (
            <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-forest text-xl font-bold text-white">
              {user?.full_name.split(" ").map((w) => w[0]).slice(0, 2).join("") ?? "?"}
            </span>
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold">{user?.full_name}</p>
            <p className="truncate text-xs text-muted">{user?.email}</p>
            <p className="mt-1 text-xs text-muted">Foto tampil di header, profil, dan verifikasi laporan.</p>
          </div>
        </div>
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            void changeAvatar(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <div className="mt-4 flex gap-2">
          <Button type="button" disabled={avatarBusy} onClick={() => avatarInputRef.current?.click()}>
            {avatarBusy ? "Mengunggah…" : user?.avatar_url ? "Ganti Foto" : "Pilih Foto"}
          </Button>
          {user?.avatar_url && (
            <Button type="button" variant="danger" disabled={avatarBusy} onClick={() => void clearAvatar()}>
              <Trash2 className="size-4" /> Hapus
            </Button>
          )}
        </div>
      </Card>

      <Card className="mb-5 p-5">
        <h2 className="font-bold">Tema</h2>
        <p className="mt-1 text-xs text-muted">Warna aplikasi berubah seketika dan tersimpan di akunmu.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              disabled={themeBusy}
              onClick={() => void changeTheme(t.id)}
              className={`flex items-center gap-3 rounded-xl border-2 px-3 py-3 text-left transition-colors disabled:opacity-60 ${
                currentTheme === t.id ? "border-primary bg-light" : "border-border bg-white hover:bg-cream"
              }`}
            >
              <span className="flex shrink-0 -space-x-1.5">
                {t.swatches.map((c) => (
                  <span key={c} className="size-5 rounded-full border-2 border-white" style={{ background: c }} />
                ))}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold">{t.label}</span>
                <span className="block truncate text-xs text-muted">{t.desc}</span>
              </span>
            </button>
          ))}
        </div>
      </Card>

      <Card className="mb-5 p-5">
        <h2 className="flex items-center gap-2 font-bold">
          <Trophy className="size-5 text-primary" /> Quest Mingguan
        </h2>
        <p className="mt-1 text-xs text-muted">Reset tiap Senin. Selesaikan quest supaya pengisian laporan makin seru.</p>
        <ul className="mt-3 space-y-3">
          {WEEKLY_QUESTS.map((q) => {
            const done = stats ? q.progress(stats) : 0;
            const pct = Math.min(100, Math.round((done / q.target) * 100));
            return (
              <li key={q.key}>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-semibold">{q.title}</span>
                  <span className="shrink-0 text-muted">
                    {done}/{q.target}
                  </span>
                </div>
                <p className="text-xs text-muted">{q.desc}</p>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-light">
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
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
