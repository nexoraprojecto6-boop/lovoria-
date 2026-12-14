import { Router, raw } from 'express';
import multer from 'multer';
import { Prisma } from '@prisma/client';
import { createReadStream, createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { mkdir, open, readdir, rename, rm, mkdtemp, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID, randomBytes } from 'node:crypto';
import { MIME_BY_KIND, type MediaKind } from '@lovoria/shared';
import { z } from 'zod';
import { getDb } from '../../db';
import { me } from '../../middleware/auth';
import { chunkLimiter, uploadLimiter } from '../../middleware/rate-limit';
import { signUploadTicket, verifyUploadTicket } from '../../services/tokens';
import { asyncHandler, param, parse } from '../../utils/http';
import { HttpError, notFound, unprocessable } from '../../utils/errors';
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

// ---------------------------------------------------------------------------
// Envio rápido de ficheiros grandes: dividido em partes enviadas em paralelo (o cliente reenvia só a parte que falhar)
// ---------------------------------------------------------------------------
export const CHUNK_BYTES = 5 * 1024 * 1024;
const CHUNK_ROOT = join(tmpdir(), 'lovoria-chunks');
const chunkDir = (jid: string) => join(CHUNK_ROOT, jid.replace(/[^a-zA-Z0-9_-]/g, ''));

mediaRouter.post('/uploads', uploadLimiter, asyncHandler(async (req, res) => {
  const body = parse(z.object({ name: z.string().trim().min(1).max(200), size: z.number().int().min(1), intent: z.enum(['auto', 'audio']).default('auto') }), req.body);
  const user = me(req);
  const project = await getOwnedProject(param(req, 'id'), user.id);
  assertEditable(project);
  const s = await getSettings();
  const maxBytes = Math.max(s.uploadMaxImageMb, s.uploadMaxVideoMb, s.uploadMaxAudioMb) * 1024 * 1024;
  if (body.size > maxBytes) throw unprocessable(`Ficheiro demasiado grande (máx. ${Math.round(maxBytes / 1024 / 1024)} MB).`);
  const total = Math.ceil(body.size / CHUNK_BYTES);
  const ticket = signUploadTicket({ pid: project.id, uid: user.id, name: sanitizeFilename(body.name), size: body.size, total, chunk: CHUNK_BYTES, intent: body.intent, jid: randomBytes(12).toString('hex') });
  res.status(201).json({ uploadId: ticket, chunkSize: CHUNK_BYTES, total });
}));

mediaRouter.put('/uploads/:uploadId/:index', chunkLimiter, raw({ type: 'application/octet-stream', limit: CHUNK_BYTES + 4096 }), asyncHandler(async (req, res) => {
  const t = verifyUploadTicket(param(req, 'uploadId'));
  if (!t || t.uid !== me(req).id || t.pid !== param(req, 'id')) throw new HttpError(403, 'Envio inválido ou expirado', 'BAD_UPLOAD');
  const index = Number(param(req, 'index'));
  if (!Number.isInteger(index) || index < 0 || index >= t.total) throw unprocessable('Parte inválida');
  const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  const expected = index < t.total - 1 ? t.chunk : t.size - t.chunk * (t.total - 1);
  if (body.length !== expected) throw unprocessable('Tamanho da parte incorreto');
  const dir = chunkDir(t.jid);
  await mkdir(dir, { recursive: true });
  const tmp = join(dir, `${index}.part`);
  await writeFile(tmp, body);
  await rename(tmp, join(dir, String(index)));
  res.status(204).end();
}));

mediaRouter.post('/uploads/:uploadId/complete', uploadLimiter, asyncHandler(async (req, res) => {
  const user = me(req);
  const t = verifyUploadTicket(param(req, 'uploadId'));
  if (!t || t.uid !== user.id || t.pid !== param(req, 'id')) throw new HttpError(403, 'Envio inválido ou expirado', 'BAD_UPLOAD');
  const dir = chunkDir(t.jid);
  const final = join(dir, 'final');
  try {
    const present = new Set(await readdir(dir).catch(() => [] as string[]));
    const missing = Array.from({ length: t.total }, (_, i) => i).filter((i) => !present.has(String(i)));
    if (missing.length) { res.status(409).json({ error: { code: 'MISSING_CHUNKS', message: 'Faltam partes do ficheiro.', details: { missing } } }); return; }
    const out = createWriteStream(final);
    for (let i = 0; i < t.total; i++) await pipeline(createReadStream(join(dir, String(i))), out, { end: false });
    await new Promise<void>((ok, bad) => out.end((e: unknown) => (e ? bad(e) : ok())));
    const size = (await stat(final)).size;
    if (size !== t.size) throw unprocessable('O ficheiro recebido está incompleto.');

    const project = await getOwnedProject(t.pid, user.id);
    assertEditable(project);
    const settings = await getSettings();
    const limits = (await getPlan(project.planCode)).limits;
    const maxMb: Record<MediaKind, number> = { IMAGE: settings.uploadMaxImageMb, VIDEO: settings.uploadMaxVideoMb, AUDIO: settings.uploadMaxAudioMb };
    const cap: Record<MediaKind, number> = { IMAGE: limits.photos, VIDEO: limits.videos, AUDIO: limits.audios };
    let sniffed = sniffMedia(await readHead(final));
    // Gravações de voz (MediaRecorder) vêm como WebM/MP4 "de vídeo": com a intenção declarada tratamos como áudio.
    if (sniffed && t.intent === 'audio' && sniffed.kind === 'VIDEO') sniffed = sniffed.mime === 'video/webm' ? { mime: 'audio/webm', kind: 'AUDIO', ext: 'webm' } : { mime: 'audio/mp4', kind: 'AUDIO', ext: 'm4a' };
    const reject = (reason: string) => { res.status(400).json({ created: [], rejected: [{ name: t.name, reason }] }); };
    if (!sniffed) return reject('Formato não suportado. Use JPG, PNG, WebP, GIF, MP4, MOV, WebM, MP3, M4A, OGG ou WAV.');
    if (!(MIME_BY_KIND[sniffed.kind] as readonly string[]).includes(sniffed.mime)) return reject('Tipo de ficheiro não permitido.');
    if (size > maxMb[sniffed.kind] * 1024 * 1024) return reject(`Demasiado grande (máx. ${maxMb[sniffed.kind]} MB para este tipo).`);
    if (cap[sniffed.kind] === 0) return reject(`O plano ${project.planCode} não inclui este tipo de ficheiro. Escolha o plano Premium ou superior.`);
    if (project.media.filter((m) => m.kind === sniffed!.kind).length >= cap[sniffed.kind]) return reject(`Limite do plano atingido (${cap[sniffed.kind]}).`);

    const storage = getStorage();
    const key = `projects/${project.id}/${randomUUID()}.${sniffed.ext}`;
    await storage.putFile(key, final, sniffed.mime);
    try {
      const position = project.media.reduce((m, x) => Math.max(m, x.position), -1) + 1;
      const row = await getDb().projectMedia.create({ data: { projectId: project.id, kind: sniffed.kind, originalName: t.name, mimeType: sniffed.mime, sizeBytes: size, storageKey: key, position } });
      if (project.status === 'DRAFT') await getDb().project.update({ where: { id: project.id }, data: { status: 'IN_CREATION' } });
      res.status(201).json({ created: [mediaView(row as never, 'o')], rejected: [] });
    } catch (e) { await storage.delete(key).catch(() => undefined); throw e; }
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}));
