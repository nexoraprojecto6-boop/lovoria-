#!/usr/bin/env bash
# Preparação do ambiente de desenvolvimento (Linux/macOS).
set -euo pipefail
cd "$(dirname "$0")"

echo "== LOVORIA :: setup =="
command -v node >/dev/null || { echo "Node.js >= 20.11 é necessário."; exit 1; }
node -e 'const [a,b]=process.versions.node.split(".").map(Number); if(a<20||(a===20&&b<11)){console.error("Node >= 20.11 necessário (tem "+process.versions.node+")");process.exit(1)}'
if ! command -v pnpm >/dev/null; then
  echo "pnpm não encontrado; a ativar via corepack…"
  corepack enable && corepack prepare pnpm@9.15.9 --activate
fi

if [ ! -f .env ]; then
  cp .env.example .env
  SECRET="$(node -e 'console.log(require("crypto").randomBytes(48).toString("base64url"))')"
  sed -i.bak "s|^JWT_ACCESS_SECRET=.*|JWT_ACCESS_SECRET=${SECRET}|" .env && rm -f .env.bak
  echo "✓ .env criado com um segredo JWT novo."
else
  echo "• .env já existe (mantido)."
fi

pnpm install
pnpm validate-env

echo
echo "Próximos passos:"
echo "  1) Inicie o PostgreSQL:   docker compose -f infrastructure/database/docker-compose.yml up -d"
echo "     (ou ajuste DATABASE_URL no .env para o seu PostgreSQL)"
echo "  2) Crie as tabelas:       pnpm db:migrate"
echo "  3) Dados iniciais:        pnpm db:seed"
echo "  4) Arranque:              pnpm dev     (web: http://localhost:3000 · api: http://localhost:4000)"
