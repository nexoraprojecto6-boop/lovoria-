import { Router } from 'express';
import { Prisma } from '@prisma/client';
import {
  adminCategorySchema, adminCouponSchema, adminPlanSchema, adminSettingsSchema, adminTemplateSchema, PLAN_CODES, type PlanCode,
} from '@lovoria/shared';
import { z } from 'zod';
import { getDb } from '../../db';
import { me, requireAdmin } from '../../middleware/auth';
import { asyncHandler, pageParams, param, parse } from '../../utils/http';
import { conflict, forbidden, notFound } from '../../utils/errors';
import { confirmManualPayment, failPayment, refundPayment, rejectProof } from '../../services/payments/payments.service';
import { signProofUrl } from '../../services/tokens';
import { strictAdminLimiter } from '../../middleware/rate-limit';
import { getPlans, getSettings, updateSettings } from '../../services/settings';

export const adminRouter = Router();
adminRouter.use(requireAdmin);

async function log(adminId: string, action: string, entity: string, entityId?: string, meta?: Prisma.InputJsonValue) {
  await getDb().adminLog.create({ data: { adminId, action, entity, entityId, meta } });
}
const planParam = (v: string): PlanCode => { if (!(PLAN_CODES as readonly string[]).includes(v)) throw notFound('Plano inválido'); return v as PlanCode; };

adminRouter.get('/stats', asyncHandler(async (_req, res) => {
  const db = getDb();
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [users, projects, published, drafts, confirmed, pending, revenue, aiTotal, aiRecent, aiByMode, openReports] = await Promise.all([
    db.user.count(), db.project.count(), db.gift.count({ where: { status: 'ACTIVE' } }),
    db.project.count({ where: { status: { in: ['DRAFT', 'IN_CREATION'] } } }),
    db.payment.count({ where: { status: 'CONFIRMED' } }), db.payment.count({ where: { status: 'PENDING' } }),
    db.payment.aggregate({ where: { status: 'CONFIRMED' }, _sum: { amountKz: true } }),
    db.aIUsage.count(), db.aIUsage.count({ where: { createdAt: { gte: since } } }),
    db.aIUsage.groupBy({ by: ['mode'], _count: { _all: true } }),
    db.report.count({ where: { status: 'OPEN' } }),
  ]);
  res.json({ users, projects, published, drafts, payments: { confirmed, pending }, revenueKz: revenue._sum.amountKz ?? 0, ai: { total: aiTotal, last30Days: aiRecent, byMode: Object.fromEntries(aiByMode.map((r) => [r.mode, r._count._all])) }, openReports });
}));

// ---- Utilizadores ----
adminRouter.get('/users', asyncHandler(async (req, res) => {
  const { skip, take, page, size } = pageParams(req.query);
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
  const where: Prisma.UserWhereInput = q ? { OR: [{ email: { contains: q, mode: 'insensitive' } }, { name: { contains: q, mode: 'insensitive' } }] } : {};
  const [total, rows] = await Promise.all([getDb().user.count({ where }), getDb().user.findMany({ where, skip, take, orderBy: { createdAt: 'desc' }, include: { _count: { select: { projects: true, payments: true } } } })]);
  res.json({ total, page, size, users: rows.map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, status: u.status, createdAt: u.createdAt, projects: u._count.projects, payments: u._count.payments })) });
}));

adminRouter.get('/users/:id', asyncHandler(async (req, res) => {
  const db = getDb();
  const id = param(req, 'id');
  const u = await db.user.findUnique({ where: { id }, include: { projects: { select: { id: true, title: true, status: true, updatedAt: true }, orderBy: { updatedAt: 'desc' }, take: 50 }, payments: { orderBy: { createdAt: 'desc' }, take: 50 } } });
  if (!u) throw notFound('Utilizador não encontrado');
  const logs = await db.adminLog.findMany({ where: { entity: 'User', entityId: id }, orderBy: { createdAt: 'desc' }, take: 30 });
  res.json({ user: { id: u.id, name: u.name, email: u.email, role: u.role, status: u.status, createdAt: u.createdAt }, projects: u.projects, payments: u.payments.map((p) => ({ id: p.id, reference: p.reference, status: p.status, amountKz: p.amountKz, createdAt: p.createdAt })), history: logs });
}));

