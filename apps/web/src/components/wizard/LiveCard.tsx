'use client';
import { HeartMark } from '@/components/experience/ornaments';
import { Decorations } from '@/components/experience/Decorations';
import type { LiveData } from '@/features/wizard/types';
import '@/styles/app-fx.css';

const OPEN_LABEL: Record<string, string> = { envelope: 'Carta', box: 'Caixa de presente', seal: 'Selo de cera', curtain: 'Cortina', fade: 'Entrada suave' };

/** Cartão que se constrói à medida que o cliente escreve: dá vida ao passo a passo. */
export function LiveCard({ d, palette }: { d: LiveData; palette: string[] }) {
  const [bg, paper, accent, deep] = [palette[0] ?? '#F8E8ED', palette[1] ?? '#fff', palette[2] ?? '#D88AA5', palette[3] ?? '#B9486E'];
  const date = d.date ? new Date(`${d.date}T00:00:00`).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  return (
    <div className="relative isolate overflow-hidden rounded-[2rem] p-6 shadow-lift sm:p-8" style={{ background: `linear-gradient(160deg, ${bg}, ${paper})`, ['--lov-accent' as string]: accent, ['--lov-deep' as string]: deep }} aria-label="Pré-visualização do cartão">
      <Decorations ambient="hearts" animation="gentle" seed={7} />
      <div className="relative z-[1] flex min-h-[260px] flex-col items-center justify-center gap-3 text-center">
        <HeartMark className="lov-float h-9 w-9" style={{ color: accent }} />
        <p className="text-xs uppercase tracking-[0.25em]" style={{ color: deep }}>{d.occasion || 'Um presente especial'}</p>
        <p className="text-sm text-ink-soft">Para</p>
        <h3 key={d.receiver} className="lov-pop-in font-display text-4xl sm:text-5xl" style={{ color: deep }}>{d.receiver || '…'}</h3>
        {d.relation && <span key={d.relation} className="lov-pop-in rounded-full px-3 py-1 text-xs font-semibold" style={{ background: accent, color: '#fff' }}>{d.relation}</span>}
        {d.giver && <p className="text-sm text-ink-soft">com carinho, <strong style={{ color: deep }}>{d.giver}</strong></p>}
        {date && <p className="lov-pop-in text-sm" style={{ color: deep }}>{date}</p>}
        {d.opening && <p className="mt-2 text-xs text-ink-soft">Abertura: {OPEN_LABEL[d.opening] ?? d.opening}</p>}
      </div>
    </div>
  );
}
