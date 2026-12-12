import { Router, type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema } from '@lovoria/shared';
import { getDb } from '../../db';
import { getEnv } from '../../config/env';
import { asyncHandler, parse } from '../../utils/http';
import { conflict, forbidden, HttpError, unauthorized } from '../../utils/errors';
import { randomToken, sha256 } from '../../utils/crypto';
import { signAccessToken } from '../../services/tokens';
import { sendPasswordResetEmail } from '../../services/mailer';
import { authLimiter } from '../../middleware/rate-limit';
import { me, requireAuth } from '../../middleware/auth';

export const authRouter = Router();
const COOKIE = 'lov_rt';
// Hash falso para igualar o tempo de resposta quando o utilizador não existe (evita enumeração por timing).
const DUMMY_HASH = bcrypt.hashSync('lovoria-dummy-password', 12);

const publicUser = (u: { id: string; name: string; email: string; role: string; createdAt: Date }) => ({ id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt });

function setRefreshCookie(res: Response, token: string) {
  const env = getEnv();
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: env.COOKIE_SECURE, path: '/auth', maxAge: env.REFRESH_TOKEN_TTL_DAYS * 86_400_000 });
}

async function startSession(req: Request, res: Response, user: { id: string; role: 'USER' | 'ADMIN' }) {
  const env = getEnv();
  const token = randomToken(48);
  await getDb().userSession.create({
    data: { userId: user.id, tokenHash: sha256(token), userAgent: req.get('user-agent')?.slice(0, 200), expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86_400_000) },
  });
  setRefreshCookie(res, token);
  return signAccessToken({ sub: user.id, role: user.role });
}

/** Proteção CSRF para rotas baseadas em cookie: exige um cabeçalho personalizado (não enviável por formulários cross-site). */
function requireCsrfHeader(req: Request) {
  if (req.get('x-requested-with') !== 'lovoria') throw new HttpError(403, 'Pedido inválido', 'CSRF');
}

authRouter.post('/register', authLimiter, asyncHandler(async (req, res) => {
  const body = parse(registerSchema, req.body);
  const db = getDb();
  if (await db.user.findUnique({ where: { email: body.email } })) throw conflict('Já existe uma conta com este email', 'EMAIL_TAKEN');
  const user = await db.user.create({ data: { name: body.name, email: body.email, passwordHash: await bcrypt.hash(body.password, 12) } });
  const accessToken = await startSession(req, res, user);
  res.status(201).json({ user: publicUser(user), accessToken });
}));

authRouter.post('/login', authLimiter, asyncHandler(async (req, res) => {
  const body = parse(loginSchema, req.body);
  const user = await getDb().user.findUnique({ where: { email: body.email } });
  const ok = await bcrypt.compare(body.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw unauthorized('Email ou palavra-passe incorretos');
  if (user.status === 'BLOCKED') throw forbidden('Conta bloqueada. Contacte o suporte.');
  const accessToken = await startSession(req, res, user);
  res.json({ user: publicUser(user), accessToken });
}));

authRouter.post('/refresh', asyncHandler(async (req, res) => {
  requireCsrfHeader(req);
  const token = req.cookies?.[COOKIE] as string | undefined;
  if (!token) throw unauthorized();
  const db = getDb();
  const session = await db.userSession.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!session || session.revokedAt || session.expiresAt < new Date() || session.user.status === 'BLOCKED') throw unauthorized();
  await db.userSession.update({ where: { id: session.id }, data: { revokedAt: new Date() } }); // rotação
  const accessToken = await startSession(req, res, session.user);
  res.json({ user: publicUser(session.user), accessToken });
}));

authRouter.post('/logout', asyncHandler(async (req, res) => {
  requireCsrfHeader(req);
  const token = req.cookies?.[COOKIE] as string | undefined;
  if (token) await getDb().userSession.updateMany({ where: { tokenHash: sha256(token), revokedAt: null }, data: { revokedAt: new Date() } });
  res.clearCookie(COOKIE, { path: '/auth' });
  res.status(204).end();
}));

authRouter.post('/forgot-password', authLimiter, asyncHandler(async (req, res) => {
  const { email } = parse(forgotPasswordSchema, req.body);
  const db = getDb();
  const user = await db.user.findUnique({ where: { email } });
  if (user && user.status === 'ACTIVE') {
    const token = randomToken(32);
    await db.passwordReset.create({ data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 3_600_000) } });
    await sendPasswordResetEmail(user.email, `${getEnv().WEB_PUBLIC_URL}/reset-password?token=${token}`).catch(() => undefined);
  }
  // Resposta idêntica exista ou não a conta.
  res.json({ ok: true, message: 'Se o email existir, enviámos instruções para repor a palavra-passe.' });
}));

authRouter.post('/reset-password', authLimiter, asyncHandler(async (req, res) => {
  const { token, password } = parse(resetPasswordSchema, req.body);
  const db = getDb();
  const reset = await db.passwordReset.findUnique({ where: { tokenHash: sha256(token) } });
  if (!reset || reset.usedAt || reset.expiresAt < new Date()) throw new HttpError(400, 'Link inválido ou expirado', 'INVALID_TOKEN');
  const passwordHash = await bcrypt.hash(password, 12);
  await db.$transaction([
    db.user.update({ where: { id: reset.userId }, data: { passwordHash } }),
    db.passwordReset.update({ where: { id: reset.id }, data: { usedAt: new Date() } }),
    db.userSession.updateMany({ where: { userId: reset.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
  res.json({ ok: true });
}));

authRouter.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const u = await getDb().user.findUniqueOrThrow({ where: { id: me(req).id } });
  res.json({ user: publicUser(u) });
}));
