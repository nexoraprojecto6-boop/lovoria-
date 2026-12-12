import { describe, expect, it } from 'vitest';
import { envWarnings, parseServerEnv } from './env';

const base = { DATABASE_URL: 'postgresql://u:p@localhost:5432/db', JWT_ACCESS_SECRET: 'x'.repeat(40) };

describe('parseServerEnv', () => {
  it('aplica valores por omissão', () => {
    const env = parseServerEnv(base);
    expect(env.API_PORT).toBe(4000);
    expect(env.AI_DEMO_MODE).toBe(true);
    expect(env.STORAGE_DRIVER).toBe('local');
  });
  it('rejeita segredo JWT curto', () => {
    expect(() => parseServerEnv({ ...base, JWT_ACCESS_SECRET: 'curto' })).toThrow(/JWT_ACCESS_SECRET/);
  });
  it('exige credenciais S3 quando o driver é s3', () => {
    expect(() => parseServerEnv({ ...base, STORAGE_DRIVER: 's3' })).toThrow(/S3_BUCKET/);
  });
  it('trata strings vazias como ausentes', () => {
    const env = parseServerEnv({ ...base, GEMINI_API_KEY: '' });
    expect(env.GEMINI_API_KEY).toBeUndefined();
  });
  it('avisa quando a IA externa está sem chave', () => {
    const env = parseServerEnv({ ...base, AI_DEMO_MODE: 'false', AI_PROVIDER: 'groq' });
    expect(envWarnings(env).join(' ')).toMatch(/groq/);
  });
});
