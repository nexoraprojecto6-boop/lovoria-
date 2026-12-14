import { type Ambient, type DesignPreference, type Mood, type PhotoStyle, type TextFx } from './design';

/**
 * Conhecimento de decoração do backend.
 * 1) Descreve, em linguagem natural, o que cada efeito evoca: vai no prompt enviado ao Gemini/Groq/OpenRouter,
 *    que só escolhe IDs; o backend valida e aplica a decoração.
 * 2) Serve também de motor local (sem IA): pontua a ocasião, o parentesco e a mensagem para escolher o humor.
 */

export const DECOR_GUIDE = {
  mood: {
    romantic: 'amor, paixão, namoro, casamento, declarações',
    nostalgic: 'saudade, memórias, viagens no tempo, histórias vividas, fotografias antigas',
    funny: 'humor, amizade descontraída, piadas internas, alegria',
    tender: 'carinho, gratidão, família, pedidos de desculpa sinceros, consolo',
    celebration: 'festa, aniversário, conquistas, surpresas alegres',
    elegant: 'homenagens formais, respeito, profissionalismo, sobriedade',
  } satisfies Record<Mood, string>,
  ambient: {
    petals: 'pétalas a cair: romance e delicadeza', hearts: 'corações a subir: amor explícito', stars: 'estrelas a cintilar: magia, sonhos, noite',
    fireflies: 'pirilampos: saudade, intimidade, noites calmas', snow: 'neve suave: calma, perdão, recomeço', leaves: 'folhas a cair: nostalgia, outono, passagem do tempo',
    bubbles: 'bolhas: diversão e leveza', embers: 'brasas a subir: paixão intensa e celebração', dust: 'poeira de luz: memórias antigas', none: 'sem partículas: sobriedade',
  } satisfies Record<Ambient, string>,
  textFx: {
    typewriter: 'máquina de escrever: confissões, cartas, nostalgia', ink: 'tinta que aparece: emoção contida, cartas sinceras', handwrite: 'escrita à mão: carinho pessoal',
    'word-blur': 'palavra a palavra: dramatismo, pedidos de desculpa', rise: 'subida suave: neutro e elegante', 'focus-pull': 'foco: revelações e declarações', shimmer: 'brilho: celebração',
  } satisfies Record<TextFx, string>,
  photoStyle: {
    masonry: 'mural: muitas fotografias de uma vez', scatter: 'polaroids espalhadas: espontâneo, divertido, viagens', slideshow: 'apresentação: uma a uma com setas',
    filmstrip: 'rolo de filme: nostalgia, cinema', story: 'história: uma fotografia por cena, muito emotivo',
  } satisfies Record<PhotoStyle, string>,
} as const;

interface Rule { re: RegExp; mood: Mood; weight: number; prefer?: DesignPreference; why: string }

const RULES: Rule[] = [
  { re: /desculp|perd[aã]o|errei|magoei|fui injusto|sinto muito|sorry/i, mood: 'tender', weight: 5, prefer: { ambient: 'snow', textFx: 'word-blur', photoStyle: 'story', fontPair: 'dancing-lora' }, why: 'um pedido de desculpa pede calma, tempo e palavras que aparecem devagar' },
  { re: /namor|casar|casamento|noiv|amo-te|amo te|te amo|paix[aã]o|beijo|cora[cç][aã]o|meu amor/i, mood: 'romantic', weight: 4, prefer: { ambient: 'petals', textFx: 'ink', fontPair: 'vibes-baskerville' }, why: 'o tema é amoroso: pétalas e caligrafia' },
  { re: /saudade|lembro|recordo|mem[oó]ri|hist[oó]ria|antigamente|infância|tempo passa|quando nos conhec/i, mood: 'nostalgic', weight: 4, prefer: { ambient: 'dust', textFx: 'typewriter', photoStyle: 'filmstrip', texture: 'film-grain' }, why: 'há memórias e saudade: grão de filme e máquina de escrever' },
  { re: /anivers[aá]rio|parab[eé]ns|festa|conquist|formatura|promo[cç][aã]o|novo ano|natal/i, mood: 'celebration', weight: 3, prefer: { ambient: 'stars', textFx: 'shimmer', photoStyle: 'scatter' }, why: 'é uma celebração: brilho e energia' },
  { re: /haha|kkk|piada|engra[cç]|louco|maluc|rir|divert/i, mood: 'funny', weight: 3, prefer: { ambient: 'bubbles', textFx: 'rise', photoStyle: 'scatter', fontPair: 'pacifico-quicksand' }, why: 'o tom é bem-humorado: cores vivas e bolhas' },
  { re: /obrigad|gratid|agrade[cç]|m[ãa]e|pai\b|av[óo]|fam[ií]lia|cuidou|apoio/i, mood: 'tender', weight: 3, prefer: { ambient: 'fireflies', textFx: 'handwrite', fontPair: 'caveat-nunito' }, why: 'é uma mensagem de gratidão e carinho' },
  { re: /homenagem|respeito|prezad|exmo|dedica[cç][aã]o|profession|chefe|professor/i, mood: 'elegant', weight: 3, prefer: { ambient: 'dust', textFx: 'rise', fontPair: 'cinzel-crimson' }, why: 'o tom é formal e respeitoso' },
];

