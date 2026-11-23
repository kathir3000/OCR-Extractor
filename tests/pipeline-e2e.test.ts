import { describe, it, expect } from 'vitest';
import path from 'node:path';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { runPipeline } from '../src/core/pipeline.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('Pipeline End-to-End (Phase 1)', () => {
  it('processes sample image and writes paired TXT file', async () => {
    const input = path.join(__dirname, 'fixtures', 'sample-page-1.jpg');
    const output = path.join(__dirname, 'fixtures', 'sample-page-1-output.txt');

    const result = await runPipeline(input, {
      format: 'txt',
      output
    });

    expect(result.totalPagesProcessed).toBe(1);
    expect(result.totalEntriesExtracted).toBeGreaterThan(5);

    const exists = await fs.stat(output).then(() => true).catch(() => false);
    expect(exists).toBe(true);

    const content = await fs.readFile(output, 'utf8');
    expect(content).toContain('=== Page 1');
    expect(content).toContain('OCR Quality:');
    expect(content.toLowerCase()).toContain('baby');

    // cleanup
    await fs.unlink(output);
  }, 60000);
});
