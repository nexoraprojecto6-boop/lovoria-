'use client';
import Link from 'next/link';
import { useState } from 'react';

type Lang = 'pt' | 'en' | 'es' | 'fr';
const T = {
  pt: { go: 'Embarcar nas memórias', make: 'Fazer um presente também', to: 'Destino: as nossas memórias', hi: ['Há lugares que são pessoas.', 'Uma viagem feita só para ti.', 'Algumas lembranças nunca envelhecem.', 'Respira fundo: vamos voltar atrás.'], mid: ['Próxima paragem: saudade', 'Lembras-te deste sentimento?', 'Guardado com carinho', 'O tempo passa, isto fica', 'Mais uma página da viagem'] },
  en: { go: 'Board the memories', make: 'Make a gift too', to: 'Destination: our memories', hi: ['Some places are people.', 'A journey made just for you.', 'Some memories never age.', 'Breathe in: we are going back.'], mid: ['Next stop: nostalgia', 'Remember this feeling?', 'Kept with care', 'Time passes, this stays', 'One more page of the trip'] },
  es: { go: 'Embarcar en los recuerdos', make: 'Hacer un regalo también', to: 'Destino: nuestros recuerdos', hi: ['Hay lugares que son personas.', 'Un viaje hecho para ti.', 'Algunos recuerdos no envejecen.', 'Respira: vamos a volver atrás.'], mid: ['Próxima parada: nostalgia', '¿Recuerdas esta sensación?', 'Guardado con cariño', 'El tiempo pasa, esto queda', 'Otra página del viaje'] },
  fr: { go: 'Embarquer', make: 'Créer aussi un cadeau', to: 'Destination : nos souvenirs', hi: ['Certains lieux sont des personnes.', 'Un voyage rien que pour toi.', 'Certains souvenirs ne vieillissent pas.', 'Respire : on retourne en arrière.'], mid: ['Prochain arrêt : nostalgie', 'Tu te souviens ?', 'Gardé avec tendresse', 'Le temps passe, ceci reste', 'Une page de plus'] },
};
const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
const SCENES = ['postal', 'ticket', 'film', 'sky'] as const;

const Plane = () => <svg viewBox="0 0 24 24" width="34" height="34" fill="currentColor" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.500-1 3.500 1v-1.500L13 19v-5.500z" /></svg>;
const Heart = () => <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z" /></svg>;

export interface Art { corners: string[]; particle?: string; motion: string; phrases: string[] }

/** Ilustrações do Gemini nos cantos e partículas em movimento. */
export function AiArt({ art, contained }: { art: Art; contained: boolean }) {
  return (
    <div className={`jr-art ${contained ? 'absolute' : 'fixed'}`} aria-hidden="true">
      <style>{CSS}</style>
      {art.corners.map((src, i) => <img key={i} src={src} alt="" className={`jr-corner jr-c${i}`} />)}
      {art.particle && Array.from({ length: 10 }, (_, i) => <img key={`p${i}`} src={art.particle} alt="" className={`jr-p jr-${art.motion}`} style={{ left: `${(i * 37 + 5) % 95}%`, top: `${(i * 53 + 8) % 90}%`, animationDelay: `${-i * 1.3}s` }} />)}
    </div>
  );
}

