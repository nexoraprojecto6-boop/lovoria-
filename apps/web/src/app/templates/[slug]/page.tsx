import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { SiteShell } from '@/components/SiteShell';
import { getTemplates } from '@/lib/catalog';
import { TemplatePreview } from '@/features/home/TemplatePreview';
import { HeartMark } from '@/components/experience/ornaments';

export const revalidate = 60;
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const t = (await getTemplates()).find((x) => x.slug === slug);
  return { title: t?.name ?? 'Modelo' };
}

export default async function TemplatePage({ params }: P) {
  const { slug } = await params;
  const t = (await getTemplates()).find((x) => x.slug === slug);
  if (!t) notFound();
  return (
    <SiteShell>
      <div className="container-page grid gap-10 py-14 lg:grid-cols-[1fr_1fr]">
        <div>
          <p className="text-sm text-ink-soft">{t.category.name} · {t.style}</p>
          <h1 className="mt-1 text-4xl">{t.name}</h1>
          <p className="mt-4 text-lg text-ink-soft">{t.description}</p>
          <h2 className="mt-8 font-sans text-base font-semibold">Inclui</h2>
          <ul className="mt-3 space-y-2">{t.features.map((f) => <li key={f} className="flex gap-2"><HeartMark className="mt-1 h-3.5 w-3.5 shrink-0 text-rose-deep" />{f}</li>)}</ul>
          <p className="mt-6 text-sm text-ink-soft">Disponível a partir do plano <strong>{{ ESSENTIAL: 'Essencial', PREMIUM: 'Premium', EXCLUSIVE: 'Exclusivo' }[t.minPlan]}</strong>.</p>
          <div className="mt-8 flex gap-3">
            <Link href={`/create?modelo=${t.slug}`} className="btn-primary">Usar este modelo</Link>
            <Link href="/templates" className="btn-ghost">Ver outros</Link>
          </div>
        </div>
        <TemplatePreview name={t.name} palette={t.palette} decorations={t.decorations} />
      </div>
    </SiteShell>
  );
}
