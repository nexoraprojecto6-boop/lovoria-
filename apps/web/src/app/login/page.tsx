import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SiteShell } from '@/components/SiteShell';
import { LoginForm } from '@/features/auth/AuthForm';

export const metadata: Metadata = { title: 'Entrar', robots: { index: false } };

export default function Page() {
  return (
    <SiteShell>
      <div className="container-page flex justify-center py-14">
        <div className="card w-full max-w-md">
          <h1 className="text-3xl">Entrar</h1>
          <p className="mb-6 mt-1 text-sm text-ink-soft">Entre para continuar os seus presentes.</p>
          <Suspense fallback={null}><LoginForm /></Suspense>
        </div>
      </div>
    </SiteShell>
  );
}
