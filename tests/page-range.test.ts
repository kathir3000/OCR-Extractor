import { describe, it, expect } from 'vitest';
import { parsePageRange } from '../src/utils/page-range.js';

describe('parsePageRange', () => {
  it('handles "all" or undefined', () => {
    expect(parsePageRange('all', 5)).toEqual([1, 2, 3, 4, 5]);
    expect(parsePageRange(undefined, 3)).toEqual([1, 2, 3]);
    expect(parsePageRange('', 4)).toEqual([1, 2, 3, 4]);
  });

  it('handles simple ranges', () => {
    expect(parsePageRange('1-3', 10)).toEqual([1, 2, 3]);
    expect(parsePageRange('4-6', 10)).toEqual([4, 5, 6]);
  });

  it('handles comma-separated and mixed ranges', () => {
    expect(parsePageRange('1, 3, 5-7', 10)).toEqual([1, 3, 5, 6, 7]);
    expect(parsePageRange('2,2, 4-5, 3', 10)).toEqual([2, 3, 4, 5]);
  });

  it('clips ranges to totalPages', () => {
    expect(parsePageRange('8-15', 10)).toEqual([8, 9, 10]);
    expect(parsePageRange('0-3', 5)).toEqual([1, 2, 3]);
  });
});
