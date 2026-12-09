#!/usr/bin/env node
/**
 * GEMBBIRA — Buat 40 akun siswa piket sekaligus + petakan jadwalnya (v3.0)
 * ==========================================================================
 * Membaca supabase/piket/siswa_piket.csv (nama, kelas, hari, pj,
 * email_placeholder, profile_id), lalu untuk tiap siswa:
 *   1. Membuat akun Supabase Auth (email_confirm: true — tanpa email verifikasi).
 *      Trigger 0004 (handle_new_user) otomatis membuat baris profiles
 *      (role 'petugas'). Bila trigger belum dijalankan, script membuat
 *      baris profiles itu sendiri.
 *   2. Memetakan ulang activity_schedules.assigned_to dari UUID placeholder
 *      (profile_id di CSV) ke auth.users.id yang asli.
 *   3. Menghapus baris profiles placeholder (id lama) bila tidak dipakai lagi.
 *   4. Menulis daftar akun ke akun_siswa.csv (nama, kelas, hari, pj, email,
 *      password, user_id, status) — bagikan file ini ke siswa.
 *
 * CARA MENJALANKAN (di laptop, dari folder repo gembbira):
 *   1. Jalankan dulu migrasi 0003 + 0004 di Supabase SQL Editor
 *      (script memeriksa kolom `weekday` — bila belum ada, berhenti).
 *   2. Bila siswa punya email asli, edit kolom email_placeholder di
 *      siswa_piket.csv dulu. Bila tidak, biarkan @piket.gembbira.local —
 *      login tetap bisa karena email_confirm: true (tidak ada email yang
 *      dikirim). JANGAN ubah kolom profile_id.
 *   3. Ambil service_role key dari Supabase Dashboard → Settings → API
 *      (key ini HANYA untuk script ini, di laptopmu saja):
 *        export SUPABASE_URL="https://<project>.supabase.co"
 *        export SUPABASE_SERVICE_ROLE_KEY="<service_role key>"
 *      JANGAN pernah kirim service_role key ke chat / commit ke repo.
 *   4. Jalankan:
 *        node supabase/piket/create_student_accounts.mjs
 *      Pratinjau tanpa menulis apa pun:
 *        node supabase/piket/create_student_accounts.mjs --dry-run
 *
 * CATATAN KEAMANAN:
 *   - Kata sandi dibuat acak per siswa (12 karakter). Simpan akun_siswa.csv
 *     baik-baik dan JANGAN commit ke Git (sudah ada di .gitignore).
 *   - Minta siswa mengganti kata sandi setelah login pertama (saat ini
 *     penggantian kata sandi dilakukan admin lewat Dashboard → Users).
 *   - Script aman dijalankan ulang: akun yang sudah ada dipakai lagi
 *     (kata sandi lama tidak diubah), jadwal yang sudah dipetakan dilewati.
 *
 * Kebutuhan: Node.js 18+ (fetch bawaan). TIDAK perlu npm install.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const CSV_PATH = join(DIR, "siswa_piket.csv");
const OUT_PATH = join(process.cwd(), "akun_siswa.csv");
const DRY_RUN = process.argv.includes("--dry-run");

const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function fail(msg) {
  console.error(`\n✖ ${msg}`);
  process.exit(1);
}

function password() {
  // 12 karakter alfanumerik (tanpa karakter yang mudah tertukar).
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = randomBytes(12);
  return [...bytes].map((b) => chars[b % chars.length]).join("");
}

function parseCsv(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const header = lines[0].split(",").map((h) => h.trim());
  const need = ["nama", "kelas", "hari", "pj", "email_placeholder", "profile_id"];
  for (const col of need) {
    if (!header.includes(col)) fail(`Kolom '${col}' tidak ada di siswa_piket.csv.`);
  }
  return lines.slice(1).map((line, i) => {
    const vals = line.split(",").map((v) => v.trim());
    const row = Object.fromEntries(header.map((h, j) => [h, vals[j] ?? ""]));
    row._line = i + 2;
    return row;
  });
}

async function api(path, { method = "GET", body = undefined, prefer = "return=minimal" } = {}) {
  const res = await fetch(`${SUPABASE_URL}${path}`, {
    method,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
      Prefer: prefer,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { ok: res.ok, status: res.status, data };
}

async function findUserByEmail(email) {
  // GoTrue Admin API: daftar user (paginasi), cari berdasarkan email.
  let page = 1;
  for (;;) {
    const { ok, data } = await api(`/auth/v1/admin/users?per_page=100&page=${page}`);
    if (!ok) return null;
    const users = Array.isArray(data) ? data : data.users || [];
    const hit = users.find((u) => (u.email || "").toLowerCase() === email.toLowerCase());
    if (hit) return hit;
    if (users.length < 100) return null;
    page += 1;
  }
}

async function main() {
  console.log("== GEMBBIRA — buat akun siswa piket ==");
  const students = parseCsv(readFileSync(CSV_PATH, "utf8"));
  console.log(`Siswa di CSV: ${students.length}`);
  const emails = new Set();
  for (const s of students) {
    if (!s.nama || !s.email_placeholder || !s.profile_id) {
      fail(`Baris ${s._line}: nama/email_placeholder/profile_id kosong.`);
    }
    if (emails.has(s.email_placeholder.toLowerCase())) {
      fail(`Email ganda di CSV: ${s.email_placeholder} (baris ${s._line}).`);
    }
    emails.add(s.email_placeholder.toLowerCase());
  }

  if (DRY_RUN) {
    console.log("\n-- DRY RUN: tidak ada yang ditulis ke Supabase --");
    console.log("Rencana per siswa (contoh 3 pertama):");
    for (const s of students.slice(0, 3)) {
      console.log(`  - ${s.nama} (${s.kelas}, ${s.hari}${s.pj === "ya" ? ", PJ" : ""}) → ${s.email_placeholder} / <kata sandi acak> → petakan jadwal dari ${s.profile_id}`);
    }
    console.log(`  ... dan ${students.length - 3} siswa lain dengan pola yang sama.`);
    console.log("\nJalankan tanpa --dry-run untuk membuat akun sungguhan.");
    return;
  }

  if (!SUPABASE_URL || !SERVICE_KEY) {
    fail("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum di-set. Lihat petunjuk di atas script.");
  }

  // Pra-pemeriksaan 1: kolom `weekday` (migrasi 0003) harus sudah ada.
  const pre = await api(`/rest/v1/activity_schedules?select=weekday&limit=0`);
  if (!pre.ok) {
    if (pre.status === 401) {
      fail(
        `Supabase menolak kunci (HTTP 401: ${pre.data?.message || "Invalid API key"}). ` +
          `Ini BUKAN soal migrasi — SUPABASE_SERVICE_ROLE_KEY yang dipakai tidak cocok dengan proyek ini. ` +
          `Periksa: (1) SUPABASE_URL harus https://<project>.supabase.co yang sama dengan tempat key diambil; ` +
          `(2) key harus service_role key dari Dashboard → Settings → API (bukan anon key, bukan key proyek lain); ` +
          `(3) jangan sampai ada spasi/karakter yang hilang saat menyalin; ` +
          `(4) export harus dilakukan di terminal yang sama dengan perintah node ini.`,
      );
    }
    fail(
      `Tidak bisa membaca activity_schedules (HTTP ${pre.status}: ${pre.data?.message || "?"}) — ` +
        `kemungkinan migrasi 0003_piket.sql belum dijalankan. Jalankan 0003 lalu 0004 di SQL Editor, baru jalankan script ini.`,
    );
  }
  // Pra-pemeriksaan 2: kunci service_role bisa dipakai (Admin API).
  const who = await api(`/auth/v1/admin/users?per_page=1`);
  if (!who.ok) {
    fail(`Service_role key ditolak Admin API (HTTP ${who.status}). Periksa SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY.`);
  }
  console.log("Pra-pemeriksaan lolos: kolom weekday ada, service_role key diterima.\n");

  const out = [];
  let created = 0;
  let existed = 0;
  let remapped = 0;
  let profilesFixed = 0;

  for (const s of students) {
    const label = `${s.nama} (${s.kelas}, ${s.hari})`;
    let user = await findUserByEmail(s.email_placeholder);
    let status = "sudah ada";
    let pw = "";
    if (!user) {
      pw = password();
      const r = await api(`/auth/v1/admin/users`, {
        method: "POST",
        body: {
          email: s.email_placeholder,
          password: pw,
          email_confirm: true,
          user_metadata: { full_name: s.nama },
        },
      });
      if (!r.ok) {
        console.log(`✖ ${label}: gagal membuat akun (${r.status} ${r.data?.msg || r.data?.message || ""}) — dilewati.`);
        out.push({ ...s, email: s.email_placeholder, password: "", user_id: "", status: "GAGAL" });
        continue;
      }
      user = r.data;
      status = "baru";
      created += 1;
      await sleep(250);
    } else {
      existed += 1;
    }

    // Pastikan baris profiles ada (bila trigger 0004 belum jalan, buat manual).
    const prof = await api(`/rest/v1/profiles?id=eq.${user.id}&select=id`);
    if (prof.ok && Array.isArray(prof.data) && prof.data.length === 0) {
      const ins = await api(`/rest/v1/profiles`, {
        method: "POST",
        body: { id: user.id, full_name: s.nama, email: s.email_placeholder, role: "petugas", is_active: true },
      });
      if (ins.ok) {
        profilesFixed += 1;
        console.log(`  (profil ${s.nama} dibuat manual — trigger 0004 belum aktif)`);
      } else {
        console.log(`  ! profil ${s.nama} tidak bisa dibuat manual (${ins.status}) — jalankan migrasi 0004.`);
      }
    }

    // Petakan jadwal dari UUID placeholder ke id akun asli.
    const remap = await api(
      `/rest/v1/activity_schedules?assigned_to=eq.${s.profile_id}`,
      { method: "PATCH", body: { assigned_to: user.id }, prefer: "return=representation" },
    );
    if (remap.ok) {
      const n = Array.isArray(remap.data) ? remap.data.length : 0;
      remapped += n;
      if (n === 0) console.log(`  (jadwal ${s.nama}: sudah dipetakan sebelumnya / tidak ada jadwal placeholder)`);
    } else {
      console.log(`  ! jadwal ${s.nama} gagal dipetakan (${remap.status} ${remap.data?.message || ""})`);
    }

    // Hapus baris profiles placeholder (id lama), bila sudah tidak dipakai.
    if (s.profile_id !== user.id) {
      const del = await api(`/rest/v1/profiles?id=eq.${s.profile_id}`, { method: "DELETE" });
      if (!del.ok && del.status !== 404) {
        console.log(`  (profil placeholder ${s.nama} tidak terhapus: ${del.status} — mungkin masih dipakai laporan; aman diabaikan)`);
      }
    }

    console.log(`✔ ${label}: ${status} → ${s.email_placeholder} (id ${user.id.slice(0, 8)}…)`);
    out.push({
      ...s,
      email: s.email_placeholder,
      password: status === "baru" ? pw : "(tidak diubah — pakai kata sandi lama)",
      user_id: user.id,
      status,
    });
  }

  const header = "nama,kelas,hari,pj,email,password,user_id,status\n";
  const rows = out
    .map((r) => [r.nama, r.kelas, r.hari, r.pj, r.email, r.password, r.user_id, r.status].join(","))
    .join("\n");
  writeFileSync(OUT_PATH, header + rows + "\n", "utf8");

  console.log("\n== SELESAI ==");
  console.log(`Akun baru dibuat : ${created}`);
  console.log(`Akun sudah ada   : ${existed}`);
  console.log(`Jadwal dipetakan : ${remapped} baris jadwal (assigned_to placeholder → id asli)`);
  console.log(`Profil dibuat manual (trigger belum aktif): ${profilesFixed}`);
  console.log(`Daftar akun tersimpan di: ${OUT_PATH}`);
  console.log("PENTING: file itu berisi kata sandi — JANGAN commit ke Git, simpan baik-baik dan bagikan ke tiap siswa.");
  console.log("Jadwal Pramuka Jumat–Sabtu tidak disentuh (tanpa assigned_to).");
}

main().catch((e) => {
  console.error(`\n✖ Terhenti karena error: ${e.message}`);
  process.exit(1);
});