const CSS = `
.jr-art{inset:0;pointer-events:none;z-index:2;overflow:hidden}
.jr-corner{position:absolute;width:clamp(80px,22vw,200px);animation:jr-sway 7s ease-in-out infinite}
.jr-c0{top:0;left:0}.jr-c1{top:0;right:0}.jr-c2{bottom:0;left:0}.jr-c3{bottom:3.5rem;right:0}
.jr-p{position:absolute;width:22px;opacity:.75}
.jr-float{animation:jr-float 6s ease-in-out infinite}.jr-twinkle{animation:jr-twinkle 3s ease-in-out infinite}.jr-sway{animation:jr-sway 5s ease-in-out infinite}.jr-fall{animation:jr-fall 12s linear infinite}
@keyframes jr-float{50%{transform:translateY(-28px)}}
@keyframes jr-twinkle{50%{opacity:.15;transform:scale(.5)}}
@keyframes jr-sway{50%{transform:rotate(5deg) scale(1.05)}}
@keyframes jr-fall{from{transform:translateY(-100vh)}to{transform:translateY(100vh) rotate(180deg)}}
@media (prefers-reduced-motion:reduce){.jr-art img{animation:none!important}}
.jr{position:relative;min-height:80svh;display:grid;place-items:center;padding:2rem 1rem;text-align:center;overflow:hidden;color:var(--lov-deep)}
.jr-card{position:relative;width:min(22rem,92%);padding:2.5rem 1.5rem;background:var(--lov-paper);box-shadow:0 24px 60px #0003;animation:jr-in 1.2s cubic-bezier(.2,.8,.2,1) both}
.jr-postal{border:10px solid transparent;border-image:repeating-linear-gradient(45deg,var(--lov-accent) 0 12px,#fff 12px 24px,var(--lov-deep) 24px 36px,#fff 36px 48px) 10;rotate:-2deg}
.jr-ticket{border-radius:18px;border-top:14px solid var(--lov-deep);border-bottom:4px dashed var(--lov-accent)}
.jr-film{border-block:18px dashed #2b2022;filter:sepia(.35)}
.jr-sky{border-radius:999px 999px 16px 16px;background:linear-gradient(#1d1b3a,#5b3a5e);color:#fff}
.jr-fly{position:absolute;top:14%;left:-3rem;rotate:90deg;animation:jr-fly 7s linear infinite}
.jr-rise{position:absolute;bottom:-2rem;color:var(--lov-accent);animation:jr-up 9s ease-in infinite}
.jr-stamp{display:inline-grid;place-items:center;gap:.4rem;margin:1.5rem auto;padding:1rem 1.4rem;border:3px double currentColor;border-radius:14px;rotate:-4deg;animation:jr-in 1s both;animation-timeline:view();animation-range:entry 0% cover 30%}
@keyframes jr-in{from{opacity:0;transform:translateY(40px) scale(.9) rotate(4deg)}to{opacity:1;transform:none}}
@keyframes jr-fly{to{left:110%;top:4%}}
@keyframes jr-up{to{transform:translateY(-90svh) rotate(40deg);opacity:0}}
@media (prefers-reduced-motion:reduce){.jr-card,.jr-stamp,.jr-fly,.jr-rise{animation:none}.jr-fly,.jr-rise{display:none}}
`;

export function Prelude({ seed, lang, onDone, phrase }: { phrase?: string; seed: string; lang: Lang; onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const t = T[lang] ?? T.pt;
  const h = hash(seed);
  const scene = SCENES[h % SCENES.length]!;
  return (
    <div className="jr" style={{ opacity: leaving ? 0 : 1, transform: leaving ? 'scale(1.15)' : 'none', transition: '.8s' }}>
      <style>{CSS}</style>
      <span className="jr-fly" aria-hidden="true"><Plane /></span>
      {[12, 30, 68, 86].map((x, i) => <span key={x} className="jr-rise" style={{ left: `${x}%`, animationDelay: `${i * 1.7}s` }}><Heart /></span>)}
      <div className={`jr-card jr-${scene}`}>
        <p className="text-xs uppercase tracking-[.3em] opacity-70">{t.to}</p>
        <p className="lov-script my-6 text-3xl leading-snug">{phrase ?? t.hi[(h >>> 3) % t.hi.length]}</p>
        <button className="btn-primary" style={{ background: 'var(--lov-deep)', border: '1px solid #fff6' }} disabled={leaving} onClick={() => { setLeaving(true); setTimeout(onDone, 800); }}>{t.go}</button>
      </div>
    </div>
  );
}

export function Interlude({ seed, lang, i, phrases }: { phrases?: string[]; seed: string; lang: Lang; i: number }) {
  const t = T[lang] ?? T.pt;
  const n = hash(seed) + i;
  return (
    <div className="text-center" style={{ color: 'var(--lov-deep)' }}>
      <div className="jr-stamp">{n % 2 ? <Plane /> : <Heart />}<span className="lov-script text-xl">{phrases?.length ? phrases[(i >> 1) % phrases.length] : t.mid[n % t.mid.length]}</span></div>
    </div>
  );
}

export function MakeOne({ lang }: { lang: Lang }) {
  return (
    <div className="px-4 pb-24 pt-6 text-center">
      <Link href="/create" className="btn-primary text-lg shadow-lift" style={{ background: 'var(--lov-deep)' }}>{(T[lang] ?? T.pt).make}</Link>
    </div>
  );
}
