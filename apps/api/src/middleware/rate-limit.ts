import rateLimit from 'express-rate-limit';

const base = { standardHeaders: true, legacyHeaders: false } as const;
const msg = (m: string) => ({ error: { code: 'RATE_LIMITED', message: m } });

export const globalLimiter = rateLimit({ ...base, windowMs: 15 * 60_000, limit: 600, message: msg('Demasiados pedidos. Tente novamente em instantes.') });
export const authLimiter = rateLimit({ ...base, windowMs: 15 * 60_000, limit: 20, message: msg('Demasiadas tentativas. Aguarde alguns minutos.') });
export const unlockLimiter = rateLimit({ ...base, windowMs: 15 * 60_000, limit: 8, message: msg('Demasiadas tentativas de código. Aguarde alguns minutos.'), keyGenerator: (req) => `${req.ip}:${req.params.slug}` });
export const reportLimiter = rateLimit({ ...base, windowMs: 60 * 60_000, limit: 10, message: msg('Demasiadas denúncias. Tente mais tarde.') });
export const uploadLimiter = rateLimit({ ...base, windowMs: 15 * 60_000, limit: 120, message: msg('Demasiados envios. Aguarde alguns minutos.') });
/** Comprovativos: poucas tentativas por utilizador (evita tentativas em massa de burlar a verificação). */
export const proofLimiter = rateLimit({ ...base, windowMs: 60 * 60_000, limit: 8, message: msg('Demasiados envios de comprovativo. Aguarde antes de tentar de novo.') });
/** Envio por partes (uploads grandes): muitos pedidos pequenos. */
export const chunkLimiter = rateLimit({ ...base, windowMs: 15 * 60_000, limit: 4000, message: msg('Demasiados envios. Aguarde alguns minutos.') });
/** Ações sensíveis do administrador (confirmar/rejeitar pagamentos). */
export const strictAdminLimiter = rateLimit({ ...base, windowMs: 60_000, limit: 30, message: msg('Demasiadas ações seguidas. Aguarde um minuto.') });
