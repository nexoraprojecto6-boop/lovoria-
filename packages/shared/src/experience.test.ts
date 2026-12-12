import { describe, expect, it } from 'vitest';
import { checkExperienceAgainstPlan, collectMediaIds, experienceSchema, formatKz, DEFAULT_PLANS } from './index';

const valid = {
  title: 'Nossa História',
  palette: ['#F8E8ED', '#FFFFFF', '#D88AA5'],
  blocks: [
    { id: 'b1', type: 'cover', title: 'Para ti' },
    { id: 'b2', type: 'gallery', items: [{ mediaId: 'm1', caption: 'Praia' }] },
    { id: 'b3', type: 'video', mediaId: 'm2' },
  ],
};

describe('experienceSchema', () => {
  it('aceita uma experiência válida e aplica defaults', () => {
    const exp = experienceSchema.parse(valid);
    expect(exp.theme).toBe('romantic');
    expect(exp.decorations).toEqual(['hearts']);
    expect(exp.blocks[0]).toMatchObject({ buttonLabel: 'Abrir presente' });
  });
  it('rejeita tipos de bloco desconhecidos (nada de código arbitrário)', () => {
    expect(experienceSchema.safeParse({ ...valid, blocks: [{ id: 'x', type: 'script', code: 'alert(1)' }] }).success).toBe(false);
  });
  it('rejeita cores inválidas', () => {
    expect(experienceSchema.safeParse({ ...valid, palette: ['red', '#FFF', 'blue'] }).success).toBe(false);
  });
  it('recolhe referências de media', () => {
    expect(collectMediaIds(experienceSchema.parse(valid)).sort()).toEqual(['m1', 'm2']);
  });
});

describe('planos', () => {
  it('bloqueia vídeo no plano Essencial', () => {
    const v = checkExperienceAgainstPlan(experienceSchema.parse(valid), 'ESSENTIAL');
    expect(v).toHaveLength(1);
    expect(v[0]!.message).toMatch(/PREMIUM/);
  });
  it('permite vídeo no Premium', () => {
    expect(checkExperienceAgainstPlan(experienceSchema.parse(valid), 'PREMIUM')).toHaveLength(0);
  });
  it('preços por omissão', () => {
    expect(DEFAULT_PLANS.map((p) => p.priceKz)).toEqual([2500, 5000, 10000]);
    expect(formatKz(2500)).toMatch(/Kz$/);
  });
});
