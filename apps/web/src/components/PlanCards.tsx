import Link from 'next/link';
import { formatKz } from '@lovoria/shared';
import type { CatalogPlan } from '@/lib/catalog';
import { HeartMark } from '@/components/experience/ornaments';

export function PlanCards({ plans }: { plans: CatalogPlan[] }) {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {plans.map((p) => {
        const featured = p.code === 'PREMIUM';
        return (
          <div key={p.code} className={`relative flex flex-col rounded-xl3 border p-7 ${featured ? 'border-rose-deep bg-white shadow-lift md:-translate-y-3' : 'border-rose-soft/50 bg-white/80 shadow-soft'}`}>
            {featured && <span className="badge absolute -top-3 left-7 bg-rose-deep text-white">O mais escolhido</span>}
            <h3 className="text-2xl">{p.name}</h3>
            <p className="mt-1 text-sm text-ink-soft">{p.tagline}</p>
            <p className="mt-5"><span className="font-display text-4xl text-rose-deep">{formatKz(p.priceKz)}</span><span className="text-sm text-ink-soft"> por presente</span></p>
            <ul className="mt-5 flex-1 space-y-2.5 text-sm">
              {p.features.map((f) => <li key={f} className="flex gap-2"><HeartMark className="mt-1 h-3.5 w-3.5 shrink-0 text-rose-deep" />{f}</li>)}
            </ul>
            <Link href="/create" className={`mt-7 ${featured ? 'btn-primary' : 'btn-soft'}`}>Criar com {p.name}</Link>
          </div>
        );
      })}
    </div>
  );
}
