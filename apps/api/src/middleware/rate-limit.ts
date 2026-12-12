import rateLimit from 'express-rate-limit';

const base = { standardHeaders: true, legacyHeaders: false } as const;
const msg = (m: string) => ({ error: { code: 'RATE_LIMITED', message: m } });

export const globalLimiter = rateLimit({ ...base, windowMs: 15 * 60_000, limit: 600, message: msg('Demasiados pedidos. Tente novamente em instantes.') });
export const authLimiter = rateLimit({ ...base, windowMs: 15 * 60_000, limit: 20, message: msg('Demasiadas tentativas. Aguarde alguns minutos.') });
export const unlockLimiter = rateLimit({ ...base, windowMs: 15 * 60_000, limit: 8, message: msg('Demasiadas tentativas de código. Aguarde alguns minutos.'), keyGenerator: (req) => `${req.ip}:${req.params.slug}` });
export const reportLimiter = rateLimit({ ...base, windowMs: 60 * 60_000, limit: 10, message: msg('Demasiadas denúncias. Tente mais tarde.') });
export const uploadLimiter = rateLimit({ ...base, windowMs: 15 * 60_000, limit: 120, message: msg('Demasiados envios. Aguarde alguns minutos.') });
