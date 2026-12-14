# Como ligar o Gemini (e Groq / OpenRouter)

O LOVORIA funciona sem IA externa (motor local de decoração e correção de texto). Com uma chave, o Gemini passa a **decorar** (escolhe estilo, efeitos e música a partir da ocasião, parentesco e mensagem) e o **lápis mágico** passa a gerar, melhorar, emocionar e encurtar mensagens.

## Gemini (recomendado)
1. Crie uma chave em <https://aistudio.google.com/apikey> (conta Google).
2. No `.env` (ou nas variáveis do Render):
   ```
   AI_DEMO_MODE=false
   AI_PROVIDER=gemini
   GEMINI_API_KEY=cole_a_chave_aqui
   GEMINI_MODEL=gemini-2.5-flash   # opcional
   ```
3. Reinicie a API (`pnpm dev` ou novo deploy). Em **Admin → Definições**, confirme «IA ativa» e o fornecedor.
4. Teste: crie um presente, escreva uma mensagem e use **Lápis mágico** ou **Decorar o meu presente**. O resultado mostra «IA» quando veio do Gemini e «Modo local» quando não.

## Groq ou OpenRouter
```
AI_PROVIDER=groq          # ou openrouter
GROQ_API_KEY=...          # https://console.groq.com/keys
OPENROUTER_API_KEY=...    # https://openrouter.ai/keys
GROQ_MODEL= / OPENROUTER_MODEL=   # opcional
```
Pode mudar de fornecedor em **Admin → Definições** sem alterar o código.

## Como funciona
- O backend monta o prompt: um guia com o que cada efeito evoca + ocasião + parentesco + excerto da mensagem. A IA responde só com **IDs de catálogos fechados** e uma frase de justificação; o backend valida e aplica. Nunca executa código vindo da IA.
- **Privacidade:** só segue texto, e só se o cliente marcar o consentimento. Fotografias, vídeos e áudios nunca são enviados.
- Falhou ou sem chave? O motor local decide (por palavras da mensagem, ocasião e parentesco) e o presente fica pronto na mesma.
- Limites: `AI_RATE_LIMIT_PER_HOUR`, `AI_TIMEOUT_MS`, `AI_MAX_RETRIES`.
