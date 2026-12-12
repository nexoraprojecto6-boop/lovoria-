import { getEnv } from '../../config/env';
import { LocalStorage } from './local';
import { S3Storage } from './s3';
import type { StorageAdapter } from './types';

let instance: StorageAdapter | undefined;
export function getStorage(): StorageAdapter {
  if (instance) return instance;
  const env = getEnv();
  instance = env.STORAGE_DRIVER === 's3'
    ? new S3Storage({ endpoint: env.S3_ENDPOINT, region: env.S3_REGION, bucket: env.S3_BUCKET!, accessKeyId: env.S3_ACCESS_KEY_ID!, secretAccessKey: env.S3_SECRET_ACCESS_KEY! })
    : new LocalStorage(env.STORAGE_LOCAL_DIR);
  return instance;
}
/** Apenas para testes. */
export function setStorage(s: StorageAdapter | undefined) { instance = s; }
export * from './types';
export { LocalStorage } from './local';
export { S3Storage } from './s3';
