'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import type { Experience } from '@lovoria/shared';
import { API_URL, ApiError } from '@/lib/api';
import { ExperienceRenderer, type MediaMap } from '@/components/experience/ExperienceRenderer';
import { Logo } from '@/components/Logo';
import { EnvelopeIcon } from '@/components/experience/ornaments';

type State = { s: 'loading' } | { s: 'ready'; exp: Experience; media: MediaMap } | { s: 'locked' } | { s: 'gone'; text: string } | { s: 'error'; text: string };

async function fetchGift(slug: string, access?: string) {
  const res = await fetch(`${API_URL}/g/${encodeURIComponent(slug)}`, { headers: access ? { 'X-Gift-Access': access } : {}, cache: 'no-store' });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

export function GiftView({ slug }: { slug: string }) {
  const [state, setState] = useState<State>({ s: 'loading' });
  const [code, setCode] = useState(''); const [codeErr, setCodeErr] = useState(''); const [reporting, setReporting] = useState(false);
  const key = `lov-access-${slug}`;

  const load = useCallback(async (access?: string) => {
    try {
      const { res, data } = await fetchGift(slug, access);
      if (res.ok) setState({ s: 'ready', exp: data.experience, media: data.media });
      else if (res.status === 401 && data.locked) setState({ s: 'locked' });
      else if (res.status === 410) setState({ s: 'gone', text: 'Este presente expirou.' });
      else if (res.status === 404) setState({ s: 'gone', text: 'Este presente não existe ou já não está disponível.' });
      else setState({ s: 'error', text: data?.error?.message ?? 'Não foi possível abrir o presente.' });
    } catch { setState({ s: 'error', text: 'Sem ligação. Verifique a internet e tente novamente.' }); }
  }, [slug]);

  useEffect(() => { void load(sessionStorage.getItem(key) ?? undefined); }, [load, key]);

  if (state.s === 'loading') return <div className="grid min-h-[100svh] place-items-center bg-blush text-rose-deep" role="status"><span className="font-display text-xl">A preparar o seu presente…</span></div>;
  if (state.s === 'gone' || state.s === 'error') return (
    <div className="grid min-h-[100svh] place-items-center bg-blush px-6 text-center"><div><Logo /><p className="mt-8 font-display text-2xl">{state.text}</p>{state.s === 'error' && <button className="btn-primary mt-6" onClick={() => { setState({ s: 'loading' }); void load(); }}>Tentar novamente</button>}</div></div>
  );
  if (state.s === 'locked') return (
    <div className="grid min-h-[100svh] place-items-center bg-blush px-6">
      <form className="card w-full max-w-sm text-center" onSubmit={async (e) => {
        e.preventDefault(); setCodeErr('');
        const res = await fetch(`${API_URL}/g/${encodeURIComponent(slug)}/unlock`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passcode: code }) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) return setCodeErr(data?.error?.message ?? 'Código incorreto.');
        sessionStorage.setItem(key, data.accessToken); setState({ s: 'loading' }); void load(data.accessToken);
      }}>
        <EnvelopeIcon className="mx-auto h-10 w-14 text-rose-deep" />
        <h1 className="mt-2 text-2xl">Este presente tem um código</h1>
        <p className="mt-1 text-sm text-ink-soft">Peça o código a quem lhe enviou o presente.</p>
        <input className="input mt-5 text-center tracking-widest" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Código do presente" autoComplete="off" />
        {codeErr && <p className="field-error" role="alert">{codeErr}</p>}
        <button className="btn-primary mt-4 w-full" disabled={!code}>Abrir presente</button>
      </form>
    </div>
  );
  return (
    <>
      <ExperienceRenderer experience={state.exp} media={state.media} />
      <div className="bg-white/90 py-3 text-center text-xs text-ink-soft">
        {reporting ? <ReportBox slug={slug} onDone={() => setReporting(false)} /> : <button className="underline" onClick={() => setReporting(true)}>Denunciar este presente</button>} · <Link href="/" className="underline">Criar o meu presente</Link>
      </div>
    </>
  );
}

function ReportBox({ slug, onDone }: { slug: string; onDone: () => void }) {
  const [reason, setReason] = useState('abuse'); const [sent, setSent] = useState(false);
  if (sent) return <span role="status">Obrigado. A nossa equipa vai analisar.</span>;
  return (
    <span className="inline-flex flex-wrap items-center justify-center gap-2">
      <select className="rounded-lg border border-rose-soft px-2 py-1" value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Motivo">
        <option value="abuse">Conteúdo abusivo</option><option value="privacy">Violação de privacidade</option><option value="copyright">Direitos de autor</option><option value="other">Outro</option>
      </select>
      <button className="btn-soft !min-h-[34px] !px-4 !py-1" onClick={async () => { try { await fetch(`${API_URL}/g/${encodeURIComponent(slug)}/report`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason }) }); setSent(true); } catch { onDone(); } }}>Enviar denúncia</button>
      <button className="underline" onClick={onDone}>Cancelar</button>
    </span>
  );
}
void ApiError;
