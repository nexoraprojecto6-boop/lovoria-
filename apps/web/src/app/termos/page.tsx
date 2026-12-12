import type { Metadata } from 'next';
import { SiteShell } from '@/components/SiteShell';
export const metadata: Metadata = { title: 'Termos de utilização' };

export default function Terms() {
  return (
    <SiteShell>
      <article className="container-page max-w-3xl space-y-5 py-14 leading-relaxed">
        <h1 className="text-4xl">Termos de utilização</h1>
        <p className="text-sm text-ink-soft">Texto-base para adaptar com apoio jurídico antes do lançamento comercial.</p>
        <p>Ao criar presentes na LOVORIA, declara ter o direito de usar as fotografias, vídeos, áudios e textos que envia e, quando aplicável, o consentimento das pessoas retratadas.</p>
        <p>É proibido enviar conteúdo ilegal, que viole direitos de terceiros ou que assedie, ameace ou exponha outra pessoa. Presentes denunciados podem ser removidos.</p>
        <p>Os pagamentos só se consideram concluídos após confirmação. Os presentes expiram segundo a política em vigor e podem ser eliminados por si a qualquer momento.</p>
      </article>
    </SiteShell>
  );
}
