'use client';
import { useState } from 'react';
import {
  ANIMATIONS, ANIMATION_LABELS, DECORATIONS, DECORATION_LABELS, DECORATION_MIN_PLAN, FRAME_LABELS, FRAME_STYLES, MESSAGE_STYLES, OPENINGS, OPENING_LABELS, OPENING_MIN_PLAN,
  PALETTE_PRESETS, THEMES, THEME_LABELS, type Personalization, type PlanCode,
} from '@lovoria/shared';
import { useToast } from '@/components/ui/Toast';
import { errMsg } from '@/lib/utils';
import type { StepProps } from './types';

const PLAN_NAME: Record<PlanCode, string> = { ESSENTIAL: 'Essencial', PREMIUM: 'Premium', EXCLUSIVE: 'Exclusivo' };
const MSG_LABEL: Record<string, string> = { script: 'Manuscrita elegante', serif: 'Clássica', handwritten: 'À mão', plain: 'Simples' };
const RANK: Record<PlanCode, number> = { ESSENTIAL: 1, PREMIUM: 2, EXCLUSIVE: 3 };

function Chip({ active, onClick, children, lock }: { active: boolean; onClick: () => void; children: React.ReactNode; lock?: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={`rounded-full border px-4 py-2 text-sm transition ${active ? 'border-rose-deep bg-rose-deep text-white' : 'border-rose-soft bg-white hover:bg-blush'}`}>
      {children}{lock && <span className={`ml-2 text-xs ${active ? 'text-white/80' : 'text-gold'}`}>{lock}</span>}
    </button>
  );
}

export function StepPersonalize({ project, plans, patch, next, back }: StepProps) {
  const toast = useToast();
  const [p, setP] = useState<Personalization>(project.personalization ?? {});
  const [plan, setPlan] = useState<PlanCode>(project.planCode);
  const [saving, setSaving] = useState(false);
  const audios = project.media.filter((m) => m.kind === 'AUDIO');
  const locked = (min: PlanCode) => (RANK[plan] < RANK[min] ? PLAN_NAME[min] : undefined);
  const decos = p.decorations ?? [];
  const set = <K extends keyof Personalization>(k: K, v: Personalization[K]) => setP((x) => ({ ...x, [k]: v }));

  const save = async () => {
    setSaving(true);
    try { await patch({ personalization: { ...p, musicMediaId: p.musicMediaId ?? null }, planCode: plan }); next(); } catch (e) { toast('error', errMsg(e)); } finally { setSaving(false); }
  };
  const group = (title: string, children: React.ReactNode) => <fieldset className="space-y-3"><legend className="mb-2 font-sans text-base font-semibold">{title}</legend><div className="flex flex-wrap gap-2">{children}</div></fieldset>;

  return (
    <div className="card space-y-7">
      <div><h2 className="text-2xl">Personalização</h2><p className="text-sm text-ink-soft">Escolha o estilo. As opções com plano indicado só ficam ativas nesse plano ou superior.</p></div>
      {group('Plano de referência', plans.map((x) => <Chip key={x.code} active={plan === x.code} onClick={() => setPlan(x.code)}>{x.name}</Chip>))}
      {group('Tema', THEMES.map((t) => <Chip key={t} active={p.theme === t} onClick={() => set('theme', t)}>{THEME_LABELS[t]}</Chip>))}
      <fieldset><legend className="mb-2 font-sans text-base font-semibold">Paleta de cores</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {PALETTE_PRESETS.map((pp) => (
            <button type="button" key={pp.id} aria-pressed={JSON.stringify(p.palette) === JSON.stringify(pp.colors)} onClick={() => set('palette', pp.colors)}
              className={`flex items-center gap-3 rounded-xl border p-3 text-left text-sm ${JSON.stringify(p.palette) === JSON.stringify(pp.colors) ? 'border-rose-deep ring-2 ring-rose-soft' : 'border-rose-soft/60'}`}>
              <span className="flex">{pp.colors.map((c) => <span key={c} className="-ml-1 h-7 w-7 rounded-full border-2 border-white first:ml-0" style={{ background: c }} />)}</span>{pp.name}
            </button>
          ))}
        </div>
      </fieldset>
      {group('Decorações (até 3)', DECORATIONS.map((d) => {
        const lk = locked(DECORATION_MIN_PLAN[d]); const on = decos.includes(d);
        return <Chip key={d} active={on} lock={lk} onClick={() => set('decorations', on ? decos.filter((x) => x !== d) : [...decos, d].slice(-3))}>{DECORATION_LABELS[d]}</Chip>;
      }))}
      {group('Molduras das fotografias', FRAME_STYLES.map((f) => <Chip key={f} active={p.frameStyle === f} onClick={() => set('frameStyle', f)}>{FRAME_LABELS[f]}</Chip>))}
      {group('Abertura', OPENINGS.map((o) => <Chip key={o} active={p.opening === o} lock={locked(OPENING_MIN_PLAN[o])} onClick={() => set('opening', o)}>{OPENING_LABELS[o]}</Chip>))}
      {group('Animações', ANIMATIONS.map((a) => <Chip key={a} active={p.animation === a} onClick={() => set('animation', a)}>{ANIMATION_LABELS[a]}</Chip>))}
      {group('Estilo das mensagens', MESSAGE_STYLES.map((m) => <Chip key={m} active={p.messageStyle === m} onClick={() => set('messageStyle', m)}>{MSG_LABEL[m]}</Chip>))}
      <fieldset><legend className="mb-2 font-sans text-base font-semibold">Música de fundo (opcional)</legend>
        {audios.length === 0 ? <p className="text-sm text-ink-soft">Envie um áudio no passo anterior (planos Premium e Exclusivo) para o usar como música de fundo.</p> : (
          <select className="input max-w-sm" value={p.musicMediaId ?? ''} onChange={(e) => set('musicMediaId', e.target.value || null)}>
            <option value="">Sem música</option>{audios.map((a) => <option key={a.id} value={a.id}>{a.caption || a.name}</option>)}
          </select>
        )}
      </fieldset>
      <div className="flex justify-between"><button className="btn-ghost" onClick={back}>Voltar</button><button className="btn-primary" onClick={() => void save()} disabled={saving}>{saving ? 'A guardar…' : 'Guardar e continuar'}</button></div>
    </div>
  );
}
