import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/client';
import { hasEmoji, TEXT_LIMITS, designSchema } from '@lovoria/shared';
import { TEMPLATES } from '@lovoria/templates';

// ---- Base de dados em memória: DesignFingerprint com chave UNIQUE verdadeira ----
type Row = Record<string, any>;
const fingerprints: Row[] = [];
const updates: Row[] = [];
const fakeDb = {
  designFingerprint: {
    findMany: async ({ where, take }: any) => fingerprints.filter((f) => f.mood === where.mood).slice(-take).map((f) => ({ axes: f.axes })),
    create: async ({ data }: any) => {
      await new Promise((r) => setTimeout(r, Math.random() * 3)); // simula latência e concorrência real
      if (fingerprints.some((f) => f.key === data.key)) throw new Prisma.PrismaClientKnownRequestError('Unique constraint', { code: 'P2002', clientVersion: 'test' });
      fingerprints.push({ ...data }); return data;
    },
  },
  project: { update: async ({ data }: any) => { updates.push(data); return {}; } },
  setting: { findUnique: async () => null },
};
vi.mock('../src/db', () => ({ getDb: () => fakeDb }));

import { finalizeProjectExperience, issueUniqueDesign, withMusicChoice } from '../src/services/theme.service';

const tpl = TEMPLATES[0]!;
function project(over: Row = {}): any {
  return {
    id: 'p1', userId: 'u1', templateId: 't1', planCode: 'PREMIUM', status: 'IN_CREATION', title: 'Para a Maria', giverName: 'João', receiverName: 'Maria', occasion: 'Aniversário de namoro',
    specialDate: null, language: 'pt', introMessage: null, aiConsent: false, experience: null, personalization: {}, createdAt: new Date(), updatedAt: new Date(),
    content: { texts: [
      { id: 'l1', kind: 'letter', body: 'em 2019 conheci-te maria 😍 ,e desde então tudo mudou!!!!! obrigado por cada dia ao teu lado ♥' },
      { id: 'm1', kind: 'message', body: 'amo-te muito' },
    ] },
    media: [{ id: 'img1', kind: 'IMAGE', caption: 'Praia ❤️', position: 0, originalName: 'a.jpg', mimeType: 'image/jpeg', sizeBytes: 10, storageKey: 'k', projectId: 'p1', createdAt: new Date() }],
    gift: null,
    template: { slug: tpl.slug, name: tpl.name, description: tpl.description, coverUrl: null, style: tpl.style, minPlan: tpl.minPlan, features: tpl.features, config: tpl.config, sortOrder: 1, category: { slug: tpl.categorySlug, name: 'x' } },
    ...over,
  };
}

beforeEach(() => { fingerprints.length = 0; updates.length = 0; });

describe('designs únicos', () => {
  it('300 emissões em paralelo: nenhuma chave repetida e todas válidas', async () => {
    const out = await Promise.all(Array.from({ length: 300 }, () => issueUniqueDesign(fakeDb as never, 'romantic')));
    expect(new Set(out.map((g) => g.key)).size).toBe(300);
    expect(fingerprints).toHaveLength(300);
    out.forEach((g) => expect(designSchema.safeParse(g.design).success).toBe(true));
  });

  it('respeita a preferência de IA mas continua único', async () => {
    const out = await Promise.all(Array.from({ length: 60 }, () => issueUniqueDesign(fakeDb as never, 'nostalgic', { prefer: { fontPair: 'elite-courier', textFx: 'typewriter', ambient: 'dust' } })));
    expect(new Set(out.map((g) => g.key)).size).toBe(60);
    expect(out.every((g) => g.design.fontPair === 'elite-courier' && g.design.textFx === 'typewriter')).toBe(true);
  });
});

describe('finalizeProjectExperience', () => {
  it('limpa emojis, organiza o texto e emite um design que fica guardado no projeto', async () => {
    const { experience } = await finalizeProjectExperience(project());
    const all = JSON.stringify(experience.blocks);
    expect(hasEmoji(all)).toBe(false);
    const letter = experience.blocks.find((b) => b.type === 'letter');
    const body = letter && letter.type === 'letter' ? letter.body : '';
    expect(body.startsWith('Em 2019')).toBe(true);
    expect(body).toContain('Maria');
    expect(body).not.toMatch(/\s,|!{3,}/);
    expect(body.endsWith('.')).toBe(true);
    experience.blocks.forEach((b) => { if (b.type === 'letter') expect(b.body.length).toBeLessThanOrEqual(TEXT_LIMITS.letter); });
    expect(experience.design?.audio.volume).toBe(55);
    expect(fingerprints).toHaveLength(1);
    expect(updates[0]?.personalization.design.dna).toBe(experience.design?.dna);
  });

  it('reutiliza o design guardado (não muda entre pré-visualizações) e "gerar outra" muda', async () => {
    const first = await finalizeProjectExperience(project());
    const saved = updates[0]!.personalization;
    const again = await finalizeProjectExperience(project({ personalization: saved }));
    expect(again.experience.design?.dna).toBe(first.experience.design?.dna);
    expect(fingerprints).toHaveLength(1);
    const other = await finalizeProjectExperience(project({ personalization: saved }), { reroll: true });
    expect(other.experience.design?.dna).not.toBe(first.experience.design?.dna);
    expect(fingerprints).toHaveLength(2);
  });

  it('a música é independente do tema e o volume é respeitado', async () => {
    const r = await finalizeProjectExperience(project({ personalization: { music: { mode: 'mood', mood: 'nostalgic', volume: 30 } } }));
    expect(['dorian', 'minor', 'pentatonic']).toContain(r.experience.design?.audio.scale);
    expect(r.experience.design?.audio.volume).toBe(30);
  });

  it('o estilo de fotografias escolhido pelo cliente manda; a paleta própria também', async () => {
    const pal = ['#112233', '#FFFFFF', '#CC3355', '#331122'];
    const r = await finalizeProjectExperience(project({ personalization: { photoStyle: 'filmstrip', palette: pal } }));
    expect(r.experience.design?.photoStyle).toBe('filmstrip');
    expect(r.experience.palette).toEqual(pal);
  });
});

describe('withMusicChoice', () => {
  it('modo automático mantém a música do design', async () => {
    const { design } = await issueUniqueDesign(fakeDb as never, 'tender');
    expect(withMusicChoice(design, {}).audio).toEqual(design.audio);
  });
});
