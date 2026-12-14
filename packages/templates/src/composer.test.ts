import { describe, expect, it } from 'vitest';
import { checkExperienceAgainstPlan } from '@lovoria/shared';
import { CATEGORIES, TEMPLATES, composeExperience, getTemplateDefinition } from './index';

const project = {
  title: 'Nossa História', giverName: 'Bert', receiverName: 'Ana', occasion: 'Aniversário de namoro',
  specialDate: '2023-02-14', language: 'pt' as const, introMessage: '', planCode: 'PREMIUM' as const,
  content: { texts: [
    { id: 't1', kind: 'letter', body: 'Querida Ana, obrigado por tudo.' },
    { id: 't2', kind: 'date', title: 'Primeiro encontro', body: 'No café', date: '2023-02-14' },
  ] },
};
const media = [
  { id: 'm1', kind: 'IMAGE' as const, position: 2 },
  { id: 'm2', kind: 'IMAGE' as const, position: 1, caption: 'Praia' },
  { id: 'm3', kind: 'VIDEO' as const, position: 1 },
];

describe('catálogo', () => {
  it('tem 7 categorias e pelo menos um modelo por categoria', () => {
    expect(CATEGORIES).toHaveLength(7);
    for (const c of CATEGORIES) expect(TEMPLATES.some((t) => t.categorySlug === c.slug)).toBe(true);
  });
  it('slugs de modelos são únicos', () => {
    expect(new Set(TEMPLATES.map((t) => t.slug)).size).toBe(TEMPLATES.length);
  });
});

describe('composeExperience (compositor local)', () => {
  const tpl = getTemplateDefinition('nossa-historia')!;
  it('gera experiência válida respeitando a ordem das fotografias', () => {
    const exp = composeExperience(tpl, project, media);
    const gallery = exp.blocks.find((b) => b.type === 'gallery');
    expect(gallery && gallery.type === 'gallery' && gallery.items.map((i) => i.mediaId)).toEqual(['m2', 'm1']);
    expect(checkExperienceAgainstPlan(exp, 'PREMIUM')).toHaveLength(0);
  });
  it('não inventa conteúdo: sem textos não há carta nem linha do tempo', () => {
    const exp = composeExperience(tpl, { ...project, content: { texts: [] } }, media);
    expect(exp.blocks.some((b) => b.type === 'letter' || b.type === 'timeline')).toBe(false);
  });
  it('omite blocos que o plano não inclui', () => {
    const exp = composeExperience(tpl, { ...project, planCode: 'ESSENTIAL' }, media);
    expect(exp.blocks.some((b) => b.type === 'video' || b.type === 'timeline' || b.type === 'counter')).toBe(false);
    expect(checkExperienceAgainstPlan(exp, 'ESSENTIAL').filter((v) => v.path.startsWith('blocks'))).toHaveLength(0);
  });
  it('todos os modelos compõem com dados mínimos', () => {
    for (const t of TEMPLATES) expect(() => composeExperience(t, { ...project, planCode: 'EXCLUSIVE' }, media)).not.toThrow();
  });
});
