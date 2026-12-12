import type { Metadata } from 'next';
import { SiteShell } from '@/components/SiteShell';
export const metadata: Metadata = { title: 'Privacidade' };

export default function Privacy() {
  return (
    <SiteShell>
      <article className="container-page max-w-3xl space-y-5 py-14 leading-relaxed">
        <h1 className="text-4xl">Privacidade e ficheiros pessoais</h1>
        <p className="text-sm text-ink-soft">Texto-base para adaptar com apoio jurídico antes do lançamento comercial.</p>
        <h2 className="text-2xl">O que guardamos</h2>
        <p>Dados da conta (nome, email), os conteúdos que envia para criar um presente (fotografias, vídeos, áudios e textos) e registos técnicos mínimos. Palavras-passe são guardadas apenas sob a forma de hash.</p>
        <h2 className="text-2xl">Inteligência artificial</h2>
        <p>Fotografias, vídeos e áudios nunca são enviados a fornecedores de IA. O texto só é enviado a um fornecedor externo se der o seu consentimento explícito, pedido a pedido. Os registos de utilização guardam apenas metadados, nunca o conteúdo.</p>
        <h2 className="text-2xl">Privacidade dos presentes</h2>
        <p>Cada presente tem um endereço longo e aleatório, não é listado publicamente e pede aos motores de pesquisa que não o indexem. Quem tiver o link pode abri-lo; partilhe-o com cuidado. Pode despublicar ou eliminar o presente a qualquer momento; os ficheiros são apagados com o projeto.</p>
        <h2 className="text-2xl">Denúncias</h2>
        <p>Quem receber um presente pode denunciar conteúdo abusivo ou que viole a privacidade. A equipa analisa e pode remover o presente.</p>
      </article>
    </SiteShell>
  );
}
