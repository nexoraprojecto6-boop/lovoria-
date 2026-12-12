'use client';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Block, Experience, FrameStyle } from '@lovoria/shared';
import { Decorations } from './Decorations';

export type MediaMap = Record<string, { kind: string; url: string }>;
type Cover = Extract<Block, { type: 'cover' }>;

const FONT: Record<string, string> = {
  script: 'italic font-display text-3xl sm:text-4xl', serif: 'font-display text-2xl sm:text-3xl', handwritten: 'italic font-display text-2xl sm:text-3xl tracking-wide', plain: 'font-sans text-xl sm:text-2xl',
};

function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { setShown(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`lov-reveal ${shown ? 'is-in' : ''} ${className}`}>{children}</div>;
}

const Section = ({ children, heading }: { children: ReactNode; heading?: string }) => (
  <section className="relative mx-auto w-full max-w-2xl px-5 py-12 sm:py-16">
    <Reveal>
      {heading && <h2 className="mb-7 text-center text-2xl sm:text-3xl" style={{ color: 'var(--lov-deep)' }}>{heading}</h2>}
      {children}
    </Reveal>
  </section>
);

function Frame({ style, children, caption }: { style: FrameStyle; children: ReactNode; caption?: string }) {
  const base: Record<FrameStyle, string> = {
    classic: 'bg-white p-2 shadow-soft border border-black/5', polaroid: 'bg-white p-2 pb-8 shadow-lift -rotate-1 even:rotate-1', rounded: 'bg-white p-1.5 rounded-3xl shadow-soft overflow-hidden',
    gold: 'bg-white p-2 shadow-soft border-4 border-double border-[#B8935A]', film: 'bg-neutral-900 px-3 py-4 shadow-soft', minimal: '',
  };
  return (
    <figure className={base[style]}>
      {children}
      {caption && <figcaption className={`mt-2 text-center text-sm ${style === 'film' ? 'text-white/80' : 'text-[color:var(--lov-ink)]'}`}>{caption}</figcaption>}
    </figure>
  );
}

function useCounter(since: string) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (now === null) return null;
  const ms = Math.max(0, now - new Date(`${since}T00:00:00`).getTime());
  const s = Math.floor(ms / 1000);
  return { days: Math.floor(s / 86400), hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60 };
}

function CounterBlock({ b }: { b: Extract<Block, { type: 'counter' }> }) {
  const c = useCounter(b.since);
  return (
    <Section heading={b.label}>
      <div className="grid grid-cols-4 gap-2 text-center" role="timer" aria-label={b.label}>
        {(['days', 'hours', 'minutes', 'seconds'] as const).map((k) => (
          <div key={k} className="rounded-2xl bg-white/80 py-4 shadow-soft">
            <div className="font-display text-3xl tabular-nums sm:text-4xl" style={{ color: 'var(--lov-deep)' }}>{c ? c[k] : '–'}</div>
            <div className="mt-1 text-xs text-[color:var(--lov-ink)]">{{ days: 'dias', hours: 'horas', minutes: 'min', seconds: 'seg' }[k]}</div>
          </div>
        ))}
      </div>
    </Section>
  );
}

function SecretBlock({ b }: { b: Extract<Block, { type: 'secret' }> }) {
  const [open, setOpen] = useState(false);
  return (
    <Section>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="mx-auto block w-full max-w-md rounded-3xl border-2 border-dashed px-6 py-8 text-center transition hover:bg-white/70" style={{ borderColor: 'var(--lov-accent)' }}>
        {open ? <span className="font-display text-2xl italic sm:text-3xl" style={{ color: 'var(--lov-deep)', animation: 'lov-pop .6s both' }}>{b.reveal}</span> : <span className="text-base text-[color:var(--lov-ink)]">✉ {b.hint}</span>}
      </button>
    </Section>
  );
}

