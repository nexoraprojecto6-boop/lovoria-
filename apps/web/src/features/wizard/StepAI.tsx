'use client';
import { useState } from 'react';
import type { AITask, Experience } from '@lovoria/shared';
import { api } from '@/lib/api';
import { errMsg, uid } from '@/lib/utils';
import { ErrorBox } from '@/components/ui/misc';
import { useToast } from '@/components/ui/Toast';
import type { StepProps } from './types';

type Result =
  | { kind: 'text'; task: AITask; mode: 'local' | 'external'; provider?: string; suggestions: string[]; warnings: string[] }
  | { kind: 'experience'; mode: 'local' | 'external'; provider?: string; experience: Experience; warnings: string[]; suggestion: { messages: string[]; revelations: unknown[] } };

const TASKS: { task: AITask; label: string; hint: string }[] = [
  { task: 'suggest_experience', label: 'Organizar o presente', hint: 'Ordem das fotografias, decoração, estilo e surpresas.' },
  { task: 'write_letter', label: 'Escrever uma carta', hint: 'Dois rascunhos com espaços para as suas memórias.' },
  { task: 'suggest_titles', label: 'Sugerir títulos', hint: 'Cinco ideias de título.' },
  { task: 'suggest_romantic_phrases', label: 'Frases carinhosas', hint: 'Frases curtas ao tom escolhido.' },
  { task: 'suggest_captions', label: 'Legendas para fotografias', hint: 'Legendas genéricas, sem inventar factos.' },
  { task: 'improve_message', label: 'Melhorar uma mensagem', hint: 'Cole um texto seu abaixo.' },
];
const TONES = [['romantic', 'Romântico'], ['tender', 'Carinhoso'], ['funny', 'Divertido'], ['nostalgic', 'Nostálgico'], ['formal', 'Formal']] as const;

export function StepAI({ project, patch, next, back }: StepProps) {
  const toast = useToast();
  const [consent, setConsent] = useState(project.aiConsent);
  const [tone, setTone] = useState<(typeof TONES)[number][0]>('romantic');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState<AITask | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');

  const toggleConsent = async (v: boolean) => { setConsent(v); try { await patch({ aiConsent: v }); } catch (e) { setConsent(!v); toast('error', errMsg(e)); } };

  const run = async (task: AITask) => {
    setError(''); setBusy(task);
    try {
      const r = await api<any>(`/projects/${project.id}/ai`, { body: { task, tone, text: task === 'improve_message' ? text : undefined, consentExternal: consent } });
      setResult(r.kind === 'text' ? { ...r, task } : r);
    } catch (e) { setError(errMsg(e)); } finally { setBusy(null); }
  };

  const addText = async (kind: 'letter' | 'message', body: string) => {
    try { await patch({ content: { texts: [...project.content.texts, { id: uid(), kind, body }] } }); toast('success', kind === 'letter' ? 'Carta adicionada aos seus textos.' : 'Mensagem adicionada aos seus textos.'); } catch (e) { toast('error', errMsg(e)); }
  };
  const useTitle = async (title: string) => { try { await patch({ title }); toast('success', 'Título atualizado.'); } catch (e) { toast('error', errMsg(e)); } };

  return (
    <div className="space-y-6">
      <section className="card space-y-4">
        <div><h2 className="text-2xl">Ajuda da inteligência artificial</h2><p className="text-sm text-ink-soft">Este passo é opcional. Sem consentimento, usamos regras locais que funcionam sem enviar nada para fora.</p></div>
        <label className="flex items-start gap-3 rounded-xl bg-blush/60 p-4 text-sm">
          <input type="checkbox" className="mt-1 h-5 w-5 accent-rose-deep" checked={consent} onChange={(e) => void toggleConsent(e.target.checked)} />
          <span><strong>Aceito enviar o texto do meu projeto a um fornecedor de IA externo.</strong><br />Apenas texto (nomes, ocasião e os textos que escreveu). Fotografias, vídeos e áudios nunca são enviados. Pode retirar o consentimento a qualquer momento.</span>
        </label>
        <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-medium">Tom:</span>
          {TONES.map(([v, l]) => <button key={v} type="button" aria-pressed={tone === v} onClick={() => setTone(v)} className={`rounded-full border px-3 py-1 text-sm ${tone === v ? 'border-rose-deep bg-rose-deep text-white' : 'border-rose-soft bg-white'}`}>{l}</button>)}</div>
        <textarea className="input min-h-[80px]" placeholder="Para «Melhorar uma mensagem», escreva ou cole aqui o seu texto." value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} aria-label="Texto a melhorar" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TASKS.map((t) => (
            <button key={t.task} className="rounded-xl2 border border-rose-soft/60 bg-white p-4 text-left transition hover:border-rose-deep hover:shadow-soft disabled:opacity-50" disabled={busy !== null || (t.task === 'improve_message' && !text.trim())} onClick={() => void run(t.task)}>
              <span className="font-display text-lg">{busy === t.task ? 'A pensar…' : t.label}</span><span className="mt-1 block text-xs text-ink-soft">{t.hint}</span>
            </button>
          ))}
        </div>
        {error && <ErrorBox message={error} />}
      </section>

      {result && (
        <section className="card space-y-4" aria-live="polite">
          <div className="flex flex-wrap items-center gap-2"><h3 className="text-xl">Resultado</h3><span className="badge bg-blush text-rose-deep">{result.mode === 'external' ? `IA externa${result.provider ? ` (${result.provider})` : ''}` : 'Compositor local'}</span></div>
          {result.warnings.map((w) => <p key={w} className="rounded-lg bg-gold-soft/40 px-3 py-2 text-sm">{w}</p>)}
          {result.kind === 'text' ? (
            <ul className="space-y-3">{result.suggestions.map((s, i) => (
              <li key={i} className="rounded-xl border border-rose-soft/50 bg-ivory p-4"><p className="whitespace-pre-line text-sm">{s}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {result.task === 'suggest_titles' && <button className="btn-soft !min-h-[34px] !py-1" onClick={() => void useTitle(s)}>Usar como título</button>}
                  {result.task === 'write_letter' && <button className="btn-soft !min-h-[34px] !py-1" onClick={() => void addText('letter', s)}>Adicionar como carta</button>}
                  {['suggest_romantic_phrases', 'improve_message'].includes(result.task) && <button className="btn-soft !min-h-[34px] !py-1" onClick={() => void addText('message', s)}>Adicionar como mensagem</button>}
                  <button className="btn-ghost !min-h-[34px] !py-1" onClick={() => navigator.clipboard.writeText(s).then(() => toast('success', 'Copiado.'))}>Copiar</button>
                </div></li>))}</ul>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-ink-soft">Proposta: {result.experience.blocks.map((b) => b.type).join(' → ')}. Tema {result.experience.theme}, {result.experience.decorations.join(', ')}.</p>
              {result.suggestion.messages.length > 0 && <ul className="list-disc space-y-1 pl-5 text-sm">{result.suggestion.messages.map((m) => <li key={m}>{m}</li>)}</ul>}
              <button className="btn-primary" onClick={async () => { try { await patch({ experience: result.experience }); toast('success', 'Proposta aplicada. Veja-a na pré-visualização.'); } catch (e) { toast('error', errMsg(e)); } }}>Aplicar à minha experiência</button>
            </div>
          )}
        </section>
      )}
      <div className="flex justify-between"><button className="btn-ghost" onClick={back}>Voltar</button><button className="btn-primary" onClick={next}>Continuar para a pré-visualização</button></div>
    </div>
  );
}
