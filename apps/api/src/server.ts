import { createApp } from './app';
import { getEnv } from './config/env';
import { getDb } from './db';
import { logger } from './utils/logger';

const env = getEnv();
const app = createApp();
const server = app.listen(env.API_PORT, () => logger.info('api.listening', { port: env.API_PORT, env: env.NODE_ENV }));

const shutdown = (signal: string) => {
  logger.info('api.shutdown', { signal });
  server.close(async () => { await getDb().$disconnect().catch(() => undefined); process.exit(0); });
  setTimeout(() => process.exit(1), 10_000).unref();
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
