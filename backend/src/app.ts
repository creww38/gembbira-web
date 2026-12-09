import express, { type Express, type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { env } from "./config";
import { requireAuth, requireActive } from "./middleware/auth";
import { errorHandler } from "./middleware/error";
import { healthRouter } from "./routes/health";
import { meRouter } from "./routes/me";
import { dashboardRouter } from "./routes/dashboard";
import { reportsRouter } from "./routes/reports";
import { verificationsRouter } from "./routes/verifications";
import { schedulesRouter } from "./routes/schedules";
import { photosRouter } from "./routes/photos";
import {
  checkSchedulesRouter,
  notificationsRouter,
} from "./routes/notifications";
import { usersRouter } from "./routes/users";
import { coopsRouter, plotsRouter } from "./routes/resources";
import { logsRouter } from "./routes/logs";

/** Merakit aplikasi Express (middleware + semua route /api/v1).
 *  Tidak memanggil listen() — dipakai server lokal (server.ts) dan
 *  serverless Vercel (api/index.ts di root proyek). */
export function createApp(): Express {
  const app = express();

  app.use(helmet());
  // Origin yang diizinkan: dari env CORS_ORIGIN, ditambah localhost:3000
  // agar frontend yang dijalankan lokal (npm run dev) bisa memanggil API
  // yang sudah live di Vercel tanpa kena blokir CORS. Auth JWT tetap wajib,
  // jadi ini tidak membuka akses data ke pihak lain.
  const allowedOrigins = [
    ...env.CORS_ORIGIN.split(",").map((o) => o.trim()).filter(Boolean),
    "http://localhost:3000",
    "http://127.0.0.1:3000",
  ];
  app.use(
    cors({
      origin: [...new Set(allowedOrigins)],
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: "draft-7",
      legacyHeaders: false,
      message: { error: "Terlalu banyak permintaan, coba lagi nanti" },
    }),
  );

  // Health tanpa autentikasi.
  app.use("/api/v1", healthRouter);
  // check-schedules punya auth sendiri (cron secret atau admin login).
  app.use("/api/v1", checkSchedulesRouter);

  // Semua route lain wajib JWT + akun aktif.
  const api = express.Router();
  api.use(requireAuth, requireActive);
  api.use(meRouter);
  api.use(dashboardRouter);
  api.use(reportsRouter);
  api.use(verificationsRouter);
  api.use(schedulesRouter);
  api.use(photosRouter);
  api.use(notificationsRouter);
  api.use(usersRouter);
  api.use(coopsRouter);
  api.use(plotsRouter);
  api.use(logsRouter);
  app.use("/api/v1", api);

  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: "Not found" });
  });

  app.use(errorHandler);
  return app;
}
