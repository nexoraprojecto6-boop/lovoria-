import Link from 'next/link';
import { SiteShell } from '@/components/SiteShell';
import { TemplateCard } from '@/components/TemplateCard';
import { PlanCards } from '@/components/PlanCards';
import { HeroDemo } from '@/features/home/HeroDemo';
import { Faq } from '@/features/home/Faq';
import { categoryPhoto } from '@/lib/category-photos';
import { categoryList, getPlans, getTemplates } from '@/lib/catalog';

export const revalidate = 60;

const STEPS = [
  ['Escolha um modelo', 'Do aniversário de namoro ao pedido de casamento, escolha o ponto de partida.'],
  ['Conte a vossa história', 'Nomes, ocasião, data especial e as mensagens que quer deixar.'],
  ['Envie as memórias', 'Fotografias, vídeos e áudios, com pré-visualização e ordem à sua escolha.'],
  ['Personalize e pré-visualize', 'Cores, molduras, abertura e animações. Veja tudo antes de publicar.'],
  ['Publique e partilhe', 'Receba um link exclusivo e envie-o a quem vai receber o presente.'],
];

const BENEFITS = [
  ['Mais do que um álbum', 'Uma carta que se abre, memórias que surgem aos poucos e uma surpresa no fim.'],
  ['Simples de criar', 'Sem design nem código. Cada passo explica o que falta e o que acontece a seguir.'],
  ['Privado por link', 'Sem listagens públicas, sem motores de pesquisa e com expiração à sua medida.'],
  ['IA que respeita a sua história', 'Ajuda a escrever e a organizar. Não vê as suas fotografias e não inventa memórias.'],
];

const TESTIMONIALS = [
  ['“Abri o link no autocarro e chorei a sorrir.”', 'Ana, destinatária (exemplo)'],
  ['“Em vinte minutos tinha o presente pronto, com as nossas fotografias.”', 'Bruno, criador (exemplo)'],
  ['“A carta animada fez toda a diferença no pedido.”', 'Carla, criadora (exemplo)'],
];

export default async function Home() {
  const [templates, plans] = await Promise.all([getTemplates(), getPlans()]);
  const categories = categoryList();
  return (
    <SiteShell>
      <section className="container-page grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <h1 className="text-4xl leading-[1.08] sm:text-6xl">Cada memória merece uma história.</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
            Transforme fotografias, vídeos, áudios e mensagens num presente digital com a sua assinatura. Recebe um link exclusivo; quem o abre descobre uma experiência feita só para si.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/create" className="btn-primary">Criar presente</Link>
            <Link href="/templates" className="btn-ghost">Ver modelos</Link>
          </div>
          <p className="mt-5 text-sm text-ink-soft">Planos a partir de 2.500 Kz. Pague só quando o presente estiver pronto.</p>
        </div>
        <HeroDemo />
      </section>

      <section id="como-funciona" className="bg-cream py-20">
        <div className="container-page">
          <h2 className="max-w-xl text-3xl sm:text-4xl">Como funciona</h2>
          <ol className="mt-10 grid gap-5 md:grid-cols-5">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="rounded-xl2 bg-white p-5 shadow-soft">
                <span className="font-display text-3xl text-rose">{i + 1}</span>
                <h3 className="mt-2 font-sans text-base font-semibold">{t}</h3>
                <p className="mt-2 text-sm text-ink-soft">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page py-20">
        <h2 className="text-3xl sm:text-4xl">Para cada ocasião</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <Link key={c.slug} href={`/templates?categoria=${c.slug}`} className="rounded-xl2 border border-rose-soft/40 bg-white p-6 shadow-soft transition hover:border-rose-deep hover:shadow-lift">
              <img src={categoryPhoto(c.slug)} alt="" loading="lazy" className="mb-4 h-44 w-full rounded-xl object-cover" />
              <h3 className="text-xl">{c.name}</h3>
              <p className="mt-2 text-sm text-ink-soft">{c.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-blush/60 py-20">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-3xl sm:text-4xl">Modelos para começar</h2>
            <Link href="/templates" className="btn-ghost">Ver todos</Link>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{templates.slice(0, 6).map((t) => <TemplateCard key={t.slug} t={t} />)}</div>
        </div>
      </section>

      <section className="container-page py-20">
        <h2 className="max-w-xl text-3xl sm:text-4xl">Porque escolher a LOVORIA</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {BENEFITS.map(([t, d]) => (<div key={t} className="rounded-xl2 border-l-4 border-rose bg-white p-6 shadow-soft"><h3 className="text-xl">{t}</h3><p className="mt-2 text-ink-soft">{d}</p></div>))}
        </div>
      </section>

      <section id="planos" className="bg-cream py-20">
        <div className="container-page">
          <h2 className="text-3xl sm:text-4xl">Planos e preços</h2>
          <p className="mt-3 max-w-xl text-ink-soft">Pagamento único por presente. Sem subscrições.</p>
          <div className="mt-12"><PlanCards plans={plans} /></div>
        </div>
      </section>

      <section className="container-page py-20">
        <h2 className="text-3xl sm:text-4xl">O que dizem</h2>
        <p className="mt-2 text-sm text-ink-soft">Testemunhos de demonstração, fictícios, para ilustrar o tom da plataforma.</p>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map(([q, a]) => (<figure key={q} className="rounded-xl2 bg-white p-6 shadow-soft"><blockquote className="font-display text-lg leading-snug">{q}</blockquote><figcaption className="mt-4 text-sm text-ink-soft">{a}</figcaption></figure>))}
        </div>
      </section>

      <section id="perguntas" className="container-page py-10">
        <h2 className="mb-8 text-center text-3xl sm:text-4xl">Perguntas frequentes</h2>
        <Faq />
      </section>

      <section className="container-page py-20">
        <div className="rounded-[2rem] bg-rose-deep px-8 py-14 text-center text-white shadow-lift">
          <h2 className="!text-white text-3xl sm:text-4xl">Há alguém a quem quer dizer tudo isto.</h2>
          <p className="mx-auto mt-3 max-w-md text-white/85">Comece agora. Só paga quando o presente estiver como imaginou.</p>
          <Link href="/create" className="btn mt-7 bg-white text-rose-deep hover:bg-blush">Criar presente</Link>
        </div>
      </section>
    </SiteShell>
  );
}
