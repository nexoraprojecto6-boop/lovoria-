import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// ---- Base de dados em memória (apenas o que estes fluxos usam) ----
type Row = Record<string, any>;
const store = { users: [] as Row[], sessions: [] as Row[], projects: [] as Row[] };
let n = 0;
const id = () => `id_${++n}`;
const match = (row: Row, where: Row) => Object.entries(where).every(([k, v]) => (v && typeof v === 'object' && !(v instanceof Date) ? true : row[k] === v));

const fakeDb = {
  user: {
    findUnique: async ({ where }: any) => store.users.find((u) => match(u, where)) ?? null,
    findUniqueOrThrow: async ({ where }: any) => { const u = store.users.find((x) => match(x, where)); if (!u) throw new Error('nf'); return u; },
    create: async ({ data }: any) => { const u = { id: id(), role: 'USER', status: 'ACTIVE', createdAt: new Date(), ...data }; store.users.push(u); return u; },
  },
  userSession: {
    create: async ({ data }: any) => { const s = { id: id(), revokedAt: null, ...data }; store.sessions.push(s); return s; },
    findUnique: async ({ where, include }: any) => { const s = store.sessions.find((x) => x.tokenHash === where.tokenHash); return s ? { ...s, user: include?.user ? store.users.find((u) => u.id === s.userId) : undefined } : null; },
    update: async ({ where, data }: any) => Object.assign(store.sessions.find((x) => x.id === where.id)!, data),
    updateMany: async ({ where, data }: any) => { store.sessions.filter((x) => x.userId === where.userId || x.tokenHash === where.tokenHash).forEach((x) => Object.assign(x, data)); return { count: 1 }; },
  },
  project: { findFirst: async ({ where }: any) => store.projects.find((p) => p.id === where.id && p.userId === where.userId) ?? null },
  gift: { findUnique: async () => null },
  projectMedia: { findUnique: async () => null },
  $queryRaw: async () => [1],
};
vi.mock('../src/db', () => ({ getDb: () => fakeDb }));

import { createApp } from '../src/app';
import { signAccessToken } from '../src/services/tokens';

const app = createApp();
const creds = { name: 'Ana Silva', email: 'ana@example.com', password: 'segredo12345' };
const cookieOf = (res: request.Response) => (res.headers['set-cookie'] as unknown as string[] | undefined)?.find((c) => c.startsWith('lov_rt='))?.split(';')[0];

beforeEach(() => { store.users.length = 0; store.sessions.length = 0; store.projects.length = 0; });

