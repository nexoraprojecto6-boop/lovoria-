# Arquitetura

LOVORIA é um monorepo pnpm com duas aplicações e quatro pacotes partilhados.

```
apps/web   Next.js 15 (App Router) · React 19 · Tailwind 3 · React Hook Form + Zod
apps/api   Express 4 · Prisma 7 (PostgreSQL) · Zod · JWT + refresh token rotativo
packages/shared     constantes, planos, esquema do motor de experiências, schemas Zod de API
packages/templates  categorias, modelos, registo de blocos, compositor local de experiências
packages/ai-engine  providers (Gemini/Groq/OpenRouter), prompts, validação, orquestrador, limiter
packages/config     schema de variáveis de ambiente (usado pela API e por scripts)
```

Os pacotes exportam TypeScript diretamente (`main: src/index.ts`). O Next transpila-os (`transpilePackages`) e a API inclui-os no bundle (`tsup noExternal`).

## Fluxo de um presente

1. O cliente escolhe um modelo → `POST /projects` cria um `Project` (rascunho).
2. Preenche informações, envia media (`/projects/:id/media`), escreve textos, personaliza.
3. A experiência é **sempre** um JSON validado (`experienceSchema`). O compositor local (`composeExperience`) gera-o a partir do modelo + dados do cliente. A IA pode propor uma variante; o cliente decide se a aplica (`PATCH experience`).
4. Checkout cria um `Payment` PENDING. Só um webhook assinado ou a confirmação de um administrador (fornecedor `manual`) o passa a CONFIRMED e o projeto a PAID.
5. Publicar materializa a experiência em `Gift` + `GiftSection` e gera um slug aleatório (`titulo-k3j9x2m5q8vd`).
6. O visitante abre `/g/:slug` (sem conta). O frontend renderiza o JSON com componentes autorizados (`ExperienceRenderer`).

## Motor de experiências

- Blocos: `cover, letter, gallery, timeline, video, audio, message, counter, secret, reveal, surprises, finale, closing`.
- `BLOCK_REGISTRY` define o plano mínimo de cada bloco; `checkExperienceAgainstPlan` aplica-o na API (checkout e publicação).
- Um bloco desconhecido é rejeitado pelo schema. Nada é executado a partir de dados: o renderizador só mapeia `type` → componente React.
- Para adicionar um bloco: schema em `packages/shared/src/experience.ts`, entrada no `BLOCK_REGISTRY`, componente em `ExperienceRenderer.tsx`, regra no compositor se necessário.

## Decisões

- **Papéis e bloqueios vêm da base de dados**, não do JWT, em cada pedido autenticado.
- **Media por URLs assinadas** (HMAC, curta duração) porque `<img>/<video>` não enviam `Authorization`.
- **Uploads em disco temporário** (multer) e validação por *magic bytes*; nada de ficheiros grandes na base de dados.
- **Sem dependência de um fornecedor de IA**: interface `AIProvider` + factory.
