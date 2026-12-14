# LOVORIA — *Every Memory Deserves a Story.*

Plataforma SaaS para criar **presentes digitais personalizados**: o cliente escolhe um modelo, envia fotografias, vídeos, áudios e textos, personaliza o estilo (com ajuda opcional de IA) e recebe um **link exclusivo** que abre uma experiência interativa — carta animada, galeria com molduras, linha do tempo, revelações e surpresa final.

## Funcionalidades

- **Site público**: homepage comercial, catálogo de modelos (6 categorias, 8 modelos), planos, FAQ, páginas de privacidade e termos.
- **Criação guiada (6 passos)**: informações → conteúdos (upload múltiplo com progresso, reordenar, legendas, remover) → personalização → IA → pré-visualização → plano/pagamento/publicação.
- **Motor de experiências**: JSON validado (Zod) + componentes autorizados (13 blocos). Nunca executa código gerado.
- **AI Engine multi-provider**: Gemini, Groq e OpenRouter atrás de uma interface comum; modo demonstração/local sem chave; consentimento explícito; só texto.
- **Planos, cupões, pagamentos**: planos editáveis (2.500 / 5.000 / 10.000 Kz), máquina de estados de pagamentos, confirmação só por webhook assinado ou administrador, reembolso.
- **Dashboard do cliente**: registo, login, recuperação de palavra-passe, perfil, projetos (continuar, duplicar, arquivar, eliminar), encomendas, copiar link.
- **Presente público**: sem conta, `noindex`, expiração, despublicação, código de acesso (plano Exclusivo), denúncias.
- **Painel admin**: estatísticas, utilizadores (bloquear), modelos/categorias, projetos, denúncias, planos, cupões, pagamentos, configurações.

## Tecnologias

Next.js 15 · React 19 · TypeScript · Tailwind CSS 3 · React Hook Form · Zod · Express 4 · Prisma 7 + PostgreSQL · JWT + refresh rotativo · bcryptjs · multer · Vitest · pnpm workspaces · tsup.

## Requisitos

Node ≥ 20.11 · pnpm 9 (`corepack enable`) · PostgreSQL 14+ (ou Docker).

## Instalação rápida

```bash
./setup.sh                 # Windows: .\setup.ps1   (cria .env com segredo JWT novo, instala e valida)
docker compose -f infrastructure/database/docker-compose.yml up -d
pnpm db:migrate            # 1.ª vez: cria a migração inicial (faça commit de apps/api/prisma/migrations)
pnpm db:seed               # planos, categorias, modelos, admin, cupão BEMVINDO10
pnpm dev                   # web http://localhost:3000 · api http://localhost:4000
```

Manualmente: `cp .env.example .env`, edite `JWT_ACCESS_SECRET` (≥ 32 caracteres) e `DATABASE_URL`, depois `pnpm install`.

O seed cria o administrador `SEED_ADMIN_EMAIL` (por omissão `admin@lovoria.local`). Sem `SEED_ADMIN_PASSWORD`, a palavra-passe é gerada e mostrada **uma única vez** no terminal.

## Comandos

| Comando | O que faz |
|---|---|
| `pnpm dev` | web + api em modo desenvolvimento |
| `pnpm build` | build de produção (api com tsup, web com Next) |
| `pnpm lint` · `pnpm typecheck` · `pnpm test` | qualidade |
| `pnpm db:generate · db:migrate · db:seed · db:validate` | base de dados |
| `pnpm validate-env` · `pnpm check-structure` | verificações |
| `pnpm e2e` | teste de fumo ponta-a-ponta contra a API real (requer BD + seed + API a correr) |

## Configurar a IA

Por omissão `AI_DEMO_MODE=true`: tudo funciona com o compositor local, sem rede. Para usar IA externa: `AI_DEMO_MODE=false`, `AI_PROVIDER=gemini|groq|openrouter`, a chave e o modelo do fornecedor (`GEMINI_API_KEY`/`GEMINI_MODEL`, …). Mesmo assim, o texto só é enviado quando o cliente dá consentimento no passo «IA»; fotografias, vídeos e áudios nunca são enviados. Detalhes em [docs/AI-ENGINE.md](docs/AI-ENGINE.md).

## Pagamentos

`PAYMENT_PROVIDER=manual` (por omissão): o cliente recebe uma referência e as instruções de `PAYMENT_INSTRUCTIONS`; um administrador confirma no painel após reconciliar. `webhook`: contrato genérico assinado com HMAC. **Não há integração com nenhum gateway real**; ver [docs/API.md](docs/API.md#integrar-um-fornecedor-real).

## Publicar

Ver [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Resumo: PostgreSQL gerido, bucket S3/R2 privado, `COOKIE_SECURE=true`, web e API no mesmo site (cookies), `pnpm build`, `db:deploy`.

## Documentação

[Arquitetura](docs/ARCHITECTURE.md) · [Base de dados](docs/DATABASE.md) · [API](docs/API.md) · [AI Engine](docs/AI-ENGINE.md) · [Armazenamento](docs/STORAGE.md) · [Segurança](docs/SECURITY.md) · [Privacidade](docs/PRIVACY.md) · [Deployment](docs/DEPLOYMENT.md) · [Desenvolvimento](docs/DEVELOPMENT.md) · [Roadmap](docs/ROADMAP.md) · [Design system](docs/DESIGN-SYSTEM.md)

## Estado e limitações

Ver [docs/ROADMAP.md](docs/ROADMAP.md). Em particular: a migração SQL inicial é gerada na primeira `pnpm db:migrate`; os testes da API usam uma base de dados simulada; o armazenamento S3/R2 e os fornecedores de IA não foram exercitados contra serviços reais; os textos legais são texto-base.

## Licença

MIT

## Novidades
- Passo a passo animado (para quem, ocasião, estilo, mensagem com lápis mágico, memórias com envio rápido e gravação de voz, decoração por IA).
- Pagamento por referência/entidade e KWiK com comprovativo verificado pelo administrador: ver [docs/PAYMENTS.md](docs/PAYMENTS.md).
- Como ligar o Gemini e outras IA: ver [docs/AI-SETUP.md](docs/AI-SETUP.md).
