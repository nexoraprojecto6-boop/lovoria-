import { Router } from 'express';
import { Prisma } from '@prisma/client';
import {
  aiRequestSchema, checkExperienceAgainstPlan, checkoutSchema, createProjectSchema, publishSchema, reorderMediaSchema, updateProjectSchema,
  experienceSchema, checkContentLimits, personalizationSchema, type PlanCode,
} from '@lovoria/shared';
import { getDb } from '../../db';
import { me, requireAuth } from '../../middleware/auth';
import { asyncHandler, param, parse } from '../../utils/http';
import { conflict, notFound, unprocessable } from '../../utils/errors';
import { toDateOnly } from '../../utils/format';
import {
  assertEditable, assertFitsPlan, assertMediaOwnership, composeForProject, effectiveExperience, getOwnedProject, mediaView, projectInclude, projectView,
} from '../../services/projects.service';
import { createCheckout } from '../../services/payments/payments.service';
import { publishProject, unpublishProject } from '../../services/gifts.service';
import { getSettings, getPlan } from '../../services/settings';
import { aiLimiter, buildAIContext, getOrchestrator } from '../../services/ai.service';
import { finalizeProjectExperience } from '../../services/theme.service';
import { getStorage } from '../../services/storage';
import { logger } from '../../utils/logger';
import { mediaRouter } from '../uploads/uploads.routes';

export const projectsRouter = Router();
projectsRouter.use(requireAuth);
projectsRouter.use('/:id/media', mediaRouter);

projectsRouter.get('/', asyncHandler(async (req, res) => {
  const rows = await getDb().project.findMany({
    where: { userId: me(req).id }, orderBy: { updatedAt: 'desc' },
    include: { template: { select: { name: true, slug: true } }, gift: { select: { slug: true, status: true } }, _count: { select: { media: true } } },
  });
  res.json({ projects: rows.map((p) => ({ id: p.id, title: p.title, status: p.status, planCode: p.planCode, receiverName: p.receiverName, template: p.template, gift: p.gift, mediaCount: p._count.media, updatedAt: p.updatedAt, createdAt: p.createdAt })) });
}));

projectsRouter.post('/', asyncHandler(async (req, res) => {
  const { templateSlug } = parse(createProjectSchema, req.body);
  const user = me(req);
  const tpl = await getDb().template.findFirst({ where: { slug: templateSlug, active: true } });
  if (!tpl) throw notFound('Modelo não encontrado');
  const p = await getDb().project.create({
    data: { userId: user.id, templateId: tpl.id, planCode: tpl.minPlan, title: tpl.name, giverName: user.name, occasion: tpl.name },
    include: projectInclude,
  });
  res.status(201).json({ project: projectView(p) });
}));

projectsRouter.get('/:id', asyncHandler(async (req, res) => {
  res.json({ project: projectView(await getOwnedProject(param(req, 'id'), me(req).id)) });
}));

projectsRouter.patch('/:id', asyncHandler(async (req, res) => {
  const p = await getOwnedProject(param(req, 'id'), me(req).id);
  assertEditable(p);
  const body = parse(updateProjectSchema, req.body);
  if (body.experience) assertMediaOwnership(body.experience, p);
  if (body.content) {
    const over = checkContentLimits(body.content.texts);
    if (over.length) throw unprocessable('Há textos acima do limite de caracteres', over);
  }
  if (body.personalization?.musicMediaId && !p.media.some((m) => m.id === body.personalization!.musicMediaId && m.kind === 'AUDIO')) throw unprocessable('A música de fundo tem de ser um áudio do projeto');

  const data: Prisma.ProjectUpdateInput = {};
  if (body.giverName !== undefined) data.giverName = body.giverName;
  if (body.receiverName !== undefined) data.receiverName = body.receiverName;
  if (body.relationship !== undefined) data.relationship = body.relationship;
  if (body.occasion !== undefined) data.occasion = body.occasion;
  if (body.title !== undefined) data.title = body.title;
  if (body.language !== undefined) data.language = body.language;
  if (body.introMessage !== undefined) data.introMessage = body.introMessage || null;
  if (body.specialDate !== undefined) data.specialDate = toDateOnly(body.specialDate || null);
  if (body.content !== undefined) data.content = body.content as Prisma.InputJsonValue;
  if (body.personalization !== undefined) {
    // O design único é emitido pelo servidor: o cliente nunca o define nem o apaga.
    const stored = personalizationSchema.safeParse(p.personalization ?? {});
    const keep = stored.success ? stored.data.design : undefined;
    data.personalization = { ...body.personalization, design: keep } as Prisma.InputJsonValue;
  }
  if (body.aiConsent !== undefined) data.aiConsent = body.aiConsent;
  if (body.planCode !== undefined && body.planCode !== p.planCode) {
    if (p.status === 'PAID' || p.status === 'PUBLISHED') throw conflict('O plano não pode ser alterado depois do pagamento');
    if (await getDb().payment.findFirst({ where: { projectId: p.id, status: 'SUBMITTED' }, select: { id: true } })) throw conflict('O plano não pode ser alterado com um comprovativo em verificação');
    data.planCode = body.planCode;
  }
  if (body.experience !== undefined) data.experience = body.experience === null ? Prisma.DbNull : (body.experience as Prisma.InputJsonValue);
  if (p.status === 'DRAFT') data.status = 'IN_CREATION';

  const updated = await getDb().project.update({ where: { id: p.id }, data, include: projectInclude });
  res.json({ project: projectView(updated) });
}));

