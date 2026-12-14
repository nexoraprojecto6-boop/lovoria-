import Link from 'next/link';
import { Logo } from './Logo';
import { DeveloperProfile } from './DeveloperProfile';

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-rose-soft/40 bg-cream">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo tagline />
          <p className="mt-4 max-w-xs text-sm text-ink-soft">Presentes digitais criados com as suas memórias, partilhados num link só para quem recebe.</p>
        </div>
        <FooterCol title="Plataforma" links={[['Como funciona', '/#como-funciona'], ['Modelos', '/templates'], ['Planos', '/#planos'], ['Criar presente', '/create']]} />
        <FooterCol title="Conta" links={[['Entrar', '/login'], ['Criar conta', '/register'], ['Os meus presentes', '/dashboard']]} />
        <FooterCol title="Confiança" links={[['Privacidade', '/privacidade'], ['Termos de utilização', '/termos'], ['Perguntas frequentes', '/#perguntas']]} />
      </div>
      <div className="border-t border-rose-soft/40 py-5 text-center text-xs text-ink-soft">© {new Date().getFullYear()} LOVORIA. Todos os direitos reservados.</div>
      <DeveloperProfile />
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h3 className="font-sans text-sm font-semibold">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm">
        {links.map(([l, h]) => <li key={h}><Link href={h} className="text-ink-soft hover:text-rose-deep">{l}</Link></li>)}
      </ul>
    </div>
  );
}
