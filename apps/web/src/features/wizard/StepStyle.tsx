'use client';
import { useEffect, useState, type ReactNode } from 'react';
import {
  ANIMATIONS, ANIMATION_LABELS, DECORATIONS, DECORATION_LABELS, DECORATION_MIN_PLAN, FRAME_LABELS, FRAME_STYLES, MESSAGE_STYLES, OPENINGS, OPENING_LABELS, OPENING_MIN_PLAN,
  PHOTO_STYLES, PHOTO_STYLE_LABELS, planAtLeast, type Personalization, type PlanCode,
} from '@lovoria/shared';
import { Chip, StepShell } from '@/components/wizard/StepShell';
import { useToast } from '@/components/ui/Toast';
import { errMsg } from '@/lib/utils';
import type { StepProps } from './types';

const PLAN_NAME: Record<PlanCode, string> = { ESSENTIAL: 'Essencial', PREMIUM: 'Premium', EXCLUSIVE: 'Exclusivo' };
const MSG_LABEL: Record<string, string> = { script: 'Manuscrita elegante', serif: 'Clássica', handwritten: 'À mão', plain: 'Simples' };
const OPEN_DESC: Record<string, string> = { envelope: 'Uma carta num envelope que se abre devagar.', box: 'Uma caixa de presente com laço que se abre.', seal: 'Um selo de cera que se quebra.', curtain: 'Uma cortina de teatro que se abre.', fade: 'Entrada suave, direta ao presente.' };

function OpenIcon({ id }: { id: string }) {
  const c = 'h-12 w-12';
  const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  if (id === 'box') return <svg viewBox="0 0 48 48" className={c} {...stroke}><rect x="7" y="20" width="34" height="21" rx="2" /><rect x="5" y="13" width="38" height="8" rx="2" /><path d="M24 13v28M24 13c-3-7-11-7-9-2 1 3 9 2 9 2zM24 13c3-7 11-7 9-2-1 3-9 2-9 2z" /></svg>;
  if (id === 'seal') return <svg viewBox="0 0 48 48" className={c} {...stroke}><circle cx="24" cy="24" r="15" /><circle cx="24" cy="24" r="10" opacity=".5" /><path d="M24 30c-5-3-6-6-4-8 2-2 4-1 4 1 0-2 2-3 4-1 2 2 1 5-4 8z" /></svg>;
  if (id === 'curtain') return <svg viewBox="0 0 48 48" className={c} {...stroke}><path d="M6 8h36M9 8c0 12 4 22 9 32M39 8c0 12-4 22-9 32M13 8c1 10 3 20 6 30M35 8c-1 10-3 20-6 30" /></svg>;
  if (id === 'fade') return <svg viewBox="0 0 48 48" className={c} {...stroke}><circle cx="24" cy="24" r="14" opacity=".35" /><circle cx="24" cy="24" r="8" opacity=".65" /><circle cx="24" cy="24" r="3" fill="currentColor" /></svg>;
  return <svg viewBox="0 0 48 48" className={c} {...stroke}><rect x="6" y="12" width="36" height="24" rx="3" /><path d="M7 14l17 13L41 14" /></svg>;
}

/** Passo 3: estilo do presente (carta, caixa, selo…), decorações, molduras e como as fotografias aparecem. */
export function StepStyle({ project, patch, next, back, setLive }: StepProps) {
  const toast = useToast();
  const plan = project.planCode;
  const [p, setP] = useState<Personalization>(project.personalization ?? {});
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Personalization>(k: K, v: Personalization[K]) => setP((x) => ({ ...x, [k]: v }));
  const locked = (min: PlanCode) => (planAtLeast(plan, min) ? undefined : PLAN_NAME[min]);
  const decos = p.decorations ?? [];
  const opening = p.opening ?? 'envelope';
  useEffect(() => { setLive?.({ opening }); }, [opening, setLive]);

  const save = async () => {
    setBusy(true);
    try { await patch({ personalization: { ...p, opening } }); next(); } catch (e) { toast('error', errMsg(e)); } finally { setBusy(false); }
  };
  const group = (title: string, children: ReactNode) => <fieldset className="space-y-2"><legend className="mb-1 text-base font-semibold">{title}</legend><div className="flex flex-wrap gap-2">{children}</div></fieldset>;

  return (
    <StepShell title="Que estilo de presente?" subtitle="Escolha como o presente se abre e como as memórias aparecem. A IA ainda afina a decoração a seguir." onBack={back} onNext={() => void save()} busy={busy}>
      <fieldset><legend className="mb-2 text-base font-semibold">Como se abre</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {OPENINGS.map((o) => {
            const lk = locked(OPENING_MIN_PLAN[o]); const on = opening === o;
            return (
              <button key={o} type="button" aria-pressed={on} onClick={() => set('opening', o)} className={`flex flex-col items-center gap-2 rounded-2xl border p-4 text-center transition active:scale-[.98] ${on ? 'border-rose-deep bg-blush/60 shadow-soft' : 'border-rose-soft/60 bg-white hover:bg-ivory'}`}>
                <span className="text-rose-deep"><OpenIcon id={o} /></span>
                <span className="font-display text-lg">{o === 'envelope' ? 'Carta' : OPENING_LABELS[o]}</span>
                <span className="text-xs text-ink-soft">{OPEN_DESC[o]}</span>
                {lk && <span className="text-xs font-semibold text-gold">Plano {lk}</span>}
              </button>
            );
          })}
        </div>
      </fieldset>
      {group('Tipo de decorações (até 3)', DECORATIONS.map((d) => { const lk = locked(DECORATION_MIN_PLAN[d]); const on = decos.includes(d); return <Chip key={d} active={on} lock={lk} onClick={() => set('decorations', on ? decos.filter((x) => x !== d) : [...decos, d].slice(-3))}>{DECORATION_LABELS[d]}</Chip>; }))}
      {group('Como as fotografias aparecem', [<Chip key="auto" active={!p.photoStyle} onClick={() => set('photoStyle', undefined)}>Automático</Chip>, ...PHOTO_STYLES.map((s) => <Chip key={s} active={p.photoStyle === s} onClick={() => set('photoStyle', s)}>{PHOTO_STYLE_LABELS[s]}</Chip>)])}
      {group('Molduras das fotografias', FRAME_STYLES.map((f) => <Chip key={f} active={p.frameStyle === f} onClick={() => set('frameStyle', f)}>{FRAME_LABELS[f]}</Chip>))}
      {group('Letra das mensagens', MESSAGE_STYLES.map((m) => <Chip key={m} active={p.messageStyle === m} onClick={() => set('messageStyle', m)}>{MSG_LABEL[m]}</Chip>))}
      {group('Movimento', ANIMATIONS.map((a) => <Chip key={a} active={p.animation === a} onClick={() => set('animation', a)}>{ANIMATION_LABELS[a]}</Chip>))}
    </StepShell>
  );
}
