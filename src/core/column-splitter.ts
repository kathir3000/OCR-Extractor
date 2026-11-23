import { TextItem, TextBlock } from '../types/index.js';
import { APP_CONFIG } from '../utils/config.js';

export interface SplitResult {
  leftBlocks: TextBlock[];
  rightBlocks: TextBlock[];
  pageWidth: number;
}

export interface Line {
  y: number;
  height: number;
  xStart: number;
  xEnd: number;
  text: string;
  items: TextItem[];
}

/**
 * Split text items into two columns (Left: English, Right: Tamil) and structure into entries.
 */
export function splitIntoColumns(items: TextItem[]): SplitResult {
  if (items.length === 0) {
    return { leftBlocks: [], rightBlocks: [], pageWidth: 0 };
  }

  const minX = Math.min(...items.map(i => i.x));
  const maxX = Math.max(...items.map(i => i.x + i.width));
  const pageWidth = maxX - minX;
  const midpoint = minX + pageWidth * APP_CONFIG.COLUMN_SPLIT_MIDPOINT_RATIO;

  const leftItems = items.filter(i => i.x + i.width / 2 < midpoint);
  const rightItems = items.filter(i => i.x + i.width / 2 >= midpoint);

  const leftLines = groupItemsIntoLines(leftItems);
  const rightLines = groupItemsIntoLines(rightItems);

  // Group left lines into dictionary entries based on headword indicators (e.g. colon or indent)
  const leftBlocks = groupLinesIntoEntries(leftLines, 'left');
  // Group right lines into blocks
  const rightBlocks = rightLines.map(l => ({
    items: l.items,
    column: 'right' as const,
    yStart: l.y,
    yEnd: l.y + l.height,
    xStart: l.xStart,
    xEnd: l.xEnd,
    text: l.text
  }));

  return { leftBlocks, rightBlocks, pageWidth };
}

/**
 * Cluster raw words into horizontal lines based on vertical proximity (+/- 8px).
 */
export function groupItemsIntoLines(items: TextItem[]): Line[] {
  if (items.length === 0) return [];

  const sorted = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
  const lines: Line[] = [];

  for (const item of sorted) {
    const existing = lines.find(l => Math.abs(l.y - item.y) <= 8);
    if (existing) {
      existing.items.push(item);
      existing.items.sort((a, b) => a.x - b.x);
      existing.text = existing.items.map(i => i.str).join(' ');
      existing.xStart = Math.min(existing.xStart, item.x);
      existing.xEnd = Math.max(existing.xEnd, item.x + item.width);
      existing.height = Math.max(existing.height, item.height);
    } else {
      lines.push({
        y: item.y,
        height: item.height,
        xStart: item.x,
        xEnd: item.x + item.width,
        text: item.str,
        items: [item]
      });
    }
  }

  return lines.sort((a, b) => a.y - b.y);
}

/**
 * Group left lines into dictionary entries. A new entry starts when:
 * 1. Line contains a colon ':'
 * 2. Or is preceded by an empty line / large vertical gap
 */
function groupLinesIntoEntries(lines: Line[], column: 'left' | 'right'): TextBlock[] {
  if (lines.length === 0) return [];

  const blocks: TextBlock[] = [];
  let currentGroup: Line[] = [lines[0]];

  for (let i = 1; i < lines.length; i++) {
    const curr = lines[i];
    const prev = lines[i - 1];

    const isColonHeadword = curr.text.includes(':') || curr.items.some(it => it.str.endsWith(':'));
    const isBigGap = curr.y - (prev.y + prev.height) > 16;
    const isSubItem = /^(n\.|v\.|a\.|adj\.|adv\.|\d+\.|\([A-Za-z0-9\s\.\(\)]+\))\b/i.test(curr.text.trim());

    // If it's a colon headword and NOT a sub-definition, start a new entry
    if ((isColonHeadword || isBigGap) && !isSubItem) {
      blocks.push(createBlockFromLines(currentGroup, column));
      currentGroup = [curr];
    } else {
      currentGroup.push(curr);
    }
  }

  if (currentGroup.length > 0) {
    blocks.push(createBlockFromLines(currentGroup, column));
  }

  return blocks;
}

function createBlockFromLines(lines: Line[], column: 'left' | 'right'): TextBlock {
  const items = lines.flatMap(l => l.items);
  const yStart = Math.min(...lines.map(l => l.y));
  const yEnd = Math.max(...lines.map(l => l.y + l.height));
  const xStart = Math.min(...lines.map(l => l.xStart));
  const xEnd = Math.max(...lines.map(l => l.xEnd));
  const text = lines.map(l => l.text).join('\n');

  return {
    items,
    column,
    yStart,
    yEnd,
    xStart,
    xEnd,
    text,
    isHeadword: text.includes(':')
  };
}