projectsRouter.delete('/:id', asyncHandler(async (req, res) => {
  const p = await getOwnedProject(param(req, 'id'), me(req).id);
  const storage = getStorage();
  // Apaga primeiro os ficheiros (privacidade); depois o projeto (cascade: media, presente). Pagamentos mantêm-se como histórico.
  await Promise.allSettled(p.media.map((m) => storage.delete(m.storageKey)));
  await getDb().project.delete({ where: { id: p.id } });
  res.status(204).end();
}));

projectsRouter.post('/:id/archive', asyncHandler(async (req, res) => {
  const p = await getOwnedProject(param(req, 'id'), me(req).id);
  await getDb().$transaction([
    getDb().gift.updateMany({ where: { projectId: p.id, status: 'ACTIVE' }, data: { status: 'UNPUBLISHED', unpublishedAt: new Date() } }),
    getDb().project.update({ where: { id: p.id }, data: { status: 'ARCHIVED' } }),
  ]);
  res.json({ ok: true });
}));

projectsRouter.post('/:id/restore', asyncHandler(async (req, res) => {
  const p = await getOwnedProject(param(req, 'id'), me(req).id);
  if (p.status !== 'ARCHIVED') throw conflict('O projeto não está arquivado');
  const paid = await getDb().payment.findFirst({ where: { projectId: p.id, status: 'CONFIRMED' } });
  await getDb().project.update({ where: { id: p.id }, data: { status: paid ? 'PAID' : 'IN_CREATION' } });
  res.json({ ok: true });
}));

projectsRouter.post('/:id/duplicate', asyncHandler(async (req, res) => {
  const src = await getOwnedProject(param(req, 'id'), me(req).id);
  const db = getDb();
  const storage = getStorage();
  const idMap = new Map<string, string>();
  const copy = await db.project.create({
    data: {
      userId: src.userId, templateId: src.templateId, planCode: src.template.minPlan, status: 'IN_CREATION', title: `${src.title} (cópia)`.slice(0, 120),
      giverName: src.giverName, receiverName: src.receiverName, relationship: src.relationship, occasion: src.occasion, specialDate: src.specialDate, language: src.language,
      introMessage: src.introMessage, content: src.content as Prisma.InputJsonValue, personalization: src.personalization as Prisma.InputJsonValue, aiConsent: src.aiConsent,
    },
  });
  try {
    for (const m of src.media) {
      const ext = m.storageKey.split('.').pop() ?? 'bin';
      const key = `projects/${copy.id}/${crypto.randomUUID()}.${ext}`;
      const stream = await storage.read(m.storageKey);
      const chunks: Buffer[] = [];
      for await (const c of stream) chunks.push(Buffer.from(c as Uint8Array));
      await storage.putBuffer(key, Buffer.concat(chunks), m.mimeType);
      const row = await db.projectMedia.create({ data: { projectId: copy.id, kind: m.kind, originalName: m.originalName, mimeType: m.mimeType, sizeBytes: m.sizeBytes, storageKey: key, caption: m.caption, position: m.position } });
      idMap.set(m.id, row.id);
    }
    let remap = (s: string) => s;
    if (idMap.size) remap = (s) => [...idMap].reduce((acc, [from, to]) => acc.split(`"${from}"`).join(`"${to}"`), s);
    const patch: Prisma.ProjectUpdateInput = { personalization: JSON.parse(remap(JSON.stringify(src.personalization))) };
    if (src.experience) patch.experience = JSON.parse(remap(JSON.stringify(src.experience)));
    await db.project.update({ where: { id: copy.id }, data: patch });
  } catch (err) {
    await Promise.allSettled((await db.projectMedia.findMany({ where: { projectId: copy.id } })).map((m) => storage.delete(m.storageKey)));
    await db.project.delete({ where: { id: copy.id } });
    throw err;
  }
  res.status(201).json({ project: projectView(await getOwnedProject(copy.id, src.userId)) });
}));

projectsRouter.get('/:id/preview', asyncHandler(async (req, res) => {
  const p = await getOwnedProject(param(req, 'id'), me(req).id);
  const { experience, warnings } = await finalizeProjectExperience(p);
  res.json({
    experience, warnings, usingSavedExperience: !!p.experience,
    media: Object.fromEntries(p.media.map((m) => [m.id, { kind: m.kind, url: mediaView(m, 'o').url }])),
    planViolations: checkExperienceAgainstPlan(experience, p.planCode as PlanCode),
  });
}));

/** Repõe a composição automática (descarta a experiência guardada). */
projectsRouter.post('/:id/preview/reset', asyncHandler(async (req, res) => {
  const p = await getOwnedProject(param(req, 'id'), me(req).id);
  await getDb().project.update({ where: { id: p.id }, data: { experience: Prisma.DbNull } });
  res.json({ ok: true });
}));

