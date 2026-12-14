'use client';
import '@/styles/experience-fx.css';
import { createContext, useContext, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import {
  fontsHref, getFontPair, sanitizeDeep,
  type Block, type Corner, type Divider, type Experience, type FrameStyle, type PhotoStyle, type RevealFx, type Seal, type TextFx,
} from '@lovoria/shared';
import { useBackgroundMusic } from '@/lib/audio/useBackgroundMusic';
import { Decorations } from './Decorations';
import { FxText, useInView } from './FxText';
import { Corners, EnvelopeIcon, HeartMark, MutedNoteIcon, NoteIcon, SectionDivider, WaxSeal } from './ornaments';

export type MediaMap = Record<string, { kind: string; url: string }>;
import { AiArt, Interlude, MakeOne, Prelude } from './Journey';
type Cover = Extract<Block, { type: 'cover' }>;

// ---------------------------------------------------------------------------
// Contexto de design (valores por omissão = aspeto das experiências antigas, sem DNA)
// ---------------------------------------------------------------------------
interface DesignCtx { fx: TextFx; reveal: RevealFx; corner: Corner; divider: Divider; seal: Seal; photo: PhotoStyle }
const DEFAULT_DESIGN: DesignCtx = { fx: 'rise', reveal: 'rise', corner: 'line', divider: 'dots', seal: 'wax-round', photo: 'masonry' };
const DesignContext = createContext<DesignCtx>(DEFAULT_DESIGN);
const useDesign = () => useContext(DesignContext);

interface MediaDuck { suspend: () => void; resume: () => void }
const MediaDuckContext = createContext<MediaDuck>({ suspend() {}, resume() {} });

function useDesignFonts(fontPair: string | undefined) {
  useEffect(() => {
    if (!fontPair) return;
    const id = `lov-fonts-${fontPair}`;
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id; link.rel = 'stylesheet'; link.href = fontsHref(fontPair);
    document.head.appendChild(link);
  }, [fontPair]);
}

const MESSAGE_CLASS: Record<string, string> = {
  script: 'lov-script text-3xl sm:text-4xl', serif: 'lov-display text-2xl sm:text-3xl', handwritten: 'lov-script text-3xl tracking-wide sm:text-4xl', plain: 'lov-body text-xl sm:text-2xl',
};

function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const [ref, seen] = useInView<HTMLDivElement>(0.15);
  const { reveal } = useDesign();
  return <div ref={ref} className={`lov-sec lov-sec-${reveal} ${seen ? 'is-in' : ''} ${className}`}>{children}</div>;
}

const Section = ({ children, heading }: { children: ReactNode; heading?: string }) => (
  <section className="relative mx-auto w-full max-w-2xl px-5 py-12 sm:py-16">
    <Reveal>
      {heading && <h2 className="lov-display mb-7 text-center text-2xl sm:text-3xl" style={{ color: 'var(--lov-deep)' }}>{heading}</h2>}
      {children}
    </Reveal>
  </section>
);

// As fotografias NUNCA recebem filtros nem edição: só a moldura em volta.
function Frame({ style, children, caption }: { style: FrameStyle; children: ReactNode; caption?: string }) {
  const base: Record<FrameStyle, string> = {
    classic: 'bg-white p-2 shadow-soft border border-black/5', polaroid: 'bg-white p-2 pb-8 shadow-lift -rotate-1 even:rotate-1', rounded: 'bg-white p-1.5 rounded-3xl shadow-soft overflow-hidden',
    gold: 'bg-white p-2 shadow-soft border-4 border-double border-[#B8935A]', film: 'bg-neutral-900 px-3 py-4 shadow-soft', minimal: '',
  };
  return (
    <figure className={base[style]}>
      {children}
      {caption && <figcaption className={`lov-body mt-2 text-center text-sm ${style === 'film' ? 'text-white/80' : 'text-[color:var(--lov-ink)]'}`}>{caption}</figcaption>}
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
            <div className="lov-display text-3xl tabular-nums sm:text-4xl" style={{ color: 'var(--lov-deep)' }}>{c ? c[k] : '–'}</div>
            <div className="lov-body mt-1 text-xs text-[color:var(--lov-ink)]">{{ days: 'dias', hours: 'horas', minutes: 'min', seconds: 'seg' }[k]}</div>
          </div>
        ))}
      </div>
    </Section>
  );
}

