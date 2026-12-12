import { Router, type Request } from 'express';
import bcrypt from 'bcryptjs';
import { reportSchema, unlockSchema } from '@lovoria/shared';
import { getDb } from '../../db';
import { asyncHandler, param, parse } from '../../utils/http';
import { HttpError, notFound } from '../../utils/errors';
import { signGiftAccess, signMediaUrl, verifyGiftAccess, verifyMediaSignature } from '../../services/tokens';
import { assembleExperience, giftMediaIds, loadPublicGift } from '../../services/gifts.service';
import { getStorage } from '../../services/storage';
import { reportLimiter, unlockLimiter } from '../../middleware/rate-limit';

/** Presentes são privados por link: nunca indexáveis nem em cache partilhada. */
const NO_INDEX = 'noindex, nofollow, noarchive, nosnippet';

export const giftsRouter = Router();

async function activeGift(slug: string) {
  const gift = await loadPublicGift(slug);
  if (!gift || gift.status === 'REMOVED' || gift.status === 'UNPUBLISHED') throw notFound('Presente não encontrado');
  if (gift.status === 'EXPIRED' || (gift.expiresAt && gift.expiresAt < new Date())) {
    if (gift.status !== 'EXPIRED') {
      await getDb().$transaction([
        getDb().gift.update({ where: { id: gift.id }, data: { status: 'EXPIRED' } }),
        getDb().project.updateMany({ where: { id: gift.projectId, status: 'PUBLISHED' }, data: { status: 'EXPIRED' } }),
      ]);
    }
    throw new HttpError(410, 'Este presente expirou.', 'EXPIRED');
  }
  return gift;
}
const accessToken = (req: Request) => (typeof req.headers['x-gift-access'] === 'string' ? req.headers['x-gift-access'] : undefined);

giftsRouter.use((_req, res, next) => { res.setHeader('X-Robots-Tag', NO_INDEX); res.setHeader('Cache-Control', 'no-store'); next(); });

giftsRouter.get('/:slug', asyncHandler(async (req, res) => {
  const gift = await activeGift(param(req, 'slug'));
  if (gift.passcodeHash && !verifyGiftAccess(accessToken(req), gift.id)) {
    res.status(401).json({ error: { code: 'PASSCODE_REQUIRED', message: 'Este presente está protegido por um código.' }, locked: true });
    return;
  }
  const experience = assembleExperience(gift);
  const ids = giftMediaIds(experience);
  const media: Record<string, { kind: string; url: string }> = {};
  for (const m of gift.project.media) if (ids.has(m.id)) media[m.id] = { kind: m.kind, url: signMediaUrl(m.id, 'g', 6 * 3600) };
  void getDb().gift.update({ where: { id: gift.id }, data: { viewCount: { increment: 1 } } }).catch(() => undefined);
  res.json({ title: gift.title, experience, media });
}));

giftsRouter.post('/:slug/unlock', unlockLimiter, asyncHandler(async (req, res) => {
  const gift = await activeGift(param(req, 'slug'));
  const { passcode } = parse(unlockSchema, req.body);
  if (!gift.passcodeHash || !(await bcrypt.compare(passcode, gift.passcodeHash))) throw new HttpError(401, 'Código incorreto', 'WRONG_PASSCODE');
  res.json({ accessToken: signGiftAccess(gift.id) });
}));

giftsRouter.post('/:slug/report', reportLimiter, asyncHandler(async (req, res) => {
  const body = parse(reportSchema, req.body);
  const gift = await getDb().gift.findUnique({ where: { slug: param(req, 'slug') } });
  if (!gift) throw notFound('Presente não encontrado');
  await getDb().report.create({ data: { giftId: gift.id, reason: body.reason, details: body.details, contact: body.contact } });
  res.status(201).json({ ok: true });
}));

/** Entrega de media por URL assinada (curta duração). */
export const mediaServeRouter = Router();

mediaServeRouter.get('/:id', asyncHandler(async (req, res) => {
  const id = param(req, 'id');
  const exp = Number(req.query.e), scope = String(req.query.sc ?? ''), sig = String(req.query.s ?? '');
  if (!verifyMediaSignature(id, exp, scope, sig)) throw new HttpError(403, 'Link de ficheiro inválido ou expirado', 'BAD_SIGNATURE');
  const m = await getDb().projectMedia.findUnique({ where: { id }, include: { project: { include: { gift: { include: { sections: true } } } } } });
  if (!m) throw notFound();
  if (scope === 'g') {
    const g = m.project.gift;
    if (!g || g.status !== 'ACTIVE' || (g.expiresAt && g.expiresAt < new Date())) throw notFound();
    const used = giftMediaIds(assembleExperience({ ...g, project: { media: [] } } as never));
    if (!used.has(m.id)) throw notFound();
  }

  const storage = getStorage();
  const size = await storage.size(m.storageKey).catch(() => { throw notFound(); });
  res.setHeader('Content-Type', m.mimeType);
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('Cache-Control', 'private, max-age=3600');
  res.setHeader('X-Robots-Tag', NO_INDEX);
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  if (range && (range[1] || range[2])) {
    let start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    let end = range[1] && range[2] ? Number(range[2]) : size - 1;
    end = Math.min(end, size - 1);
    if (start > end || start >= size) { res.status(416).setHeader('Content-Range', `bytes */${size}`).end(); return; }
    start = Math.max(0, start);
    res.status(206).setHeader('Content-Range', `bytes ${start}-${end}/${size}`).setHeader('Content-Length', String(end - start + 1));
    (await storage.read(m.storageKey, { start, end })).pipe(res);
    return;
  }
  res.setHeader('Content-Length', String(size));
  (await storage.read(m.storageKey)).pipe(res);
}));
