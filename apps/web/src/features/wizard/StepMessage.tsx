'use client';
import { useState } from 'react';
import { TEXT_LIMITS, type ContentText } from '@lovoria/shared';
import { MagicTextarea } from '@/components/wizard/MagicTextarea';
import { StepShell } from '@/components/wizard/StepShell';
import { useToast } from '@/components/ui/Toast';
import { errMsg, uid } from '@/lib/utils';
import type { StepProps } from './types';

const LIMIT: Record<ContentText['kind'], number> = { letter: TEXT_LIMITS.letter, message: TEXT_LIMITS.message, story: TEXT_LIMITS.story, date: TEXT_LIMITS.caption };
const NAME = { letter: 'Carta', message: 'Mensagem', story: 'História', date: 'Data especial' } as const;

/** Passo 4: a mensagem. O lápis mágico gera, melhora, emociona ou encurta. */
export function StepMessage({ project, patch, next, back }: StepProps) {
  const toast = useToast();
  const [texts, setTexts] = useState<ContentText[]>(() => (project.content.texts?.length ? project.content.texts : [{ id: uid(), kind: 'letter', body: '' }]));
  const [intro, setIntro] = useState(project.introMessage);
  const [consent, setConsent] = useState(project.aiConsent);
  const [busy, setBusy] = useState(false);

  const setText = (id: string, p: Partial<ContentText>) => setTexts((t) => t.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const add = (kind: ContentText['kind']) => setTexts((t) => [...t, { id: uid(), kind, body: '' }]);
  const changeConsent = async (v: boolean) => { setConsent(v); try { await patch({ aiConsent: v }); } catch (e) { setConsent(!v); toast('error', errMsg(e)); } };

  const save = async () => {
    setBusy(true);
    try {
      const cleaned = texts.filter((t) => t.body.trim() || t.date);
      await patch({ introMessage: intro.trim(), content: { texts: cleaned.map((t) => ({ ...t, title: t.title || undefined, date: t.date || undefined })) } });
      next();
    } catch (e) { toast('error', errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <StepShell title="Escreva do coração" subtitle="Escreva à sua maneira. Se faltarem as palavras, o lápis mágico ajuda a criar, melhorar e organizar." onBack={back} onNext={() => void save()} busy={busy}>
      <label className="block"><span className="label">Frase de abertura (aparece na capa)</span>
        <input className="input" value={intro} maxLength={160} onChange={(e) => setIntro(e.target.value)} placeholder="Ex.: Tenho uma coisa para te dizer…" /></label>
      {texts.map((t) => (
        <div key={t.id} className="space-y-3 rounded-2xl border border-rose-soft/50 bg-ivory p-4">
          <div className="flex items-center justify-between gap-2"><span className="badge bg-blush text-rose-deep">{NAME[t.kind]}</span><button className="text-sm text-ruby underline" onClick={() => setTexts((x) => x.filter((y) => y.id !== t.id))}>Remover</button></div>
          {t.kind !== 'letter' || true ? <input className="input" placeholder={t.kind === 'date' ? 'Título do momento (ex.: Primeiro encontro)' : 'Título (opcional)'} value={t.title ?? ''} maxLength={TEXT_LIMITS.heading} onChange={(e) => setText(t.id, { title: e.target.value })} aria-label="Título" /> : null}
          {t.kind === 'date' && <input className="input" type="date" value={t.date ?? ''} onChange={(e) => setText(t.id, { date: e.target.value })} aria-label="Data" />}
          <MagicTextarea projectId={project.id} kind={t.kind === 'date' ? 'story' : t.kind} label={NAME[t.kind]} value={t.body} onChange={(v) => setText(t.id, { body: v })} limit={LIMIT[t.kind]} consent={consent} onConsent={(v) => void changeConsent(v)}
            placeholder={t.kind === 'letter' ? 'Querido(a)… escreva aqui, ou toque em «Lápis mágico»' : 'Escreva aqui…'} minHeight={t.kind === 'letter' ? 190 : 110} />
        </div>
      ))}
      <div className="flex flex-wrap gap-2">{(['letter', 'message', 'story', 'date'] as const).map((k) => <button key={k} type="button" className="btn-soft !min-h-[38px] !py-1.5" onClick={() => add(k)}>+ {NAME[k]}</button>)}</div>
      <p className="text-xs text-ink-soft">As frases são organizadas e reforçadas automaticamente, sem emojis. Cartas até {TEXT_LIMITS.letter} caracteres, mensagens até {TEXT_LIMITS.message}.</p>
    </StepShell>
  );
}
