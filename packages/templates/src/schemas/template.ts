import { z } from 'zod';
import { PLAN_CODES, experienceSchema } from '@lovoria/shared';

/** Configuração de personalização de cada modelo (o que o cliente pode ajustar). */
export const templateConfigSchema = z.object({
  defaultTheme: experienceSchema.shape.theme,
  defaultPalette: experienceSchema.shape.palette,
  defaultDecorations: experienceSchema.shape.decorations,
  defaultFrame: experienceSchema.shape.frameStyle,
  defaultOpening: experienceSchema.shape.opening,
  defaultAnimation: experienceSchema.shape.animation,
  /** Ordem dos blocos que o compositor local gera. */
  blueprint: z.array(z.enum(['cover', 'letter', 'gallery', 'timeline', 'message', 'counter', 'secret', 'reveal', 'surprises', 'finale', 'closing', 'video', 'audio'])).min(2),
  suggestedTexts: z.array(z.object({ kind: z.enum(['letter', 'message', 'story', 'date']), label: z.string() })).default([]),
  /** Textos de arranque por idioma (apenas estrutura; o cliente é quem fornece as memórias). */
  copy: z.object({
    coverSubtitle: z.string(),
    finaleTitle: z.string(),
    closing: z.string(),
  }),
});
export type TemplateConfig = z.infer<typeof templateConfigSchema>;

export const templateDefinitionSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  categorySlug: z.string(),
  name: z.string().min(2),
  description: z.string().min(10),
  coverUrl: z.string().optional(),
  style: z.string(),
  minPlan: z.enum(PLAN_CODES),
  features: z.array(z.string()).min(1),
  config: templateConfigSchema,
  sortOrder: z.number().int().default(0),
});
export type TemplateDefinition = z.infer<typeof templateDefinitionSchema>;

export interface CategoryDefinition {
  slug: string;
  name: string;
  description: string;
  items: string[];
  sortOrder: number;
}