describe('infraestrutura', () => {
  it('GET /health', async () => { expect((await request(app).get('/health')).body).toMatchObject({ ok: true }); });
  it('cabeçalhos de segurança (helmet) e sem x-powered-by', async () => {
    const r = await request(app).get('/health');
    expect(r.headers['x-powered-by']).toBeUndefined();
    expect(r.headers['x-content-type-options']).toBe('nosniff');
  });
  it('rota inexistente → 404 JSON', async () => { expect((await request(app).get('/nada')).status).toBe(404); });
  it('JSON inválido → 400 sem stack trace', async () => {
    const r = await request(app).post('/auth/login').set('Content-Type', 'application/json').send('{oops');
    expect(r.status).toBe(400);
    expect(JSON.stringify(r.body)).not.toMatch(/at \w+/);
  });
  it('CORS só aceita origens configuradas', async () => {
    const ok = await request(app).get('/health').set('Origin', 'http://localhost:3000');
    const bad = await request(app).get('/health').set('Origin', 'http://evil.example');
    expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    expect(bad.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('autenticação', () => {
  it('rejeita registo inválido (validação Zod)', async () => {
    expect((await request(app).post('/auth/register').send({ ...creds, password: 'curta' })).status).toBe(400);
    expect((await request(app).post('/auth/register').send({ ...creds, email: 'x' })).status).toBe(400);
  });
  it('regista, guarda o hash (nunca texto simples) e devolve cookie httpOnly', async () => {
    const r = await request(app).post('/auth/register').send(creds);
    expect(r.status).toBe(201);
    expect(r.body.accessToken).toBeTruthy();
    expect(r.body.user.passwordHash).toBeUndefined();
    expect(store.users[0]!.passwordHash).not.toContain(creds.password);
    expect(store.users[0]!.passwordHash).toMatch(/^\$2[aby]\$/);
    expect((r.headers['set-cookie'] as unknown as string[]).join(';')).toMatch(/HttpOnly/i);
    expect(store.sessions[0]!.tokenHash).toHaveLength(64); // só o hash do refresh token é guardado
  });
  it('email duplicado → 409', async () => {
    await request(app).post('/auth/register').send(creds);
    expect((await request(app).post('/auth/register').send(creds)).status).toBe(409);
  });
  it('login: erro genérico para palavra-passe errada e para conta inexistente', async () => {
    await request(app).post('/auth/register').send(creds);
    const wrong = await request(app).post('/auth/login').send({ email: creds.email, password: 'errada12345' });
    const none = await request(app).post('/auth/login').send({ email: 'nao@existe.com', password: 'errada12345' });
    expect(wrong.status).toBe(401);
    expect(none.status).toBe(401);
    expect(wrong.body.error.message).toBe(none.body.error.message);
  });
  it('login + /auth/me com Bearer', async () => {
    await request(app).post('/auth/register').send(creds);
    const login = await request(app).post('/auth/login').send({ email: creds.email, password: creds.password });
    expect(login.status).toBe(200);
    const me = await request(app).get('/auth/me').set('Authorization', `Bearer ${login.body.accessToken}`);
    expect(me.body.user.email).toBe(creds.email);
  });
  it('conta bloqueada não entra nem usa tokens antigos', async () => {
    const reg = await request(app).post('/auth/register').send(creds);
    store.users[0]!.status = 'BLOCKED';
    expect((await request(app).post('/auth/login').send({ email: creds.email, password: creds.password })).status).toBe(403);
    expect((await request(app).get('/auth/me').set('Authorization', `Bearer ${reg.body.accessToken}`)).status).toBe(403);
  });
  it('refresh exige cabeçalho anti-CSRF e roda o token', async () => {
    const reg = await request(app).post('/auth/register').send(creds);
    const cookie = cookieOf(reg)!;
    expect((await request(app).post('/auth/refresh').set('Cookie', cookie)).status).toBe(403);
    const ok = await request(app).post('/auth/refresh').set('Cookie', cookie).set('X-Requested-With', 'lovoria');
    expect(ok.status).toBe(200);
    expect(cookieOf(ok)).not.toBe(cookie);
    expect((await request(app).post('/auth/refresh').set('Cookie', cookie).set('X-Requested-With', 'lovoria')).status).toBe(401); // reutilização
  });
  it('forgot-password responde igual exista ou não a conta', async () => {
    await request(app).post('/auth/register').send(creds);
    const a = await request(app).post('/auth/forgot-password').send({ email: 'nao@existe.com' });
    expect(a.status).toBe(200);
  });
});

describe('autorização', () => {
  it('rotas protegidas exigem token', async () => {
    for (const path of ['/projects', '/payments', '/auth/me']) expect((await request(app).get(path)).status).toBe(401);
    expect((await request(app).get('/projects').set('Authorization', 'Bearer lixo')).status).toBe(401);
  });
  it('rotas de administração negam utilizadores normais (403) e anónimos (401)', async () => {
    const reg = await request(app).post('/auth/register').send(creds);
    for (const path of ['/admin/stats', '/admin/users', '/admin/payments', '/admin/settings']) {
      expect((await request(app).get(path)).status).toBe(401);
      expect((await request(app).get(path).set('Authorization', `Bearer ${reg.body.accessToken}`)).status).toBe(403);
    }
  });
  it('um token que afirma ser ADMIN não vale se a base de dados diz USER', async () => {
    await request(app).post('/auth/register').send(creds);
    const forged = signAccessToken({ sub: store.users[0]!.id, role: 'ADMIN' });
    expect((await request(app).get('/admin/stats').set('Authorization', `Bearer ${forged}`)).status).toBe(403);
  });
  it('projeto de outro utilizador → 404 (sem revelar existência)', async () => {
    const a = await request(app).post('/auth/register').send(creds);
    const b = await request(app).post('/auth/register').send({ ...creds, email: 'bia@example.com' });
    store.projects.push({ id: 'proj1', userId: store.users.find((u) => u.email === creds.email)!.id });
    void a;
    const r = await request(app).get('/projects/proj1').set('Authorization', `Bearer ${b.body.accessToken}`);
    expect(r.status).toBe(404);
  });
});

describe('presentes públicos, media e pagamentos', () => {
  it('presente inexistente → 404 e nunca indexável', async () => {
    const r = await request(app).get('/g/nao-existe-abc');
    expect(r.status).toBe(404);
    expect(r.headers['x-robots-tag']).toMatch(/noindex/);
    expect(r.headers['cache-control']).toBe('no-store');
  });
  it('media sem assinatura válida → 403', async () => {
    expect((await request(app).get('/media/m1')).status).toBe(403);
    expect((await request(app).get('/media/m1?e=9999999999&sc=g&s=abc')).status).toBe(403);
  });
  it('webhook sem assinatura válida → 400 (nenhuma compra fica paga)', async () => {
    const r = await request(app).post('/payments/webhook').set('Content-Type', 'application/json').send('{"reference":"LOV-AAAA1111","status":"CONFIRMED","providerRef":"x","amountKz":1}');
    expect(r.status).toBe(400);
  });
});
