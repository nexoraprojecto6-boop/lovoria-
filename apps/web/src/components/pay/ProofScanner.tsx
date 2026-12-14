'use client';

/**
 * Comprovativo com efeito de leitura: vidro translúcido + laser vermelho a varrer a imagem.
 * Fica a varrer enquanto o administrador não confirmar; ao confirmar, o laser pára e aparece o visto.
 */
export function ProofScanner({ src, state }: { src: string; state: 'scanning' | 'confirmed' | 'idle' }) {
  const scanning = state === 'scanning';
  return (
    <div className={`relative mx-auto w-full max-w-sm overflow-hidden rounded-3xl bg-black/5 shadow-lift ${scanning ? '' : 'lov-scan-stop'}`}>
      <img src={src} alt="Comprovativo de pagamento enviado" className="block max-h-[420px] w-full object-contain" />
      {state !== 'idle' && (
        <>
          <div className={`pointer-events-none absolute inset-0 ${scanning ? 'lov-glass' : ''}`} aria-hidden="true" />
          {scanning && <div className="lov-scan-grid pointer-events-none absolute inset-0" aria-hidden="true" />}
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <i className="lov-bracket tl" /><i className="lov-bracket tr" /><i className="lov-bracket bl" /><i className="lov-bracket br" />
            <div className="lov-laser" />
          </div>
          <div className="lov-glass absolute inset-x-4 bottom-4 flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold text-white [text-shadow:0_1px_6px_rgb(0_0_0/.55)]" role="status">
            {scanning ? (<><span className="lov-rec-dot inline-block h-2.5 w-2.5 rounded-full bg-[#ff3b3b]" />A verificar o comprovativo…</>) : (
              <><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="#7CF2A8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path className="lov-check-draw" d="M5 12.5l4.5 4.5L19 7.5" /></svg>Pagamento confirmado</>
            )}
          </div>
        </>
      )}
    </div>
  );
}
