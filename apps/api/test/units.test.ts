import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sniffMedia, sanitizeFilename } from '../src/utils/sniff';
import { computePrice, couponProblem } from '../src/utils/pricing';
import { canTransition } from '../src/utils/payment-state';
import { generateGiftSlug, slugify, hmacHex } from '../src/utils/crypto';
import { signMediaUrl, verifyMediaSignature, signGiftAccess, verifyGiftAccess } from '../src/services/tokens';
import { WebhookProvider, ManualProvider } from '../src/services/payments/providers';
import { LocalStorage } from '../src/services/storage/local';

const pad = (b: number[]) => Buffer.concat([Buffer.from(b), Buffer.alloc(32)]);

describe('sniffMedia (validação por magic bytes)', () => {
  it('reconhece formatos suportados', () => {
    expect(sniffMedia(pad([0xff, 0xd8, 0xff, 0xe0]))?.mime).toBe('image/jpeg');
    expect(sniffMedia(Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), Buffer.alloc(16)]))?.mime).toBe('image/png');
    expect(sniffMedia(Buffer.concat([Buffer.from('RIFF....WEBP', 'latin1'), Buffer.alloc(16)]))?.kind).toBe('IMAGE');
    expect(sniffMedia(Buffer.concat([Buffer.from('RIFF....WAVE', 'latin1'), Buffer.alloc(16)]))?.kind).toBe('AUDIO');
    expect(sniffMedia(Buffer.concat([Buffer.alloc(4), Buffer.from('ftypisom', 'latin1'), Buffer.alloc(16)]))?.mime).toBe('video/mp4');
    expect(sniffMedia(Buffer.concat([Buffer.alloc(4), Buffer.from('ftypM4A ', 'latin1'), Buffer.alloc(16)]))?.kind).toBe('AUDIO');
    expect(sniffMedia(Buffer.concat([Buffer.from('ID3'), Buffer.alloc(30)]))?.mime).toBe('audio/mpeg');
  });
  it('rejeita executáveis, scripts e SVG mesmo com extensão de imagem', () => {
    expect(sniffMedia(Buffer.concat([Buffer.from('MZ'), Buffer.alloc(40)]))).toBeNull();
    expect(sniffMedia(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'))).toBeNull();
    expect(sniffMedia(Buffer.from('<?php echo 1; ?>' + ' '.repeat(30)))).toBeNull();
    expect(sniffMedia(Buffer.alloc(4))).toBeNull();
  });
  it('sanitiza nomes de ficheiro', () => {
    expect(sanitizeFilename('../../etc/passwd')).not.toMatch(/[\\/]/);
    expect(sanitizeFilename('a\u0000b<c>.jpg')).toBe('a_b_c_.jpg');
  });
});

describe('preços e cupões', () => {
  it('percentagem e valor fixo, nunca abaixo de zero', () => {
    expect(computePrice(5000, { percentOff: 10, amountOffKz: null })).toEqual({ listPriceKz: 5000, discountKz: 500, amountKz: 4500 });
    expect(computePrice(2500, { percentOff: null, amountOffKz: 9999 }).amountKz).toBe(0);
    expect(computePrice(2500, null).amountKz).toBe(2500);
  });
  it('valida cupões', () => {
    const c = { code: 'X', percentOff: 10, amountOffKz: null, maxRedemptions: 1, redeemed: 1, expiresAt: null, active: true };
    expect(couponProblem(c)).toMatch(/esgotado/);
    expect(couponProblem({ ...c, redeemed: 0, expiresAt: new Date(0) })).toMatch(/expirado/);
    expect(couponProblem({ ...c, redeemed: 0, active: false })).toMatch(/inativo/);
    expect(couponProblem({ ...c, redeemed: 0 })).toBeNull();
  });
});

describe('máquina de estados de pagamentos', () => {
  it('só permite transições válidas', () => {
    expect(canTransition('PENDING', 'CONFIRMED')).toBe(true);
    expect(canTransition('CONFIRMED', 'REFUNDED')).toBe(true);
    expect(canTransition('FAILED', 'CONFIRMED')).toBe(false);
    expect(canTransition('CANCELLED', 'CONFIRMED')).toBe(false);
    expect(canTransition('REFUNDED', 'CONFIRMED')).toBe(false);
    expect(canTransition('PENDING', 'REFUNDED')).toBe(false);
  });
});

