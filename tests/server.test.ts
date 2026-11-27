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
    expect(extractJson.jobId).toBeDefined();
    expect(extractJson.downloadUrl).toBeDefined();
    expect(extractJson.downloadFileName).toMatch(/^sample-page-1_p1_two-column_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.txt$/);
    expect(extractJson.preview.length).toBeGreaterThan(0);
    expect(extractJson.totalEntriesExtracted).toBeGreaterThan(0);

    // Verify on-demand export endpoint (TXT)
    const downloadRes = await fetch(`${baseUrl}${extractJson.downloadUrl}`);
    expect(downloadRes.status).toBe(200);
    const contentDisposition = downloadRes.headers.get('content-disposition') || '';
    expect(contentDisposition).toContain('sample-page-1_p1_two-column_');
    expect(contentDisposition).toContain('.txt');
    const downloadedText = await downloadRes.text();
    expect(downloadedText).toContain('=== Page 1');
    expect(downloadedText).toContain('OCR Quality:');
    expect(downloadedText.toLowerCase()).toContain('baby');

    // Verify instant re-export to MD sequential without re-running OCR
    const mdRes = await fetch(`${baseUrl}/api/export/${extractJson.jobId}?format=md&layout=sequential&preserveStyles=false`);
    expect(mdRes.status).toBe(200);
    const mdDisposition = mdRes.headers.get('content-disposition') || '';
    expect(mdDisposition).toContain('sample-page-1_p1_single-column_');
    expect(mdDisposition).toContain('.md');
    const mdText = await mdRes.text();
    expect(mdText).toContain('## Page 1');

    // Verify job history listing and job reload endpoints
    const jobsRes = await fetch(`${baseUrl}/api/jobs`);
    expect(jobsRes.status).toBe(200);
    const jobsJson = await jobsRes.json();
    expect(Array.isArray(jobsJson.jobs)).toBe(true);
    expect(jobsJson.jobs.some((j: any) => j.jobId === extractJson.jobId)).toBe(true);

    const jobDetailRes = await fetch(`${baseUrl}/api/jobs/${extractJson.jobId}`);
    expect(jobDetailRes.status).toBe(200);
    const jobDetailJson = await jobDetailRes.json();
    expect(jobDetailJson.jobId).toBe(extractJson.jobId);
    expect(jobDetailJson.totalEntriesExtracted).toBe(extractJson.totalEntriesExtracted);

    // Cleanup job directory
    const { getJobDir } = await import('../src/core/job-store.js');
    await fs.rm(getJobDir(extractJson.jobId), { recursive: true, force: true }).catch(() => {});
  }, 60000);
});
