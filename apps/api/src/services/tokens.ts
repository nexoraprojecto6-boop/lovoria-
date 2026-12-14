import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env';
import { hmacHex, safeEqualHex } from '../utils/crypto';

export interface AccessPayload { sub: string; role: 'USER' | 'ADMIN' }

export function signAccessToken(p: AccessPayload): string {
  const env = getEnv();
  return jwt.sign(p, env.JWT_ACCESS_SECRET, { expiresIn: `${env.JWT_ACCESS_TTL_MINUTES}m`, algorithm: 'HS256', issuer: 'lovoria', audience: 'access' });
}
export function verifyAccessToken(token: string): AccessPayload {
  const d = jwt.verify(token, getEnv().JWT_ACCESS_SECRET, { algorithms: ['HS256'], issuer: 'lovoria', audience: 'access' }) as jwt.JwtPayload;
  if (typeof d.sub !== 'string' || (d.role !== 'USER' && d.role !== 'ADMIN')) throw new Error('payload inválido');
  return { sub: d.sub, role: d.role };
}

/** Token de acesso a um presente protegido por código (válido 6 h). */
export function signGiftAccess(giftId: string): string {
  return jwt.sign({ gid: giftId }, getEnv().JWT_ACCESS_SECRET, { expiresIn: '6h', algorithm: 'HS256', issuer: 'lovoria', audience: 'gift' });
}
export function verifyGiftAccess(token: string | undefined, giftId: string): boolean {
  if (!token) return false;
  try {
    const d = jwt.verify(token, getEnv().JWT_ACCESS_SECRET, { algorithms: ['HS256'], issuer: 'lovoria', audience: 'gift' }) as jwt.JwtPayload;
    return d.gid === giftId;
  } catch { return false; }
}

// ---- URLs assinadas de media (as tags <img>/<video> não enviam Authorization) ----
export type MediaScope = 'o' | 'g'; // o = dono (preview), g = visitante de presente publicado

const mediaSig = (id: string, exp: number, scope: MediaScope) => hmacHex(`${getEnv().JWT_ACCESS_SECRET}:media`, `${id}.${exp}.${scope}`);

export function signMediaUrl(mediaId: string, scope: MediaScope, ttlSeconds: number, now = Date.now()): string {
  const exp = Math.floor(now / 1000) + ttlSeconds;
  return `${getEnv().API_PUBLIC_URL}/media/${encodeURIComponent(mediaId)}?e=${exp}&sc=${scope}&s=${mediaSig(mediaId, exp, scope)}`;
}
export function verifyMediaSignature(mediaId: string, exp: number, scope: string, sig: string, now = Date.now()): scope is MediaScope {
  if (scope !== 'o' && scope !== 'g') return false;
  if (!Number.isFinite(exp) || exp * 1000 < now) return false;
  return safeEqualHex(mediaSig(mediaId, exp, scope), sig);
}

// ---- URL assinada do comprovativo de pagamento (curta duração; só o dono e o administrador a recebem) ----
const proofSig = (paymentId: string, exp: number) => hmacHex(`${getEnv().JWT_ACCESS_SECRET}:proof`, `${paymentId}.${exp}`);
export function signProofUrl(paymentId: string, ttlSeconds = 600, now = Date.now()): string {
  const exp = Math.floor(now / 1000) + ttlSeconds;
  return `${getEnv().API_PUBLIC_URL}/payments/${encodeURIComponent(paymentId)}/proof?e=${exp}&s=${proofSig(paymentId, exp)}`;
}
export function verifyProofSignature(paymentId: string, exp: number, sig: string, now = Date.now()): boolean {
  if (!Number.isFinite(exp) || exp * 1000 < now) return false;
  return safeEqualHex(proofSig(paymentId, exp), sig);
}

// ---- Envio por partes (uploads grandes): o token guarda o que foi acordado no início ----
export interface UploadTicket { pid: string; uid: string; name: string; size: number; total: number; chunk: number; intent: 'auto' | 'audio'; jid: string }
export function signUploadTicket(t: UploadTicket): string {
  return jwt.sign(t, getEnv().JWT_ACCESS_SECRET, { expiresIn: '6h', algorithm: 'HS256', issuer: 'lovoria', audience: 'upload' });
}
export function verifyUploadTicket(token: string): UploadTicket | null {
  try {
    const d = jwt.verify(token, getEnv().JWT_ACCESS_SECRET, { algorithms: ['HS256'], issuer: 'lovoria', audience: 'upload' }) as jwt.JwtPayload & UploadTicket;
    return { pid: d.pid, uid: d.uid, name: d.name, size: d.size, total: d.total, chunk: d.chunk, intent: d.intent, jid: d.jid };
  } catch { return null; }
}
