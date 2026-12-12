import { Router } from 'express';
import { getDb } from '../../db';
import { asyncHandler } from '../../utils/http';
import { notFound } from '../../utils/errors';
import { getPlans } from '../../services/settings';
import { CATEGORIES } from '@lovoria/templates';

export const templatesRouter = Router();

const view = (t: any) => ({
  id: t.id, slug: t.slug, name: t.name, description: t.description, coverUrl: t.coverUrl, style: t.style, minPlan: t.minPlan, priceKz: t.priceKz,
  features: t.features, category: { slug: t.category.slug, name: t.category.name },
  config: { defaultTheme: t.config?.defaultTheme, defaultPalette: t.config?.defaultPalette, defaultDecorations: t.config?.defaultDecorations, defaultFrame: t.config?.defaultFrame, defaultOpening: t.config?.defaultOpening, suggestedTexts: t.config?.suggestedTexts ?? [] },
});

templatesRouter.get('/plans', asyncHandler(async (_req, res) => { res.json({ plans: await getPlans() }); }));

templatesRouter.get('/categories', asyncHandler(async (_req, res) => {
  const rows = await getDb().templateCategory.findMany({ orderBy: { sortOrder: 'asc' }, include: { _count: { select: { templates: { where: { active: true } } } } } });
  const items = new Map(CATEGORIES.map((c) => [c.slug, c.items]));
  res.json({ categories: rows.map((c) => ({ id: c.id, slug: c.slug, name: c.name, description: c.description, templateCount: c._count.templates, items: items.get(c.slug) ?? [] })) });
}));

templatesRouter.get('/', asyncHandler(async (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category : undefined;
  const rows = await getDb().template.findMany({
    where: { active: true, ...(category ? { category: { slug: category } } : {}) },
    include: { category: true }, orderBy: [{ category: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
  });
  res.json({ templates: rows.map(view) });
}));

templatesRouter.get('/:slug', asyncHandler(async (req, res) => {
  const t = await getDb().template.findFirst({ where: { slug: String(req.params.slug), active: true }, include: { category: true } });
  if (!t) throw notFound('Modelo não encontrado');
  res.json({ template: view(t) });
}));
