import { AIError, noopLogger, type AIGenerateRequest, type AIGenerateResult, type AIProvider, type SafeLogger } from '../types';

export interface AIServiceOptions { maxRetries: number; logger?: SafeLogger; sleep?: (ms: number) => Promise<void> }

/** Chama o fornecedor com retry limitado (apenas erros transitórios) e logs sem conteúdo. */
export class AIService {
  private readonly logger: SafeLogger;
  private readonly sleep: (ms: number) => Promise<void>;
  constructor(readonly provider: AIProvider, private readonly opts: AIServiceOptions) {
    this.logger = opts.logger ?? noopLogger;
    this.sleep = opts.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  }

  async generate(req: AIGenerateRequest): Promise<AIGenerateResult & { attempts: number; latencyMs: number }> {
    const started = Date.now();
    let attempt = 0;
    for (;;) {
      attempt++;
      try {
        const res = await this.provider.generate(req);
        const latencyMs = Date.now() - started;
        this.logger.info('ai.generate.ok', { provider: this.provider.name, model: res.model, attempts: attempt, latencyMs, outChars: res.text.length });
        return { ...res, attempts: attempt, latencyMs };
      } catch (err) {
        const e = err instanceof AIError ? err : new AIError('PROVIDER', 'Erro inesperado do fornecedor', false);
        this.logger.warn('ai.generate.fail', { provider: this.provider.name, code: e.code, status: e.status, attempt });
        if (!e.retryable || attempt > this.opts.maxRetries) throw e;
        await this.sleep(400 * 2 ** (attempt - 1));
      }
    }
  }
}
