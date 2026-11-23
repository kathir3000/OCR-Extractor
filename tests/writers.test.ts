import { describe, it, expect } from 'vitest';
import path from 'node:path';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { writeMd } from '../src/writers/md-writer.js';
import { writeRtf } from '../src/writers/rtf-writer.js';
import { PageExtractionResult } from '../src/types/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const mockResults: PageExtractionResult[] = [
  {
    pageNumber: 1,
    trackUsed: 'ocr',
    entries: [
      {
        id: 'p1-e1',
        pageNumber: 1,
        english: {
          items: [],
          column: 'left',
          yStart: 100,
          yEnd: 150,
          xStart: 50,
          xEnd: 200,
          text: 'Baby:\nn. 1. very young child'
        },
        tamil: {
          items: [],
          column: 'right',
          yStart: 100,
          yEnd: 150,
          xStart: 550,
          xEnd: 700,
          text: 'கைக்குழந்தை\nமகவு'
        }
      }
    ]
  }
];

describe('Extra Formats: MD & RTF Writers (Item 2)', () => {
  it('generates valid Markdown table output', async () => {
    const mdPath = path.join(__dirname, 'fixtures', 'test-output.md');
    await writeMd(mockResults, mdPath, { layout: 'table', preserveStyles: true });

    const exists = await fs.stat(mdPath).then(() => true).catch(() => false);
    expect(exists).toBe(true);

    const content = await fs.readFile(mdPath, 'utf8');
    expect(content).toContain('| English | Tamil |');
    expect(content).toContain('**Baby:**');
    expect(content).toContain('கைக்குழந்தை');

    await fs.unlink(mdPath).catch(() => {});
  });

  it('generates valid RTF document with Tamil Unicode escaping', async () => {
    const rtfPath = path.join(__dirname, 'fixtures', 'test-output.rtf');
    await writeRtf(mockResults, rtfPath, { layout: 'table', preserveStyles: true });

    const exists = await fs.stat(rtfPath).then(() => true).catch(() => false);
    expect(exists).toBe(true);

    const content = await fs.readFile(rtfPath, 'utf8');
    expect(content).toContain('{\\rtf1');
    expect(content).toContain('\\b Baby:\\b0');
    // Check Tamil unicode escape \uNNN?
    expect(content).toMatch(/\\u-?[0-9]+\?/);

    await fs.unlink(rtfPath).catch(() => {});
  });
});
