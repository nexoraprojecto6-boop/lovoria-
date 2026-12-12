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
