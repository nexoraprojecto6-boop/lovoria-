import { describe, expect, it } from 'vitest';
import { canTransition } from '../src/utils/payment-state';
import { normalizeTxId } from '../src/services/payments/payments.service';
import { signProofUrl, verifyProofSignature } from '../src/services/tokens';

describe('segurança do pagamento por comprovativo', () => {
  it('o comprovativo só avança por caminhos permitidos', () => {
    expect(canTransition('PENDING', 'SUBMITTED')).toBe(true);
    expect(canTransition('SUBMITTED', 'CONFIRMED')).toBe(true);
    expect(canTransition('SUBMITTED', 'PENDING')).toBe(true);
    expect(canTransition('FAILED', 'CONFIRMED')).toBe(false);
    expect(canTransition('CANCELLED', 'CONFIRMED')).toBe(false);
    expect(canTransition('REFUNDED', 'CONFIRMED')).toBe(false);
  });
  it('normaliza e valida o ID da transação', () => {
    expect(normalizeTxId(' 7k2m 9x4q8d ')).toBe('7K2M9X4Q8D');
    expect(normalizeTxId('abc')).toBeNull();
    expect(normalizeTxId('com espaço; DROP TABLE')).toBeNull();
    expect(normalizeTxId('x'.repeat(41))).toBeNull();
  });
  it('a URL do comprovativo expira e não pode ser adulterada', () => {
    const now = Date.now();
    const url = new URL(signProofUrl('pay_1', 600, now));
    const e = Number(url.searchParams.get('e')), s = url.searchParams.get('s')!;
    expect(verifyProofSignature('pay_1', e, s, now)).toBe(true);
    expect(verifyProofSignature('pay_2', e, s, now)).toBe(false);
    expect(verifyProofSignature('pay_1', e + 1000, s, now)).toBe(false);
    expect(verifyProofSignature('pay_1', e, s, now + 601_000)).toBe(false);
  });
});
