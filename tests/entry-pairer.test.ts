import { describe, it, expect } from 'vitest';
import { splitIntoColumns } from '../src/core/column-splitter.js';
import { pairEntries } from '../src/core/entry-pairer.js';
import { TextItem } from '../src/types/index.js';

describe('column-splitter & entry-pairer', () => {
  it('splits items into left and right columns', () => {
    const items: TextItem[] = [
      { str: 'Baby:', x: 50, y: 100, width: 60, height: 20 },
      { str: 'child', x: 50, y: 130, width: 40, height: 18 },
      { str: 'கைக்குழந்தை', x: 550, y: 100, width: 100, height: 20 },
      { str: 'மகவு', x: 550, y: 130, width: 50, height: 18 }
    ];

    const { leftBlocks, rightBlocks } = splitIntoColumns(items);

    expect(leftBlocks.length).toBeGreaterThan(0);
    expect(rightBlocks.length).toBeGreaterThan(0);
    expect(leftBlocks[0].column).toBe('left');
    expect(rightBlocks[0].column).toBe('right');
  });

  it('pairs left and right blocks by y-overlap without bulk-grouping', () => {
    const items: TextItem[] = [
      // Entry 1
      { str: 'Baby:', x: 50, y: 100, width: 60, height: 20 },
      { str: 'கைக்குழந்தை', x: 550, y: 100, width: 100, height: 20 },
      // Entry 2
      { str: 'baby boy:', x: 50, y: 200, width: 80, height: 20 },
      { str: 'ஆண்குழந்தை', x: 550, y: 200, width: 90, height: 20 }
    ];

    const { leftBlocks, rightBlocks } = splitIntoColumns(items);
    const { pairedEntries } = pairEntries(leftBlocks, rightBlocks, 1);

    expect(pairedEntries.length).toBe(2);
    expect(pairedEntries[0].english.text).toContain('Baby:');
    expect(pairedEntries[0].tamil.text).toContain('கைக்குழந்தை');
    expect(pairedEntries[1].english.text).toContain('baby boy:');
    expect(pairedEntries[1].tamil.text).toContain('ஆண்குழந்தை');
  });
});
