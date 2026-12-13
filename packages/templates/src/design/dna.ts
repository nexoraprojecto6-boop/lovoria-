import {
  DESIGN_CATALOG, audioFor, type Ambient, type DesignChoices, type DesignPreference, type DesignSpec, type FontPairId, type Mood, type Texture,
} from '@lovoria/shared';

/**
 * Gerador de DNA visual. Função pura: o mesmo (seed, mood, prefer) dá sempre o mesmo resultado.
 * A unicidade entre presentes é garantida a jusante (chave UNIQUE na base de dados + distância mínima).
 */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface MoodProfile {
  hues: readonly [number, number][]; // intervalos de matiz (graus)
  sat: [number, number];
  fonts: readonly FontPairId[];
  textures: readonly Texture[];
  ambients: readonly Ambient[];
}

const PROFILES: Record<Mood, MoodProfile> = {
  romantic: { hues: [[335, 359], [0, 14], [300, 334]], sat: [38, 62], fonts: ['playfair-lato', 'cormorant-jost', 'dancing-lora', 'vibes-baskerville'], textures: ['paper', 'linen', 'dust', 'none'], ambients: ['petals', 'hearts', 'stars', 'fireflies'] },
  nostalgic: { hues: [[22, 44], [10, 22], [190, 210]], sat: [26, 48], fonts: ['elite-courier', 'fell-crimson', 'caveat-nunito', 'playfair-lato'], textures: ['film-grain', 'paper', 'vhs', 'dust', 'halftone'], ambients: ['dust', 'leaves', 'fireflies', 'snow'] },
  funny: { hues: [[15, 50], [160, 200], [270, 320]], sat: [60, 85], fonts: ['abril-poppins', 'pacifico-quicksand', 'caveat-nunito', 'fraunces-dmsans'], textures: ['halftone', 'paper', 'none'], ambients: ['bubbles', 'stars', 'petals', 'hearts'] },
  tender: { hues: [[340, 359], [0, 20], [260, 300], [150, 175]], sat: [28, 50], fonts: ['dancing-lora', 'cormorant-jost', 'caveat-nunito', 'fraunces-dmsans'], textures: ['linen', 'paper', 'dust', 'none'], ambients: ['petals', 'fireflies', 'snow', 'bubbles'] },
  celebration: { hues: [[0, 359]], sat: [55, 80], fonts: ['abril-poppins', 'pacifico-quicksand', 'playfair-lato', 'fraunces-dmsans'], textures: ['halftone', 'none', 'paper'], ambients: ['stars', 'embers', 'bubbles', 'petals'] },
  elegant: { hues: [[345, 359], [200, 230], [140, 165], [38, 50]], sat: [24, 46], fonts: ['cinzel-crimson', 'cormorant-jost', 'vibes-baskerville', 'playfair-lato'], textures: ['linen', 'paper', 'none', 'film-grain'], ambients: ['stars', 'embers', 'dust', 'fireflies'] },
};

const pick = <T,>(r: () => number, list: readonly T[]): T => list[Math.floor(r() * list.length)]!;
const between = (r: () => number, [lo, hi]: [number, number]) => lo + r() * (hi - lo);

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const S = s / 100, L = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = S * Math.min(L, 1 - L);
  const f = (n: number) => L - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}
