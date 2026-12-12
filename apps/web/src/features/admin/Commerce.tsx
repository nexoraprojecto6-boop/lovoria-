'use client';
import { useState } from 'react';
import { PAYMENT_STATUS_LABELS, formatKz, type PaymentStatus } from '@lovoria/shared';
import { api } from '@/lib/api';
import { errMsg, formatDate } from '@/lib/utils';
import { ConfirmDialog } from '@/components/ui/Confirm';
import { ErrorBox, Field, Skeleton, StatusBadge } from '@/components/ui/misc';
import { useToast } from '@/components/ui/Toast';
import { useApi } from './hooks';

interface Plan { code: string; name: string; priceKz: number; tagline: string; features: string[]; limits: { photos: number; videos: number; audios: number }; active: boolean }
interface Coupon { id: string; code: string; percentOff: number | null; amountOffKz: number | null; redeemed: number; maxRedemptions: number | null; active: boolean; expiresAt: string | null }
interface Pay { id: string; reference: string; status: PaymentStatus; provider: string; planCode: string; amountKz: number; discountKz: number; createdAt: string; user: { email: string }; project: { title: string } | null }

export function Commerce() {
  const toast = useToast();
  const plans = useApi<{ plans: Plan[] }>('/admin/plans'); const coupons = useApi<{ coupons: Coupon[] }>('/admin/coupons');
  const [pf, setPf] = useState(''); const pays = useApi<{ payments: Pay[] }>(`/admin/payments${pf ? `?status=${pf}` : ''}`);
  const [draft, setDraft] = useState<Record<string, Plan>>({}); const [nc, setNc] = useState({ code: '', kind: 'percent', value: 10, max: '' });
  const [act, setAct] = useState<{ p: Pay; kind: 'confirm' | 'refund' | 'fail' } | null>(null);
  const run = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast('success', ok); await Promise.all([plans.reload(), coupons.reload(), pays.reload()]); } catch (e) { toast('error', errMsg(e)); } };
  const cur = (p: Plan) => draft[p.code] ?? p;

  return (
    <div className="space-y-10">
      <section className="space-y-3"><h2 className="text-2xl">Planos e preços</h2>
        {plans.error && <ErrorBox message={plans.error} />}{!plans.data && <Skeleton className="h-40" />}
        <div className="grid gap-4 md:grid-cols-3">{plans.data?.plans.map((p) => { const d = cur(p); const set = (x: Partial<Plan>) => setDraft((s) => ({ ...s, [p.code]: { ...d, ...x } })); return (
          <div key={p.code} className="card space-y-3"><h3 className="text-xl">{p.code}</h3>
            <Field label="Nome"><input className="input" value={d.name} onChange={(e) => set({ name: e.target.value })} /></Field>
            <Field label="Preço (Kz)"><input className="input" type="number" min={0} value={d.priceKz} onChange={(e) => set({ priceKz: Number(e.target.value) })} /></Field>
            <div className="grid grid-cols-3 gap-2">{(['photos', 'videos', 'audios'] as const).map((k) => <Field key={k} label={{ photos: 'Fotos', videos: 'Vídeos', audios: 'Áudios' }[k]}><input className="input" type="number" min={0} value={d.limits[k]} onChange={(e) => set({ limits: { ...d.limits, [k]: Number(e.target.value) } })} /></Field>)}</div>
            <Field label="Recursos (um por linha)"><textarea className="input text-sm" rows={4} value={d.features.join('\n')} onChange={(e) => set({ features: e.target.value.split('\n').filter(Boolean) })} /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-rose-deep" checked={d.active} onChange={(e) => set({ active: e.target.checked })} />Plano ativo</label>
            <button className="btn-primary w-full" onClick={() => void run(() => api(`/admin/plans/${p.code}`, { method: 'PUT', body: { name: d.name, priceKz: d.priceKz, tagline: d.tagline, features: d.features, limits: d.limits, active: d.active } }), 'Plano guardado.')}>Guardar</button></div>); })}</div></section>

      <section className="space-y-3"><h2 className="text-2xl">Cupões</h2>
        <form className="card flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); void run(() => api('/admin/coupons', { body: { code: nc.code, ...(nc.kind === 'percent' ? { percentOff: nc.value } : { amountOffKz: nc.value }), maxRedemptions: nc.max ? Number(nc.max) : null } }), 'Cupão criado.'); }}>
          <Field label="Código"><input className="input w-44 uppercase" value={nc.code} onChange={(e) => setNc({ ...nc, code: e.target.value })} required minLength={3} /></Field>
          <Field label="Tipo"><select className="input" value={nc.kind} onChange={(e) => setNc({ ...nc, kind: e.target.value })}><option value="percent">Percentagem</option><option value="amount">Valor fixo (Kz)</option></select></Field>
          <Field label="Valor"><input className="input w-28" type="number" min={1} max={nc.kind === 'percent' ? 100 : undefined} value={nc.value} onChange={(e) => setNc({ ...nc, value: Number(e.target.value) })} /></Field>
          <Field label="Máx. usos"><input className="input w-28" type="number" min={1} value={nc.max} onChange={(e) => setNc({ ...nc, max: e.target.value })} /></Field>
          <button className="btn-primary">Criar cupão</button></form>
        <ul className="divide-y divide-rose-soft/30 rounded-xl2 border border-rose-soft/40 bg-white text-sm shadow-soft">{coupons.data?.coupons.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"><span className="font-mono">{c.code}</span><span>{c.percentOff ? `${c.percentOff}%` : formatKz(c.amountOffKz ?? 0)}</span><span className="text-ink-soft">{c.redeemed}/{c.maxRedemptions ?? '∞'} usos{c.expiresAt && ` · até ${formatDate(c.expiresAt)}`}</span>
            <button className="text-rose-deep underline" onClick={() => void run(() => api(`/admin/coupons/${c.id}`, { method: 'PATCH', body: { active: !c.active } }), c.active ? 'Cupão desativado.' : 'Cupão ativado.')}>{c.active ? 'Desativar' : 'Ativar'}</button></li>))}</ul></section>

      <section className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl">Pagamentos e transações</h2>
        <select className="input w-52" value={pf} onChange={(e) => setPf(e.target.value)} aria-label="Filtrar por estado"><option value="">Todos</option>{(Object.keys(PAYMENT_STATUS_LABELS) as PaymentStatus[]).map((s) => <option key={s} value={s}>{PAYMENT_STATUS_LABELS[s]}</option>)}</select></div>
        <div className="overflow-x-auto rounded-xl2 border border-rose-soft/40 bg-white shadow-soft"><table className="w-full min-w-[820px] text-left text-sm"><thead className="bg-blush/60 text-ink-soft"><tr>{['Referência', 'Cliente', 'Presente', 'Plano', 'Valor', 'Fornecedor', 'Estado', 'Data', ''].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>{pays.data?.payments.map((p) => (<tr key={p.id} className="border-t border-rose-soft/30"><td className="px-4 py-3 font-mono text-xs">{p.reference}</td><td className="px-4 py-3">{p.user.email}</td><td className="px-4 py-3">{p.project?.title ?? '—'}</td><td className="px-4 py-3">{p.planCode}</td><td className="px-4 py-3">{formatKz(p.amountKz)}</td><td className="px-4 py-3">{p.provider}</td><td className="px-4 py-3"><StatusBadge status={p.status} label={PAYMENT_STATUS_LABELS[p.status]} /></td><td className="px-4 py-3">{formatDate(p.createdAt)}</td>
            <td className="space-x-2 whitespace-nowrap px-4 py-3 text-right">{p.status === 'PENDING' && p.provider === 'manual' && <button className="text-rose-deep underline" onClick={() => setAct({ p, kind: 'confirm' })}>Confirmar</button>}{p.status === 'PENDING' && <button className="text-ruby underline" onClick={() => setAct({ p, kind: 'fail' })}>Marcar falhado</button>}{p.status === 'CONFIRMED' && <button className="text-ruby underline" onClick={() => setAct({ p, kind: 'refund' })}>Reembolsar</button>}</td></tr>))}</tbody></table></div></section>

      <ConfirmDialog open={!!act} title={act?.kind === 'confirm' ? 'Confirmar pagamento?' : act?.kind === 'refund' ? 'Registar reembolso?' : 'Marcar como falhado?'}
        message={act?.kind === 'confirm' ? `Confirme apenas se já recebeu ${formatKz(act.p.amountKz)} com a referência ${act.p.reference}. A ação fica registada.` : act?.kind === 'refund' ? 'O presente será despublicado. A devolução do dinheiro é feita fora da plataforma.' : 'O pedido deixa de poder ser confirmado.'}
        confirmLabel="Confirmar" danger={act?.kind !== 'confirm'} onCancel={() => setAct(null)} onConfirm={() => { const a = act!; setAct(null); void run(() => api(`/admin/payments/${a.p.id}/${a.kind}`, { method: 'POST', body: {} }), 'Pagamento atualizado.'); }} />
    </div>
  );
}
