import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SiteShell } from '@/components/SiteShell';
import { RegisterForm } from '@/features/auth/AuthForm';

export const metadata: Metadata = { title: 'Criar conta', robots: { index: false } };

export default function Page() {
  return (
    <SiteShell>
      <div className="container-page flex justify-center py-14">
        <div className="card w-full max-w-md">
          <h1 className="text-3xl">Criar conta</h1>
          <p className="mb-6 mt-1 text-sm text-ink-soft">Crie uma conta para começar o seu presente.</p>
          <Suspense fallback={null}><RegisterForm /></Suspense>
        </div>
      </div>
    </SiteShell>
  );
}
