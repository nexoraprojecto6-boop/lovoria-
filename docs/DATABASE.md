# Base de dados

PostgreSQL, modelado em `apps/api/prisma/schema.prisma` (Prisma 7 com `@prisma/adapter-pg`; o URL vem de `prisma.config.ts`).

| Modelo | Função |
|---|---|
| User, UserSession, PasswordReset | contas; sessões guardam apenas o **hash** do refresh token |
| TemplateCategory, Template | catálogo (editável no admin); `config` JSON descreve a personalização |
| Plan | preços/limites editáveis (valores por omissão em `DEFAULT_PLANS`) |
| Project, ProjectMedia | trabalho do cliente; media guarda só metadados + `storageKey` |
| Gift, GiftSection | presente publicado (slug único, expiração, código opcional) |
| Payment, Coupon | pedidos, estados, descontos |
| Subscription | preparada para uso futuro (não usada) |
| AIUsage | só metadados (tarefa, fornecedor, modo, latência) |
| AdminLog | auditoria de ações administrativas |
| Report | denúncias de presentes |
| Setting | configurações da plataforma (`platform`) |

Enums: `Role, UserStatus, PlanCode, ProjectStatus, MediaKind, PaymentStatus, GiftStatus, ReportStatus`.

Regras relevantes: apagar um projeto apaga media e presente (cascade) mas **mantém** os pagamentos (`SetNull`); `Payment.reference` e `Gift.slug` são únicos; `@@unique([provider, providerRef])` impede confirmar duas vezes o mesmo evento.

## Comandos

```bash
pnpm db:validate   # valida o schema
pnpm db:generate   # gera o cliente Prisma
pnpm db:migrate    # prisma migrate dev (cria e aplica migrações)
pnpm db:seed       # planos, categorias, modelos, admin inicial, cupão de demonstração
```

> **Migrações:** este repositório inclui o schema, mas **ainda não inclui a pasta `prisma/migrations`**. Na primeira execução de `pnpm db:migrate` o Prisma cria a migração inicial (`init`); faça commit dela. Em produção use `pnpm --filter @lovoria/api db:deploy`.
