import type { Language, PlanCode } from '@lovoria/shared';

/**
 * Contexto TEXTUAL enviado ao motor de IA. Nunca contém ficheiros (fotografias, vídeos, áudios):
 * os conteúdos de media entram apenas como referência opaca (ref), tipo e legenda escrita pelo cliente.
 */
export interface AIContext {
  language: Language;
  giverName: string;
  receiverName: string;
  /** Grau de parentesco/relação com quem recebe (texto legível). */
  relationship?: string;
  occasion: string;
  specialDate?: string;
  title: string;
  introMessage?: string;
  templateName: string;
  templateStyle: string;
  planCode: PlanCode;
  texts: { kind: 'letter' | 'message' | 'story' | 'date'; title?: string; body: string; date?: string }[];
  media: { ref: string; kind: 'IMAGE' | 'VIDEO' | 'AUDIO'; caption?: string }[];
}
