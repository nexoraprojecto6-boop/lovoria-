'use client';
import { useEffect, useState } from 'react';
import { LANGUAGES, LANGUAGE_LABELS } from '@lovoria/shared';
import { Chip, StepShell } from '@/components/wizard/StepShell';
import { useToast } from '@/components/ui/Toast';
import { errMsg } from '@/lib/utils';
import type { StepProps } from './types';

const OCCASIONS = ['Aniversário', 'Aniversário de namoro', 'Dia dos Namorados', 'Pedido de desculpa', 'Agradecimento', 'Declaração de amor', 'Pedido de casamento', 'Amizade', 'Saudade', 'Surpresa'];

/** Passo 2: ocasião e data especial. */
export function StepWhen({ project, patch, next, back, setLive }: StepProps) {
  const toast = useToast();
  const [occasion, setOccasion] = useState(project.occasion === project.template.name ? '' : project.occasion);
  const [date, setDate] = useState(project.specialDate);
  const [title, setTitle] = useState(project.title === project.template.name ? '' : project.title);
  const [lang, setLang] = useState(project.language);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setLive?.({ occasion, date }); }, [occasion, date, setLive]);

  const finalTitle = title.trim() || `${occasion.trim() || project.template.name} para ${project.receiverName}`.slice(0, 120);
  const save = async () => {
    setBusy(true);
    try { await patch({ occasion: occasion.trim() || project.template.name, specialDate: date || '', title: finalTitle, language: lang }); next(); } catch (e) { toast('error', errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <StepShell title="Que ocasião vamos celebrar?" subtitle="A data ajuda a criar contadores e linhas do tempo." onBack={back} onNext={() => void save()} busy={busy} nextDisabled={!occasion.trim() && !project.occasion.trim()}>
      <div className="flex flex-wrap gap-2">{OCCASIONS.map((o) => <Chip key={o} active={occasion === o} onClick={() => setOccasion(o)}>{o}</Chip>)}</div>
      <label className="block"><span className="label">Ocasião</span><input className="input" value={occasion} maxLength={80} onChange={(e) => setOccasion(e.target.value)} placeholder="Ou escreva a sua" /></label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block"><span className="label">Data especial</span><input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /><span className="hint block">Opcional: usada em contadores de tempo.</span></label>
        <label className="block"><span className="label">Idioma do presente</span><select className="input" value={lang} onChange={(e) => setLang(e.target.value as typeof lang)}>{LANGUAGES.map((l) => <option key={l} value={l}>{LANGUAGE_LABELS[l]}</option>)}</select></label>
      </div>
      <label className="block"><span className="label">Título do presente</span><input className="input" value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} placeholder={finalTitle} /><span className="hint block">Se deixar em branco usamos: «{finalTitle}».</span></label>
    </StepShell>
  );
}
