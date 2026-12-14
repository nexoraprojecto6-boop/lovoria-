import Link from 'next/link';
import type { CatalogTemplate } from '@/lib/catalog';
import { categoryPhoto } from '@/lib/category-photos';
import { TemplateCover } from './TemplateCover';

const PLAN_LABEL = { ESSENTIAL: 'Essencial', PREMIUM: 'Premium', EXCLUSIVE: 'Exclusivo' } as const;

export function TemplateCard({ t }: { t: CatalogTemplate }) {
  return (
    <Link href={`/templates/${t.slug}`} className="group block overflow-hidden rounded-xl2 border border-rose-soft/40 bg-white shadow-soft transition hover:-translate-y-1 hover:shadow-lift focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-deep">
      <TemplateCover src={t.coverUrl || categoryPhoto(t.category.slug)} palette={t.palette} category={t.category.slug} name={t.name} />
      <div className="p-5">
        <p className="text-xs text-ink-soft">{t.category.name} · {t.style}</p>
        <h3 className="mt-1 text-xl group-hover:text-rose-deep">{t.name}</h3>
        <p className="mt-2 line-clamp-2 text-sm text-ink-soft">{t.description}</p>
        <p className="mt-3 text-xs font-semibold text-rose-deep">A partir do plano {PLAN_LABEL[t.minPlan]}</p>
      </div>
    </Link>
  );
}
