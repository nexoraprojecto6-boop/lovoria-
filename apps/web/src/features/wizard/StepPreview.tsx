'use client';
import { useCallback, useEffect, useState } from 'react';
import type { Experience } from '@lovoria/shared';
import { api } from '@/lib/api';
import { errMsg } from '@/lib/utils';
import { ExperienceRenderer, type MediaMap } from '@/components/experience/ExperienceRenderer';
import { ErrorBox, Skeleton } from '@/components/ui/misc';
import { useToast } from '@/components/ui/Toast';
import type { StepProps } from './types';

interface Preview { experience: Experience; usingSavedExperience: boolean; media: MediaMap; planViolations: { path: string; message: string }[] }

export function StepPreview({ project, next, back, reload }: StepProps) {
  const toast = useToast();
  const [data, setData] = useState<Preview | null>(null); const [error, setError] = useState(''); const [full, setFull] = useState(false);
  const load = useCallback(() => { setData(null); api<Preview>(`/projects/${project.id}/preview`).then(setData).catch((e) => setError(errMsg(e))); }, [project.id]);
  useEffect(load, [load]);
  useEffect(() => { if (!full) return; const k = (e: KeyboardEvent) => e.key === 'Escape' && setFull(false); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [full]);

  return (
    <div className="space-y-5">
      <div className="card">
        <h2 className="text-2xl">Pré-visualização</h2>
        <p className="text-sm text-ink-soft">É assim que o presente vai aparecer. Pode voltar a qualquer passo e alterar o que quiser.</p>
        {error && <div className="mt-3"><ErrorBox message={error} /></div>}
        {data?.planViolations.length ? <ul className="mt-3 space-y-1 rounded-lg bg-gold-soft/40 p-3 text-sm">{data.planViolations.map((v) => <li key={v.message}>{v.message}</li>)}<li className="text-ink-soft">Escolha um plano superior no último passo ou ajuste a personalização.</li></ul> : null}
        {data?.usingSavedExperience && (
          <p className="mt-3 text-sm">Está a usar uma experiência guardada (por exemplo, aplicada pela IA).{' '}
            <button className="text-rose-deep underline" onClick={async () => { try { await api(`/projects/${project.id}/preview/reset`, { method: 'POST', body: {} }); await reload(); load(); toast('success', 'Composição automática reposta.'); } catch (e) { toast('error', errMsg(e)); } }}>Repor a composição automática</button></p>
        )}
      </div>
      {!data && !error && <Skeleton className="h-96" />}
      {data && (
        <div className="overflow-hidden rounded-xl3 border border-rose-soft/50 shadow-lift">
          <div className="flex items-center justify-between bg-white px-4 py-2 text-sm"><span className="text-ink-soft">Pré-visualização interativa</span><button className="btn-soft !min-h-[34px] !py-1" onClick={() => setFull(true)}>Ecrã inteiro</button></div>
          <div className="max-h-[640px] overflow-y-auto"><ExperienceRenderer experience={data.experience} media={data.media} contained /></div>
        </div>
      )}
      {full && data && (
        <div className="fixed inset-0 z-[80] overflow-y-auto bg-white" role="dialog" aria-modal="true" aria-label="Pré-visualização em ecrã inteiro">
          <button className="btn-primary fixed right-4 top-4 z-[90]" onClick={() => setFull(false)}>Fechar</button>
          <ExperienceRenderer experience={data.experience} media={data.media} />
        </div>
      )}
      <div className="flex justify-between"><button className="btn-ghost" onClick={back}>Voltar e editar</button><button className="btn-primary" onClick={next}>Escolher plano e publicar</button></div>
    </div>
  );
}
