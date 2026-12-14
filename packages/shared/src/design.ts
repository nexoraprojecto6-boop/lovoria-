import { z } from 'zod';

/**
 * DNA visual de um presente.
 * Tudo aqui são IDs de catálogos fechados: a IA (Gemini) escolhe IDs, nunca escreve
 * código, CSS ou SVG. O renderer só desenha o que existe nestes catálogos.
 */

export const MOODS = ['romantic', 'nostalgic', 'funny', 'tender', 'celebration', 'elegant'] as const;
export type Mood = (typeof MOODS)[number];

export const MOOD_LABELS: Record<Mood, string> = {
  romantic: 'Romântico', nostalgic: 'Nostálgico', funny: 'Bem-humorado', tender: 'Terno', celebration: 'Celebração', elegant: 'Elegante',
};

/** Relação entre o tema do modelo (THEMES) e o humor do design. */
export const MOOD_BY_THEME = {
  romantic: 'romantic', elegant: 'elegant', playful: 'funny', nostalgic: 'nostalgic', celebration: 'celebration', serene: 'tender',
} as const satisfies Record<string, Mood>;
export const moodFromTheme = (theme: keyof typeof MOOD_BY_THEME): Mood => MOOD_BY_THEME[theme];

// ---------------------------------------------------------------------------
// Tipografia (carregada do Google Fonts em runtime, sempre com fallback seguro)
// ---------------------------------------------------------------------------
export interface FontPair {
  id: string;
  label: string;
  /** Títulos */ display: string;
  /** Frases de destaque (mensagens) */ script: string;
  /** Texto corrido */ body: string;
  /** Famílias para o URL css2 do Google Fonts (já codificadas). */ google: readonly string[];
}

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const CURSIVE = '"Brush Script MT", cursive';
const MONO = '"Courier New", monospace';

export const FONT_PAIRS = [
  { id: 'playfair-lato', label: 'Clássica', display: `"Playfair Display", ${SERIF}`, script: `"Playfair Display", ${SERIF}`, body: `"Lato", ${SANS}`, google: ['Playfair+Display:ital,wght@0,500;0,700;1,500', 'Lato:wght@400;700'] },
  { id: 'cormorant-jost', label: 'Refinada', display: `"Cormorant Garamond", ${SERIF}`, script: `"Cormorant Garamond", ${SERIF}`, body: `"Jost", ${SANS}`, google: ['Cormorant+Garamond:ital,wght@0,500;0,700;1,500', 'Jost:wght@400;500'] },
  { id: 'dancing-lora', label: 'Carta de amor', display: `"Dancing Script", ${CURSIVE}`, script: `"Dancing Script", ${CURSIVE}`, body: `"Lora", ${SERIF}`, google: ['Dancing+Script:wght@500;700', 'Lora:ital,wght@0,400;1,400'] },
  { id: 'vibes-baskerville', label: 'Caligrafia', display: `"Great Vibes", ${CURSIVE}`, script: `"Great Vibes", ${CURSIVE}`, body: `"Libre Baskerville", ${SERIF}`, google: ['Great+Vibes', 'Libre+Baskerville:ital@0;1'] },
  { id: 'fraunces-dmsans', label: 'Moderna suave', display: `"Fraunces", ${SERIF}`, script: `"Fraunces", ${SERIF}`, body: `"DM Sans", ${SANS}`, google: ['Fraunces:ital,wght@0,500;1,500', 'DM+Sans:wght@400;500'] },
  { id: 'caveat-nunito', label: 'Diário à mão', display: `"Caveat", ${CURSIVE}`, script: `"Caveat", ${CURSIVE}`, body: `"Nunito", ${SANS}`, google: ['Caveat:wght@500;700', 'Nunito:wght@400;700'] },
  { id: 'abril-poppins', label: 'Cartaz alegre', display: `"Abril Fatface", ${SERIF}`, script: `"Abril Fatface", ${SERIF}`, body: `"Poppins", ${SANS}`, google: ['Abril+Fatface', 'Poppins:wght@400;500'] },
  { id: 'cinzel-crimson', label: 'Monumental', display: `"Cinzel", ${SERIF}`, script: `"Cinzel", ${SERIF}`, body: `"Crimson Text", ${SERIF}`, google: ['Cinzel:wght@500;700', 'Crimson+Text:ital,wght@0,400;1,400'] },
  { id: 'pacifico-quicksand', label: 'Retro doce', display: `"Pacifico", ${CURSIVE}`, script: `"Pacifico", ${CURSIVE}`, body: `"Quicksand", ${SANS}`, google: ['Pacifico', 'Quicksand:wght@400;600'] },
  { id: 'elite-courier', label: 'Máquina de escrever', display: `"Special Elite", ${MONO}`, script: `"Special Elite", ${MONO}`, body: `"Courier Prime", ${MONO}`, google: ['Special+Elite', 'Courier+Prime:wght@400;700'] },
  { id: 'fell-crimson', label: 'Livro antigo', display: `"IM Fell English", ${SERIF}`, script: `"IM Fell English", ${SERIF}`, body: `"Crimson Text", ${SERIF}`, google: ['IM+Fell+English:ital@0;1', 'Crimson+Text:ital,wght@0,400;1,400'] },
] as const satisfies readonly FontPair[];
export type FontPairId = (typeof FONT_PAIRS)[number]['id'];
export const FONT_PAIR_IDS = FONT_PAIRS.map((f) => f.id) as FontPairId[];
export const getFontPair = (id: string): FontPair => FONT_PAIRS.find((f) => f.id === id) ?? FONT_PAIRS[0];
export const fontsHref = (id: string) => `https://fonts.googleapis.com/css2?${getFontPair(id).google.map((f) => `family=${f}`).join('&')}&display=swap`;

