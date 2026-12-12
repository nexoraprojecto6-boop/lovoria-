# Desenvolvimento

```bash
./setup.sh            # ou .\setup.ps1 no Windows
docker compose -f infrastructure/database/docker-compose.yml up -d
pnpm db:migrate && pnpm db:seed
pnpm dev              # web :3000 · api :4000
```

Scripts: `pnpm lint | typecheck | test | build | db:generate | db:migrate | db:seed | validate-env | check-structure`.

- Testes: Vitest. Cada pacote/app tem os seus (`pnpm -r test`) e `tests/` na raiz tem testes de integração entre pacotes e de estrutura. Os testes da API usam uma base de dados **em memória simulada** (`vi.mock`), não PostgreSQL real; é recomendável acrescentar testes contra um PostgreSQL de teste.
- **Teste ponta-a-ponta (`pnpm e2e`)**: com PostgreSQL + `pnpm db:seed` + API a correr, executa ~50 verificações HTTP reais (registo, uploads com ficheiros verdadeiros e maliciosos, URLs assinadas, Range, IA local, checkout com cupão, confirmação pelo admin, publicação, presente público, despublicação, reembolso, bloqueio, duplicar/eliminar). Usa `E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD` (ou `SEED_ADMIN_*`).
- A recuperação de palavra-passe sem `SMTP_URL` escreve o link no terminal da API (apenas fora de produção).
- Admin inicial: `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (se vazio, é gerada e mostrada uma vez).
- Para ver a IA externa: `AI_DEMO_MODE=false`, defina `AI_PROVIDER` e a chave, e marque o consentimento no passo «IA».