function StepsBlock({ heading, steps, button }: { heading?: string; steps: { label: string; text: string }[]; button: string }) {
  const [n, setN] = useState(0);
  return (
    <Section heading={heading}>
      <ol className="space-y-3">
        {steps.slice(0, n).map((s, i) => (
          <li key={i} className="rounded-2xl bg-white/85 p-5 shadow-soft" style={{ animation: 'lov-rise .6s both' }}>
            <p className="text-sm font-semibold" style={{ color: 'var(--lov-deep)' }}>{s.label}</p>
            <p className="mt-1 whitespace-pre-line text-[color:var(--lov-ink)]">{s.text}</p>
          </li>
        ))}
      </ol>
      {n < steps.length && <div className="mt-6 text-center"><button className="btn-primary" onClick={() => setN((x) => x + 1)} style={{ background: 'var(--lov-deep)' }}>{n === 0 ? button : 'Continuar'}</button></div>}
    </Section>
  );
}

function LetterBlock({ b }: { b: Extract<Block, { type: 'letter' }> }) {
  const [open, setOpen] = useState(!b.animated);
  return (
    <Section heading={b.animated ? undefined : b.heading}>
      {!open ? (
        <button onClick={() => setOpen(true)} className="mx-auto flex w-full max-w-xs flex-col items-center gap-3 rounded-3xl bg-white/85 px-6 py-10 shadow-soft transition hover:-translate-y-0.5">
          <span className="text-5xl" aria-hidden="true">✉</span>
          <span className="font-display text-xl" style={{ color: 'var(--lov-deep)' }}>{b.heading || 'Uma carta para ti'}</span>
          <span className="text-sm text-[color:var(--lov-ink)]">Toque para abrir</span>
        </button>
      ) : (
        <article className="rounded-3xl bg-[#fffdf8] p-7 shadow-lift sm:p-10" style={{ animation: b.animated ? 'lov-rise .9s both' : undefined }}>
          {b.heading && b.animated && <h2 className="mb-4 text-2xl" style={{ color: 'var(--lov-deep)' }}>{b.heading}</h2>}
          <p className="whitespace-pre-line font-display text-lg leading-8 text-[color:var(--lov-ink)] sm:text-xl sm:leading-9">{b.body}</p>
          {b.signature && <p className="mt-6 text-right font-display text-lg italic" style={{ color: 'var(--lov-deep)' }}>{b.signature}</p>}
        </article>
      )}
    </Section>
  );
}

function MediaImg({ id, media, alt }: { id: string; media: MediaMap; alt: string }) {
  const m = media[id];
  if (!m) return <div className="grid aspect-[4/5] place-items-center bg-blush text-sm text-ink-soft">Ficheiro indisponível</div>;
  return <img src={m.url} alt={alt} loading="lazy" className="aspect-[4/5] w-full object-cover" />;
}

function BlockView({ b, exp, media }: { b: Block; exp: Experience; media: MediaMap }) {
  switch (b.type) {
    case 'cover': return null; // tratado pela abertura
    case 'letter': return <LetterBlock b={b} />;
    case 'gallery':
      return (
        <Section heading={b.heading}>
          <div className="columns-1 gap-5 space-y-5 sm:columns-2">
            {b.items.map((it, i) => (
              <div key={`${it.mediaId}-${i}`} className="break-inside-avoid"><Reveal><Frame style={it.frame ?? exp.frameStyle} caption={it.caption}><MediaImg id={it.mediaId} media={media} alt={it.caption ?? `Fotografia ${i + 1}`} /></Frame></Reveal></div>
            ))}
          </div>
        </Section>
      );
    case 'timeline':
      return (
        <Section heading={b.heading}>
          <ol className="relative space-y-8 border-l-2 pl-6" style={{ borderColor: 'var(--lov-accent)' }}>
            {b.events.map((e, i) => (
              <li key={i} className="relative">
                <span className="absolute -left-[33px] top-1.5 h-4 w-4 rounded-full border-2 bg-white" style={{ borderColor: 'var(--lov-deep)' }} />
                {e.date && <p className="text-sm font-semibold" style={{ color: 'var(--lov-deep)' }}>{e.date}</p>}
                <h3 className="text-xl">{e.title}</h3>
                {e.text && <p className="mt-1 whitespace-pre-line text-[color:var(--lov-ink)]">{e.text}</p>}
                {e.mediaId && <div className="mt-3 max-w-xs"><Frame style={exp.frameStyle}><MediaImg id={e.mediaId} media={media} alt={e.title} /></Frame></div>}
              </li>
            ))}
          </ol>
        </Section>
      );
    case 'video': {
      const m = media[b.mediaId];
      return <Section>{m ? <figure><video src={m.url} controls playsInline preload="metadata" className="w-full rounded-3xl bg-black shadow-lift" />{b.caption && <figcaption className="mt-2 text-center text-sm">{b.caption}</figcaption>}</figure> : null}</Section>;
    }
    case 'audio': {
      const m = media[b.mediaId];
      return <Section>{m ? <figure className="rounded-3xl bg-white/85 p-5 shadow-soft">{b.caption && <figcaption className="mb-2 text-center font-display text-lg">{b.caption}</figcaption>}<audio src={m.url} controls preload="metadata" className="w-full" /></figure> : null}</Section>;
    }
    case 'message': return <Section><p className={`text-center leading-snug ${FONT[b.style]}`} style={{ color: 'var(--lov-deep)' }}>{b.text}</p></Section>;
    case 'counter': return <CounterBlock b={b} />;
    case 'secret': return <SecretBlock b={b} />;
    case 'reveal': return <StepsBlock heading={b.heading} steps={b.steps} button="Descobrir" />;
    case 'surprises': return <StepsBlock heading={b.heading} steps={b.steps} button="Começar as surpresas" />;
    case 'finale': return <Finale b={b} />;
    case 'closing': return <Section><p className="text-center font-display text-xl italic text-[color:var(--lov-ink)]">{b.message}</p><p className="mt-10 text-center text-xs text-[color:var(--lov-ink)]/60">Criado com LOVORIA</p></Section>;
  }
}

