'use client';
import { useState } from 'react';
import { HeartMark } from '@/components/experience/ornaments';

/** Cena ilustrada por categoria (plano B quando a imagem da internet não carrega). */
function Scene({ category, accent, deep }: { category: string; accent: string; deep: string }) {
  const common = { fill: 'none', stroke: deep, strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <svg viewBox="0 0 320 180" className="absolute inset-0 h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {category === 'birthday-memories' && <g {...common}>{[[70, 60, accent], [120, 45, deep], [170, 62, accent], [230, 48, deep]].map(([x, y, c], i) => <g key={i}><ellipse cx={x as number} cy={y as number} rx="20" ry="26" fill={c as string} fillOpacity=".7" /><path d={`M${x} ${(y as number) + 26}q-6 30 4 54`} /></g>)}<rect x="130" y="120" width="60" height="40" rx="6" fill="#fff" /><path d="M130 136h60M160 120v-14M160 106c-5-6 0-10 0-10s5 4 0 10z" /></g>}
      {category === 'our-memories' && <g {...common}><rect x="60" y="40" width="80" height="96" rx="4" fill="#fff" transform="rotate(-8 100 88)" /><rect x="70" y="50" width="60" height="62" fill={accent} fillOpacity=".5" stroke="none" transform="rotate(-8 100 88)" /><rect x="170" y="34" width="84" height="100" rx="4" fill="#fff" transform="rotate(6 212 84)" /><rect x="180" y="44" width="64" height="66" fill={deep} fillOpacity=".25" stroke="none" transform="rotate(6 212 84)" /></g>}
      {category === 'secret-surprises' && <g {...common}><rect x="80" y="56" width="160" height="96" rx="8" fill="#fff" /><path d="M82 60l78 56 78-56" /><circle cx="160" cy="116" r="15" fill={deep} stroke="none" /><path d="M160 123c-6-4-7-7-5-9 2-2 4-1 5 1 1-2 3-3 5-1 2 2 1 5-5 9z" fill="#fff" stroke="none" /></g>}
      {category === 'family-friendship' && <g {...common}>{[[110, 96], [160, 80], [210, 96]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y! - 18} r="14" fill="#fff" /><path d={`M${x! - 22} ${y! + 40}q0-38 22-38t22 38z`} fill={i === 1 ? accent : '#fff'} fillOpacity={i === 1 ? 0.7 : 1} /></g>)}</g>}
      {(category === 'apology' || category === 'special-moments') && <g {...common}><path d="M96 120c20-30 40-34 64-14 24-20 44-16 64 14" fill="#fff" /><path d="M160 106c-24-18-14-40 0-26 14-14 24 8 0 26z" fill={accent} /></g>}
      {category === 'love-romance' && <g {...common}><path d="M160 130c-46-28-56-62-30-76 14-7 26 0 30 10 4-10 16-17 30-10 26 14 16 48-30 76z" fill={accent} fillOpacity=".75" /></g>}
    </svg>
  );
}

/**
 * Capa de um modelo: imagem da internet com leitura suave; se falhar mostra uma cena ilustrada com as cores do modelo.
 * `referrerPolicy` evita enviar o endereço do site às imagens externas.
 */
export function TemplateCover({ src, palette, category, name, className = 'h-44' }: { src?: string | null; palette: string[]; category: string; name: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [bg, paper, accent, deep] = [palette[0] ?? '#F8E8ED', palette[1] ?? '#fff', palette[2] ?? '#D88AA5', palette[3] ?? '#B9486E'];
  const show = !!src && !failed;
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: `linear-gradient(160deg, ${bg}, ${paper})` }}>
      {!show && <Scene category={category} accent={accent} deep={deep} />}
      {show && <img src={src!} alt={`Imagem de demonstração: ${name}`} loading="lazy" decoding="async" referrerPolicy="no-referrer" onLoad={() => setLoaded(true)} onError={() => setFailed(true)}
        className={`absolute inset-0 h-full w-full object-cover transition duration-700 ${loaded ? 'scale-100 opacity-100' : 'scale-105 opacity-0'}`} />}
      <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, transparent 45%, ${deep}66)` }} aria-hidden="true" />
      <HeartMark className="absolute bottom-3 right-4 h-6 w-6 text-white drop-shadow" />
    </div>
  );
}