describe('slugs de presentes', () => {
  it('são únicos, sem acentos e difíceis de adivinhar', () => {
    const a = generateGiftSlug('Uma História Especial'), b = generateGiftSlug('Uma História Especial');
    expect(a).toMatch(/^uma-historia-especial-[a-z0-9]{12}$/);
    expect(a).not.toBe(b);
    expect(slugify('!!!')).toBe('presente');
  });
});

describe('URLs assinadas de media', () => {
  it('aceita assinatura válida e rejeita adulterada ou expirada', () => {
    const url = new URL(signMediaUrl('m1', 'g', 60));
    const e = Number(url.searchParams.get('e')), s = url.searchParams.get('s')!;
    expect(verifyMediaSignature('m1', e, 'g', s)).toBe(true);
    expect(verifyMediaSignature('m2', e, 'g', s)).toBe(false);
    expect(verifyMediaSignature('m1', e, 'o', s)).toBe(false);
    expect(verifyMediaSignature('m1', e + 1, 'g', s)).toBe(false);
    expect(verifyMediaSignature('m1', e, 'g', s, Date.now() + 120_000)).toBe(false);
  });
  it('token de acesso a presente só vale para esse presente', () => {
    const t = signGiftAccess('g1');
    expect(verifyGiftAccess(t, 'g1')).toBe(true);
    expect(verifyGiftAccess(t, 'g2')).toBe(false);
    expect(verifyGiftAccess(undefined, 'g1')).toBe(false);
    expect(verifyGiftAccess('lixo', 'g1')).toBe(false);
  });
});

describe('fornecedores de pagamento', () => {
  const body = Buffer.from(JSON.stringify({ reference: 'LOV-ABCD1234', status: 'CONFIRMED', providerRef: 'tx1', amountKz: 5000 }));
  const p = new WebhookProvider('segredo');
  it('aceita webhook com assinatura HMAC correta', () => {
    expect(p.verifyWebhook(body, { 'x-lovoria-signature': hmacHex('segredo', body) })).toMatchObject({ reference: 'LOV-ABCD1234', amountKz: 5000 });
  });
  it('rejeita assinatura errada, ausente ou corpo alterado', () => {
    expect(p.verifyWebhook(body, { 'x-lovoria-signature': hmacHex('outro', body) })).toBeNull();
    expect(p.verifyWebhook(body, {})).toBeNull();
    expect(p.verifyWebhook(Buffer.from(body.toString().replace('5000', '1')), { 'x-lovoria-signature': hmacHex('segredo', body) })).toBeNull();
  });
  it('o fornecedor manual nunca confirma por webhook', () => {
    expect(new ManualProvider().verifyWebhook()).toBeNull();
  });
});

describe('LocalStorage', () => {
  it('guarda, lê por intervalo e bloqueia path traversal', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'lov-st-'));
    const st = new LocalStorage(dir);
    await st.putBuffer('projects/p1/a.bin', Buffer.from('0123456789'), 'x');
    expect(await st.size('projects/p1/a.bin')).toBe(10);
    const chunks: Buffer[] = [];
    for await (const c of await st.read('projects/p1/a.bin', { start: 2, end: 4 })) chunks.push(Buffer.from(c as Uint8Array));
    expect(Buffer.concat(chunks).toString()).toBe('234');
    await expect(st.putBuffer('../escape.txt', Buffer.from('x'), 'x')).rejects.toThrow();
    await expect(st.putBuffer('/abs/path', Buffer.from('x'), 'x')).rejects.toThrow();
    const tmp = join(dir, 'src.bin'); await writeFile(tmp, 'abc');
    await st.putFile('projects/p1/b.bin', tmp, 'x');
    expect(await st.exists('projects/p1/b.bin')).toBe(true);
    await st.delete('projects/p1/b.bin');
    expect(await st.exists('projects/p1/b.bin')).toBe(false);
  });
});
