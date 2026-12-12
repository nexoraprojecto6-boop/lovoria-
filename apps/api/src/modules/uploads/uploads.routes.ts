import { Router } from 'express';
import multer from 'multer';
import { Prisma } from '@prisma/client';
import { open, rm, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { MIME_BY_KIND, type MediaKind } from '@lovoria/shared';
import { z } from 'zod';
import { getDb } from '../../db';
import { me } from '../../middleware/auth';
import { uploadLimiter } from '../../middleware/rate-limit';
import { asyncHandler, param, parse } from '../../utils/http';
import { notFound } from '../../utils/errors';
import { sanitizeFilename, sniffMedia } from '../../utils/sniff';
import { getStorage } from '../../services/storage';
import { assertEditable, getOwnedProject, mediaView } from '../../services/projects.service';
import { getPlan, getSettings } from '../../services/settings';

/** Router montado em /projects/:id/media (mergeParams para aceder a :id). */
export const mediaRouter = Router({ mergeParams: true });

const MAX_FILES_PER_REQUEST = 10;
let uploader: multer.Multer | undefined;
async function getUploader() {
  if (uploader) return uploader;
  const dir = await mkdtemp(join(tmpdir(), 'lovoria-up-'));
  const s = await getSettings();
  // O limite do multer é o maior limite por tipo; o limite exato por tipo é verificado abaixo.
  const maxBytes = Math.max(s.uploadMaxImageMb, s.uploadMaxVideoMb, s.uploadMaxAudioMb) * 1024 * 1024;
  uploader = multer({
    storage: multer.diskStorage({ destination: dir, filename: (_r, _f, cb) => cb(null, randomUUID()) }),
    limits: { fileSize: maxBytes, files: MAX_FILES_PER_REQUEST, fields: 5 },
  });
  return uploader;
}

async function readHead(path: string): Promise<Buffer> {
  const fh = await open(path, 'r');
  try {
    const buf = Buffer.alloc(32);
    const { bytesRead } = await fh.read(buf, 0, 32, 0);
    return buf.subarray(0, bytesRead);
  } finally { await fh.close(); }
}

mediaRouter.get('/', asyncHandler(async (req, res) => {
  const p = await getOwnedProject(param(req, 'id'), me(req).id);
  res.json({ media: p.media.map((m) => mediaView(m, 'o')) });
}));

mediaRouter.post('/', uploadLimiter, asyncHandler(async (req, res, next) => {
  const up = await getUploader();
  await new Promise<void>((resolve, reject) => up.array('files', MAX_FILES_PER_REQUEST)(req, res, (err) => (err ? reject(err) : resolve())));
  const files = (req.files ?? []) as Express.Multer.File[];
  const cleanup = () => Promise.allSettled(files.map((f) => rm(f.path, { force: true })));
  try {
    const project = await getOwnedProject(param(req, 'id'), me(req).id);
    assertEditable(project);
    const settings = await getSettings();
    const limits = (await getPlan(project.planCode)).limits;
    const maxMb: Record<MediaKind, number> = { IMAGE: settings.uploadMaxImageMb, VIDEO: settings.uploadMaxVideoMb, AUDIO: settings.uploadMaxAudioMb };
    const cap: Record<MediaKind, number> = { IMAGE: limits.photos, VIDEO: limits.videos, AUDIO: limits.audios };
    const count: Record<MediaKind, number> = { IMAGE: 0, VIDEO: 0, AUDIO: 0 };
    for (const m of project.media) count[m.kind]++;
    let position = project.media.reduce((max, m) => Math.max(max, m.position), -1) + 1;

    const storage = getStorage();
    const created: ReturnType<typeof mediaView>[] = [];
    const rejected: { name: string; reason: string }[] = [];
    const db = getDb();

    for (const f of files) {
      const name = sanitizeFilename(Buffer.from(f.originalname, 'latin1').toString('utf8'));
      const sniffed = sniffMedia(await readHead(f.path));
      if (!sniffed) { rejected.push({ name, reason: 'Formato não suportado. Use JPG, PNG, WebP, GIF, MP4, MOV, WebM, MP3, M4A, OGG ou WAV.' }); continue; }
      if (!(MIME_BY_KIND[sniffed.kind] as readonly string[]).includes(sniffed.mime)) { rejected.push({ name, reason: 'Tipo de ficheiro não permitido.' }); continue; }
      if (f.size > maxMb[sniffed.kind] * 1024 * 1024) { rejected.push({ name, reason: `Demasiado grande (máx. ${maxMb[sniffed.kind]} MB para este tipo).` }); continue; }
      if (cap[sniffed.kind] === 0) { rejected.push({ name, reason: `O plano ${project.planCode} não inclui este tipo de ficheiro. Escolha o plano Premium ou superior.` }); continue; }
      if (count[sniffed.kind] >= cap[sniffed.kind]) { rejected.push({ name, reason: `Limite do plano atingido (${cap[sniffed.kind]}).` }); continue; }

      const key = `projects/${project.id}/${randomUUID()}.${sniffed.ext}`;
      await storage.putFile(key, f.path, sniffed.mime);
      try {
        const row = await db.projectMedia.create({ data: { projectId: project.id, kind: sniffed.kind, originalName: name, mimeType: sniffed.mime, sizeBytes: f.size, storageKey: key, position: position++ } });
        count[sniffed.kind]++;
        created.push(mediaView(row as never, 'o'));
      } catch (e) { await storage.delete(key).catch(() => undefined); throw e; }
    }
    if (project.status === 'DRAFT') await db.project.update({ where: { id: project.id }, data: { status: 'IN_CREATION' } });
    res.status(created.length ? 201 : 400).json({ created, rejected });
  } catch (e) { next(e); } finally { await cleanup(); }
}));

mediaRouter.patch('/:mediaId', asyncHandler(async (req, res) => {
  const p = await getOwnedProject(param(req, 'id'), me(req).id);
  const { caption } = parse(z.object({ caption: z.string().trim().max(200).nullable() }), req.body);
  const m = p.media.find((x) => x.id === param(req, 'mediaId'));
  if (!m) throw notFound('Ficheiro não encontrado');
  const row = await getDb().projectMedia.update({ where: { id: m.id }, data: { caption: caption || null } });
  res.json({ media: mediaView(row as never, 'o') });
}));

mediaRouter.delete('/:mediaId', asyncHandler(async (req, res) => {
  const p = await getOwnedProject(param(req, 'id'), me(req).id);
  assertEditable(p);
  const m = p.media.find((x) => x.id === param(req, 'mediaId'));
  if (!m) throw notFound('Ficheiro não encontrado');
  await getStorage().delete(m.storageKey);
  await getDb().projectMedia.delete({ where: { id: m.id } });
  // Remove referências na experiência guardada (se existir) para não ficar uma experiência inválida.
  if (p.experience && JSON.stringify(p.experience).includes(m.id)) await getDb().project.update({ where: { id: p.id }, data: { experience: Prisma.DbNull } });
  res.status(204).end();
}));
