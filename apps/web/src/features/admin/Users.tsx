'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { errMsg, formatDate } from '@/lib/utils';
import { EmptyState, ErrorBox, Skeleton, StatusBadge } from '@/components/ui/misc';
import { useToast } from '@/components/ui/Toast';
import { useApi } from './hooks';

interface U { id: string; name: string; email: string; role: string; status: 'ACTIVE' | 'BLOCKED'; createdAt: string; projects: number; payments: number }
interface Detail { user: U; projects: { id: string; title: string; status: string }[]; payments: { reference: string; status: string; amountKz: number }[]; history: { id: string; action: string; createdAt: string }[] }

export function Users() {
  const [q, setQ] = useState(''); const [applied, setApplied] = useState(''); const [open, setOpen] = useState<string | null>(null);
  const { data, error, reload } = useApi<{ users: U[]; total: number }>(`/admin/users?q=${encodeURIComponent(applied)}`);
  const detail = useApi<Detail>(open ? `/admin/users/${open}` : '/admin/users/none');
  const toast = useToast();
  const toggle = async (u: U) => { try { await api(`/admin/users/${u.id}/${u.status === 'ACTIVE' ? 'block' : 'unblock'}`, { method: 'POST', body: {} }); toast('success', u.status === 'ACTIVE' ? 'Utilizador bloqueado.' : 'Utilizador desbloqueado.'); await reload(); if (open) await detail.reload(); } catch (e) { toast('error', errMsg(e)); } };
  return (
    <div className="space-y-5">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setApplied(q); }}><input className="input max-w-sm" placeholder="Pesquisar por nome ou email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Pesquisar" /><button className="btn-soft">Pesquisar</button></form>
      {error && <ErrorBox message={error} />}{!data && !error && <Skeleton className="h-40" />}
      {data?.users.length === 0 && <EmptyState title="Sem resultados" text="Nenhum utilizador corresponde à pesquisa." />}
      {data && data.users.length > 0 && (
        <div className="overflow-x-auto rounded-xl2 border border-rose-soft/40 bg-white shadow-soft"><table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-blush/60 text-ink-soft"><tr>{['Nome', 'Email', 'Papel', 'Estado', 'Projetos', 'Pagamentos', 'Desde', ''].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>{data.users.map((u) => (
            <tr key={u.id} className="border-t border-rose-soft/30"><td className="px-4 py-3">{u.name}</td><td className="px-4 py-3">{u.email}</td><td className="px-4 py-3">{u.role}</td>
              <td className="px-4 py-3"><StatusBadge status={u.status} label={u.status === 'ACTIVE' ? 'Ativo' : 'Bloqueado'} /></td><td className="px-4 py-3">{u.projects}</td><td className="px-4 py-3">{u.payments}</td><td className="px-4 py-3">{formatDate(u.createdAt)}</td>
              <td className="space-x-2 px-4 py-3 text-right"><button className="text-rose-deep underline" onClick={() => setOpen(open === u.id ? null : u.id)}>Histórico</button>{u.role !== 'ADMIN' && <button className="text-ruby underline" onClick={() => void toggle(u)}>{u.status === 'ACTIVE' ? 'Bloquear' : 'Desbloquear'}</button>}</td></tr>))}</tbody></table></div>
      )}
      {open && detail.data && (
        <div className="card space-y-3 text-sm"><h3 className="text-xl">{detail.data.user.name}</h3>
          <p><strong>Projetos:</strong> {detail.data.projects.map((p) => `${p.title} (${p.status})`).join('; ') || '—'}</p>
          <p><strong>Pagamentos:</strong> {detail.data.payments.map((p) => `${p.reference} ${p.status} ${p.amountKz} Kz`).join('; ') || '—'}</p>
          <p><strong>Ações de administração:</strong> {detail.data.history.map((h) => `${h.action} (${formatDate(h.createdAt)})`).join('; ') || '—'}</p></div>
      )}
    </div>
  );
}
