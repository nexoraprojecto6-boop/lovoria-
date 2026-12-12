export class HttpError extends Error {
  constructor(public readonly status: number, message: string, public readonly code?: string, public readonly details?: unknown) {
    super(message);
    this.name = 'HttpError';
  }
}
export const badRequest = (m: string, details?: unknown) => new HttpError(400, m, 'BAD_REQUEST', details);
export const unauthorized = (m = 'Sessão inválida ou expirada') => new HttpError(401, m, 'UNAUTHORIZED');
export const forbidden = (m = 'Sem permissão') => new HttpError(403, m, 'FORBIDDEN');
export const notFound = (m = 'Não encontrado') => new HttpError(404, m, 'NOT_FOUND');
export const conflict = (m: string, code = 'CONFLICT') => new HttpError(409, m, code);
export const unprocessable = (m: string, details?: unknown) => new HttpError(422, m, 'UNPROCESSABLE', details);
