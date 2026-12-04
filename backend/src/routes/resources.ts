import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { getAdmin } from "../lib/supabaseAdmin";
import { list, ok } from "../lib/http";
import { ApiError, badRequest, notFound } from "../middleware/error";
import { requireRole } from "../middleware/auth";
import { logActivity } from "../lib/helpers";

export const coopsRouter = Router();
export const plotsRouter = Router();

const coopSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(100),
  description: z.string().max(500).default(""),
});

const plotSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(100),
  description: z.string().max(500).default(""),
  plant_type: z.string().max(100).default(""),
});

const coopPartial = coopSchema.partial();
const plotPartial = plotSchema.partial();

// ---- Kandang (coops) ----
coopsRouter.get("/coops", async (_req: Request, res: Response) => {
  const { data, error } = await getAdmin()
    .from("coops")
    .select("id, name, description, created_at")
    .order("name", { ascending: true });
  if (error) throw new ApiError(400, error.message);
  list(res, data ?? []);
});

coopsRouter.post(
  "/coops",
  requireRole("admin", "super_admin"),
  async (req: Request, res: Response) => {
    const admin = getAdmin();
    const body = coopSchema.parse(req.body);
    const { data, error } = await admin
      .from("coops")
      .insert(body)
      .select("id, name, description, created_at")
      .single();
    if (error || !data) {
      throw new ApiError(400, error?.message ?? "Gagal membuat kandang");
    }
    await logActivity(admin, req.user!.id, "coops.create", `${req.user!.full_name} membuat kandang ${body.name}`);
    ok(res, data, 201);
  },
);

coopsRouter.put(
  "/coops/:id",
  requireRole("admin", "super_admin"),
  async (req: Request, res: Response) => {
    const admin = getAdmin();
    const body = coopPartial.parse(req.body);
    if (Object.keys(body).length === 0) throw badRequest("Tidak ada data untuk diubah");
    const { data, error } = await admin
      .from("coops")
      .update(body)
      .eq("id", req.params.id)
      .select("id, name, description, created_at")
      .single();
    if (error || !data) throw notFound("Kandang tidak ditemukan");
    ok(res, data);
  },
);

coopsRouter.delete(
  "/coops/:id",
  requireRole("admin", "super_admin"),
  async (req: Request, res: Response) => {
    const admin = getAdmin();
    const { error } = await admin.from("coops").delete().eq("id", req.params.id);
    if (error) throw new ApiError(400, error.message);
    await logActivity(admin, req.user!.id, "coops.delete", `Kandang ${req.params.id} dihapus`);
    ok(res, { deleted: true });
  },
);

// ---- Lahan (farm_plots) ----
plotsRouter.get("/plots", async (_req: Request, res: Response) => {
  const { data, error } = await getAdmin()
    .from("farm_plots")
    .select("id, name, description, plant_type, created_at")
    .order("name", { ascending: true });
  if (error) throw new ApiError(400, error.message);
  list(res, data ?? []);
});

plotsRouter.post(
  "/plots",
  requireRole("admin", "super_admin"),
  async (req: Request, res: Response) => {
    const admin = getAdmin();
    const body = plotSchema.parse(req.body);
    const { data, error } = await admin
      .from("farm_plots")
      .insert(body)
      .select("id, name, description, plant_type, created_at")
      .single();
    if (error || !data) {
      throw new ApiError(400, error?.message ?? "Gagal membuat lahan");
    }
    await logActivity(admin, req.user!.id, "farm_plots.create", `${req.user!.full_name} membuat lahan ${body.name}`);
    ok(res, data, 201);
  },
);

plotsRouter.put(
  "/plots/:id",
  requireRole("admin", "super_admin"),
  async (req: Request, res: Response) => {
    const admin = getAdmin();
    const body = plotPartial.parse(req.body);
    if (Object.keys(body).length === 0) throw badRequest("Tidak ada data untuk diubah");
    const { data, error } = await admin
      .from("farm_plots")
      .update(body)
      .eq("id", req.params.id)
      .select("id, name, description, plant_type, created_at")
      .single();
    if (error || !data) throw notFound("Lahan tidak ditemukan");
    ok(res, data);
  },
);

plotsRouter.delete(
  "/plots/:id",
  requireRole("admin", "super_admin"),
  async (req: Request, res: Response) => {
    const admin = getAdmin();
    const { error } = await admin.from("farm_plots").delete().eq("id", req.params.id);
    if (error) throw new ApiError(400, error.message);
    await logActivity(admin, req.user!.id, "farm_plots.delete", `Lahan ${req.params.id} dihapus`);
    ok(res, { deleted: true });
  },
);
