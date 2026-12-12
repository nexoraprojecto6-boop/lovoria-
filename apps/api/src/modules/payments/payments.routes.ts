import { Router, raw } from 'express';
import { getDb } from '../../db';
import { me, requireAuth } from '../../middleware/auth';
import { asyncHandler } from '../../utils/http';
import { getPaymentProvider } from '../../services/payments/providers';
import { applyWebhookEvent } from '../../services/payments/payments.service';
import { HttpError } from '../../utils/errors';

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

paymentsRouter.get('/', requireAuth, asyncHandler(async (req, res) => {
  const rows = await getDb().payment.findMany({ where: { userId: me(req).id }, orderBy: { createdAt: 'desc' }, include: { project: { select: { id: true, title: true } } } });
  res.json({ payments: rows.map((p) => ({ id: p.id, reference: p.reference, status: p.status, planCode: p.planCode, listPriceKz: p.listPriceKz, discountKz: p.discountKz, amountKz: p.amountKz, createdAt: p.createdAt, confirmedAt: p.confirmedAt, project: p.project })) });
}));
