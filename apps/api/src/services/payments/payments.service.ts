import { createHash, randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import type { PlanCode } from '@lovoria/shared';
import { getDb } from '../../db';
import { conflict, notFound, unprocessable } from '../../utils/errors';
import { paymentReference } from '../../utils/crypto';
import { couponProblem, computePrice } from '../../utils/pricing';
import { canTransition } from '../../utils/payment-state';
import { getPaymentProvider, type WebhookEvent } from './providers';
import { getPlan } from '../settings';
import { getStorage } from '../storage';
import { sniffMedia } from '../../utils/sniff';
import { logger } from '../../utils/logger';
import { publishProject } from '../gifts.service';
import { sendGiftReadyEmail } from '../mailer';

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
  // Com um comprovativo em verificação não se abre outro pedido (evita duplicar/confundir a verificação).
  if (await db.payment.findFirst({ where: { projectId: args.projectId, status: 'SUBMITTED' }, select: { id: true } })) {
    throw conflict('Já existe um comprovativo em verificação para este presente. Aguarde a confirmação.', 'PROOF_UNDER_REVIEW');
  }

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
      where: { id: paymentId, status: { in: ['PENDING', 'SUBMITTED'] } },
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

// ---------------------------------------------------------------------------
// Pagamento por referência/entidade com comprovativo (fluxo manual, verificado por um administrador)
// ---------------------------------------------------------------------------
export const MAX_PROOF_ATTEMPTS = 3;
export const PAYMENT_METHODS = ['MULTICAIXA', 'KWIK'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** Normaliza o ID de transação: maiúsculas, sem espaços; 6 a 40 letras/números/hífen. */
export function normalizeTxId(raw: string): string | null {
  const t = raw.replace(/\s+/g, '').toUpperCase();
  return /^[A-Z0-9-]{6,40}$/.test(t) ? t : null;
}

/**
 * O cliente envia a fotografia do comprovativo e o ID da transação.
 * Defesas: imagem real (bytes, não extensão), SHA-256 único, ID único, no máximo 3 tentativas e
 * só o dono do pedido pode enviar. Nada disto confirma o pagamento: só um administrador o faz.
 */
export async function submitProof(a: { paymentId: string; userId: string; txIdRaw: string; method: PaymentMethod; file: Buffer; ip?: string }) {
  const db = getDb();
  const p = await db.payment.findFirst({ where: { id: a.paymentId, userId: a.userId } });
  if (!p) throw notFound('Pagamento não encontrado');
  if (p.provider !== 'manual') throw unprocessable('Este pagamento não usa comprovativo');
  if (p.status === 'SUBMITTED') throw conflict('O comprovativo já foi enviado e está em verificação.', 'PROOF_UNDER_REVIEW');
  if (p.status !== 'PENDING') throw conflict(`Pagamento em estado ${p.status}: não aceita comprovativo`, 'INVALID_TRANSITION');
  if (p.proofAttempts >= MAX_PROOF_ATTEMPTS) throw conflict('Limite de tentativas atingido. Crie um novo pedido ou contacte o suporte.', 'PROOF_ATTEMPTS');

  const txId = normalizeTxId(a.txIdRaw);
  if (!txId) throw unprocessable('ID de transação inválido: use 6 a 40 letras e números, tal como aparece no comprovativo.');
  const sniffed = sniffMedia(a.file.subarray(0, 32));
  if (!sniffed || sniffed.kind !== 'IMAGE' || sniffed.mime === 'image/gif') throw unprocessable('O comprovativo tem de ser uma fotografia ou captura de ecrã (JPG, PNG ou WebP).');

  const proofHash = createHash('sha256').update(a.file).digest('hex');
  const dup = await db.payment.findFirst({ where: { OR: [{ txId }, { proofHash }], NOT: { id: p.id } }, select: { txId: true } });
  if (dup) throw conflict(dup.txId === txId ? 'Este ID de transação já foi utilizado noutro pedido.' : 'Este comprovativo já foi utilizado noutro pedido.', 'DUPLICATE_PROOF');

  const storage = getStorage();
  const key = `payments/${p.id}/${randomUUID()}.${sniffed.ext}`;
  await storage.putBuffer(key, a.file, sniffed.mime);
  try {
    const res = await db.payment.updateMany({
      where: { id: p.id, userId: a.userId, status: 'PENDING', proofAttempts: p.proofAttempts },
      data: { status: 'SUBMITTED', method: a.method, txId, proofKey: key, proofHash, proofMime: sniffed.mime, proofUploadedAt: new Date(), proofAttempts: { increment: 1 }, rejectedReason: null, submittedIp: a.ip },
    });
    if (res.count === 0) throw conflict('O estado do pagamento mudou. Atualize a página.', 'INVALID_TRANSITION');
  } catch (e) {
    await storage.delete(key).catch(() => undefined);
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw conflict('Este ID de transação ou comprovativo já foi utilizado.', 'DUPLICATE_PROOF');
    throw e;
  }
  if (p.proofKey) await storage.delete(p.proofKey).catch(() => undefined);
  return (await db.payment.findUnique({ where: { id: p.id } }))!;
}

/** O administrador rejeita o comprovativo (ex.: valor errado, ilegível). O cliente pode reenviar até 3 vezes. */
export async function rejectProof(paymentId: string, reason: string) {
  const db = getDb();
  const p = await db.payment.findUnique({ where: { id: paymentId } });
  if (!p) throw notFound('Pagamento não encontrado');
  if (p.status !== 'SUBMITTED') throw conflict('Só é possível rejeitar comprovativos em verificação', 'INVALID_TRANSITION');
  const finalFail = p.proofAttempts >= MAX_PROOF_ATTEMPTS;
  // O ID e a imagem ficam livres (o cliente pode corrigir); o histórico fica no registo do administrador.
  return db.payment.update({ where: { id: p.id }, data: { status: finalFail ? 'FAILED' : 'PENDING', rejectedReason: reason, txId: null, proofHash: null } });
}

/**
 * Confirmação pelo administrador. Exige: pagamento manual, comprovativo em verificação,
 * valor digitado igual ao valor do pedido e confirmação explícita de que o ID existe no extrato.
 * Depois de confirmar, o link do presente é gerado (publicação automática).
 */
export async function confirmManualPayment(a: { paymentId: string; adminId: string; amountKz: number; txIdChecked: boolean }) {
  const db = getDb();
  const p = await db.payment.findUnique({ where: { id: a.paymentId } });
  if (!p) throw notFound('Pagamento não encontrado');
  if (p.provider !== 'manual') throw unprocessable('Este pagamento só pode ser confirmado pelo fornecedor (webhook assinado)');
  if (p.status === 'CONFIRMED') return { payment: p, gift: null };
  if (p.status !== 'SUBMITTED' || !p.txId || !p.proofKey) throw conflict('O cliente ainda não enviou o comprovativo e o ID da transação.', 'NO_PROOF');
  if (!a.txIdChecked) throw unprocessable('Confirme que o ID da transação existe no extrato.');
  if (a.amountKz !== p.amountKz) throw unprocessable(`O valor indicado (${a.amountKz} Kz) não corresponde ao pedido (${p.amountKz} Kz).`);

  const payment = await confirmPayment(p.id, { source: `admin:${a.adminId}`, providerRef: p.txId });
  await db.payment.update({ where: { id: p.id }, data: { confirmedById: a.adminId } });

  // Dispara o link: só existe a partir daqui, e só se o pagamento estiver CONFIRMED (verificado de novo em publishProject).
  let gift: { slug: string; url: string } | null = null;
  if (payment.projectId) {
    try {
      const r = await publishProject({ projectId: payment.projectId, userId: payment.userId });
      gift = { slug: r.slug, url: r.url };
      const user = await db.user.findUnique({ where: { id: payment.userId }, select: { email: true } });
      if (user) await sendGiftReadyEmail(user.email, r.url).catch((e) => logger.warn('mail.gift_ready_failed', { errName: (e as Error).name }));
    } catch (e) {
      logger.warn('payment.auto_publish_failed', { errName: (e as Error).name });
    }
  }
  return { payment, gift };
}
