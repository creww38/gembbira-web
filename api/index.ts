import { createApp } from "../backend/src/app";

/** Serverless entry untuk Vercel: seluruh API Express (/api/v1/*) jalan
 *  sebagai satu serverless function di domain yang sama dengan frontend.
 *  Tidak ada listen() di sini — Vercel yang memanggil handler ini.
 *  Env var dibaca dari konfigurasi Vercel (lihat DEPLOY_VERCEL.md). */
const app = createApp();

export default app;
