# Base de dados

- Motor: PostgreSQL 16+.
- Schema e migrações: `apps/api/prisma/` (Prisma 7 + `@prisma/adapter-pg`).
- Desenvolvimento: `docker compose -f infrastructure/database/docker-compose.yml up -d`.
- Comandos: `pnpm db:generate`, `pnpm db:migrate` (cria/aplica migrações), `pnpm db:seed`.
- Produção: `pnpm --filter @lovoria/api db:deploy` (aplica migrações existentes, sem prompts).
