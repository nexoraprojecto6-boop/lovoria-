'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LANGUAGE_LABELS, LANGUAGES, projectInfoSchema, type ProjectInfo } from '@lovoria/shared';
import { Field } from '@/components/ui/misc';
import { useToast } from '@/components/ui/Toast';
import { errMsg } from '@/lib/utils';
import type { StepProps } from './types';

export function StepInfo({ project, patch, next }: StepProps) {
  const toast = useToast();
  const f = useForm<ProjectInfo>({
    resolver: zodResolver(projectInfoSchema),
    defaultValues: { title: project.title, giverName: project.giverName, receiverName: project.receiverName, occasion: project.occasion, specialDate: project.specialDate, introMessage: project.introMessage, language: project.language },
  });
  const e = f.formState.errors;
  return (
    <form className="card space-y-5" noValidate onSubmit={f.handleSubmit(async (v) => { try { await patch(v); next(); } catch (err) { toast('error', errMsg(err)); } })}>
      <div><h2 className="text-2xl">Informações do presente</h2><p className="text-sm text-ink-soft">Modelo escolhido: <strong>{project.template.name}</strong></p></div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Quem oferece" error={e.giverName?.message}><input className="input" {...f.register('giverName')} /></Field>
        <Field label="Quem recebe" error={e.receiverName?.message}><input className="input" placeholder="Ex.: Ana" {...f.register('receiverName')} /></Field>
        <Field label="Ocasião" error={e.occasion?.message}><input className="input" placeholder="Ex.: Aniversário de namoro" {...f.register('occasion')} /></Field>
        <Field label="Data especial" hint="Opcional. Usada em contadores e linhas do tempo." error={e.specialDate?.message}><input className="input" type="date" {...f.register('specialDate')} /></Field>
      </div>
      <Field label="Título do presente" error={e.title?.message}><input className="input" {...f.register('title')} /></Field>
      <Field label="Mensagem inicial" hint="Aparece na capa, por baixo do título." error={e.introMessage?.message}><textarea className="input min-h-[90px]" maxLength={600} {...f.register('introMessage')} /></Field>
      <Field label="Idioma do presente"><select className="input" {...f.register('language')}>{LANGUAGES.map((l) => <option key={l} value={l}>{LANGUAGE_LABELS[l]}</option>)}</select></Field>
      <div className="flex justify-end"><button className="btn-primary" disabled={f.formState.isSubmitting}>{f.formState.isSubmitting ? 'A guardar…' : 'Guardar e continuar'}</button></div>
    </form>
  );
}
