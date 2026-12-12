import type { PaymentStatus } from '@lovoria/shared';

const ALLOWED: Record<PaymentStatus, PaymentStatus[]> = {
  PENDING: ['CONFIRMED', 'FAILED', 'CANCELLED'],
  CONFIRMED: ['REFUNDED'],
  FAILED: [],
  CANCELLED: [],
  REFUNDED: [],
};
export const canTransition = (from: PaymentStatus, to: PaymentStatus) => ALLOWED[from].includes(to);
