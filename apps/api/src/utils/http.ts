import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ZodTypeAny, z } from 'zod';
import { HttpError } from './errors';

export const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => { fn(req, res, next).catch(next); };

/** Valida req.body (ou query/params) com Zod e devolve os dados tipados. */
export function parse<S extends ZodTypeAny>(schema: S, data: unknown): z.infer<S> {
  const r = schema.safeParse(data);
  if (!r.success) {
    const fields: Record<string, string> = {};
    for (const i of r.error.issues) fields[i.path.join('.') || '_'] ??= i.message;
    throw new HttpError(400, Object.values(fields)[0] ?? 'Dados inválidos', 'VALIDATION', fields);
  }
  return r.data;
}

export const param = (req: Request, name: string): string => {
  const v = req.params[name];
  if (typeof v !== 'string' || v.length === 0 || v.length > 128) throw new HttpError(400, 'Parâmetro inválido', 'BAD_REQUEST');
  return v;
};

export function pageParams(q: Request['query'], max = 100) {
  const page = Math.max(1, Number(q.page) || 1);
  const size = Math.min(max, Math.max(1, Number(q.size) || 25));
  return { page, size, skip: (page - 1) * size, take: size };
}