function SecretBlock({ b }: { b: Extract<Block, { type: 'secret' }> }) {
  const [open, setOpen] = useState(false);
  const { fx } = useDesign();
  return (
    <Section>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="mx-auto block w-full max-w-md rounded-3xl border-2 border-dashed px-6 py-8 text-center transition hover:bg-white/70" style={{ borderColor: 'var(--lov-accent)' }}>
        {open
          ? <FxText as="span" fx={fx} text={b.reveal} className="lov-script block text-2xl sm:text-3xl" style={{ color: 'var(--lov-deep)' }} />
          : <span className="lov-body inline-flex items-center gap-2 text-base text-[color:var(--lov-ink)]"><EnvelopeIcon className="h-5 w-7" />{b.hint}</span>}
      </button>
    </Section>
  );
}

function StepsBlock({ heading, steps, button }: { heading?: string; steps: { label: string; text: string }[]; button: string }) {
  const [n, setN] = useState(0);
  const { fx } = useDesign();
  return (
    <Section heading={heading}>
      <ol className="space-y-3">
        {steps.slice(0, n).map((s, i) => (
          <li key={i} className="rounded-2xl bg-white/85 p-5 shadow-soft" style={{ animation: 'lov-rise .6s both' }}>
            <p className="lov-body text-sm font-semibold" style={{ color: 'var(--lov-deep)' }}>{s.label}</p>
            <FxText fx={fx} text={s.text} className="lov-body mt-1 text-[color:var(--lov-ink)]" />
          </li>
        ))}
      </ol>
      {n < steps.length && <div className="mt-6 text-center"><button className="btn-primary" onClick={() => setN((x) => x + 1)} style={{ background: 'var(--lov-deep)' }}>{n === 0 ? button : 'Continuar'}</button></div>}
    </Section>
  );
}

function LetterBlock({ b }: { b: Extract<Block, { type: 'letter' }> }) {
  const [open, setOpen] = useState(!b.animated);
  const { fx, corner } = useDesign();
  return (
    <Section heading={b.animated ? undefined : b.heading}>
      {!open ? (
        <button onClick={() => setOpen(true)} className="mx-auto flex w-full max-w-xs flex-col items-center gap-3 rounded-3xl bg-white/85 px-6 py-10 shadow-soft transition hover:-translate-y-0.5" style={{ color: 'var(--lov-deep)' }}>
          <EnvelopeIcon className="h-14 w-20" />
          <span className="lov-display text-xl">{b.heading || 'Uma carta para ti'}</span>
          <span className="lov-body text-sm text-[color:var(--lov-ink)]">Toque para abrir</span>
        </button>
      ) : (
        <article className="relative rounded-3xl bg-[#fffdf8] px-8 py-10 shadow-lift sm:px-12 sm:py-12" style={{ animation: b.animated ? 'lov-rise .9s both' : undefined }}>
          <Corners kind={corner} />
          {b.heading && b.animated && <h2 className="lov-display mb-4 text-center text-2xl" style={{ color: 'var(--lov-deep)' }}>{b.heading}</h2>}
          <FxText fx={fx} text={b.body} className="lov-body text-lg leading-8 text-[color:var(--lov-ink)] sm:text-xl sm:leading-9" />
          {b.signature && <p className="lov-script mt-6 text-right text-2xl" style={{ color: 'var(--lov-deep)' }}>{b.signature}</p>}
        </article>
      )}
    </Section>
  );
}