for (const [path, status] of [['block', 'BLOCKED'], ['unblock', 'ACTIVE']] as const) {
  adminRouter.post(`/users/:id/${path}`, asyncHandler(async (req, res) => {
    const id = param(req, 'id');
    if (id === me(req).id) throw forbidden('Não pode alterar o seu próprio estado');
    const target = await getDb().user.findUnique({ where: { id } });
    if (!target) throw notFound('Utilizador não encontrado');
    if (target.role === 'ADMIN') throw forbidden('Não é possível bloquear administradores');
    await getDb().user.update({ where: { id }, data: { status } });
    if (status === 'BLOCKED') await getDb().userSession.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
    await log(me(req).id, path, 'User', id);
    res.json({ ok: true });
  }));
}

// ---- Categorias e modelos ----
adminRouter.get('/categories', asyncHandler(async (_req, res) => { res.json({ categories: await getDb().templateCategory.findMany({ orderBy: { sortOrder: 'asc' } }) }); }));
adminRouter.post('/categories', asyncHandler(async (req, res) => {
  const c = await getDb().templateCategory.create({ data: parse(adminCategorySchema, req.body) });
  await log(me(req).id, 'create', 'TemplateCategory', c.id); res.status(201).json({ category: c });
}));
adminRouter.put('/categories/:id', asyncHandler(async (req, res) => {
  const c = await getDb().templateCategory.update({ where: { id: param(req, 'id') }, data: parse(adminCategorySchema, req.body) });
  await log(me(req).id, 'update', 'TemplateCategory', c.id); res.json({ category: c });
}));
adminRouter.delete('/categories/:id', asyncHandler(async (req, res) => {
  const id = param(req, 'id');
  if (await getDb().template.count({ where: { categoryId: id } })) throw conflict('A categoria tem modelos associados');
  await getDb().templateCategory.delete({ where: { id } }); await log(me(req).id, 'delete', 'TemplateCategory', id); res.status(204).end();
}));

adminRouter.get('/templates', asyncHandler(async (_req, res) => {
  res.json({ templates: await getDb().template.findMany({ include: { category: true, _count: { select: { projects: true } } }, orderBy: [{ category: { sortOrder: 'asc' } }, { sortOrder: 'asc' }] }) });
}));
adminRouter.post('/templates', asyncHandler(async (req, res) => {
  const b = parse(adminTemplateSchema, req.body);
  const t = await getDb().template.create({ data: { ...b, config: b.config as Prisma.InputJsonValue, priceKz: b.priceKz ?? null } });
  await log(me(req).id, 'create', 'Template', t.id); res.status(201).json({ template: t });
}));
adminRouter.put('/templates/:id', asyncHandler(async (req, res) => {
  const b = parse(adminTemplateSchema, req.body);
  const t = await getDb().template.update({ where: { id: param(req, 'id') }, data: { ...b, config: b.config as Prisma.InputJsonValue, priceKz: b.priceKz ?? null } });
  await log(me(req).id, 'update', 'Template', t.id); res.json({ template: t });
}));
adminRouter.patch('/templates/:id/active', asyncHandler(async (req, res) => {
  const { active } = parse(z.object({ active: z.boolean() }), req.body);
  const t = await getDb().template.update({ where: { id: param(req, 'id') }, data: { active } });
  await log(me(req).id, active ? 'activate' : 'deactivate', 'Template', t.id); res.json({ template: t });
}));
adminRouter.delete('/templates/:id', asyncHandler(async (req, res) => {
  const id = param(req, 'id');
  if (await getDb().project.count({ where: { templateId: id } })) throw conflict('O modelo já foi usado em projetos: desative-o em vez de eliminar');
  await getDb().template.delete({ where: { id } }); await log(me(req).id, 'delete', 'Template', id); res.status(204).end();
}));

