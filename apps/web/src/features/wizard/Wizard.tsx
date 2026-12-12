'use client';
import { useCallback, useEffect, useState } from 'react';
import { PROJECT_STATUS_LABELS } from '@lovoria/shared';
import { api } from '@/lib/api';
import { errMsg } from '@/lib/utils';
import { RequireAuth } from '@/features/auth/AuthProvider';
import { ErrorBox, Skeleton, StatusBadge } from '@/components/ui/misc';
import { StepAI } from './StepAI';
import { StepContent } from './StepContent';
import { StepInfo } from './StepInfo';
import { StepPersonalize } from './StepPersonalize';
import { StepPreview } from './StepPreview';
import { StepPublish } from './StepPublish';
import type { PlanDto, ProjectDto, StepProps } from './types';

const STEPS = [
  { id: 'info', label: 'Informações', C: StepInfo }, { id: 'content', label: 'Conteúdos', C: StepContent }, { id: 'personalize', label: 'Personalização', C: StepPersonalize },
  { id: 'ai', label: 'IA', C: StepAI }, { id: 'preview', label: 'Pré-visualização', C: StepPreview }, { id: 'publish', label: 'Publicação', C: StepPublish },
] as const;

export function Wizard({ id }: { id: string }) { return <RequireAuth><Inner id={id} /></RequireAuth>; }

function Inner({ id }: { id: string }) {
  const [project, setProject] = useState<ProjectDto | null>(null); const [plans, setPlans] = useState<PlanDto[]>([]);
  const [step, setStep] = useState(0); const [error, setError] = useState(''); const [initialised, setInitialised] = useState(false);

  const reload = useCallback(async () => { const r = await api<{ project: ProjectDto }>(`/projects/${id}`); setProject(r.project); return r.project; }, [id]);
  useEffect(() => {
    Promise.all([reload(), api<{ plans: PlanDto[] }>('/templates/plans', { auth: false })])
      .then(([p, pl]) => { setPlans(pl.plans); if (!initialised) { setStep(['AWAITING_PAYMENT', 'PAID', 'PUBLISHED'].includes(p.status) ? 5 : 0); setInitialised(true); } })
      .catch((e) => setError(errMsg(e)));
  }, [reload, initialised]);

  const patch = useCallback(async (data: Record<string, unknown>) => { const r = await api<{ project: ProjectDto }>(`/projects/${id}`, { method: 'PATCH', body: data }); setProject(r.project); return r.project; }, [id]);

  if (error) return <div className="container-page py-12"><ErrorBox message={error} /></div>;
  if (!project) return <div className="container-page space-y-4 py-12"><Skeleton className="h-10 w-64" /><Skeleton className="h-96" /></div>;
  const Current = STEPS[step]!.C;
  const props: StepProps = { project, plans, patch, setProject, reload: async () => { await reload(); }, next: () => { setStep((s) => Math.min(s + 1, STEPS.length - 1)); window.scrollTo({ top: 0 }); }, back: () => { setStep((s) => Math.max(s - 1, 0)); window.scrollTo({ top: 0 }); } };

  return (
    <div className="container-page max-w-4xl py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">{project.title}</h1><StatusBadge status={project.status} label={PROJECT_STATUS_LABELS[project.status]} /></div>
      <ol className="mb-8 flex gap-1 overflow-x-auto pb-2" aria-label="Passos">
        {STEPS.map((s, i) => (
          <li key={s.id} className="shrink-0"><button onClick={() => setStep(i)} aria-current={i === step ? 'step' : undefined}
            className={`rounded-full px-4 py-2 text-sm ${i === step ? 'bg-rose-deep text-white' : i < step ? 'bg-blush text-rose-deep' : 'bg-white text-ink-soft border border-rose-soft/50'}`}>{i + 1}. {s.label}</button></li>
        ))}
      </ol>
      <Current key={STEPS[step]!.id} {...props} />
    </div>
  );
}