/** Gera outra decoração única para este presente (a anterior fica registada e nunca volta a ser emitida). */
projectsRouter.post('/:id/design', asyncHandler(async (req, res) => {
  const user = me(req);
  const p = await getOwnedProject(param(req, 'id'), user.id);
  assertEditable(p);
  const settings = await getSettings();
  if (!aiLimiter(settings.aiRateLimitPerHour).tryConsume(user.id)) {
    res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Pediu muitas decorações novas. Tente mais tarde.' } });
    return;
  }
  const { experience, warnings, decoration } = await finalizeProjectExperience(p, { reroll: true });
  res.status(201).json({ design: experience.design, warnings, decoration });
}));

projectsRouter.post('/:id/ai', asyncHandler(async (req, res) => {
  const user = me(req);
  const p = await getOwnedProject(param(req, 'id'), user.id);
  const body = parse(aiRequestSchema, req.body);
  const settings = await getSettings();
  if (!aiLimiter(settings.aiRateLimitPerHour).tryConsume(user.id)) {
    res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Atingiu o limite de pedidos de IA por hora. Tente mais tarde.' } });
    return;
  }
  const { context, refToMediaId } = buildAIContext(p);
  const baseline = body.task === 'suggest_experience' ? composeForProject(p) : undefined;
  const orchestrator = getOrchestrator(settings);
  const result = await orchestrator.run({ task: body.task, tone: body.tone, text: body.text, context, consentExternal: body.consentExternal, baseline, refToMediaId });
  // Só metadados: nunca o conteúdo do cliente nem a resposta.
  await getDb().aIUsage.create({ data: { userId: user.id, projectId: p.id, task: body.task, provider: result.provider ?? 'local', mode: result.mode, model: result.model, latencyMs: result.latencyMs, success: true } })
    .catch((e) => logger.warn('ai.usage_log_failed', { errName: (e as Error).name }));
  res.json({ ...result, externalAvailable: orchestrator.externalAvailable });
}));

projectsRouter.post('/:id/checkout', asyncHandler(async (req, res) => {
  const user = me(req);
  const p = await getOwnedProject(param(req, 'id'), user.id);
  const body = parse(checkoutSchema, req.body);
  if (p.status === 'ARCHIVED') throw conflict('Projeto arquivado');
  if (p.status === 'PAID' || p.status === 'PUBLISHED') {
    if (p.planCode === body.planCode) throw conflict('Este projeto já está pago');
    throw conflict('Este projeto já está pago com outro plano', 'ALREADY_PAID');
  }
  const exp = effectiveExperience({ ...p, planCode: body.planCode } as typeof p);
  const saved = p.experience ? experienceSchema.safeParse(p.experience) : null;
  await assertFitsPlan(p, saved?.success ? saved.data : exp, body.planCode);
  const { payment, charge } = await createCheckout({ userId: user.id, projectId: p.id, planCode: body.planCode, couponCode: body.couponCode });
  const plan = await getPlan(body.planCode);
  res.status(201).json({ payment: { id: payment.id, reference: payment.reference, status: payment.status, planCode: payment.planCode, planName: plan.name, listPriceKz: payment.listPriceKz, discountKz: payment.discountKz, amountKz: payment.amountKz, provider: payment.provider }, charge });
}));

projectsRouter.get('/:id/payments', asyncHandler(async (req, res) => {
  const p = await getOwnedProject(param(req, 'id'), me(req).id);
  const rows = await getDb().payment.findMany({ where: { projectId: p.id }, orderBy: { createdAt: 'desc' } });
  res.json({ payments: rows.map((x) => ({ id: x.id, reference: x.reference, status: x.status, planCode: x.planCode, amountKz: x.amountKz, createdAt: x.createdAt, confirmedAt: x.confirmedAt })) });
}));

projectsRouter.post('/:id/publish', asyncHandler(async (req, res) => {
  const body = parse(publishSchema, req.body ?? {});
  res.json(await publishProject({ projectId: param(req, 'id'), userId: me(req).id, passcode: body.passcode, expiresInDays: body.expiresInDays }));
}));

projectsRouter.post('/:id/unpublish', asyncHandler(async (req, res) => {
  await unpublishProject(param(req, 'id'), me(req).id);
  res.json({ ok: true });
}));

// Reordenação de media vive aqui para validar a lista contra o projeto
projectsRouter.put('/:id/media-order', asyncHandler(async (req, res) => {
  const p = await getOwnedProject(param(req, 'id'), me(req).id);
  const { order } = parse(reorderMediaSchema, req.body);
  const owned = new Set(p.media.map((m) => m.id));
  if (order.some((id) => !owned.has(id)) || new Set(order).size !== order.length) throw unprocessable('Lista de ficheiros inválida');
  await getDb().$transaction(order.map((id, i) => getDb().projectMedia.update({ where: { id }, data: { position: i } })));
  res.json({ ok: true });
}));
