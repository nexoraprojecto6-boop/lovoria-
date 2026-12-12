/**
 * Verifica que o monorepo tem a estrutura e os ficheiros-chave (não vazios). Uso: pnpm check-structure
 */
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(__dirname, '..');
const REQUIRED = [
  'package.json', 'pnpm-workspace.yaml', 'tsconfig.base.json', '.env.example', '.gitignore', '.editorconfig', 'README.md', 'LICENSE', 'setup.sh', 'setup.ps1',
  '.github/workflows/ci.yml',
  'apps/web/package.json', 'apps/web/src/app/page.tsx', 'apps/web/src/app/g/[slug]/page.tsx', 'apps/web/src/app/create/[id]/page.tsx', 'apps/web/src/app/admin/page.tsx',
  'apps/web/src/components/experience/ExperienceRenderer.tsx', 'apps/web/src/features/wizard/Wizard.tsx',
  'apps/api/package.json', 'apps/api/src/app.ts', 'apps/api/src/server.ts', 'apps/api/prisma/schema.prisma', 'apps/api/prisma/seed.ts',
  'apps/api/src/modules/auth/auth.routes.ts', 'apps/api/src/modules/projects/projects.routes.ts', 'apps/api/src/modules/uploads/uploads.routes.ts',
  'apps/api/src/modules/gifts/gifts.routes.ts', 'apps/api/src/modules/payments/payments.routes.ts', 'apps/api/src/modules/admin/admin.routes.ts',
  'apps/api/src/modules/templates/templates.routes.ts', 'apps/api/src/modules/users/users.routes.ts',
  'packages/shared/src/experience.ts', 'packages/config/src/env.ts', 'packages/templates/src/composer.ts', 'packages/templates/src/definitions/index.ts',
  'packages/ai-engine/src/providers/gemini.ts', 'packages/ai-engine/src/providers/groq.ts', 'packages/ai-engine/src/providers/openrouter.ts',
  'packages/ai-engine/src/providers/factory.ts', 'packages/ai-engine/src/prompts/manager.ts', 'packages/ai-engine/src/validators/output.ts',
  'packages/ai-engine/src/orchestration/orchestrator.ts', 'packages/ai-engine/src/orchestration/service.ts',
  'infrastructure/database/docker-compose.yml', 'infrastructure/storage/README.md', 'infrastructure/deployment/README.md',
  'scripts/validate-env.ts', 'scripts/check-structure.ts', 'scripts/e2e-smoke.ts',
  ...['ARCHITECTURE', 'DATABASE', 'API', 'AI-ENGINE', 'STORAGE', 'SECURITY', 'PRIVACY', 'DEPLOYMENT', 'DEVELOPMENT', 'ROADMAP', 'DESIGN-SYSTEM'].map((d) => `docs/${d}.md`),
  'tests/structure.test.ts', 'tests/platform.test.ts',
];

let bad = 0;
for (const rel of REQUIRED) {
  const p = resolve(root, rel);
  if (!existsSync(p)) { console.error(`✗ falta: ${rel}`); bad++; }
  else if (statSync(p).size < 20) { console.error(`✗ vazio: ${rel}`); bad++; }
}
if (bad) { console.error(`\n${bad} problema(s) de estrutura.`); process.exit(1); }
console.log(`✓ Estrutura completa (${REQUIRED.length} ficheiros-chave verificados).`);
