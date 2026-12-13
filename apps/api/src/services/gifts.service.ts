import bcrypt from 'bcryptjs';
import { collectMediaIds, experienceSchema, type Experience } from '@lovoria/shared';
import type { Prisma } from '@prisma/client';
import { getDb } from '../db';
import { getEnv } from '../config/env';
import { generateGiftSlug } from '../utils/crypto';
import { unprocessable } from '../utils/errors';
import { assertFitsPlan, assertMediaOwnership, getOwnedProject } from './projects.service';
import { finalizeProjectExperience } from './theme.service';
import { getSettings } from './settings';

export const giftUrl = (slug: string) => `${getEnv().WEB_PUBLIC_URL}/g/${slug}`;

export async function publishProject(args: { projectId: string; userId: string; passcode?: string; expiresInDays?: number }) {
  const db = getDb();
  const p = await getOwnedProject(args.projectId, args.userId);
  if (p.status !== 'PAID' && p.status !== 'PUBLISHED') throw unprocessable('Só é possível publicar depois de o pagamento ser confirmado');
  const paid = await db.payment.findFirst({ where: { projectId: p.id, status: 'CONFIRMED', planCode: p.planCode } });
  if (!paid) throw unprocessable('Não existe um pagamento confirmado para o plano deste projeto');
  if (!p.receiverName.trim() || !p.giverName.trim()) throw unprocessable('Preencha os nomes de quem oferece e de quem recebe');
  if (args.passcode && p.planCode !== 'EXCLUSIVE') throw unprocessable('A proteção por código está disponível no plano Exclusivo');

  const { experience: exp } = await finalizeProjectExperience(p, { polish: true });
  assertMediaOwnership(exp, p);
  await assertFitsPlan(p, exp, p.planCode);

  const settings = await getSettings();
  const days = args.expiresInDays ?? settings.giftExpiryDays;
  const expiresAt = new Date(Date.now() + days * 86_400_000);
  const { blocks, ...config } = exp;
  const passcodeHash = args.passcode ? await bcrypt.hash(args.passcode, 10) : undefined;

  const gift = await db.$transaction(async (tx) => {
    const existing = await tx.gift.findUnique({ where: { projectId: p.id } });
    const g = existing
      ? await tx.gift.update({
          where: { id: existing.id },
          data: { title: exp.title, config: config as Prisma.InputJsonValue, status: 'ACTIVE', unpublishedAt: null, expiresAt, publishedAt: new Date(), ...(args.passcode ? { passcodeHash } : {}) },
        })
      : await tx.gift.create({ data: { projectId: p.id, slug: generateGiftSlug(exp.title), title: exp.title, config: config as Prisma.InputJsonValue, expiresAt, passcodeHash } });
    await tx.giftSection.deleteMany({ where: { giftId: g.id } });
    await tx.giftSection.createMany({ data: blocks.map((b, i) => ({ giftId: g.id, position: i, type: b.type, data: b as unknown as Prisma.InputJsonValue })) });
    await tx.project.update({ where: { id: p.id }, data: { status: 'PUBLISHED' } });
    return g;
  });
  return { slug: gift.slug, url: giftUrl(gift.slug), expiresAt: gift.expiresAt };
}

export async function unpublishProject(projectId: string, userId: string) {
  const db = getDb();
  const p = await getOwnedProject(projectId, userId);
  await db.$transaction(async (tx) => {
    await tx.gift.updateMany({ where: { projectId: p.id }, data: { status: 'UNPUBLISHED', unpublishedAt: new Date() } });
    if (p.status === 'PUBLISHED') await tx.project.update({ where: { id: p.id }, data: { status: 'PAID' } });
  });
}

export async function loadPublicGift(slug: string) {
  const db = getDb();
  const gift = await db.gift.findUnique({ where: { slug }, include: { sections: { orderBy: { position: 'asc' } }, project: { select: { media: true } } } });
  return gift;
}

export function assembleExperience(gift: NonNullable<Awaited<ReturnType<typeof loadPublicGift>>>): Experience {
  return experienceSchema.parse({ ...(gift.config as object), blocks: gift.sections.map((s) => s.data) });
}
export const giftMediaIds = (exp: Experience) => new Set(collectMediaIds(exp));