// ---- Presentes / projetos / denúncias ----
adminRouter.get('/projects', asyncHandler(async (req, res) => {
  const { skip, take, page, size } = pageParams(req.query);
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const where: Prisma.ProjectWhereInput = status ? { status: status as never } : {};
  const [total, rows] = await Promise.all([getDb().project.count({ where }), getDb().project.findMany({
    where, skip, take, orderBy: { updatedAt: 'desc' },
    select: { id: true, title: true, status: true, planCode: true, updatedAt: true, user: { select: { id: true, email: true } }, gift: { select: { id: true, slug: true, status: true, viewCount: true } } },
  })]);
  res.json({ total, page, size, projects: rows });
}));
adminRouter.post('/gifts/:id/unpublish', asyncHandler(async (req, res) => {
  const g = await getDb().gift.findUnique({ where: { id: param(req, 'id') } });
  if (!g) throw notFound('Presente não encontrado');
  await getDb().$transaction([
    getDb().gift.update({ where: { id: g.id }, data: { status: 'REMOVED', unpublishedAt: new Date() } }),
    getDb().project.updateMany({ where: { id: g.projectId, status: 'PUBLISHED' }, data: { status: 'PAID' } }),
  ]);
  await log(me(req).id, 'unpublish', 'Gift', g.id); res.json({ ok: true });
}));
adminRouter.get('/reports', asyncHandler(async (_req, res) => {
  const rows = await getDb().report.findMany({ orderBy: { createdAt: 'desc' }, take: 100, include: { gift: { select: { id: true, slug: true, title: true, status: true } } } });
  res.json({ reports: rows });
}));
adminRouter.post('/reports/:id/resolve', asyncHandler(async (req, res) => {
  const { action } = parse(z.object({ action: z.enum(['dismiss', 'remove_gift']) }), req.body);
  const r = await getDb().report.findUnique({ where: { id: param(req, 'id') } });
  if (!r) throw notFound('Denúncia não encontrada');
  if (action === 'remove_gift') await getDb().gift.update({ where: { id: r.giftId }, data: { status: 'REMOVED', unpublishedAt: new Date() } });
  await getDb().report.update({ where: { id: r.id }, data: { status: action === 'dismiss' ? 'DISMISSED' : 'RESOLVED', resolvedAt: new Date() } });
  await log(me(req).id, `report_${action}`, 'Report', r.id); res.json({ ok: true });
}));

// ---- Comercial ----
adminRouter.get('/plans', asyncHandler(async (_req, res) => { res.json({ plans: await getPlans(true) }); }));
adminRouter.put('/plans/:code', asyncHandler(async (req, res) => {
  const code = planParam(param(req, 'code'));
  const b = parse(adminPlanSchema, req.body);
  const data = { name: b.name, priceKz: b.priceKz, tagline: b.tagline, features: b.features, limits: b.limits, active: b.active };
  await getDb().plan.upsert({ where: { code }, create: { code, ...data }, update: data });
  await log(me(req).id, 'update', 'Plan', code, { priceKz: b.priceKz });
  res.json({ plans: await getPlans(true) });
}));

adminRouter.get('/coupons', asyncHandler(async (_req, res) => { res.json({ coupons: await getDb().coupon.findMany({ orderBy: { createdAt: 'desc' } }) }); }));
adminRouter.post('/coupons', asyncHandler(async (req, res) => {
  const b = parse(adminCouponSchema, req.body);
  if (await getDb().coupon.findUnique({ where: { code: b.code } })) throw conflict('Já existe um cupão com este código');
  const c = await getDb().coupon.create({ data: { ...b, expiresAt: b.expiresAt ? new Date(b.expiresAt) : null } });
  await log(me(req).id, 'create', 'Coupon', c.id); res.status(201).json({ coupon: c });
}));
adminRouter.patch('/coupons/:id', asyncHandler(async (req, res) => {
  const { active } = parse(z.object({ active: z.boolean() }), req.body);
  const c = await getDb().coupon.update({ where: { id: param(req, 'id') }, data: { active } });
  await log(me(req).id, active ? 'activate' : 'deactivate', 'Coupon', c.id); res.json({ coupon: c });
}));