function MediaImg({ id, media, alt, cls = '' }: { id: string; media: MediaMap; alt: string; cls?: string }) {
  const m = media[id];
  if (!m) return <div className="grid aspect-[4/5] place-items-center bg-blush text-sm text-ink-soft">Ficheiro indisponível</div>;
  return <img src={m.url} alt={alt} loading="lazy" decoding="async" className={`aspect-[4/5] w-full object-cover ${cls}`} />;
}


type GalleryB = Extract<Block, { type: 'gallery' }>;
const TILT = [-3, 2, -1.5, 3.2, -2.4, 1.4];

/** Cinco maneiras de mostrar as memórias. Só muda a apresentação: os ficheiros nunca são editados. */
function GalleryBlock({ b, exp, media }: { b: GalleryB; exp: Experience; media: MediaMap }) {
  const { photo } = useDesign();
  const frameOf = (i: number) => b.items[i]!.frame ?? exp.frameStyle;
  const img = (i: number, cls = '') => <MediaImg id={b.items[i]!.mediaId} media={media} alt={b.items[i]!.caption ?? `Fotografia ${i + 1}`} cls={cls} />;

  if (photo === 'slideshow') return <Section heading={b.heading}><Slideshow b={b} exp={exp} media={media} /></Section>;

  if (photo === 'filmstrip') {
    return (
      <Section heading={b.heading}>
        <div className="lov-snap -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4" tabIndex={0} aria-label="Fotografias (deslize para o lado)">
          {b.items.map((it, i) => (
            <figure key={`${it.mediaId}-${i}`} className="lov-film w-64 shrink-0 snap-center sm:w-72">
              <div className="overflow-hidden">{img(i)}</div>
              {it.caption && <figcaption className="lov-body px-1 pt-2 text-center text-xs text-white/85">{it.caption}</figcaption>}
            </figure>
          ))}
        </div>
      </Section>
    );
  }

  if (photo === 'story') {
    return (
      <div>
        {b.heading && <Section heading={b.heading}><span /></Section>}
        {b.items.map((it, i) => (
          <section key={`${it.mediaId}-${i}`} className="relative mx-auto w-full max-w-xl px-5 py-10 sm:py-14">
            <Reveal>
              <div className={i % 2 ? 'sm:ml-12' : 'sm:mr-12'}>
                <Frame style={frameOf(i)}><div className="overflow-hidden">{img(i, 'lov-kb')}</div></Frame>
                {it.caption && <p className={`lov-script mt-4 text-2xl ${i % 2 ? 'text-right' : ''}`} style={{ color: 'var(--lov-deep)' }}>{it.caption}</p>}
              </div>
            </Reveal>
          </section>
        ))}
      </div>
    );
  }

  if (photo === 'scatter') {
    return (
      <Section heading={b.heading}>
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6">
          {b.items.map((it, i) => (
            <div key={`${it.mediaId}-${i}`} className={i % 5 === 0 ? 'col-span-2 mx-auto w-4/5' : ''} style={{ transform: `rotate(${TILT[i % TILT.length]}deg)` }}>
              <Reveal><Frame style={it.frame ?? 'polaroid'} caption={it.caption}>{img(i)}</Frame></Reveal>
            </div>
          ))}
        </div>
      </Section>
    );
  }

  return (
    <Section heading={b.heading}>
      <div className="columns-1 gap-5 space-y-5 sm:columns-2">
        {b.items.map((it, i) => (
          <div key={`${it.mediaId}-${i}`} className="break-inside-avoid"><Reveal><Frame style={frameOf(i)} caption={it.caption}>{img(i)}</Frame></Reveal></div>
        ))}
      </div>
    </Section>
  );
}

