import type { BlockDto } from '@/indexer-sdk/model/blockDto'

/** CometBFT BlockIDFlag of a validator that signed the block (precommit for it) */
const BLOCK_ID_FLAG_COMMIT = 2

/**
 * Time at which the block was committed, in milliseconds.
 *
 * The header time of a CometBFT block (BFT time) is the commit time of the PREVIOUS block, so it
 * lags one block interval behind. The indexer stores the commit of the block itself (/commit at
 * the same height): the median of its signature timestamps is the commit time, which CometBFT will
 * itself use as the header time of the next block.
 *
 * Falls back to the header time when the block has no commit signature.
 */
export function blockCommitMilliseconds(block: Pick<BlockDto, 'milliseconds' | 'signatures'>): number {
    const timestamps = (block.signatures ?? [])
        .filter((sig) => sig.blockIdFlag === BLOCK_ID_FLAG_COMMIT && sig.milliseconds > 0)
        .map((sig) => sig.milliseconds)
        .sort((a, b) => a - b)
    if (timestamps.length === 0) {
        return block.milliseconds
    }
    return timestamps[Math.floor((timestamps.length - 1) / 2)]
}

export function blockCommitTime(block: Pick<BlockDto, 'milliseconds' | 'signatures'>): Date {
    return new Date(blockCommitMilliseconds(block))
}
