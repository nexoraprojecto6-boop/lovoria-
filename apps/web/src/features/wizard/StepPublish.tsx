'use client';
import { useEffect, useState } from 'react';
import { PAYMENT_STATUS_LABELS, formatKz, type PaymentStatus } from '@lovoria/shared';
import { api, ApiError } from '@/lib/api';
import { errMsg, formatDate } from '@/lib/utils';
import { ErrorBox, StatusBadge } from '@/components/ui/misc';
import { ConfirmDialog } from '@/components/ui/Confirm';
import { useToast } from '@/components/ui/Toast';
import type { StepProps } from './types';
import { HeartMark } from '@/components/experience/ornaments';
import { PaymentPanel } from '@/components/pay/PaymentPanel';

interface Checkout { payment: { id: string; reference: string; status: PaymentStatus; planName: string; listPriceKz: number; discountKz: number; amountKz: number }; charge: { instructions: string } | null }
interface Pay { id: string; reference: string; status: PaymentStatus; planCode: string; amountKz: number; createdAt: string }

export function StepPublish({ project, plans, reload, setProject, back }: StepProps) {
  const toast = useToast();
  const paid = project.status === 'PAID' || project.status === 'PUBLISHED';
  const [plan, setPlan] = useState(project.planCode); const [coupon, setCoupon] = useState('');
  const [checkout, setCheckout] = useState<Checkout | null>(null); const [payments, setPayments] = useState<Pay[]>([]);
  const [busy, setBusy] = useState(false); const [error, setError] = useState<{ message: string; details?: string[] } | null>(null);
  const [passcode, setPasscode] = useState(''); const [days, setDays] = useState(365);
  const [published, setPublished] = useState<{ url: string; slug: string } | null>(project.gift?.status === 'ACTIVE' ? { slug: project.gift.slug, url: `${typeof window !== 'undefined' ? window.location.origin : ''}/g/${project.gift.slug}` } : null);
  const [confirmUn, setConfirmUn] = useState(false); const [changePlan, setChangePlan] = useState(false);
  useEffect(() => { if (project.gift?.status === 'ACTIVE') setPublished({ slug: project.gift.slug, url: `${window.location.origin}/g/${project.gift.slug}` }); }, [project.gift]);
  const activePay = payments.find((p) => p.status === 'PENDING' || p.status === 'SUBMITTED');
  const activePayId = checkout?.payment.status === 'PENDING' ? checkout.payment.id : activePay?.id;

  useEffect(() => { api<{ payments: Pay[] }>(`/projects/${project.id}/payments`).then((r) => setPayments(r.payments)).catch(() => undefined); }, [project.id, project.status]);

  const fail = (e: unknown) => { const d = e instanceof ApiError && Array.isArray(e.details) ? (e.details as { message: string }[]).map((x) => x.message) : undefined; setError({ message: errMsg(e), details: d }); };

  const startCheckout = async () => {
    setError(null); setBusy(true);
    try {
      const r = await api<Checkout>(`/projects/${project.id}/checkout`, { body: { planCode: plan, couponCode: coupon || undefined } });
      setCheckout(r); setChangePlan(false); setPayments((x) => [{ id: r.payment.id, reference: r.payment.reference, status: r.payment.status, planCode: plan, amountKz: r.payment.amountKz, createdAt: new Date().toISOString() }, ...x.filter((y) => y.status !== 'PENDING')]); await reload();
      toast(r.payment.status === 'CONFIRMED' ? 'success' : 'info', r.payment.status === 'CONFIRMED' ? 'Total de 0 Kz: pedido concluído.' : 'Pedido criado. Siga as instruções de pagamento.');
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const check = async () => { await reload(); toast('info', 'Estado atualizado.'); };
  const publish = async () => {
    setError(null); setBusy(true);
    try {
      const r = await api<{ slug: string; url: string }>(`/projects/${project.id}/publish`, { body: { passcode: passcode || undefined, expiresInDays: days } });
      setPublished({ slug: r.slug, url: `${window.location.origin}/g/${r.slug}` }); await reload(); toast('success', 'Presente publicado.');
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const unpublish = async () => { try { await api(`/projects/${project.id}/unpublish`, { method: 'POST', body: {} }); setPublished(null); await reload(); toast('success', 'Presente despublicado.'); } catch (e) { toast('error', errMsg(e)); } setConfirmUn(false); };

  void setProject;
  return (
    <div className="space-y-6">
      {error && <ErrorBox message={[error.message, ...(error.details ?? [])].join(' — ')} />}

      {!paid && (!activePayId || changePlan) && (
        <section className="card space-y-5">
          <div><h2 className="text-2xl">Escolha o plano</h2><p className="text-sm text-ink-soft">Pagamento único por Multicaixa Express ou KWiK. O link só é libertado depois de a nossa equipa confirmar o pagamento.</p></div>
          <div className="grid gap-4 md:grid-cols-3">
            {plans.map((p) => (
              <label key={p.code} className={`cursor-pointer rounded-xl2 border p-5 transition ${plan === p.code ? 'border-rose-deep bg-blush/50 shadow-soft' : 'border-rose-soft/60 bg-white'}`}>
                <input type="radio" name="plan" className="sr-only" checked={plan === p.code} onChange={() => setPlan(p.code)} />
                <span className="font-display text-xl">{p.name}</span><span className="block font-display text-2xl text-rose-deep">{formatKz(p.priceKz)}</span>
                <ul className="mt-3 space-y-1 text-xs text-ink-soft">{p.features.map((f) => <li key={f} className="flex items-center gap-1.5"><HeartMark className="h-3 w-3 text-rose-deep" />{f}</li>)}</ul>
              </label>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-3"><label className="block"><span className="label">Cupão (opcional)</span><input className="input w-56 uppercase" value={coupon} onChange={(e) => setCoupon(e.target.value)} maxLength={40} /></label>
            <button className="btn-primary" disabled={busy} onClick={() => void startCheckout()}>{busy ? 'A criar pedido…' : 'Criar pedido de pagamento'}</button></div>
        </section>
      )}

      {!paid && activePayId && !changePlan && (
        <>
          <PaymentPanel key={activePayId} paymentId={activePayId} onConfirmed={() => { void reload(); }} />
          {activePay?.status !== 'SUBMITTED' && checkout?.payment.status !== 'SUBMITTED' && <div className="text-center"><button className="text-sm text-rose-deep underline" onClick={() => setChangePlan(true)}>Mudar de plano</button></div>}
        </>
      )}

      {paid && (
        <section className="card space-y-5">
          <div><h2 className="text-2xl">{published ? 'O seu presente está publicado' : 'Pagamento confirmado'}</h2><p className="text-sm text-ink-soft">{published ? 'Partilhe o link com quem vai receber o presente.' : 'Está pronto para publicar.'}</p></div>
          {published ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 rounded-xl bg-blush/60 p-4"><code className="min-w-0 flex-1 break-all text-sm">{published.url}</code>
                <button className="btn-primary !min-h-[38px] !py-1.5" onClick={() => navigator.clipboard.writeText(published.url).then(() => toast('success', 'Link copiado.'))}>Copiar link</button>
                <a className="btn-ghost !min-h-[38px] !py-1.5" href={published.url} target="_blank" rel="noreferrer">Abrir</a></div>
              <p className="text-sm text-ink-soft">Depois de alterar o projeto, publique novamente para atualizar o presente. {project.gift?.expiresAt && <>Expira em {formatDate(project.gift.expiresAt)}.</>}</p>
              <div className="flex flex-wrap gap-3"><button className="btn-soft" disabled={busy} onClick={() => void publish()}>Atualizar presente publicado</button><button className="btn-danger" onClick={() => setConfirmUn(true)}>Despublicar</button></div>
            </div>
          ) : (
            <div className="space-y-4">
              <label className="block max-w-xs"><span className="label">Validade do link (dias)</span><input className="input" type="number" min={1} max={3650} value={days} onChange={(e) => setDays(Math.max(1, Number(e.target.value) || 1))} /></label>
              {project.planCode === 'EXCLUSIVE' && <label className="block max-w-xs"><span className="label">Código de acesso (opcional)</span><input className="input" value={passcode} minLength={4} maxLength={32} onChange={(e) => setPasscode(e.target.value)} autoComplete="off" /><span className="hint">Quem abrir o link terá de introduzir este código.</span></label>}
              <button className="btn-primary" disabled={busy} onClick={() => void publish()}>{busy ? 'A publicar…' : 'Publicar presente'}</button>
            </div>
          )}
        </section>
      )}

      {payments.length > 0 && (
        <section className="card"><h3 className="mb-3 text-xl">Pagamentos deste presente</h3>
          <ul className="divide-y divide-rose-soft/30 text-sm">{payments.map((p) => <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span className="font-mono text-xs">{p.reference}</span><span>{p.planCode} · {formatKz(p.amountKz)}</span><StatusBadge status={p.status} label={PAYMENT_STATUS_LABELS[p.status]} /></li>)}</ul></section>
      )}
      <div className="flex justify-start"><button className="btn-ghost" onClick={back}>Voltar à pré-visualização</button></div>
      <ConfirmDialog open={confirmUn} title="Despublicar este presente?" message="O link deixa de funcionar até voltar a publicar. Os seus ficheiros e o pagamento mantêm-se." confirmLabel="Despublicar" danger onCancel={() => setConfirmUn(false)} onConfirm={() => void unpublish()} />
    </div>
  );
}