const toHex = ([r, g, b]: [number, number, number]) => `#${[r, g, b].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
const hslToHex = (h: number, s: number, l: number) => toHex(hslToRgb(h, s, l));

function luminance([r, g, b]: [number, number, number]): number {
  const c = [r, g, b].map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}
const contrast = (a: [number, number, number], b: [number, number, number]) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/** Escurece a cor de títulos até ter contraste legível sobre o papel (matizes amarelo/verde precisam de mais escuro). */
function deepColor(h: number, s: number, l: number, paper: [number, number, number], min = 6): string {
  let L = l;
  while (L > 8 && contrast(hslToRgb(h, s, L), paper) < min) L -= 2;
  return hslToHex(h, s, L);
}

const PALETTE_SCHEMES = ['mono', 'analogous', 'split'] as const;

export interface GeneratedDesign {
  design: DesignSpec;
  /** [fundo, papel, destaque, profundo] — o renderer usa as 4 primeiras posições. */
  palette: string[];
  /** Eixos discretos para medir a distância entre designs. */
  axes: number[];
  /** Chave canónica exata: UNIQUE na base de dados. */
  key: string;
}

const PREFERRED_AXES = Object.keys(DESIGN_CATALOG) as (keyof DesignChoices)[];

export function generateDesign(seed: number, mood: Mood, prefer: DesignPreference = {}): GeneratedDesign {
  const r = mulberry32(seed);
  const prof = PROFILES[mood];

  const choose = <K extends keyof DesignChoices>(axis: K, pool: readonly DesignChoices[K][]): DesignChoices[K] => {
    const wanted = prefer[axis];
    if (wanted && (DESIGN_CATALOG[axis] as readonly string[]).includes(wanted as string)) return wanted as DesignChoices[K];
    return pick(r, pool);
  };

  const fontPair = choose('fontPair', prof.fonts);
  const texture = choose('texture', prof.textures);
  const ambient = choose('ambient', prof.ambients);
  const corner = choose('corner', DESIGN_CATALOG.corner);
  const divider = choose('divider', DESIGN_CATALOG.divider);
  const seal = choose('seal', DESIGN_CATALOG.seal);
  const textFx = choose('textFx', DESIGN_CATALOG.textFx);
  const reveal = choose('reveal', DESIGN_CATALOG.reveal);
  const photoStyle = choose('photoStyle', DESIGN_CATALOG.photoStyle);

  // Matiz: a sugestão da IA vale como ponto de partida, com pequena variação para não repetir.
  const range = pick(r, prof.hues);
  const hue = Math.round(
    typeof prefer.hue === 'number' ? (prefer.hue + Math.round((r() - 0.5) * 24) + 360) % 360 : between(r, range) % 360,
  );
  const scheme = pick(r, PALETTE_SCHEMES);
  const sat = Math.round(between(r, prof.sat));
  const hue2 = scheme === 'mono' ? hue : scheme === 'analogous' ? (hue + 24 + Math.round(r() * 16)) % 360 : (hue + 150 + Math.round(r() * 60)) % 360;
  const paperRgb = hslToRgb(hue, Math.max(14, sat - 26), 98.5);
  const palette = [
    hslToHex(hue, Math.max(18, sat - 12), 95 + Math.round(r() * 2)), // fundo
    toHex(paperRgb), // papel
    hslToHex(hue2, sat, 62 + Math.round(r() * 8)), // destaque
    deepColor(hue, Math.min(90, sat + 8), 28 + Math.round(r() * 6), paperRgb), // profundo: títulos, contraste >= 6:1 sobre o papel
  ];

  const audio = audioFor(mood, Math.floor(r() * 2 ** 31));

  const key = [mood, fontPair, texture, ambient, corner, divider, seal, textFx, reveal, photoStyle, hue, scheme, sat, audio.scale, audio.root].join('|');
  const dna = Math.abs(hashString(key)).toString(36).padStart(7, '0').slice(0, 10);

  const axes = [
    FONT_INDEX(fontPair), idx(DESIGN_CATALOG.texture, texture), idx(DESIGN_CATALOG.ambient, ambient), idx(DESIGN_CATALOG.corner, corner),
    idx(DESIGN_CATALOG.divider, divider), idx(DESIGN_CATALOG.seal, seal), idx(DESIGN_CATALOG.textFx, textFx), idx(DESIGN_CATALOG.reveal, reveal), idx(DESIGN_CATALOG.photoStyle, photoStyle),
    Math.floor(hue / 15), PALETTE_SCHEMES.indexOf(scheme), Math.floor(sat / 10), audio.root,
  ];

  const design: DesignSpec = {
    v: 1, dna, mood, fontPair, texture, ambient, corner, divider, seal, textFx, reveal, photoStyle, hue, palette,
    audio,
  };
  return { design, palette, axes, key };
}

const idx = <T,>(list: readonly T[], v: T) => list.indexOf(v);
const FONT_INDEX = (id: FontPairId) => idx(DESIGN_CATALOG.fontPair, id);

/** Número de eixos em que dois designs diferem (quanto maior, mais diferentes). */
export function axesDistance(a: readonly number[], b: readonly number[]): number {
  const n = Math.max(a.length, b.length);
  let d = 0;
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) d++;
  return d;
}

/** Hash FNV-1a de 32 bits (só para o identificador curto, não para unicidade). */
function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h | 0;
}

export { PREFERRED_AXES };
