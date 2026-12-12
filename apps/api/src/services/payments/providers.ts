import { z } from 'zod';
import { getEnv } from '../../config/env';
import { hmacHex, safeEqualHex } from '../../utils/crypto';

export interface ChargeInfo { instructions: string; checkoutUrl?: string }
export interface WebhookEvent { reference: string; status: 'CONFIRMED' | 'FAILED' | 'REFUNDED'; providerRef: string; amountKz: number }

/**
 * Interface independente do fornecedor de pagamentos.
 * Para integrar um fornecedor real: implementar esta interface, registar em getPaymentProvider()
 * e documentar o webhook (ver docs/API.md > Pagamentos).
 */
export interface PaymentProvider {
  readonly name: string;
  describeCharge(p: { reference: string; amountKz: number }): ChargeInfo;
  /** Valida a autenticidade do evento. Devolve null se a assinatura for inválida ou o corpo malformado. */
  verifyWebhook(rawBody: Buffer, headers: Record<string, string | string[] | undefined>): WebhookEvent | null;
}

/** Pagamento manual: o cliente paga fora da plataforma; um administrador confirma após reconciliação. */
export class ManualProvider implements PaymentProvider {
  readonly name = 'manual';
  describeCharge(p: { reference: string; amountKz: number }): ChargeInfo {
    return { instructions: `${getEnv().PAYMENT_INSTRUCTIONS}\nReferência: ${p.reference}` };
  }
  verifyWebhook(): null { return null; }
}

const eventSchema = z.object({
  reference: z.string().min(4).max(40),
  status: z.enum(['CONFIRMED', 'FAILED', 'REFUNDED']),
  providerRef: z.string().min(1).max(120),
  amountKz: z.number().int().min(0),
});

/** Webhook genérico assinado com HMAC-SHA256 (cabeçalho x-lovoria-signature = hex do corpo bruto). */
export class WebhookProvider implements PaymentProvider {
  readonly name = 'webhook';
  constructor(private readonly secret: string) {}
  describeCharge(p: { reference: string; amountKz: number }): ChargeInfo {
    return { instructions: `${getEnv().PAYMENT_INSTRUCTIONS}\nReferência: ${p.reference}` };
  }
  verifyWebhook(rawBody: Buffer, headers: Record<string, string | string[] | undefined>): WebhookEvent | null {
    const sig = headers['x-lovoria-signature'];
    if (typeof sig !== 'string' || !safeEqualHex(hmacHex(this.secret, rawBody), sig.trim().toLowerCase())) return null;
    try {
      const parsed = eventSchema.safeParse(JSON.parse(rawBody.toString('utf8')));
      return parsed.success ? parsed.data : null;
    } catch { return null; }
  }
}

export function getPaymentProvider(): PaymentProvider {
  const env = getEnv();
  return env.PAYMENT_PROVIDER === 'webhook' ? new WebhookProvider(env.PAYMENT_WEBHOOK_SECRET!) : new ManualProvider();
}
