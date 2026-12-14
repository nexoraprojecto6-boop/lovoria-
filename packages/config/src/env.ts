import { z } from 'zod';

const bool = z
  .enum(['true', 'false', '1', '0'])
  .transform((v) => v === 'true' || v === '1');

const emptyToUndef = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? undefined : v);
const optionalStr = z.preprocess(emptyToUndef, z.string().optional());

export const serverEnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    DATABASE_URL: z.string().min(1, 'DATABASE_URL é obrigatório'),
    API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    API_PUBLIC_URL: z.string().url().default('http://localhost:4000'),
    WEB_PUBLIC_URL: z.string().url().default('http://localhost:3000'),
    CORS_ORIGINS: z.string().default('http://localhost:3000'),

    JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET deve ter pelo menos 32 caracteres'),
    JWT_ACCESS_TTL_MINUTES: z.coerce.number().int().min(1).max(1440).default(30),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
    COOKIE_SECURE: bool.default('false'),

    STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
    STORAGE_LOCAL_DIR: z.string().default('./storage-data'),
    S3_ENDPOINT: optionalStr,
    S3_REGION: z.string().default('auto'),
    S3_BUCKET: optionalStr,
    S3_ACCESS_KEY_ID: optionalStr,
    S3_SECRET_ACCESS_KEY: optionalStr,

    UPLOAD_MAX_IMAGE_MB: z.coerce.number().positive().default(10),
    UPLOAD_MAX_VIDEO_MB: z.coerce.number().positive().default(100),
    UPLOAD_MAX_AUDIO_MB: z.coerce.number().positive().default(20),

    AI_PROVIDER: z.enum(['gemini', 'groq', 'openrouter']).default('gemini'),
    AI_DEMO_MODE: bool.default('true'),
    AI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(20000),
    AI_MAX_RETRIES: z.coerce.number().int().min(0).max(3).default(1),
    AI_RATE_LIMIT_PER_HOUR: z.coerce.number().int().min(1).default(30),
    GEMINI_API_KEY: optionalStr,
    GEMINI_MODEL: optionalStr,
    GROQ_API_KEY: optionalStr,
    GROQ_MODEL: optionalStr,
    OPENROUTER_API_KEY: optionalStr,
    OPENROUTER_MODEL: optionalStr,

    PAYMENT_PROVIDER: z.enum(['manual', 'webhook']).default('manual'),
    PAYMENT_WEBHOOK_SECRET: optionalStr,
    PAYMENT_ENTITY: z.string().default('10116'),
    PAYMENT_REFERENCE: z.string().default('950716316'),
    PAYMENT_IBAN: z.string().default('AO06042000000000060627277'),
    PAYMENT_BENEFICIARY: z.string().default('LOVORIA'),
    PAYMENT_PROOF_MAX_MB: z.coerce.number().positive().max(20).default(8),
    PAYMENT_INSTRUCTIONS: z.string().default('Pague e aguarde a confirmação da equipa LOVORIA.'),

    SMTP_URL: optionalStr,
    EMAIL_FROM: z.string().default('LOVORIA <no-reply@lovoria.local>'),
  })
  .superRefine((env, ctx) => {
    if (env.STORAGE_DRIVER === 's3') {
      for (const key of ['S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY'] as const) {
        if (!env[key]) ctx.addIssue({ code: 'custom', path: [key], message: `${key} é obrigatório com STORAGE_DRIVER=s3` });
      }
    }
    if (env.PAYMENT_PROVIDER === 'webhook' && !env.PAYMENT_WEBHOOK_SECRET) {
      ctx.addIssue({ code: 'custom', path: ['PAYMENT_WEBHOOK_SECRET'], message: 'Obrigatório com PAYMENT_PROVIDER=webhook' });
    }
    if (env.NODE_ENV === 'production' && env.JWT_ACCESS_SECRET.startsWith('troque-isto')) {
      ctx.addIssue({ code: 'custom', path: ['JWT_ACCESS_SECRET'], message: 'Use um segredo real em produção' });
    }
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(source: Record<string, string | undefined> = process.env): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  - ${i.path.join('.') || '(env)'}: ${i.message}`);
    throw new Error(`Configuração de ambiente inválida:\n${lines.join('\n')}`);
  }
  return result.data;
}

/** Avisos não bloqueantes (para validate-env). */
export function envWarnings(env: ServerEnv): string[] {
  const warnings: string[] = [];
  const keyByProvider = { gemini: env.GEMINI_API_KEY, groq: env.GROQ_API_KEY, openrouter: env.OPENROUTER_API_KEY } as const;
  if (!env.AI_DEMO_MODE && !keyByProvider[env.AI_PROVIDER]) {
    warnings.push(`AI_DEMO_MODE=false mas falta a chave de ${env.AI_PROVIDER}: o AI Engine usará o compositor local.`);
  }
  if (env.AI_DEMO_MODE) warnings.push('AI_DEMO_MODE=true: a IA externa está desativada (modo local/demonstração).');
  if (env.COOKIE_SECURE === false && env.NODE_ENV === 'production') warnings.push('COOKIE_SECURE=false em produção.');
  if (env.PAYMENT_PROVIDER === 'manual') warnings.push('PAYMENT_PROVIDER=manual: pagamentos são confirmados por um administrador.');
  return warnings;
}
