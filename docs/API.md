# API

Base: `API_PUBLIC_URL` (por omissão `http://localhost:4000`). Erros: `{ "error": { "code", "message", "details?" } }`.
Autenticação: `Authorization: Bearer <accessToken>`. O refresh token vai em cookie `lov_rt` (httpOnly, path `/auth`) e exige o cabeçalho `X-Requested-With: lovoria`.

## Auth
`POST /auth/register` · `POST /auth/login` · `POST /auth/refresh` · `POST /auth/logout` · `POST /auth/forgot-password` · `POST /auth/reset-password` · `GET /auth/me` · `PATCH /users/me`

## Catálogo (público)
`GET /templates/plans` · `GET /templates/categories` · `GET /templates?category=` · `GET /templates/:slug`

## Projetos (autenticado, só do próprio utilizador)
| Método | Rota | Descrição |
|---|---|---|
| GET/POST | `/projects` | listar / criar `{ templateSlug }` |
| GET/PATCH/DELETE | `/projects/:id` | ver / editar / eliminar (apaga ficheiros) |
| POST | `/projects/:id/duplicate` · `archive` · `restore` | |
| GET/POST | `/projects/:id/media` | listar / enviar (`multipart`, campo `files`, até 10) |
| PATCH/DELETE | `/projects/:id/media/:mediaId` | legenda / remover |
| PUT | `/projects/:id/media-order` | `{ order: [mediaId…] }` |
| GET | `/projects/:id/preview` | experiência efetiva + URLs de media |
| POST | `/projects/:id/preview/reset` | descarta a experiência guardada |
| POST | `/projects/:id/ai` | `{ task, tone, text?, consentExternal }` |
| POST | `/projects/:id/checkout` | `{ planCode, couponCode? }` |
| GET | `/projects/:id/payments` | |
| POST | `/projects/:id/publish` · `unpublish` | `{ passcode?, expiresInDays? }` |

## Presentes públicos
`GET /g/:slug` (cabeçalho opcional `X-Gift-Access`) · `POST /g/:slug/unlock` · `POST /g/:slug/report` · `GET /media/:id?e&sc&s` (URL assinada).
Respostas com `X-Robots-Tag: noindex…` e `Cache-Control: no-store`. Expirado → `410`.

## Pagamentos
`GET /payments` (histórico do utilizador) · `POST /payments/webhook` (corpo bruto + `x-lovoria-signature`).

### Integrar um fornecedor real
1. Implemente `PaymentProvider` (`apps/api/src/services/payments/providers.ts`): `describeCharge` (instruções/URL) e `verifyWebhook` (validar a assinatura **do fornecedor** e devolver `{reference, status, providerRef, amountKz}`).
2. Registe-o em `getPaymentProvider()` e adicione o valor ao enum `PAYMENT_PROVIDER` em `packages/config`.
3. Envie a `reference` do pedido ao fornecedor e configure o webhook para `POST /payments/webhook`.
4. O servidor só confirma se a assinatura for válida **e** `amountKz` coincidir com o pedido; a confirmação é idempotente.

O fornecedor `webhook` incluído é genérico (HMAC-SHA256 do corpo com `PAYMENT_WEBHOOK_SECRET`) e serve de contrato. Não existe integração com nenhum gateway concreto.

## Administração (`ADMIN`)
`GET /admin/stats` · `users` (+`block`/`unblock`, histórico) · `categories` · `templates` (CRUD, ativar) · `projects` · `gifts/:id/unpublish` · `reports` (+`resolve`) · `plans/:code` · `coupons` · `payments` (+`confirm` só para `manual`, `fail`, `refund`) · `settings` · `logs`.
