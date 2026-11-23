import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import app from '../src/server.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('Express Server Web Endpoints (Phase 3)', () => {
  let server: http.Server;
  let baseUrl: string;

  beforeAll(async () => {
    await new Promise<void>((resolve) => {
      server = http.createServer(app).listen(0, () => {
        const addr = server.address();
        if (typeof addr === 'object' && addr !== null) {
          baseUrl = `http://localhost:${addr.port}`;
        }
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('serves static HTML index page at GET /', async () => {
    const res = await fetch(`${baseUrl}/`);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('OCR-Extractor');
    expect(html).toContain('Drag &amp; drop PDF or Image here');
  });

  it('returns 400 when POST /api/extract is called without a file', async () => {
    const res = await fetch(`${baseUrl}/api/extract`, {
      method: 'POST'
    });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toContain('No file uploaded');
  });

  it('extracts uploaded image and serves download at GET /api/download', async () => {
    const fixturePath = path.join(__dirname, 'fixtures', 'sample-page-1.jpg');
    const fileBytes = await fs.readFile(fixturePath);

    const formData = new FormData();
    const blob = new Blob([fileBytes], { type: 'image/jpeg' });
    formData.append('file', blob, 'sample-page-1.jpg');
    formData.append('pages', 'all');
    formData.append('format', 'txt');

    const extractRes = await fetch(`${baseUrl}/api/extract`, {
      method: 'POST',
      body: formData
    });

    expect(extractRes.status).toBe(200);
    const extractJson = await extractRes.json();

    expect(extractJson.success).toBe(true);
    expect(extractJson.downloadUrl).toBeDefined();
    expect(extractJson.preview.length).toBeGreaterThan(0);
    expect(extractJson.totalEntriesExtracted).toBeGreaterThan(0);

    // Verify download endpoint
    const downloadRes = await fetch(`${baseUrl}${extractJson.downloadUrl}`);
    expect(downloadRes.status).toBe(200);
    const downloadedText = await downloadRes.text();
    expect(downloadedText).toContain('=== Page 1');
    expect(downloadedText).toContain('OCR Quality:');
    expect(downloadedText.toLowerCase()).toContain('baby');

    // Cleanup generated file
    if (extractJson.outputPath) {
      await fs.unlink(extractJson.outputPath).catch(() => {});
    }
  }, 60000);
});
