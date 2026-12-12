# Deployment

## Requisitos
Node ≥ 20.11, pnpm 9, PostgreSQL 14+, armazenamento S3/R2 privado (produção), SMTP (recuperação de palavra-passe).

## Passos
1. Variáveis de ambiente (ver `.env.example`): `DATABASE_URL`, `JWT_ACCESS_SECRET` (≥ 32 chars, aleatório), `API_PUBLIC_URL`, `WEB_PUBLIC_URL`, `CORS_ORIGINS`, `COOKIE_SECURE=true`, `NEXT_PUBLIC_API_URL`, `STORAGE_DRIVER=s3` + `S3_*`, `SMTP_URL`, `PAYMENT_*`, `AI_*`.
2. `pnpm install --frozen-lockfile`
3. `pnpm --filter @lovoria/api db:deploy` (requer a pasta de migrações; ver `DATABASE.md`) e `pnpm db:seed` na primeira vez (defina `SEED_ADMIN_PASSWORD`).
4. `pnpm build`
5. API: `pnpm --filter @lovoria/api start` · Web: `pnpm --filter @lovoria/web start`.

## Domínios e cookies
O cookie de refresh é `SameSite=Lax`. Web e API têm de estar no **mesmo site** (ex.: `app.exemplo.ao` e `api.exemplo.ao`). Com domínios totalmente distintos o refresh não funciona sem alterar a política de cookies.

## Proxy
A API usa `trust proxy = 1`; ponha-a atrás de um proxy/CDN que defina `X-Forwarded-For` (para rate limiting correto) e termine TLS. `GET /health` e `GET /ready` servem para sondas.

## Pagamentos
Com `PAYMENT_PROVIDER=manual`, um administrador confirma cada pagamento no painel. Para automatizar, implemente um fornecedor (ver `API.md`).
