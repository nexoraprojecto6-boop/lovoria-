import { OpenAICompatibleProvider } from './openai-compatible';
import type { ProviderConfig } from './gemini';

export const DEFAULT_OPENROUTER_MODEL = 'meta-llama/llama-3.3-70b-instruct:free';

export class OpenRouterProvider extends OpenAICompatibleProvider {
  constructor(cfg: ProviderConfig & { siteUrl?: string }) {
    super({
      name: 'openrouter', baseUrl: 'https://openrouter.ai/api/v1', apiKey: cfg.apiKey, model: cfg.model || DEFAULT_OPENROUTER_MODEL,
      timeoutMs: cfg.timeoutMs, fetchImpl: cfg.fetchImpl, supportsJsonMode: false,
      extraHeaders: { 'X-Title': 'LOVORIA', ...(cfg.siteUrl ? { 'HTTP-Referer': cfg.siteUrl } : {}) },
    });
  }
}
