import type { MediaKind } from '@lovoria/shared';

export interface Sniffed { mime: string; kind: MediaKind; ext: string }

const ascii = (b: Buffer, from: number, to: number) => b.subarray(from, to).toString('latin1');

/**
 * Deteta o tipo real do ficheiro pelos primeiros bytes ("magic numbers"),
 * ignorando o Content-Type e a extensão enviados pelo cliente.
 */
export function sniffMedia(head: Buffer): Sniffed | null {
  if (head.length < 12) return null;
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return { mime: 'image/jpeg', kind: 'IMAGE', ext: 'jpg' };
  if (ascii(head, 0, 8) === '\x89PNG\r\n\x1a\n') return { mime: 'image/png', kind: 'IMAGE', ext: 'png' };
  if (ascii(head, 0, 4) === 'GIF8') return { mime: 'image/gif', kind: 'IMAGE', ext: 'gif' };
  if (ascii(head, 0, 4) === 'RIFF') {
    const t = ascii(head, 8, 12);
    if (t === 'WEBP') return { mime: 'image/webp', kind: 'IMAGE', ext: 'webp' };
    if (t === 'WAVE') return { mime: 'audio/wav', kind: 'AUDIO', ext: 'wav' };
    return null;
  }
  if (ascii(head, 4, 8) === 'ftyp') {
    const brand = ascii(head, 8, 12);
    if (brand === 'qt  ') return { mime: 'video/quicktime', kind: 'VIDEO', ext: 'mov' };
    if (brand === 'M4A ' || brand === 'M4B ') return { mime: 'audio/mp4', kind: 'AUDIO', ext: 'm4a' };
    return { mime: 'video/mp4', kind: 'VIDEO', ext: 'mp4' };
  }
  if (head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3) {
    // EBML: WebM (vídeo). Áudio-apenas em WebM é indistinguível sem parse; tratamos como vídeo.
    return { mime: 'video/webm', kind: 'VIDEO', ext: 'webm' };
  }
  if (ascii(head, 0, 4) === 'OggS') return { mime: 'audio/ogg', kind: 'AUDIO', ext: 'ogg' };
  if (ascii(head, 0, 3) === 'ID3' || (head[0] === 0xff && (head[1]! & 0xe0) === 0xe0)) return { mime: 'audio/mpeg', kind: 'AUDIO', ext: 'mp3' };
  return null;
}

export function sanitizeFilename(name: string): string {
  // eslint-disable-next-line no-control-regex
  return name.replace(/[\\/\u0000-\u001f\u007f<>:"|?*]+/g, '_').replace(/\.{2,}/g, '.').trim().slice(0, 120) || 'ficheiro';
}
