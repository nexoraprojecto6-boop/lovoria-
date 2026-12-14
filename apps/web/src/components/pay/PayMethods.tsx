'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';

export interface PayMethodsData { multicaixa: { entity: string; reference: string; fee: string }; kwik: { iban: string; beneficiary: string } }

/** Agrupa "950716316" em "950 716 316". */
const group3 = (s: string) => s.replace(/\D/g, '').replace(/(\d{3})(?=\d)/g, '$1 ').trim();
/** Mostra o IBAN como no ecrã do KWiK: sem espaços. */

function useCopy() {
  const toast = useToast();
  return async (text: string, label: string) => {
    try { await navigator.clipboard.writeText(text); toast('success', `${label} copiado.`); } catch { toast('error', 'Não foi possível copiar. Selecione e copie manualmente.'); }
  };
}

const FONT = { fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, system-ui, sans-serif' } as const;
const LINK = 'text-[17px] font-normal text-[#3B7BDC] active:opacity-60 hover:underline';

/** Réplica fiel dos cartões de pagamento: KWiK (IBAN) e Multicaixa Express (entidade + referência). */
export function PayMethods({ data }: { data?: PayMethodsData | null }) {
  const copy = useCopy();
  const [d, setD] = useState<PayMethodsData | null>(data ?? null);
  useEffect(() => { if (!data) api<PayMethodsData>('/payments/methods').then(setD).catch(() => undefined); }, [data]);
  if (!d) return <div className="h-64 animate-pulse rounded-[18px] bg-blush" aria-hidden="true" />;

  return (
    <div className="space-y-3.5 rounded-[22px] bg-[#F6F6F6] p-3.5" style={FONT}>
      {/* KWiK */}
      <section className="relative overflow-hidden rounded-[18px] border px-5 py-5" style={{ background: '#ECECF8', borderColor: '#D5D0EE' }} aria-label="Pagamento por KWiK">
        <span className="absolute -right-[34px] top-[15px] w-[120px] rotate-45 bg-[#C8372D] py-[3px] text-center text-[11px] font-extrabold tracking-wider text-white shadow-sm" aria-hidden="true">HOT</span>
        <div className="flex items-center gap-4 pr-6">
          <img src="/pay/kwik.png" alt="KWiK" width={96} height={34} className="w-[88px] shrink-0 mix-blend-multiply sm:w-[104px]" />
          <div className="min-w-0">
            <p className="text-[18px] font-extrabold leading-[1.2] text-[#111113] sm:text-[20px]">Transferir para o seguinte IBAN para recarregar através do KWiK</p>
            <p className="mt-2 break-all text-[17px] font-semibold tracking-wide text-[#1c1c1e] sm:text-[19px]" data-testid="kwik-iban">{d.kwik.iban}</p>
            <button type="button" className={`mt-1 ${LINK}`} onClick={() => void copy(d.kwik.iban, 'IBAN')}>Cópia</button>
          </div>
        </div>
      </section>

      {/* Multicaixa Express */}
      <section className="flex items-center gap-4 rounded-[18px] bg-white px-5 py-5" aria-label="Pagamento por Multicaixa Express">
        <img src="/pay/multicaixa.png" alt="Multicaixa" width={96} height={90} className="w-[84px] shrink-0 sm:w-[96px]" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-3 text-[19px] font-bold text-[#2a2a2c] sm:text-[21px]">Reference ID: <span className="font-normal text-[#6C6C6C]" data-testid="mc-ref">{group3(d.multicaixa.reference)}</span>
            <button type="button" className={LINK} onClick={() => void copy(d.multicaixa.reference, 'Referência')}>Cópia</button></p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-3 text-[19px] font-bold text-[#2a2a2c] sm:text-[21px]">Entity ID: <span className="font-normal text-[#6C6C6C]" data-testid="mc-entity">{d.multicaixa.entity}</span>
            <button type="button" className={LINK} onClick={() => void copy(d.multicaixa.entity, 'Entidade')}>Cópia</button></p>
          <p className="mt-3 text-[13px] leading-snug text-[#9a9a9f] sm:text-[14px]">{d.multicaixa.fee}</p>
        </div>
      </section>
    </div>
  );
}
