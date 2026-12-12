import { parseServerEnv, type ServerEnv } from '@lovoria/config';

let cached: ServerEnv | undefined;
export function getEnv(): ServerEnv {
  return (cached ??= parseServerEnv());
}
/** Apenas para testes. */
export function resetEnvCache() { cached = undefined; }
