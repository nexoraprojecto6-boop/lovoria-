import { DEFAULT_PLANS, DEFAULT_UPLOAD_LIMITS_MB, adminSettingsSchema, type AdminSettings, type PlanDefinition } from '@lovoria/shared';
import { getEnv } from '../config/env';
import { getDb } from '../db';

export interface PlatformSettings {
  platformName: string; logoUrl: string; currency: string;
  uploadMaxImageMb: number; uploadMaxVideoMb: number; uploadMaxAudioMb: number;
  giftExpiryDays: number; aiEnabled: boolean; aiProvider: 'gemini' | 'groq' | 'openrouter'; aiRateLimitPerHour: number;
}

let cache: { at: number; value: PlatformSettings } | undefined;

export function defaultSettings(): PlatformSettings {
  const env = getEnv();
  return {
    platformName: 'LOVORIA', logoUrl: '', currency: 'Kz',
    uploadMaxImageMb: env.UPLOAD_MAX_IMAGE_MB ?? DEFAULT_UPLOAD_LIMITS_MB.IMAGE,
    uploadMaxVideoMb: env.UPLOAD_MAX_VIDEO_MB ?? DEFAULT_UPLOAD_LIMITS_MB.VIDEO,
    uploadMaxAudioMb: env.UPLOAD_MAX_AUDIO_MB ?? DEFAULT_UPLOAD_LIMITS_MB.AUDIO,
    giftExpiryDays: 365, aiEnabled: true, aiProvider: env.AI_PROVIDER, aiRateLimitPerHour: env.AI_RATE_LIMIT_PER_HOUR,
  };
}

export async function getSettings(force = false): Promise<PlatformSettings> {
  if (!force && cache && Date.now() - cache.at < 15_000) return cache.value;
  const row = await getDb().setting.findUnique({ where: { key: 'platform' } });
  const stored = row ? adminSettingsSchema.safeParse(row.value) : null;
  const value = { ...defaultSettings(), ...(stored?.success ? stored.data : {}) } as PlatformSettings;
  cache = { at: Date.now(), value };
  return value;
}

export async function updateSettings(patch: AdminSettings): Promise<PlatformSettings> {
  const current = await getSettings(true);
  const merged = { ...current, ...patch };
  await getDb().setting.upsert({ where: { key: 'platform' }, create: { key: 'platform', value: merged }, update: { value: merged } });
  cache = undefined;
  return getSettings(true);
}

export interface PlanRow extends PlanDefinition { active: boolean }
export async function getPlans(includeInactive = false): Promise<PlanRow[]> {
  const rows = await getDb().plan.findMany();
  const byCode = new Map(rows.map((r) => [r.code, r]));
  return DEFAULT_PLANS.map((d) => {
    const r = byCode.get(d.code);
    return r
      ? { code: d.code, name: r.name, priceKz: r.priceKz, tagline: r.tagline, features: r.features as string[], limits: r.limits as PlanDefinition['limits'], active: r.active }
      : { ...d, active: true };
  }).filter((p) => includeInactive || p.active);
}
export async function getPlan(code: PlanDefinition['code']): Promise<PlanRow> {
  const p = (await getPlans(true)).find((x) => x.code === code);
  if (!p) throw new Error('Plano desconhecido');
  return p;
}
