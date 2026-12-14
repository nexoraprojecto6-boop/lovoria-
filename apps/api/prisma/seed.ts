import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { config } from 'dotenv';
import bcrypt from 'bcryptjs';
import { PrismaClient, type Prisma } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { DEFAULT_PLANS } from '@lovoria/shared';
import { CATEGORIES, TEMPLATES } from '@lovoria/templates';

config({ path: resolve(process.cwd(), '../../.env') });

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL não definido');
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

async function main() {
  for (const p of DEFAULT_PLANS) {
    await db.plan.upsert({
      where: { code: p.code }, update: {},
      create: { code: p.code, name: p.name, priceKz: p.priceKz, tagline: p.tagline, features: p.features, limits: p.limits },
    });
  }

  const catIds = new Map<string, string>();
  for (const c of CATEGORIES) {
    const row = await db.templateCategory.upsert({
      where: { slug: c.slug }, update: { name: c.name, description: c.description, sortOrder: c.sortOrder },
      create: { slug: c.slug, name: c.name, description: c.description, sortOrder: c.sortOrder },
    });
    catIds.set(c.slug, row.id);
  }
  for (const t of TEMPLATES) {
    const data = {
      name: t.name, description: t.description, style: t.style, minPlan: t.minPlan, features: t.features,
      config: t.config as unknown as Prisma.InputJsonValue, sortOrder: t.sortOrder, categoryId: catIds.get(t.categorySlug)!,
      ...(t.coverUrl ? { coverUrl: t.coverUrl } : {}),
    };
    await db.template.upsert({ where: { slug: t.slug }, update: data, create: { slug: t.slug, ...data } });
  }

  const email = (process.env.SEED_ADMIN_EMAIL || 'admin@lovoria.local').toLowerCase();
  const existing = await db.user.findUnique({ where: { email } });
  if (!existing) {
    const generated = !process.env.SEED_ADMIN_PASSWORD;
    const password = process.env.SEED_ADMIN_PASSWORD || randomBytes(12).toString('base64url');
    await db.user.create({ data: { email, name: 'Administrador', role: 'ADMIN', passwordHash: await bcrypt.hash(password, 12) } });
    console.log(`\nAdministrador criado: ${email}`);
    if (generated) console.log(`Palavra-passe gerada (guarde-a, não será mostrada de novo): ${password}\n`);
  } else console.log(`Administrador já existe: ${email}`);

  await db.coupon.upsert({ where: { code: 'BEMVINDO10' }, update: {}, create: { code: 'BEMVINDO10', percentOff: 10, maxRedemptions: 100 } });
  console.log(`Seed concluído: ${DEFAULT_PLANS.length} planos, ${CATEGORIES.length} categorias, ${TEMPLATES.length} modelos.`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
