import { Router, type Request, type Response } from "express";
import { getAdmin } from "../lib/supabaseAdmin";
import { list } from "../lib/http";
import { ApiError } from "../middleware/error";
import { requireRole } from "../middleware/auth";

export const logsRouter = Router();

logsRouter.get(
  "/logs",
  requireRole("admin", "super_admin"),
  async (_req: Request, res: Response) => {
    const { data, error } = await getAdmin()
      .from("activity_logs")
      .select("id, user_id, action, description, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new ApiError(400, error.message);
    list(res, data ?? []);
  },
);
