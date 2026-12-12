/**
 * Valida o ficheiro .env da raiz antes de arrancar. Uso: pnpm validate-env
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { envWarnings, parseServerEnv } from '../packages/config/src/env';

const file = resolve(process.cwd(), '.env');
if (!existsSync(file)) {
  console.error('✗ Ficheiro .env não encontrado. Execute setup.sh / setup.ps1 ou copie .env.example para .env.');
  process.exit(1);
}
const vars: Record<string, string> = {};
for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
  const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
  if (m && !line.trimStart().startsWith('#')) vars[m[1]!] = m[2]!.replace(/\s+#.*$/, '').replace(/^["']|["']$/g, '');
}
try {
  const env = parseServerEnv({ ...process.env, ...vars } as Record<string, string | undefined>);
  console.log('✓ Variáveis de ambiente válidas.');
  for (const w of envWarnings(env)) console.log(`! ${w}`);
} catch (e) {
  console.error(`✗ ${(e as Error).message}`);
  process.exit(1);
}
