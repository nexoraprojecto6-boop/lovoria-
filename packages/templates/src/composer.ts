import {
  experienceSchema, personalizationSchema, projectContentSchema,
  type Block, type ContentText, type Experience, type Language, type PlanCode, type Personalization, type ProjectContent,
  BLOCK_REGISTRY, DECORATION_MIN_PLAN, OPENING_MIN_PLAN, planAtLeast,
} from '@lovoria/shared';
import type { TemplateDefinition } from './schemas/template';

export interface ComposerMedia { id: string; kind: 'IMAGE' | 'VIDEO' | 'AUDIO'; caption?: string | null; position: number }
export interface ComposerProject {
  title: string;
  giverName: string;
  receiverName: string;
  occasion: string;
  specialDate?: string | null;
  language: Language;
  introMessage?: string | null;
  planCode: PlanCode;
  content?: unknown;
  personalization?: unknown;
}

const T: Record<Language, { forName: (n: string) => string; from: (n: string) => string; open: string; reveal: string; timeline: string; since: (o: string) => string; secretHint: string }> = {
  pt: { forName: (n) => `Para ${n}`, from: (n) => `Com amor, ${n}`, open: 'Abrir presente', reveal: 'Ver surpresa', timeline: 'A nossa linha do tempo', since: (o) => `Tempo desde ${o}`, secretHint: 'Toca para descobrir uma mensagem escondida' },
  en: { forName: (n) => `For ${n}`, from: (n) => `With love, ${n}`, open: 'Open your gift', reveal: 'Reveal the surprise', timeline: 'Our timeline', since: (o) => `Time since ${o}`, secretHint: 'Tap to find a hidden message' },
  es: { forName: (n) => `Para ${n}`, from: (n) => `Con cariño, ${n}`, open: 'Abrir regalo', reveal: 'Ver sorpresa', timeline: 'Nuestra historia', since: (o) => `Tiempo desde ${o}`, secretHint: 'Toca para descubrir un mensaje escondido' },
  fr: { forName: (n) => `Pour ${n}`, from: (n) => `Avec amour, ${n}`, open: 'Ouvrir le cadeau', reveal: 'Voir la surprise', timeline: 'Notre histoire', since: (o) => `Temps depuis ${o}`, secretHint: 'Touchez pour découvrir un message caché' },
};

let counter = 0;
const nid = (p: string) => `${p}_${++counter}`;

/**
 * Compositor LOCAL: transforma os dados do cliente + o modelo numa experiência válida
 * sem recorrer a IA externa. Usa apenas o que o cliente forneceu (não inventa memórias).
 */
