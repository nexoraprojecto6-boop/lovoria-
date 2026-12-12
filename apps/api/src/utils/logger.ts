import type { SafeLogger } from '@lovoria/ai-engine';

type Meta = Record<string, string | number | boolean | undefined>;
const SENSITIVE = /(pass|token|secret|authorization|cookie|email|body|text|message|content|caption|name)/i;

/** Logger estruturado que descarta chaves potencialmente sensíveis/íntimas. */
function emit(level: 'info' | 'warn' | 'error', event: string, meta?: Meta) {
  if (process.env.NODE_ENV === 'test') return;
  const safe: Meta = {};
  for (const [k, v] of Object.entries(meta ?? {})) if (!SENSITIVE.test(k)) safe[k] = v;
  const line = JSON.stringify({ t: new Date().toISOString(), level, event, ...safe });
  (level === 'error' ? console.error : console.log)(line);
}
export const logger: SafeLogger & { error: (event: string, meta?: Meta) => void } = {
  info: (e, m) => emit('info', e, m),
  warn: (e, m) => emit('warn', e, m),
  error: (e, m) => emit('error', e, m),
};
