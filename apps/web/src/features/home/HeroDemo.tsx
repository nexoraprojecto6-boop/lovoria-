'use client';
import { useState } from 'react';
import { HeartMark } from '@/components/experience/ornaments';

/** O momento memorável da página: um envelope que se abre e revela um presente. */
export function HeroDemo() {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-6 -z-10 rounded-[3rem] bg-gradient-to-br from-blush via-cream to-blush-deep opacity-80 blur-2xl" aria-hidden="true" />
      <button onClick={() => setOpen((o) => !o)} aria-pressed={open} aria-label={open ? 'Fechar o presente de demonstração' : 'Abrir o presente de demonstração'}
        className={`lov-envelope relative mx-auto block h-[22rem] w-full max-w-sm [perspective:1000px] ${open ? 'is-open' : ''}`}>
        <span className="absolute inset-x-0 bottom-0 top-24 rounded-2xl bg-rose shadow-lift" />
        <span className="lov-envelope-card absolute inset-x-5 top-28 flex h-64 flex-col items-center justify-center rounded-xl bg-ivory p-5 text-center shadow-soft">
          <span className="font-display text-sm italic text-ink-soft">Para a Ana</span>
          <span className="mt-1 font-display text-2xl text-rose-deep">Três anos contigo</span>
          <span className="mt-4 flex gap-2" aria-hidden="true">
            {['#EBB9CA', '#E4D2AE', '#D88AA5'].map((c, i) => <span key={c} className="h-16 w-12 rounded-md border-4 border-white shadow-soft" style={{ background: c, transform: `rotate(${(i - 1) * 6}deg)` }} />)}
          </span>
          <span className="mt-4 text-xs text-ink-soft">“Cada dia contigo conta.”</span>
        </span>
        <span className="absolute inset-x-0 bottom-0 top-44 rounded-b-2xl bg-rose-soft" style={{ clipPath: 'polygon(0 0, 50% 45%, 100% 0, 100% 100%, 0 100%)' }} />
        <span className="lov-envelope-flap absolute inset-x-0 top-24 h-28 bg-rose-deep" style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }} />
        {!open && <span className="absolute left-1/2 top-[8.4rem] -translate-x-1/2 grid h-10 w-10 place-items-center rounded-full bg-ruby text-white shadow-soft" aria-hidden="true"><HeartMark className="h-5 w-5" /></span>}
      </button>
      <p className="mt-3 text-center text-sm text-ink-soft">{open ? 'É assim que a pessoa especial abre o seu presente.' : 'Toque no envelope para ver um exemplo.'}</p>
    </div>
  );
}
