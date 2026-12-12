'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { PROJECT_STATUS_LABELS, type ProjectStatus } from '@lovoria/shared';
import { api } from '@/lib/api';
import { errMsg, formatDate } from '@/lib/utils';
import { RequireAuth, useAuth } from '@/features/auth/AuthProvider';
import { ConfirmDialog } from '@/components/ui/Confirm';
import { EmptyState, ErrorBox, Skeleton, StatusBadge } from '@/components/ui/misc';
import { useToast } from '@/components/ui/Toast';

interface Row { id: string; title: string; status: ProjectStatus; planCode: string; receiverName: string; template: { name: string }; gift: { slug: string; status: string } | null; mediaCount: number; updatedAt: string }

export function DashboardNav({ active }: { active: 'gifts' | 'orders' | 'profile' }) {
  const tab = (href: string, label: string, key: string) => <Link href={href} aria-current={active === key ? 'page' : undefined} className={`rounded-full px-4 py-2 text-sm font-medium ${active === key ? 'bg-rose-deep text-white' : 'text-ink-soft hover:bg-blush'}`}>{label}</Link>;
  return <nav className="mb-8 flex flex-wrap gap-2" aria-label="Conta">{tab('/dashboard', 'Os meus presentes', 'gifts')}{tab('/dashboard/orders', 'Encomendas', 'orders')}{tab('/dashboard/profile', 'Perfil', 'profile')}</nav>;
}

export function DashboardHome() { return <RequireAuth><Inner /></RequireAuth>; }

function Inner() {
  const { user } = useAuth(); const toast = useToast();
  const [rows, setRows] = useState<Row[] | null>(null); const [error, setError] = useState('');
  const [del, setDel] = useState<Row | null>(null); const [busy, setBusy] = useState(false);
  const load = useCallback(() => api<{ projects: Row[] }>('/projects').then((r) => setRows(r.projects)).catch((e) => setError(errMsg(e))), []);
  useEffect(() => { load(); }, [load]);

  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast('success', ok); await load(); } catch (e) { toast('error', errMsg(e)); } };
  const copy = async (slug: string) => { await navigator.clipboard.writeText(`${window.location.origin}/g/${slug}`); toast('success', 'Link copiado.'); };

  return (
    <div className="container-page py-12">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-3xl">Olá, {user?.name.split(' ')[0]}</h1><p className="text-ink-soft">Continue um presente ou crie um novo.</p></div>
        <Link href="/create" className="btn-primary">Criar novo presente</Link>
      </div>
      <DashboardNav active="gifts" />
      {error && <ErrorBox message={error} />}
      {!rows && !error && <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-40" /><Skeleton className="h-40" /></div>}
      {rows && rows.length === 0 && <EmptyState title="Ainda não tem presentes" text="Escolha um modelo e transforme as suas memórias numa surpresa." action={<Link href="/create" className="btn-primary">Criar o primeiro presente</Link>} />}
      {rows && rows.length > 0 && (
        <ul className="grid gap-5 md:grid-cols-2">
          {rows.map((p) => (
            <li key={p.id} className="card flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div><h2 className="text-xl">{p.title}</h2><p className="text-sm text-ink-soft">{p.template.name}{p.receiverName ? ` · para ${p.receiverName}` : ''}</p></div>
                <StatusBadge status={p.status} label={PROJECT_STATUS_LABELS[p.status]} />
              </div>
              <p className="text-xs text-ink-soft">{p.mediaCount} ficheiros · atualizado em {formatDate(p.updatedAt)}</p>
              <div className="mt-auto flex flex-wrap gap-2">
                {p.status !== 'ARCHIVED' && <Link href={`/create/${p.id}`} className="btn-soft !min-h-[38px] !py-1.5">{p.status === 'PUBLISHED' || p.status === 'PAID' ? 'Abrir' : 'Continuar'}</Link>}
                {p.gift?.status === 'ACTIVE' && <><button className="btn-ghost !min-h-[38px] !py-1.5" onClick={() => copy(p.gift!.slug)}>Copiar link</button><Link href={`/g/${p.gift.slug}`} target="_blank" className="btn-ghost !min-h-[38px] !py-1.5">Ver</Link></>}
                <button className="btn-ghost !min-h-[38px] !py-1.5" onClick={() => act(() => api(`/projects/${p.id}/duplicate`, { method: 'POST', body: {} }), 'Presente duplicado.')}>Duplicar</button>
                {p.status === 'ARCHIVED'
                  ? <button className="btn-ghost !min-h-[38px] !py-1.5" onClick={() => act(() => api(`/projects/${p.id}/restore`, { method: 'POST', body: {} }), 'Projeto restaurado.')}>Restaurar</button>
                  : <button className="btn-ghost !min-h-[38px] !py-1.5" onClick={() => act(() => api(`/projects/${p.id}/archive`, { method: 'POST', body: {} }), 'Projeto arquivado.')}>Arquivar</button>}
                <button className="btn-danger !min-h-[38px] !py-1.5" onClick={() => setDel(p)}>Eliminar</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog open={!!del} title="Eliminar este presente?" message="O projeto, o link e todos os ficheiros enviados serão apagados de forma permanente. Esta ação não pode ser desfeita." confirmLabel="Eliminar" danger busy={busy} onCancel={() => setDel(null)}
        onConfirm={async () => { if (!del) return; setBusy(true); await act(() => api(`/projects/${del.id}`, { method: 'DELETE' }), 'Presente eliminado.'); setBusy(false); setDel(null); }} />
    </div>
  );
}
