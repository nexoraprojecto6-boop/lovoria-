import { BLOCK_REGISTRY, BLOCK_TYPES, type BlockType } from '@lovoria/shared';

/** Lista pública dos componentes autorizados a aparecer numa experiência. */
export const AUTHORIZED_BLOCKS: readonly BlockType[] = BLOCK_TYPES;
export const isAuthorizedBlock = (type: string): type is BlockType => (AUTHORIZED_BLOCKS as readonly string[]).includes(type);
export const describeBlocks = () => AUTHORIZED_BLOCKS.map((t) => ({ type: t, ...BLOCK_REGISTRY[t] }));
