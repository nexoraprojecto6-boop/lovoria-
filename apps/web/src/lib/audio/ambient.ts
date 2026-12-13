import type { Scale } from '@lovoria/shared';

/**
 * Música de fundo generativa, sintetizada no browser com WebAudio.
 * Não usa ficheiros nem amostras: não há direitos de autor e funciona mesmo sem rede.
 * Cada presente tem raiz, escala e andamento próprios (vêm do DNA), por isso soa diferente.
 */

const SCALE_STEPS: Record<Scale, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], pentatonic: [0, 2, 4, 7, 9],
};
const PROGRESSION: Record<Scale, number[]> = {
  major: [0, 5, 3, 4], minor: [0, 5, 2, 6], lydian: [0, 1, 4, 5], dorian: [0, 3, 6, 4], pentatonic: [0, 2, 3, 1],
};

export interface AmbientConfig { root: number; scale: Scale; tempo: number }

const midiToHz = (m: number) => 440 * 2 ** ((m - 69) / 12);

export class AmbientEngine {
  private ctx?: AudioContext;
  private master?: GainNode;
  private timer?: ReturnType<typeof setTimeout>;
  private step = 0;
  private level = 0.2;
  playing = false;

  /** Tem de ser chamado DENTRO de um gesto do utilizador (clique/toque), senão o browser bloqueia o som. */
  start(cfg: AmbientConfig, level = 0.2): boolean {
    const AC: typeof AudioContext | undefined = typeof window !== 'undefined' ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) : undefined;
    if (!AC) return false;
    this.level = level;
    if (!this.ctx) {
      const ctx = new AC();
      const master = ctx.createGain(); master.gain.value = 0;
      const reverb = ctx.createConvolver(); reverb.buffer = this.impulse(ctx, 3.2);
      const wet = ctx.createGain(); wet.gain.value = 0.45;
      const dry = ctx.createGain(); dry.gain.value = 0.7;
      master.connect(dry).connect(ctx.destination);
      master.connect(reverb).connect(wet).connect(ctx.destination);
      this.ctx = ctx; this.master = master;
    }
    void this.ctx.resume();
    this.playing = true;
    this.fade(this.level, 4);
    this.loop(cfg);
    return true;
  }

  pause(): void {
    if (!this.ctx || !this.master) return;
    this.playing = false;
    clearTimeout(this.timer);
    this.fade(0, 0.8);
    setTimeout(() => { if (!this.playing) void this.ctx?.suspend(); }, 900);
  }

  resume(cfg: AmbientConfig): void {
    if (!this.ctx) return;
    this.playing = true;
    void this.ctx.resume();
    this.fade(this.level, 2.5);
    this.loop(cfg);
  }

  stop(): void {
    this.playing = false;
    clearTimeout(this.timer);
    const ctx = this.ctx;
    this.fade(0, 0.6);
    setTimeout(() => { void ctx?.close(); }, 700);
    this.ctx = undefined; this.master = undefined;
  }

  private fade(to: number, seconds: number) {
    const g = this.master?.gain, t = this.ctx?.currentTime;
    if (!g || t === undefined) return;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(to, t + seconds);
  }

  private impulse(ctx: AudioContext, seconds: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6;
    }
    return buf;
  }

  private note(idx: number, cfg: AmbientConfig, octave: number): number {
    const steps = SCALE_STEPS[cfg.scale];
    const semis = steps[idx % steps.length]! + 12 * Math.floor(idx / steps.length);
    return midiToHz(36 + cfg.root + semis + octave * 12);
  }

  private loop(cfg: AmbientConfig) {
    clearTimeout(this.timer);
    const bar = Math.max(6, Math.min(14, (60 / cfg.tempo) * 8)); // segundos por acorde
    const tick = () => {
      if (!this.playing || !this.ctx || !this.master) return;
      const deg = PROGRESSION[cfg.scale][this.step++ % 4]!;
      this.pad([deg, deg + 2, deg + 4].map((i) => this.note(i, cfg, 1)), bar);
      // notas soltas tipo caixa de música, em tempos irregulares
      const count = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        const when = (bar / count) * i + Math.random() * 0.8;
        const idx = deg + [0, 2, 4, 7, 9][Math.floor(Math.random() * 5)]!;
        this.pluck(this.note(idx, cfg, 3), when);
      }
      this.timer = setTimeout(tick, bar * 1000 - 400);
    };
    tick();
  }

  private pad(freqs: number[], dur: number) {
    const ctx = this.ctx!, now = ctx.currentTime;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 1300; filter.Q.value = 0.4;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, now);
    env.gain.linearRampToValueAtTime(0.34, now + dur * 0.35);
    env.gain.linearRampToValueAtTime(0, now + dur + 2.5);
    filter.connect(env).connect(this.master!);
    for (const f of freqs) {
      for (const detune of [-6, 6]) {
        const o = ctx.createOscillator();
        o.type = 'triangle'; o.frequency.value = f; o.detune.value = detune;
        const g = ctx.createGain(); g.gain.value = 0.16;
        o.connect(g).connect(filter);
        o.start(now); o.stop(now + dur + 2.6);
      }
    }
    const sub = ctx.createOscillator(); sub.type = 'sine'; sub.frequency.value = freqs[0]! / 2;
    const sg = ctx.createGain(); sg.gain.value = 0.2; sub.connect(sg).connect(filter); sub.start(now); sub.stop(now + dur + 2.6);
  }

  private pluck(freq: number, delay: number) {
    const ctx = this.ctx!, t = ctx.currentTime + delay;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 2.6);
    o.connect(g).connect(this.master!);
    o.start(t); o.stop(t + 2.7);
  }
}
