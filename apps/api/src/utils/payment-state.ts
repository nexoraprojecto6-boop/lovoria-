import type { PaymentStatus } from '@lovoria/shared';

/**
 * Máquina de estados. Fluxo manual (referência + comprovativo):
 *   PENDING --(cliente envia comprovativo + ID)--> SUBMITTED --(administrador confirma)--> CONFIRMED
 *   SUBMITTED --(administrador rejeita)--> PENDING (com motivo) ou FAILED após 3 tentativas
 */
const ALLOWED: Record<PaymentStatus, PaymentStatus[]> = {
  PENDING: ['SUBMITTED', 'CONFIRMED', 'FAILED', 'CANCELLED'],
  SUBMITTED: ['CONFIRMED', 'PENDING', 'FAILED', 'CANCELLED'],
  CONFIRMED: ['REFUNDED'],
  FAILED: [],
  CANCELLED: [],
  REFUNDED: [],
};
export const canTransition = (from: PaymentStatus, to: PaymentStatus) => ALLOWED[from].includes(to);
