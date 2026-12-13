import { describe, expect, it } from 'vitest';
import type { AIService } from '../orchestration/service';
import { parseDesignPreference } from './design-advisor';
import { polishTexts } from './text-polisher';

const fake = (text: string) => ({ generate: async () => ({ text, model: 'fake', attempts: 1, latencyMs: 1 }) }) as unknown as AIService;

describe('design advisor', () => {
  it('aceita só IDs do catálogo e ignora o resto', () => {
    const p = parseDesignPreference('```json\n{"mood":"nostalgic","hue":725,"fontPair":"elite-courier","ambient":"laser","textFx":"typewriter","script":"<b>x</b>"}\n```');
    expect(p).toEqual({ mood: 'nostalgic', hue: 5, fontPair: 'elite-courier', textFx: 'typewriter' });
  });
});

describe('text polisher', () => {
  const items = [
    { id: 'a', kind: 'letter' as const, text: 'Em 2019 fomos a Luanda com a Ana. Foi o melhor dia de sempre.' },
    { id: 'b', kind: 'message' as const, text: 'Amo-te muito, Ana.' },
    { id: 'c', kind: 'caption' as const, text: 'Praia de Luanda' },
  ];
  it('aplica melhorias válidas e rejeita as que perdem factos ou têm emojis', async () => {
    const svc = fake(JSON.stringify({ items: [
      { id: 'a', text: 'Em 2019 fomos juntos a Luanda com a Ana.\n\nFoi o melhor dia de sempre.' },
      { id: 'b', text: 'Amo-te tanto, Ana 😍.' },
      { id: 'c', text: 'Praia bonita' }, // perdeu "Luanda"
    ] }));
    const out = await polishTexts(svc, items, { language: 'português' });
    expect(out.get('a')).toContain('Em 2019');
    expect(out.get('b')).toBe('Amo-te tanto, Ana.');
    expect(out.has('c')).toBe(false);
  });
  it('ignora ids inventados e respostas fora do limite de tamanho', async () => {
    const svc = fake(JSON.stringify({ items: [{ id: 'zzz', text: 'x' }, { id: 'a', text: 'Em 2019 Luanda Ana.' }] }));
    const out = await polishTexts(svc, items, { language: 'português' });
    expect(out.size).toBe(0);
  });
});
