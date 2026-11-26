import { describe, it, expect } from 'vitest';
import path from 'path';
import { getPdfPageCount } from '../src/core/pdf-to-image.js';

describe('getPdfPageCount', () => {
  it('detects correct number of pages for sample dictionary PDF', async () => {
    const pdfPath = path.resolve('tests/fixtures/sample-dic01.pdf');
    const count = await getPdfPageCount(pdfPath);
    expect(count).toBe(5);
  });
});
