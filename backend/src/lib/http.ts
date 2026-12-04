import type { Response } from "express";

export function ok(res: Response, data: unknown, status = 200): void {
  res.status(status).json({ data });
}

export function list(
  res: Response,
  data: unknown,
  meta?: Record<string, unknown>,
): void {
  res.status(200).json(meta ? { data, meta } : { data });
}
