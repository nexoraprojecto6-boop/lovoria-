import { AIError, type AIGenerateRequest, type AIGenerateResult, type AIProvider, type FetchLike, type ProviderName } from '../types';
import { postJson } from './http';

export interface OpenAICompatConfig {
  name: ProviderName;
  baseUrl: string;
  apiKey: string;
  model: string;
  timeoutMs: number;
  fetchImpl?: FetchLike;
  extraHeaders?: Record<string, string>;
  supportsJsonMode: boolean;
}

/** Base para Groq e OpenRouter (API compatível com /chat/completions). */
export class OpenAICompatibleProvider implements AIProvider {
  readonly name: ProviderName;
  readonly model: string;
  constructor(private readonly cfg: OpenAICompatConfig) {
    if (!cfg.apiKey) throw new AIError('CONFIG', `Chave de API em falta para ${cfg.name}`);
    this.name = cfg.name;
    this.model = cfg.model;
  }
  async generate(req: AIGenerateRequest): Promise<AIGenerateResult> {
    const data = await postJson(
      `${this.cfg.baseUrl}/chat/completions`,
      { Authorization: `Bearer ${this.cfg.apiKey}`, ...this.cfg.extraHeaders },
      {
        model: this.model,
        messages: [{ role: 'system', content: req.system }, { role: 'user', content: req.user }],
        temperature: req.temperature ?? 0.7,
        max_tokens: req.maxTokens ?? 2048,
        ...(req.json && this.cfg.supportsJsonMode ? { response_format: { type: 'json_object' } } : {}),
      },
      { timeoutMs: this.cfg.timeoutMs, fetchImpl: this.cfg.fetchImpl, signal: req.signal },
    );
    const text = String(data?.choices?.[0]?.message?.content ?? '').trim();
    if (!text) throw new AIError('INVALID_OUTPUT', `Resposta vazia de ${this.cfg.name}`);
    return { text, model: this.model, usage: { inputTokens: data?.usage?.prompt_tokens, outputTokens: data?.usage?.completion_tokens } };
  }
}
