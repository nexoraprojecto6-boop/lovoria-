import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
export const randomToken = (bytes = 32) => randomBytes(bytes).toString('base64url');

export function hmacHex(secret: string, data: string | Buffer): string {
  return createHmac('sha256', secret).update(data).digest('hex');
}
export function safeEqualHex(a: string, b: string): boolean {
  const ba = Buffer.from(a, 'utf8'), bb = Buffer.from(b, 'utf8');
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

const B32 = 'abcdefghjkmnpqrstuvwxyz23456789';
/** Sufixo aleatório (≈ 60 bits) — difícil de adivinhar. */
export function randomSuffix(len = 12): string {
  const bytes = randomBytes(len);
  return Array.from(bytes, (b) => B32[b % B32.length]).join('');
}

export function slugify(input: string, max = 32): string {
  const s = input.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max).replace(/-+$/g, '');
  return s || 'presente';
}
/** Ex.: "uma-historia-especial-k3j9x2m5q8vd" */
export const generateGiftSlug = (title: string) => `${slugify(title)}-${randomSuffix(12)}`;
export const paymentReference = () => `LOV-${randomSuffix(8).toUpperCase()}`;
