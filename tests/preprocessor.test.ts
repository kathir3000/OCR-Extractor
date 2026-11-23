import { describe, it, expect } from 'vitest';
import path from 'node:path';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { preprocessImage } from '../src/core/preprocessor.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('preprocessImage', () => {
  it('preprocesses sample image to grayscale and enhances contrast', async () => {
    const input = path.join(__dirname, 'fixtures', 'sample-page-1.jpg');
    const output = path.join(__dirname, 'fixtures', 'temp-preprocessed.png');

    await preprocessImage(input, output);

    const exists = await fs.stat(output).then(() => true).catch(() => false);
    expect(exists).toBe(true);

    const metadata = await sharp(output).metadata();
    expect(metadata.channels).toBe(1); // grayscale has 1 channel
    expect(metadata.width).toBeGreaterThan(100);

    // cleanup
    await fs.unlink(output);
  });
});
