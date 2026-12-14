import type { Block, Experience } from './experience';

/**
 * Texto do presente: limites, limpeza (sem emojis) e organização automática.
 * As fotografias nunca passam por aqui: este módulo só trata texto.
 */

export const TEXT_LIMITS = {
  title: 60,
  subtitle: 120,
  heading: 60,
  label: 60,
  caption: 90,
  message: 300,
  letter: 1200,
  story: 600,
  reveal: 240,
  secret: 300,
  finale: 400,
  closing: 200,
  dedication: 200,
} as const;
export type TextKind = keyof typeof TEXT_LIMITS;

/** Tipos de texto que são frases completas (levam pontuação final e parágrafos). */
const SENTENCE_KINDS: ReadonlySet<TextKind> = new Set(['message', 'letter', 'story', 'reveal', 'secret', 'finale', 'closing', 'dedication']);
const PARAGRAPH_KINDS: ReadonlySet<TextKind> = new Set(['letter', 'story', 'finale']);

// ---------------------------------------------------------------------------
// Emojis e pictogramas
// ---------------------------------------------------------------------------
// Extended_Pictographic + blocos de formas, símbolos e dingbats (♥ ★ ✦ ❀ ✉ ♪ ▪). ©, ® e ™ ficam.
const PICTO = /(?![\u00A9\u00AE\u2122])[\p{Extended_Pictographic}\p{Regional_Indicator}\u{25A0}-\u{25FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0E}\u{FE0F}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu;
export const hasEmoji = (s: string) => { PICTO.lastIndex = 0; return PICTO.test(s); };
export const stripEmoji = (s: string) => s.replace(PICTO, '').replace(/[ \t]{2,}/g, ' ').replace(/ +([,.;:!?])/g, '$1').trim();

const TAGS = /<[^>]*>/g;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** Percorre qualquer valor e limpa todas as strings (emojis, HTML, caracteres de controlo). */
export function sanitizeDeep<T>(v: T): T {
  if (typeof v === 'string') return stripEmoji(v.replace(TAGS, '').replace(CONTROL, '')) as T;
  if (Array.isArray(v)) return v.map(sanitizeDeep) as T;
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v as object).map(([k, x]) => [k, sanitizeDeep(x)])) as T;
  return v;
}

// ---------------------------------------------------------------------------
// Limites
// ---------------------------------------------------------------------------
export function truncateAtSentence(text: string, max: number): string {
  const t = text.trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const lastEnd = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '), cut.lastIndexOf('.\n'), cut.lastIndexOf('!\n'), cut.lastIndexOf('?\n'));
  if (lastEnd >= max * 0.5) return cut.slice(0, lastEnd + 1).trim();
  const lastSpace = cut.lastIndexOf(' ');
  const base = (lastSpace >= max * 0.5 ? cut.slice(0, lastSpace) : cut.slice(0, max - 1)).replace(/[\s,;:–-]+$/u, '');
  return `${base}…`;
}

export function truncateWords(text: string, max: number): string {
  const t = text.trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace >= max * 0.5 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:–-]+$/u, '');
}

export interface LimitViolation { id: string; kind: string; length: number; max: number; message: string }

