import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { getEnv } from './config/env';
import { getDb } from './db';
import { errorHandler, notFoundHandler } from './middleware/error';
import { globalLimiter } from './middleware/rate-limit';
import { adminRouter } from './modules/admin/admin.routes';
import { authRouter } from './modules/auth/auth.routes';
import { giftsRouter, mediaServeRouter } from './modules/gifts/gifts.routes';
import { paymentsRouter, paymentsWebhookRouter } from './modules/payments/payments.routes';
import { projectsRouter } from './modules/projects/projects.routes';
import { templatesRouter } from './modules/templates/templates.routes';
import { usersRouter } from './modules/users/users.routes';

export function createApp() {
  const env = getEnv();
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));

  const origins = env.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean);
  app.use(cors({ origin: (o, cb) => cb(null, !o || origins.includes(o)), credentials: true, allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Gift-Access'], maxAge: 600 }));
  app.use(globalLimiter);

  app.get('/health', (_req, res) => { res.json({ ok: true, service: 'lovoria-api' }); });
  app.get('/ready', async (_req, res) => {
    try { await getDb().$queryRaw`SELECT 1`; res.json({ ok: true }); } catch { res.status(503).json({ ok: false }); }
  });

  // Webhook primeiro: precisa do corpo bruto.
  app.use('/payments', paymentsWebhookRouter);
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.use('/auth', authRouter);
  app.use('/users', usersRouter);
  app.use('/templates', templatesRouter);
  app.use('/projects', projectsRouter);
  app.use('/payments', paymentsRouter);
  app.use('/g', giftsRouter);
  app.use('/media', mediaServeRouter);
  app.use('/admin', adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
