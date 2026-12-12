import Link from 'next/link';
import type { Metadata } from 'next';
import { SiteShell } from '@/components/SiteShell';
import { TemplateCard } from '@/components/TemplateCard';
import { categoryList, getTemplates } from '@/lib/catalog';

export const metadata: Metadata = { title: 'Modelos de presentes' };
export const revalidate = 60;

export default async function TemplatesPage({ searchParams }: { searchParams: Promise<{ categoria?: string }> }) {
  const { categoria } = await searchParams;
  const [all, cats] = [await getTemplates(), categoryList()];
  const list = categoria ? all.filter((t) => t.category.slug === categoria) : all;
  return (
    <SiteShell>
      <div className="container-page py-14">
        <h1 className="text-4xl">Modelos</h1>
        <p className="mt-3 max-w-xl text-ink-soft">Escolha um ponto de partida. Pode mudar cores, molduras, abertura e textos depois.</p>
        <nav className="mt-8 flex flex-wrap gap-2" aria-label="Categorias">
          <Link href="/templates" className={categoria ? 'btn-ghost !min-h-[38px] !py-1.5' : 'btn-primary !min-h-[38px] !py-1.5'}>Todos</Link>
          {cats.map((c) => <Link key={c.slug} href={`/templates?categoria=${c.slug}`} className={categoria === c.slug ? 'btn-primary !min-h-[38px] !py-1.5' : 'btn-ghost !min-h-[38px] !py-1.5'}>{c.name}</Link>)}
        </nav>
        {list.length === 0 ? <p className="mt-10 text-ink-soft">Ainda não há modelos nesta categoria.</p> : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.map((t) => <TemplateCard key={t.slug} t={t} />)}</div>
        )}
      </div>
    </SiteShell>
  );
}
