import { describe, expect, it } from 'vitest';
import { AIOrchestrator } from '../packages/ai-engine/src';
import { checkExperienceAgainstPlan, collectMediaIds, experienceSchema, planAtLeast, DEFAULT_PLANS } from '../packages/shared/src';
import { TEMPLATES, composeExperience } from '../packages/templates/src';

const base = {
  title: 'Para ti', giverName: 'Bert', receiverName: 'Ana', occasion: 'Aniversário', specialDate: '2024-05-01', language: 'pt' as const, introMessage: '',
  content: { texts: [{ id: 'a', kind: 'letter', body: 'Olá Ana' }, { id: 'b', kind: 'message', body: 'Obrigado' }, { id: 'c', kind: 'date', title: 'Início', body: '', date: '2024-05-01' }] },
};
const media = [{ id: 'img1', kind: 'IMAGE' as const, position: 0 }, { id: 'img2', kind: 'IMAGE' as const, position: 1 }, { id: 'vid1', kind: 'VIDEO' as const, position: 0 }, { id: 'aud1', kind: 'AUDIO' as const, position: 0 }];

describe('fluxo principal: modelo → composição → validação por plano', () => {
  it('cada modelo, em cada plano, produz uma experiência válida e dentro do plano', () => {
    for (const t of TEMPLATES) {
      for (const plan of DEFAULT_PLANS.map((p) => p.code)) {
        const exp = composeExperience(t, { ...base, planCode: plan }, media);
        expect(experienceSchema.safeParse(exp).success).toBe(true);
        expect(checkExperienceAgainstPlan(exp, plan)).toEqual([]);
        const owned = new Set(media.map((m) => m.id));
        expect(collectMediaIds(exp).every((id) => owned.has(id))).toBe(true);
      }
    }
  });
  it('o plano Essencial nunca inclui vídeo/áudio; o Premium inclui', () => {
    const t = TEMPLATES.find((x) => x.slug === 'nossa-historia')!;
    const has = (plan: 'ESSENTIAL' | 'PREMIUM') => composeExperience(t, { ...base, planCode: plan }, media).blocks.some((b) => b.type === 'video');
    expect(has('ESSENTIAL')).toBe(false);
    expect(has('PREMIUM')).toBe(true);
    expect(planAtLeast('PREMIUM', 'ESSENTIAL')).toBe(true);
  });
  it('a IA em modo demo devolve experiência local equivalente à composição', async () => {
    const t = TEMPLATES[0]!;
    const baseline = composeExperience(t, { ...base, planCode: 'PREMIUM' }, media);
    const r = await new AIOrchestrator({ demoMode: true }).run({
      task: 'suggest_experience', tone: 'romantic', consentExternal: true, baseline, refToMediaId: {},
      context: { language: 'pt', giverName: 'Bert', receiverName: 'Ana', occasion: 'x', title: 'y', templateName: t.name, templateStyle: t.style, planCode: 'PREMIUM', texts: [], media: [] },
    });
    expect(r.mode).toBe('local');
    if (r.kind === 'experience') expect(r.experience).toEqual(baseline);
  });
});
