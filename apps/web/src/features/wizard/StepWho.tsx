'use client';
import { useEffect, useState } from 'react';
import { RELATIONSHIPS, RELATIONSHIP_LABELS } from '@lovoria/shared';
import { Chip, StepShell } from '@/components/wizard/StepShell';
import { useToast } from '@/components/ui/Toast';
import { errMsg } from '@/lib/utils';
import type { StepProps } from './types';

/** Passo 1: para quem é o presente e qual a relação. */
export function StepWho({ project, patch, next, setLive }: StepProps) {
  const toast = useToast();
  const [receiver, setReceiver] = useState(project.receiverName);
  const [rel, setRel] = useState(project.relationship);
  const [giver, setGiver] = useState(project.giverName);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setLive?.({ receiver, relation: RELATIONSHIP_LABELS[rel] ?? '', giver }); }, [receiver, rel, giver, setLive]);

  const ok = receiver.trim().length > 0 && giver.trim().length > 0 && !!rel;
  const save = async () => {
    setBusy(true);
    try { await patch({ receiverName: receiver.trim(), giverName: giver.trim(), relationship: rel }); next(); } catch (e) { toast('error', errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <StepShell title="Para quem é este presente?" subtitle="Vamos começar pelo mais importante: a pessoa que vai receber." onNext={() => void save()} busy={busy} nextDisabled={!ok}>
      <label className="block"><span className="label">Nome de quem recebe</span>
        <input className="input text-lg" value={receiver} maxLength={80} onChange={(e) => setReceiver(e.target.value)} placeholder="Ex.: Maria" autoFocus autoComplete="off" /></label>
      <fieldset><legend className="label mb-2">Quem é para si?</legend>
        <div className="flex flex-wrap gap-2">{RELATIONSHIPS.map(([id, label]) => <Chip key={id} active={rel === id} onClick={() => setRel(id)}>{label}</Chip>)}</div></fieldset>
      <label className="block"><span className="label">O seu nome (quem oferece)</span>
        <input className="input" value={giver} maxLength={80} onChange={(e) => setGiver(e.target.value)} autoComplete="name" /></label>
    </StepShell>
  );
}
