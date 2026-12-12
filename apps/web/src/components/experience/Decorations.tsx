'use client';
import { useEffect, useState } from 'react';
import type { Decoration } from '@lovoria/shared';

interface Particle { left: number; size: number; delay: number; dur: number; dx: number; rot: number; hue: number }

// Gerador pseudo-aleatório determinístico (evita diferenças entre servidor e cliente).
function rng(seed: number) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

const SPEC: Record<Exclude<Decoration, 'none'>, { glyph: string; anim: string; count: number; color: (i: number) => string; size: [number, number] }> = {
  hearts: { glyph: '♥', anim: 'lov-float', count: 14, color: (i) => (i % 3 === 0 ? '#C2263F' : '#D88AA5'), size: [14, 30] },
  sparkles: { glyph: '✦', anim: 'lov-twinkle', count: 22, color: () => '#B8935A', size: [8, 18] },
  petals: { glyph: '❀', anim: 'lov-fall', count: 14, color: (i) => (i % 2 ? '#EBB9CA' : '#D88AA5'), size: [14, 26] },
  stars: { glyph: '★', anim: 'lov-twinkle', count: 24, color: () => '#E4D2AE', size: [8, 16] },
  confetti: { glyph: '▪', anim: 'lov-fall', count: 28, color: (i) => ['#D88AA5', '#B8935A', '#C2263F', '#EBB9CA'][i % 4]!, size: [8, 14] },
  lanterns: { glyph: '◍', anim: 'lov-float', count: 8, color: () => '#E4B66A', size: [20, 34] },
};

export function Decorations({ kinds, animation }: { kinds: Decoration[]; animation: 'gentle' | 'dreamy' | 'lively' | 'none' }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready || animation === 'none') return null;
  const speed = animation === 'lively' ? 0.7 : animation === 'dreamy' ? 1.4 : 1;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {kinds.filter((k): k is Exclude<Decoration, 'none'> => k !== 'none').map((k, ki) => {
        const spec = SPEC[k]; const r = rng(97 + ki * 13);
        const items: Particle[] = Array.from({ length: spec.count }, () => ({ left: r() * 100, size: spec.size[0] + r() * (spec.size[1] - spec.size[0]), delay: r() * 12, dur: (9 + r() * 10) * speed, dx: (r() - 0.5) * 120, rot: (r() - 0.5) * 360, hue: 0 }));
        return items.map((p, i) => (
          <span key={`${k}-${i}`} style={{
            position: 'absolute', left: `${p.left}%`, top: spec.anim === 'lov-twinkle' ? `${(p.delay * 8) % 100}%` : 0, fontSize: p.size, color: spec.color(i),
            animation: `${spec.anim} ${spec.anim === 'lov-twinkle' ? 2 + p.dur / 5 : p.dur}s ${p.delay}s infinite ease-in-out`,
            ['--dx' as string]: `${p.dx}px`, ['--rot' as string]: `${p.rot}deg`, opacity: 0, willChange: 'transform, opacity',
          }}>{spec.glyph}</span>
        ));
      })}
    </div>
  );
}
