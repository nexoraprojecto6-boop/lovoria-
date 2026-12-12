import { OpenAICompatibleProvider } from './openai-compatible';
import type { ProviderConfig } from './gemini';

export const DEFAULT_GROQ_MODEL = 'llama-3.3-70b-versatile';

export class GroqProvider extends OpenAICompatibleProvider {
  constructor(cfg: ProviderConfig) {
    super({ name: 'groq', baseUrl: 'https://api.groq.com/openai/v1', apiKey: cfg.apiKey, model: cfg.model || DEFAULT_GROQ_MODEL, timeoutMs: cfg.timeoutMs, fetchImpl: cfg.fetchImpl, supportsJsonMode: true });
  }
}
