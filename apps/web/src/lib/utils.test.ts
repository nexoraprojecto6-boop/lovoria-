import { describe, expect, it } from 'vitest';
import { cn, errMsg, formatBytes, uid } from './utils';
import { ApiError } from './api';

describe('utils', () => {
  it('cn ignora valores falsos', () => { expect(cn('a', false, null, 'b')).toBe('a b'); });
  it('formatBytes', () => { expect(formatBytes(2048)).toBe('2 KB'); expect(formatBytes(5 * 1048576)).toBe('5.0 MB'); });
  it('uid gera valores distintos', () => { expect(uid()).not.toBe(uid()); });
  it('errMsg devolve mensagem de erros e texto genérico para outros', () => {
    expect(errMsg(new ApiError(400, 'Dados inválidos'))).toBe('Dados inválidos');
    expect(errMsg('x')).toMatch(/erro/i);
  });
});
