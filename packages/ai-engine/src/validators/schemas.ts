import { z } from 'zod';
import { ANIMATIONS, BLOCK_TYPES, DECORATIONS, FRAME_STYLES, THEMES, hexColor } from '@lovoria/shared';

const str = (max: number) => z.string().trim().max(max);

/** Estrutura devolvida pela IA para configurar uma experiência. */
export const aiSuggestionSchema = z.object({
  title: str(120).min(1),
  theme: z.enum(THEMES),
  palette: z.array(hexColor).min(3).max(6),
  sections: z.array(z.object({
    kind: z.enum(BLOCK_TYPES),
    heading: str(120).optional(),
    text: str(1200).optional(),
    mediaRefs: z.array(str(40)).max(100).optional(),
  })).max(20).default([]),
  decorations: z.array(z.enum(DECORATIONS)).max(3).default([]),
  frames: z.array(z.enum(FRAME_STYLES)).max(3).default([]),
  messages: z.array(str(600)).max(8).default([]),
  animations: z.array(z.enum(ANIMATIONS)).max(2).default([]),
  interactiveElements: z.array(z.object({ kind: z.enum(['secret', 'counter', 'reveal']), label: str(160), text: str(1200).optional() })).max(6).default([]),
  revelations: z.array(z.object({ label: str(80), text: str(600) })).max(8).default([]),
});
export type AISuggestion = z.infer<typeof aiSuggestionSchema>;

export const aiTextSchema = z.object({ suggestions: z.array(str(4000).min(1)).min(1).max(8) });
export type AITextResult = z.infer<typeof aiTextSchema>;
