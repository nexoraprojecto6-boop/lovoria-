import type { CSSProperties, ReactElement } from 'react';
import type { Corner, Divider, Seal } from '@lovoria/shared';

/**
 * Ornamentos desenhados à mão em SVG. Tudo usa `currentColor`: a cor vem do tema.
 * Não há emojis nem glifos de texto em lado nenhum da experiência.
 */

interface P { className?: string; style?: CSSProperties }

// ---------------------------------------------------------------------------
// Formas das partículas ambiente
// ---------------------------------------------------------------------------
export type ShapeId = 'petal' | 'heart' | 'star' | 'spark' | 'leaf' | 'dot' | 'ring';

const SHAPES: Record<ShapeId, ReactElement> = {
  petal: <path d="M12 2C6.5 7 5 12.5 8 17.2c1.7 2.6 6.3 2.6 8 0C19 12.5 17.5 7 12 2z" fill="currentColor" />,
  heart: <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="currentColor" />,
  star: <path d="M12 2l2.9 6.6 7.1.7-5.4 4.8 1.6 7L12 17.3 5.8 21.1l1.6-7L2 9.3l7.1-.7L12 2z" fill="currentColor" />,
  spark: <path d="M12 1c.7 6.2 4.8 10.3 11 11-6.2.7-10.3 4.8-11 11-.7-6.2-4.8-10.3-11-11 6.2-.7 10.3-4.8 11-11z" fill="currentColor" />,
  leaf: <path d="M4.5 19.5C3.5 11 9 4.5 19.5 4.5c.6 9.6-4.8 15.2-15 15zM5 19l9-9" fill="currentColor" stroke="none" />,
  dot: <circle cx="12" cy="12" r="5" fill="currentColor" />,
  ring: <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.6" />,
};

export function Shape({ id, className, style }: P & { id: ShapeId }) {
  return <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden="true" focusable="false">{SHAPES[id]}</svg>;
}

// ---------------------------------------------------------------------------
// Marcas e ícones
// ---------------------------------------------------------------------------
export const HeartMark = ({ className, style }: P) => <Shape id="heart" className={className} style={style} />;

export const EnvelopeIcon = ({ className, style }: P) => (
  <svg viewBox="0 0 48 36" className={className} style={style} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true" focusable="false">
    <rect x="3" y="4" width="42" height="28" rx="3" />
    <path d="M4 7l20 15L44 7" />
    <path d="M4 31l14-13M44 31L30 18" opacity=".55" />
  </svg>
);

export const NoteIcon = ({ className, style }: P) => (
  <svg viewBox="0 0 24 24" className={className} style={style} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M9 18V5l11-2v13" /><circle cx="6.5" cy="18" r="2.5" fill="currentColor" /><circle cx="17.5" cy="16" r="2.5" fill="currentColor" />
  </svg>
);

export const MutedNoteIcon = ({ className, style }: P) => (
  <svg viewBox="0 0 24 24" className={className} style={style} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M9 18V5l11-2v13" opacity=".5" /><circle cx="6.5" cy="18" r="2.5" opacity=".5" /><circle cx="17.5" cy="16" r="2.5" opacity=".5" /><path d="M3 3l18 18" />
  </svg>
);

// ---------------------------------------------------------------------------
// Cantos (desenhados para o canto superior esquerdo; rodam por CSS)
// ---------------------------------------------------------------------------
const CORNER_ART: Record<Corner, ReactElement> = {
  line: (
    <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M4 70V14a10 10 0 0 1 10-10h56" /><path d="M14 56V22a8 8 0 0 1 8-8h34" opacity=".55" /><circle cx="4" cy="76" r="2.4" fill="currentColor" stroke="none" /><circle cx="76" cy="4" r="2.4" fill="currentColor" stroke="none" />
    </g>
  ),
  flourish: (
    <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M4 74C4 34 34 4 74 4" /><path d="M4 74c0-14 4-22 12-30" opacity=".6" /><path d="M74 4c-14 0-22 4-30 12" opacity=".6" />
      <path d="M18 18c8-1 12 3 12 9-6 0-12-3-12-9z" fill="currentColor" stroke="none" opacity=".8" /><circle cx="6" cy="80" r="2.2" fill="currentColor" stroke="none" /><circle cx="80" cy="6" r="2.2" fill="currentColor" stroke="none" />
    </g>
  ),
  deco: (
    <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="miter">
      <path d="M4 64V4h60" /><path d="M14 54V14h40" opacity=".75" /><path d="M24 44V24h20" opacity=".5" /><path d="M4 4l20 20" opacity=".6" />
    </g>
  ),
  vine: (
    <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M4 78C6 42 24 14 70 6" />
      <g fill="currentColor" stroke="none" opacity=".85">
        <ellipse cx="14" cy="56" rx="7" ry="3.4" transform="rotate(-62 14 56)" /><ellipse cx="22" cy="36" rx="7" ry="3.4" transform="rotate(-40 22 36)" />
        <ellipse cx="38" cy="22" rx="7" ry="3.4" transform="rotate(-24 38 22)" /><ellipse cx="56" cy="12" rx="6" ry="3" transform="rotate(-10 56 12)" />
        <ellipse cx="8" cy="40" rx="6" ry="3" transform="rotate(30 8 40)" /><ellipse cx="30" cy="12" rx="6" ry="3" transform="rotate(50 30 12)" />
      </g>
    </g>
  ),
  dots: (
    <g fill="currentColor">
      {[0, 1, 2, 3, 4].map((i) => <circle key={`a${i}`} cx={6 + i * 11} cy="6" r={i === 0 ? 3 : 2.2 - i * 0.28} opacity={1 - i * 0.16} />)}
      {[1, 2, 3, 4].map((i) => <circle key={`b${i}`} cx="6" cy={6 + i * 11} r={2.2 - i * 0.28} opacity={1 - i * 0.16} />)}
      <circle cx="17" cy="17" r="1.6" opacity=".6" />
    </g>
  ),
};

