'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { tracksForMood, type DesignSpec, type Mood } from '@lovoria/shared';
import { AmbientEngine, type AmbientConfig } from './ambient';

/**
 * Música de fundo SEMPRE presente. Prioridade:
 *   1) música do cliente (ficheiro enviado)  2) faixa verificada do catálogo  3) ambiente generativo.
 * Se 1) ou 2) falharem a carregar, cai para 3), por isso nunca fica em silêncio.
 *
 * Os browsers só deixam tocar som depois de um toque do utilizador. Por isso `start()` deve ser chamado
 * no clique de "Abrir presente"; a partir daí a música continua enquanto o destinatário navega e lê.
 */

const DEFAULT_CFG: AmbientConfig = { root: 0, scale: 'major', tempo: 56 };

export function useBackgroundMusic(opts: { userUrl?: string; audio?: DesignSpec['audio']; mood?: Mood; seed?: number }) {
  const [playing, setPlaying] = useState(false);
  const engine = useRef<AmbientEngine | undefined>(undefined);
  const el = useRef<HTMLAudioElement | undefined>(undefined);
  const mode = useRef<'user' | 'track' | 'generative'>('generative');
  const started = useRef(false);
  const cfg: AmbientConfig = opts.audio ? { root: opts.audio.root, scale: opts.audio.scale, tempo: opts.audio.tempo } : DEFAULT_CFG;
  const level = Math.min(1, Math.max(0.05, (opts.audio?.volume ?? 55) / 100));
  const levelRef = useRef(level); levelRef.current = level;
  const cfgRef = useRef(cfg); cfgRef.current = cfg;
  const playingRef = useRef(false); playingRef.current = playing;
  const duckedByMedia = useRef(false);

  const fadeEl = (a: HTMLAudioElement, to: number, ms: number) => {
    const from = a.volume, t0 = performance.now();
    const step = () => { const k = Math.min(1, (performance.now() - t0) / ms); a.volume = from + (to - from) * k; if (k < 1) requestAnimationFrame(step); else if (to === 0) a.pause(); };
    requestAnimationFrame(step);
  };

  const startGenerative = useCallback(() => {
    engine.current ??= new AmbientEngine();
    mode.current = 'generative';
    const ok = engine.current.start(cfgRef.current, 0.36 * levelRef.current);
    setPlaying(ok);
  }, []);

  const start = useCallback(() => {
    if (started.current) return;
    started.current = true;
    const track = opts.userUrl ? undefined : (opts.audio?.source === 'track' ? tracksForMood(opts.mood ?? 'romantic').find((t) => t.id === opts.audio?.trackId) ?? tracksForMood(opts.mood ?? 'romantic')[0] : tracksForMood(opts.mood ?? 'romantic')[0]);
    const url = opts.userUrl ?? track?.url;
    if (!url) { startGenerative(); return; }
    const a = new Audio(url); a.loop = true; a.volume = 0; a.preload = 'auto';
    el.current = a; mode.current = opts.userUrl ? 'user' : 'track';
    a.addEventListener('error', () => { el.current = undefined; startGenerative(); }, { once: true });
    a.play().then(() => { fadeEl(a, levelRef.current, 3500); setPlaying(true); }).catch(() => { el.current = undefined; startGenerative(); });
  }, [opts.userUrl, opts.audio, opts.mood, startGenerative]);

  const toggle = useCallback(() => {
    if (mode.current === 'generative') {
      const e = engine.current; if (!e) return;
      if (e.playing) { e.pause(); setPlaying(false); } else { e.resume(cfgRef.current); setPlaying(true); }
    } else {
      const a = el.current; if (!a) return;
      if (a.paused) { void a.play(); fadeEl(a, levelRef.current, 1200); setPlaying(true); } else { fadeEl(a, 0, 700); setPlaying(false); }
    }
  }, []);

  /** Quando o destinatário toca num vídeo/áudio do presente, a música de fundo faz pausa e depois retoma. */
  const suspendForMedia = useCallback(() => { if (playingRef.current) { duckedByMedia.current = true; toggle(); } }, [toggle]);
  const resumeAfterMedia = useCallback(() => { if (duckedByMedia.current) { duckedByMedia.current = false; toggle(); } }, [toggle]);

  useEffect(() => () => {
    engine.current?.stop();
    if (el.current) { el.current.pause(); el.current.src = ''; }
  }, []);

  /** Repõe o estado quando a experiência muda (ex.: nova pré-visualização). */
  const reset = useCallback(() => {
    engine.current?.stop(); engine.current = undefined;
    if (el.current) { el.current.pause(); el.current = undefined; }
    started.current = false; setPlaying(false);
  }, []);

  return { playing, start, toggle, reset, suspendForMedia, resumeAfterMedia };
}