const RELATION_MOOD: Record<string, { mood: Mood; weight: number }> = {
  partner: { mood: 'romantic', weight: 3 }, spouse: { mood: 'romantic', weight: 3 }, fiance: { mood: 'romantic', weight: 3 }, crush: { mood: 'romantic', weight: 3 },
  mother: { mood: 'tender', weight: 3 }, father: { mood: 'tender', weight: 3 }, grandparent: { mood: 'tender', weight: 3 }, child: { mood: 'tender', weight: 2 },
  sibling: { mood: 'funny', weight: 1 }, cousin: { mood: 'funny', weight: 1 }, 'best-friend': { mood: 'funny', weight: 2 }, friend: { mood: 'funny', weight: 2 },
  colleague: { mood: 'elegant', weight: 2 }, boss: { mood: 'elegant', weight: 3 }, teacher: { mood: 'elegant', weight: 3 },
};

export interface DecorInput { occasion: string; relationship?: string; texts: string[]; tone?: string }
export interface DecorPlan { mood: Mood; prefer: DesignPreference; reason: string }

/** Motor local: escolhe humor e preferências a partir da ocasião, do parentesco e do que foi escrito. */
export function inferDecoration(input: DecorInput): DecorPlan {
  const body = `${input.occasion} ${input.texts.join(' ')}`;
  const score: Record<Mood, number> = { romantic: 0, nostalgic: 0, funny: 0, tender: 0, celebration: 0, elegant: 0 };
  const hits: Rule[] = [];
  for (const r of RULES) {
    const n = (body.match(new RegExp(r.re.source, `${r.re.flags.replace('g', '')}g`)) ?? []).length;
    if (n) { score[r.mood] += r.weight * Math.min(n, 3); hits.push(r); }
  }
  const rel = input.relationship ? RELATION_MOOD[input.relationship] : undefined;
  if (rel) score[rel.mood] += rel.weight;
  const toneMood: Partial<Record<string, Mood>> = { romantic: 'romantic', tender: 'tender', funny: 'funny', nostalgic: 'nostalgic', formal: 'elegant' };
  if (input.tone && toneMood[input.tone]) score[toneMood[input.tone]!] += 2;
  const exclam = (body.match(/!/g) ?? []).length;
  if (exclam >= 4) score.celebration += 1;

  const mood = (Object.keys(score) as Mood[]).sort((a, b) => score[b] - score[a])[0]!;
  const best = hits.filter((h) => h.mood === mood).sort((a, b) => b.weight - a.weight)[0];
  const reason = best ? `Escolhi um estilo ${mood === 'tender' ? 'terno' : mood === 'romantic' ? 'romântico' : mood === 'nostalgic' ? 'nostálgico' : mood === 'funny' ? 'bem-humorado' : mood === 'celebration' ? 'festivo' : 'elegante'}: ${best.why}.` : 'Escolhi um estilo equilibrado para a ocasião e a relação indicadas.';
  return { mood, prefer: { mood, ...(best?.prefer ?? {}) }, reason };
}

/** Texto do guia para o prompt da IA. */
export function decorGuidePrompt(): string {
  const block = (title: string, o: Record<string, string>) => `${title}:\n${Object.entries(o).map(([k, v]) => `  - ${k}: ${v}`).join('\n')}`;
  return [block('mood (humor geral)', DECOR_GUIDE.mood), block('ambient (partículas)', DECOR_GUIDE.ambient), block('textFx (animação do texto)', DECOR_GUIDE.textFx), block('photoStyle (como mostrar as fotografias)', DECOR_GUIDE.photoStyle)].join('\n');
}
