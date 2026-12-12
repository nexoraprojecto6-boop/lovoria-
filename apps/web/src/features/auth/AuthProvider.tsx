'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { api, refreshSession, setAccessToken, type AuthUserDto } from '@/lib/api';

interface AuthCtx {
  user: AuthUserDto | null; loading: boolean;
  login: (email: string, password: string) => Promise<AuthUserDto>;
  register: (name: string, email: string, password: string) => Promise<AuthUserDto>;
  logout: () => Promise<void>;
  setUser: (u: AuthUserDto | null) => void;
}
const Ctx = createContext<AuthCtx | null>(null);
export const useAuth = () => { const c = useContext(Ctx); if (!c) throw new Error('useAuth fora do AuthProvider'); return c; };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUserDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    refreshSession().then((s) => { if (alive) { setUser(s?.user ?? null); setLoading(false); } });
    return () => { alive = false; };
  }, []);

  const value = useMemo<AuthCtx>(() => ({
    user, loading, setUser,
    async login(email, password) {
      const r = await api<{ user: AuthUserDto; accessToken: string }>('/auth/login', { body: { email, password }, auth: false });
      setAccessToken(r.accessToken); setUser(r.user); return r.user;
    },
    async register(name, email, password) {
      const r = await api<{ user: AuthUserDto; accessToken: string }>('/auth/register', { body: { name, email, password }, auth: false });
      setAccessToken(r.accessToken); setUser(r.user); return r.user;
    },
    async logout() {
      await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000'}/auth/logout`, { method: 'POST', credentials: 'include', headers: { 'X-Requested-With': 'lovoria' } }).catch(() => undefined);
      setAccessToken(null); setUser(null);
    },
  }), [user, loading]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Protege uma página: redireciona para o login (e para o início se não for admin quando requerido). */
export function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const allowed = !!user && (!admin || user.role === 'ADMIN');
  const redirect = useCallback(() => {
    if (loading) return;
    if (!user) router.replace(`/login?next=${encodeURIComponent(window.location.pathname)}`);
    else if (!allowed) router.replace('/dashboard');
  }, [loading, user, allowed, router]);
  useEffect(redirect, [redirect]);
  if (loading || !allowed) return <div className="container-page py-24 text-center text-ink-soft" role="status">A carregar…</div>;
  return <>{children}</>;
}
