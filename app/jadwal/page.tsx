"use client";
import { useCallback, useEffect, useState } from "react";
import { AppShell, useCurrentUser } from "@/components/app-shell";
import { useConfirm } from "@/components/dialog";
import { Button, Card, EmptyState, Field, Input, Select, Textarea } from "@/components/ui";
import { useToast } from "@/components/toast";
import { useAuth } from "@/lib/auth";
import { createSchedule, deleteSchedule, listCoops, listPlots, listSchedules, listUsers, updateSchedule } from "@/lib/api";
import {
  ACTIVITY_LABEL, ACTIVITY_META, ACTIVITY_TYPES, WEEKDAY_LABEL,
  type ActivitySchedule, type ActivityType, type Coop, type FarmPlot, type Profile,
} from "@/lib/types";
import {
  PIKET_DAYS, PIKET_DEFAULT_TIMES, PIKET_PRAMUKA, PIKET_PRAMUKA_DAYS, PIKET_SCHOOL, PIKET_TASKS,
  isPramukaDay, todayPiketDay,
} from "@/lib/piket";

export default function JadwalPage() {
  const { token } = useAuth();
  const user = useCurrentUser();
  const toast = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const canManage = user?.role !== "petugas";
  const [schedules, setSchedules] = useState<ActivitySchedule[]>([]);
  const [coops, setCoops] = useState<Coop[]>([]);
  const [plots, setPlots] = useState<FarmPlot[]>([]);
  const [staff, setStaff] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState<ActivityType>("feeding");
  const [targetId, setTargetId] = useState("");
  const [assigned, setAssigned] = useState("");
  const [time, setTime] = useState("07:00");
  const [rec, setRec] = useState<"harian" | "mingguan" | "sekali">("mingguan");
  const [weekday, setWeekday] = useState("");
  const [notes, setNotes] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const todayPiket = todayPiketDay();
  const pramukaToday = isPramukaDay();

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const [sc, c, p] = await Promise.all([listSchedules(token), listCoops(token), listPlots(token)]);
      setSchedules(sc);
      setCoops(c);
      setPlots(p);
      if (canManage) {
        try {
          const users = await listUsers(token);
          setStaff(users.filter((u) => u.role === "petugas"));
        } catch {
          setStaff([]);
        }
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal memuat jadwal.", "err");
    } finally {
      setLoading(false);
    }
  }, [token, canManage, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = user?.role === "petugas" ? schedules.filter((s) => s.assigned_to === user.id) : schedules;
  const meta = ACTIVITY_META[type];
  const targets = meta.target === "coop" ? coops : plots;

  function startEdit(s: ActivitySchedule) {
    setEditingId(s.id);
    setType(s.activity_type);
    setTargetId(s.target_id);
    setAssigned(s.assigned_to ?? "");
    setTime(s.scheduled_time.slice(0, 5));
    setRec(s.recurrence);
    setWeekday(s.weekday != null ? String(s.weekday) : "");
    setNotes(s.notes ?? "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    const t = targetId || targets[0]?.id;
    if (!t) {
      toast("Pilih target dulu.", "err");
      return;
    }
    const body = {
      activity_type: type,
      target_id: t,
      assigned_to: assigned || null,
      scheduled_time: time,
      recurrence: rec,
      weekday: weekday ? Number(weekday) : null,
      notes,
    };
    try {
      if (editingId) {
        await updateSchedule(token, editingId, body);
        toast("Jadwal berhasil diubah.");
      } else {
        await createSchedule(token, body);
        toast("Jadwal berhasil ditambahkan.");
      }
      setEditingId(null);
      setTargetId("");
      setNotes("");
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal menyimpan jadwal.", "err");
    }
  }

  async function toggle(s: ActivitySchedule) {
    if (!token) return;
    try {
      await updateSchedule(token, s.id, { is_active: !s.is_active });
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal mengubah status.", "err");
    }
  }

  async function remove(id: string) {
    if (!token) return;
    const ok = await confirm({
      title: "Hapus jadwal ini?",
      description: "Jadwal piket ini akan dihapus permanen dan tidak muncul lagi di dashboard petugas.",
      confirmLabel: "Hapus",
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteSchedule(token, id);
      toast("Jadwal dihapus.");
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menghapus jadwal.", "err");
    }
  }

  return (
    <AppShell title="Jadwal Piket" subtitle={`Piket ${PIKET_SCHOOL} — zona waktu Asia/Jakarta (WIB).`}>
      {/* Piket hari ini */}
      <Card className="mb-5 border-forest bg-light p-5">
        <h2 className="font-bold text-forest">Piket Hari Ini</h2>
        {todayPiket ? (
          <>
            <p className="mt-1 text-sm">
              <strong>{todayPiket.day}</strong> — {todayPiket.students.length} siswa · PJ: {todayPiket.pj.join(" & ")}
            </p>
            <ul className="mt-3 space-y-1.5 text-sm">
              {todayPiket.students.map((s) => (
                <li key={s.name} className="flex items-center justify-between gap-2">
                  <span>
                    {s.name} <span className="text-muted">· Kelas {s.kelas}</span>
                  </span>
                  {s.pj && (
                    <span className="rounded-full bg-forest px-2 py-0.5 text-xs font-bold text-white">PJ</span>
                  )}
                </li>
              ))}
            </ul>
          </>
        ) : pramukaToday ? (
          <>
            <p className="mt-1 text-sm font-semibold">{PIKET_PRAMUKA}</p>
            <p className="mt-1 text-sm text-muted">
              Nama anggota belum ada di dokumen — jadwal grup ditampilkan di bawah tanpa nama per siswa.
            </p>
          </>
        ) : (
          <p className="mt-1 text-sm text-muted">Hari Minggu — tidak ada piket.</p>
        )}
        <p className="mt-3 text-xs text-muted">
          Waktu default {PIKET_DEFAULT_TIMES.pagi} / {PIKET_DEFAULT_TIMES.sore} WIB — belum ada di dokumen, bisa diubah admin.
        </p>
      </Card>

      {/* Roster per hari */}
      <Card className="mb-5 p-5">
        <h2 className="font-bold">Daftar Piket per Hari</h2>
        <p className="mt-1 text-sm text-muted">40 siswa, 10 per hari, Senin–Kamis. Jumat–Sabtu oleh Pramuka.</p>
        <div className="mt-4 space-y-4">
          {PIKET_DAYS.map((d) => (
            <div key={d.day} className={d.day === todayPiket?.day ? "rounded-2xl border-2 border-primary bg-white p-3" : ""}>
              <p className="font-bold">
                {d.day}
                {d.day === todayPiket?.day && (
                  <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-white">Hari ini</span>
                )}
              </p>
              <p className="text-xs text-muted">PJ: {d.pj.join(" & ")}</p>
              <ul className="mt-2 space-y-1 text-sm">
                {d.students.map((s) => (
                  <li key={s.name} className="flex items-center justify-between gap-2">
                    <span>
                      {s.name} <span className="text-muted">· {s.kelas}</span>
                    </span>
                    {s.pj && <span className="rounded-full bg-light px-2 py-0.5 text-xs font-bold text-forest">PJ</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <p className="font-bold">{PIKET_PRAMUKA_DAYS.join(" & ")}</p>
            <p className="mt-1 text-sm text-muted">
              {PIKET_PRAMUKA} — <strong>nama anggota belum ada di dokumen</strong>. Minta daftar nama ke Pembina Pramuka,
              lalu buat akun + jadwal per siswa.
            </p>
          </div>
        </div>
      </Card>

      {/* 6 tugas rutin */}
      <Card className="mb-5 p-5">
        <h2 className="font-bold">6 Tugas Rutin Piket</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
          {PIKET_TASKS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      </Card>

      {canManage && (
        <Card className="mb-5 p-5">
          <h2 className="mb-4 font-bold">{editingId ? "Ubah Jadwal" : "Tambah Jadwal"}</h2>
          <form onSubmit={save} className="grid gap-4">
            <Field label="Jenis Aktivitas">
              <Select value={type} onChange={(e) => setType(e.target.value as ActivityType)}>
                {ACTIVITY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {ACTIVITY_LABEL[t]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Target">
              <Select value={targetId} onChange={(e) => setTargetId(e.target.value)}>
                <option value="">Pilih target</option>
                {targets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Petugas">
              <Select value={assigned} onChange={(e) => setAssigned(e.target.value)}>
                <option value="">Tanpa petugas (jadwal grup)</option>
                {staff.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Waktu">
              <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
            </Field>
            <Field label="Hari">
              <Select value={weekday} onChange={(e) => setWeekday(e.target.value)}>
                <option value="">Setiap hari</option>
                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                  <option key={d} value={d}>
                    {WEEKDAY_LABEL[d]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Frekuensi">
              <Select value={rec} onChange={(e) => setRec(e.target.value as typeof rec)}>
                <option value="harian">Harian</option>
                <option value="mingguan">Mingguan</option>
                <option value="sekali">Sekali</option>
              </Select>
            </Field>
            <Field label="Catatan (mis. PJ / nama grup)">
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="cth: Piket Senin — PJ" maxLength={500} />
            </Field>
            <div className="flex gap-2">
              <Button type="submit" className="flex-1">
                {editingId ? "Simpan Perubahan" : "Tambah"}
              </Button>
              {editingId && (
                <Button type="button" variant="outline" onClick={() => setEditingId(null)}>
                  Batal
                </Button>
              )}
            </div>
          </form>
        </Card>
      )}
      <Card className="p-5">
        <h2 className="font-bold">{user?.role === "petugas" ? "Tugas Saya" : "Semua Jadwal"}</h2>
        <p className="mt-1 text-xs text-muted">
          Jadwal operasional dari Supabase. Petugas hanya melihat tugasnya sendiri.
        </p>
        {loading ? (
          <p className="py-6 text-center text-sm text-muted">Memuat…</p>
        ) : visible.length ? (
          <ul className="mt-3 space-y-2">
            {visible.map((s) => (
              <li key={s.id} className="rounded-xl border border-border px-4 py-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="min-w-40 flex-1">
                    <span className="block font-semibold">
                      {ACTIVITY_LABEL[s.activity_type]} · {s.target_name}
                    </span>
                    <span className="text-sm text-muted">
                      {s.assigned_name || "Grup (tanpa petugas)"} · {s.weekday != null ? WEEKDAY_LABEL[s.weekday] : "Setiap hari"} · {s.recurrence} · {s.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                    {s.notes && <span className="block text-sm text-muted">{s.notes}</span>}
                  </span>
                  <span className="text-lg font-bold text-forest">{s.scheduled_time.slice(0, 5)} WIB</span>
                </div>
                {canManage && (
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => startEdit(s)}>
                      Ubah
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => void toggle(s)}>
                      {s.is_active ? "Nonaktifkan" : "Aktifkan"}
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => void remove(s.id)}>
                      Hapus
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="Belum ada jadwal" desc="Tambahkan jadwal pertama untuk petugas." />
        )}
      </Card>
      {confirmDialog}
    </AppShell>
  );
}
