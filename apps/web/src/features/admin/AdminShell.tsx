'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { RequireAuth } from '@/features/auth/AuthProvider';
import { SiteHeader } from '@/components/SiteHeader';

const TABS = [['/admin', 'Visão geral'], ['/admin/users', 'Utilizadores'], ['/admin/templates', 'Modelos'], ['/admin/projects', 'Presentes'], ['/admin/commerce', 'Comercial'], ['/admin/settings', 'Configurações']] as const;

export function AdminShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  return (
    <RequireAuth admin>
      <SiteHeader />
      <div className="container-page py-10">
        <h1 className="mb-5 text-3xl">Administração</h1>
        <nav className="mb-8 flex flex-wrap gap-2" aria-label="Administração">
          {TABS.map(([h, l]) => <Link key={h} href={h} aria-current={path === h ? 'page' : undefined} className={`rounded-full px-4 py-2 text-sm font-medium ${path === h ? 'bg-rose-deep text-white' : 'text-ink-soft hover:bg-blush'}`}>{l}</Link>)}
        </nav>
        {children}
      </div>
    </RequireAuth>
  );
}