function Slideshow({ b, exp, media }: { b: GalleryB; exp: Experience; media: MediaMap }) {
  const [i, setI] = useState(0);
  const [touched, setTouched] = useState(false);
  const [x0, setX0] = useState<number | null>(null);
  const n = b.items.length;
  const go = (d: number) => { setTouched(true); setI((v) => (v + d + n) % n); };
  useEffect(() => {
    if (touched || n < 2 || (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), 5200);
    return () => clearInterval(t);
  }, [touched, n]);
  const it = b.items[i]!;
  const arrow = 'absolute top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow-soft';
  return (
    <div className="relative mx-auto max-w-md" onTouchStart={(e) => setX0(e.touches[0]?.clientX ?? null)} onTouchEnd={(e) => { const x1 = e.changedTouches[0]?.clientX; if (x0 !== null && x1 !== undefined && Math.abs(x1 - x0) > 40) go(x1 < x0 ? 1 : -1); setX0(null); }}>
      <div key={i} style={{ animation: 'lov-sec-fade 0.9s both' }}>
        <Frame style={it.frame ?? exp.frameStyle} caption={it.caption}><MediaImg id={it.mediaId} media={media} alt={it.caption ?? `Fotografia ${i + 1}`} /></Frame>
      </div>
      {n > 1 && (
        <>
          <button className={`${arrow} -left-3 sm:-left-14`} onClick={() => go(-1)} aria-label="Fotografia anterior" style={{ color: 'var(--lov-deep)' }}><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg></button>
          <button className={`${arrow} -right-3 sm:-right-14`} onClick={() => go(1)} aria-label="Fotografia seguinte" style={{ color: 'var(--lov-deep)' }}><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg></button>
          <div className="mt-4 flex justify-center gap-1.5" role="tablist" aria-label="Escolher fotografia">
            {b.items.map((_, k) => <button key={k} role="tab" aria-selected={k === i} aria-label={`Fotografia ${k + 1}`} onClick={() => { setTouched(true); setI(k); }} className="h-2 rounded-full transition-all" style={{ width: k === i ? 22 : 8, background: 'var(--lov-accent)', opacity: k === i ? 1 : 0.45 }} />)}
          </div>
        </>
      )}
    </div>
  );
}

function Finale({ b }: { b: Extract<Block, { type: 'finale' }> }) {
  const [open, setOpen] = useState(false);
  const { fx, seal, corner } = useDesign();
  return (
    <Section>
      <div className="relative rounded-[2rem] p-8 text-center shadow-lift sm:p-12" style={{ background: 'linear-gradient(160deg, var(--lov-paper), var(--lov-bg))' }}>
        <Corners kind={corner} size={48} />
        {!open ? <button className="btn-primary" style={{ background: 'var(--lov-deep)' }} onClick={() => setOpen(true)}>{b.buttonLabel}</button> : (
          <div style={{ animation: 'lov-pop .8s both' }}>
            <WaxSeal kind={seal} className="mx-auto h-20 w-20 drop-shadow-lg" />
            <h2 className="lov-display mt-4 text-3xl sm:text-4xl" style={{ color: 'var(--lov-deep)' }}>{b.title}</h2>
            <FxText fx={fx} text={b.message} className="lov-body mt-4 text-lg leading-8 text-[color:var(--lov-ink)]" />
          </div>
        )}
      </div>
    </Section>
  );
}

