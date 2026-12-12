'use client';
import { useMemo } from 'react';
import { experienceSchema, type Decoration } from '@lovoria/shared';
import { ExperienceRenderer } from '@/components/experience/ExperienceRenderer';

/** Pré-visualização do modelo com conteúdo fictício (claramente de exemplo). */
export function TemplatePreview({ name, palette, decorations }: { name: string; palette: string[]; decorations: string[] }) {
  const exp = useMemo(() => experienceSchema.parse({
    title: name, palette: palette.length >= 3 ? palette : ['#F8E8ED', '#FFFFFF', '#D88AA5'], decorations: decorations as Decoration[], opening: 'envelope',
    blocks: [
      { id: 'c', type: 'cover', title: name, subtitle: 'Pré-visualização com texto de exemplo' },
      { id: 'm', type: 'message', text: 'Aqui aparecerão as suas palavras.', style: 'serif' },
      { id: 'l', type: 'letter', heading: 'Uma carta', body: 'Querido(a) …\n\nEste é um exemplo. A sua carta, escrita por si, ficará aqui.', signature: 'Com carinho', animated: true },
      { id: 'x', type: 'closing', message: 'Fim da pré-visualização.' },
    ],
  }), [name, palette, decorations]);
  return (
    <div>
      <div className="overflow-hidden rounded-xl3 border border-rose-soft/50 shadow-lift"><div className="max-h-[640px] overflow-y-auto"><ExperienceRenderer experience={exp} media={{}} contained /></div></div>
      <p className="mt-3 text-center text-sm text-ink-soft">Exemplo interativo. Toque para abrir.</p>
    </div>
  );
}
