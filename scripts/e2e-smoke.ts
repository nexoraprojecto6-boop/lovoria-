/**
 * Teste de fumo ponta-a-ponta contra uma API REAL em execução (com PostgreSQL e seed aplicados).
 * Uso: pnpm db:seed && pnpm dev   (noutro terminal)   →   pnpm e2e
 * Variáveis: API_URL (http://localhost:4000), E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD (= SEED_*).
 */
const API = process.env.API_URL ?? 'http://localhost:4000';
const ADMIN = { email: process.env.E2E_ADMIN_EMAIL ?? process.env.SEED_ADMIN_EMAIL ?? 'admin@lovoria.local', password: process.env.E2E_ADMIN_PASSWORD ?? process.env.SEED_ADMIN_PASSWORD ?? '' };

let failed = 0;
const ok = (name: string, cond: unknown, extra = '') => { console.log(`${cond ? '✓' : '✗'} ${name}${cond ? '' : ` ${extra}`}`); if (!cond) failed++; };

async function call(method: string, path: string, opts: { token?: string; body?: unknown; form?: FormData; headers?: Record<string, string> } = {}) {
  const headers: Record<string, string> = { ...opts.headers };
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${API}${path}`, { method, headers, body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined), redirect: 'manual' });
  const text = await res.text();
  let json: any = null; try { json = JSON.parse(text); } catch { /* binário */ }
  return { status: res.status, json, res, text };
}

// Ficheiros mínimos reais (para a validação por magic bytes)
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64');
const fileOf = (buf: Buffer, name: string, type: string) => new File([new Uint8Array(buf)], name, { type });

async function main() {
  const stamp = Date.now();
  const email = `e2e+${stamp}@example.com`;
  const password = 'SenhaForte12345';

  // --- Conta ---
  const reg = await call('POST', '/auth/register', { body: { name: 'Cliente E2E', email, password } });
  ok('registo', reg.status === 201 && reg.json.accessToken, JSON.stringify(reg.json));
  const token: string = reg.json.accessToken;
  ok('/auth/me', (await call('GET', '/auth/me', { token })).json?.user?.email === email);
  ok('login com palavra-passe errada → 401', (await call('POST', '/auth/login', { body: { email, password: 'errada12345' } })).status === 401);

  // --- Catálogo ---
  const plans = (await call('GET', '/templates/plans')).json.plans;
  ok('planos 2500/5000/10000', plans.map((p: any) => p.priceKz).join() === '2500,5000,10000', JSON.stringify(plans.map((p: any) => p.priceKz)));

  // --- Projeto ---
  const created = await call('POST', '/projects', { token, body: { templateSlug: 'nossa-historia' } });
  ok('criar projeto', created.status === 201, JSON.stringify(created.json));
  const pid: string = created.json.project.id;
  const patched = await call('PATCH', `/projects/${pid}`, { token, body: {
    giverName: 'Bert', receiverName: 'Ana', occasion: 'Aniversário de namoro', title: 'Nossa História', specialDate: '2023-02-14', language: 'pt', introMessage: 'Para ti',
    content: { texts: [{ id: 't1', kind: 'letter', body: 'Querida Ana, obrigado por tudo.' }, { id: 't2', kind: 'date', title: 'Primeiro encontro', body: 'No café', date: '2023-02-14' }] },
  } });
  ok('guardar informações e textos', patched.status === 200 && patched.json.project.status === 'IN_CREATION', JSON.stringify(patched.json));
  ok('modelo premium → plano de referência PREMIUM', patched.json.project.planCode === 'PREMIUM');

  // --- Isolamento entre utilizadores ---
  const other = await call('POST', '/auth/register', { body: { name: 'Outro', email: `o+${stamp}@example.com`, password } });
  ok('projeto alheio → 404', (await call('GET', `/projects/${pid}`, { token: other.json.accessToken })).status === 404);

  // --- Uploads ---
  const form = new FormData();
  form.append('files', fileOf(PNG, 'foto1.png', 'image/png'));
  form.append('files', fileOf(PNG, 'foto2.png', 'image/png'));
  form.append('files', fileOf(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), 'evil.png', 'image/png'));
  form.append('files', fileOf(Buffer.from('MZ\x90\x00'.padEnd(64, '\0'), 'latin1'), 'virus.jpg', 'image/jpeg'));
  const up = await call('POST', `/projects/${pid}/media`, { token, form });
  ok('upload aceita 2 imagens reais', up.json?.created?.length === 2, JSON.stringify(up.json));
  ok('upload rejeita SVG e executável disfarçados', up.json?.rejected?.length === 2, JSON.stringify(up.json?.rejected));
  const media: any[] = up.json.created;
  const mediaUrl: string = media[0].url;
  const img = await fetch(mediaUrl);
  ok('media por URL assinada (image/png)', img.status === 200 && img.headers.get('content-type') === 'image/png');
  ok('media com assinatura adulterada → 403', (await fetch(mediaUrl.replace(/s=[0-9a-f]+/, 's=00'))).status === 403);
  const part = await fetch(mediaUrl, { headers: { Range: 'bytes=0-7' } });
  ok('suporte a Range (206)', part.status === 206 && (await part.arrayBuffer()).byteLength === 8);
  ok('reordenar media', (await call('PUT', `/projects/${pid}/media-order`, { token, body: { order: [media[1].id, media[0].id] } })).status === 200);
  ok('legenda', (await call('PATCH', `/projects/${pid}/media/${media[0].id}`, { token, body: { caption: 'Praia' } })).json?.media?.caption === 'Praia');

  // --- Vídeo não cabe se o plano for Essencial ---
  const vform = new FormData();
  vform.append('files', fileOf(Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom'), Buffer.alloc(32)]), 'v.mp4', 'video/mp4'));
  ok('vídeo aceite no plano Premium', (await call('POST', `/projects/${pid}/media`, { token, form: vform })).json?.created?.length === 1);

  // --- IA (modo local/demonstração) ---
  const ai = await call('POST', `/projects/${pid}/ai`, { token, body: { task: 'suggest_experience', tone: 'romantic', consentExternal: true } });
  ok('IA em modo demo devolve experiência local', ai.status === 200 && ai.json.mode === 'local' && ai.json.kind === 'experience', JSON.stringify(ai.json).slice(0, 200));
  const titles = await call('POST', `/projects/${pid}/ai`, { token, body: { task: 'suggest_titles', tone: 'romantic' } });
  ok('IA: títulos', titles.json?.suggestions?.length === 5);

  // --- Pré-visualização ---
  const prev = await call('GET', `/projects/${pid}/preview`, { token });
  ok('pré-visualização válida (sem violações)', prev.status === 200 && prev.json.planViolations.length === 0 && prev.json.experience.blocks.length >= 4, JSON.stringify(prev.json).slice(0, 200));

  // --- Publicar sem pagar não é possível ---
  ok('publicar sem pagamento → 422', (await call('POST', `/projects/${pid}/publish`, { token, body: {} })).status === 422);

  // --- Checkout com plano Essencial falha (vídeo/linha do tempo), com Premium passa ---
  const bad = await call('POST', `/projects/${pid}/checkout`, { token, body: { planCode: 'ESSENTIAL' } });
  ok('checkout Essencial rejeitado por recursos fora do plano', bad.status === 422, JSON.stringify(bad.json));
  const co = await call('POST', `/projects/${pid}/checkout`, { token, body: { planCode: 'PREMIUM', couponCode: 'BEMVINDO10' } });
  ok('checkout Premium com cupão de 10% = 4500 Kz', co.status === 201 && co.json.payment.amountKz === 4500 && co.json.payment.status === 'PENDING', JSON.stringify(co.json));
  const ref: string = co.json.payment.reference;
  ok('pagamento NÃO é confirmado automaticamente', (await call('GET', `/projects/${pid}`, { token })).json.project.status === 'AWAITING_PAYMENT');
  const wh = await call('POST', '/payments/webhook', { headers: { 'content-type': 'application/json' }, body: { reference: ref, status: 'CONFIRMED', providerRef: 'x', amountKz: 4500 } });
  ok('webhook sem assinatura → 400', wh.status === 400);
  ok('utilizador comum não confirma pagamentos', (await call('POST', '/admin/payments/x/confirm', { token, body: {} })).status === 403);

  // --- Administração ---
  if (!ADMIN.password) { console.log('! sem E2E_ADMIN_PASSWORD: passos de administração ignorados'); }
  else {
    const al = await call('POST', '/auth/login', { body: ADMIN });
    ok('login do administrador', al.status === 200 && al.json.user.role === 'ADMIN', JSON.stringify(al.json));
    const at: string = al.json.accessToken;
    const list = await call('GET', '/admin/payments?status=PENDING', { token: at });
    const pay = list.json.payments.find((p: any) => p.reference === ref);
    ok('admin vê o pagamento pendente', !!pay);
    ok('admin confirma o pagamento', (await call('POST', `/admin/payments/${pay.id}/confirm`, { token: at, body: {} })).json?.payment?.status === 'CONFIRMED');
    ok('confirmar duas vezes é idempotente', (await call('POST', `/admin/payments/${pay.id}/confirm`, { token: at, body: {} })).json?.payment?.status === 'CONFIRMED');
    ok('projeto passa a PAID', (await call('GET', `/projects/${pid}`, { token })).json.project.status === 'PAID');
    const stats = await call('GET', '/admin/stats', { token: at });
    ok('estatísticas do admin', stats.status === 200 && stats.json.revenueKz >= 4500, JSON.stringify(stats.json));

    // --- Publicação e presente público ---
    ok('código de acesso só no plano Exclusivo', (await call('POST', `/projects/${pid}/publish`, { token, body: { passcode: 'abcd1234' } })).status === 422);
    const pub = await call('POST', `/projects/${pid}/publish`, { token, body: { expiresInDays: 30 } });
    ok('publicar', pub.status === 200 && /^nossa-historia-[a-z0-9]{12}$/.test(pub.json.slug), JSON.stringify(pub.json));
    const slug: string = pub.json.slug;
    const gift = await call('GET', `/g/${slug}`);
    ok('presente público abre sem conta', gift.status === 200 && gift.json.experience.blocks.length > 0 && Object.keys(gift.json.media).length === 3, JSON.stringify(gift.json).slice(0, 200));
    ok('presente é noindex e no-store', /noindex/.test(gift.res.headers.get('x-robots-tag') ?? '') && gift.res.headers.get('cache-control') === 'no-store');
    const gm = Object.values<any>(gift.json.media)[0]!;
    ok('media do presente público acessível', (await fetch(gm.url)).status === 200);
    ok('denúncia', (await call('POST', `/g/${slug}/report`, { body: { reason: 'abuse', details: 'teste' } })).status === 201);
    ok('admin vê a denúncia', (await call('GET', '/admin/reports', { token: at })).json.reports.some((r: any) => r.gift.slug === slug));

    // --- Despublicar / expirar ---
    ok('despublicar', (await call('POST', `/projects/${pid}/unpublish`, { token, body: {} })).status === 200);
    ok('presente despublicado → 404', (await call('GET', `/g/${slug}`)).status === 404);
    ok('media do presente despublicado deixa de ser servida', (await fetch(gm.url)).status === 404);

    // --- Reembolso ---
    ok('reembolso despublica e reabre pagamento', (await call('POST', `/admin/payments/${pay.id}/refund`, { token: at, body: {} })).json?.payment?.status === 'REFUNDED');
    ok('projeto volta a AWAITING_PAYMENT', (await call('GET', `/projects/${pid}`, { token })).json.project.status === 'AWAITING_PAYMENT');

    // --- Bloqueio ---
    const users = await call('GET', `/admin/users?q=${encodeURIComponent(`o+${stamp}@`)}`, { token: at });
    const target = users.json.users[0];
    ok('admin bloqueia utilizador', (await call('POST', `/admin/users/${target.id}/block`, { token: at, body: {} })).status === 200);
    ok('utilizador bloqueado perde o acesso', (await call('GET', '/auth/me', { token: other.json.accessToken })).status === 403);
  }

  // --- Duplicar e eliminar ---
  const dup = await call('POST', `/projects/${pid}/duplicate`, { token, body: {} });
  ok('duplicar copia ficheiros', dup.status === 201 && dup.json.project.media.length === 3 && dup.json.project.id !== pid, JSON.stringify(dup.json).slice(0, 200));
  ok('eliminar projeto', (await call('DELETE', `/projects/${dup.json.project.id}`, { token })).status === 204);
  ok('projeto eliminado → 404', (await call('GET', `/projects/${dup.json.project.id}`, { token })).status === 404);
  ok('eliminar o original', (await call('DELETE', `/projects/${pid}`, { token })).status === 204);
  ok('histórico de pagamentos mantém-se', (await call('GET', '/payments', { token })).json.payments.length >= 1);

  console.log(failed ? `\n✗ ${failed} verificação(ões) falharam` : '\n✓ Todas as verificações passaram');
  process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
