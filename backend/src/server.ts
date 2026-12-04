import { createApp } from "./app";
import { env } from "./config";

/** Entry point server lokal (npm run dev / npm start).
 *  Di Vercel, serverless entry-nya adalah api/index.ts di root proyek
 *  yang memakai createApp() yang sama — file ini tidak dipakai di sana. */
const app = createApp();

app.listen(env.PORT, () => {
  console.log(`GEMBBIRA API listening on :${env.PORT}`);
});
