'use client';
import { useState } from 'react';
import { PROJECT_STATUSES, PROJECT_STATUS_LABELS, type ProjectStatus } from '@lovoria/shared';
import { api } from '@/lib/api';
import { errMsg, formatDate } from '@/lib/utils';
import { ConfirmDialog } from '@/components/ui/Confirm';
import { EmptyState, ErrorBox, Skeleton, StatusBadge } from '@/components/ui/misc';
import { useToast } from '@/components/ui/Toast';
import { useApi } from './hooks';

interface P { id: string; title: string; status: ProjectStatus; planCode: string; updatedAt: string; user: { email: string }; gift: { id: string; slug: string; status: string; viewCount: number } | null }
interface R { id: string; reason: string; details: string | null; contact: string | null; status: string; createdAt: string; gift: { id: string; slug: string; title: string; status: string } }

export function Projects() {
  const [status, setStatus] = useState(''); const toast = useToast(); const [rm, setRm] = useState<P | null>(null);
  const list = useApi<{ projects: P[] }>(`/admin/projects${status ? `?status=${status}` : ''}`); const reports = useApi<{ reports: R[] }>('/admin/reports');
  const run = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast('success', ok); await Promise.all([list.reload(), reports.reload()]); } catch (e) { toast('error', errMsg(e)); } };
  return (
    <div className="space-y-10">
      <section className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl">Projetos e presentes</h2>
        <select className="input w-56" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filtrar por estado"><option value="">Todos os estados</option>{PROJECT_STATUSES.map((s) => <option key={s} value={s}>{PROJECT_STATUS_LABELS[s]}</option>)}</select></div>
        {list.error && <ErrorBox message={list.error} />}{!list.data && !list.error && <Skeleton className="h-40" />}{list.data?.projects.length === 0 && <EmptyState title="Sem projetos" text="Não há projetos com este filtro." />}
        {list.data && list.data.projects.length > 0 && <div className="overflow-x-auto rounded-xl2 border border-rose-soft/40 bg-white shadow-soft"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-blush/60 text-ink-soft"><tr>{['Título', 'Cliente', 'Plano', 'Estado', 'Visualizações', 'Atualizado', ''].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>{list.data.projects.map((p) => (<tr key={p.id} className="border-t border-rose-soft/30"><td className="px-4 py-3">{p.title}</td><td className="px-4 py-3">{p.user.email}</td><td className="px-4 py-3">{p.planCode}</td><td className="px-4 py-3"><StatusBadge status={p.status} label={PROJECT_STATUS_LABELS[p.status]} /></td><td className="px-4 py-3">{p.gift?.viewCount ?? '—'}</td><td className="px-4 py-3">{formatDate(p.updatedAt)}</td>
            <td className="px-4 py-3 text-right">{p.gift?.status === 'ACTIVE' && <button className="text-ruby underline" onClick={() => setRm(p)}>Despublicar</button>}</td></tr>))}</tbody></table></div>}</section>
      <section className="space-y-3"><h2 className="text-2xl">Denúncias e pedidos de remoção</h2>
        {reports.data?.reports.length === 0 && <EmptyState title="Sem denúncias" text="Quando alguém denunciar um presente, aparece aqui." />}
        <ul className="space-y-3">{reports.data?.reports.map((r) => (<li key={r.id} className="card flex flex-wrap items-center justify-between gap-3 text-sm"><div><p><strong>{r.gift.title}</strong> · {r.reason} · {formatDate(r.createdAt)} <span className="badge bg-blush text-rose-deep">{r.status}</span></p>{r.details && <p className="text-ink-soft">{r.details}</p>}{r.contact && <p className="text-ink-soft">Contacto: {r.contact}</p>}</div>
          {r.status === 'OPEN' && <div className="flex gap-2"><button className="btn-ghost !min-h-[36px] !py-1" onClick={() => void run(() => api(`/admin/reports/${r.id}/resolve`, { body: { action: 'dismiss' } }), 'Denúncia arquivada.')}>Arquivar</button><button className="btn-danger !min-h-[36px] !py-1" onClick={() => void run(() => api(`/admin/reports/${r.id}/resolve`, { body: { action: 'remove_gift' } }), 'Presente removido.')}>Remover presente</button></div>}</li>))}</ul></section>
      <ConfirmDialog open={!!rm} title="Despublicar este presente?" message="O link deixa de funcionar e o presente é marcado como removido pela administração." confirmLabel="Despublicar" danger onCancel={() => setRm(null)} onConfirm={() => { const g = rm!.gift!; setRm(null); void run(() => api(`/admin/gifts/${g.id}/unpublish`, { method: 'POST', body: {} }), 'Presente despublicado.'); }} />
    </div>
  );
}
