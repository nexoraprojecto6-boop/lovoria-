import { z } from 'zod';
import { LANGUAGES, PLAN_CODES } from './constants';
import { experienceSchema } from './experience';
import { MOODS, PHOTO_STYLES, designSchema } from './design';

export const emailSchema = z.string().trim().toLowerCase().email('Email inválido').max(160);
export const passwordSchema = z
  .string()
  .min(10, 'A palavra-passe deve ter pelo menos 10 caracteres')
  .max(128)
  .refine((v) => /[a-zA-Z]/.test(v) && /\d/.test(v), 'Use letras e números');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Indique o seu nome').max(80),
  email: emailSchema,
  password: passwordSchema,
});
export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(128) });
export const forgotPasswordSchema = z.object({ email: emailSchema });
export const resetPasswordSchema = z.object({ token: z.string().min(20).max(200), password: passwordSchema });
export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  currentPassword: z.string().max(128).optional(),
  newPassword: passwordSchema.optional(),
}).refine((v) => !v.newPassword || !!v.currentPassword, { message: 'Indique a palavra-passe atual', path: ['currentPassword'] });

/** Texto escrito pelo cliente (cartas, mensagens, histórias, datas). */
export const contentTextSchema = z.object({
  id: z.string().min(1).max(64),
  kind: z.enum(['letter', 'message', 'story', 'date']),
  title: z.string().trim().max(120).optional(),
  body: z.string().trim().max(6000).default(''),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});
export type ContentText = z.infer<typeof contentTextSchema>;

export const projectContentSchema = z.object({ texts: z.array(contentTextSchema).max(60).default([]) });
export type ProjectContent = z.infer<typeof projectContentSchema>;

export const personalizationSchema = z.object({
  theme: experienceSchema.shape.theme.optional(),
  palette: experienceSchema.shape.palette.optional(),
  decorations: experienceSchema.shape.decorations.optional(),
  frameStyle: experienceSchema.shape.frameStyle.optional(),
  animation: experienceSchema.shape.animation.optional(),
  opening: experienceSchema.shape.opening.optional(),
  messageStyle: z.enum(['script', 'serif', 'handwritten', 'plain']).optional(),
  musicMediaId: z.string().max(64).nullish(),
  /** Música independente do tema: automática, por humor (à escolha) ou ficheiro do cliente (musicMediaId). */
  music: z.object({ mode: z.enum(['auto', 'mood', 'upload']).default('auto'), mood: z.enum(MOODS).optional(), volume: z.number().int().min(5).max(100).optional() }).optional(),
  /** Como as fotografias são mostradas; se omitido, o DNA do presente decide. */
  photoStyle: z.enum(PHOTO_STYLES).optional(),
  /** Emitido e guardado pelo servidor (nunca aceite do cliente): mantém o design único do projeto estável. */
  design: designSchema.optional(),
});
export type Personalization = z.infer<typeof personalizationSchema>;

const projectInfoShape = {
  giverName: z.string().trim().min(1, 'Indique quem oferece').max(80),
  receiverName: z.string().trim().min(1, 'Indique quem recebe').max(80),
  relationship: z.string().trim().max(40).default(''),
  occasion: z.string().trim().min(1, 'Indique a ocasião').max(80),
  specialDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida').optional().or(z.literal('')),
  title: z.string().trim().min(2, 'Dê um título ao presente').max(120),
  introMessage: z.string().trim().max(600).optional().or(z.literal('')),
  language: z.enum(LANGUAGES).default('pt'),
};
export const projectInfoSchema = z.object(projectInfoShape);
export type ProjectInfo = z.infer<typeof projectInfoSchema>;

export const createProjectSchema = z.object({ templateSlug: z.string().min(1).max(80) });
export const updateProjectSchema = projectInfoSchema.partial().extend({
  planCode: z.enum(PLAN_CODES).optional(),
  content: projectContentSchema.optional(),
  personalization: personalizationSchema.optional(),
  experience: experienceSchema.nullable().optional(),
  aiConsent: z.boolean().optional(),
});
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

