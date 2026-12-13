import type { Mood } from './design';

/**
 * Catálogo de faixas de música de fundo (opcional).
 *
 * O sistema NUNCA fica sem música: se não houver faixa verificada para o humor, o renderer usa o
 * ambiente generativo (sintetizado no browser, sem ficheiros nem direitos de autor).
 *
 * Para adicionar faixas reais:
 *  1. Descarregue a faixa de uma fonte com licença que permita uso comercial (CC0, ou CC BY com atribuição).
 *  2. Guarde o ficheiro em apps/web/public/audio/<id>.mp3 (ou no bucket/CDN e ajuste `url`).
 *  3. Preencha TODOS os campos de licença e só então ponha `verified: true`.
 * Faixas com verified:false nunca são servidas.
 */
export interface AudioTrack {
  id: string;
  title: string;
  artist: string;
  moods: readonly Mood[];
  url: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  /** Texto de atribuição exigido pela licença (CC BY). Mostrado na página de créditos. */
  attribution?: string;
  verified: boolean;
}

export const AUDIO_TRACKS: readonly AudioTrack[] = [];

export const tracksForMood = (mood: Mood): AudioTrack[] => AUDIO_TRACKS.filter((t) => t.verified && t.moods.includes(mood));
