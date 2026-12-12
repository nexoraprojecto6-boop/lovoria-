import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SiteShell } from '@/components/SiteShell';
import { ResetForm } from '@/features/auth/AuthForm';

export const metadata: Metadata = { title: 'Nova palavra-passe', robots: { index: false } };

export default function Page() {
  return (
    <SiteShell>
      <div className="container-page flex justify-center py-14">
        <div className="card w-full max-w-md">
          <h1 className="text-3xl">Nova palavra-passe</h1>
          <p className="mb-6 mt-1 text-sm text-ink-soft">Escolha uma nova palavra-passe.</p>
          <Suspense fallback={null}><ResetForm /></Suspense>
        </div>
      </div>
    </SiteShell>
  );
}
