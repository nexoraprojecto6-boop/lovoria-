'use client';
import { useEffect, useRef, useState } from 'react';
import {
  ANIMATIONS, ANIMATION_LABELS, DECORATIONS, DECORATION_LABELS, DECORATION_MIN_PLAN, FRAME_LABELS, FRAME_STYLES, MESSAGE_STYLES, OPENINGS, OPENING_LABELS, OPENING_MIN_PLAN,
  AMBIENT_LABELS, MOODS, MUSIC_MOOD_LABELS, PALETTE_PRESETS, PHOTO_STYLES, PHOTO_STYLE_LABELS, TEXTURE_LABELS, TEXT_FX_LABELS, THEMES, THEME_LABELS,
  audioFor, getFontPair, type Mood, type Personalization, type PlanCode,
} from '@lovoria/shared';
import { AmbientEngine } from '@/lib/audio/ambient';
import { api } from '@/lib/api';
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

export function StepPersonalize({ project, plans, patch, reload, next, back }: StepProps) {
  const toast = useToast();
  const [p, setP] = useState<Personalization>(project.personalization ?? {});
  const [plan, setPlan] = useState<PlanCode>(project.planCode);
  const [saving, setSaving] = useState(false);
  const [rerolling, setRerolling] = useState(false);
  const [sample, setSample] = useState<Mood | null>(null);
  const engine = useRef<AmbientEngine | null>(null);
  useEffect(() => () => { engine.current?.stop(); }, []);
  const audios = project.media.filter((m) => m.kind === 'AUDIO');
  const locked = (min: PlanCode) => (RANK[plan] < RANK[min] ? PLAN_NAME[min] : undefined);
  const decos = p.decorations ?? [];
  const set = <K extends keyof Personalization>(k: K, v: Personalization[K]) => setP((x) => ({ ...x, [k]: v }));

  const musicMode = p.music?.mode ?? (p.musicMediaId ? 'upload' : 'auto');
  const setMusic = (m: Partial<NonNullable<Personalization['music']>>) => setP((x) => ({ ...x, music: { mode: x.music?.mode ?? 'auto', ...x.music, ...m } }));

  /** Amostra curta da música por humor (o clique é o gesto que o browser exige para tocar som). */
  const listen = (mood: Mood) => {
    engine.current?.stop();
    const e = new AmbientEngine(); engine.current = e;
    const a = audioFor(mood, 7, p.music?.volume ?? 55);
    e.start({ root: a.root, scale: a.scale, tempo: a.tempo }, 0.36 * ((p.music?.volume ?? 55) / 100));
    setSample(mood);
    setTimeout(() => { if (engine.current === e) { e.stop(); engine.current = null; setSample(null); } }, 9000);
  };

  const reroll = async () => {
    setRerolling(true);
    try { await api(`/projects/${project.id}/design`, { method: 'POST', body: {} }); await reload(); toast('success', 'Nova decoração única gerada. Veja-a na pré-visualização.'); } catch (e) { toast('error', errMsg(e)); } finally { setRerolling(false); }
  };
  const design = project.personalization?.design;

  const save = async () => {
    setSaving(true);
    try {
      const music = p.music && musicMode !== 'auto' ? { ...p.music, mode: musicMode } : p.music?.volume ? { mode: 'auto' as const, volume: p.music.volume } : undefined;
      await patch({ personalization: { ...p, music, musicMediaId: musicMode === 'upload' ? p.musicMediaId ?? null : null }, planCode: plan });
      next();
    } catch (e) { toast('error', errMsg(e)); } finally { setSaving(false); }
  };
  const group = (title: string, children: React.ReactNode) => <fieldset className="space-y-3"><legend className="mb-2 font-sans text-base font-semibold">{title}</legend><div className="flex flex-wrap gap-2">{children}</div></fieldset>;

  return (
    <div className="card space-y-7">
      <div><h2 className="text-2xl">Personalização</h2><p className="text-sm text-ink-soft">Escolha o estilo. As opções com plano indicado só ficam ativas nesse plano ou superior.</p></div>
      {group('Plano de referência', plans.map((x) => <Chip key={x.code} active={plan === x.code} onClick={() => setPlan(x.code)}>{x.name}</Chip>))}
      {group('Tema', THEMES.map((t) => <Chip key={t} active={p.theme === t} onClick={() => set('theme', t)}>{THEME_LABELS[t]}</Chip>))}
      <fieldset><legend className="mb-2 font-sans text-base font-semibold">Paleta de cores</legend>
        <div className="mb-3"><Chip active={!p.palette} onClick={() => set('palette', undefined)}>Automática (criada para o seu presente)</Chip></div>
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
      <section className="space-y-3 rounded-xl2 border border-rose-soft/60 bg-ivory p-4">
        <h3 className="font-sans text-base font-semibold">Decoração única do seu presente</h3>
        {design ? (
          <p className="text-sm text-ink-soft">
            Tipografia {getFontPair(design.fontPair).label.toLowerCase()}, textura {TEXTURE_LABELS[design.texture].toLowerCase()}, {AMBIENT_LABELS[design.ambient].toLowerCase()} a flutuar e texto com efeito «{TEXT_FX_LABELS[design.textFx].toLowerCase()}».
            Esta combinação foi criada só para si e nunca será entregue a outro presente.
          </p>
        ) : <p className="text-sm text-ink-soft">A decoração única é criada quando abre a pré-visualização.</p>}
        <button type="button" className="btn-soft" onClick={() => void reroll()} disabled={rerolling}>{rerolling ? 'A criar…' : design ? 'Gerar outra decoração' : 'Criar decoração agora'}</button>
      </section>
      {group('Como as fotografias aparecem', [
        <Chip key="auto" active={!p.photoStyle} onClick={() => set('photoStyle', undefined)}>Automático</Chip>,
        ...PHOTO_STYLES.map((s) => <Chip key={s} active={p.photoStyle === s} onClick={() => set('photoStyle', s)}>{PHOTO_STYLE_LABELS[s]}</Chip>),
      ])}
      <fieldset className="space-y-3"><legend className="mb-2 font-sans text-base font-semibold">Música de fundo</legend>
        <p className="text-sm text-ink-soft">A música toca sempre, assim que a pessoa abre o presente, e é independente do tema. Os navegadores só permitem som depois de um toque, por isso começa em «Abrir presente».</p>
        <div className="flex flex-wrap gap-2">
          <Chip active={musicMode === 'auto'} onClick={() => setMusic({ mode: 'auto' })}>Automática</Chip>
          <Chip active={musicMode === 'mood'} onClick={() => setMusic({ mode: 'mood', mood: p.music?.mood ?? 'romantic' })}>Escolher o estilo</Chip>
          <Chip active={musicMode === 'upload'} onClick={() => setMusic({ mode: 'upload' })}>A minha música</Chip>
        </div>
        {musicMode === 'mood' && (
          <div className="flex flex-wrap items-center gap-2">
            {MOODS.map((m) => <Chip key={m} active={p.music?.mood === m} onClick={() => setMusic({ mood: m })}>{MUSIC_MOOD_LABELS[m]}</Chip>)}
            <button type="button" className="btn-soft !min-h-[38px] !py-1.5" onClick={() => listen(p.music?.mood ?? 'romantic')} disabled={sample !== null}>{sample ? 'A tocar…' : 'Ouvir amostra'}</button>
          </div>
        )}
        {musicMode === 'upload' && (audios.length === 0
          ? <p className="text-sm text-ink-soft">Envie um áudio no passo anterior (planos Premium e Exclusivo) para o usar como música de fundo.</p>
          : <select className="input max-w-sm" value={p.musicMediaId ?? ''} onChange={(e) => set('musicMediaId', e.target.value || null)} aria-label="Áudio de fundo"><option value="">Escolha um áudio</option>{audios.map((a) => <option key={a.id} value={a.id}>{a.caption || a.name}</option>)}</select>)}
        <label className="flex max-w-sm items-center gap-3 text-sm">Volume
          <input type="range" min={5} max={100} step={5} value={p.music?.volume ?? 55} onChange={(e) => setMusic({ volume: Number(e.target.value) })} className="w-full accent-rose-deep" aria-label="Volume da música" />
          <span className="w-10 tabular-nums">{p.music?.volume ?? 55}%</span>
        </label>
      </fieldset>
      <div className="flex justify-between"><button className="btn-ghost" onClick={back}>Voltar</button><button className="btn-primary" onClick={() => void save()} disabled={saving}>{saving ? 'A guardar…' : 'Guardar e continuar'}</button></div>
    </div>
  );
}
