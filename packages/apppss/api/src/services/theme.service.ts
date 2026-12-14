import { randomInt } from 'node:crypto';
import { Prisma, type PrismaClient } from '@prisma/client';
import {
  applyTexts, audioFor, experienceSchema, inferDecoration, fixNames, limitExperience, listTexts, moodFromTheme, organizeExperienceTexts, personalizationSchema, sanitizeDeep,
  type DesignPreference, type DesignSpec, type Experience, type Mood, type Personalization,
} from '@lovoria/shared';
import { axesDistance, generateDesign, type GeneratedDesign } from '@lovoria/templates';
import { AIProviderFactory, AIService, adviseDesign, generateArt, polishTexts, type AIContext, type ProviderEnv } from '@lovoria/ai-engine';
import { getEnv } from '../config/env';
import { getDb } from '../db';
import { logger } from '../utils/logger';
import { buildAIContext } from './ai.service';
import { effectiveExperience, type FullProject } from './projects.service';
import { getSettings, type PlatformSettings } from './settings';

/**
 * Tema único + texto reforçado + música independente do tema.
 * `finalizeProjectExperience` é o ponto único usado na pré-visualização e na publicação.
 */

/** Quantos designs recentes do mesmo humor são comparados para evitar "quase iguais". */
const RECENT_WINDOW = 300;

/** Devolve um AIService só se a IA externa estiver ativa, configurada E o cliente consentiu. */
export function externalAIService(settings: Pick<PlatformSettings, 'aiEnabled' | 'aiProvider'>, consent: boolean): AIService | undefined {
  const env = getEnv();
  if (!consent || env.AI_DEMO_MODE || !settings.aiEnabled) return undefined;
  const providerEnv: ProviderEnv = { ...env, AI_PROVIDER: settings.aiProvider, siteUrl: env.WEB_PUBLIC_URL };
  if (!AIProviderFactory.hasKey(providerEnv)) return undefined;
  return new AIService(AIProviderFactory.create(providerEnv), { maxRetries: 0, logger });
}

/**
 * Emite um design que nunca foi emitido antes.
 * Tenta ficar a pelo menos 3 eixos de distância de qualquer design recente; vai relaxando (2, 1).
 * A chave UNIQUE da base de dados é a garantia final, mesmo com pedidos em simultâneo.
 */
export async function issueUniqueDesign(db: PrismaClient, mood: Mood, opts: { projectId?: string; prefer?: DesignPreference } = {}): Promise<GeneratedDesign> {
  const recent = await db.designFingerprint.findMany({ where: { mood }, orderBy: { createdAt: 'desc' }, take: RECENT_WINDOW, select: { axes: true } });
  for (let attempt = 0; attempt < 24; attempt++) {
    const minDistance = attempt < 8 ? 3 : attempt < 16 ? 2 : 1;
    const g = generateDesign(randomInt(1, 2 ** 31 - 1), mood, opts.prefer);
    if (recent.some((r) => axesDistance(r.axes, g.axes) < minDistance)) continue;
    try {
      await db.designFingerprint.create({ data: { key: g.key, mood, axes: g.axes, projectId: opts.projectId } });
      return g;
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') continue; // chave já usada (concorrência)
      throw e;
    }
  }
  throw new Error('Não foi possível emitir um design único; tente novamente.');
}

/** Aplica a música escolhida pelo cliente por cima do design (a música não depende do tema). */
export function withMusicChoice(design: DesignSpec, pers: Personalization): DesignSpec {
  const m = pers.music;
  const volume = m?.volume ?? design.audio.volume;
  if (m?.mode === 'mood' && m.mood) return { ...design, audio: audioFor(m.mood, design.hue * 31 + 7, volume) };
  return { ...design, audio: { ...design.audio, volume } };
}

export interface FinalizeOptions {
  /** Reforço de frases pela IA (usar ao publicar; não a cada pré-visualização). */
  polish?: boolean;
  /** Pede um design novo (botão "Nova decoração"). */
  reroll?: boolean;
  tone?: string;
}

