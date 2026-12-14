import { z } from 'zod';
import type { PlanCode } from './constants';
import { designSchema } from './design';

/**
 * Esquema do motor de experiências.
 * A experiência pública é SEMPRE renderizada a partir deste JSON validado e de
 * componentes pré-autorizados (BLOCK_REGISTRY). Nunca se executa código vindo da IA.
 */

export const THEMES = ['romantic', 'elegant', 'playful', 'nostalgic', 'celebration', 'serene'] as const;
export const DECORATIONS = ['hearts', 'sparkles', 'petals', 'stars', 'confetti', 'lanterns', 'none'] as const;
export const FRAME_STYLES = ['classic', 'polaroid', 'rounded', 'gold', 'film', 'minimal'] as const;
export const ANIMATIONS = ['gentle', 'dreamy', 'lively', 'none'] as const;
export const OPENINGS = ['envelope', 'box', 'seal', 'curtain', 'fade'] as const;
export const MESSAGE_STYLES = ['script', 'serif', 'handwritten', 'plain'] as const;

export type Theme = (typeof THEMES)[number];
export type Decoration = (typeof DECORATIONS)[number];
export type FrameStyle = (typeof FRAME_STYLES)[number];

export const BLOCK_TYPES = [
  'cover', 'letter', 'gallery', 'timeline', 'video', 'audio', 'message',
  'counter', 'secret', 'reveal', 'surprises', 'finale', 'closing',
] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];

