'use client';
import type { ReactNode } from 'react';

/** Página de um passo: título, texto de apoio, conteúdo e botões. A animação de entrada vem do Wizard. */
export function StepShell({ title, subtitle, children, onBack, onNext, nextLabel = 'Continuar', busy = false, nextDisabled = false }: {
  title: string; subtitle?: string; children: ReactNode; onBack?: () => void; onNext?: () => void; nextLabel?: string; busy?: boolean; nextDisabled?: boolean;
}) {
  return (
    <section className="card space-y-6">
      <header><h2 className="text-2xl sm:text-3xl">{title}</h2>{subtitle && <p className="mt-1 text-ink-soft">{subtitle}</p>}</header>
      {children}
      {(onBack || onNext) && (
        <footer className="flex items-center justify-between gap-3 pt-2">
          {onBack ? <button type="button" className="btn-ghost" onClick={onBack}>Voltar</button> : <span />}
          {onNext && <button type="button" className="btn-primary min-w-[160px]" onClick={onNext} disabled={busy || nextDisabled}>{busy ? 'A guardar…' : nextLabel}</button>}
        </footer>
      )}
    </section>
  );
}

export function Chip({ active, onClick, children, lock, disabled }: { active: boolean; onClick: () => void; children: ReactNode; lock?: string; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={active} className={`rounded-full border px-4 py-2 text-sm transition active:scale-95 ${active ? 'border-rose-deep bg-rose-deep text-white' : 'border-rose-soft bg-white hover:bg-blush'} disabled:opacity-50`}>
      {children}{lock && <span className={`ml-2 text-xs ${active ? 'text-white/80' : 'text-gold'}`}>{lock}</span>}
    </button>
  );
}
