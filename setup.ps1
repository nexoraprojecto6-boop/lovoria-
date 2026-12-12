# Preparação do ambiente de desenvolvimento (Windows PowerShell).
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
Write-Host '== LOVORIA :: setup =='

if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js >= 20.11 é necessário.' }
if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
  Write-Host 'pnpm não encontrado; a ativar via corepack…'
  corepack enable; corepack prepare pnpm@9.15.9 --activate
}

if (-not (Test-Path .env)) {
  Copy-Item .env.example .env
  $bytes = New-Object byte[] 48
  [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  $secret = [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+','-').Replace('/','_')
  (Get-Content .env) -replace '^JWT_ACCESS_SECRET=.*', "JWT_ACCESS_SECRET=$secret" | Set-Content .env
  Write-Host '✓ .env criado com um segredo JWT novo.'
} else { Write-Host '• .env já existe (mantido).' }

pnpm install
pnpm validate-env

Write-Host ''
Write-Host 'Próximos passos:'
Write-Host '  1) Inicie o PostgreSQL:  docker compose -f infrastructure/database/docker-compose.yml up -d'
Write-Host '  2) Crie as tabelas:      pnpm db:migrate'
Write-Host '  3) Dados iniciais:       pnpm db:seed'
Write-Host '  4) Arranque:             pnpm dev   (web: http://localhost:3000 · api: http://localhost:4000)'
