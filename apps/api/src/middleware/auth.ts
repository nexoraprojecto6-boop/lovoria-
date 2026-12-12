import type { NextFunction, Request, Response } from 'express';
import { getDb } from '../db';
import { forbidden, unauthorized } from '../utils/errors';
import { verifyAccessToken } from '../services/tokens';

export interface AuthUser { id: string; role: 'USER' | 'ADMIN'; email: string; name: string }
declare global {
  namespace Express { interface Request { user?: AuthUser } }
}

async function authenticate(req: Request): Promise<AuthUser> {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) throw unauthorized();
  let payload;
  try { payload = verifyAccessToken(h.slice(7)); } catch { throw unauthorized(); }
  // O papel e o estado vêm SEMPRE da base de dados (um token antigo não preserva privilégios nem contas bloqueadas).
  const u = await getDb().user.findUnique({ where: { id: payload.sub }, select: { id: true, role: true, email: true, name: true, status: true } });
  if (!u) throw unauthorized();
  if (u.status === 'BLOCKED') throw forbidden('Conta bloqueada');
  return { id: u.id, role: u.role, email: u.email, name: u.name };
}

export const requireAuth = (req: Request, _res: Response, next: NextFunction) => {
  authenticate(req).then((u) => { req.user = u; next(); }, next);
};
export const requireAdmin = (req: Request, _res: Response, next: NextFunction) => {
  authenticate(req).then((u) => {
    if (u.role !== 'ADMIN') throw forbidden('Apenas administradores');
    req.user = u; next();
  }).catch(next);
};
export const me = (req: Request): AuthUser => { if (!req.user) throw unauthorized(); return req.user; };