const text = (max: number) => z.string().trim().max(max);
const id = z.string().min(1).max(64);
export const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Cor hexadecimal inválida (#RRGGBB)');
const mediaId = z.string().min(1).max(64);

const base = { id };

export const coverBlock = z.object({
  ...base, type: z.literal('cover'),
  title: text(120).min(1), subtitle: text(240).optional(), buttonLabel: text(40).default('Abrir presente'),
  mediaId: mediaId.optional(),
});
export const letterBlock = z.object({
  ...base, type: z.literal('letter'),
  heading: text(120).optional(), body: text(6000).min(1), signature: text(80).optional(), animated: z.boolean().default(true),
});
export const galleryBlock = z.object({
  ...base, type: z.literal('gallery'),
  heading: text(120).optional(),
  items: z.array(z.object({ mediaId, caption: text(200).optional(), frame: z.enum(FRAME_STYLES).optional() })).min(1).max(100),
});
export const timelineBlock = z.object({
  ...base, type: z.literal('timeline'),
  heading: text(120).optional(),
  events: z.array(z.object({ date: text(40).optional(), title: text(120).min(1), text: text(1200).optional(), mediaId: mediaId.optional() })).min(1).max(40),
});
export const videoBlock = z.object({ ...base, type: z.literal('video'), mediaId, caption: text(200).optional() });
export const audioBlock = z.object({ ...base, type: z.literal('audio'), mediaId, caption: text(200).optional() });
export const messageBlock = z.object({
  ...base, type: z.literal('message'), text: text(1200).min(1), style: z.enum(MESSAGE_STYLES).default('serif'),
});
export const counterBlock = z.object({
  ...base, type: z.literal('counter'), label: text(120).min(1), since: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data AAAA-MM-DD'),
});
export const secretBlock = z.object({
  ...base, type: z.literal('secret'), hint: text(160).min(1), reveal: text(1200).min(1),
});
export const revealBlock = z.object({
  ...base, type: z.literal('reveal'), heading: text(120).optional(),
  steps: z.array(z.object({ label: text(80).min(1), text: text(600).min(1) })).min(1).max(12),
});
export const surprisesBlock = z.object({
  ...base, type: z.literal('surprises'), heading: text(120).optional(),
  steps: z.array(z.object({ label: text(80).min(1), text: text(600).min(1), mediaId: mediaId.optional() })).min(1).max(12),
});
export const finaleBlock = z.object({
  ...base, type: z.literal('finale'), title: text(120).min(1), message: text(1500).min(1), buttonLabel: text(40).default('Ver surpresa'),
});
export const closingBlock = z.object({ ...base, type: z.literal('closing'), message: text(600).min(1) });

export const blockSchema = z.discriminatedUnion('type', [
  coverBlock, letterBlock, galleryBlock, timelineBlock, videoBlock, audioBlock, messageBlock,
  counterBlock, secretBlock, revealBlock, surprisesBlock, finaleBlock, closingBlock,
]);
export type Block = z.infer<typeof blockSchema>;

export const experienceSchema = z.object({
  version: z.literal(1).default(1),
  title: text(120).min(1),
  language: z.enum(['pt', 'en', 'es', 'fr']).default('pt'),
  theme: z.enum(THEMES).default('romantic'),
  palette: z.array(hexColor).min(3).max(6),
  decorations: z.array(z.enum(DECORATIONS)).max(3).default(['hearts']),
  frameStyle: z.enum(FRAME_STYLES).default('classic'),
  animation: z.enum(ANIMATIONS).default('gentle'),
  opening: z.enum(OPENINGS).default('envelope'),
  musicMediaId: mediaId.optional(),
  /** DNA visual único do presente (opcional: experiências antigas continuam válidas). */
  design: designSchema.optional(),
  blocks: z.array(blockSchema).min(1).max(60),
});
export type Experience = z.infer<typeof experienceSchema>;

/** Plano mínimo exigido por cada tipo de bloco e por decoração/abertura. */
export const BLOCK_REGISTRY: Record<BlockType, { label: string; minPlan: PlanCode; needsMedia: boolean }> = {
  cover: { label: 'Capa de abertura', minPlan: 'ESSENTIAL', needsMedia: false },
  gallery: { label: 'Galeria com molduras', minPlan: 'ESSENTIAL', needsMedia: true },
  message: { label: 'Mensagem', minPlan: 'ESSENTIAL', needsMedia: false },
  finale: { label: 'Surpresa final', minPlan: 'ESSENTIAL', needsMedia: false },
  closing: { label: 'Mensagem de encerramento', minPlan: 'ESSENTIAL', needsMedia: false },
  letter: { label: 'Carta', minPlan: 'ESSENTIAL', needsMedia: false },
  video: { label: 'Vídeo', minPlan: 'PREMIUM', needsMedia: true },
  audio: { label: 'Áudio', minPlan: 'PREMIUM', needsMedia: true },
  timeline: { label: 'Linha do tempo', minPlan: 'PREMIUM', needsMedia: false },
  counter: { label: 'Contador', minPlan: 'PREMIUM', needsMedia: false },
  secret: { label: 'Mensagem escondida', minPlan: 'PREMIUM', needsMedia: false },
  reveal: { label: 'Revelação progressiva', minPlan: 'PREMIUM', needsMedia: false },
  surprises: { label: 'Sequência de surpresas', minPlan: 'EXCLUSIVE', needsMedia: false },
};

export const DECORATION_MIN_PLAN: Record<Decoration, PlanCode> = {
  none: 'ESSENTIAL', hearts: 'ESSENTIAL', sparkles: 'ESSENTIAL',
  petals: 'PREMIUM', stars: 'PREMIUM', confetti: 'PREMIUM', lanterns: 'EXCLUSIVE',
};
export const OPENING_MIN_PLAN = { fade: 'ESSENTIAL', envelope: 'ESSENTIAL', box: 'ESSENTIAL', seal: 'PREMIUM', curtain: 'EXCLUSIVE' } as const satisfies Record<(typeof OPENINGS)[number], PlanCode>;

export const THEME_LABELS: Record<Theme, string> = {
  romantic: 'Romântico', elegant: 'Elegante', playful: 'Divertido', nostalgic: 'Nostálgico', celebration: 'Celebração', serene: 'Sereno',
};
export const DECORATION_LABELS: Record<Decoration, string> = {
  hearts: 'Corações', sparkles: 'Brilhos', petals: 'Pétalas', stars: 'Estrelas', confetti: 'Confete', lanterns: 'Lanternas', none: 'Sem decoração',
};
export const FRAME_LABELS: Record<FrameStyle, string> = {
  classic: 'Clássica', polaroid: 'Polaroid', rounded: 'Arredondada', gold: 'Dourada', film: 'Película', minimal: 'Minimal',
};
export const OPENING_LABELS = { envelope: 'Envelope', box: 'Caixa de presente', curtain: 'Cortina', fade: 'Desvanecer', seal: 'Selo de cera' } as const;
export const ANIMATION_LABELS = { gentle: 'Suave', dreamy: 'Sonhadora', lively: 'Animada', none: 'Sem animação' } as const;

export const PALETTE_PRESETS: { id: string; name: string; colors: string[] }[] = [
  { id: 'blush', name: 'Rosa e creme', colors: ['#F8E8ED', '#FFFFFF', '#D88AA5', '#B9486E'] },
  { id: 'rose-gold', name: 'Rosé dourado', colors: ['#FBF4EA', '#FFFDFB', '#C98B8B', '#B8935A'] },
  { id: 'ruby', name: 'Rubi romântico', colors: ['#FFF1F2', '#FFFFFF', '#C2263F', '#7A1F3D'] },
  { id: 'lavender', name: 'Lavanda', colors: ['#F3EEF9', '#FFFFFF', '#9A86C9', '#5E4B8B'] },
  { id: 'sunset', name: 'Pôr do sol', colors: ['#FFF3E6', '#FFFFFF', '#F08A6B', '#B5446E'] },
];

export type PlanViolation = { path: string; message: string };

/** Verifica se uma experiência só usa recursos incluídos no plano. */
export function checkExperienceAgainstPlan(exp: Experience, plan: PlanCode): PlanViolation[] {
  const rank = { ESSENTIAL: 1, PREMIUM: 2, EXCLUSIVE: 3 } as const;
  const out: PlanViolation[] = [];
  exp.blocks.forEach((b, i) => {
    const min = BLOCK_REGISTRY[b.type].minPlan;
    if (rank[plan] < rank[min]) out.push({ path: `blocks.${i}`, message: `"${BLOCK_REGISTRY[b.type].label}" requer o plano ${min}.` });
  });
  exp.decorations.forEach((d) => {
    if (rank[plan] < rank[DECORATION_MIN_PLAN[d]]) out.push({ path: 'decorations', message: `A decoração "${DECORATION_LABELS[d]}" requer o plano ${DECORATION_MIN_PLAN[d]}.` });
  });
  if (rank[plan] < rank[OPENING_MIN_PLAN[exp.opening]]) out.push({ path: 'opening', message: `A abertura "${OPENING_LABELS[exp.opening]}" requer o plano ${OPENING_MIN_PLAN[exp.opening]}.` });
  return out;
}

/** Devolve todos os mediaIds referenciados na experiência. */
export function collectMediaIds(exp: Experience): string[] {
  const ids = new Set<string>();
  if (exp.musicMediaId) ids.add(exp.musicMediaId);
  for (const b of exp.blocks) {
    if (b.type === 'cover' && b.mediaId) ids.add(b.mediaId);
    if (b.type === 'gallery') b.items.forEach((i) => ids.add(i.mediaId));
    if (b.type === 'timeline') b.events.forEach((e) => e.mediaId && ids.add(e.mediaId));
    if (b.type === 'video' || b.type === 'audio') ids.add(b.mediaId);
    if (b.type === 'surprises') b.steps.forEach((s) => s.mediaId && ids.add(s.mediaId));
  }
  return [...ids];
}
