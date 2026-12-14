import type { Prisma } from '@prisma/client';
import {
  MIME_BY_KIND, checkExperienceAgainstPlan, collectMediaIds, experienceSchema, type Experience, type Language, type PlanCode,
} from '@lovoria/shared';
import { composeExperience, getTemplateDefinition, templateDefinitionSchema, type TemplateDefinition, templateConfigSchema } from '@lovoria/templates';
import { getDb } from '../db';
import { forbidden, notFound, unprocessable } from '../utils/errors';
import { fromDate } from '../utils/format';
import { signMediaUrl } from './tokens';
import { getPlan } from './settings';

export const projectInclude = { template: { include: { category: true } }, media: { orderBy: { position: 'asc' as const } }, gift: true } satisfies Prisma.ProjectInclude;
export type FullProject = Prisma.ProjectGetPayload<{ include: typeof projectInclude }>;

/** Carrega um projeto garantindo que pertence ao utilizador. 404 (e não 403) para não revelar existência. */
export async function getOwnedProject(projectId: string, userId: string): Promise<FullProject> {
  const p = await getDb().project.findFirst({ where: { id: projectId, userId }, include: projectInclude });
  if (!p) throw notFound('Projeto não encontrado');
  return p;
}

export function templateFromRow(row: FullProject['template']): TemplateDefinition {
  const fallback = getTemplateDefinition(row.slug);
  const cfg = templateConfigSchema.safeParse(row.config);
  return templateDefinitionSchema.parse({
    slug: row.slug, categorySlug: row.category.slug, name: row.name, description: row.description, coverUrl: row.coverUrl ?? undefined,
    style: row.style, minPlan: row.minPlan, features: row.features.length ? row.features : ['—'],
    config: cfg.success ? cfg.data : fallback?.config,
    sortOrder: row.sortOrder,
  });
}

export function composeForProject(p: FullProject): Experience {
  const tpl = templateFromRow(p.template);
  return composeExperience(tpl, {
    title: p.title, giverName: p.giverName, receiverName: p.receiverName, occasion: p.occasion, specialDate: fromDate(p.specialDate),
    language: p.language as Language, introMessage: p.introMessage, planCode: p.planCode as PlanCode, content: p.content, personalization: p.personalization,
  }, p.media.map((m) => ({ id: m.id, kind: m.kind, caption: m.caption, position: m.position })));
}

/** Experiência efetiva do projeto: a guardada (aceite pelo cliente/IA) ou a composta localmente. */
export function effectiveExperience(p: FullProject): Experience {
  if (p.experience) {
    const parsed = experienceSchema.safeParse(p.experience);
    if (parsed.success) return parsed.data;
  }
  return composeForProject(p);
}

export function assertMediaOwnership(exp: Experience, p: Pick<FullProject, 'media'>) {
  const owned = new Set(p.media.map((m) => m.id));
  const foreign = collectMediaIds(exp).filter((id) => !owned.has(id));
  if (foreign.length) throw unprocessable('A experiência referencia ficheiros que não pertencem ao projeto');
}

export async function assertFitsPlan(p: FullProject, exp: Experience, plan: PlanCode) {
  const violations = checkExperienceAgainstPlan(exp, plan);
  if (violations.length) throw unprocessable('A experiência usa recursos que o plano escolhido não inclui', violations);
  const limits = (await getPlan(plan)).limits;
  const count = (k: 'IMAGE' | 'VIDEO' | 'AUDIO') => p.media.filter((m) => m.kind === k).length;
  const over = [
    count('IMAGE') > limits.photos && `fotografias (máx. ${limits.photos})`,
    count('VIDEO') > limits.videos && `vídeos (máx. ${limits.videos})`,
    count('AUDIO') > limits.audios && `áudios (máx. ${limits.audios})`,
  ].filter(Boolean);
  if (over.length) throw unprocessable(`O plano ${plan} excede o limite de: ${over.join(', ')}`);
}

export function mediaView(m: FullProject['media'][number], scope: 'o' | 'g', ttl = 3600) {
  return { id: m.id, kind: m.kind, caption: m.caption, position: m.position, mimeType: m.mimeType, sizeBytes: m.sizeBytes, name: m.originalName, url: signMediaUrl(m.id, scope, ttl) };
}

export function projectView(p: FullProject) {
  return {
    id: p.id, status: p.status, planCode: p.planCode, title: p.title, giverName: p.giverName, receiverName: p.receiverName, relationship: p.relationship, occasion: p.occasion,
    specialDate: fromDate(p.specialDate) ?? '', language: p.language, introMessage: p.introMessage ?? '', content: p.content, personalization: p.personalization,
    experience: p.experience, aiConsent: p.aiConsent, createdAt: p.createdAt, updatedAt: p.updatedAt,
    template: { slug: p.template.slug, name: p.template.name, style: p.template.style, minPlan: p.template.minPlan, category: p.template.category.name, features: p.template.features },
    media: p.media.map((m) => mediaView(m, 'o')),
    gift: p.gift ? { slug: p.gift.slug, status: p.gift.status, expiresAt: p.gift.expiresAt, publishedAt: p.gift.publishedAt, protected: !!p.gift.passcodeHash, viewCount: p.gift.viewCount } : null,
  };
}

export function assertEditable(p: FullProject) {
  if (p.status === 'ARCHIVED') throw forbidden('Projeto arquivado: restaure-o antes de editar');
}
export const ALLOWED_MIMES = new Set<string>(Object.values(MIME_BY_KIND).flat());
