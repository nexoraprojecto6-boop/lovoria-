'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { PALETTE_PRESETS, PROJECT_STATUS_LABELS, RELATIONSHIP_LABELS } from '@lovoria/shared';
import { api } from '@/lib/api';
import { errMsg } from '@/lib/utils';
import { RequireAuth } from '@/features/auth/AuthProvider';
import { ErrorBox, Skeleton, StatusBadge } from '@/components/ui/misc';
import { LiveCard } from '@/components/wizard/LiveCard';
import '@/styles/app-fx.css';
import { StepDecorate } from './StepDecorate';
import { StepMemories } from './StepMemories';
import { StepMessage } from './StepMessage';
import { StepPreview } from './StepPreview';
import { StepPublish } from './StepPublish';
import { StepStyle } from './StepStyle';
import { StepWhen } from './StepWhen';
import { StepWho } from './StepWho';
import type { LiveData, PlanDto, ProjectDto, StepProps } from './types';

/** Passo a passo: cada página anima a entrada e o cartão ao lado vai-se construindo com o que o cliente escreve. */
const STEPS = [
  { id: 'who', label: 'Para quem', C: StepWho, live: true }, { id: 'when', label: 'Ocasião', C: StepWhen, live: true }, { id: 'style', label: 'Estilo', C: StepStyle, live: true },
  { id: 'message', label: 'Mensagem', C: StepMessage, live: false }, { id: 'memories', label: 'Memórias', C: StepMemories, live: false }, { id: 'decorate', label: 'Decoração', C: StepDecorate, live: false },
  { id: 'preview', label: 'Pré-visualizar', C: StepPreview, live: false }, { id: 'publish', label: 'Pagamento', C: StepPublish, live: false },
] as const;

export function Wizard({ id }: { id: string }) { return <RequireAuth><Inner id={id} /></RequireAuth>; }

function Inner({ id }: { id: string }) {
  const [project, setProject] = useState<ProjectDto | null>(null); const [plans, setPlans] = useState<PlanDto[]>([]);
  const [step, setStep] = useState(0); const [dir, setDir] = useState<'fwd' | 'back'>('fwd');
  const [error, setError] = useState(''); const [initialised, setInitialised] = useState(false);
  const [live, setLiveState] = useState<LiveData>({ receiver: '', relation: '', giver: '', occasion: '', date: '', opening: '' });

  const reload = useCallback(async () => { const r = await api<{ project: ProjectDto }>(`/projects/${id}`); setProject(r.project); return r.project; }, [id]);
  useEffect(() => {
    Promise.all([reload(), api<{ plans: PlanDto[] }>('/templates/plans', { auth: false })])
      .then(([p, pl]) => {
        setPlans(pl.plans);
        if (!initialised) {
          setStep(['AWAITING_PAYMENT', 'PAID', 'PUBLISHED'].includes(p.status) ? STEPS.length - 1 : 0);
          setLiveState({ receiver: p.receiverName, relation: RELATIONSHIP_LABELS[p.relationship] ?? '', giver: p.giverName, occasion: p.occasion === p.template.name ? '' : p.occasion, date: p.specialDate, opening: (p.personalization?.opening as string | undefined) ?? '' });
          setInitialised(true);
        }
      })
      .catch((e) => setError(errMsg(e)));
  }, [reload, initialised]);

  const patch = useCallback(async (data: Record<string, unknown>) => { const r = await api<{ project: ProjectDto }>(`/projects/${id}`, { method: 'PATCH', body: data }); setProject(r.project); return r.project; }, [id]);
  const setLive = useCallback((p: Partial<LiveData>) => setLiveState((x) => ({ ...x, ...p })), []);
  const go = useCallback((to: number) => { setStep((s) => { setDir(to >= s ? 'fwd' : 'back'); return Math.max(0, Math.min(to, STEPS.length - 1)); }); window.scrollTo({ top: 0, behavior: 'smooth' }); }, []);
  const palette = useMemo(() => project?.personalization?.palette ?? project?.personalization?.design?.palette ?? PALETTE_PRESETS[0]!.colors, [project]);

  if (error) return <div className="container-page py-12"><ErrorBox message={error} /></div>;
  if (!project) return <div className="container-page space-y-4 py-12"><Skeleton className="h-10 w-64" /><Skeleton className="h-96" /></div>;
  const cur = STEPS[step]!; const Current = cur.C;
  const props: StepProps = { project, plans, patch, setProject, reload: async () => { await reload(); }, next: () => go(step + 1), back: () => go(step - 1), setLive };
  const pct = Math.round(((step + 1) / STEPS.length) * 100);

  return (
    <div className="container-page max-w-5xl py-8 sm:py-10">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl sm:text-3xl">{project.title}</h1><StatusBadge status={project.status} label={PROJECT_STATUS_LABELS[project.status]} /></div>

      <div className="mb-6" role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={STEPS.length} aria-label={`Passo ${step + 1} de ${STEPS.length}: ${cur.label}`}>
        <div className="h-2 overflow-hidden rounded-full bg-blush"><div className="h-full rounded-full bg-gradient-to-r from-rose-deep to-[#d98aa5] transition-all duration-700" style={{ width: `${pct}%` }} /></div>
        <ol className="mt-3 flex gap-1 overflow-x-auto pb-1">
          {STEPS.map((s, i) => (
            <li key={s.id} className="shrink-0"><button onClick={() => go(i)} disabled={i > step + 1 && project.status === 'DRAFT'} aria-current={i === step ? 'step' : undefined}
              className={`rounded-full px-3.5 py-1.5 text-sm transition ${i === step ? 'bg-rose-deep text-white shadow-soft' : i < step ? 'bg-blush text-rose-deep' : 'border border-rose-soft/50 bg-white text-ink-soft'}`}>{i + 1}. {s.label}</button></li>
          ))}
        </ol>
      </div>

      <div className={cur.live ? 'grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]' : ''}>
        <div key={cur.id} className={dir === 'fwd' ? 'lov-step-in-fwd' : 'lov-step-in-back'}><Current {...props} /></div>
        {cur.live && <aside className="lg:sticky lg:top-6" aria-label="Pré-visualização do cartão"><LiveCard d={live} palette={palette} /></aside>}
      </div>
    </div>
  );
}
