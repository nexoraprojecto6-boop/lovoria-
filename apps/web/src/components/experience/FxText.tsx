'use client';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ElementType } from 'react';
import type { TextFx } from '@lovoria/shared';

export function useInView<T extends HTMLElement>(threshold = 0.2) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, seen] as const;
}

/**
 * Texto com entrada animada. O texto completo fica sempre acessível (aria-label);
 * as letras animadas são decorativas. Com prefers-reduced-motion aparece tudo de uma vez (CSS).
 */
export function FxText({ text, fx, as: Tag = 'p', className = '', style }: { text: string; fx: TextFx; as?: ElementType; className?: string; style?: CSSProperties }) {
  const [ref, seen] = useInView<HTMLElement>(0.25);
  const paragraphs = useMemo(() => text.split(/\n+/).filter(Boolean), [text]);
  const total = useMemo(() => paragraphs.reduce((n, p) => n + p.length, 0), [paragraphs]);

  const perChar = fx === 'typewriter' ? Math.min(38, 3200 / Math.max(total, 1)) : fx === 'ink' ? Math.min(26, 2600 / Math.max(total, 1)) : 0;
  const perWord = fx === 'word-blur' ? 90 : fx === 'handwrite' ? 160 : 0;

  let c = 0, w = 0;
  const body = paragraphs.map((para, pi) => {
    if (fx === 'rise' || fx === 'focus-pull' || fx === 'shimmer') {
      return <span key={pi} className="lov-fx-block block" style={{ ['--i' as string]: pi }}>{para}</span>;
    }
    const words = para.split(' ');
    return (
      <span key={pi} className="block" style={pi ? { marginTop: '0.9em' } : undefined}>
        {words.map((word, wi) => {
          const wordDelay = w++ * perWord;
          if (perChar) {
            return (
              <span key={wi} className="inline-block whitespace-nowrap">
                {Array.from(word).map((ch, ci) => <span key={ci} className="lov-fx-ch" style={{ animationDelay: `${Math.round(c++ * perChar)}ms` }}>{ch}</span>)}
                {wi < words.length - 1 && <span className="lov-fx-sp"> </span>}
              </span>
            );
          }
          c += word.length + 1;
          return <span key={wi} className="inline-block whitespace-pre lov-fx-w" style={{ animationDelay: `${wordDelay}ms` }}>{word}{wi < words.length - 1 ? ' ' : ''}</span>;
        })}
      </span>
    );
  });

  return (
    <Tag ref={ref} className={`lov-fx lov-fx-${fx} ${seen ? 'is-on' : ''} ${className}`} style={style} aria-label={text}>
      <span aria-hidden="true">{body}</span>
    </Tag>
  );
}
