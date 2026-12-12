import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { getEnv } from './config/env';

let client: PrismaClient | undefined;
export function getDb(): PrismaClient {
  if (!client) client = new PrismaClient({ adapter: new PrismaPg({ connectionString: getEnv().DATABASE_URL }) });
  return client;
}
export type Db = PrismaClient;
