"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  BadgeCheck, Bell, BellRing, CalendarCheck, CalendarRange, Camera, CheckCircle2, Crown, Flag, Flame,
  Images, Lock, LogOut, Palette, Sparkles, Sprout, Trophy, User,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Accordion, AccordionItem } from "@/components/accordion";
import { useConfirm } from "@/components/dialog";
import { AppShell, useCurrentUser } from "@/components/app-shell";
import { ListGroup, ListItem, Switch } from "@/components/list-group";
import { FotoProfilCard, TemaCard } from "@/components/profile-custom";
import { Button, Card, Field, Input } from "@/components/ui";
import { TOAST_NOTIF_KEY, toastNotifEnabled, useToast } from "@/components/toast";
import { useAuth } from "@/lib/auth";
import {
  awardAchievements, createCoop, createPlot, deleteCoop, deletePlot, getHealth,
  listCoops, listMyAchievements, listPhotos, listPlots, listReports, updatePlot, uploadPlotThumbnail,
  type HealthStatus,
} from "@/lib/api";
import { fmtDateShort, harvestInfo } from "@/lib/harvest";
import { supabaseUrl } from "@/lib/config";
import {
  ACHIEVEMENTS, THEMES, computeStats, earnedKeys,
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
  const { token, signOut } = useAuth();
  const router = useRouter();
  const user = useCurrentUser();
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [toastNotif, setToastNotif] = useState(true);
  useEffect(() => setToastNotif(toastNotifEnabled()), []);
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
  const plotPhotoInput = useRef<HTMLInputElement>(null);
  const plotCameraInput = useRef<HTMLInputElement>(null);
  const [photoPlotId, setPhotoPlotId] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  async function onPlotPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !token || !photoPlotId) return;
    setPhotoBusy(true);
    try {
      await uploadPlotThumbnail(token, photoPlotId, file);
      toast("Foto lahan diperbarui.");
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal mengunggah foto lahan.", "err");
    } finally {
      setPhotoBusy(false);
      setPhotoPlotId(null);
    }
  }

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
    // Statistik untuk pencapaian (opsional — gagal diam-diam).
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
        /* pencapaian opsional */
      }
    }
  }, [token, toast, user?.id]);

  useEffect(() => {
    void load();
  }, [load]);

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

  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const themeLabel = THEMES.find((t) => t.id === user?.theme)?.label ?? "Kebun";

  return (
    <AppShell title="Pengaturan" subtitle="Foto profil, tema, pencapaian, kandang, dan lahan.">
      {/* Menu pengaturan ala iOS (adaptasi ExpoKit ListGroup/ListItem) */}
      <ListGroup header="Akun">
        <ListItem icon={<User />} iconColor="#f97316" title="Profil" value={user?.full_name} href="/profil" />
        <ListItem icon={<Bell />} iconColor="#ef4444" title="Notifikasi" href="/notifikasi" />
        <ListItem
          icon={<Palette />}
          iconColor="#0ea5e9"
          title="Tema"
          value={themeLabel}
          onPress={() => scrollTo("pengaturan-tema")}
        />
        <ListItem
          icon={<Trophy />}
          iconColor="#f59e0b"
          title="Pencapaian"
          value={`${earned.size}/${ACHIEVEMENTS.length}`}
          onPress={() => scrollTo("pengaturan-pencapaian")}
        />
      </ListGroup>

      <ListGroup
        header="Preferensi"
        footer="Notifikasi melayang memberi tahu laporan dan kabar baru tanpa membuka halaman Notifikasi."
      >
        <ListItem
          icon={<BellRing />}
          iconColor="#22c55e"
          title="Notifikasi melayang"
          chevron={false}
          trailing={
            <Switch
              label="Notifikasi melayang"
              checked={toastNotif}
              onChange={(next) => {
                setToastNotif(next);
                try {
                  localStorage.setItem(TOAST_NOTIF_KEY, next ? "on" : "off");
                } catch {
                  /* abaikan */
                }
                toast(next ? "Notifikasi melayang diaktifkan." : "Notifikasi melayang dimatikan.");
              }}
            />
          }
        />
      </ListGroup>

      <FotoProfilCard />
      <div id="pengaturan-tema" className="scroll-mt-24">
        <TemaCard />
      </div>

      <div id="pengaturan-pencapaian" className="scroll-mt-24">
      <Card className="mb-5 p-5">
        <h2 className="flex items-center gap-2 font-bold">
          <Trophy className="size-5 text-primary" /> Pencapaian
        </h2>
        <p className="mt-1 text-xs text-muted">
          Lencana diraih otomatis dari laporanmu — {earned.size} dari {ACHIEVEMENTS.length} sudah diraih.
          Ketuk lencana untuk membaca penjelasan cara meraihnya.
        </p>
        {/* Akordeon penjelasan pencapaian (adaptasi ExpoKit Accordion) */}
        <Accordion
          className="mt-2"
          defaultValue={[ACHIEVEMENTS.find((a) => !earned.has(a.key))?.key ?? ACHIEVEMENTS[0].key]}
        >
          {ACHIEVEMENTS.map((a) => {
            const Icon = ACHIEVEMENT_ICONS[a.key] ?? Flag;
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
      </div>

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
                  onClick={async () => {
                    if (!token) return;
                    const ok = await confirm({
                      title: `Hapus ${c.name}?`,
                      description: "Kandang ini akan dihapus permanen dari daftar target laporan.",
                      confirmLabel: "Hapus",
                      destructive: true,
                    });
                    if (!ok) return;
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
        <p className="mt-1 text-sm text-muted">
          Foto lahan tampil di sini dan di kartu Jadwal Panen dashboard. Isi tanggal tanam + umur panen (tombol
          Panen) untuk menampilkan hitung mundur masa panen (contoh umur: kangkung ±25 hari, bayam ±30, tomat
          ±70, cabai ±90, padi ±110).
        </p>
        {/* Galeri: foto tersimpan. Kamera: foto lahan langsung. */}
        <input ref={plotPhotoInput} type="file" accept="image/*" className="hidden" onChange={onPlotPhoto} />
        <input ref={plotCameraInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={onPlotPhoto} />
        {canManage && (
          <form className="mt-4 space-y-3" onSubmit={addPlot}>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Nama Lahan">
                <Input value={plotName} onChange={(e) => setPlotName(e.target.value)} placeholder="cth: Kebun Tomat" />
              </Field>
              <Field label="Jenis Tanaman">
                <Input value={plotPlant} onChange={(e) => setPlotPlant(e.target.value)} placeholder="cth: Tomat" />
              </Field>
            </div>
            <Button type="submit" className="w-full">Tambah Lahan</Button>
          </form>
        )}
        <ul className="mt-4 space-y-2 border-t border-border/60 pt-4">
          {plots.map((p) => (
            <PlotRow
              key={p.id}
              plot={p}
              canManage={canManage}
              token={token}
              photoBusy={photoBusy}
              onPhoto={(source) => {
                setPhotoPlotId(p.id);
                (source === "camera" ? plotCameraInput : plotPhotoInput).current?.click();
              }}
              onDelete={async () => {
                if (!token) return;
                const ok = await confirm({
                  title: `Hapus ${p.name}?`,
                  description: "Lahan ini beserta foto dan jadwal panennya akan dihapus permanen.",
                  confirmLabel: "Hapus",
                  destructive: true,
                });
                if (!ok) return;
                deletePlot(token, p.id)
                  .then(() => load())
                  .catch((e: unknown) => toast(e instanceof Error ? e.message : "Gagal menghapus.", "err"));
              }}
              onSaved={load}
            />
          ))}
          {!plots.length && <li className="text-sm text-muted">Belum ada lahan.</li>}
        </ul>
      </Card>

      <Card className="mb-5 p-5">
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
            <dd className="font-semibold">Pakan · Siram · Bersih · Telur · Rumput · Hama · Pertumbuhan</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Foto diunggah langsung ke bucket Storage private{" "}
          <code className="font-mono">activity-documentation</code>; URL foto yang ditampilkan adalah signed URL
          (berlaku 1 jam).
        </p>
      </Card>

      <ListGroup footer="Kamu perlu kata sandi untuk masuk lagi di perangkat ini.">
        <ListItem
          icon={<LogOut />}
          iconColor="#dc2626"
          title="Keluar"
          destructive
          chevron={false}
          onPress={() => {
            void (async () => {
              await signOut();
              router.replace("/login");
            })();
          }}
        />
      </ListGroup>
      {confirmDialog}
    </AppShell>
  );
}

/** Satu lahan dalam 2 baris ringkas: nama + info panen, tombol aksi, editor panen lipat. */
function PlotRow({
  plot,
  canManage,
  token,
  photoBusy,
  onPhoto,
  onDelete,
  onSaved,
}: {
  plot: FarmPlot;
  canManage: boolean;
  token: string | null;
  photoBusy: boolean;
  onPhoto: (source: "camera" | "gallery") => void;
  onDelete: () => void;
  onSaved: () => Promise<void> | void;
}) {
  const toast = useToast();
  const info = harvestInfo(plot);
  const [open, setOpen] = useState(false);
  const [planted, setPlanted] = useState(plot.planted_at?.slice(0, 10) ?? "");
  const [days, setDays] = useState(plot.harvest_days ? String(plot.harvest_days) : "");
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!token) return;
    const harvestDays = days ? Number(days) : null;
    if (planted && !harvestDays) {
      toast("Isi juga umur panen (hari).", "err");
      return;
    }
    setBusy(true);
    try {
      await updatePlot(token, plot.id, {
        planted_at: planted || null,
        harvest_days: planted ? harvestDays : null,
      });
      toast(planted ? "Jadwal panen disimpan." : "Jadwal panen dihapus.");
      setOpen(false);
      await onSaved();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menyimpan jadwal panen.", "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="rounded-xl bg-cream px-3 py-2.5 text-sm">
      {/* Baris 1: foto kecil + nama lahan */}
      <div className="flex items-center gap-2.5">
        <span className="relative block h-10 w-12 shrink-0 overflow-hidden rounded-lg">
          <Image
            src={plot.thumbnail_url || "/images/thumb-tanaman.webp"}
            alt={`Foto ${plot.name}`}
            fill
            sizes="48px"
            className="object-cover"
            unoptimized={Boolean(plot.thumbnail_url)}
          />
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <strong className="block truncate">{plot.name}</strong>
          <span className="block truncate text-xs text-muted">
            {plot.plant_type}
            {plot.description ? ` · ${plot.description}` : ""}
          </span>
        </span>
        {info && (
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
              info.status === "growing"
                ? "bg-light text-forest"
                : info.status === "ready"
                  ? "bg-forest text-white"
                  : "bg-red-100 text-red-700"
            }`}
          >
            {info.label}
          </span>
        )}
      </div>
      {/* Baris 2: info panen + tombol aksi */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className="mr-auto flex min-w-0 items-center gap-1.5 text-xs text-muted">
          <Sprout className="size-3.5 shrink-0 text-forest" />
          {info ? (
            <span className="truncate">
              Tanam {fmtDateShort(plot.planted_at!)} · Panen {fmtDateShort(info.harvestDate)}
            </span>
          ) : (
            "Belum ada jadwal panen"
          )}
        </span>
        {canManage && (
          <>
            <Button size="sm" variant="secondary" disabled={photoBusy} onClick={() => onPhoto("camera")}>
              <Camera className="size-3.5" /> Kamera
            </Button>
            <Button size="sm" variant="secondary" disabled={photoBusy} onClick={() => onPhoto("gallery")}>
              <Images className="size-3.5" /> Galeri
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setOpen((v) => !v)}>
              Panen
            </Button>
            <Button size="sm" variant="danger" onClick={onDelete}>
              Hapus
            </Button>
          </>
        )}
      </div>
      {info && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border/60">
          <div
            className={`h-full rounded-full ${info.status === "overdue" ? "bg-red-500" : "bg-forest"}`}
            style={{ width: `${Math.round(info.progress * 100)}%` }}
          />
        </div>
      )}
      {canManage && open && (
        <div className="mt-2.5 flex flex-wrap items-end gap-2 border-t border-border/60 pt-2.5">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-muted">Tanggal Tanam</span>
            <Input type="date" value={planted} onChange={(e) => setPlanted(e.target.value)} className="w-40" />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-muted">Umur Panen (hari)</span>
            <Input
              type="number"
              min="1"
              max="730"
              inputMode="numeric"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              placeholder="cth: 30"
              className="w-28"
            />
          </label>
          <Button size="sm" variant="secondary" disabled={busy} onClick={save}>
            {busy ? "Menyimpan…" : "Simpan Panen"}
          </Button>
        </div>
      )}
    </li>
  );
}
