import {
  BLOCK_REGISTRY, DECORATION_MIN_PLAN, checkExperienceAgainstPlan, experienceSchema, planAtLeast,
  type AITask, type Block, type Experience, type PlanCode,
} from '@lovoria/shared';
import type { AIContext } from '../context';
import { localSuggestionFrom, localTextSuggestions } from '../generators/local';
import { PromptManager } from '../prompts/manager';
import { AIError, noopLogger, type SafeLogger } from '../types';
import { OutputValidator } from '../validators/output';
import type { AISuggestion } from '../validators/schemas';
import type { AIService } from './service';

export interface AIJob {
  task: AITask;
  tone: string;
  text?: string;
  context: AIContext;
  /** Consentimento explícito do cliente para enviar TEXTO a um fornecedor externo. */
  consentExternal: boolean;
  /** Para suggest_experience: experiência composta localmente e mapa ref → mediaId real. */
  baseline?: Experience;
  refToMediaId?: Record<string, string>;
}

export type AIJobResult =
  | { mode: 'local' | 'external'; provider?: string; model?: string; kind: 'experience'; suggestion: AISuggestion; experience: Experience; warnings: string[]; latencyMs: number }
  | { mode: 'local' | 'external'; provider?: string; model?: string; kind: 'text'; suggestions: string[]; warnings: string[]; latencyMs: number };

export interface OrchestratorOptions {
  /** undefined → apenas modo local */
  service?: AIService;
  demoMode: boolean;
  logger?: SafeLogger;
}

export class AIOrchestrator {
  private readonly logger: SafeLogger;
  constructor(private readonly opts: OrchestratorOptions) { this.logger = opts.logger ?? noopLogger; }

  get externalAvailable() { return !this.opts.demoMode && !!this.opts.service; }

  private localReason(job: AIJob): string | null {
    if (this.opts.demoMode) return 'Modo de demonstração ativo: foi usado o compositor local, sem IA externa.';
    if (!this.opts.service) return 'IA externa não configurada: foi usado o compositor local.';
    if (!job.consentExternal) return 'Sem o seu consentimento, o texto não é enviado a um fornecedor externo: foi usado o compositor local.';
    return null;
  }

  async run(job: AIJob): Promise<AIJobResult> {
    const started = Date.now();
    const reason = this.localReason(job);
    if (reason) return this.runLocal(job, [reason], started);
    try {
      return await this.runExternal(job, started);
    } catch (err) {
      const code = err instanceof AIError ? err.code : 'UNKNOWN';
      this.logger.warn('ai.fallback_local', { task: job.task, code });
      return this.runLocal(job, ['A IA externa não respondeu como esperado; foi usado o compositor local.'], started);
    }
  }

  private runLocal(job: AIJob, warnings: string[], started: number): AIJobResult {
    const latencyMs = Date.now() - started;
    if (job.task === 'suggest_experience') {
      if (!job.baseline) throw new AIError('CONFIG', 'baseline em falta para suggest_experience');
      return { mode: 'local', kind: 'experience', suggestion: localSuggestionFrom(job.baseline), experience: job.baseline, warnings, latencyMs };
    }
    const suggestions = localTextSuggestions(job.task, job.context, job.tone, job.text);
    if (['improve_message', 'rewrite_message', 'expand_message', 'shorten_message'].includes(job.task)) warnings.push('O modo local apenas normaliza o texto (espaços, maiúscula inicial e pontuação).');
    return { mode: 'local', kind: 'text', suggestions, warnings, latencyMs };
  }

  private async runExternal(job: AIJob, started: number): Promise<AIJobResult> {
    const service = this.opts.service!;
    const { system, json } = PromptManager.system(job.task, job.context);
    const user = PromptManager.user(job.task, job.context, { tone: job.tone, text: job.text });
    const res = await service.generate({ system, user, json, temperature: job.task === 'suggest_experience' ? 0.5 : 0.8, maxTokens: job.task === 'suggest_experience' ? 3000 : 1500 });
    const base = { mode: 'external' as const, provider: service.provider.name, model: res.model, latencyMs: Date.now() - started };

    if (job.task === 'suggest_experience') {
      if (!job.baseline) throw new AIError('CONFIG', 'baseline em falta');
      const refs = new Set(job.context.media.map((m) => m.ref));
      const { suggestion, warnings } = OutputValidator.parseSuggestion(res.text, refs);
      const experience = applySuggestion(job.baseline, suggestion, job.refToMediaId ?? {}, job.context.planCode);
      return { ...base, kind: 'experience', suggestion, experience, warnings };
    }
    const { suggestions } = OutputValidator.parseTexts(res.text);
    return { ...base, kind: 'text', suggestions, warnings: [] };
  }
}