/**
 * Experiência final de um projeto: composição + texto organizado/limitado + design único (guardado no projeto)
 * + música. Nunca altera fotografias, vídeos ou áudios.
 */
export interface DecorationInfo { mode: 'ai' | 'local'; reason: string }

export async function finalizeProjectExperience(p: FullProject, opts: FinalizeOptions = {}): Promise<{ experience: Experience; warnings: string[]; decoration?: DecorationInfo }> {
  const db = getDb();
  const warnings: string[] = [];
  const pers = personalizationSchema.parse(p.personalization ?? {});
  const settings = await getSettings();
  const service = externalAIService(settings, p.aiConsent);
  const { context } = buildAIContext(p);

  // 1) Texto: sem emojis/HTML, organizado localmente.
  const names = [p.giverName, p.receiverName];
  let exp = fixNames(organizeExperienceTexts(sanitizeDeep(effectiveExperience(p))), names);

  // 2) Reforço pela IA (cada resultado passa por guardas; se falharem, fica a versão local).
  if (opts.polish && service) {
    try {
      const refs = listTexts(exp);
      const items = refs.map((t, i) => ({ id: String(i), kind: t.kind, text: t.value })).filter((i) => i.text.length >= 12);
      const better = await polishTexts(service, items, { language: context.language, tone: opts.tone });
      exp = fixNames(applyTexts(exp, refs.map((t, i) => better.get(String(i)) ?? t.value)), names);
      logger.info('theme.polish', { texts: items.length, improved: better.size });
    } catch (err) {
      warnings.push('O reforço de texto por IA não respondeu; foi mantida a versão organizada localmente.');
      logger.warn('theme.polish_failed', { reason: err instanceof Error ? err.name : 'unknown' });
    }
  }
  exp = limitExperience(exp);

  // 3) Design único (guardado em personalization.design para não mudar entre pré-visualizações).
  let design: DesignSpec | undefined = opts.reroll ? undefined : (pers.design ?? exp.design);
  let issued = false;
  let decoration: DecorationInfo | undefined;
  if (!design) {
    // O backend sabe decorar: motor local (ocasião + parentesco + mensagem) e, com consentimento, a IA escolhe por cima.
    const texts = context.texts.map((t) => t.body).filter(Boolean);
    const plan = inferDecoration({ occasion: p.occasion, relationship: p.relationship, texts, tone: opts.tone });
    let prefer: DesignPreference = plan.prefer;
    let mood: Mood = plan.mood;
    decoration = { mode: 'local', reason: plan.reason };
    if (service) {
      try {
        const adv = await adviseDesign(service, { ...context, excerpt: texts.join(' ') }, { tone: opts.tone });
        prefer = { ...plan.prefer, ...adv.preference };
        mood = adv.preference.mood ?? plan.mood;
        decoration = { mode: 'ai', reason: adv.reason || plan.reason };
      } catch { warnings.push('A IA não sugeriu decoração; foi usado o motor local do LOVORIA.'); }
    }
    design = (await issueUniqueDesign(db, mood, { projectId: p.id, prefer })).design;
    if (service) {
      try {
        design = { ...design, art: await generateArt(service, { occasion: p.occasion, relationship: context.relationship, language: context.language, excerpt: texts.join(' ') }) };
      } catch (err) {
        warnings.push('A IA não criou as ilustrações; foi usada a decoração local.');
        logger.warn('theme.art_failed', { reason: err instanceof Error ? err.name : 'unknown' });
      }
    }
    issued = true;
  }
  if (issued) {
    const next = { ...pers, design };
    await db.project.update({ where: { id: p.id }, data: { personalization: next as unknown as Prisma.InputJsonValue } });
  }
  design = withMusicChoice(design, pers);
  if (pers.photoStyle) design = { ...design, photoStyle: pers.photoStyle };
  const palette = pers.palette ?? design.palette;

  const experience = experienceSchema.parse({ ...exp, design, palette });
  return { experience, warnings, decoration };
}
