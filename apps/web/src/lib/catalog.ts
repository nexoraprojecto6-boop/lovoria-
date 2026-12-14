import { CATEGORIES, TEMPLATES } from '@lovoria/templates';
import { DEFAULT_PLANS } from '@lovoria/shared';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export interface CatalogTemplate {
  slug: string; name: string; description: string; style: string; minPlan: 'ESSENTIAL' | 'PREMIUM' | 'EXCLUSIVE'; features: string[];
  category: { slug: string; name: string }; palette: string[]; theme: string; decorations: string[]; coverUrl?: string | null;
}
export interface CatalogPlan { code: 'ESSENTIAL' | 'PREMIUM' | 'EXCLUSIVE'; name: string; priceKz: number; tagline: string; features: string[] }

const staticTemplates = (): CatalogTemplate[] => TEMPLATES.map((t) => ({
  slug: t.slug, name: t.name, description: t.description, style: t.style, minPlan: t.minPlan, features: t.features,
  category: { slug: t.categorySlug, name: CATEGORIES.find((c) => c.slug === t.categorySlug)?.name ?? t.categorySlug },
  palette: t.config.defaultPalette, theme: t.config.defaultTheme, decorations: t.config.defaultDecorations, coverUrl: t.coverUrl,
}));

async function get<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API}${path}`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(2500) });
    return res.ok ? ((await res.json()) as T) : null;
  } catch { return null; }
}

/** Catálogo vindo da API (editável no admin); se a API estiver indisponível usa as definições incluídas. */
export async function getTemplates(): Promise<CatalogTemplate[]> {
  const data = await get<{ templates: any[] }>('/templates');
  if (!data?.templates?.length) return staticTemplates();
  return data.templates.map((t) => ({
    slug: t.slug, name: t.name, description: t.description, style: t.style, minPlan: t.minPlan, features: t.features, category: t.category, coverUrl: t.coverUrl,
    palette: t.config?.defaultPalette ?? ['#F8E8ED', '#FFFFFF', '#D88AA5'], theme: t.config?.defaultTheme ?? 'romantic', decorations: t.config?.defaultDecorations ?? ['hearts'],
  }));
}
export async function getPlans(): Promise<CatalogPlan[]> {
  const data = await get<{ plans: CatalogPlan[] }>('/templates/plans');
  return data?.plans?.length ? data.plans : DEFAULT_PLANS.map(({ limits: _l, ...p }) => p);
}
export const categoryList = () => CATEGORIES.map((c) => ({ slug: c.slug, name: c.name, description: c.description }));
