'use client';
import { useCallback, useEffect, useState } from 'react';
import { formatKz } from '@lovoria/shared';
import { api } from '@/lib/api';
import { errMsg, formatDate } from '@/lib/utils';
import { ErrorBox } from '@/components/ui/misc';
import { useToast } from '@/components/ui/Toast';

interface Sub { id: string; reference: string; amountKz: number; planCode: string; method: string | null; txId: string | null; attempts: number; submittedAt: string | null; proofUrl: string | null; user: { email: string; name: string }; project: { title: string } | null }

/**
 * Verificação de comprovativos. A confirmação exige: o valor do pedido digitado de novo e a confirmação de que o ID
 * existe no extrato. Ao confirmar, o link do presente é libertado automaticamente.
 */
export function PaymentReview({ onChanged }: { onChanged?: () => void }) {
  const toast = useToast();
  const [rows, setRows] = useState<Sub[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => api<{ payments: Sub[] }>('/admin/payments?status=SUBMITTED').then((r) => setRows(r.payments)).catch((e) => setError(errMsg(e))), []);
  useEffect(() => { void load(); const t = setInterval(() => void load(), 15000); return () => clearInterval(t); }, [load]);

  return (
    <section className="space-y-3" aria-label="Comprovativos por verificar">
      <h2 className="text-2xl">Comprovativos por verificar {rows && rows.length > 0 && <span className="badge bg-rose-deep text-white">{rows.length}</span>}</h2>
      {error && <ErrorBox message={error} />}
      {rows?.length === 0 && <p className="rounded-xl border border-dashed border-rose-soft bg-white/60 px-4 py-6 text-center text-sm text-ink-soft">Nenhum comprovativo à espera.</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        {rows?.map((p) => <Item key={p.id} p={p} onDone={() => { void load(); onChanged?.(); }} toast={toast} />)}
      </div>
    </section>
  );
}

function Item({ p, onDone, toast }: { p: Sub; onDone: () => void; toast: ReturnType<typeof useToast> }) {
  const [amount, setAmount] = useState(''); const [checked, setChecked] = useState(false); const [reason, setReason] = useState(''); const [busy, setBusy] = useState(false); const [rejecting, setRejecting] = useState(false);
  const match = Number(amount) === p.amountKz;
  const run = async (fn: () => Promise<unknown>, ok: string) => { setBusy(true); try { await fn(); toast('success', ok); onDone(); } catch (e) { toast('error', errMsg(e)); } finally { setBusy(false); } };
  return (
    <article className="card space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><p className="font-mono text-xs text-ink-soft">{p.reference}</p><p className="font-semibold">{p.user.name} · {p.user.email}</p><p className="text-sm text-ink-soft">{p.project?.title} · plano {p.planCode} · {p.method === 'KWIK' ? 'KWiK' : 'Multicaixa Express'}</p></div>
        <p className="font-display text-2xl text-rose-deep">{formatKz(p.amountKz)}</p>
      </div>
      {p.proofUrl && <a href={p.proofUrl} target="_blank" rel="noreferrer noopener"><img src={p.proofUrl} alt="Comprovativo" className="max-h-80 w-full rounded-xl border border-rose-soft/50 bg-white object-contain" /></a>}
      <p className="text-sm">ID da transação: <strong className="select-all font-mono">{p.txId}</strong> <span className="text-ink-soft">· tentativa {p.attempts}/3{p.submittedAt && ` · ${formatDate(p.submittedAt)}`}</span></p>
      {!rejecting ? (
        <div className="space-y-3 rounded-xl bg-blush/50 p-3">
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-rose-deep" checked={checked} onChange={(e) => setChecked(e.target.checked)} />Conferi no extrato: o ID existe e o valor foi creditado.</label>
          <label className="block text-sm"><span className="label">Digite o valor recebido (Kz)</span><input className="input max-w-[200px]" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} aria-invalid={!!amount && !match} />
            {amount && !match && <span className="field-error block">Não corresponde ao valor do pedido.</span>}</label>
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" disabled={busy || !checked || !match} onClick={() => void run(() => api(`/admin/payments/${p.id}/confirm`, { body: { amountKz: Number(amount), txIdChecked: true } }), 'Pagamento confirmado. Link do presente gerado.')}>Confirmar e libertar o link</button>
            <button className="btn-danger" disabled={busy} onClick={() => setRejecting(true)}>Rejeitar</button>
          </div>
        </div>
      ) : (
        <div className="space-y-3 rounded-xl bg-ruby/5 p-3">
          <label className="block text-sm"><span className="label">Motivo (o cliente vê esta mensagem)</span><input className="input" value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} placeholder="Ex.: o valor não corresponde / imagem ilegível" /></label>
          <div className="flex gap-2"><button className="btn-danger" disabled={busy || reason.trim().length < 3} onClick={() => void run(() => api(`/admin/payments/${p.id}/reject`, { body: { reason } }), 'Comprovativo rejeitado.')}>Rejeitar comprovativo</button><button className="btn-ghost" onClick={() => setRejecting(false)}>Voltar</button></div>
        </div>
      )}
    </article>
  );
}