// ---------------------------------------------------------------------------
// Catálogos de efeitos (todos implementados no renderer com CSS/SVG/WebAudio)
// ---------------------------------------------------------------------------
export const TEXTURES = ['paper', 'film-grain', 'linen', 'dust', 'vhs', 'halftone', 'none'] as const;
export const AMBIENTS = ['petals', 'hearts', 'stars', 'fireflies', 'snow', 'leaves', 'bubbles', 'embers', 'dust', 'none'] as const;
export const CORNERS = ['line', 'flourish', 'deco', 'vine', 'dots'] as const;
export const DIVIDERS = ['wave', 'dots', 'heartline', 'diamond', 'sprig'] as const;
export const SEALS = ['wax-round', 'wax-scallop', 'stamp-ring'] as const;
export const TEXT_FX = ['typewriter', 'ink', 'handwrite', 'word-blur', 'rise', 'focus-pull', 'shimmer'] as const;
export const REVEALS = ['rise', 'fade', 'zoom', 'tilt', 'slide'] as const;
/** Como as fotografias/memórias são mostradas (só apresentação: os ficheiros nunca são alterados). */
export const PHOTO_STYLES = ['masonry', 'scatter', 'slideshow', 'filmstrip', 'story'] as const;
export const SCALES = ['major', 'minor', 'lydian', 'dorian', 'pentatonic'] as const;

export type Texture = (typeof TEXTURES)[number];
export type Ambient = (typeof AMBIENTS)[number];
export type Corner = (typeof CORNERS)[number];
export type Divider = (typeof DIVIDERS)[number];
export type Seal = (typeof SEALS)[number];
export type TextFx = (typeof TEXT_FX)[number];
export type RevealFx = (typeof REVEALS)[number];
export type PhotoStyle = (typeof PHOTO_STYLES)[number];
export type Scale = (typeof SCALES)[number];

/** Escolhas por eixo, usadas por quem sugere (IA) e por quem gera (DNA). */
export interface DesignChoices {
  fontPair: FontPairId; texture: Texture; ambient: Ambient; corner: Corner; divider: Divider; seal: Seal; textFx: TextFx; reveal: RevealFx; photoStyle: PhotoStyle;
}
export const DESIGN_CATALOG: { [K in keyof DesignChoices]: readonly DesignChoices[K][] } = {
  fontPair: FONT_PAIR_IDS, texture: TEXTURES, ambient: AMBIENTS, corner: CORNERS, divider: DIVIDERS, seal: SEALS, textFx: TEXT_FX, reveal: REVEALS, photoStyle: PHOTO_STYLES,
};

/** Preferências sugeridas (por exemplo pela IA); o gerador respeita os IDs válidos e ignora o resto. */
export type DesignPreference = Partial<DesignChoices> & { mood?: Mood; hue?: number };

const en = <T extends string>(v: readonly T[]) => z.enum(v as unknown as [T, ...T[]]);

