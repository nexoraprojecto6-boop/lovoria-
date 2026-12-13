'use client';
import { useEffect, useMemo, useState } from 'react';
import type { Ambient, Decoration } from '@lovoria/shared';
import { Shape, type ShapeId } from './ornaments';

/**
 * Partículas ambiente em SVG (sem glifos de texto nem emojis).
 * Só `transform`/`opacity` em CSS: leve em telemóveis e desligado com prefers-reduced-motion.
 */

type Anim = 'fall' | 'rise' | 'twinkle' | 'drift';
interface Spec { shape: ShapeId[]; anim: Anim; count: number; size: [number, number]; tone: ('accent' | 'deep' | 'soft' | 'gold')[]; glow?: boolean }

const SPECS: Record<Exclude<Ambient, 'none'>, Spec> = {
  petals: { shape: ['petal'], anim: 'fall', count: 14, size: [14, 26], tone: ['accent', 'soft'] },
  hearts: { shape: ['heart'], anim: 'rise', count: 12, size: [12, 26], tone: ['accent', 'deep', 'soft'] },
  stars: { shape: ['spark', 'star'], anim: 'twinkle', count: 22, size: [8, 18], tone: ['gold', 'soft'] },
  fireflies: { shape: ['dot'], anim: 'drift', count: 18, size: [6, 11], tone: ['gold'], glow: true },
  snow: { shape: ['dot', 'ring'], anim: 'fall', count: 26, size: [5, 11], tone: ['soft'] },
  leaves: { shape: ['leaf'], anim: 'fall', count: 12, size: [14, 24], tone: ['accent', 'deep', 'gold'] },
  bubbles: { shape: ['ring'], anim: 'rise', count: 16, size: [12, 34], tone: ['accent', 'soft'] },
  embers: { shape: ['dot'], anim: 'rise', count: 20, size: [4, 9], tone: ['gold', 'accent'], glow: true },
  dust: { shape: ['dot'], anim: 'drift', count: 30, size: [2, 5], tone: ['soft', 'gold'] },
};

const TONE: Record<Spec['tone'][number], string> = {
  accent: 'var(--lov-accent)',
  deep: 'var(--lov-deep)',
  soft: 'color-mix(in srgb, var(--lov-accent) 45%, white)',
  gold: '#D9B26B',
};

/** Experiências antigas (sem design) mantêm o seu aspeto: as decorações antigas mapeiam para ambientes novos. */
const LEGACY: Record<Decoration, Ambient> = { hearts: 'hearts', sparkles: 'stars', petals: 'petals', stars: 'stars', confetti: 'petals', lanterns: 'embers', none: 'none' };

function rng(seed: number) { let s = seed % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

export function Decorations({ ambient, legacy, animation, seed = 97 }: { ambient?: Ambient; legacy?: Decoration[]; animation: 'gentle' | 'dreamy' | 'lively' | 'none'; seed?: number }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(!(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
  }, []);

  const kinds = useMemo<Exclude<Ambient, 'none'>[]>(() => {
    const list = ambient ? [ambient] : (legacy ?? []).map((d) => LEGACY[d]);
    return [...new Set(list)].filter((k): k is Exclude<Ambient, 'none'> => k !== 'none');
  }, [ambient, legacy]);

  if (!ready || animation === 'none' || !kinds.length) return null;
  const speed = animation === 'lively' ? 0.7 : animation === 'dreamy' ? 1.4 : 1;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {kinds.map((k, ki) => {
        const spec = SPECS[k];
        const r = rng(seed + ki * 31);
        return Array.from({ length: spec.count }, (_, i) => {
          const size = spec.size[0] + r() * (spec.size[1] - spec.size[0]);
          const left = r() * 100, delay = r() * -18, dur = (10 + r() * 12) * speed, dx = (r() - 0.5) * 140, rot = (r() - 0.5) * 360, top = r() * 100;
          const color = TONE[spec.tone[i % spec.tone.length]!];
          return (
            <span key={`${k}-${i}`} className={`lov-p lov-p-${spec.anim}`} style={{
              left: `${left}%`, top: spec.anim === 'twinkle' || spec.anim === 'drift' ? `${top}%` : undefined, width: size, height: size, color,
              animationDuration: `${spec.anim === 'twinkle' ? 2.4 + dur / 5 : dur}s`, animationDelay: `${delay}s`,
              ['--dx' as string]: `${dx}px`, ['--rot' as string]: `${rot}deg`,
              filter: spec.glow ? `drop-shadow(0 0 ${Math.round(size)}px ${color})` : undefined,
            }}>
              <Shape id={spec.shape[i % spec.shape.length]!} className="h-full w-full" />
            </span>
          );
        });
      })}
    </div>
  );
}
