import type { NextFunction, Request, Response } from "express";
import { ApiError } from "./error";
import { getAdmin, getAnon } from "../lib/supabaseAdmin";

export type Role = "super_admin" | "admin" | "petugas";

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  is_active: boolean;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/** Wajib JWT Supabase di header Authorization: Bearer <token>.
 *  401 bila token tidak valid, 403 bila pengguna belum punya profil. */
export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const header = req.headers.authorization ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token) throw new ApiError(401, "Token tidak ditemukan");

    const { data, error } = await getAnon().auth.getUser(token);
    if (error || !data.user) throw new ApiError(401, "Token tidak valid");

    const { data: profile, error: profileError } = await getAdmin()
      .from("profiles")
      .select("id, email, full_name, role, is_active")
      .eq("id", data.user.id)
      .single();
    if (profileError || !profile) {
      throw new ApiError(403, "Profil belum dibuat — hubungi admin");
    }

    req.user = {
      id: profile.id,
      email: profile.email,
      full_name: profile.full_name,
      role: profile.role as Role,
      is_active: profile.is_active ?? true,
    };
    next();
  } catch (err) {
    next(err);
  }
}

/** Hanya peran tertentu yang boleh lanjut (403 bila tidak). */
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      next(new ApiError(403, "Akses ditolak"));
      return;
    }
    next();
  };
}

/** Hanya akun aktif yang boleh lanjut (403 bila nonaktif). */
export function requireActive(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (!req.user) {
    next(new ApiError(401, "Token tidak ditemukan"));
    return;
  }
  if (!req.user.is_active) {
    next(new ApiError(403, "Akun tidak aktif — hubungi admin"));
    return;
  }
  next();
}

export function isAdminRole(role: Role): boolean {
  return role === "admin" || role === "super_admin";
}
