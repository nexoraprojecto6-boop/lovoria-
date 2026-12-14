'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { formatKz } from '@lovoria/shared';
import { api, uploadProof } from '@/lib/api';
import { errMsg } from '@/lib/utils';
import { ErrorBox } from '@/components/ui/misc';
import { useToast } from '@/components/ui/Toast';
import '@/styles/app-fx.css';
import { PayMethods } from './PayMethods';
import { ProofScanner } from './ProofScanner';

interface PaymentState { id: string; reference: string; status: 'PENDING' | 'SUBMITTED' | 'CONFIRMED' | 'FAILED' | 'CANCELLED' | 'REFUNDED'; amountKz: number; method: string | null; txId: string | null; attempts: number; rejectedReason: string | null; proofUrl: string | null }
interface Resp { payment: PaymentState; gift: { slug: string; url: string } | null }

/**
 * Pagamento por referência/entidade (Multicaixa Express) ou IBAN (KWiK) com comprovativo.
 * 1) cliente paga e envia a fotografia + ID da transação; 2) o laser varre a imagem enquanto o administrador verifica;
 * 3) quando o administrador confirma, o link do presente é libertado.
 */
export function PaymentPanel({ paymentId, onConfirmed }: { paymentId: string; onConfirmed: () => void }) {
  const toast = useToast();
  const [data, setData] = useState<Resp | null>(null);
  const [error, setError] = useState('');
  const [method, setMethod] = useState<'MULTICAIXA' | 'KWIK'>('MULTICAIXA');
  const [txId, setTxId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const notified = useRef(false);

  const load = useCallback(async () => {
    try { const r = await api<Resp>(`/payments/${paymentId}`); setData(r); return r; } catch (e) { setError(errMsg(e)); return null; }
  }, [paymentId]);

  useEffect(() => { void load(); }, [load]);
  // Enquanto aguarda o administrador, consulta o estado a cada 4 segundos.
  useEffect(() => {
    if (!data || (data.payment.status !== 'SUBMITTED' && !(data.payment.status === 'CONFIRMED' && !data.gift))) return;
    const t = setInterval(() => void load(), 4000);
    return () => clearInterval(t);
  }, [data, load]);
  useEffect(() => { if (data?.payment.status === 'CONFIRMED' && !notified.current) { notified.current = true; onConfirmed(); } }, [data, onConfirmed]);
  useEffect(() => { if (!file) { setPreview(null); return; } const u = URL.createObjectURL(file); setPreview(u); return () => URL.revokeObjectURL(u); }, [file]);

  if (error && !data) return <ErrorBox message={error} />;
  if (!data) return <div className="h-48 animate-pulse rounded-3xl bg-blush" aria-hidden="true" />;
  const p = data.payment;

  const send = async () => {
    if (!file) return setError('Escolha a fotografia do comprovativo.');
    if (!txId.trim()) return setError('Escreva o ID da transação que aparece no comprovativo.');
    setError(''); setProgress(0);
    try { await uploadProof(p.id, { file, txId: txId.trim(), method }, setProgress); toast('success', 'Comprovativo enviado. Estamos a verificar.'); await load(); }
    catch (e) { setError(errMsg(e)); } finally { setProgress(null); }
  };

  if (p.status === 'CONFIRMED') {
    return (
      <section className="card space-y-4 text-center" aria-live="polite">
        {preview && <ProofScanner src={preview} state="confirmed" />}
        <h3 className="text-2xl">Pagamento confirmado</h3>
        <p className="text-sm text-ink-soft">{data.gift ? 'O link do seu presente já está disponível.' : 'A gerar o link do seu presente…'}</p>
      </section>
    );
  }

  if (p.status === 'SUBMITTED') {
    return (
      <section className="card space-y-4" aria-live="polite">
        <h3 className="text-xl">A verificar o seu pagamento</h3>
        <p className="text-sm text-ink-soft">Recebemos o comprovativo com o ID <strong className="font-mono">{p.txId}</strong> no valor de <strong>{formatKz(p.amountKz)}</strong>. Quando for confirmado, o link do presente aparece aqui e é enviado para o seu email.</p>
        {(preview ?? p.proofUrl) && <ProofScanner src={(preview ?? p.proofUrl)!} state="scanning" />}
        <p className="text-center text-xs text-ink-soft">Pode fechar esta página: a verificação continua e o link chega ao seu email.</p>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      <section className="card space-y-4">
        <div>
          <h3 className="text-xl">Pagar {formatKz(p.amountKz)}</h3>
          <p className="text-sm text-ink-soft">Pague por <strong>Multicaixa Express</strong> (entidade e referência) ou por transferência para o <strong>IBAN KWiK</strong>. Indique o código <strong className="font-mono">{p.reference}</strong> na descrição, se houver campo.</p>
        </div>
        <PayMethods />
      </section>

      <section className="card space-y-4">
        <div><h3 className="text-xl">Enviar o comprovativo</h3><p className="text-sm text-ink-soft">Depois de pagar, tire uma fotografia ou captura de ecrã do comprovativo e escreva o ID da transação.</p></div>
        {p.rejectedReason && <ErrorBox message={`O comprovativo anterior foi recusado: ${p.rejectedReason}. Pode enviar outro (${Math.max(0, 3 - p.attempts)} tentativa(s) restante(s)).`} />}
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Como pagou">
          {([['MULTICAIXA', 'Multicaixa Express'], ['KWIK', 'KWiK (IBAN)']] as const).map(([v, l]) => (
            <button key={v} type="button" role="radio" aria-checked={method === v} onClick={() => setMethod(v)} className={`rounded-full border px-4 py-2 text-sm ${method === v ? 'border-rose-deep bg-rose-deep text-white' : 'border-rose-soft bg-white'}`}>{l}</button>
          ))}
        </div>
        <label className="block"><span className="label">ID da transação</span>
          <input className="input font-mono uppercase" value={txId} onChange={(e) => setTxId(e.target.value)} maxLength={40} placeholder="Ex.: 7K2M9X4Q8D" autoComplete="off" />
          <span className="hint block">Tem de ser o mesmo que aparece no comprovativo. Cada ID só pode ser usado uma vez.</span></label>
        <div>
          <span className="label">Fotografia do comprovativo</span>
          <input id="proof-input" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          {!preview ? (
            <label htmlFor="proof-input" className="mt-1 grid cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-rose-soft bg-ivory px-4 py-10 text-center transition hover:bg-blush focus-within:outline">
              <span className="font-display text-lg">Escolher a fotografia</span><span className="text-sm text-ink-soft">JPG, PNG ou WebP</span>
            </label>
          ) : (
            <div className="mt-2 space-y-3"><ProofScanner src={preview} state="idle" /><label htmlFor="proof-input" className="btn-ghost mx-auto flex w-fit cursor-pointer">Trocar fotografia</label></div>
          )}
        </div>
        {error && <ErrorBox message={error} />}
        {progress !== null && <div role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-blush"><div className="h-full bg-rose-deep transition-all" style={{ width: `${progress}%` }} /></div>}
        <button className="btn-primary w-full sm:w-auto" disabled={progress !== null || !file || !txId.trim()} onClick={() => void send()}>{progress !== null ? 'A enviar…' : 'Enviar comprovativo'}</button>
      </section>
    </div>
  );
}
