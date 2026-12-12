import type { PlanCode } from '@lovoria/shared';
import { getDb } from '../../db';
import { conflict, notFound, unprocessable } from '../../utils/errors';
import { paymentReference } from '../../utils/crypto';
import { couponProblem, computePrice } from '../../utils/pricing';
import { canTransition } from '../../utils/payment-state';
import { getPaymentProvider, type WebhookEvent } from './providers';
import { getPlan } from '../settings';

export async function createCheckout(args: { userId: string; projectId: string; planCode: PlanCode; couponCode?: string }) {
  const db = getDb();
  const plan = await getPlan(args.planCode);
  if (!plan.active) throw unprocessable('Este plano não está disponível');

  let coupon = null as Awaited<ReturnType<typeof db.coupon.findUnique>>;
  if (args.couponCode) {
    coupon = await db.coupon.findUnique({ where: { code: args.couponCode.trim().toUpperCase() } });
    if (!coupon) throw unprocessable('Cupão inválido');
    const problem = couponProblem(coupon);
    if (problem) throw unprocessable(problem);
  }
  const price = computePrice(plan.priceKz, coupon);
  const provider = getPaymentProvider();

  const payment = await db.$transaction(async (tx) => {
    await tx.payment.updateMany({ where: { projectId: args.projectId, status: 'PENDING' }, data: { status: 'CANCELLED' } });
    const p = await tx.payment.create({
      data: {
        reference: paymentReference(), userId: args.userId, projectId: args.projectId, planCode: args.planCode,
        listPriceKz: price.listPriceKz, discountKz: price.discountKz, amountKz: price.amountKz,
        couponId: coupon?.id, provider: provider.name,
      },
    });
    await tx.project.update({ where: { id: args.projectId }, data: { planCode: args.planCode, status: 'AWAITING_PAYMENT' } });
    return p;
  });

  // Total 0 Kz por cupão: não há dinheiro a confirmar; a confirmação é interna e fica registada.
  if (payment.amountKz === 0) return { payment: await confirmPayment(payment.id, { source: 'zero_amount_coupon' }), charge: null };
  return { payment, charge: provider.describeCharge({ reference: payment.reference, amountKz: payment.amountKz }) };
}

/** Confirma um pagamento PENDENTE. Idempotente: confirmar duas vezes não duplica efeitos. */
export async function confirmPayment(paymentId: string, meta: { source: string; providerRef?: string }) {
  const db = getDb();
  return db.$transaction(async (tx) => {
    const current = await tx.payment.findUnique({ where: { id: paymentId } });
    if (!current) throw notFound('Pagamento não encontrado');
    if (current.status === 'CONFIRMED') return current;
    if (!canTransition(current.status, 'CONFIRMED')) throw conflict(`Pagamento em estado ${current.status} não pode ser confirmado`, 'INVALID_TRANSITION');

    const res = await tx.payment.updateMany({
      where: { id: paymentId, status: 'PENDING' },
      data: { status: 'CONFIRMED', confirmedAt: new Date(), providerRef: meta.providerRef ?? `${meta.source}:${paymentId}` },
    });
    if (res.count === 0) return (await tx.payment.findUnique({ where: { id: paymentId } }))!;

    if (current.projectId) {
      await tx.project.updateMany({
        where: { id: current.projectId, status: { in: ['DRAFT', 'IN_CREATION', 'AWAITING_PAYMENT'] } },
        data: { status: 'PAID', planCode: current.planCode },
      });
    }
    if (current.couponId) await tx.coupon.update({ where: { id: current.couponId }, data: { redeemed: { increment: 1 } } });
    return (await tx.payment.findUnique({ where: { id: paymentId } }))!;
  });
}

export async function failPayment(paymentId: string) {
  const db = getDb();
  const p = await db.payment.findUnique({ where: { id: paymentId } });
  if (!p) throw notFound('Pagamento não encontrado');
  if (p.status === 'FAILED') return p;
  if (!canTransition(p.status, 'FAILED')) throw conflict(`Pagamento em estado ${p.status} não pode falhar`, 'INVALID_TRANSITION');
  return db.payment.update({ where: { id: paymentId }, data: { status: 'FAILED' } });
}

/** Reembolso (registo): o dinheiro é devolvido fora da plataforma ou pelo fornecedor. Despublica o presente. */
export async function refundPayment(paymentId: string) {
  const db = getDb();
  return db.$transaction(async (tx) => {
    const p = await tx.payment.findUnique({ where: { id: paymentId } });
    if (!p) throw notFound('Pagamento não encontrado');
    if (p.status === 'REFUNDED') return p;
    if (!canTransition(p.status, 'REFUNDED')) throw conflict('Só pagamentos confirmados podem ser reembolsados', 'INVALID_TRANSITION');
    const updated = await tx.payment.update({ where: { id: paymentId }, data: { status: 'REFUNDED', refundedAt: new Date() } });
    if (p.projectId) {
      await tx.gift.updateMany({ where: { projectId: p.projectId, status: 'ACTIVE' }, data: { status: 'UNPUBLISHED', unpublishedAt: new Date() } });
      await tx.project.updateMany({ where: { id: p.projectId, status: { in: ['PAID', 'PUBLISHED'] } }, data: { status: 'AWAITING_PAYMENT' } });
    }
    return updated;
  });
}

/** Aplica um evento de webhook JÁ VERIFICADO (assinatura válida). Confere referência e valor. */
export async function applyWebhookEvent(ev: WebhookEvent) {
  const db = getDb();
  const p = await db.payment.findUnique({ where: { reference: ev.reference } });
  if (!p) throw notFound('Referência desconhecida');
  if (ev.amountKz !== p.amountKz) throw unprocessable('Valor do evento não corresponde ao pagamento');
  if (ev.status === 'CONFIRMED') return confirmPayment(p.id, { source: 'webhook', providerRef: ev.providerRef });
  if (ev.status === 'FAILED') return failPayment(p.id);
  return refundPayment(p.id);
}
