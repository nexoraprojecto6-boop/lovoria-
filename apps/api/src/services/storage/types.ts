import type { Readable } from 'node:stream';

export interface StorageAdapter {
  readonly driver: 'local' | 's3';
  /** Guarda um ficheiro (já validado) que está em disco temporário. */
  putFile(key: string, filePath: string, contentType: string): Promise<void>;
  putBuffer(key: string, data: Buffer, contentType: string): Promise<void>;
  size(key: string): Promise<number>;
  read(key: string, range?: { start: number; end: number }): Promise<Readable>;
  delete(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}

/** Garante que a chave não escapa da raiz (sem "..", sem caminhos absolutos). */
export function assertSafeKey(key: string): void {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9/_.-]{0,250}$/.test(key) || key.includes('..') || key.includes('//')) throw new Error('Chave de armazenamento inválida');
}
