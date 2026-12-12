export type ProviderName = 'gemini' | 'groq' | 'openrouter';

export interface AIGenerateRequest {
  system: string;
  user: string;
  /** Pede saída JSON ao fornecedor (quando suportado). */
  json?: boolean;
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
}
export interface AIGenerateResult {
  text: string;
  model: string;
  usage?: { inputTokens?: number; outputTokens?: number };
}

/** Interface comum a todos os fornecedores de IA. */
export interface AIProvider {
  readonly name: ProviderName;
  readonly model: string;
  generate(req: AIGenerateRequest): Promise<AIGenerateResult>;
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type AIErrorCode = 'CONFIG' | 'TIMEOUT' | 'PROVIDER' | 'RATE_LIMIT' | 'INVALID_OUTPUT' | 'CONSENT';
export class AIError extends Error {
  constructor(public readonly code: AIErrorCode, message: string, public readonly retryable = false, public readonly status?: number) {
    super(message);
    this.name = 'AIError';
  }
}

/** Logger que só recebe metadados — nunca conteúdo íntimo do cliente. */
export interface SafeLogger {
  info(event: string, meta?: Record<string, string | number | boolean | undefined>): void;
  warn(event: string, meta?: Record<string, string | number | boolean | undefined>): void;
}
export const noopLogger: SafeLogger = { info() {}, warn() {} };
