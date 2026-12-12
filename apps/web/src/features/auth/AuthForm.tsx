'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema } from '@lovoria/shared';
import { api } from '@/lib/api';
import { errMsg } from '@/lib/utils';
import { Field, ErrorBox } from '@/components/ui/misc';
import { useAuth } from './AuthProvider';

const safeNext = (n: string | null) => (n && n.startsWith('/') && !n.startsWith('//') ? n : '/dashboard');

export function LoginForm() {
  const { login } = useAuth(); const router = useRouter(); const next = safeNext(useSearchParams().get('next'));
  const [error, setError] = useState('');
  const f = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });
  return (
    <form className="space-y-5" noValidate onSubmit={f.handleSubmit(async (v) => { setError(''); try { const u = await login(v.email, v.password); router.replace(u.role === 'ADMIN' && next === '/dashboard' ? '/admin' : next); } catch (e) { setError(errMsg(e)); } })}>
      {error && <ErrorBox message={error} />}
      <Field label="Email" error={f.formState.errors.email?.message}><input className="input" type="email" autoComplete="email" {...f.register('email')} /></Field>
      <Field label="Palavra-passe" error={f.formState.errors.password?.message}><input className="input" type="password" autoComplete="current-password" {...f.register('password')} /></Field>
      <button className="btn-primary w-full" disabled={f.formState.isSubmitting}>{f.formState.isSubmitting ? 'A entrar…' : 'Entrar'}</button>
      <p className="text-center text-sm"><Link href="/forgot-password" className="text-rose-deep underline">Esqueci a palavra-passe</Link></p>
      <p className="text-center text-sm text-ink-soft">Ainda não tem conta? <Link href={`/register?next=${encodeURIComponent(next)}`} className="text-rose-deep underline">Criar conta</Link></p>
    </form>
  );
}

export function RegisterForm() {
  const { register: signUp } = useAuth(); const router = useRouter(); const next = safeNext(useSearchParams().get('next'));
  const [error, setError] = useState('');
  const f = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema) });
  return (
    <form className="space-y-5" noValidate onSubmit={f.handleSubmit(async (v) => { setError(''); try { await signUp(v.name, v.email, v.password); router.replace(next); } catch (e) { setError(errMsg(e)); } })}>
      {error && <ErrorBox message={error} />}
      <Field label="Nome" error={f.formState.errors.name?.message}><input className="input" autoComplete="name" {...f.register('name')} /></Field>
      <Field label="Email" error={f.formState.errors.email?.message}><input className="input" type="email" autoComplete="email" {...f.register('email')} /></Field>
      <Field label="Palavra-passe" hint="Mínimo de 10 caracteres, com letras e números." error={f.formState.errors.password?.message}><input className="input" type="password" autoComplete="new-password" {...f.register('password')} /></Field>
      <button className="btn-primary w-full" disabled={f.formState.isSubmitting}>{f.formState.isSubmitting ? 'A criar conta…' : 'Criar conta'}</button>
      <p className="text-center text-sm text-ink-soft">Já tem conta? <Link href="/login" className="text-rose-deep underline">Entrar</Link></p>
    </form>
  );
}

export function ForgotForm() {
  const [done, setDone] = useState(false); const [error, setError] = useState('');
  const f = useForm<z.infer<typeof forgotPasswordSchema>>({ resolver: zodResolver(forgotPasswordSchema) });
  if (done) return <p role="status" className="rounded-xl bg-blush p-4 text-sm">Se o email existir, enviámos instruções para repor a palavra-passe. Verifique a caixa de entrada.</p>;
  return (
    <form className="space-y-5" noValidate onSubmit={f.handleSubmit(async (v) => { setError(''); try { await api('/auth/forgot-password', { body: v, auth: false }); setDone(true); } catch (e) { setError(errMsg(e)); } })}>
      {error && <ErrorBox message={error} />}
      <Field label="Email da conta" error={f.formState.errors.email?.message}><input className="input" type="email" autoComplete="email" {...f.register('email')} /></Field>
      <button className="btn-primary w-full" disabled={f.formState.isSubmitting}>Enviar instruções</button>
    </form>
  );
}

export function ResetForm() {
  const token = useSearchParams().get('token') ?? ''; const router = useRouter();
  const [error, setError] = useState('');
  const f = useForm<{ password: string }>({ resolver: zodResolver(resetPasswordSchema.pick({ password: true })) });
  if (!token) return <ErrorBox message="Link inválido. Peça um novo link de recuperação." />;
  return (
    <form className="space-y-5" noValidate onSubmit={f.handleSubmit(async (v) => { setError(''); try { await api('/auth/reset-password', { body: { token, password: v.password }, auth: false }); router.replace('/login'); } catch (e) { setError(errMsg(e)); } })}>
      {error && <ErrorBox message={error} />}
      <Field label="Nova palavra-passe" hint="Mínimo de 10 caracteres, com letras e números." error={f.formState.errors.password?.message}><input className="input" type="password" autoComplete="new-password" {...f.register('password')} /></Field>
      <button className="btn-primary w-full" disabled={f.formState.isSubmitting}>Guardar nova palavra-passe</button>
    </form>
  );
}
