'use client';
import { useState } from 'react';
import { truncateAtSentence, type AITask } from '@lovoria/shared';
import { api } from '@/lib/api';
import { errMsg } from '@/lib/utils';

const TONES = [['romantic', 'Romântico'], ['tender', 'Carinhoso'], ['funny', 'Divertido'], ['nostalgic', 'Nostálgico'], ['formal', 'Formal']] as const;
type Tone = (typeof TONES)[number][0];
interface TextResult { kind: 'text'; mode: 'local' | 'external'; suggestions: string[]; warnings: string[] }

const Wand = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 20L16 8" /><path d="M14 6l4 4" /><path d="M18 3v3M16.5 4.5h3M6 5v2M5 6h2M20 14v2M19 15h2" />
  </svg>
);

/**
 * Caixa de texto com o "lápis mágico": gera mensagens longas, melhora, torna mais emotiva ou encurta.
 * Sem o consentimento do cliente usa o compositor local (nada sai do servidor).
 */
export function MagicTextarea({ projectId, value, onChange, limit, kind, consent, onConsent, placeholder, label, minHeight = 150 }: {
  projectId: string; value: string; onChange: (v: string) => void; limit: number; kind: 'letter' | 'message' | 'story'; consent: boolean; onConsent: (v: boolean) => void;
  placeholder?: string; label: string; minHeight?: number;
}) {
  const [open, setOpen] = useState(false);
  const [tone, setTone] = useState<Tone>('romantic');
  const [busy, setBusy] = useState<string | null>(null);
  const [res, setRes] = useState<TextResult | null>(null);
  const [error, setError] = useState('');

  const run = async (id: string, task: AITask, text?: string) => {
    setError(''); setBusy(id); setRes(null);
    try {
      const r = await api<TextResult>(`/projects/${projectId}/ai`, { body: { task, tone, text, consentExternal: consent } });
      setRes(r);
      if (!r.suggestions.length) setError('Escreva primeiro uma ideia ou algumas palavras para eu desenvolver.');
    } catch (e) { setError(errMsg(e)); } finally { setBusy(null); }
  };
  const has = value.trim().length > 0;
  const actions: { id: string; label: string; hint: string; go: () => void; disabled?: boolean }[] = [
    { id: 'long', label: 'Gerar mensagem longa', hint: has ? 'Desenvolve o que escreveu' : kind === 'message' ? 'Sugere frases' : 'Cria a partir dos seus dados', go: () => void run('long', has ? 'expand_message' : kind === 'message' ? 'suggest_romantic_phrases' : 'write_letter', has ? value : undefined) },
    { id: 'improve', label: 'Melhorar e organizar', hint: 'Corrige, organiza em parágrafos', go: () => void run('improve', 'improve_message', value), disabled: !has },
    { id: 'emotion', label: 'Mais emotiva', hint: `Tom ${TONES.find((t) => t[0] === tone)![1].toLowerCase()}`, go: () => void run('emotion', 'rewrite_message', value), disabled: !has },
    { id: 'short', label: 'Mais curta', hint: 'Só o essencial', go: () => void run('short', 'shorten_message', value), disabled: !has },
  ];

  return (
    <div className="space-y-2">
      <div className="relative">
        <textarea aria-label={label} className="input w-full pb-12" style={{ minHeight }} placeholder={placeholder} value={value} maxLength={limit} onChange={(e) => onChange(e.target.value)} />
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-rose-deep to-[#9a5bd6] px-3.5 py-1.5 text-xs font-semibold text-white shadow-soft transition active:scale-95">
          <Wand className="h-4 w-4" />Lápis mágico
        </button>
        <span className={`absolute bottom-3 right-3 text-xs ${value.length > limit * 0.9 ? 'text-ruby' : 'text-ink-soft'}`} aria-live="polite">{value.length}/{limit}</span>
      </div>

      {open && (
        <div className="lov-pop-in space-y-3 rounded-2xl border border-rose-soft/60 bg-white p-4 shadow-soft" role="region" aria-label="Lápis mágico">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tom">
            {TONES.map(([v, l]) => <button key={v} type="button" aria-pressed={tone === v} onClick={() => setTone(v)} className={`rounded-full border px-3 py-1 text-xs ${tone === v ? 'border-rose-deep bg-rose-deep text-white' : 'border-rose-soft bg-white'}`}>{l}</button>)}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {actions.map((a) => (
              <button key={a.id} type="button" disabled={busy !== null || a.disabled} onClick={a.go} className="rounded-xl border border-rose-soft/60 bg-ivory px-3 py-2 text-left text-sm transition hover:border-rose-deep disabled:opacity-45">
                <span className="font-semibold">{busy === a.id ? 'A escrever…' : a.label}</span><span className="block text-xs text-ink-soft">{a.hint}</span>
              </button>
            ))}
          </div>
          <label className="flex items-start gap-2 text-xs text-ink-soft"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-rose-deep" checked={consent} onChange={(e) => onConsent(e.target.checked)} />Usar inteligência artificial externa (Gemini ou outra). Envia só o texto, nunca fotografias, vídeos ou áudios. Sem isto uso o modo local, que apenas organiza e corrige.</label>
          {error && <p className="text-sm text-ruby" role="alert">{error}</p>}
          {res && res.suggestions.length > 0 && (
            <ul className="space-y-2" aria-live="polite">
              <li className="text-xs text-ink-soft">{res.mode === 'external' ? 'Gerado por IA' : 'Modo local'}{res.warnings[0] ? ` · ${res.warnings[0]}` : ''}</li>
              {res.suggestions.map((s, i) => (
                <li key={i} className="rounded-xl border border-rose-soft/50 bg-white p-3"><p className="whitespace-pre-line text-sm">{s}</p>
                  <div className="mt-2 flex gap-2"><button type="button" className="btn-soft !min-h-[34px] !py-1" onClick={() => { onChange(truncateAtSentence(s, limit)); setOpen(false); setRes(null); }}>Usar este texto</button></div></li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
