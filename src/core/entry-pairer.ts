import { TextBlock, PairedEntry } from '../types/index.js';
import { APP_CONFIG } from '../utils/config.js';

export interface PairingResult {
  pairedEntries: PairedEntry[];
  unpairedLeft: TextBlock[];
  unpairedRight: TextBlock[];
}

/**
 * Match left-column English entries with right-column Tamil translation lines.
 * Uses entry-boundary partitioning to ensure each headword receives its exact Tamil definition.
 */
export function pairEntries(
  leftBlocks: TextBlock[],
  rightBlocks: TextBlock[],
  pageNumber: number,
  tolerance: number = APP_CONFIG.ENTRY_Y_OVERLAP_TOLERANCE
): PairingResult {
  const pairedEntries: PairedEntry[] = [];
  const usedRightIndices = new Set<number>();

  for (let i = 0; i < leftBlocks.length; i++) {
    const left = leftBlocks[i];
    const nextLeft = i < leftBlocks.length - 1 ? leftBlocks[i + 1] : null;

    // Define upper and lower bounds for the current entry's Tamil definitions
    const yTop = left.yStart - tolerance;
    const yBottom = nextLeft ? nextLeft.yStart - 6 : left.yEnd + tolerance;

    const matchingRightBlocks: TextBlock[] = [];

    for (let j = 0; j < rightBlocks.length; j++) {
      if (usedRightIndices.has(j)) continue;

      const right = rightBlocks[j];
      const midY = (right.yStart + right.yEnd) / 2;

      if (midY >= yTop && midY <= yBottom) {
        matchingRightBlocks.push(right);
        usedRightIndices.add(j);
      }
    }

    let combinedTamil: TextBlock;
    if (matchingRightBlocks.length > 0) {
      combinedTamil = mergeBlocks(matchingRightBlocks, 'right');
    } else {
      combinedTamil = {
        items: [],
        column: 'right',
        yStart: left.yStart,
        yEnd: left.yEnd,
        xStart: 0,
        xEnd: 0,
        text: ''
      };
    }

    pairedEntries.push({
      id: `p${pageNumber}-e${i + 1}`,
      pageNumber,
      english: left,
      tamil: combinedTamil
    });
  }

  const unpairedRight: TextBlock[] = [];
  for (let j = 0; j < rightBlocks.length; j++) {
    if (!usedRightIndices.has(j)) {
      unpairedRight.push(rightBlocks[j]);
    }
  }

  return {
    pairedEntries,
    unpairedLeft: [],
    unpairedRight
  };
}

function mergeBlocks(blocks: TextBlock[], column: 'left' | 'right'): TextBlock {
  const items = blocks.flatMap(b => b.items);
  const yStart = Math.min(...blocks.map(b => b.yStart));
  const yEnd = Math.max(...blocks.map(b => b.yEnd));
  const xStart = Math.min(...blocks.map(b => b.xStart));
  const xEnd = Math.max(...blocks.map(b => b.xEnd));
  const text = blocks.map(b => b.text).join('\n');

  return {
    items,
    column,
    yStart,
    yEnd,
    xStart,
    xEnd,
    text
  };
}
