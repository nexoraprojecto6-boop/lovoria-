// Gera o cliente Prisma automaticamente quando o schema existe.
// Falhas aqui não bloqueiam a instalação: corra `pnpm db:generate` manualmente se necessário.
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

if (!existsSync('apps/api/prisma/schema.prisma') || process.env.SKIP_PRISMA_GENERATE === '1') process.exit(0);
const res = spawnSync('pnpm', ['--filter', '@lovoria/api', 'db:generate'], { stdio: 'inherit', shell: process.platform === 'win32' });
if (res.status !== 0) console.warn('\n[lovoria] Aviso: prisma generate falhou. Execute "pnpm db:generate" manualmente.\n');
