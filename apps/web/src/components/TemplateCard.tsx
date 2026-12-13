import Link from 'next/link';
import type { CatalogTemplate } from '@/lib/catalog';
import { HeartMark } from '@/components/experience/ornaments';

const PLAN_LABEL = { ESSENTIAL: 'Essencial', PREMIUM: 'Premium', EXCLUSIVE: 'Exclusivo' } as const;

export function TemplateCard({ t }: { t: CatalogTemplate }) {
  const [bg, paper, accent, deep] = [t.palette[0] ?? '#F8E8ED', t.palette[1] ?? '#fff', t.palette[2] ?? '#D88AA5', t.palette[3] ?? t.palette[2] ?? '#B9486E'];
  return (
    <Link href={`/templates/${t.slug}`} className="group block overflow-hidden rounded-xl2 border border-rose-soft/40 bg-white shadow-soft transition hover:-translate-y-1 hover:shadow-lift focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-deep">
      <div className="relative h-44 overflow-hidden" style={{ background: `linear-gradient(160deg, ${bg}, ${paper})` }} aria-hidden="true">
        <div className="absolute left-1/2 top-6 h-32 w-24 -translate-x-1/2 -rotate-3 rounded-md bg-white p-1.5 shadow-lift"><div className="h-full w-full rounded-sm" style={{ background: `linear-gradient(${accent}, ${bg})` }} /></div>
        <div className="absolute left-[18%] top-10 h-24 w-16 rotate-6 rounded-md bg-white p-1 shadow-soft"><div className="h-full w-full rounded-sm" style={{ background: accent, opacity: .55 }} /></div>
        <HeartMark className="absolute bottom-3 right-4 h-6 w-6" style={{ color: deep }} />
      </div>
      <div className="p-5">
        <p className="text-xs text-ink-soft">{t.category.name} · {t.style}</p>
        <h3 className="mt-1 text-xl group-hover:text-rose-deep">{t.name}</h3>
        <p className="mt-2 line-clamp-2 text-sm text-ink-soft">{t.description}</p>
        <p className="mt-3 text-xs font-semibold text-rose-deep">A partir do plano {PLAN_LABEL[t.minPlan]}</p>
      </div>
    </Link>
  );
}
