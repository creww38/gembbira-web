// GEMBBIRA — Edge Function: kirim email ke super_admin saat laporan baru masuk.
// Dipanggil otomatis oleh trigger database (migrasi 0006) setiap ada INSERT
// di activity_reports. Bukan dipanggil aplikasi secara langsung.
//
// Cara kerja:
//   1. Terima { report_id }, ambil detail laporan + nama pelapor + nama target.
//   2. Ambil semua email super_admin yang aktif dari tabel profiles.
//   3. Kirim email lewat Resend (RESEND_API_KEY di-set sebagai secret).
//
// Pengirim: onboarding@resend.dev (bawaan Resend, tanpa verifikasi domain).
// Di paket gratis Resend, pengirim ini hanya boleh mengirim ke alamat email
// pemilik akun Resend — jadi daftar Resend dengan email yang SAMA dengan
// email super_admin (creww810@gmail.com). Bila nanti mau mengirim ke alamat
// lain, verifikasi domain sendiri di Resend dan ganti FROM di bawah.
//
// Secret yang dibutuhkan (otomatis tersedia, kecuali RESEND_API_KEY):
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (bawaan Supabase),
//   RESEND_API_KEY (di-set manual: supabase secrets set RESEND_API_KEY=re_...)

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const APP_URL = "https://gembbira-web.vercel.app";
const FROM = "GEMBBIRA <onboarding@resend.dev>";
const CHICKEN_TASKS = new Set(["feeding", "cleaning", "egg_count"]);

const ACTIVITY_LABEL: Record<string, string> = {
  feeding: "Pemberian Pakan",
  watering: "Penyiraman",
  cleaning: "Bersihkan Kotoran",
  egg_count: "Catat Telur",
  weeding: "Bersihkan Rumput",
  pest_monitoring: "Pantau Hama",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function fmtWIB(iso: string): string {
  try {
    return new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" });
  } catch {
    return iso;
  }
}

Deno.serve(async (req: Request) => {
  try {
    if (req.method !== "POST") return json({ ok: false, error: "method harus POST" }, 405);
    const { report_id } = (await req.json()) as { report_id?: string };
    if (!report_id) return json({ ok: false, error: "report_id wajib diisi" }, 400);

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);

    const { data: report } = await admin
      .from("activity_reports")
      .select("id, activity_type, target_id, quantity, unit, notes, performed_at, status, user_id, created_at")
      .eq("id", report_id)
      .single();
    if (!report) return json({ ok: true, emailed: 0, note: "laporan tidak ditemukan" });
    if (report.status !== "pending_verification") {
      return json({ ok: true, emailed: 0, note: "laporan bukan pending_verification" });
    }

    const { data: reporter } = await admin
      .from("profiles")
      .select("full_name, email")
      .eq("id", report.user_id)
      .single();

    let targetName = "";
    if (CHICKEN_TASKS.has(report.activity_type as string)) {
      const { data } = await admin.from("coops").select("name").eq("id", report.target_id).single();
      targetName = (data?.name as string) ?? "";
    } else {
      const { data } = await admin.from("farm_plots").select("name").eq("id", report.target_id).single();
      targetName = (data?.name as string) ?? "";
    }

    const { data: supers } = await admin
      .from("profiles")
      .select("email")
      .eq("role", "super_admin")
      .eq("is_active", true);
    const to = [...new Set(((supers ?? []) as { email: string }[]).map((s) => s.email).filter(Boolean))];
    if (to.length === 0) return json({ ok: true, emailed: 0, note: "tidak ada super_admin aktif" });
    if (!RESEND_API_KEY) return json({ ok: false, error: "RESEND_API_KEY belum di-set" }, 500);

    const label = ACTIVITY_LABEL[report.activity_type as string] ?? (report.activity_type as string);
    const reporterName = (reporter?.full_name as string) ?? "Petugas";
    const qty = report.quantity != null ? `${report.quantity} ${report.unit ?? ""}`.trim() : "-";
    const subject = `Laporan baru menunggu verifikasi — ${label} oleh ${reporterName}`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; color: #17251c;">
        <h2 style="color: #14532d;">Laporan baru menunggu verifikasi</h2>
        <p><strong>${esc(reporterName)}</strong> mengirim laporan <strong>${esc(label)}</strong> dan menunggu persetujuan Anda.</p>
        <table style="border-collapse: collapse;">
          <tr><td style="padding: 4px 12px 4px 0; color: #5b6b60;">Tugas</td><td><strong>${esc(label)}</strong></td></tr>
          <tr><td style="padding: 4px 12px 4px 0; color: #5b6b60;">Target</td><td>${esc(targetName || "-")}</td></tr>
          <tr><td style="padding: 4px 12px 4px 0; color: #5b6b60;">Jumlah</td><td>${esc(qty)}</td></tr>
          <tr><td style="padding: 4px 12px 4px 0; color: #5b6b60;">Waktu pelaksanaan</td><td>${esc(fmtWIB(report.performed_at as string))} WIB</td></tr>
          <tr><td style="padding: 4px 12px 4px 0; color: #5b6b60;">Catatan</td><td>${esc((report.notes as string) || "-")}</td></tr>
        </table>
        <p style="margin-top: 16px;">
          <a href="${APP_URL}/verifikasi" style="background: #14532d; color: #fff; padding: 10px 18px; border-radius: 8px; text-decoration: none;">Buka Verifikasi</a>
        </p>
        <p style="color: #5b6b60; font-size: 12px;">GEMBBIRA · Grow Better, Build Smarter · Email otomatis, jangan dibalas.</p>
      </div>`;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: FROM, to, subject, html }),
    });
    const resBody = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error("Resend error:", JSON.stringify(resBody));
      return json({ ok: false, error: "Resend menolak email", detail: resBody }, 502);
    }
    return json({ ok: true, emailed: to.length, resend_id: (resBody as { id?: string }).id ?? null });
  } catch (e) {
    console.error(e);
    return json({ ok: false, error: String(e) }, 500);
  }
});
