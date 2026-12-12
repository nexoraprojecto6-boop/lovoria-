'use client';
import { useState } from 'react';
import { PLAN_CODES } from '@lovoria/shared';
import { api } from '@/lib/api';
import { errMsg } from '@/lib/utils';
import { ConfirmDialog } from '@/components/ui/Confirm';
import { ErrorBox, Skeleton, Field } from '@/components/ui/misc';
import { useToast } from '@/components/ui/Toast';
import { useApi } from './hooks';

interface Cat { id: string; slug: string; name: string; description: string; sortOrder: number }
interface Tpl { id: string; slug: string; name: string; categoryId: string; description: string; style: string; minPlan: string; priceKz: number | null; features: string[]; config: Record<string, unknown>; active: boolean; sortOrder: number; category: Cat; _count: { projects: number } }

export function Templates() {
  const cats = useApi<{ categories: Cat[] }>('/admin/categories'); const tpls = useApi<{ templates: Tpl[] }>('/admin/templates');
  const toast = useToast(); const [edit, setEdit] = useState<Partial<Tpl> | null>(null); const [catEdit, setCatEdit] = useState<Partial<Cat> | null>(null); const [del, setDel] = useState<Tpl | null>(null);
  const run = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast('success', ok); await Promise.all([cats.reload(), tpls.reload()]); } catch (e) { toast('error', errMsg(e)); } };

  const saveTpl = () => run(async () => {
    const t = edit!; const body = { slug: t.slug, name: t.name, categoryId: t.categoryId, description: t.description, style: t.style, minPlan: t.minPlan ?? 'ESSENTIAL', priceKz: t.priceKz ?? null, features: t.features ?? [], config: t.config ?? {}, active: t.active ?? true, sortOrder: Number(t.sortOrder ?? 0) };
    await api(t.id ? `/admin/templates/${t.id}` : '/admin/templates', { method: t.id ? 'PUT' : 'POST', body }); setEdit(null);
  }, 'Modelo guardado.');
  const saveCat = () => run(async () => { const c = catEdit!; const body = { slug: c.slug, name: c.name, description: c.description ?? '', sortOrder: Number(c.sortOrder ?? 0) }; await api(c.id ? `/admin/categories/${c.id}` : '/admin/categories', { method: c.id ? 'PUT' : 'POST', body }); setCatEdit(null); }, 'Categoria guardada.');

  if (tpls.error) return <ErrorBox message={tpls.error} />;
  if (!tpls.data || !cats.data) return <Skeleton className="h-60" />;
  return (
    <div className="space-y-8">
      <section className="space-y-3"><div className="flex items-center justify-between"><h2 className="text-2xl">Categorias</h2><button className="btn-soft !min-h-[38px] !py-1.5" onClick={() => setCatEdit({ sortOrder: cats.data!.categories.length + 1 })}>Nova categoria</button></div>
        <ul className="flex flex-wrap gap-2">{cats.data.categories.map((c) => <li key={c.id}><button className="btn-ghost !min-h-[36px] !py-1" onClick={() => setCatEdit(c)}>{c.name}</button></li>)}</ul></section>
      <section className="space-y-3"><div className="flex items-center justify-between"><h2 className="text-2xl">Modelos</h2><button className="btn-primary !min-h-[38px] !py-1.5" onClick={() => setEdit({ minPlan: 'ESSENTIAL', active: true, features: [], sortOrder: tpls.data!.templates.length + 1, categoryId: cats.data!.categories[0]?.id })}>Novo modelo</button></div>
        <div className="overflow-x-auto rounded-xl2 border border-rose-soft/40 bg-white shadow-soft"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-blush/60 text-ink-soft"><tr>{['Modelo', 'Categoria', 'Plano mín.', 'Preço próprio', 'Usos', 'Ativo', ''].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>{tpls.data.templates.map((t) => (<tr key={t.id} className="border-t border-rose-soft/30"><td className="px-4 py-3">{t.name}</td><td className="px-4 py-3">{t.category.name}</td><td className="px-4 py-3">{t.minPlan}</td><td className="px-4 py-3">{t.priceKz ?? '—'}</td><td className="px-4 py-3">{t._count.projects}</td>
            <td className="px-4 py-3"><input type="checkbox" className="h-5 w-5 accent-rose-deep" checked={t.active} aria-label={`Ativar ${t.name}`} onChange={(e) => void run(() => api(`/admin/templates/${t.id}/active`, { method: 'PATCH', body: { active: e.target.checked } }), e.target.checked ? 'Modelo ativado.' : 'Modelo desativado.')} /></td>
            <td className="space-x-3 px-4 py-3 text-right"><button className="text-rose-deep underline" onClick={() => setEdit(t)}>Editar</button><button className="text-ruby underline" onClick={() => setDel(t)}>Eliminar</button></td></tr>))}</tbody></table></div></section>

      {edit && (
        <div className="card space-y-4"><h3 className="text-xl">{edit.id ? 'Editar modelo' : 'Novo modelo'}</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome"><input className="input" value={edit.name ?? ''} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label="Identificador (slug)" hint="minúsculas e hífenes"><input className="input" value={edit.slug ?? ''} onChange={(e) => setEdit({ ...edit, slug: e.target.value })} /></Field>
            <Field label="Categoria"><select className="input" value={edit.categoryId ?? ''} onChange={(e) => setEdit({ ...edit, categoryId: e.target.value })}>{cats.data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
            <Field label="Estilo visual"><input className="input" value={edit.style ?? ''} onChange={(e) => setEdit({ ...edit, style: e.target.value })} /></Field>
            <Field label="Plano mínimo"><select className="input" value={edit.minPlan} onChange={(e) => setEdit({ ...edit, minPlan: e.target.value })}>{PLAN_CODES.map((p) => <option key={p}>{p}</option>)}</select></Field>
            <Field label="Preço próprio (Kz, opcional)"><input className="input" type="number" min={0} value={edit.priceKz ?? ''} onChange={(e) => setEdit({ ...edit, priceKz: e.target.value ? Number(e.target.value) : null })} /></Field>
          </div>
          <Field label="Descrição"><textarea className="input" value={edit.description ?? ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
          <Field label="Recursos (um por linha)"><textarea className="input" value={(edit.features ?? []).join('\n')} onChange={(e) => setEdit({ ...edit, features: e.target.value.split('\n').map((x) => x.trim()).filter(Boolean) })} /></Field>
          <Field label="Configuração de personalização (JSON)" hint="Estrutura do modelo: tema, paleta, blueprint de blocos e textos de arranque."><textarea className="input font-mono text-xs" rows={8} defaultValue={JSON.stringify(edit.config ?? {}, null, 2)} onChange={(e) => { try { setEdit({ ...edit, config: JSON.parse(e.target.value) }); } catch { /* aguarda JSON válido */ } }} /></Field>
          <div className="flex gap-3"><button className="btn-primary" onClick={() => void saveTpl()}>Guardar</button><button className="btn-ghost" onClick={() => setEdit(null)}>Cancelar</button></div></div>
      )}
      {catEdit && (
        <div className="card space-y-4"><h3 className="text-xl">{catEdit.id ? 'Editar categoria' : 'Nova categoria'}</h3>
          <div className="grid gap-4 sm:grid-cols-3"><Field label="Nome"><input className="input" value={catEdit.name ?? ''} onChange={(e) => setCatEdit({ ...catEdit, name: e.target.value })} /></Field><Field label="Slug"><input className="input" value={catEdit.slug ?? ''} onChange={(e) => setCatEdit({ ...catEdit, slug: e.target.value })} /></Field><Field label="Ordem"><input className="input" type="number" value={catEdit.sortOrder ?? 0} onChange={(e) => setCatEdit({ ...catEdit, sortOrder: Number(e.target.value) })} /></Field></div>
          <Field label="Descrição"><input className="input" value={catEdit.description ?? ''} onChange={(e) => setCatEdit({ ...catEdit, description: e.target.value })} /></Field>
          <div className="flex gap-3"><button className="btn-primary" onClick={() => void saveCat()}>Guardar</button><button className="btn-ghost" onClick={() => setCatEdit(null)}>Cancelar</button>
            {catEdit.id && <button className="btn-danger ml-auto" onClick={() => void run(async () => { await api(`/admin/categories/${catEdit.id}`, { method: 'DELETE' }); setCatEdit(null); }, 'Categoria eliminada.')}>Eliminar</button>}</div></div>
      )}
      <ConfirmDialog open={!!del} title="Eliminar modelo?" message={`"${del?.name}" será eliminado. Se já foi usado em projetos, desative-o em vez de eliminar.`} confirmLabel="Eliminar" danger onCancel={() => setDel(null)} onConfirm={() => { const d = del!; setDel(null); void run(() => api(`/admin/templates/${d.id}`, { method: 'DELETE' }), 'Modelo eliminado.'); }} />
    </div>
  );
}
