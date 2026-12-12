'use client';
import { useEffect, useState } from 'react';
import { PAYMENT_STATUS_LABELS, formatKz, type PaymentStatus } from '@lovoria/shared';
import { api } from '@/lib/api';
import { errMsg, formatDate } from '@/lib/utils';
import { RequireAuth } from '@/features/auth/AuthProvider';
import { EmptyState, ErrorBox, Skeleton, StatusBadge } from '@/components/ui/misc';
import { DashboardNav } from './DashboardHome';

interface P { id: string; reference: string; status: PaymentStatus; planCode: string; amountKz: number; discountKz: number; createdAt: string; project: { id: string; title: string } | null }

export function OrdersPage() {
  return <RequireAuth><Inner /></RequireAuth>;
}
function Inner() {
  const [rows, setRows] = useState<P[] | null>(null); const [error, setError] = useState('');
  useEffect(() => { api<{ payments: P[] }>('/payments').then((r) => setRows(r.payments)).catch((e) => setError(errMsg(e))); }, []);
  return (
    <div className="container-page py-12">
      <h1 className="mb-6 text-3xl">Encomendas</h1>
      <DashboardNav active="orders" />
      {error && <ErrorBox message={error} />}
      {!rows && !error && <Skeleton className="h-32" />}
      {rows?.length === 0 && <EmptyState title="Sem encomendas" text="Quando escolher um plano para um presente, o pedido aparece aqui." />}
      {rows && rows.length > 0 && (
        <div className="overflow-x-auto rounded-xl2 border border-rose-soft/40 bg-white shadow-soft">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-blush/60 text-ink-soft"><tr>{['Referência', 'Presente', 'Plano', 'Valor', 'Estado', 'Data'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>{rows.map((p) => (
              <tr key={p.id} className="border-t border-rose-soft/30">
                <td className="px-4 py-3 font-mono text-xs">{p.reference}</td><td className="px-4 py-3">{p.project?.title ?? '— (eliminado)'}</td><td className="px-4 py-3">{p.planCode}</td>
                <td className="px-4 py-3">{formatKz(p.amountKz)}{p.discountKz > 0 && <span className="block text-xs text-ink-soft">desconto {formatKz(p.discountKz)}</span>}</td>
                <td className="px-4 py-3"><StatusBadge status={p.status} label={PAYMENT_STATUS_LABELS[p.status]} /></td><td className="px-4 py-3">{formatDate(p.createdAt)}</td>
              </tr>))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