export const designSchema = z.object({
  v: z.literal(1).default(1),
  /** Identificador curto (apenas informativo). A unicidade vive na base de dados. */
  dna: z.string().min(4).max(40),
  mood: z.enum(MOODS),
  fontPair: en(FONT_PAIR_IDS),
  texture: en(TEXTURES),
  ambient: en(AMBIENTS),
  corner: en(CORNERS),
  divider: en(DIVIDERS),
  seal: en(SEALS),
  textFx: en(TEXT_FX),
  reveal: en(REVEALS),
  photoStyle: en(PHOTO_STYLES).default('masonry'),
  /** Matiz base (0–359) usado para brilhos e sombras coloridas. */
  hue: z.number().int().min(0).max(359),
  /** Paleta própria deste design: [fundo, papel, destaque, profundo]. Guardada para não mudar entre pré-visualizações. */
  /** Decoração criada pela IA: SVG só como data URI (mostrado em <img>). */
  art: z.object({
    corners: z.array(z.string().max(9000).regex(/^data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+$/)).max(4),
    particle: z.string().max(9000).regex(/^data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+$/).optional(),
    motion: z.enum(['float', 'twinkle', 'sway', 'fall']),
    phrases: z.array(z.string().max(90)).max(6),
  }).optional(),
  palette: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).length(4),
  /** Música de fundo: sempre existe. 'generative' = ambiente sintetizado no browser (livre de direitos). */
  audio: z.object({
    source: z.enum(['generative', 'track']).default('generative'),
    trackId: z.string().max(64).optional(),
    scale: en(SCALES),
    root: z.number().int().min(0).max(11),
    tempo: z.number().int().min(40).max(110),
    /** Volume de 5 a 100. */
    volume: z.number().int().min(5).max(100).default(55),
  }),
});
export type DesignSpec = z.infer<typeof designSchema>;

// ---------------------------------------------------------------------------
// Música: o humor da música é independente do tema do presente
// ---------------------------------------------------------------------------
export const MUSIC_MOOD_LABELS: Record<Mood, string> = {
  romantic: 'Romântica', nostalgic: 'Nostálgica', funny: 'Alegre', tender: 'Terna', celebration: 'Festiva', elegant: 'Elegante',
};

const MUSIC_PROFILES: Record<Mood, { scales: readonly Scale[]; tempo: [number, number] }> = {
  romantic: { scales: ['major', 'lydian', 'pentatonic'], tempo: [48, 64] },
  nostalgic: { scales: ['dorian', 'minor', 'pentatonic'], tempo: [44, 58] },
  funny: { scales: ['pentatonic', 'major'], tempo: [70, 96] },
  tender: { scales: ['major', 'pentatonic', 'lydian'], tempo: [46, 62] },
  celebration: { scales: ['major', 'lydian', 'pentatonic'], tempo: [66, 92] },
  elegant: { scales: ['minor', 'dorian', 'lydian'], tempo: [42, 56] },
};

/** Parâmetros musicais determinísticos para um humor e uma semente (mesma semente → mesma música). */
export function audioFor(mood: Mood, seed: number, volume = 55): DesignSpec['audio'] {
  let a = (seed ^ 0x9e3779b9) >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const p = MUSIC_PROFILES[mood];
  return { source: 'generative', scale: p.scales[Math.floor(r() * p.scales.length)]!, root: Math.floor(r() * 12), tempo: Math.round(p.tempo[0] + r() * (p.tempo[1] - p.tempo[0])), volume };
}

// Nomes para mostrar ao cliente
export const TEXTURE_LABELS: Record<Texture, string> = { paper: 'Papel', 'film-grain': 'Grão de filme', linen: 'Linho', dust: 'Pó antigo', vhs: 'VHS', halftone: 'Retícula', none: 'Limpa' };
export const AMBIENT_LABELS: Record<Ambient, string> = { petals: 'Pétalas', hearts: 'Corações', stars: 'Estrelas', fireflies: 'Pirilampos', snow: 'Neve', leaves: 'Folhas', bubbles: 'Bolhas', embers: 'Brasas', dust: 'Poeira de luz', none: 'Sem partículas' };
export const TEXT_FX_LABELS: Record<TextFx, string> = { typewriter: 'Máquina de escrever', ink: 'Tinta', handwrite: 'Escrita à mão', 'word-blur': 'Palavra a palavra', rise: 'Subida suave', 'focus-pull': 'Foco', shimmer: 'Brilho' };
export const PHOTO_STYLE_LABELS: Record<PhotoStyle, string> = { masonry: 'Mural', scatter: 'Polaroids espalhadas', slideshow: 'Apresentação', filmstrip: 'Rolo de filme', story: 'História, uma a uma' };
