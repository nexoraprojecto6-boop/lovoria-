'use client';
import { useRef, useState } from 'react';
import { MIME_BY_KIND, TEXT_LIMITS, type ContentText } from '@lovoria/shared';
import { api, uploadMedia, type MediaDto } from '@/lib/api';
import { errMsg, formatBytes, uid } from '@/lib/utils';
import { ConfirmDialog } from '@/components/ui/Confirm';
import { EmptyState, ErrorBox } from '@/components/ui/misc';
import { useToast } from '@/components/ui/Toast';
import type { StepProps } from './types';
import { NoteIcon } from '@/components/experience/ornaments';

const ACCEPT = Object.values(MIME_BY_KIND).flat().join(',');
const LIMIT: Record<ContentText['kind'], number> = { letter: TEXT_LIMITS.letter, message: TEXT_LIMITS.message, story: TEXT_LIMITS.story, date: TEXT_LIMITS.caption };
const KIND_LABEL = { IMAGE: 'Fotografias', VIDEO: 'Vídeos', AUDIO: 'Áudios' } as const;

export function StepContent({ project, plans, patch, reload, next, back }: StepProps) {
  const toast = useToast();
  const limits = plans.find((p) => p.code === project.planCode)?.limits;
  const [progress, setProgress] = useState<number | null>(null);
  const [problems, setProblems] = useState<{ name: string; reason: string }[]>([]);
  const [drag, setDrag] = useState(false);
  const [del, setDel] = useState<MediaDto | null>(null);
  const [texts, setTexts] = useState<ContentText[]>(project.content.texts ?? []);
  const [saving, setSaving] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const send = async (list: FileList | File[]) => {
    const files = Array.from(list); if (!files.length) return;
    setProblems([]); setProgress(0);
    try {
      for (let i = 0; i < files.length; i += 10) {
        const r = await uploadMedia(project.id, files.slice(i, i + 10), setProgress);
        if (r.rejected.length) setProblems((p) => [...p, ...r.rejected]);
      }
      await reload();
    } catch (e) { setProblems([{ name: 'Envio', reason: errMsg(e) }]); } finally { setProgress(null); if (input.current) input.current.value = ''; }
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

  const setText = (id: string, p: Partial<ContentText>) => setTexts((t) => t.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const addText = (kind: ContentText['kind']) => setTexts((t) => [...t, { id: uid(), kind, body: '' }]);
  const save = async (go: boolean) => {
    setSaving(true);
    try {
      const cleaned = texts.filter((t) => t.body.trim() || t.date);
      await patch({ content: { texts: cleaned.map((t) => ({ ...t, title: t.title || undefined, date: t.date || undefined })) } });
      if (go) next(); else toast('success', 'Textos guardados.');
    } catch (e) { toast('error', errMsg(e)); } finally { setSaving(false); }
  };

  const count = (k: MediaDto['kind']) => project.media.filter((m) => m.kind === k).length;
  const cap = limits ? { IMAGE: limits.photos, VIDEO: limits.videos, AUDIO: limits.audios } : null;

  return (
    <div className="space-y-6">
      <section className="card space-y-4">
        <div><h2 className="text-2xl">Fotografias, vídeos e áudios</h2>
          <p className="text-sm text-ink-soft">Formatos: JPG, PNG, WebP, GIF, MP4, MOV, WebM, MP3, M4A, OGG e WAV. {cap && <>Plano {project.planCode}: {(['IMAGE', 'VIDEO', 'AUDIO'] as const).map((k) => `${KIND_LABEL[k].toLowerCase()} ${count(k)}/${cap[k]}`).join(' · ')}.</>}</p></div>
        <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); void send(e.dataTransfer.files); }}
          className={`rounded-xl2 border-2 border-dashed px-6 py-10 text-center transition ${drag ? 'border-rose-deep bg-blush' : 'border-rose-soft bg-ivory'}`}>
          <p className="font-display text-lg">Arraste os ficheiros para aqui</p>
          <p className="mb-4 text-sm text-ink-soft">ou escolha-os no seu dispositivo</p>
          <input ref={input} id="file-input" type="file" multiple accept={ACCEPT} className="sr-only" onChange={(e) => e.target.files && void send(e.target.files)} />
          <label htmlFor="file-input" className="btn-primary cursor-pointer focus-within:outline">Escolher ficheiros</label>
          {progress !== null && <div className="mx-auto mt-5 max-w-sm" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso do envio"><div className="h-2 overflow-hidden rounded-full bg-blush"><div className="h-full bg-rose-deep transition-all" style={{ width: `${progress}%` }} /></div><p className="mt-1 text-xs text-ink-soft">A enviar… {progress}%</p></div>}
        </div>
        {problems.length > 0 && <ErrorBox message={problems.map((p) => `${p.name}: ${p.reason}`).join(' · ')} />}
        {project.media.length === 0 ? <EmptyState title="Ainda não enviou ficheiros" text="Comece pelas fotografias de que mais gosta. Pode reordenar tudo a seguir." /> : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {project.media.map((m, i) => (
              <li key={m.id} className="flex gap-3 rounded-xl2 border border-rose-soft/40 bg-ivory p-3">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-blush">
                  {m.kind === 'IMAGE' && <img src={m.url} alt={m.caption ?? m.name} className="h-full w-full object-cover" />}
                  {m.kind === 'VIDEO' && <video src={m.url} className="h-full w-full object-cover" muted preload="metadata" />}
                  {m.kind === 'AUDIO' && <div className="grid h-full place-items-center text-rose-deep"><NoteIcon className="h-9 w-9" /></div>}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium" title={m.name}>{m.name}</p>
                  <p className="text-xs text-ink-soft">{KIND_LABEL[m.kind]} · {formatBytes(m.sizeBytes)}</p>
                  <input className="input mt-2 !py-1.5 !text-sm" placeholder="Legenda (opcional)" defaultValue={m.caption ?? ''} maxLength={200} aria-label={`Legenda de ${m.name}`} onBlur={(e) => void caption(m, e.target.value)} />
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
      </section>

      <section className="card space-y-4">
        <div><h2 className="text-2xl">Cartas, mensagens e histórias</h2><p className="text-sm text-ink-soft">Escreva com as suas palavras. É isto que dá alma ao presente.</p></div>
        {texts.map((t) => (
          <div key={t.id} className="space-y-3 rounded-xl2 border border-rose-soft/40 bg-ivory p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="badge bg-blush text-rose-deep">{{ letter: 'Carta', message: 'Mensagem', story: 'História', date: 'Data' }[t.kind]}</span>
              <button className="text-sm text-ruby underline" onClick={() => setTexts((x) => x.filter((y) => y.id !== t.id))}>Remover</button>
            </div>
            <input className="input" placeholder={t.kind === 'date' ? 'Título do momento (ex.: Primeiro encontro)' : 'Título (opcional)'} value={t.title ?? ''} maxLength={TEXT_LIMITS.heading} onChange={(e) => setText(t.id, { title: e.target.value })} aria-label="Título" />
            {t.kind === 'date' && <input className="input" type="date" value={t.date ?? ''} onChange={(e) => setText(t.id, { date: e.target.value })} aria-label="Data" />}
            <textarea className="input min-h-[120px]" placeholder={t.kind === 'letter' ? 'Querido(a)…' : 'Escreva aqui…'} value={t.body} maxLength={LIMIT[t.kind]} onChange={(e) => setText(t.id, { body: e.target.value })} aria-label="Texto" />
            <p className={`text-right text-xs ${t.body.length > LIMIT[t.kind] * 0.9 ? 'text-ruby' : 'text-ink-soft'}`} aria-live="polite">{t.body.length}/{LIMIT[t.kind]} caracteres. As frases são organizadas e reforçadas automaticamente, sem emojis.</p>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          {(['letter', 'message', 'story', 'date'] as const).map((k) => <button key={k} className="btn-soft !min-h-[38px] !py-1.5" onClick={() => addText(k)}>+ {{ letter: 'Carta', message: 'Mensagem', story: 'História', date: 'Data especial' }[k]}</button>)}
        </div>
      </section>

      <div className="flex justify-between"><button className="btn-ghost" onClick={back}>Voltar</button><div className="flex gap-3"><button className="btn-ghost" onClick={() => void save(false)} disabled={saving}>Guardar textos</button><button className="btn-primary" onClick={() => void save(true)} disabled={saving}>Guardar e continuar</button></div></div>
      <ConfirmDialog open={!!del} title="Remover este ficheiro?" message={`"${del?.name ?? ''}" será apagado do projeto e do armazenamento.`} confirmLabel="Remover" danger onCancel={() => setDel(null)} onConfirm={remove} />
    </div>
  );
}
