import { Router, raw } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { getDb } from '../../db';
import { getEnv } from '../../config/env';
import { me, requireAuth } from '../../middleware/auth';
import { proofLimiter } from '../../middleware/rate-limit';
import { asyncHandler, param, parse } from '../../utils/http';
import { getPaymentProvider } from '../../services/payments/providers';
import { PAYMENT_METHODS, applyWebhookEvent, submitProof } from '../../services/payments/payments.service';
import { giftUrl } from '../../services/gifts.service';
import { getStorage } from '../../services/storage';
import { signProofUrl, verifyProofSignature } from '../../services/tokens';
import { HttpError, notFound, unprocessable } from '../../utils/errors';

export const paymentsRouter = Router();

/**
 * Webhook do fornecedor. Usa o corpo BRUTO (necessário para validar a assinatura HMAC).
 * Nenhum pagamento é confirmado sem assinatura válida e valor correspondente.
 */
export const paymentsWebhookRouter = Router();
paymentsWebhookRouter.post('/webhook', raw({ type: '*/*', limit: '100kb' }), asyncHandler(async (req, res) => {
  const event = getPaymentProvider().verifyWebhook(Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0), req.headers);
  if (!event) throw new HttpError(400, 'Evento inválido ou assinatura incorreta', 'BAD_WEBHOOK');
  const payment = await applyWebhookEvent(event);
  res.json({ ok: true, status: payment.status });
}));

/** Dados de pagamento mostrados ao cliente (Multicaixa Express e KWiK). */
paymentsRouter.get('/methods', requireAuth, (_req, res) => {
  const env = getEnv();
  res.json({
    multicaixa: { entity: env.PAYMENT_ENTITY, reference: env.PAYMENT_REFERENCE, fee: 'Taxa: 50 Kz/transação (operações > 100.000 Kz/dia)' },
    kwik: { iban: env.PAYMENT_IBAN, beneficiary: env.PAYMENT_BENEFICIARY },
  });
});

paymentsRouter.get('/', requireAuth, asyncHandler(async (req, res) => {
  const rows = await getDb().payment.findMany({ where: { userId: me(req).id }, orderBy: { createdAt: 'desc' }, include: { project: { select: { id: true, title: true } } } });
  res.json({ payments: rows.map((p) => ({ id: p.id, reference: p.reference, status: p.status, planCode: p.planCode, listPriceKz: p.listPriceKz, discountKz: p.discountKz, amountKz: p.amountKz, createdAt: p.createdAt, confirmedAt: p.confirmedAt, project: p.project })) });
}));

/** Estado de um pedido (o cliente consulta enquanto aguarda a confirmação). O link só aparece depois de CONFIRMED. */
paymentsRouter.get('/:id', requireAuth, asyncHandler(async (req, res) => {
  const p = await getDb().payment.findFirst({ where: { id: param(req, 'id'), userId: me(req).id }, include: { project: { include: { gift: true } } } });
  if (!p) throw notFound('Pagamento não encontrado');
  const gift = p.status === 'CONFIRMED' && p.project?.gift?.status === 'ACTIVE' ? { slug: p.project.gift.slug, url: giftUrl(p.project.gift.slug) } : null;
  res.json({
    payment: {
      id: p.id, reference: p.reference, status: p.status, planCode: p.planCode, amountKz: p.amountKz, method: p.method, txId: p.txId,
      attempts: p.proofAttempts, rejectedReason: p.rejectedReason, submittedAt: p.proofUploadedAt, confirmedAt: p.confirmedAt,
      proofUrl: p.proofKey && p.status === 'SUBMITTED' ? signProofUrl(p.id, 600) : null,
    },
    gift,
  });
}));

const proofUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: Math.ceil(getEnvMb() * 1024 * 1024), files: 1, fields: 4 } });
function getEnvMb() { try { return getEnv().PAYMENT_PROOF_MAX_MB; } catch { return 8; } }

/** O cliente envia a fotografia do comprovativo e o ID da transação. */
paymentsRouter.post('/:id/proof', requireAuth, proofLimiter, proofUpload.single('proof'), asyncHandler(async (req, res) => {
  const body = parse(z.object({ txId: z.string().trim().min(1).max(60), method: z.enum(PAYMENT_METHODS) }), req.body);
  if (!req.file) throw unprocessable('Envie a fotografia do comprovativo.');
  const p = await submitProof({ paymentId: param(req, 'id'), userId: me(req).id, txIdRaw: body.txId, method: body.method, file: req.file.buffer, ip: req.ip });
  res.status(201).json({ payment: { id: p.id, status: p.status, txId: p.txId, attempts: p.proofAttempts, proofUrl: signProofUrl(p.id, 600) } });
}));

/** Entrega do comprovativo por URL assinada e curta (a tag <img> não envia Authorization). Nunca em cache. */
paymentsRouter.get('/:id/proof', asyncHandler(async (req, res) => {
  const id = param(req, 'id');
  if (!verifyProofSignature(id, Number(req.query.e), String(req.query.s ?? ''))) throw new HttpError(403, 'Link do comprovativo inválido ou expirado', 'BAD_SIGNATURE');
  const p = await getDb().payment.findUnique({ where: { id }, select: { proofKey: true, proofMime: true } });
  if (!p?.proofKey) throw notFound();
  res.setHeader('Content-Type', p.proofMime ?? 'application/octet-stream');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'");
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  (await getStorage().read(p.proofKey)).pipe(res);
}));
