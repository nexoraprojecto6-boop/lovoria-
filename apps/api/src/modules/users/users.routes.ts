import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { updateProfileSchema } from '@lovoria/shared';
import { getDb } from '../../db';
import { me, requireAuth } from '../../middleware/auth';
import { asyncHandler, parse } from '../../utils/http';
import { HttpError } from '../../utils/errors';

export const usersRouter = Router();
usersRouter.use(requireAuth);

usersRouter.patch('/me', asyncHandler(async (req, res) => {
  const body = parse(updateProfileSchema, req.body);
  const db = getDb();
  const user = await db.user.findUniqueOrThrow({ where: { id: me(req).id } });
  const data: { name?: string; passwordHash?: string } = {};
  if (body.name) data.name = body.name;
  if (body.newPassword) {
    if (!(await bcrypt.compare(body.currentPassword ?? '', user.passwordHash))) throw new HttpError(400, 'Palavra-passe atual incorreta', 'WRONG_PASSWORD');
    data.passwordHash = await bcrypt.hash(body.newPassword, 12);
  }
  const updated = await db.user.update({ where: { id: user.id }, data });
  if (data.passwordHash) await db.userSession.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });
  res.json({ user: { id: updated.id, name: updated.name, email: updated.email, role: updated.role } });
}));