/** Aplica a sugestão (já validada) sobre a experiência-base. Só usa componentes autorizados e permitidos pelo plano. */
export function applySuggestion(baseline: Experience, s: AISuggestion, refToId: Record<string, string>, plan: PlanCode): Experience {
  let blocks: Block[] = structuredClone(baseline.blocks);

  // 1) Ordem das fotografias pela sequência sugerida
  const galleryRefs = s.sections.find((x) => x.kind === 'gallery' && x.mediaRefs?.length)?.mediaRefs ?? [];
  const wantedIds = galleryRefs.map((r) => refToId[r]).filter((x): x is string => !!x);
  blocks = blocks.map((b) => {
    if (b.type !== 'gallery' || !wantedIds.length) return b;
    const byId = new Map(b.items.map((i) => [i.mediaId, i]));
    const ordered = [...wantedIds.filter((id) => byId.has(id)).map((id) => byId.get(id)!), ...b.items.filter((i) => !wantedIds.includes(i.mediaId))];
    return { ...b, items: ordered };
  });

  // 2) Ordem narrativa dos blocos (cover sempre primeiro, closing sempre último)
  const order = new Map<string, number>();
  s.sections.forEach((sec, i) => { if (!order.has(sec.kind)) order.set(sec.kind, i); });
  const weight = (b: Block, idx: number) => (b.type === 'cover' ? -1e6 : b.type === 'closing' ? 1e6 : (order.get(b.type) ?? 500) * 1000 + idx);
  blocks = blocks.map((b, i) => ({ b, w: weight(b, i) })).sort((a, c) => a.w - c.w).map((x) => x.b);

  // 3) Elementos adicionais (apenas se o plano permitir)
  const allow = (t: Block['type']) => planAtLeast(plan, BLOCK_REGISTRY[t].minPlan);
  const insertAt = () => { const i = blocks.findIndex((b) => b.type === 'finale' || b.type === 'closing'); return i < 0 ? blocks.length : i; };
  let n = 0;
  const id = (p: string) => `ai_${p}_${++n}`;
  const style = (blocks.find((b) => b.type === 'message') as Extract<Block, { type: 'message' }> | undefined)?.style ?? 'serif';
  const extra: Block[] = [];
  s.messages.slice(0, 3).forEach((m) => m && extra.push({ id: id('msg'), type: 'message', text: m, style }));
  if (s.revelations.length && allow('reveal') && !blocks.some((b) => b.type === 'reveal')) extra.push({ id: id('reveal'), type: 'reveal', steps: s.revelations });
  const secret = s.interactiveElements.find((e) => e.kind === 'secret' && e.text);
  if (secret && allow('secret') && !blocks.some((b) => b.type === 'secret')) extra.push({ id: id('secret'), type: 'secret', hint: secret.label, reveal: secret.text! });
  if (extra.length) blocks.splice(insertAt(), 0, ...extra);

  const decorations = s.decorations.filter((d) => planAtLeast(plan, DECORATION_MIN_PLAN[d]));
  const exp = experienceSchema.parse({
    ...baseline,
    title: s.title || baseline.title,
    theme: s.theme,
    palette: s.palette,
    decorations: decorations.length ? decorations : baseline.decorations,
    frameStyle: s.frames[0] ?? baseline.frameStyle,
    animation: s.animations[0] ?? baseline.animation,
    blocks,
  });
  const violations = checkExperienceAgainstPlan(exp, plan);
  if (violations.length) throw new AIError('INVALID_OUTPUT', 'A sugestão usa recursos fora do plano');
  return exp;
}
