import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runOfflineOcr } from '../src/core/ocr-engine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('runOfflineOcr', () => {
  it('recognizes text offline using local tessdata for bilingual page', async () => {
    const fixturePath = path.join(__dirname, 'fixtures', 'sample-page-1.jpg');

    const items = await runOfflineOcr(fixturePath, {
      lang: 'eng+tam'
    });

    expect(items.length).toBeGreaterThan(10);

    // Look for recognizable words like "Baby" or Tamil characters
    const allText = items.map(i => i.str).join(' ');
    expect(allText.toLowerCase()).toContain('baby');

    // Confirm coordinates are populated
    expect(items[0].x).toBeDefined();
    expect(items[0].y).toBeDefined();
    expect(items[0].width).toBeGreaterThan(0);
    expect(items[0].height).toBeGreaterThan(0);
  }, 60000); // 60s timeout for first WASM init
});
