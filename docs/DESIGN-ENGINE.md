# Motor de decoração única

- **DNA visual** (`packages/templates/src/design/dna.ts`): 15 escolhas por presente (tipografia, textura, partículas, cantos, divisores, selo, efeito de texto, entrada das secções, estilo das fotografias, cor, música).
- **Unicidade:** tabela `DesignFingerprint` com chave `UNIQUE`. Um design emitido nunca volta a ser entregue; designs demasiado parecidos dos últimos 300 do mesmo humor também são evitados.
- **IA (Gemini/Groq/OpenRouter):** só sugere IDs de catálogos fechados (ocasião, estilo e tom; nunca cartas, nomes ou fotografias) e reforça frases com guardas (mesmos números e nomes, sem emojis, dentro do limite).
- **Texto:** limites em `TEXT_LIMITS` (`packages/shared/src/text.ts`); emojis e símbolos decorativos removidos no servidor e no ecrã.
- **Fotografias:** nunca são editadas; só mudam a moldura e a forma de apresentação (mural, polaroids, apresentação, rolo de filme, história).
- **Música:** independente do tema (automática, por estilo ou ficheiro do cliente), com volume. Sem faixa, toca um ambiente generativo (WebAudio, sem direitos). Arranca no clique de "Abrir presente" (regra dos navegadores). Faixas reais: `packages/shared/src/audio-catalog.ts`.
