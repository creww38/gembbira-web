import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { getAdmin } from "../lib/supabaseAdmin";
import { ok } from "../lib/http";
import { ApiError } from "../middleware/error";

export const meRouter = Router();

function profileShape(row: Record<string, unknown>) {
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    role: row.role,
    is_active: row.is_active ?? true,
    created_at: row.created_at,
  };
}

meRouter.get("/me", (req: Request, res: Response) => {
  ok(res, profileShape(req.user as unknown as Record<string, unknown>));
});

const updateMeSchema = z.object({
  full_name: z.string().trim().min(1, "Nama lengkap wajib diisi").max(100),
});

meRouter.put("/me", async (req: Request, res: Response) => {
  const body = updateMeSchema.parse(req.body);
  const { data, error } = await getAdmin()
    .from("profiles")
    .update({ full_name: body.full_name })
    .eq("id", req.user!.id)
    .select("id, full_name, email, role, is_active, created_at")
    .single();
  if (error || !data) throw new ApiError(400, "Gagal memperbarui profil");
  ok(res, profileShape(data as unknown as Record<string, unknown>));
});