adminRouter.get('/payments', asyncHandler(async (req, res) => {
  const { skip, take, page, size } = pageParams(req.query);
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const where: Prisma.PaymentWhereInput = status ? { status: status as never } : {};
  const [total, rows] = await Promise.all([getDb().payment.count({ where }), getDb().payment.findMany({ where, skip, take, orderBy: [{ proofUploadedAt: 'desc' }, { createdAt: 'desc' }], include: { user: { select: { email: true, name: true } }, project: { select: { id: true, title: true } } } })]);
  res.json({ total, page, size, payments: rows.map((p) => ({
    id: p.id, reference: p.reference, status: p.status, provider: p.provider, planCode: p.planCode, listPriceKz: p.listPriceKz, discountKz: p.discountKz, amountKz: p.amountKz,
    createdAt: p.createdAt, confirmedAt: p.confirmedAt, user: p.user, project: p.project,
    method: p.method, txId: p.txId, attempts: p.proofAttempts, rejectedReason: p.rejectedReason, submittedAt: p.proofUploadedAt,
    proofUrl: p.proofKey && p.status === 'SUBMITTED' ? signProofUrl(p.id, 600) : null,
  })) });
}));
// Confirmação manual: exige comprovativo em verificação, valor igual ao do pedido e o ID conferido no extrato.
// Ao confirmar, o link do presente é gerado automaticamente.
adminRouter.post('/payments/:id/confirm', strictAdminLimiter, asyncHandler(async (req, res) => {
  const id = param(req, 'id');
  const body = parse(z.object({ amountKz: z.number().int().min(0), txIdChecked: z.literal(true, { errorMap: () => ({ message: 'Confirme que o ID da transação existe no extrato.' }) }) }), req.body);
  const out = await confirmManualPayment({ paymentId: id, adminId: me(req).id, amountKz: body.amountKz, txIdChecked: body.txIdChecked });
  await log(me(req).id, 'confirm_manual', 'Payment', id, { amountKz: body.amountKz, txId: out.payment.providerRef ?? undefined, giftReleased: !!out.gift });
  res.json({ payment: { id: out.payment.id, status: out.payment.status }, gift: out.gift });
}));
adminRouter.post('/payments/:id/reject', strictAdminLimiter, asyncHandler(async (req, res) => {
  const { reason } = parse(z.object({ reason: z.string().trim().min(3).max(300) }), req.body);
  const out = await rejectProof(param(req, 'id'), reason);
  await log(me(req).id, 'reject_proof', 'Payment', out.id, { reason });
  res.json({ payment: { id: out.id, status: out.status } });
}));
adminRouter.post('/payments/:id/fail', asyncHandler(async (req, res) => {
  const out = await failPayment(param(req, 'id')); await log(me(req).id, 'fail', 'Payment', out.id); res.json({ payment: { id: out.id, status: out.status } });
}));
adminRouter.post('/payments/:id/refund', asyncHandler(async (req, res) => {
  const out = await refundPayment(param(req, 'id')); await log(me(req).id, 'refund', 'Payment', out.id); res.json({ payment: { id: out.id, status: out.status } });
}));

// ---- Configurações ----
adminRouter.get('/settings', asyncHandler(async (_req, res) => { res.json({ settings: await getSettings(true) }); }));
adminRouter.put('/settings', asyncHandler(async (req, res) => {
  const s = await updateSettings(parse(adminSettingsSchema, req.body));
  await log(me(req).id, 'update', 'Setting', 'platform'); res.json({ settings: s });
}));
adminRouter.get('/logs', asyncHandler(async (_req, res) => {
  res.json({ logs: await getDb().adminLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100, include: { admin: { select: { email: true } } } }) });
}));
