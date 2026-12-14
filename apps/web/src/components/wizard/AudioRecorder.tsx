'use client';
import { useEffect, useRef, useState } from 'react';
import '@/styles/app-fx.css';

const MAX_SECONDS = 300;
const pick = () => (typeof MediaRecorder === 'undefined' ? '' : ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find((m) => MediaRecorder.isTypeSupported(m)) ?? '');

/** Gravação de voz no próprio navegador (microfone). Devolve um ficheiro pronto a enviar como áudio. */
export function AudioRecorder({ onUse, disabledReason }: { onUse: (file: File) => Promise<void> | void; disabledReason?: string }) {
  const [state, setState] = useState<'idle' | 'recording' | 'review'>('idle');
  const [secs, setSecs] = useState(0);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [levels, setLevels] = useState<number[]>(Array(18).fill(4));
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const raf = useRef<number | undefined>(undefined);
  const blob = useRef<Blob | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);

  const cleanup = () => { clearInterval(timer.current); if (raf.current) cancelAnimationFrame(raf.current); stream.current?.getTracks().forEach((t) => t.stop()); void ctxRef.current?.close().catch(() => undefined); ctxRef.current = null; };
  useEffect(() => () => { cleanup(); if (url) URL.revokeObjectURL(url); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const start = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return setError('Este navegador não permite gravar áudio. Envie um ficheiro de áudio em vez disso.');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      stream.current = s;
      const mime = pick();
      const r = new MediaRecorder(s, mime ? { mimeType: mime } : undefined);
      chunks.current = []; rec.current = r;
      r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      r.onstop = () => {
        const b = new Blob(chunks.current, { type: r.mimeType || mime || 'audio/webm' });
        blob.current = b; if (url) URL.revokeObjectURL(url);
        setUrl(URL.createObjectURL(b)); setState('review'); cleanup();
      };
      r.start(250);
      // medidor de nível (barras animadas)
      const ctx = new AudioContext(); ctxRef.current = ctx;
      const an = ctx.createAnalyser(); an.fftSize = 64; ctx.createMediaStreamSource(s).connect(an);
      const data = new Uint8Array(an.frequencyBinCount);
      const tick = () => { an.getByteFrequencyData(data); setLevels(Array.from({ length: 18 }, (_, i) => 4 + ((data[i + 1] ?? 0) / 255) * 36)); raf.current = requestAnimationFrame(tick); };
      tick();
      setSecs(0); setState('recording');
      timer.current = setInterval(() => setSecs((v) => { if (v + 1 >= MAX_SECONDS) { stop(); } return v + 1; }), 1000);
    } catch { setError('Não foi possível usar o microfone. Permita o acesso nas definições do navegador.'); cleanup(); }
  };
  const stop = () => { if (rec.current && rec.current.state !== 'inactive') rec.current.stop(); };
  const again = () => { if (url) URL.revokeObjectURL(url); setUrl(null); blob.current = null; setState('idle'); setSecs(0); };
  const use = async () => {
    if (!blob.current) return;
    const type = blob.current.type.split(';')[0] || 'audio/webm';
    const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
    setBusy(true);
    try { await onUse(new File([blob.current], `gravacao-de-voz.${ext}`, { type })); again(); } finally { setBusy(false); }
  };
  const mm = String(Math.floor(secs / 60)).padStart(2, '0'), ss = String(secs % 60).padStart(2, '0');

  if (disabledReason) return <p className="rounded-xl bg-gold-soft/40 px-4 py-3 text-sm">{disabledReason}</p>;
  return (
    <div className="rounded-2xl border border-rose-soft/60 bg-ivory p-4">
      {state === 'idle' && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn-primary" onClick={() => void start()}>
            <svg viewBox="0 0 24 24" className="mr-2 h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>Gravar mensagem de voz
          </button>
          <span className="text-sm text-ink-soft">Até 5 minutos. A pessoa ouve a sua voz no presente.</span>
        </div>
      )}
      {state === 'recording' && (
        <div className="flex flex-wrap items-center gap-4" role="status" aria-live="polite">
          <span className="lov-rec-dot inline-block h-3 w-3 rounded-full bg-[#ff3b3b]" /><span className="font-mono text-lg tabular-nums">{mm}:{ss}</span>
          <div className="flex h-10 items-center gap-[3px]" aria-hidden="true">{levels.map((h, i) => <i key={i} className="block w-[3px] rounded-full bg-rose-deep transition-[height] duration-75" style={{ height: h }} />)}</div>
          <button type="button" className="btn-danger" onClick={stop}>Parar</button>
        </div>
      )}
      {state === 'review' && url && (
        <div className="space-y-3">
          <audio src={url} controls className="w-full" />
          <div className="flex flex-wrap gap-2"><button type="button" className="btn-primary" disabled={busy} onClick={() => void use()}>{busy ? 'A enviar…' : 'Usar esta gravação'}</button><button type="button" className="btn-ghost" onClick={again} disabled={busy}>Gravar de novo</button></div>
        </div>
      )}
      {error && <p className="mt-2 text-sm text-ruby" role="alert">{error}</p>}
    </div>
  );
}