function Finale({ b }: { b: Extract<Block, { type: 'finale' }> }) {
  const [open, setOpen] = useState(false);
  return (
    <Section>
      <div className="rounded-[2rem] p-8 text-center shadow-lift sm:p-12" style={{ background: 'linear-gradient(160deg, var(--lov-paper), var(--lov-bg))' }}>
        {!open ? <button className="btn-primary" style={{ background: 'var(--lov-deep)' }} onClick={() => setOpen(true)}>{b.buttonLabel}</button> : (
          <div style={{ animation: 'lov-pop .8s both' }}>
            <div className="text-4xl" aria-hidden="true">♥</div>
            <h2 className="mt-3 text-3xl sm:text-4xl" style={{ color: 'var(--lov-deep)' }}>{b.title}</h2>
            <p className="mt-4 whitespace-pre-line font-display text-lg leading-8 text-[color:var(--lov-ink)]">{b.message}</p>
          </div>
        )}
      </div>
    </Section>
  );
}

function Opening({ cover, exp, media, onOpen }: { cover: Cover | undefined; exp: Experience; media: MediaMap; onOpen: () => void }) {
  const [open, setOpen] = useState(false);
  const go = () => { setOpen(true); setTimeout(onOpen, exp.opening === 'fade' ? 200 : 1500); };
  const title = cover?.title ?? exp.title;
  const label = cover?.buttonLabel ?? 'Abrir presente';
  const photo = cover?.mediaId ? media[cover.mediaId] : undefined;
  const head = (
    <div className="max-w-xl text-center">
      {photo && <div className="mx-auto mb-6 h-28 w-28 overflow-hidden rounded-full border-4 border-white shadow-lift">{}<img src={photo.url} alt="" className="h-full w-full object-cover" /></div>}
      <h1 className="text-4xl sm:text-5xl" style={{ color: 'var(--lov-deep)' }}>{title}</h1>
      {cover?.subtitle && <p className="mt-3 font-display text-lg italic text-[color:var(--lov-ink)]">{cover.subtitle}</p>}
    </div>
  );
  return (
    <section className="relative flex min-h-[100svh] flex-col items-center justify-center gap-10 px-5 py-16">
      {head}
      {exp.opening === 'envelope' && (
        <button onClick={go} aria-label={label} disabled={open} className={`lov-envelope group relative h-44 w-72 [perspective:900px] ${open ? 'is-open' : ''}`}>
          <span className="absolute inset-0 rounded-xl shadow-lift" style={{ background: 'var(--lov-accent)' }} />
          <span className="lov-envelope-card absolute inset-x-4 top-3 grid h-32 place-items-center rounded-lg bg-white text-2xl" style={{ color: 'var(--lov-deep)' }}>♥</span>
          <span className="absolute inset-x-0 bottom-0 h-3/5 rounded-b-xl" style={{ background: 'color-mix(in srgb, var(--lov-accent) 80%, white)', clipPath: 'polygon(0 0, 50% 55%, 100% 0, 100% 100%, 0 100%)' }} />
          <span className="lov-envelope-flap absolute inset-x-0 top-0 h-3/5 rounded-t-xl" style={{ background: 'var(--lov-deep)', clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }} />
          <span className="absolute -bottom-9 left-0 right-0 text-sm font-semibold" style={{ color: 'var(--lov-deep)' }}>{open ? '' : label}</span>
        </button>
      )}
      {exp.opening === 'seal' && (
        <button onClick={go} disabled={open} aria-label={label} className="group flex flex-col items-center gap-3">
          <span className={`grid h-28 w-28 place-items-center rounded-full text-4xl text-white shadow-lift transition duration-700 ${open ? 'scale-150 opacity-0' : 'group-hover:scale-105'}`} style={{ background: 'radial-gradient(circle at 35% 30%, #d94a63, #8f1d33)' }}>♥</span>
          <span className="text-sm font-semibold" style={{ color: 'var(--lov-deep)' }}>{label}</span>
        </button>
      )}
      {exp.opening === 'fade' && <button className="btn-primary" style={{ background: 'var(--lov-deep)' }} onClick={go} disabled={open}>{label}</button>}
      {exp.opening === 'curtain' && (
        <>
          <button className="btn-primary" style={{ background: 'var(--lov-deep)' }} onClick={go} disabled={open}>{label}</button>
          <div className={`lov-curtain pointer-events-none absolute inset-0 z-10 flex ${open ? 'is-open' : ''}`} aria-hidden="true">
            <div className="lov-curtain-l h-full w-1/2" style={{ background: 'var(--lov-deep)', opacity: open ? 1 : 0 }} />
            <div className="lov-curtain-r h-full w-1/2" style={{ background: 'var(--lov-deep)', opacity: open ? 1 : 0 }} />
          </div>
        </>
      )}
    </section>
  );
}

