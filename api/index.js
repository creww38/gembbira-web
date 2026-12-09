/** Serverless entry untuk Vercel (CommonJS).
 *
 * Kenapa .js, bukan .ts: Vercel mentranspile api/index.ts dengan
 * import ESM tetap utuh, tapi Node memuat hasilnya sebagai CommonJS
 * (root package.json tidak punya "type": "module") sehingga function
 * crash dengan "Cannot use import statement outside a module" di
 * setiap pemanggilan. File .js ini memakai require() biasa, jadi
 * aman di runtime Vercel.
 *
 * Memuat hasil kompilasi backend (backend/dist/app.js) — backend
 * dikompilasi dulu di buildCommand (lihat package.json
 * "build:vercel"). Tidak ada listen() di sini — Vercel yang memanggil
 * handler ini. Env var dibaca dari konfigurasi Vercel
 * (lihat DEPLOY_VERCEL.md). */
const { createApp } = require("../backend/dist/app");

module.exports = createApp();
