import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { assertSafeKey, type StorageAdapter } from './types';

export interface S3Options { endpoint?: string; region: string; bucket: string; accessKeyId: string; secretAccessKey: string }

/** Cloudflare R2 ou qualquer armazenamento compatível com S3. O bucket deve ser PRIVADO. */
export class S3Storage implements StorageAdapter {
  readonly driver = 's3' as const;
  private readonly client: S3Client;
  constructor(private readonly opts: S3Options) {
    this.client = new S3Client({
      region: opts.region, endpoint: opts.endpoint, forcePathStyle: !!opts.endpoint,
      credentials: { accessKeyId: opts.accessKeyId, secretAccessKey: opts.secretAccessKey },
    });
  }
  async putFile(key: string, filePath: string, contentType: string) {
    assertSafeKey(key);
    const { size } = await import('node:fs/promises').then((fs) => fs.stat(filePath));
    await this.client.send(new PutObjectCommand({ Bucket: this.opts.bucket, Key: key, Body: createReadStream(filePath), ContentLength: size, ContentType: contentType }));
  }
  async putBuffer(key: string, data: Buffer, contentType: string) {
    assertSafeKey(key);
    await this.client.send(new PutObjectCommand({ Bucket: this.opts.bucket, Key: key, Body: data, ContentType: contentType }));
  }
  async size(key: string) {
    assertSafeKey(key);
    const r = await this.client.send(new HeadObjectCommand({ Bucket: this.opts.bucket, Key: key }));
    return Number(r.ContentLength ?? 0);
  }
  async read(key: string, range?: { start: number; end: number }) {
    assertSafeKey(key);
    const r = await this.client.send(new GetObjectCommand({ Bucket: this.opts.bucket, Key: key, Range: range ? `bytes=${range.start}-${range.end}` : undefined }));
    return r.Body as Readable;
  }
  async delete(key: string) {
    assertSafeKey(key);
    await this.client.send(new DeleteObjectCommand({ Bucket: this.opts.bucket, Key: key }));
  }
  async exists(key: string) { try { await this.size(key); return true; } catch { return false; } }
}
