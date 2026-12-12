import { describe, expect, it, vi } from 'vitest';
import { experienceSchema, type Experience } from '@lovoria/shared';
import {
  AIError, AIOrchestrator, AIProviderFactory, AIService, GeminiProvider, GroqProvider, OpenRouterProvider,
  OutputValidator, PromptManager, SlidingWindowLimiter, type AIContext, type AIProvider, type FetchLike,
} from './index';

const ctx: AIContext = {
  language: 'pt', giverName: 'Bert', receiverName: 'Ana', occasion: 'Aniversário de namoro', title: 'Nossa História',
  templateName: 'Nossa história', templateStyle: 'Nostálgico', planCode: 'PREMIUM',
  texts: [{ kind: 'letter', body: 'Querida Ana' }],
  media: [{ ref: 'img_1', kind: 'IMAGE', caption: 'Praia' }, { ref: 'img_2', kind: 'IMAGE' }],
};
const baseline: Experience = experienceSchema.parse({
  title: 'Nossa História', palette: ['#F8E8ED', '#FFFFFF', '#D88AA5'],
  blocks: [
    { id: 'c', type: 'cover', title: 'Nossa História' },
    { id: 'g', type: 'gallery', items: [{ mediaId: 'A' }, { mediaId: 'B' }] },
    { id: 'f', type: 'finale', title: 'Fim', message: 'Obrigado' },
    { id: 'x', type: 'closing', message: 'Até já' },
  ],
});
const goodJson = JSON.stringify({
  title: 'Nossa História de Amor', theme: 'nostalgic', palette: ['#FBF4EA', '#FFFDFB', '#C98B8B'],
  sections: [{ kind: 'cover' }, { kind: 'gallery', mediaRefs: ['img_2', 'img_1', 'img_999'] }, { kind: 'finale' }, { kind: 'closing' }],
  decorations: ['petals', 'lanterns'], frames: ['polaroid'], messages: ['Cada dia contigo conta.'], animations: ['dreamy'],
  interactiveElements: [{ kind: 'secret', label: 'Toca aqui', text: 'Amo-te.' }], revelations: [{ label: 'Primeiro', text: 'Obrigado.' }],
});
const providerReturning = (text: string): AIProvider => ({ name: 'groq', model: 'm', generate: async () => ({ text, model: 'm' }) });
const jsonResponse = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('OutputValidator', () => {
  it('extrai JSON de cercas de código e texto à volta', () => {
    expect(OutputValidator.extractJson('Aqui:\n```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });
  it('remove HTML e referências de media inventadas', () => {
    const raw = goodJson.replace('Cada dia contigo conta.', '<script>alert(1)</script>Olá');
    const { suggestion, warnings } = OutputValidator.parseSuggestion(raw, new Set(['img_1', 'img_2']));
    expect(suggestion.messages[0]).toBe('alert(1)Olá');
    expect(suggestion.sections[1]!.mediaRefs).toEqual(['img_2', 'img_1']);
    expect(warnings[0]).toMatch(/1 referência/);
  });
  it('rejeita estrutura inválida', () => {
    expect(() => OutputValidator.parseSuggestion('{"title":"x","theme":"inexistente"}', new Set())).toThrow(AIError);
    expect(() => OutputValidator.parseSuggestion('sem json', new Set())).toThrow(/JSON/);
  });
});

describe('PromptManager', () => {
  it('só permite blocos do plano e instrui a não inventar memórias', () => {
    const essential = PromptManager.system('suggest_experience', { ...ctx, planCode: 'ESSENTIAL' }).system;
    expect(essential).toMatch(/NUNCA inventes memórias/);
    expect(essential).not.toMatch(/surprises/);
  });
  it('o prompt do utilizador não contém ficheiros, só refs e legendas', () => {
    const user = PromptManager.user('suggest_experience', ctx, { tone: 'romantic' });
    expect(user).toContain('img_1');
    expect(user).not.toMatch(/base64|\.jpg|\.mp4/);
  });
});

describe('AIOrchestrator', () => {
  const refToMediaId = { img_1: 'A', img_2: 'B' };
  it('modo demo: nunca chama o fornecedor', async () => {
    const generate = vi.fn();
    const o = new AIOrchestrator({ demoMode: true, service: new AIService({ name: 'groq', model: 'm', generate }, { maxRetries: 0 }) });
    const r = await o.run({ task: 'suggest_experience', tone: 'romantic', context: ctx, consentExternal: true, baseline, refToMediaId });
    expect(generate).not.toHaveBeenCalled();
    expect(r.mode).toBe('local');
  });
  it('sem consentimento: usa o compositor local', async () => {
    const generate = vi.fn();
    const o = new AIOrchestrator({ demoMode: false, service: new AIService({ name: 'groq', model: 'm', generate }, { maxRetries: 0 }) });
    const r = await o.run({ task: 'suggest_titles', tone: 'romantic', context: ctx, consentExternal: false });
    expect(generate).not.toHaveBeenCalled();
    expect(r.mode).toBe('local');
    expect(r.warnings.join(' ')).toMatch(/consentimento/);
  });
  it('com consentimento: aplica a sugestão, reordena fotos e respeita o plano', async () => {
    const o = new AIOrchestrator({ demoMode: false, service: new AIService(providerReturning(goodJson), { maxRetries: 0 }) });
    const r = await o.run({ task: 'suggest_experience', tone: 'romantic', context: ctx, consentExternal: true, baseline, refToMediaId });
    expect(r.mode).toBe('external');
    if (r.kind !== 'experience') throw new Error('esperava experiência');
    const gallery = r.experience.blocks.find((b) => b.type === 'gallery');
    expect(gallery?.type === 'gallery' && gallery.items.map((i) => i.mediaId)).toEqual(['B', 'A']);
    expect(r.experience.decorations).toEqual(['petals']); // lanterns exige EXCLUSIVE
    expect(r.experience.blocks[0]!.type).toBe('cover');
    expect(r.experience.blocks.at(-1)!.type).toBe('closing');
    expect(r.experience.blocks.some((b) => b.type === 'secret')).toBe(true);
  });
  it('resposta inválida da IA → fallback local', async () => {
    const o = new AIOrchestrator({ demoMode: false, service: new AIService(providerReturning('isto não é json'), { maxRetries: 0 }) });
    const r = await o.run({ task: 'suggest_experience', tone: 'romantic', context: ctx, consentExternal: true, baseline, refToMediaId });
    expect(r.mode).toBe('local');
  });
  it('texto local não inventa memórias (deixa marcadores)', async () => {
    const o = new AIOrchestrator({ demoMode: true });
    const r = await o.run({ task: 'write_letter', tone: 'romantic', context: ctx, consentExternal: false });
    if (r.kind !== 'text') throw new Error('texto');
    expect(r.suggestions[0]).toMatch(/\[Escreva aqui uma memória/);
  });
});

describe('AIService (retry e timeout)', () => {
  it('repete apenas erros transitórios, com limite', async () => {
    const generate = vi.fn().mockRejectedValueOnce(new AIError('PROVIDER', 'x', true, 503)).mockResolvedValue({ text: '{}', model: 'm' });
    const svc = new AIService({ name: 'groq', model: 'm', generate }, { maxRetries: 1, sleep: async () => {} });
    await svc.generate({ system: 's', user: 'u' });
    expect(generate).toHaveBeenCalledTimes(2);
  });
  it('não repete erros permanentes', async () => {
    const generate = vi.fn().mockRejectedValue(new AIError('PROVIDER', 'x', false, 401));
    const svc = new AIService({ name: 'groq', model: 'm', generate }, { maxRetries: 3, sleep: async () => {} });
    await expect(svc.generate({ system: 's', user: 'u' })).rejects.toThrow();
    expect(generate).toHaveBeenCalledTimes(1);
  });
  it('desiste ao fim de maxRetries', async () => {
    const generate = vi.fn().mockRejectedValue(new AIError('TIMEOUT', 't', true));
    const svc = new AIService({ name: 'groq', model: 'm', generate }, { maxRetries: 1, sleep: async () => {} });
    await expect(svc.generate({ system: 's', user: 'u' })).rejects.toMatchObject({ code: 'TIMEOUT' });
    expect(generate).toHaveBeenCalledTimes(2);
  });
});

describe('providers (HTTP simulado)', () => {
  it('Gemini: lê candidates e envia a chave por cabeçalho (não na URL)', async () => {
    const fetchImpl = vi.fn<FetchLike>().mockResolvedValue(jsonResponse({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }));
    const p = new GeminiProvider({ apiKey: 'k', timeoutMs: 1000, fetchImpl });
    expect((await p.generate({ system: 's', user: 'u', json: true })).text).toBe('{"ok":true}');
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).not.toContain('k=');
    expect((init!.headers as Record<string, string>)['x-goog-api-key']).toBe('k');
  });
  it('Groq e OpenRouter: formato OpenAI; JSON mode só no Groq', async () => {
    const fetchImpl = vi.fn<FetchLike>().mockImplementation(async () => jsonResponse({ choices: [{ message: { content: 'ok' } }] }));
    await new GroqProvider({ apiKey: 'k', timeoutMs: 1000, fetchImpl }).generate({ system: 's', user: 'u', json: true });
    await new OpenRouterProvider({ apiKey: 'k', timeoutMs: 1000, fetchImpl }).generate({ system: 's', user: 'u', json: true });
    expect(JSON.parse(String(fetchImpl.mock.calls[0]![1]!.body)).response_format).toBeDefined();
    expect(JSON.parse(String(fetchImpl.mock.calls[1]![1]!.body)).response_format).toBeUndefined();
  });
  it('429 é transitório; 401 não', async () => {
    const p429 = new GroqProvider({ apiKey: 'k', timeoutMs: 1000, fetchImpl: async () => jsonResponse({}, 429) });
    await expect(p429.generate({ system: 's', user: 'u' })).rejects.toMatchObject({ retryable: true });
    const p401 = new GroqProvider({ apiKey: 'k', timeoutMs: 1000, fetchImpl: async () => jsonResponse({}, 401) });
    await expect(p401.generate({ system: 's', user: 'u' })).rejects.toMatchObject({ retryable: false });
  });
  it('timeout converte-se em AIError TIMEOUT', async () => {
    const fetchImpl: FetchLike = (_u, init) => new Promise((_res, rej) => init!.signal!.addEventListener('abort', () => rej(Object.assign(new Error('abort'), { name: 'AbortError' }))));
    const p = new GroqProvider({ apiKey: 'k', timeoutMs: 20, fetchImpl });
    await expect(p.generate({ system: 's', user: 'u' })).rejects.toMatchObject({ code: 'TIMEOUT' });
  });
  it('factory troca de fornecedor só por configuração', () => {
    const env = { AI_PROVIDER: 'groq' as const, AI_TIMEOUT_MS: 1000, GROQ_API_KEY: 'k', GEMINI_API_KEY: 'g' };
    expect(AIProviderFactory.create(env).name).toBe('groq');
    expect(AIProviderFactory.create({ ...env, AI_PROVIDER: 'gemini' }).name).toBe('gemini');
    expect(() => AIProviderFactory.create({ ...env, AI_PROVIDER: 'openrouter' })).toThrow(/Chave/);
    expect(AIProviderFactory.hasKey(env, 'openrouter')).toBe(false);
  });
});

describe('SlidingWindowLimiter', () => {
  it('limita por chave e liberta após a janela', () => {
    let t = 0;
    const l = new SlidingWindowLimiter(2, 1000, () => t);
    expect([l.tryConsume('u'), l.tryConsume('u'), l.tryConsume('u')]).toEqual([true, true, false]);
    expect(l.tryConsume('outro')).toBe(true);
    t = 1500;
    expect(l.tryConsume('u')).toBe(true);
  });
});
