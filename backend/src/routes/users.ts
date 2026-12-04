import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { getAdmin } from "../lib/supabaseAdmin";
import { list, ok } from "../lib/http";
import { ApiError, badRequest, notFound } from "../middleware/error";
import { requireRole } from "../middleware/auth";
import { logActivity } from "../lib/helpers";

export const usersRouter = Router();

const roleEnum = z.enum(["super_admin", "admin", "petugas"]);

const createUserSchema = z.object({
  full_name: z.string().trim().min(1, "Nama lengkap wajib diisi").max(100),
  email: z.string().email("Email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
  role: roleEnum,
});

const updateUserSchema = z.object({
  full_name: z.string().trim().min(1).max(100).optional(),
  role: roleEnum.optional(),
  is_active: z.boolean().optional(),
});

const selectCols = "id, full_name, email, role, is_active, created_at";

usersRouter.get(
  "/users",
  requireRole("admin", "super_admin"),
  async (_req: Request, res: Response) => {
    const { data, error } = await getAdmin()
      .from("profiles")
      .select(selectCols)
      .order("created_at", { ascending: false });
    if (error) throw new ApiError(400, error.message);
    list(res, data ?? []);
  },
);

usersRouter.post(
  "/users",
  requireRole("admin", "super_admin"),
  async (req: Request, res: Response) => {
    const admin = getAdmin();
    const caller = req.user!;
    const body = createUserSchema.parse(req.body);

    // Admin biasa hanya boleh membuat petugas; pembuatan admin/super_admin
    // hanya oleh super_admin.
    if (
      (body.role === "admin" || body.role === "super_admin") &&
      caller.role !== "super_admin"
    ) {
      throw new ApiError(403, "Hanya super_admin yang dapat membuat admin");
    }

    const { data: authData, error: authError } =
      await admin.auth.admin.createUser({
        email: body.email,
        password: body.password,
        email_confirm: true,
        user_metadata: { full_name: body.full_name },
      });
    if (authError || !authData.user) {
      throw new ApiError(400, authError?.message ?? "Gagal membuat pengguna");
    }

    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .insert({
        id: authData.user.id,
        full_name: body.full_name,
        email: body.email,
        role: body.role,
        is_active: true,
      })
      .select(selectCols)
      .single();
    if (profileError || !profile) {
      // Rollback: hapus akun auth agar tidak ada pengguna tanpa profil.
      await admin.auth.admin.deleteUser(authData.user.id);
      throw new ApiError(
        400,
        profileError?.message ?? "Gagal membuat profil pengguna",
      );
    }

    await logActivity(
      admin,
      caller.id,
      "user.create",
      `${caller.full_name} membuat pengguna ${body.full_name} (${body.role})`,
    );
    ok(res, profile, 201);
  },
);

usersRouter.put(
  "/users/:id",
  requireRole("admin", "super_admin"),
  async (req: Request, res: Response) => {
    const admin = getAdmin();
    const caller = req.user!;
    const body = updateUserSchema.parse(req.body);
    if (Object.keys(body).length === 0) {
      throw badRequest("Tidak ada data untuk diubah");
    }

    const { data: target, error: targetError } = await admin
      .from("profiles")
      .select(selectCols)
      .eq("id", req.params.id)
      .single();
    if (targetError || !target) throw notFound("Pengguna tidak ditemukan");

    // Perubahan peran hanya oleh super_admin.
    if (body.role !== undefined && caller.role !== "super_admin") {
      throw new ApiError(403, "Hanya super_admin yang dapat mengubah peran");
    }
    // Admin biasa hanya boleh mengubah is_active (dan nama) petugas.
    if (caller.role === "admin") {
      if (target.role !== "petugas") {
        throw new ApiError(403, "Admin hanya dapat mengelola petugas");
      }
      if (body.role !== undefined) {
        throw new ApiError(403, "Hanya super_admin yang dapat mengubah peran");
      }
    }

    const { data, error } = await admin
      .from("profiles")
      .update(body)
      .eq("id", req.params.id)
      .select(selectCols)
      .single();
    if (error || !data) {
      throw new ApiError(400, error?.message ?? "Gagal memperbarui pengguna");
    }
    await logActivity(
      admin,
      caller.id,
      "user.update",
      `${caller.full_name} memperbarui pengguna ${target.full_name}`,
    );
    ok(res, data);
  },
);
