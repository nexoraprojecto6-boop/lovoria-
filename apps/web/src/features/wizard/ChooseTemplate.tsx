'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { errMsg } from '@/lib/utils';
import { RequireAuth } from '@/features/auth/AuthProvider';
import { ErrorBox, Skeleton } from '@/components/ui/misc';
import { TemplateCover } from '@/components/TemplateCover';

interface T { slug: string; name: string; description: string; style: string; minPlan: string; coverUrl?: string | null; category: { slug: string; name: string }; config?: { defaultPalette?: string[] } }
const PLAN = { ESSENTIAL: 'Essencial', PREMIUM: 'Premium', EXCLUSIVE: 'Exclusivo' } as Record<string, string>;

export function ChooseTemplate() { return <RequireAuth><Inner /></RequireAuth>; }

function Inner() {
  const router = useRouter(); const preset = useSearchParams().get('modelo');
  const [list, setList] = useState<T[] | null>(null); const [error, setError] = useState(''); const [busy, setBusy] = useState<string | null>(null);
  const started = useRef(false);

  const start = async (slug: string) => {
    setBusy(slug); setError('');
    try { const r = await api<{ project: { id: string } }>('/projects', { body: { templateSlug: slug } }); router.replace(`/create/${r.project.id}`); } catch (e) { setError(errMsg(e)); setBusy(null); }
  };
  useEffect(() => {
    api<{ templates: T[] }>('/templates', { auth: false }).then((r) => setList(r.templates)).catch((e) => setError(errMsg(e)));
  }, []);
  useEffect(() => { if (preset && !started.current) { started.current = true; void start(preset); } }, [preset]);

  const groups = list ? Object.entries(list.reduce<Record<string, T[]>>((a, t) => { (a[t.category.name] ??= []).push(t); return a; }, {})) : [];
  return (
    <div className="container-page py-12">
      <h1 className="text-3xl">Escolha o presente</h1><p className="mt-2 text-ink-soft">Escolha o tema. Depois contamos tudo passo a passo, com animações.</p>
      {error && <div className="mt-6"><ErrorBox message={error} /></div>}
      {!list && !error && <div className="mt-8 grid gap-4 md:grid-cols-3"><Skeleton className="h-40" /><Skeleton className="h-40" /><Skeleton className="h-40" /></div>}
      {groups.map(([cat, items]) => (
        <section key={cat} className="mt-10"><h2 className="mb-4 text-2xl">{cat}</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {items.map((t) => (
              <button key={t.slug} disabled={busy !== null} onClick={() => void start(t.slug)} className="group overflow-hidden rounded-xl2 border border-rose-soft/40 bg-white text-left shadow-soft transition hover:-translate-y-1 hover:shadow-lift disabled:opacity-60">
                <TemplateCover src={t.coverUrl} palette={t.config?.defaultPalette ?? []} category={t.category.slug} name={t.name} className="h-40" />
                <div className="p-5">
                <p className="text-xs text-ink-soft">{t.style} · plano {PLAN[t.minPlan]}+</p><h3 className="mt-1 text-xl">{t.name}</h3><p className="mt-2 text-sm text-ink-soft">{t.description}</p>
                <p className="mt-4 text-sm font-semibold text-rose-deep">{busy === t.slug ? 'A preparar…' : 'Usar este modelo'}</p></div>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