export function composeExperience(template: TemplateDefinition, project: ComposerProject, media: ComposerMedia[]): Experience {
  counter = 0;
  const tr = T[project.language] ?? T.pt;
  const content: ProjectContent = projectContentSchema.parse(project.content ?? {});
  const pers: Personalization = personalizationSchema.parse(project.personalization ?? {});
  const cfg = template.config;

  const images = media.filter((m) => m.kind === 'IMAGE').sort((a, b) => a.position - b.position);
  const videos = media.filter((m) => m.kind === 'VIDEO').sort((a, b) => a.position - b.position);
  const audios = media.filter((m) => m.kind === 'AUDIO').sort((a, b) => a.position - b.position);
  const texts = (kind: ContentText['kind']) => content.texts.filter((t) => t.kind === kind && (t.body || t.date));
  const letters = texts('letter');
  const messages = texts('message');
  const stories = texts('story');
  const dates = texts('date');
  const frame = pers.frameStyle ?? cfg.defaultFrame;
  const msgStyle = pers.messageStyle ?? 'serif';

  let letterIdx = 0, messageIdx = 0;
  const blocks: Block[] = [];

  for (const type of cfg.blueprint) {
    switch (type) {
      case 'cover':
        blocks.push({ id: nid('cover'), type: 'cover', title: project.title, subtitle: project.introMessage || `${tr.forName(project.receiverName)} · ${cfg.copy.coverSubtitle}`, buttonLabel: tr.open, mediaId: images[0]?.id });
        break;
      case 'letter': {
        const l = letters[letterIdx++];
        if (l?.body) blocks.push({ id: nid('letter'), type: 'letter', heading: l.title || undefined, body: l.body, signature: tr.from(project.giverName), animated: planAtLeast(project.planCode, BLOCK_REGISTRY.letter.minPlan) });
        break;
      }
      case 'message': {
        const m = messages[messageIdx++];
        if (m?.body) blocks.push({ id: nid('msg'), type: 'message', text: m.body, style: msgStyle });
        break;
      }
      case 'gallery':
        if (images.length) blocks.push({ id: nid('gallery'), type: 'gallery', items: images.map((i) => ({ mediaId: i.id, caption: i.caption || undefined, frame })) });
        break;
      case 'timeline': {
        const events = [
          ...dates.map((d) => ({ date: d.date, title: d.title || d.body.slice(0, 60) || 'Momento especial', text: d.title ? d.body || undefined : undefined })),
          ...stories.map((s) => ({ title: s.title || 'Uma memória', text: s.body })),
        ].slice(0, 40);
        if (events.length) blocks.push({ id: nid('timeline'), type: 'timeline', heading: tr.timeline, events });
        break;
      }
      case 'counter': {
        const since = project.specialDate || dates.find((d) => d.date)?.date;
        if (since) blocks.push({ id: nid('counter'), type: 'counter', label: tr.since(project.occasion), since });
        break;
      }
      case 'secret': {
        const m = messages[messageIdx++] ?? letters[letterIdx];
        if (m?.body) blocks.push({ id: nid('secret'), type: 'secret', hint: tr.secretHint, reveal: m.body });
        break;
      }
      case 'reveal':
      case 'surprises': {
        const steps = messages.slice(messageIdx).filter((m) => m.body).map((m, i) => ({ label: m.title || `${i + 1}`, text: m.body }));
        if (steps.length) {
          messageIdx = messages.length;
          blocks.push(type === 'reveal'
            ? { id: nid('reveal'), type: 'reveal', steps }
            : { id: nid('surprises'), type: 'surprises', steps });
        }
        break;
      }
      case 'video':
        videos.forEach((v) => blocks.push({ id: nid('video'), type: 'video', mediaId: v.id, caption: v.caption || undefined }));
        break;
      case 'audio':
        audios.forEach((a) => blocks.push({ id: nid('audio'), type: 'audio', mediaId: a.id, caption: a.caption || undefined }));
        break;
      case 'finale':
        blocks.push({ id: nid('finale'), type: 'finale', title: cfg.copy.finaleTitle, message: project.introMessage || `${tr.from(project.giverName)}`, buttonLabel: tr.reveal });
        break;
      case 'closing':
        blocks.push({ id: nid('closing'), type: 'closing', message: cfg.copy.closing });
        break;
    }
  }

  // Vídeos e áudios enviados mas não previstos no blueprint entram antes do encerramento (se o plano permitir).
  const used = new Set(blocks.flatMap((b) => (b.type === 'video' || b.type === 'audio' ? [b.mediaId] : [])));
  const closingAt = blocks.findIndex((b) => b.type === 'closing');
  const extras: Block[] = [
    ...videos.filter((v) => !used.has(v.id)).map((v): Block => ({ id: nid('video'), type: 'video', mediaId: v.id, caption: v.caption || undefined })),
    ...audios.filter((a) => !used.has(a.id)).map((a): Block => ({ id: nid('audio'), type: 'audio', mediaId: a.id, caption: a.caption || undefined })),
  ].filter((b) => planAtLeast(project.planCode, BLOCK_REGISTRY[b.type].minPlan));
  if (extras.length) blocks.splice(closingAt < 0 ? blocks.length : closingAt, 0, ...extras);

  // Blocos que o plano não inclui são omitidos (nunca falham silenciosamente na publicação: o plano é verificado à parte).
  const allowed = blocks.filter((b) => planAtLeast(project.planCode, BLOCK_REGISTRY[b.type].minPlan));
  if (!allowed.some((b) => b.type === 'cover')) allowed.unshift({ id: nid('cover'), type: 'cover', title: project.title, buttonLabel: tr.open });

  const decorations = (pers.decorations ?? cfg.defaultDecorations).filter((d) => planAtLeast(project.planCode, DECORATION_MIN_PLAN[d]));
  const openingWanted = pers.opening ?? cfg.defaultOpening;
  const opening = planAtLeast(project.planCode, OPENING_MIN_PLAN[openingWanted]) ? openingWanted : 'fade';

  return experienceSchema.parse({
    version: 1,
    title: project.title,
    language: project.language,
    theme: pers.theme ?? cfg.defaultTheme,
    palette: pers.palette ?? cfg.defaultPalette,
    decorations: decorations.length ? decorations : ['none'],
    frameStyle: frame,
    animation: pers.animation ?? cfg.defaultAnimation,
    opening,
    musicMediaId: pers.musicMediaId ?? undefined,
    blocks: allowed,
  });
}
