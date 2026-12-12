'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Logo } from './Logo';
import { useAuth } from '@/features/auth/AuthProvider';

const NAV = [
  { href: '/#como-funciona', label: 'Como funciona' },
  { href: '/templates', label: 'Modelos' },
  { href: '/#planos', label: 'Planos' },
  { href: '/#perguntas', label: 'Perguntas' },
];

export function SiteHeader() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-rose-soft/30 bg-ivory/85 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav className="hidden items-center gap-7 text-sm md:flex" aria-label="Principal">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="text-ink-soft hover:text-rose-deep">{n.label}</Link>)}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              {user.role === 'ADMIN' && <Link href="/admin" className="text-sm text-ink-soft hover:text-rose-deep">Admin</Link>}
              <Link href="/dashboard" className="text-sm text-ink-soft hover:text-rose-deep">Os meus presentes</Link>
              <button className="text-sm text-ink-soft hover:text-rose-deep" onClick={() => logout()}>Sair</button>
            </>
          ) : <Link href="/login" className="text-sm text-ink-soft hover:text-rose-deep">Entrar</Link>}
          <Link href="/create" className="btn-primary">Criar presente</Link>
        </div>
        <button className="btn-ghost !min-h-[40px] !px-4 md:hidden" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((o) => !o)}>{open ? 'Fechar' : 'Menu'}</button>
      </div>
      {open && (
        <nav id="mobile-nav" className="container-page flex flex-col gap-1 border-t border-rose-soft/30 pb-4 pt-2 md:hidden" aria-label="Móvel">
          {NAV.map((n) => <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="rounded-lg px-2 py-3 text-ink hover:bg-blush">{n.label}</Link>)}
          {user ? (
            <>
              <Link href="/dashboard" onClick={() => setOpen(false)} className="rounded-lg px-2 py-3 hover:bg-blush">Os meus presentes</Link>
              {user.role === 'ADMIN' && <Link href="/admin" onClick={() => setOpen(false)} className="rounded-lg px-2 py-3 hover:bg-blush">Administração</Link>}
              <button className="rounded-lg px-2 py-3 text-left hover:bg-blush" onClick={() => { setOpen(false); logout(); }}>Sair</button>
            </>
          ) : <Link href="/login" onClick={() => setOpen(false)} className="rounded-lg px-2 py-3 hover:bg-blush">Entrar</Link>}
          <Link href="/create" onClick={() => setOpen(false)} className="btn-primary mt-2">Criar presente</Link>
        </nav>
      )}
    </header>
  );
}
