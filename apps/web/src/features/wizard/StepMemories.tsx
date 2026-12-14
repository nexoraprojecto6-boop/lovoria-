'use client';
import { useRef, useState } from 'react';
import { MIME_BY_KIND } from '@lovoria/shared';
import { api, uploadFile, type MediaDto } from '@/lib/api';
import { errMsg, formatBytes } from '@/lib/utils';
import { NoteIcon } from '@/components/experience/ornaments';
import { AudioRecorder } from '@/components/wizard/AudioRecorder';
import { StepShell } from '@/components/wizard/StepShell';
import { ConfirmDialog } from '@/components/ui/Confirm';
import { EmptyState, ErrorBox } from '@/components/ui/misc';
import { useToast } from '@/components/ui/Toast';
import type { StepProps } from './types';

const ACCEPT = Object.values(MIME_BY_KIND).flat().join(',');
const KIND_LABEL = { IMAGE: 'Fotografias', VIDEO: 'Vídeos', AUDIO: 'Áudios' } as const;

/** Passo 5: fotografias, vídeos e áudios (envio rápido por partes em paralelo) e gravação de voz. */
export function StepMemories({ project, plans, patch: _patch, reload, next, back }: StepProps) {
  const toast = useToast();
  const limits = plans.find((p) => p.code === project.planCode)?.limits;
  const [jobs, setJobs] = useState<{ name: string; pct: number }[]>([]);
  const [problems, setProblems] = useState<{ name: string; reason: string }[]>([]);
  const [drag, setDrag] = useState(false);
  const [del, setDel] = useState<MediaDto | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const send = async (list: FileList | File[], intent: 'auto' | 'audio' = 'auto') => {
    const files = Array.from(list); if (!files.length) return;
    setProblems([]);
    // Até 2 ficheiros ao mesmo tempo; cada um já envia várias partes em paralelo.
    let i = 0;
    const worker = async () => {
      for (;;) {
        const f = files[i++]; if (!f) return;
        const key = f.name;
        setJobs((j) => [...j, { name: key, pct: 0 }]);
        try {
          const r = await uploadFile(project.id, f, (pct) => setJobs((j) => j.map((x) => (x.name === key ? { ...x, pct } : x))), intent);
          if (r.rejected.length) setProblems((p) => [...p, ...r.rejected]);
        } catch (e) { setProblems((p) => [...p, { name: key, reason: errMsg(e) }]); }
        setJobs((j) => j.filter((x) => x.name !== key));
      }
    };
    await Promise.all([worker(), worker()]);
    await reload();
    if (input.current) input.current.value = '';
  };

  const move = async (idx: number, dir: -1 | 1) => {
    const order = project.media.map((m) => m.id); const j = idx + dir; if (j < 0 || j >= order.length) return;
    [order[idx], order[j]] = [order[j]!, order[idx]!];
    try { await api(`/projects/${project.id}/media-order`, { method: 'PUT', body: { order } }); await reload(); } catch (e) { toast('error', errMsg(e)); }
  };
  const caption = async (m: MediaDto, value: string) => {
    if ((m.caption ?? '') === value.trim()) return;
    try { await api(`/projects/${project.id}/media/${m.id}`, { method: 'PATCH', body: { caption: value.trim() || null } }); await reload(); } catch (e) { toast('error', errMsg(e)); }
  };
  const remove = async () => { if (!del) return; try { await api(`/projects/${project.id}/media/${del.id}`, { method: 'DELETE' }); await reload(); toast('success', 'Ficheiro removido.'); } catch (e) { toast('error', errMsg(e)); } setDel(null); };
  const count = (k: MediaDto['kind']) => project.media.filter((m) => m.kind === k).length;
  const cap = limits ? { IMAGE: limits.photos, VIDEO: limits.videos, AUDIO: limits.audios } : null;
  const busy = jobs.length > 0;

  return (
    <StepShell title="As suas memórias" subtitle="Fotografias, vídeos e a sua voz. Os ficheiros são mostrados tal como estão: nunca os editamos." onBack={back} onNext={next} nextDisabled={busy}>
      <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); void send(e.dataTransfer.files); }}
        className={`rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${drag ? 'border-rose-deep bg-blush' : 'border-rose-soft bg-ivory'}`}>
        <p className="font-display text-xl">Arraste aqui as fotografias e vídeos</p>
        <p className="mb-4 text-sm text-ink-soft">Ficheiros grandes são enviados por partes, em paralelo, e retomam sozinhos se a ligação falhar.{cap && <> Plano {project.planCode}: {(['IMAGE', 'VIDEO', 'AUDIO'] as const).map((k) => `${KIND_LABEL[k].toLowerCase()} ${count(k)}/${cap[k]}`).join(' · ')}.</>}</p>
        <input ref={input} id="file-input" type="file" multiple accept={ACCEPT} className="sr-only" onChange={(e) => e.target.files && void send(e.target.files)} />
        <label htmlFor="file-input" className="btn-primary cursor-pointer">Escolher ficheiros</label>
        {jobs.map((j) => (
          <div key={j.name} className="mx-auto mt-4 max-w-md text-left" role="progressbar" aria-valuenow={j.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`A enviar ${j.name}`}>
            <p className="truncate text-xs text-ink-soft">{j.name} · {j.pct}%</p><div className="h-2 overflow-hidden rounded-full bg-blush"><div className="h-full bg-gradient-to-r from-rose-deep to-[#d98aa5] transition-all" style={{ width: `${j.pct}%` }} /></div>
          </div>
        ))}
      </div>
      {problems.length > 0 && <ErrorBox message={problems.map((p) => `${p.name}: ${p.reason}`).join(' · ')} />}

      <div><h3 className="mb-2 text-lg font-semibold">Gravar a sua voz</h3>
        <AudioRecorder disabledReason={cap && cap.AUDIO === 0 ? `O plano ${project.planCode} não inclui áudio. Escolha Premium ou Exclusivo no último passo para usar a sua voz.` : undefined}
          onUse={async (f) => { await send([f], 'audio'); toast('success', 'Gravação adicionada.'); }} /></div>

      {project.media.length === 0 ? <EmptyState title="Ainda não enviou ficheiros" text="Comece pelas fotografias de que mais gosta. Pode reordenar tudo a seguir." /> : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {project.media.map((m, i) => (
            <li key={m.id} className="flex gap-3 rounded-2xl border border-rose-soft/40 bg-ivory p-3">
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-blush">
                {m.kind === 'IMAGE' && <img src={m.url} alt={m.caption ?? m.name} className="h-full w-full object-cover" />}
                {m.kind === 'VIDEO' && <video src={m.url} className="h-full w-full object-cover" muted preload="metadata" />}
                {m.kind === 'AUDIO' && <div className="grid h-full place-items-center text-rose-deep"><NoteIcon className="h-9 w-9" /></div>}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium" title={m.name}>{m.name}</p>
                <p className="text-xs text-ink-soft">{KIND_LABEL[m.kind]} · {formatBytes(m.sizeBytes)}</p>
                {m.kind === 'AUDIO' && <audio src={m.url} controls className="mt-1 h-8 w-full" />}
                <input className="input mt-2 !py-1.5 !text-sm" placeholder="Legenda (opcional)" defaultValue={m.caption ?? ''} maxLength={90} aria-label={`Legenda de ${m.name}`} onBlur={(e) => void caption(m, e.target.value)} />
                <div className="mt-2 flex gap-1.5">
                  <button className="btn-ghost !min-h-[34px] !px-3 !py-1 text-xs" onClick={() => void move(i, -1)} disabled={i === 0} aria-label="Mover para cima">↑</button>
                  <button className="btn-ghost !min-h-[34px] !px-3 !py-1 text-xs" onClick={() => void move(i, 1)} disabled={i === project.media.length - 1} aria-label="Mover para baixo">↓</button>
                  <button className="btn-danger !min-h-[34px] !px-3 !py-1 text-xs" onClick={() => setDel(m)}>Remover</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog open={!!del} title="Remover este ficheiro?" message={`"${del?.name ?? ''}" será apagado do projeto e do armazenamento.`} confirmLabel="Remover" danger onCancel={() => setDel(null)} onConfirm={remove} />
    </StepShell>
  );
}
