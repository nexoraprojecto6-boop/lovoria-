'use client';
import { formatKz } from '@lovoria/shared';
import { ErrorBox, Skeleton } from '@/components/ui/misc';
import { useApi } from './hooks';

interface Stats { users: number; projects: number; published: number; drafts: number; payments: { confirmed: number; pending: number }; revenueKz: number; ai: { total: number; last30Days: number; byMode: Record<string, number> }; openReports: number }

export function Overview() {
  const { data, error } = useApi<Stats>('/admin/stats');
  if (error) return <ErrorBox message={error} />;
  if (!data) return <div className="grid gap-4 sm:grid-cols-3"><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /></div>;
  const cards: [string, string | number, string?][] = [
    ['Utilizadores', data.users], ['Presentes criados', data.projects], ['Publicados', data.published], ['Em rascunho', data.drafts],
    ['Receita confirmada', formatKz(data.revenueKz)], ['Pagamentos confirmados', data.payments.confirmed], ['Pagamentos pendentes', data.payments.pending, data.payments.pending ? 'Aguardam confirmação' : undefined],
    ['Utilização de IA (30 dias)', data.ai.last30Days, `${data.ai.total} no total · ${Object.entries(data.ai.byMode).map(([k, v]) => `${k}: ${v}`).join(', ') || 'sem uso'}`], ['Denúncias abertas', data.openReports],
  ];
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{cards.map(([l, v, h]) => <div key={l} className="card"><p className="text-sm text-ink-soft">{l}</p><p className="mt-1 font-display text-3xl text-rose-deep">{v}</p>{h && <p className="mt-1 text-xs text-ink-soft">{h}</p>}</div>)}</div>;
}
