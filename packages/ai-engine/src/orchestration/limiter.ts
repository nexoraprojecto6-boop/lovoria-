/** Limitador de janela deslizante em memória (por chave, ex.: id do utilizador). */
export class SlidingWindowLimiter {
  private hits = new Map<string, number[]>();
  constructor(private readonly max: number, private readonly windowMs: number, private readonly now: () => number = Date.now) {}

  /** Regista uma tentativa. Devolve false se o limite foi excedido. */
  tryConsume(key: string): boolean {
    const t = this.now();
    const recent = (this.hits.get(key) ?? []).filter((x) => t - x < this.windowMs);
    if (recent.length >= this.max) { this.hits.set(key, recent); return false; }
    recent.push(t);
    this.hits.set(key, recent);
    return true;
  }
  remaining(key: string): number {
    const t = this.now();
    return Math.max(0, this.max - (this.hits.get(key) ?? []).filter((x) => t - x < this.windowMs).length);
  }
}
