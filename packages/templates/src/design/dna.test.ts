import { describe, expect, it } from 'vitest';
import { designSchema, MOODS } from '@lovoria/shared';
import { axesDistance, generateDesign } from './dna';

describe('generateDesign', () => {
  it('é determinístico e produz um DesignSpec válido', () => {
    const a = generateDesign(12345, 'romantic');
    const b = generateDesign(12345, 'romantic');
    expect(a).toEqual(b);
    expect(designSchema.safeParse(a.design).success).toBe(true);
    expect(a.palette).toHaveLength(4);
    a.palette.forEach((c) => expect(c).toMatch(/^#[0-9A-F]{6}$/));
  });

  it.each(MOODS)('humor %s: 2000 sementes quase nunca repetem a chave', (mood) => {
    const keys = new Set<string>();
    for (let s = 1; s <= 2000; s++) keys.add(generateDesign(s * 7919, mood).key);
    expect(keys.size).toBeGreaterThan(1990);
  });

  it('respeita preferências válidas e ignora inválidas', () => {
    const g = generateDesign(9, 'nostalgic', { fontPair: 'elite-courier', ambient: 'snow', textFx: 'nope' as never });
    expect(g.design.fontPair).toBe('elite-courier');
    expect(g.design.ambient).toBe('snow');
    expect(designSchema.safeParse(g.design).success).toBe(true);
  });

  it('designs diferentes têm distância > 0', () => {
    const a = generateDesign(1, 'tender'), b = generateDesign(2, 'tender');
    expect(axesDistance(a.axes, a.axes)).toBe(0);
    expect(axesDistance(a.axes, b.axes)).toBeGreaterThan(0);
  });

  it('contraste mínimo entre texto profundo e papel', () => {
    const lum = (hex: string) => {
      const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    };
    for (let s = 1; s <= 500; s++) for (const m of MOODS) {
      const p = generateDesign(s, m).palette;
      const [l1, l2] = [lum(p[1]!), lum(p[3]!)];
      expect((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toBeGreaterThan(4.5);
    }
  });
});