export function ExperienceRenderer({ experience: exp, media, contained = false }: { experience: Experience; media: MediaMap; contained?: boolean }) {
  const [opened, setOpened] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const cover = exp.blocks.find((b): b is Cover => b.type === 'cover');
  const rest = useMemo(() => exp.blocks.filter((b) => b.type !== 'cover'), [exp.blocks]);
  const vars = { '--lov-bg': exp.palette[0], '--lov-paper': exp.palette[1], '--lov-accent': exp.palette[2], '--lov-deep': exp.palette[3] ?? exp.palette[2], '--lov-ink': '#3A2830' } as CSSProperties;
  const music = exp.musicMediaId ? media[exp.musicMediaId] : undefined;

  useEffect(() => { setOpened(false); setMusicOn(false); }, [exp]);
  useEffect(() => {
    const a = audioRef.current; if (!a) return;
    if (musicOn) a.play().catch(() => setMusicOn(false)); else a.pause();
  }, [musicOn]);

  return (
    <div className={`relative isolate overflow-x-clip ${contained ? 'min-h-[560px]' : 'min-h-[100svh]'}`} style={{ ...vars, background: `linear-gradient(180deg, ${exp.palette[0]}, ${exp.palette[1]} 60%, ${exp.palette[0]})`, color: '#3A2830' }} lang={exp.language}>
      <Decorations kinds={exp.decorations} animation={exp.animation} />
      <div className="relative z-[1]">
        {!opened ? <Opening cover={cover} exp={exp} media={media} onOpen={() => { setOpened(true); if (music) setMusicOn(true); }} /> : (
          <div style={{ animation: 'lov-rise .9s both' }}>
            {rest.map((b) => <BlockView key={b.id} b={b} exp={exp} media={media} />)}
          </div>
        )}
      </div>
      {music && opened && (
        <>
          <audio ref={audioRef} src={music.url} loop preload="none" />
          <button onClick={() => setMusicOn((x) => !x)} aria-pressed={musicOn} className="fixed bottom-4 right-4 z-30 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold shadow-lift" style={{ color: 'var(--lov-deep)' }}>{musicOn ? '♪ Pausar música' : '♪ Tocar música'}</button>
        </>
      )}
    </div>
  );
}
