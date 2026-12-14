import { templateDefinitionSchema, type TemplateDefinition } from '../schemas/template';

const PINK = ['#F8E8ED', '#FFFFFF', '#D88AA5', '#B9486E'];
const GOLD = ['#FBF4EA', '#FFFDFB', '#C98B8B', '#B8935A'];
const RUBY = ['#FFF1F2', '#FFFFFF', '#C2263F', '#7A1F3D'];
const LAV = ['#F3EEF9', '#FFFFFF', '#9A86C9', '#5E4B8B'];
const SUN = ['#FFF3E6', '#FFFFFF', '#F08A6B', '#B5446E'];

const raw: TemplateDefinition[] = [
  {
    slug: 'aniversario-de-namoro', categorySlug: 'love-romance', name: 'Aniversário de namoro', sortOrder: 1,
    description: 'Uma carta que se abre devagar, uma galeria com molduras e um contador do tempo que já vivem juntos.',
    style: 'Romântico clássico', minPlan: 'ESSENTIAL',
    features: ['Envelope animado', 'Galeria com molduras', 'Mensagem final'],
    config: {
      defaultTheme: 'romantic', defaultPalette: PINK, defaultDecorations: ['hearts'], defaultFrame: 'classic', defaultOpening: 'envelope', defaultAnimation: 'gentle',
      blueprint: ['cover', 'letter', 'gallery', 'message', 'finale', 'closing'],
      suggestedTexts: [{ kind: 'letter', label: 'Carta de aniversário de namoro' }, { kind: 'message', label: 'Uma frase para cada fase' }],
      copy: { coverSubtitle: 'Preparei algo para ti', finaleTitle: 'Mais um capítulo contigo', closing: 'Obrigado por cada dia.' },
    },
  },
  {
    slug: 'aniversario-surpresa', categorySlug: 'birthday-memories', name: 'Surpresa de aniversário', sortOrder: 2,
    description: 'Confete, mensagens de amigos e família e uma revelação final para quem faz anos.',
    style: 'Festivo e luminoso', minPlan: 'ESSENTIAL',
    features: ['Capa festiva', 'Galeria de momentos', 'Mensagens', 'Surpresa final'],
    config: {
      defaultTheme: 'celebration', defaultPalette: SUN, defaultDecorations: ['sparkles'], defaultFrame: 'polaroid', defaultOpening: 'fade', defaultAnimation: 'lively',
      blueprint: ['cover', 'message', 'gallery', 'message', 'finale', 'closing'],
      suggestedTexts: [{ kind: 'message', label: 'Mensagem de parabéns' }, { kind: 'story', label: 'Uma memória de que gosto muito' }],
      copy: { coverSubtitle: 'Hoje o dia é todo teu', finaleTitle: 'Parabéns!', closing: 'Que este ano seja à tua medida.' },
    },
  },
  {
    slug: 'nossa-historia', categorySlug: 'our-memories', name: 'Nossa história', sortOrder: 3,
    description: 'Uma linha do tempo com datas, fotografias e pequenas histórias, do primeiro encontro até hoje.',
    style: 'Nostálgico e delicado', minPlan: 'PREMIUM',
    features: ['Linha do tempo', 'Contador', 'Vídeos e áudios', 'Cartas animadas'],
    config: {
      defaultTheme: 'nostalgic', defaultPalette: GOLD, defaultDecorations: ['petals'], defaultFrame: 'polaroid', defaultOpening: 'seal', defaultAnimation: 'dreamy',
      blueprint: ['cover', 'timeline', 'counter', 'gallery', 'letter', 'closing'],
      suggestedTexts: [{ kind: 'date', label: 'Datas importantes' }, { kind: 'story', label: 'Como nos conhecemos' }, { kind: 'letter', label: 'Carta final' }],
      copy: { coverSubtitle: 'A nossa história, do princípio até agora', finaleTitle: 'E a história continua', closing: 'Ainda há muitas páginas por escrever.' },
    },
  },
  {
    slug: 'carta-secreta', categorySlug: 'secret-surprises', name: 'Carta secreta', sortOrder: 4,
    description: 'Mensagens escondidas que só se revelam passo a passo, até à surpresa final.',
    style: 'Misterioso e elegante', minPlan: 'PREMIUM',
    features: ['Mensagem escondida', 'Revelações progressivas', 'Selo de cera'],
    config: {
      defaultTheme: 'elegant', defaultPalette: RUBY, defaultDecorations: ['stars'], defaultFrame: 'gold', defaultOpening: 'seal', defaultAnimation: 'dreamy',
      blueprint: ['cover', 'secret', 'reveal', 'letter', 'finale', 'closing'],
      suggestedTexts: [{ kind: 'message', label: 'Pistas para cada revelação' }, { kind: 'letter', label: 'A carta secreta' }],
      copy: { coverSubtitle: 'Há um segredo à tua espera', finaleTitle: 'O segredo é este', closing: 'Guarda isto só para ti.' },
    },
  },
  {
    slug: 'pedido-especial', categorySlug: 'special-moments', name: 'Pedido especial', sortOrder: 5,
    description: 'Um caminho de memórias que termina numa pergunta. Para pedidos de namoro, de casamento ou de desculpa.',
    style: 'Emotivo e cinematográfico', minPlan: 'EXCLUSIVE',
    features: ['Sequência de surpresas', 'Revelação final', 'Proteção por código'],
    config: {
      defaultTheme: 'romantic', defaultPalette: RUBY, defaultDecorations: ['hearts', 'lanterns'], defaultFrame: 'gold', defaultOpening: 'curtain', defaultAnimation: 'dreamy',
      blueprint: ['cover', 'gallery', 'surprises', 'letter', 'finale', 'closing'],
      suggestedTexts: [{ kind: 'letter', label: 'O que quero dizer-te' }, { kind: 'message', label: 'Passos até à pergunta' }],
      copy: { coverSubtitle: 'Antes de te perguntar uma coisa…', finaleTitle: 'Tenho uma pergunta para ti', closing: 'Qualquer que seja a resposta, obrigado por me ouvires.' },
    },
  },
  {
    slug: 'homenagem-familia', categorySlug: 'family-friendship', name: 'Homenagem à família', sortOrder: 6,
    description: 'Mensagens de gratidão e fotografias para celebrar quem esteve sempre presente.',
    style: 'Caloroso e sereno', minPlan: 'ESSENTIAL',
    features: ['Galeria', 'Mensagens de gratidão', 'Encerramento'],
    config: {
      defaultTheme: 'serene', defaultPalette: LAV, defaultDecorations: ['sparkles'], defaultFrame: 'rounded', defaultOpening: 'fade', defaultAnimation: 'gentle',
      blueprint: ['cover', 'message', 'gallery', 'letter', 'closing'],
      suggestedTexts: [{ kind: 'message', label: 'O que significam para mim' }, { kind: 'letter', label: 'Carta de gratidão' }],
      copy: { coverSubtitle: 'Uma pequena homenagem', finaleTitle: 'Obrigado', closing: 'Com gratidão.' },
    },
  },
  {
    slug: 'dia-dos-namorados', categorySlug: 'love-romance', name: 'Dia dos Namorados', sortOrder: 7,
    description: 'Pétalas a cair, uma carta em envelope e um contador de dias a amar.',
    style: 'Rosa e dourado', minPlan: 'PREMIUM',
    features: ['Pétalas animadas', 'Carta animada', 'Contador de dias'],
    config: {
      defaultTheme: 'romantic', defaultPalette: GOLD, defaultDecorations: ['petals', 'hearts'], defaultFrame: 'gold', defaultOpening: 'envelope', defaultAnimation: 'dreamy',
      blueprint: ['cover', 'letter', 'counter', 'gallery', 'finale', 'closing'],
      suggestedTexts: [{ kind: 'letter', label: 'Carta do Dia dos Namorados' }, { kind: 'date', label: 'Quando tudo começou' }],
      copy: { coverSubtitle: 'Feliz dia dos namorados', finaleTitle: 'Contigo, todos os dias', closing: 'Sempre teu.' },
    },
  },
  {
    slug: 'amizade-para-sempre', categorySlug: 'family-friendship', name: 'Amizade para sempre', sortOrder: 8,
    description: 'Para celebrar uma amizade com fotografias, memórias engraçadas e uma mensagem sincera.',
    style: 'Leve e divertido', minPlan: 'ESSENTIAL',
    features: ['Molduras polaroid', 'Mensagens divertidas'],
    config: {
      defaultTheme: 'playful', defaultPalette: SUN, defaultDecorations: ['confetti'], defaultFrame: 'polaroid', defaultOpening: 'fade', defaultAnimation: 'lively',
      blueprint: ['cover', 'gallery', 'message', 'letter', 'closing'],
      suggestedTexts: [{ kind: 'story', label: 'A nossa melhor loucura' }, { kind: 'message', label: 'O que admiro em ti' }],
      copy: { coverSubtitle: 'Para quem aguenta as minhas histórias', finaleTitle: 'Obrigado por existires', closing: 'Conta comigo sempre.' },
    },
  },
  {
    slug: 'desculpa-sincera', categorySlug: 'apology', name: 'Desculpa sincera', sortOrder: 20,
    description: 'Uma carta calma, palavras que aparecem devagar e um espaço para dizer o que sente sem pressa.',
    style: 'Sereno e sincero', minPlan: 'ESSENTIAL',
    features: ['Carta animada', 'Mensagem de perdão', 'Surpresa final'],
    config: {
      defaultTheme: 'serene', defaultPalette: LAV, defaultDecorations: ['sparkles'], defaultFrame: 'minimal', defaultOpening: 'envelope', defaultAnimation: 'dreamy',
      blueprint: ['cover', 'letter', 'message', 'finale', 'closing'],
      suggestedTexts: [{ kind: 'letter', label: 'A minha carta de desculpa' }, { kind: 'message', label: 'O que vou fazer diferente' }],
      copy: { coverSubtitle: 'Preciso de te dizer uma coisa', finaleTitle: 'Perdoa-me', closing: 'Obrigado por me ouvires.' },
    },
  },
  {
    slug: 'perdoa-me-com-flores', categorySlug: 'apology', name: 'Perdoa-me com flores', sortOrder: 21,
    description: 'Pétalas a cair, fotografias dos bons momentos e uma revelação passo a passo para reconquistar o sorriso.',
    style: 'Romântico e delicado', minPlan: 'PREMIUM',
    features: ['Pétalas animadas', 'Galeria dos bons momentos', 'Revelação progressiva'],
    config: {
      defaultTheme: 'romantic', defaultPalette: GOLD, defaultDecorations: ['petals'], defaultFrame: 'polaroid', defaultOpening: 'box', defaultAnimation: 'gentle',
      blueprint: ['cover', 'letter', 'gallery', 'reveal', 'finale', 'closing'],
      suggestedTexts: [{ kind: 'letter', label: 'Carta de perdão' }, { kind: 'message', label: 'Razões para me perdoares' }, { kind: 'message', label: 'O que prometo' }],
      copy: { coverSubtitle: 'Errei, e quero reparar', finaleTitle: 'Uma nova oportunidade?', closing: 'Faço tudo para merecer o teu perdão.' },
    },
  },
  {
    slug: 'recomecar-juntos', categorySlug: 'apology', name: 'Recomeçar juntos', sortOrder: 22,
    description: 'Uma linha do tempo das memórias que valem a pena guardar e um convite sincero para recomeçar.',
    style: 'Nostálgico e esperançoso', minPlan: 'PREMIUM',
    features: ['Linha do tempo', 'Contador de tempo juntos', 'Mensagem escondida'],
    config: {
      defaultTheme: 'nostalgic', defaultPalette: SUN, defaultDecorations: ['sparkles'], defaultFrame: 'film', defaultOpening: 'seal', defaultAnimation: 'dreamy',
      blueprint: ['cover', 'timeline', 'counter', 'letter', 'secret', 'finale', 'closing'],
      suggestedTexts: [{ kind: 'date', label: 'Um momento que não quero perder' }, { kind: 'letter', label: 'Um convite para recomeçar' }, { kind: 'message', label: 'A frase que escondi para ti' }],
      copy: { coverSubtitle: 'Antes de mais nada, obrigado por abrires', finaleTitle: 'Vamos recomeçar?', closing: 'O melhor ainda está por vir.' },
    },
  },
];

/** Capas de internet (Unsplash, licença livre). Se não carregarem, a interface mostra uma cena ilustrada; o administrador pode trocar o link de cada modelo. */
const LOVE_COVER = 'https://images.unsplash.com/photo-1426543881949-cbd9a76740a4?w=900&q=70&auto=format&fit=crop';
const CATEGORY_COVERS: Record<string, string> = { 'love-romance': LOVE_COVER, 'our-memories': LOVE_COVER, 'special-moments': LOVE_COVER, apology: LOVE_COVER };

export const TEMPLATES: TemplateDefinition[] = raw.map((t) => templateDefinitionSchema.parse({ ...t, coverUrl: t.coverUrl ?? CATEGORY_COVERS[t.categorySlug] }));
export const getTemplateDefinition = (slug: string) => TEMPLATES.find((t) => t.slug === slug);
