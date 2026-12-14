'use client';
import { useEffect, useRef, useState } from 'react';
import {
  AMBIENT_LABELS, MOODS, MUSIC_MOOD_LABELS, PALETTE_PRESETS, TEXTURE_LABELS, TEXT_FX_LABELS, audioFor, getFontPair, type Mood, type Personalization,
} from '@lovoria/shared';
import { api } from '@/lib/api';
import { errMsg } from '@/lib/utils';
import { AmbientEngine } from '@/lib/audio/ambient';
import { Chip, StepShell } from '@/components/wizard/StepShell';
import { useToast } from '@/components/ui/Toast';
import type { StepProps } from './types';

interface DecoRes { design: NonNullable<Personalization['design']>; decoration?: { mode: 'ai' | 'local'; reason: string }; warnings: string[] }

/** Passo 6: a IA decora conforme a mensagem e os dados; música independente do tema. */
export function StepDecorate({ project, patch, reload, next, back }: StepProps) {
  const toast = useToast();
  const [p, setP] = useState<Personalization>(project.personalization ?? {});
  const [consent, setConsent] = useState(project.aiConsent);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [info, setInfo] = useState<DecoRes['decoration']>();
  const [sample, setSample] = useState<Mood | null>(null);
  const engine = useRef<AmbientEngine | null>(null);
  useEffect(() => () => { engine.current?.stop(); }, []);
  const design = project.personalization?.design;
  const musicMode = p.music?.mode ?? (p.musicMediaId ? 'upload' : 'auto');
  const audios = project.media.filter((m) => m.kind === 'AUDIO');
  const setMusic = (m: Partial<NonNullable<Personalization['music']>>) => setP((x) => ({ ...x, music: { mode: x.music?.mode ?? 'auto', ...x.music, ...m } }));

  const changeConsent = async (v: boolean) => { setConsent(v); try { await patch({ aiConsent: v }); } catch (e) { setConsent(!v); toast('error', errMsg(e)); } };
  const decorate = async () => {
    setBusy(true);
    try {
      await patch({ aiConsent: consent });
      const r = await api<DecoRes>(`/projects/${project.id}/design`, { method: 'POST', body: {} });
      setInfo(r.decoration); await reload(); toast('success', 'Decoração criada só para este presente.');
    } catch (e) { toast('error', errMsg(e)); } finally { setBusy(false); }
  };
  const listen = (mood: Mood) => {
    engine.current?.stop();
    const e = new AmbientEngine(); engine.current = e;
    const a = audioFor(mood, 7, p.music?.volume ?? 55);
    e.start({ root: a.root, scale: a.scale, tempo: a.tempo }, 0.36 * ((p.music?.volume ?? 55) / 100));
    setSample(mood);
    setTimeout(() => { if (engine.current === e) { e.stop(); engine.current = null; setSample(null); } }, 9000);
  };
  const save = async () => {
    setSaving(true);
    try {
      const music = p.music && musicMode !== 'auto' ? { ...p.music, mode: musicMode } : p.music?.volume ? { mode: 'auto' as const, volume: p.music.volume } : undefined;
      await patch({ personalization: { ...p, music, musicMediaId: musicMode === 'upload' ? p.musicMediaId ?? null : null } });
      next();
    } catch (e) { toast('error', errMsg(e)); } finally { setSaving(false); }
  };

  return (
    <StepShell title="Deixe a IA decorar" subtitle="O motor lê a ocasião, a relação e a sua mensagem, e cria uma decoração única para este presente." onBack={back} onNext={() => void save()} busy={saving} nextLabel="Ver pré-visualização">
      <section className="space-y-3 rounded-2xl border border-rose-soft/60 bg-ivory p-4">
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1 h-5 w-5 accent-rose-deep" checked={consent} onChange={(e) => void changeConsent(e.target.checked)} />
          <span><strong>Usar inteligência artificial (Gemini ou outra) para decorar.</strong><br />Envia só texto (ocasião, relação e um excerto da mensagem). Fotografias, vídeos e áudios nunca saem do servidor. Sem isto, o motor do LOVORIA decora sozinho a partir do que escreveu.</span></label>
        <button type="button" className="btn-primary" onClick={() => void decorate()} disabled={busy}>{busy ? 'A decorar…' : design ? 'Gerar outra decoração' : 'Decorar o meu presente'}</button>
        {info && <p className="lov-pop-in rounded-xl bg-white p-3 text-sm"><span className="badge mr-2 bg-blush text-rose-deep">{info.mode === 'ai' ? 'IA' : 'Motor local'}</span>{info.reason}</p>}
        {design && <p className="text-sm text-ink-soft">Atual: tipografia {getFontPair(design.fontPair).label.toLowerCase()}, textura {TEXTURE_LABELS[design.texture].toLowerCase()}, {AMBIENT_LABELS[design.ambient].toLowerCase()} e texto com efeito «{TEXT_FX_LABELS[design.textFx].toLowerCase()}». Combinação única: nunca será entregue a outro presente.</p>}
      </section>

      <fieldset><legend className="mb-2 text-base font-semibold">Cores</legend>
        <div className="mb-3"><Chip active={!p.palette} onClick={() => setP((x) => ({ ...x, palette: undefined }))}>Automáticas (criadas para o seu presente)</Chip></div>
        <div className="grid gap-3 sm:grid-cols-3">{PALETTE_PRESETS.map((pp) => { const on = JSON.stringify(p.palette) === JSON.stringify(pp.colors); return (
          <button type="button" key={pp.id} aria-pressed={on} onClick={() => setP((x) => ({ ...x, palette: pp.colors }))} className={`flex items-center gap-3 rounded-xl border p-3 text-left text-sm ${on ? 'border-rose-deep ring-2 ring-rose-soft' : 'border-rose-soft/60'}`}>
            <span className="flex">{pp.colors.map((c) => <span key={c} className="-ml-1 h-7 w-7 rounded-full border-2 border-white first:ml-0" style={{ background: c }} />)}</span>{pp.name}</button>); })}</div>
      </fieldset>

      <fieldset className="space-y-3"><legend className="mb-1 text-base font-semibold">Música de fundo</legend>
        <p className="text-sm text-ink-soft">Toca sempre, assim que a pessoa abre o presente, e é independente do tema. Os navegadores só permitem som depois de um toque, por isso começa em «Abrir presente».</p>
        <div className="flex flex-wrap gap-2">
          <Chip active={musicMode === 'auto'} onClick={() => setMusic({ mode: 'auto' })}>Automática</Chip>
          <Chip active={musicMode === 'mood'} onClick={() => setMusic({ mode: 'mood', mood: p.music?.mood ?? 'romantic' })}>Escolher o estilo</Chip>
          <Chip active={musicMode === 'upload'} onClick={() => setMusic({ mode: 'upload' })}>A minha música ou voz</Chip>
        </div>
        {musicMode === 'mood' && <div className="flex flex-wrap items-center gap-2">{MOODS.map((m) => <Chip key={m} active={p.music?.mood === m} onClick={() => setMusic({ mood: m })}>{MUSIC_MOOD_LABELS[m]}</Chip>)}
          <button type="button" className="btn-soft !min-h-[38px] !py-1.5" onClick={() => listen(p.music?.mood ?? 'romantic')} disabled={sample !== null}>{sample ? 'A tocar…' : 'Ouvir amostra'}</button></div>}
        {musicMode === 'upload' && (audios.length === 0 ? <p className="text-sm text-ink-soft">Envie ou grave um áudio no passo das memórias (planos Premium e Exclusivo).</p>
          : <select className="input max-w-sm" value={p.musicMediaId ?? ''} onChange={(e) => setP((x) => ({ ...x, musicMediaId: e.target.value || null }))} aria-label="Áudio de fundo"><option value="">Escolha um áudio</option>{audios.map((a) => <option key={a.id} value={a.id}>{a.caption || a.name}</option>)}</select>)}
        <label className="flex max-w-sm items-center gap-3 text-sm">Volume
          <input type="range" min={5} max={100} step={5} value={p.music?.volume ?? 55} onChange={(e) => setMusic({ volume: Number(e.target.value) })} className="w-full accent-rose-deep" aria-label="Volume da música" /><span className="w-10 tabular-nums">{p.music?.volume ?? 55}%</span></label>
      </fieldset>
    </StepShell>
  );
}
