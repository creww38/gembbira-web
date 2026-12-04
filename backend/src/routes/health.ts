import { Router, type Request, type Response } from "express";
import { isSupabaseConfigured } from "../config";

export const healthRouter = Router();

healthRouter.get("/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    time: new Date().toISOString(),
    supabaseConfigured: isSupabaseConfigured(),
  });
});