function BlockView({ b, exp, media }: { b: Block; exp: Experience; media: MediaMap }) {
  const { fx } = useDesign();
  const duck = useContext(MediaDuckContext);
  switch (b.type) {
    case 'cover': return null; // tratado pela abertura
    case 'letter': return <LetterBlock b={b} />;
    case 'gallery': return <GalleryBlock b={b} exp={exp} media={media} />;
    case 'timeline':
      return (
        <Section heading={b.heading}>
          <ol className="relative space-y-8 border-l-2 pl-6" style={{ borderColor: 'var(--lov-accent)' }}>
            {b.events.map((e, i) => (
              <li key={i} className="relative">
                <span className="absolute -left-[33px] top-1.5 h-4 w-4 rounded-full border-2 bg-white" style={{ borderColor: 'var(--lov-deep)' }} />
                {e.date && <p className="lov-body text-sm font-semibold" style={{ color: 'var(--lov-deep)' }}>{e.date}</p>}
                <h3 className="lov-display text-xl">{e.title}</h3>
                {e.text && <p className="lov-body mt-1 whitespace-pre-line text-[color:var(--lov-ink)]">{e.text}</p>}
                {e.mediaId && <div className="mt-3 max-w-xs"><Frame style={exp.frameStyle}><MediaImg id={e.mediaId} media={media} alt={e.title} /></Frame></div>}
              </li>
            ))}
          </ol>
        </Section>
      );
    case 'video': {
      const m = media[b.mediaId];
      return <Section>{m ? <figure><video src={m.url} controls playsInline preload="metadata" onPlay={duck.suspend} onPause={duck.resume} onEnded={duck.resume} className="w-full rounded-3xl bg-black shadow-lift" />{b.caption && <figcaption className="lov-body mt-2 text-center text-sm">{b.caption}</figcaption>}</figure> : null}</Section>;
    }
    case 'audio': {
      const m = media[b.mediaId];
      return <Section>{m ? <figure className="rounded-3xl bg-white/85 p-5 shadow-soft">{b.caption && <figcaption className="lov-display mb-2 text-center text-lg">{b.caption}</figcaption>}<audio src={m.url} controls preload="metadata" onPlay={duck.suspend} onPause={duck.resume} onEnded={duck.resume} className="w-full" /></figure> : null}</Section>;
    }
    case 'message': return <Section><FxText fx={fx} text={b.text} className={`text-center leading-snug ${MESSAGE_CLASS[b.style]}`} style={{ color: 'var(--lov-deep)' }} /></Section>;
    case 'counter': return <CounterBlock b={b} />;
    case 'secret': return <SecretBlock b={b} />;
    case 'reveal': return <StepsBlock heading={b.heading} steps={b.steps} button="Descobrir" />;
    case 'surprises': return <StepsBlock heading={b.heading} steps={b.steps} button="Começar as surpresas" />;
    case 'finale': return <Finale b={b} />;
    case 'closing': return <Section><p className="lov-script text-center text-2xl text-[color:var(--lov-ink)]">{b.message}</p><p className="lov-body mt-10 text-center text-xs text-[color:var(--lov-ink)]/60">Criado com LOVORIA</p></Section>;
  }
}

