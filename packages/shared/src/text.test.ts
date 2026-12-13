import { describe, expect, it } from 'vitest';
import { fixNames } from './text';
import type { Experience } from './experience';
import { checkContentLimits, hasEmoji, organizeText, preservesFacts, sanitizeDeep, stripEmoji, TEXT_LIMITS, truncateAtSentence } from './text';

describe('emojis', () => {
  it('remove emojis, dingbats e bandeiras mas mantém acentos e ©', () => {
    expect(stripEmoji('Amo-te 😍❤️ muito ♥ ★ 🇦🇴 ✉ ação ©')).toBe('Amo-te muito ação ©');
    expect(hasEmoji('olá 🎉')).toBe(true);
    expect(hasEmoji('olá, tudo bem?')).toBe(false);
  });
  it('sanitizeDeep limpa objetos aninhados e HTML', () => {
    expect(sanitizeDeep({ a: ['<b>oi</b> 😀', { b: 'x' }], n: 3 })).toEqual({ a: ['oi', { b: 'x' }], n: 3 });
  });
});

describe('organizeText', () => {
  it('corrige espaços, maiúsculas e pontuação final', () => {
    expect(organizeText('  olá ,tudo bem  contigo?eu estou ótimo  ', 'message')).toBe('Olá, tudo bem contigo? eu estou ótimo.'.replace('? eu', '? Eu'));
  });
  it('agrupa cartas longas em parágrafos e respeita o limite', () => {
    const long = Array.from({ length: 30 }, (_, i) => `Frase número ${i + 1} da carta.`).join(' ');
    const out = organizeText(long, 'letter');
    expect(out.length).toBeLessThanOrEqual(TEXT_LIMITS.letter);
    expect(out).toContain('\n\n');
    expect(out.endsWith('.')).toBe(true);
  });
  it('títulos não levam ponto final', () => {
    expect(organizeText('Para a Maria, com carinho.', 'title')).toBe('Para a Maria, com carinho');
  });
  it('truncateAtSentence corta em fim de frase', () => {
    expect(truncateAtSentence('Primeira frase aqui. Segunda frase bem mais longa que passa do limite.', 30)).toBe('Primeira frase aqui.');
  });
});

describe('guardas', () => {
  it('preservesFacts exige números e nomes próprios', () => {
    expect(preservesFacts('Em 2019 fomos a Luanda com a Ana.', 'Em 2019, fomos juntos a Luanda com a Ana.')).toBe(true);
    expect(preservesFacts('Em 2019 fomos a Luanda com a Ana.', 'Fomos a Luanda com a Ana.')).toBe(false);
    expect(preservesFacts('Em 2019 fomos a Luanda com a Ana.', 'Em 2019 fomos à praia com a Ana.')).toBe(false);
  });
  it('checkContentLimits devolve violações', () => {
    expect(checkContentLimits([{ id: 'a', kind: 'letter', body: 'x'.repeat(TEXT_LIMITS.letter + 1) }, { id: 'b', kind: 'message', body: 'ok' }])).toHaveLength(1);
  });
});

describe('fixNames', () => {
  const exp = { version: 1, title: 'para a maria', language: 'pt', theme: 'romantic', palette: ['#FFFFFF', '#FFFFFF', '#CC3355', '#331122'], decorations: ['none'], frameStyle: 'classic', animation: 'none', opening: 'fade',
    blocks: [{ id: 'm', type: 'message', text: 'joão e MARIA, mariana não muda', style: 'serif' }] } as unknown as Experience;
  it('corrige a grafia dos nomes sem tocar em palavras parecidas', () => {
    const out = fixNames(exp, ['João', 'Maria Silva']);
    expect(out.title).toBe('para a Maria');
    expect(out.blocks[0]).toMatchObject({ text: 'João e Maria, mariana não muda' });
  });
});
