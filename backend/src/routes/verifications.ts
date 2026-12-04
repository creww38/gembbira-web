import { Router, type Request, type Response } from "express";
import { getAdmin } from "../lib/supabaseAdmin";
import { list } from "../lib/http";
import { isAdminRole } from "../middleware/auth";
import { loadMaps, targetName } from "../lib/helpers";

export const verificationsRouter = Router();

verificationsRouter.get("/verifications", async (req: Request, res: Response) => {
  const admin = getAdmin();
  const user = req.user!;
  const isAdmin = isAdminRole(user.role);

  const { data, error } = await admin
    .from("activity_verifications")
    .select("id, report_id, verifier_id, status, notes, verified_at")
    .order("verified_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);

  const reportIds = [...new Set((data ?? []).map((v) => v.report_id))];
  const { data: reports } = await admin
    .from("activity_reports")
    .select("id, activity_type, target_id, user_id")
    .in("id", reportIds);
  const reportById = new Map((reports ?? []).map((r) => [r.id as string, r]));

  const maps = await loadMaps(admin);

  const result = (data ?? [])
    .filter((v) => {
      if (isAdmin) return true;
      const r = reportById.get(v.report_id);
      return r?.user_id === user.id;
    })
    .map((v) => {
      const r = reportById.get(v.report_id);
      return {
        id: v.id,
        report_id: v.report_id,
        verifier_id: v.verifier_id,
        verifier_name: maps.profiles.get(v.verifier_id)?.full_name ?? "",
        status: v.status,
        notes: v.notes,
        verified_at: v.verified_at,
        report_summary: r
          ? {
              activity_type: r.activity_type,
              target_name: targetName(maps, r.activity_type, r.target_id),
              user_name: maps.profiles.get(r.user_id)?.full_name ?? "",
            }
          : null,
      };
    });

  list(res, result);
});
