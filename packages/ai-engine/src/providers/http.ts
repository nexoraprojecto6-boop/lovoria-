import { AIError, type FetchLike } from '../types';

export interface HttpOptions { timeoutMs: number; fetchImpl?: FetchLike; signal?: AbortSignal }

/** POST JSON com timeout. Converte falhas em AIError (a mensagem nunca inclui o corpo do pedido). */
export async function postJson(url: string, headers: Record<string, string>, body: unknown, opts: HttpOptions): Promise<any> {
  const doFetch: FetchLike = opts.fetchImpl ?? ((u, i) => fetch(u, i));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs);
  opts.signal?.addEventListener('abort', () => controller.abort(), { once: true });
  try {
    const res = await doFetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: controller.signal });
    if (!res.ok) {
      const retryable = res.status === 429 || res.status >= 500;
      throw new AIError('PROVIDER', `Fornecedor de IA respondeu com estado ${res.status}`, retryable, res.status);
    }
    return await res.json();
  } catch (err) {
    if (err instanceof AIError) throw err;
    if ((err as Error)?.name === 'AbortError') throw new AIError('TIMEOUT', `Tempo limite de ${opts.timeoutMs} ms excedido`, true);
    throw new AIError('PROVIDER', 'Falha de rede ao contactar o fornecedor de IA', true);
  } finally {
    clearTimeout(timer);
  }
}
