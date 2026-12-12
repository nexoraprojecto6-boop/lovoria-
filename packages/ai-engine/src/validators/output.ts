import { AIError } from '../types';
import { aiSuggestionSchema, aiTextSchema, type AISuggestion, type AITextResult } from './schemas';

const TAGS = /<[^>]*>/g;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
export const sanitizeText = (s: string) => s.replace(TAGS, '').replace(CONTROL, '').trim();

function deepSanitize<T>(v: T): T {
  if (typeof v === 'string') return sanitizeText(v) as T;
  if (Array.isArray(v)) return v.map(deepSanitize) as T;
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepSanitize(x)])) as T;
  return v;
}

export class OutputValidator {
  /** Extrai o primeiro objeto JSON da resposta (tolera cercas ```json e texto à volta). */
  static extractJson(raw: string): unknown {
    const text = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '');
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start < 0 || end <= start) throw new AIError('INVALID_OUTPUT', 'A resposta não contém JSON');
    try {
      return JSON.parse(text.slice(start, end + 1));
    } catch {
      throw new AIError('INVALID_OUTPUT', 'JSON inválido na resposta da IA');
    }
  }

  /** Valida a sugestão e remove referências de media que a IA inventou. */
  static parseSuggestion(raw: string, validRefs: ReadonlySet<string>): { suggestion: AISuggestion; warnings: string[] } {
    const parsed = aiSuggestionSchema.safeParse(deepSanitize(OutputValidator.extractJson(raw)));
    if (!parsed.success) throw new AIError('INVALID_OUTPUT', `Estrutura inválida: ${parsed.error.issues[0]?.path.join('.')}`);
    const warnings: string[] = [];
    const suggestion = parsed.data;
    let dropped = 0;
    suggestion.sections = suggestion.sections.map((s) => {
      if (!s.mediaRefs) return s;
      const ok = s.mediaRefs.filter((r) => validRefs.has(r));
      dropped += s.mediaRefs.length - ok.length;
      return { ...s, mediaRefs: [...new Set(ok)] };
    });
    if (dropped) warnings.push(`${dropped} referência(s) de ficheiro inexistente(s) foram ignoradas.`);
    return { suggestion, warnings };
  }

  static parseTexts(raw: string): AITextResult {
    const parsed = aiTextSchema.safeParse(deepSanitize(OutputValidator.extractJson(raw)));
    if (!parsed.success) throw new AIError('INVALID_OUTPUT', 'Resposta de texto inválida');
    return parsed.data;
  }
}