const ROT = { tl: 0, tr: 90, br: 180, bl: 270 } as const;

/** Quatro cantos ornamentais sobre um contentor `relative`. */
export function Corners({ kind, size = 56, className = '' }: { kind: Corner; size?: number; className?: string }) {
  return (
    <span className={`pointer-events-none absolute inset-0 ${className}`} aria-hidden="true">
      {(Object.keys(ROT) as (keyof typeof ROT)[]).map((pos) => (
        <svg key={pos} viewBox="0 0 84 84" width={size} height={size} className="absolute" focusable="false"
          style={{ color: 'var(--lov-accent)', ...(pos[0] === 't' ? { top: 6 } : { bottom: 6 }), ...(pos[1] === 'l' ? { left: 6 } : { right: 6 }), transform: `rotate(${ROT[pos]}deg)` }}>
          {CORNER_ART[kind]}
        </svg>
      ))}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Divisores
// ---------------------------------------------------------------------------
const DIVIDER_ART: Record<Divider, ReactElement> = {
  wave: <path d="M4 16c14-14 24 14 38 0s24 14 38 0 24 14 38 0 24 14 38 0 24 14 38 0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />,
  dots: (
    <g fill="currentColor">
      <path d="M20 16h72M148 16h72" stroke="currentColor" strokeWidth="1.2" opacity=".5" />
      <circle cx="108" cy="16" r="2.4" /><circle cx="120" cy="16" r="3.4" /><circle cx="132" cy="16" r="2.4" />
    </g>
  ),
  heartline: (
    <g>
      <path d="M12 16h92M136 16h92" stroke="currentColor" strokeWidth="1.3" opacity=".55" />
      <path transform="translate(108 5) scale(.95)" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="currentColor" />
    </g>
  ),
  diamond: (
    <g>
      <path d="M12 16h96M132 16h96" stroke="currentColor" strokeWidth="1.3" opacity=".55" />
      <path d="M120 6l8 10-8 10-8-10z" fill="currentColor" /><path d="M104 16l4-4 4 4-4 4zM128 16l4-4 4 4-4 4z" fill="currentColor" opacity=".55" />
    </g>
  ),
  sprig: (
    <g fill="currentColor">
      <path d="M12 16h84M144 16h84" stroke="currentColor" strokeWidth="1.2" opacity=".5" />
      <path d="M96 16c10 0 16-6 24-6s14 6 24 6" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <ellipse cx="106" cy="11" rx="6" ry="2.6" transform="rotate(-25 106 11)" /><ellipse cx="134" cy="11" rx="6" ry="2.6" transform="rotate(25 134 11)" />
      <ellipse cx="114" cy="20" rx="5" ry="2.2" transform="rotate(20 114 20)" opacity=".7" /><ellipse cx="126" cy="20" rx="5" ry="2.2" transform="rotate(-20 126 20)" opacity=".7" />
      <circle cx="120" cy="9" r="2.6" />
    </g>
  ),
};

export function SectionDivider({ kind, className = '' }: { kind: Divider; className?: string }) {
  return (
    <svg viewBox="0 0 240 32" className={`mx-auto block h-7 w-56 max-w-[70%] ${className}`} style={{ color: 'var(--lov-accent)' }} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">
      {DIVIDER_ART[kind]}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Selos
// ---------------------------------------------------------------------------
function scallop(cx: number, cy: number, r: number, n: number, amp: number): string {
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 0.5) / n) * Math.PI * 2, a2 = ((i + 1) / n) * Math.PI * 2;
    const p = (a: number, rad: number) => `${(cx + Math.cos(a) * rad).toFixed(2)} ${(cy + Math.sin(a) * rad).toFixed(2)}`;
    if (i === 0) pts.push(`M${p(a0, r)}`);
    pts.push(`Q${p(a1, r + amp)} ${p(a2, r)}`);
  }
  return `${pts.join(' ')}Z`;
}
const SCALLOP = scallop(50, 50, 40, 14, 9);

export function WaxSeal({ kind, className = '', style }: { kind: Seal; className?: string; style?: CSSProperties }) {
  const heart = 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';
  return (
    <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`lov-wax-${kind}`} cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#fff" stopOpacity=".38" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".28" /></radialGradient>
      </defs>
      {kind === 'wax-round' && <><path d="M50 7c24 0 43 16 43 40 0 26-17 46-43 46S7 73 7 47C7 22 26 7 50 7z" fill="var(--lov-deep)" /><circle cx="50" cy="50" r="30" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="2" /></>}
      {kind === 'wax-scallop' && <><path d={SCALLOP} fill="var(--lov-deep)" /><circle cx="50" cy="50" r="27" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="2" /></>}
      {kind === 'stamp-ring' && <><circle cx="50" cy="50" r="42" fill="var(--lov-deep)" /><circle cx="50" cy="50" r="34" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.6" strokeDasharray="2 4" /><circle cx="50" cy="50" r="28" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="1.2" /></>}
      <path d={heart} transform="translate(32 32) scale(1.5)" fill="#fff" fillOpacity=".9" />
      <circle cx="50" cy="50" r="46" fill={`url(#lov-wax-${kind})`} />
    </svg>
  );
}
