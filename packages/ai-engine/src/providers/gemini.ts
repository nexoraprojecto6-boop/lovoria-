import { AIError, type AIGenerateRequest, type AIGenerateResult, type AIProvider, type FetchLike } from '../types';
import { postJson } from './http';

export interface ProviderConfig { apiKey: string; model?: string; timeoutMs: number; fetchImpl?: FetchLike }

export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

export class GeminiProvider implements AIProvider {
  readonly name = 'gemini' as const;
  readonly model: string;
  constructor(private readonly cfg: ProviderConfig) {
    if (!cfg.apiKey) throw new AIError('CONFIG', 'GEMINI_API_KEY em falta');
    this.model = cfg.model || DEFAULT_GEMINI_MODEL;
  }
  async generate(req: AIGenerateRequest): Promise<AIGenerateResult> {
    const data = await postJson(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent`,
      { 'x-goog-api-key': this.cfg.apiKey },
      {
        systemInstruction: { parts: [{ text: req.system }] },
        contents: [{ role: 'user', parts: [{ text: req.user }] }],
        generationConfig: {
          temperature: req.temperature ?? 0.7,
          maxOutputTokens: req.maxTokens ?? 2048,
          ...(req.json ? { responseMimeType: 'application/json' } : {}),
        },
      },
      { timeoutMs: this.cfg.timeoutMs, fetchImpl: this.cfg.fetchImpl, signal: req.signal },
    );
    const parts: Array<{ text?: string }> = data?.candidates?.[0]?.content?.parts ?? [];
    const text = parts.map((p) => p.text ?? '').join('').trim();
    if (!text) throw new AIError('INVALID_OUTPUT', 'Resposta vazia do Gemini');
    return { text, model: this.model, usage: { inputTokens: data?.usageMetadata?.promptTokenCount, outputTokens: data?.usageMetadata?.candidatesTokenCount } };
  }
}
