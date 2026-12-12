import { createReadStream } from 'node:fs';
import { copyFile, mkdir, rm, stat, writeFile, access } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { assertSafeKey, type StorageAdapter } from './types';

export class LocalStorage implements StorageAdapter {
  readonly driver = 'local' as const;
  private readonly root: string;
  constructor(rootDir: string) { this.root = resolve(rootDir); }

  private pathFor(key: string): string {
    assertSafeKey(key);
    const full = resolve(this.root, key);
    if (!full.startsWith(this.root + sep)) throw new Error('Chave de armazenamento inválida');
    return full;
  }
  async putFile(key: string, filePath: string, _contentType?: string) {
    const dest = this.pathFor(key);
    await mkdir(dirname(dest), { recursive: true });
    await copyFile(filePath, dest);
  }
  async putBuffer(key: string, data: Buffer, _contentType?: string) {
    const dest = this.pathFor(key);
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, data);
  }
  async size(key: string) { return (await stat(this.pathFor(key))).size; }
  async read(key: string, range?: { start: number; end: number }) { return createReadStream(this.pathFor(key), range); }
  async delete(key: string) { await rm(this.pathFor(key), { force: true }); }
  async exists(key: string) { try { await access(this.pathFor(key)); return true; } catch { return false; } }
}
