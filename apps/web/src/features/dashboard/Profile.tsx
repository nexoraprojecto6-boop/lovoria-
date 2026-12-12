'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { api } from '@/lib/api';
import { errMsg } from '@/lib/utils';
import { RequireAuth, useAuth } from '@/features/auth/AuthProvider';
import { ErrorBox, Field } from '@/components/ui/misc';
import { useToast } from '@/components/ui/Toast';
import { DashboardNav } from './DashboardHome';

export function ProfilePage() { return <RequireAuth><Inner /></RequireAuth>; }

function Inner() {
  const { user, setUser } = useAuth(); const toast = useToast(); const [error, setError] = useState('');
  const f = useForm<{ name: string; currentPassword: string; newPassword: string }>({ defaultValues: { name: user?.name ?? '', currentPassword: '', newPassword: '' } });
  return (
    <div className="container-page py-12">
      <h1 className="mb-6 text-3xl">Perfil</h1>
      <DashboardNav active="profile" />
      <form className="card max-w-lg space-y-5" onSubmit={f.handleSubmit(async (v) => {
        setError('');
        try {
          const body: Record<string, string> = { name: v.name };
          if (v.newPassword) { body.newPassword = v.newPassword; body.currentPassword = v.currentPassword; }
          const r = await api<{ user: NonNullable<typeof user> }>('/users/me', { method: 'PATCH', body });
          setUser(r.user); f.reset({ name: r.user.name, currentPassword: '', newPassword: '' }); toast('success', 'Perfil atualizado.');
          if (v.newPassword) toast('info', 'Por segurança, terá de iniciar sessão novamente nos outros dispositivos.');
        } catch (e) { setError(errMsg(e)); }
      })}>
        {error && <ErrorBox message={error} />}
        <Field label="Email"><input className="input bg-blush/40" value={user?.email ?? ''} readOnly /></Field>
        <Field label="Nome"><input className="input" {...f.register('name', { required: true, minLength: 2 })} /></Field>
        <fieldset className="space-y-4 rounded-xl border border-rose-soft/50 p-4"><legend className="px-2 text-sm font-medium">Alterar palavra-passe (opcional)</legend>
          <Field label="Palavra-passe atual"><input className="input" type="password" autoComplete="current-password" {...f.register('currentPassword')} /></Field>
          <Field label="Nova palavra-passe" hint="Mínimo de 10 caracteres, com letras e números."><input className="input" type="password" autoComplete="new-password" {...f.register('newPassword')} /></Field>
        </fieldset>
        <button className="btn-primary" disabled={f.formState.isSubmitting}>Guardar alterações</button>
      </form>
    </div>
  );
}