function Opening({ cover, exp, media, onOpen, onGesture }: { cover: Cover | undefined; exp: Experience; media: MediaMap; onOpen: () => void; onGesture: () => void }) {
  const [open, setOpen] = useState(false);
  const { seal } = useDesign();
  // O clique é o "gesto do utilizador" que os browsers exigem para tocar som: a música arranca aqui.
  const go = () => { onGesture(); setOpen(true); setTimeout(onOpen, exp.opening === 'fade' ? 200 : 1500); };
  const title = cover?.title ?? exp.title;
  const label = cover?.buttonLabel ?? 'Abrir presente';
  const photo = cover?.mediaId ? media[cover.mediaId] : undefined;
  const head = (
    <div className="max-w-xl text-center">
      {photo && <div className="mx-auto mb-6 h-28 w-28 overflow-hidden rounded-full border-4 border-white shadow-lift"><img src={photo.url} alt="" className="h-full w-full object-cover" /></div>}
      <h1 className="lov-display text-4xl sm:text-5xl" style={{ color: 'var(--lov-deep)' }}>{title}</h1>
      {cover?.subtitle && <p className="lov-script mt-3 text-xl text-[color:var(--lov-ink)]">{cover.subtitle}</p>}
    </div>
  );
  return (
    <section className="relative flex min-h-[100svh] flex-col items-center justify-center gap-10 px-5 py-16">
      {head}
      {exp.opening === 'envelope' && (
        <button onClick={go} aria-label={label} disabled={open} className={`lov-envelope group relative h-44 w-72 [perspective:900px] ${open ? 'is-open' : ''}`}>
          <span className="absolute inset-0 rounded-xl shadow-lift" style={{ background: 'var(--lov-accent)' }} />
          <span className="lov-envelope-card absolute inset-x-4 top-3 grid h-32 place-items-center rounded-lg bg-white" style={{ color: 'var(--lov-deep)' }}><HeartMark className="h-9 w-9" /></span>
          <span className="absolute inset-x-0 bottom-0 h-3/5 rounded-b-xl" style={{ background: 'color-mix(in srgb, var(--lov-accent) 80%, white)', clipPath: 'polygon(0 0, 50% 55%, 100% 0, 100% 100%, 0 100%)' }} />
          <span className="lov-envelope-flap absolute inset-x-0 top-0 h-3/5 rounded-t-xl" style={{ background: 'var(--lov-deep)', clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }} />
          <span className="lov-body absolute -bottom-9 left-0 right-0 text-sm font-semibold" style={{ color: 'var(--lov-deep)' }}>{open ? '' : label}</span>
        </button>
      )}
      {exp.opening === 'box' && (
        <button onClick={go} disabled={open} aria-label={label} className="group flex flex-col items-center gap-6">
          <span className={`lov-box ${open ? 'is-open' : ''}`}>
            <span className="lov-box-card absolute inset-x-6 top-4 grid h-32 place-items-center rounded-lg bg-white shadow-soft" style={{ color: 'var(--lov-deep)' }}><HeartMark className="h-9 w-9" /></span>
            <svg viewBox="0 0 224 192" className="absolute inset-0 h-full w-full drop-shadow-xl" aria-hidden="true">
              <rect x="16" y="78" width="192" height="106" rx="8" fill="var(--lov-accent)" />
              <rect x="102" y="78" width="20" height="106" fill="var(--lov-deep)" opacity=".92" />
              <g className="lov-box-lid">
                <rect x="8" y="46" width="208" height="38" rx="8" fill="var(--lov-deep)" />
                <rect x="102" y="46" width="20" height="38" fill="var(--lov-accent)" />
                <path d="M112 46c-10-24-40-26-34-12 5 11 28 12 34 12zM112 46c10-24 40-26 34-12-5 11-28 12-34 12z" fill="none" stroke="var(--lov-accent)" strokeWidth="9" strokeLinecap="round" />
                <circle cx="112" cy="44" r="8" fill="var(--lov-accent)" />
              </g>
            </svg>
          </span>
          <span className="lov-body text-sm font-semibold" style={{ color: 'var(--lov-deep)' }}>{open ? '' : label}</span>
        </button>
      )}
      {exp.opening === 'seal' && (
        <button onClick={go} disabled={open} aria-label={label} className="group flex flex-col items-center gap-3">
          <WaxSeal kind={seal} className={`h-28 w-28 drop-shadow-xl transition duration-700 ${open ? 'scale-150 opacity-0' : 'group-hover:scale-105'}`} />
          <span className="lov-body text-sm font-semibold" style={{ color: 'var(--lov-deep)' }}>{label}</span>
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

export function ExperienceRenderer({ experience, media, contained = false }: { experience: Experience; media: MediaMap; contained?: boolean }) {
  // Defesa em profundidade: mesmo que algo gravado antes tenha emojis/HTML, nunca chega ao ecrã.
  const exp = useMemo(() => sanitizeDeep(experience), [experience]);
  const design = exp.design;
  const [opened, setOpened] = useState(false);
  const [departed, setDeparted] = useState(false);
  const music = useBackgroundMusic({ userUrl: exp.musicMediaId ? media[exp.musicMediaId]?.url : undefined, audio: design?.audio, mood: design?.mood });
  const { reset } = music;
  useDesignFonts(design?.fontPair);

  const cover = exp.blocks.find((b): b is Cover => b.type === 'cover');
  const rest = useMemo(() => exp.blocks.filter((b) => b.type !== 'cover'), [exp.blocks]);
  const fp = getFontPair(design?.fontPair ?? 'playfair-lato');
  const vars = {
    '--lov-bg': exp.palette[0], '--lov-paper': exp.palette[1], '--lov-accent': exp.palette[2], '--lov-deep': exp.palette[3] ?? exp.palette[2], '--lov-ink': '#3A2830',
    '--lov-font-display': fp.display, '--lov-font-script': fp.script, '--lov-font-body': fp.body,
  } as CSSProperties;
  const ctx = useMemo<DesignCtx>(() => design ? { fx: design.textFx, reveal: design.reveal, corner: design.corner, divider: design.divider, seal: design.seal, photo: design.photoStyle } : DEFAULT_DESIGN, [design]);
  const duck = useMemo<MediaDuck>(() => ({ suspend: music.suspendForMedia, resume: music.resumeAfterMedia }), [music.suspendForMedia, music.resumeAfterMedia]);

  useEffect(() => { setOpened(false); setDeparted(false); reset(); }, [exp, reset]);

  return (
    <DesignContext.Provider value={ctx}>
      <MediaDuckContext.Provider value={duck}>
        <div className={`lov-body relative isolate overflow-x-clip ${contained ? 'min-h-[560px]' : 'min-h-[100svh]'}`} style={{ ...vars, fontFamily: 'var(--lov-font-body)', background: `linear-gradient(180deg, ${exp.palette[0]}, ${exp.palette[1]} 60%, ${exp.palette[0]})`, color: '#3A2830' }} lang={exp.language}>
          {design && design.texture !== 'none' && <div className={`lov-tex lov-tex-${design.texture}`} aria-hidden="true" />}
          <Decorations ambient={design?.ambient} legacy={exp.decorations} animation={exp.animation} seed={design ? design.hue * 7 + 13 : 97} />
          {design?.art && <AiArt art={design.art} contained={contained} />}
          <div className="relative z-[1]">
            {!departed ? <Prelude phrase={design?.art?.phrases[0]} seed={design?.dna ?? exp.title} lang={exp.language} onDone={() => setDeparted(true)} /> : !opened ? <Opening cover={cover} exp={exp} media={media} onGesture={music.start} onOpen={() => setOpened(true)} /> : (
              <div style={{ animation: 'lov-rise .9s both' }}>
                {rest.map((b, i) => (
                  <div key={b.id}>
                    {i > 0 && design && b.type !== 'closing' && <SectionDivider kind={design.divider} className="mt-2 opacity-80" />}
                    {i % 2 === 1 && b.type !== 'closing' && <Interlude phrases={design?.art?.phrases.slice(1)} seed={design?.dna ?? exp.title} lang={exp.language} i={i} />}
                    <BlockView b={b} exp={exp} media={media} />
                  </div>
                ))}
                {!contained && <MakeOne lang={exp.language} />}
              </div>
            )}
          </div>
          {opened && (
            <button onClick={music.toggle} aria-pressed={music.playing} aria-label={music.playing ? 'Pausar música' : 'Tocar música'} className="lov-body fixed bottom-4 right-4 z-30 inline-flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold shadow-lift" style={{ color: 'var(--lov-deep)' }}>
              {music.playing ? <NoteIcon className="h-4 w-4" /> : <MutedNoteIcon className="h-4 w-4" />}
              <span className={`lov-eq ${music.playing ? '' : 'is-off'}`} aria-hidden="true"><i /><i /><i /></span>
              {music.playing ? 'Pausar música' : 'Tocar música'}
            </button>
          )}
        </div>
      </MediaDuckContext.Provider>
    </DesignContext.Provider>
  );
}
