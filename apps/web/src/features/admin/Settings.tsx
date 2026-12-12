'use client';
import { useEffect, useState } from 'react';
import type { AdminSettings } from '@lovoria/shared';
import { api } from '@/lib/api';
import { errMsg } from '@/lib/utils';
import { ErrorBox, Field, Skeleton } from '@/components/ui/misc';
import { useToast } from '@/components/ui/Toast';
import { useApi } from './hooks';

type S = Required<AdminSettings>;

export function Settings() {
  const { data, error } = useApi<{ settings: S }>('/admin/settings'); const toast = useToast(); const [s, setS] = useState<S | null>(null);
  useEffect(() => { if (data) setS(data.settings); }, [data]);
  if (error) return <ErrorBox message={error} />;
  if (!s) return <Skeleton className="h-60" />;
  const num = (k: keyof S) => (e: React.ChangeEvent<HTMLInputElement>) => setS({ ...s, [k]: Number(e.target.value) });
  return (
    <form className="card max-w-2xl space-y-5" onSubmit={async (e) => { e.preventDefault(); try { const r = await api<{ settings: S }>('/admin/settings', { method: 'PUT', body: s }); setS(r.settings); toast('success', 'Configurações guardadas.'); } catch (err) { toast('error', errMsg(err)); } }}>
      <h2 className="text-2xl">Configurações da plataforma</h2>
      <div className="grid gap-4 sm:grid-cols-2"><Field label="Nome da plataforma"><input className="input" value={s.platformName} onChange={(e) => setS({ ...s, platformName: e.target.value })} /></Field>
        <Field label="Moeda"><input className="input" value={s.currency} onChange={(e) => setS({ ...s, currency: e.target.value })} /></Field></div>
      <Field label="URL do logotipo" hint="Opcional."><input className="input" value={s.logoUrl} onChange={(e) => setS({ ...s, logoUrl: e.target.value })} /></Field>
      <fieldset className="space-y-3"><legend className="font-sans text-base font-semibold">Limites de upload (MB)</legend><div className="grid gap-4 sm:grid-cols-3">
        <Field label="Imagens"><input className="input" type="number" min={1} value={s.uploadMaxImageMb} onChange={num('uploadMaxImageMb')} /></Field><Field label="Vídeos"><input className="input" type="number" min={1} value={s.uploadMaxVideoMb} onChange={num('uploadMaxVideoMb')} /></Field><Field label="Áudios"><input className="input" type="number" min={1} value={s.uploadMaxAudioMb} onChange={num('uploadMaxAudioMb')} /></Field></div>
        <p className="hint">O limite de tamanho do servidor é definido no arranque; reinicie a API para aplicar aumentos acima do valor anterior.</p></fieldset>
      <Field label="Expiração por omissão dos presentes (dias)"><input className="input max-w-[12rem]" type="number" min={1} value={s.giftExpiryDays} onChange={num('giftExpiryDays')} /></Field>
      <fieldset className="space-y-3"><legend className="font-sans text-base font-semibold">Inteligência artificial</legend>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-rose-deep" checked={s.aiEnabled} onChange={(e) => setS({ ...s, aiEnabled: e.target.checked })} />IA externa ativada (se desativada, só o compositor local)</label>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Fornecedor"><select className="input" value={s.aiProvider} onChange={(e) => setS({ ...s, aiProvider: e.target.value as S['aiProvider'] })}><option value="gemini">Google Gemini</option><option value="groq">Groq</option><option value="openrouter">OpenRouter</option></select></Field>
          <Field label="Pedidos por hora e por utilizador"><input className="input" type="number" min={1} value={s.aiRateLimitPerHour} onChange={num('aiRateLimitPerHour')} /></Field></div>
        <p className="hint">As chaves e o modo demonstração (AI_DEMO_MODE) definem-se nas variáveis de ambiente do servidor, nunca aqui.</p></fieldset>
      <p className="hint">O armazenamento (local ou S3/R2) é configurado por variáveis de ambiente: STORAGE_DRIVER e S3_*.</p>
      <button className="btn-primary">Guardar configurações</button>
    </form>
  );
}
