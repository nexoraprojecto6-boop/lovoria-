import {
  AIOrchestrator, AIProviderFactory, AIService, SlidingWindowLimiter, type AIContext, type ProviderEnv,
} from '@lovoria/ai-engine';
import { RELATIONSHIP_LABELS, type Language, type PlanCode } from '@lovoria/shared';
import { getEnv } from '../config/env';
import { logger } from '../utils/logger';
import type { FullProject } from './projects.service';
import { templateFromRow } from './projects.service';
import { fromDate } from '../utils/format';
import type { PlatformSettings } from './settings';
import { projectContentSchema } from '@lovoria/shared';

let orchestrator: { key: string; o: AIOrchestrator } | undefined;

export function getOrchestrator(settings: Pick<PlatformSettings, 'aiEnabled' | 'aiProvider'>): AIOrchestrator {
  const env = getEnv();
  const providerEnv: ProviderEnv = { ...env, AI_PROVIDER: settings.aiProvider, siteUrl: env.WEB_PUBLIC_URL };
  const demo = env.AI_DEMO_MODE || !settings.aiEnabled || !AIProviderFactory.hasKey(providerEnv);
  const key = `${settings.aiProvider}:${demo}`;
  if (orchestrator?.key === key) return orchestrator.o;
  const service = demo ? undefined : new AIService(AIProviderFactory.create(providerEnv), { maxRetries: env.AI_MAX_RETRIES, logger });
  const o = new AIOrchestrator({ demoMode: demo, service, logger });
  orchestrator = { key, o };
  return o;
}

let limiter: { max: number; l: SlidingWindowLimiter } | undefined;
export function aiLimiter(max: number): SlidingWindowLimiter {
  if (limiter?.max !== max) limiter = { max, l: new SlidingWindowLimiter(max, 3_600_000) };
  return limiter.l;
}
export function resetAiState() { orchestrator = undefined; limiter = undefined; }

/** Constrói o contexto TEXTUAL: sem ficheiros, com referências opacas (img_1, vid_1…). */
export function buildAIContext(p: FullProject): { context: AIContext; refToMediaId: Record<string, string> } {
  const tpl = templateFromRow(p.template);
  const refToMediaId: Record<string, string> = {};
  const counters = { IMAGE: 0, VIDEO: 0, AUDIO: 0 };
  const prefix = { IMAGE: 'img', VIDEO: 'vid', AUDIO: 'aud' } as const;
  const media = p.media.map((m) => {
    const ref = `${prefix[m.kind]}_${++counters[m.kind]}`;
    refToMediaId[ref] = m.id;
    return { ref, kind: m.kind, caption: m.caption ?? undefined };
  });
  const content = projectContentSchema.parse(p.content ?? {});
  return {
    refToMediaId,
    context: {
      language: p.language as Language, giverName: p.giverName, receiverName: p.receiverName, relationship: RELATIONSHIP_LABELS[p.relationship] ?? (p.relationship || undefined), occasion: p.occasion, specialDate: fromDate(p.specialDate),
      title: p.title, introMessage: p.introMessage ?? undefined, templateName: tpl.name, templateStyle: tpl.style, planCode: p.planCode as PlanCode,
      texts: content.texts.filter((t) => t.body).map((t) => ({ kind: t.kind, title: t.title, body: t.body, date: t.date })), media,
    },
  };
}
