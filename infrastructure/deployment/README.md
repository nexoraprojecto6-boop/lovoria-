# Deployment

Guia completo em `docs/DEPLOYMENT.md`. Resumo:

- `apps/web`: Next.js (`pnpm --filter @lovoria/web build && start`), por exemplo na Vercel ou num contentor Node.
- `apps/api`: `pnpm --filter @lovoria/api build && start` (bundle ESM em `apps/api/dist`).
- PostgreSQL gerido + armazenamento S3/R2 privado.
- Web e API devem partilhar o mesmo domínio-pai (ex.: `app.exemplo.com` e `api.exemplo.com`) para o cookie de sessão funcionar.
