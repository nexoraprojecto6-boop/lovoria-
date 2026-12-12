import { AIError, type AIProvider, type FetchLike, type ProviderName } from '../types';
import { GeminiProvider } from './gemini';
import { GroqProvider } from './groq';
import { OpenRouterProvider } from './openrouter';

export interface ProviderEnv {
  AI_PROVIDER: ProviderName;
  AI_TIMEOUT_MS: number;
  GEMINI_API_KEY?: string; GEMINI_MODEL?: string;
  GROQ_API_KEY?: string; GROQ_MODEL?: string;
  OPENROUTER_API_KEY?: string; OPENROUTER_MODEL?: string;
  siteUrl?: string;
}

export class AIProviderFactory {
  static hasKey(env: ProviderEnv, name: ProviderName = env.AI_PROVIDER): boolean {
    return Boolean({ gemini: env.GEMINI_API_KEY, groq: env.GROQ_API_KEY, openrouter: env.OPENROUTER_API_KEY }[name]);
  }
  /** Cria o fornecedor escolhido por AI_PROVIDER. Lança AIError('CONFIG') se faltar a chave. */
  static create(env: ProviderEnv, fetchImpl?: FetchLike): AIProvider {
    const t = env.AI_TIMEOUT_MS;
    switch (env.AI_PROVIDER) {
      case 'gemini': return new GeminiProvider({ apiKey: env.GEMINI_API_KEY ?? '', model: env.GEMINI_MODEL, timeoutMs: t, fetchImpl });
      case 'groq': return new GroqProvider({ apiKey: env.GROQ_API_KEY ?? '', model: env.GROQ_MODEL, timeoutMs: t, fetchImpl });
      case 'openrouter': return new OpenRouterProvider({ apiKey: env.OPENROUTER_API_KEY ?? '', model: env.OPENROUTER_MODEL, timeoutMs: t, fetchImpl, siteUrl: env.siteUrl });
      default: throw new AIError('CONFIG', `AI_PROVIDER desconhecido: ${String(env.AI_PROVIDER)}`);
    }
  }
}