/** Valida os textos escritos pelo cliente. Devolve as violações (vazio = tudo ok). */
export function checkContentLimits(texts: { id: string; kind: 'letter' | 'message' | 'story' | 'date'; title?: string; body?: string }[]): LimitViolation[] {
  const out: LimitViolation[] = [];
  const max = { letter: TEXT_LIMITS.letter, message: TEXT_LIMITS.message, story: TEXT_LIMITS.story, date: TEXT_LIMITS.caption } as const;
  for (const t of texts) {
    const body = t.body ?? '';
    if (body.length > max[t.kind]) out.push({ id: t.id, kind: t.kind, length: body.length, max: max[t.kind], message: `Texto demasiado longo (${body.length}/${max[t.kind]} caracteres).` });
    if (t.title && t.title.length > TEXT_LIMITS.heading) out.push({ id: t.id, kind: 'title', length: t.title.length, max: TEXT_LIMITS.heading, message: `Título demasiado longo (${t.title.length}/${TEXT_LIMITS.heading}).` });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Organização automática (local, determinística, sem rede)
// ---------------------------------------------------------------------------
const splitSentences = (t: string) => t.split(/(?<=[.!?…])\s+/u).map((s) => s.trim()).filter(Boolean);

/**
 * Limpa e organiza um texto: corrige espaços e pontuação, põe maiúsculas no início das frases,
 * agrupa frases em parágrafos (cartas e histórias) e respeita o limite do tipo de texto.
 */
export function organizeText(raw: string, kind: TextKind): string {
  const max = TEXT_LIMITS[kind];
  let t = stripEmoji(raw.replace(TAGS, '').replace(CONTROL, ''));
  t = t.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!t) return '';
  t = t.replace(/\.{3,}/g, '…').replace(/([!?])\1{2,}/g, '$1$1').replace(/ +([,.;:!?…])/g, '$1');
  t = t.replace(/(\p{L})([,;:!?])(?=\p{L})/gu, '$1$2 ');
  t = t.replace(/(^|[.!?…]\s+|\n)(\p{Ll})/gu, (_m, p: string, c: string) => p + c.toUpperCase());

  if (SENTENCE_KINDS.has(kind)) {
    if (PARAGRAPH_KINDS.has(kind) && !t.includes('\n') && t.length > 220) {
      const sentences = splitSentences(t);
      const paras: string[] = [];
      for (let i = 0; i < sentences.length; i += 2) paras.push(sentences.slice(i, i + 2).join(' '));
      t = paras.join('\n\n');
    }
    t = t.split('\n').map((line) => (line && !/[.!?…”"\]]$/u.test(line) ? `${line}.` : line)).join('\n');
  } else {
    t = t.replace(/[.,;:]+$/u, '');
  }
  return PARAGRAPH_KINDS.has(kind) || SENTENCE_KINDS.has(kind) ? truncateAtSentence(t, max) : truncateWords(t, max);
}

/** Verdadeiro se o texto "melhorado" mantém os números e os nomes próprios do original. */
export function preservesFacts(original: string, improved: string): boolean {
  const nums = original.match(/\d+/g) ?? [];
  if (!nums.every((n) => improved.includes(n))) return false;
  const names = original.match(/(?<=[^.!?\n]\s)\p{Lu}\p{L}{2,}/gu) ?? [];
  return names.every((n) => improved.includes(n));
}

// ---------------------------------------------------------------------------
// Aplicação a uma experiência inteira
// ---------------------------------------------------------------------------
export interface TextRef { kind: TextKind; value: string }

/** Visita todos os campos de texto visíveis por ordem estável; `fn` devolve o novo valor. */
export function visitTexts(exp: Experience, fn: (t: TextRef) => string): Experience {
  const f = (kind: TextKind, value: string): string => {
    const out = fn({ kind, value });
    return out.trim() ? out : value;
  };
  const fo = (kind: TextKind, value: string | undefined) => (value === undefined ? undefined : f(kind, value));

  const blocks: Block[] = exp.blocks.map((b): Block => {
    switch (b.type) {
      case 'cover': return { ...b, title: f('title', b.title), subtitle: fo('subtitle', b.subtitle) };
      case 'letter': return { ...b, heading: fo('heading', b.heading), body: f('letter', b.body) };
      case 'gallery': return { ...b, heading: fo('heading', b.heading), items: b.items.map((i) => ({ ...i, caption: fo('caption', i.caption) })) };
      case 'timeline': return { ...b, heading: fo('heading', b.heading), events: b.events.map((e) => ({ ...e, title: f('heading', e.title), text: fo('story', e.text) })) };
      case 'video': return { ...b, caption: fo('caption', b.caption) };
      case 'audio': return { ...b, caption: fo('caption', b.caption) };
      case 'message': return { ...b, text: f('message', b.text) };
      case 'counter': return { ...b, label: f('heading', b.label) };
      case 'secret': return { ...b, hint: f('label', b.hint), reveal: f('secret', b.reveal) };
      case 'reveal': return { ...b, heading: fo('heading', b.heading), steps: b.steps.map((s) => ({ label: f('label', s.label), text: f('reveal', s.text) })) };
      case 'surprises': return { ...b, heading: fo('heading', b.heading), steps: b.steps.map((s) => ({ ...s, label: f('label', s.label), text: f('reveal', s.text) })) };
      case 'finale': return { ...b, title: f('heading', b.title), message: f('finale', b.message) };
      case 'closing': return { ...b, message: f('closing', b.message) };
    }
  });
  return { ...exp, title: f('title', exp.title), blocks };
}

export const listTexts = (exp: Experience): TextRef[] => {
  const out: TextRef[] = [];
  visitTexts(exp, (t) => { out.push(t); return t.value; });
  return out;
};

export const applyTexts = (exp: Experience, values: string[]): Experience => {
  let i = 0;
  return visitTexts(exp, (t) => values[i++] ?? t.value);
};

/** Limpa, organiza e limita todos os textos da experiência. */
export const organizeExperienceTexts = (exp: Experience): Experience => visitTexts(exp, (t) => organizeText(t.value, t.kind));

/** Só aplica os limites (usado depois da IA, que pode ser prolixa). */
export const limitExperience = (exp: Experience): Experience =>
  visitTexts(exp, (t) => (SENTENCE_KINDS.has(t.kind) ? truncateAtSentence(stripEmoji(t.value), TEXT_LIMITS[t.kind]) : truncateWords(stripEmoji(t.value), TEXT_LIMITS[t.kind])));

/** Escreve com a grafia certa os nomes do projeto (ex.: «maria» → «Maria»), sem tocar noutras palavras. */
export function fixNames(exp: Experience, names: string[]): Experience {
  const tokens = [...new Set(names.flatMap((n) => n.split(/\s+/)).map((t) => t.trim()).filter((t) => t.length >= 3 && /^\p{L}+$/u.test(t)))];
  if (!tokens.length) return exp;
  const res = tokens.map((t) => [new RegExp(`(?<![\\p{L}])${t}(?![\\p{L}])`, 'giu'), t] as const);
  return visitTexts(exp, (x) => res.reduce((acc, [re, canon]) => acc.replace(re, canon), x.value));
}
