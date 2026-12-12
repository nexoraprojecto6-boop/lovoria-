const ITEMS: [string, string][] = [
  ['A pessoa precisa de criar conta para ver o presente?', 'Não. Basta abrir o link que lhe enviar. Só quem cria o presente precisa de conta.'],
  ['Qualquer pessoa pode encontrar o meu presente?', 'Os presentes não aparecem em listagens públicas nem em motores de pesquisa. Quem tiver o link consegue abri-lo, por isso partilhe-o apenas com quem quer. No plano Exclusivo pode ainda proteger o presente com um código.'],
  ['A inteligência artificial vê as minhas fotografias?', 'Não. As fotografias, vídeos e áudios nunca são enviados a serviços de IA. A IA só trabalha com texto, e apenas se der o seu consentimento explícito. Sem consentimento, usamos regras locais.'],
  ['A IA inventa memórias?', 'Não. É instruída a usar apenas o que escreveu. Onde faltar informação, deixa espaços para preencher com as suas palavras.'],
  ['Como pago?', 'Depois de escolher o plano recebe uma referência de pagamento. Quando a equipa confirmar o pagamento, o presente fica pronto a publicar. Um pagamento nunca é dado como pago sem confirmação.'],
  ['Por quanto tempo fica disponível?', 'Por omissão, um ano após a publicação. Pode despublicar ou eliminar o presente quando quiser, e os ficheiros são apagados com o projeto.'],
];

export function Faq() {
  return (
    <div className="mx-auto max-w-3xl divide-y divide-rose-soft/40 rounded-xl2 border border-rose-soft/40 bg-white shadow-soft">
      {ITEMS.map(([q, a]) => (
        <details key={q} className="group px-6 py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-1 font-medium">
            {q}<span className="text-rose-deep transition group-open:rotate-45" aria-hidden="true">+</span>
          </summary>
          <p className="pb-2 pt-2 text-sm leading-relaxed text-ink-soft">{a}</p>
        </details>
      ))}
    </div>
  );
}
