import type { ErrorRequestHandler, RequestHandler } from 'express';
import { MulterError } from 'multer';
import { HttpError } from '../utils/errors';
import { logger } from '../utils/logger';

export const notFoundHandler: RequestHandler = (_req, res) => { res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Rota não encontrada' } }); };

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: { code: err.code ?? 'ERROR', message: err.message, details: err.details } });
    return;
  }
  if (err instanceof MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Ficheiro demasiado grande' : err.code === 'LIMIT_FILE_COUNT' ? 'Demasiados ficheiros num só envio' : 'Erro no envio do ficheiro';
    res.status(400).json({ error: { code: err.code, message } });
    return;
  }
  if ((err as { type?: string })?.type === 'entity.too.large') { res.status(413).json({ error: { code: 'TOO_LARGE', message: 'Pedido demasiado grande' } }); return; }
  if (err instanceof SyntaxError && 'body' in err) { res.status(400).json({ error: { code: 'BAD_JSON', message: 'JSON inválido' } }); return; }
  // Erro inesperado: nunca expor detalhes internos nem o corpo do pedido.
  logger.error('unhandled_error', { method: req.method, path: req.path, errName: (err as Error)?.name, errMsg: String((err as Error)?.message).slice(0, 200) });
  res.status(500).json({ error: { code: 'INTERNAL', message: 'Ocorreu um erro inesperado. Tente novamente.' } });
};
