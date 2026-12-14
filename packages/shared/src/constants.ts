export const PLAN_CODES = ['ESSENTIAL', 'PREMIUM', 'EXCLUSIVE'] as const;
export type PlanCode = (typeof PLAN_CODES)[number];

export const PROJECT_STATUSES = ['DRAFT', 'IN_CREATION', 'AWAITING_PAYMENT', 'PAID', 'PUBLISHED', 'EXPIRED', 'ARCHIVED'] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  DRAFT: 'Rascunho',
  IN_CREATION: 'Em criação',
  AWAITING_PAYMENT: 'A aguardar pagamento',
  PAID: 'Pago',
  PUBLISHED: 'Publicado',
  EXPIRED: 'Expirado',
  ARCHIVED: 'Arquivado',
};

export const PAYMENT_STATUSES = ['PENDING', 'SUBMITTED', 'CONFIRMED', 'FAILED', 'REFUNDED', 'CANCELLED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Pendente',
  SUBMITTED: 'Em verificação',
  CONFIRMED: 'Confirmado',
  FAILED: 'Falhado',
  REFUNDED: 'Reembolsado',
  CANCELLED: 'Cancelado',
};

export const MEDIA_KINDS = ['IMAGE', 'VIDEO', 'AUDIO'] as const;
export type MediaKind = (typeof MEDIA_KINDS)[number];

export const LANGUAGES = ['pt', 'en', 'es', 'fr'] as const;
export type Language = (typeof LANGUAGES)[number];
export const LANGUAGE_LABELS: Record<Language, string> = { pt: 'Português', en: 'English', es: 'Español', fr: 'Français' };

export const MIME_BY_KIND: Record<MediaKind, readonly string[]> = {
  IMAGE: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  VIDEO: ['video/mp4', 'video/webm', 'video/quicktime'],
  AUDIO: ['audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/webm'],
};

export const DEFAULT_UPLOAD_LIMITS_MB: Record<MediaKind, number> = { IMAGE: 10, VIDEO: 100, AUDIO: 20 };

export interface PlanDefinition {
  code: PlanCode;
  name: string;
  priceKz: number;
  tagline: string;
  features: string[];
  limits: { photos: number; videos: number; audios: number };
}

/** Valores por omissão; o administrador pode alterá-los (tabela Plan). */
export const DEFAULT_PLANS: PlanDefinition[] = [
  {
    code: 'ESSENTIAL',
    name: 'Essencial',
    priceKz: 2500,
    tagline: 'O essencial para surpreender.',
    features: ['Um modelo à escolha', 'Fotografias com molduras', 'Mensagens personalizadas', 'Link exclusivo', 'Experiência básica'],
    limits: { photos: 15, videos: 0, audios: 0 },
  },
  {
    code: 'PREMIUM',
    name: 'Premium',
    priceKz: 5000,
    tagline: 'Mais emoção, mais surpresa.',
    features: ['Tudo do Essencial', 'Vídeos e áudios', 'Cartas animadas', 'Mais decorações', 'Revelações interativas'],
    limits: { photos: 40, videos: 4, audios: 3 },
  },
  {
    code: 'EXCLUSIVE',
    name: 'Exclusivo',
    priceKz: 10000,
    tagline: 'A experiência mais elaborada.',
    features: ['Tudo do Premium', 'Sequência de surpresas', 'Personalização máxima', 'Recursos exclusivos', 'Proteção por código'],
    limits: { photos: 100, videos: 10, audios: 8 },
  },
];

export const PLAN_RANK: Record<PlanCode, number> = { ESSENTIAL: 1, PREMIUM: 2, EXCLUSIVE: 3 };
export const planAtLeast = (plan: PlanCode, min: PlanCode) => PLAN_RANK[plan] >= PLAN_RANK[min];

export const CURRENCY = 'Kz';
export const formatKz = (value: number) => `${new Intl.NumberFormat('pt-PT').format(value)} ${CURRENCY}`;

/** Grau de parentesco / relação com quem recebe o presente. */
export const RELATIONSHIPS = [
  ['partner', 'Namorado(a)'], ['spouse', 'Esposo(a)'], ['fiance', 'Noivo(a)'], ['crush', 'Alguém especial'], ['mother', 'Mãe'], ['father', 'Pai'],
  ['child', 'Filho(a)'], ['sibling', 'Irmão / Irmã'], ['grandparent', 'Avó / Avô'], ['aunt-uncle', 'Tio / Tia'], ['cousin', 'Primo(a)'],
  ['in-law', 'Sogro(a) / Cunhado(a)'], ['godparent', 'Padrinho / Madrinha'], ['best-friend', 'Melhor amigo(a)'], ['friend', 'Amigo(a)'],
  ['colleague', 'Colega de trabalho'], ['boss', 'Chefe'], ['teacher', 'Professor(a)'], ['other', 'Outro'],
] as const;
export type RelationshipId = (typeof RELATIONSHIPS)[number][0];
export const RELATIONSHIP_LABELS: Record<string, string> = Object.fromEntries(RELATIONSHIPS);