export const reorderMediaSchema = z.object({ order: z.array(z.string().min(1).max(64)).min(1).max(200) });

export const checkoutSchema = z.object({ planCode: z.enum(PLAN_CODES), couponCode: z.string().trim().max(40).optional() });
export const publishSchema = z.object({
  passcode: z.string().trim().min(4).max(32).optional(),
  expiresInDays: z.number().int().min(1).max(3650).optional(),
});

export const aiTaskSchema = z.enum(['suggest_experience', 'write_letter', 'improve_message', 'suggest_titles', 'suggest_captions', 'suggest_romantic_phrases', 'expand_message', 'shorten_message', 'rewrite_message']);
export type AITask = z.infer<typeof aiTaskSchema>;
export const aiRequestSchema = z.object({
  task: aiTaskSchema,
  /** Texto a melhorar (para improve_message) */
  text: z.string().trim().max(4000).optional(),
  tone: z.enum(['romantic', 'funny', 'formal', 'tender', 'nostalgic']).default('romantic'),
  /** O cliente tem de declarar explicitamente que aceita enviar TEXTO a um fornecedor externo. */
  consentExternal: z.boolean().default(false),
});
export type AIRequest = z.infer<typeof aiRequestSchema>;

export const reportSchema = z.object({ reason: z.enum(['abuse', 'privacy', 'copyright', 'other']), details: z.string().trim().max(1000).optional(), contact: emailSchema.optional() });
export const unlockSchema = z.object({ passcode: z.string().min(1).max(64) });

// --- Admin ---
export const adminTemplateSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(2).max(80),
  name: z.string().trim().min(2).max(120),
  categoryId: z.string().min(1),
  description: z.string().trim().min(2).max(600),
  coverUrl: z.string().max(300).optional(),
  style: z.string().trim().min(1).max(60),
  minPlan: z.enum(PLAN_CODES).default('ESSENTIAL'),
  priceKz: z.number().int().min(0).max(10_000_000).nullable().optional(),
  features: z.array(z.string().max(80)).max(20).default([]),
  config: z.record(z.unknown()).default({}),
  active: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(9999).default(0),
});
export const adminCategorySchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(2).max(60),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).default(''),
  sortOrder: z.number().int().min(0).max(999).default(0),
});
export const adminPlanSchema = z.object({
  name: z.string().trim().min(2).max(60),
  priceKz: z.number().int().min(0).max(10_000_000),
  tagline: z.string().max(120).default(''),
  features: z.array(z.string().max(100)).max(20),
  limits: z.object({ photos: z.number().int().min(0), videos: z.number().int().min(0), audios: z.number().int().min(0) }),
  active: z.boolean().default(true),
});
export const adminCouponSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,40}$/),
  percentOff: z.number().int().min(1).max(100).nullable().optional(),
  amountOffKz: z.number().int().min(1).nullable().optional(),
  maxRedemptions: z.number().int().min(1).nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  active: z.boolean().default(true),
}).refine((v) => !!v.percentOff !== !!v.amountOffKz, { message: 'Defina percentagem OU valor fixo' });
export const adminSettingsSchema = z.object({
  platformName: z.string().trim().min(1).max(60).optional(),
  logoUrl: z.string().max(300).optional(),
  currency: z.string().trim().min(1).max(8).optional(),
  uploadMaxImageMb: z.number().positive().max(200).optional(),
  uploadMaxVideoMb: z.number().positive().max(2000).optional(),
  uploadMaxAudioMb: z.number().positive().max(200).optional(),
  giftExpiryDays: z.number().int().min(1).max(3650).optional(),
  aiEnabled: z.boolean().optional(),
  aiProvider: z.enum(['gemini', 'groq', 'openrouter']).optional(),
  aiRateLimitPerHour: z.number().int().min(1).max(1000).optional(),
});
export type AdminSettings = z.infer<typeof adminSettingsSchema>;
