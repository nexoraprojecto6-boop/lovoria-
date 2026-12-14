export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string, public details?: unknown) { super(message); }
}

let accessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;
export const setAccessToken = (t: string | null) => { accessToken = t; };
export const getAccessToken = () => accessToken;

export async function refreshSession(): Promise<{ accessToken: string; user: AuthUserDto } | null> {
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, { method: 'POST', credentials: 'include', headers: { 'X-Requested-With': 'lovoria' } });
    if (!res.ok) return null;
    const data = await res.json();
    accessToken = data.accessToken;
    return data;
  } catch { return null; }
}

export interface AuthUserDto { id: string; name: string; email: string; role: 'USER' | 'ADMIN' }

interface Opts { method?: string; body?: unknown; auth?: boolean; headers?: Record<string, string>; signal?: AbortSignal }

async function raw(path: string, opts: Opts): Promise<Response> {
  const headers: Record<string, string> = { ...opts.headers };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (opts.auth !== false && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return fetch(`${API_URL}${path}`, { method: opts.method ?? (opts.body !== undefined ? 'POST' : 'GET'), headers, credentials: 'include', body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined, signal: opts.signal });
}

export async function api<T = unknown>(path: string, opts: Opts = {}): Promise<T> {
  let res: Response;
  try { res = await raw(path, opts); } catch { throw new ApiError(0, 'Sem ligação ao servidor. Verifique a sua internet e tente novamente.', 'NETWORK'); }
  if (res.status === 401 && opts.auth !== false) {
    refreshPromise ??= refreshSession().then((r) => r?.accessToken ?? null).finally(() => { refreshPromise = null; });
    if (await refreshPromise) res = await raw(path, opts);
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data?.error?.message ?? 'Ocorreu um erro. Tente novamente.', data?.error?.code, data?.error?.details ?? data);
  return data as T;
}

export interface UploadResult { created: MediaDto[]; rejected: { name: string; reason: string }[] }
export interface MediaDto { id: string; kind: 'IMAGE' | 'VIDEO' | 'AUDIO'; caption: string | null; position: number; mimeType: string; sizeBytes: number; name: string; url: string }

/** Envio com barra de progresso (XHR, porque fetch não expõe progresso de upload). */
export function uploadMedia(projectId: string, files: File[], onProgress: (pct: number) => void): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_URL}/projects/${projectId}/media`);
    xhr.withCredentials = true;
    if (accessToken) xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onerror = () => reject(new ApiError(0, 'Falha de ligação durante o envio.', 'NETWORK'));
    xhr.onload = () => {
      let data: any = {};
      try { data = JSON.parse(xhr.responseText); } catch { /* vazio */ }
      if (xhr.status === 201 || (xhr.status === 400 && data.rejected)) resolve({ created: data.created ?? [], rejected: data.rejected ?? [] });
      else reject(new ApiError(xhr.status, data?.error?.message ?? 'Falha no envio.', data?.error?.code));
    };
    const fd = new FormData();
    files.forEach((f) => fd.append('files', f));
    xhr.send(fd);
  });
}

// ---------------------------------------------------------------------------
// Envio rápido de ficheiros grandes: partes de 5 MB enviadas em paralelo, com repetição automática de cada parte
// ---------------------------------------------------------------------------
async function authFetch(path: string, init: RequestInit): Promise<Response> {
  const go = () => fetch(`${API_URL}${path}`, { ...init, credentials: 'include', headers: { ...(init.headers as Record<string, string>), ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) } });
  let res = await go();
  if (res.status === 401) {
    refreshPromise ??= refreshSession().then((r) => r?.accessToken ?? null).finally(() => { refreshPromise = null; });
    if (await refreshPromise) res = await go();
  }
  return res;
}

const SMALL_FILE = 6 * 1024 * 1024;
const PARALLEL = 4;

/** Envia um ficheiro (pequeno: pedido único; grande: por partes em paralelo). `intent: 'audio'` para gravações de voz. */
export async function uploadFile(projectId: string, file: File, onProgress: (pct: number) => void, intent: 'auto' | 'audio' = 'auto'): Promise<UploadResult> {
  if (file.size <= SMALL_FILE && intent === 'auto') return uploadMedia(projectId, [file], onProgress);
  const init = await api<{ uploadId: string; chunkSize: number; total: number }>(`/projects/${projectId}/media/uploads`, { body: { name: file.name || 'gravacao', size: file.size, intent } });
  const sent = new Array<number>(init.total).fill(0);
  const report = () => onProgress(Math.min(99, Math.round((sent.reduce((a, b) => a + b, 0) / file.size) * 100)));
  let next = 0;
  const worker = async () => {
    for (;;) {
      const i = next++;
      if (i >= init.total) return;
      const start = i * init.chunkSize, end = Math.min(file.size, start + init.chunkSize);
      let lastErr: unknown;
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          const res = await authFetch(`/projects/${projectId}/media/uploads/${encodeURIComponent(init.uploadId)}/${i}`, { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' }, body: file.slice(start, end) });
          if (!res.ok) { const d = await res.json().catch(() => ({})); throw new ApiError(res.status, d?.error?.message ?? 'Falha ao enviar uma parte.', d?.error?.code); }
          sent[i] = end - start; report(); lastErr = undefined; break;
        } catch (e) {
          lastErr = e;
          if (e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 429) throw e;
          await new Promise((r) => setTimeout(r, 400 * 2 ** attempt));
        }
      }
      if (lastErr) throw lastErr instanceof ApiError ? lastErr : new ApiError(0, 'Falha de ligação durante o envio.', 'NETWORK');
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL, init.total) }, worker));
  const res = await authFetch(`/projects/${projectId}/media/uploads/${encodeURIComponent(init.uploadId)}/complete`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  const data = await res.json().catch(() => ({}));
  onProgress(100);
  if (res.status === 201 || (res.status === 400 && data.rejected)) return { created: data.created ?? [], rejected: data.rejected ?? [] };
  throw new ApiError(res.status, data?.error?.message ?? 'Falha ao concluir o envio.', data?.error?.code);
}

/** Envio do comprovativo de pagamento (fotografia + ID da transação) com progresso. */
export function uploadProof(paymentId: string, data: { file: File; txId: string; method: 'MULTICAIXA' | 'KWIK' }, onProgress: (pct: number) => void): Promise<{ payment: { id: string; status: string } }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_URL}/payments/${paymentId}/proof`);
    xhr.withCredentials = true;
    if (accessToken) xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onerror = () => reject(new ApiError(0, 'Falha de ligação durante o envio.', 'NETWORK'));
    xhr.onload = () => {
      let d: any = {};
      try { d = JSON.parse(xhr.responseText); } catch { /* vazio */ }
      if (xhr.status === 201) resolve(d);
      else reject(new ApiError(xhr.status, d?.error?.message ?? 'Não foi possível enviar o comprovativo.', d?.error?.code));
    };
    const fd = new FormData();
    fd.append('proof', data.file); fd.append('txId', data.txId); fd.append('method', data.method);
    xhr.send(fd);
  });
}
