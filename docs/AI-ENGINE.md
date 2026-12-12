# AI Engine (`packages/ai-engine`)

```
AIProvider (interface)  ←  GeminiProvider | GroqProvider | OpenRouterProvider   (AIProviderFactory)
AIService      retry limitado (só erros transitórios), timeout por pedido, logs só com metadados
PromptManager  prompts de sistema/utilizador; dados do cliente delimitados e tratados como dados
OutputValidator extrai JSON, sanitiza (remove HTML/controlo), valida com Zod, descarta mediaRefs inventadas
AIOrchestrator decide local vs externo, aplica a sugestão à experiência-base e valida plano
SlidingWindowLimiter  limite por utilizador (a API usa AI_RATE_LIMIT_PER_HOUR)
```

## Configuração
`AI_PROVIDER=gemini|groq|openrouter`, `AI_DEMO_MODE`, `AI_TIMEOUT_MS`, `AI_MAX_RETRIES`, e `<PROVEDOR>_API_KEY` / `<PROVEDOR>_MODEL`. Trocar de fornecedor não requer alterar código.

Modelos por omissão (se `*_MODEL` estiver vazio): Gemini `gemini-2.5-flash`, Groq `llama-3.3-70b-versatile`, OpenRouter `meta-llama/llama-3.3-70b-instruct:free`. **São apenas valores iniciais e podem ficar desatualizados**; defina o modelo explicitamente.

## Quando a IA externa é usada
Só se **todas** forem verdadeiras: `AI_DEMO_MODE=false`, administrador com IA ativa, chave presente, e o cliente deu `consentExternal=true` nesse pedido. Caso contrário usa o **compositor local** (sem rede). Falha, timeout ou resposta inválida → fallback local.

## Privacidade
- O contexto enviado é **só texto**: nomes, ocasião, textos escritos pelo cliente, legendas, e referências opacas (`img_1`…) — nunca ficheiros nem URLs.
- Não são registados prompts nem respostas; `AIUsage` guarda apenas metadados.
- O prompt proíbe inventar memórias; os geradores locais deixam marcadores `[escreva aqui…]` em vez de factos.

## Saída estruturada
A sugestão (`aiSuggestionSchema`) tem: `title, theme, palette, sections, decorations, frames, messages, animations, interactiveElements, revelations`. É convertida em `Experience` por `applySuggestion`: reordena fotografias e blocos, adiciona mensagens/revelações/segredo **apenas se o plano permitir**, e valida de novo. Nunca é executado código gerado.
