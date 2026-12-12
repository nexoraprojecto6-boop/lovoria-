import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(__dirname, '..');

describe('estrutura do monorepo', () => {
  it('check-structure passa', () => {
    const out = execFileSync('npx', ['tsx', 'scripts/check-structure.ts'], { cwd: root, encoding: 'utf8' });
    expect(out).toMatch(/Estrutura completa/);
  });
  it('.env.example não contém credenciais reais', () => {
    const env = readFileSync(resolve(root, '.env.example'), 'utf8');
    for (const key of ['GEMINI_API_KEY', 'GROQ_API_KEY', 'OPENROUTER_API_KEY', 'S3_SECRET_ACCESS_KEY', 'PAYMENT_WEBHOOK_SECRET']) expect(env).toMatch(new RegExp(`^${key}=$`, 'm'));
    expect(env).not.toMatch(/AIza[0-9A-Za-z_-]{20,}|gsk_[0-9A-Za-z]{20,}|sk-or-[0-9A-Za-z-]{20,}/);
  });
  it('o .env.example é aceite pelo schema de ambiente', async () => {
    const { parseServerEnv } = await import('../packages/config/src/env');
    const vars: Record<string, string> = {};
    for (const l of readFileSync(resolve(root, '.env.example'), 'utf8').split(/\r?\n/)) {
      const m = /^([A-Z0-9_]+)=(.*)$/.exec(l);
      if (m) vars[m[1]!] = m[2]!.replace(/\s+#.*$/, '');
    }
    const env = parseServerEnv({ ...vars, JWT_ACCESS_SECRET: 'x'.repeat(40) });
    expect(env.PAYMENT_PROVIDER).toBe('manual');
    expect(env.AI_DEMO_MODE).toBe(true);
  });
  it('nenhum código fonte contém chaves de API reais', () => {
    const pattern = /AIza[0-9A-Za-z_-]{30,}|gsk_[0-9A-Za-z]{30,}|sk-or-v1-[0-9a-f]{30,}/;
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (['node_modules', '.next', 'dist', '.git', 'storage-data', 'storage-data-test'].includes(e.name)) continue;
        const p = resolve(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.(ts|tsx|mjs|json|md|yml|yaml|sh|ps1|example|prisma|css|svg)$/.test(e.name) || e.name === '.env.example') { if (pattern.test(readFileSync(p, 'utf8'))) hits.push(p); }
      }
    };
    walk(root);
    expect(hits).toEqual([]);
  });
});
