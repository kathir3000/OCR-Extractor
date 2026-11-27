import express, { Response } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { runPipeline } from './core/pipeline.js';
import {
  cleanupExpiredJobs,
  getJobDir,
  listSavedJobs,
  loadJobMeta,
  loadJobPages,
  OutputFormat,
  OutputLayout,
  writeOutputFromPages
} from './core/job-store.js';
import { APP_CONFIG } from './utils/config.js';
import { PageExtractionResult, ProgressUpdate } from './types/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const uploadDir = path.join(APP_CONFIG.TEMP_DIR, 'uploads');

// Map to store active SSE progress listeners
const sseListeners = new Map<string, Response>();

function formatPagesTag(pageNumbers: number[]): string {
  if (!pageNumbers || pageNumbers.length === 0) return 'p1';
  const sorted = [...new Set(pageNumbers)].sort((a, b) => a - b);
  if (sorted.length === 1) return `p${sorted[0]}`;
  const isContiguous = sorted.every((num, idx) => idx === 0 || num === sorted[idx - 1] + 1);
  if (isContiguous) {
    return `p${sorted[0]}-${sorted[sorted.length - 1]}`;
  }
  return `p${sorted.join('_')}`;
}

function buildDownloadFilename(
  originalName: string,
  pageNumbers: number[],
  layout: string,
  format: string
): string {
  const ext = path.extname(originalName);
  const rawBase = path.basename(originalName, ext);
  const safeBase = rawBase.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'document';
  const pagesTag = formatPagesTag(pageNumbers);
  const columnTag = layout === 'sequential' ? 'single-column' : 'two-column';

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;

  return `${safeBase}_${pagesTag}_${columnTag}_${timestamp}.${format}`;
}

function buildJobSummary(
  jobId: string,
  originalName: string,
  pages: PageExtractionResult[],
  layout: string,
  format: string
) {
  const avgConf = pages.length > 0
    ? Math.round(pages.reduce((acc, p) => acc + (p.confidence || 0), 0) / pages.length)
    : 0;
  const extractedPageNums = pages.map(p => p.pageNumber);
  const totalEntriesExtracted = pages.reduce((acc, p) => acc + p.entries.length, 0);
  const downloadFileName = buildDownloadFilename(originalName, extractedPageNums, layout, format);

  return {
    success: true,
    jobId,
    originalName,
    extractedPageNums,
    downloadFileName,
    downloadUrl: `/api/export/${encodeURIComponent(jobId)}?format=${encodeURIComponent(format)}&layout=${encodeURIComponent(layout)}&preserveStyles=true`,
    totalPagesProcessed: pages.length,
    totalEntriesExtracted,
    averageConfidence: avgConf,
    qualityRating: avgConf >= 85 ? 'High' : avgConf >= 70 ? 'Medium' : 'Low',
    preview: pages.flatMap(p => p.entries).slice(0, 10).map(e => ({
      english: e.english.text,
      tamil: e.tamil.text
    }))
  };
}

const storage = multer.diskStorage({
  destination: async (_req, _file, cb) => {
    await fs.mkdir(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({ storage });

// Serve static frontend assets
app.use(express.static(path.resolve(__dirname, '../web/public')));
app.use(express.json());

// Server-Sent Events (SSE) progress endpoint
app.get('/api/progress/:jobId', (req, res) => {
  const { jobId } = req.params;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  sseListeners.set(jobId, res);

  req.on('close', () => {
    sseListeners.delete(jobId);
  });
});

// Extraction endpoint
app.post('/api/extract', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const inputPath = req.file.path;
  const {
    jobId: bodyJobId,
    pages = 'all',
    format = 'docx',
    layout = 'table',
    preserveStyles = 'true',
    forceOcr = 'false'
  } = req.body;

  const jobId = bodyJobId || `job-${Date.now()}-${Math.round(Math.random() * 1e6)}`;
  const sseRes = bodyJobId ? sseListeners.get(bodyJobId) : null;

  try {
    const result = await runPipeline(inputPath, {
      jobId,
      originalName: req.file.originalname,
      pages,
      forceOcr: forceOcr === 'true',
      skipWrite: true,
      onProgress: (update: ProgressUpdate) => {
        if (sseRes) {
          sseRes.write(`data: ${JSON.stringify(update)}\n\n`);
        }
      }
    });

    if (sseRes) {
      sseRes.write(`data: ${JSON.stringify({ stage: 'completed', percent: 100, message: 'Done!' })}\n\n`);
      sseRes.end();
      sseListeners.delete(jobId);
    }

    const summary = buildJobSummary(
      result.jobId,
      req.file.originalname,
      result.pages,
      layout,
      format
    );
    summary.downloadUrl = `/api/export/${encodeURIComponent(result.jobId)}?format=${encodeURIComponent(format)}&layout=${encodeURIComponent(layout)}&preserveStyles=${encodeURIComponent(preserveStyles)}`;

    res.json(summary);
  } catch (err) {
    if (sseRes) {
      sseRes.write(`data: ${JSON.stringify({ stage: 'error', percent: 100, message: err instanceof Error ? err.message : String(err) })}\n\n`);
      sseRes.end();
      sseListeners.delete(jobId);
    }

    res.status(500).json({
      error: err instanceof Error ? err.message : String(err)
    });
  } finally {
    // Clean up raw uploaded file after extraction completes
    await fs.unlink(inputPath).catch(() => {});
  }
});

// List saved extraction jobs from .temp/jobs/*/meta.json
app.get('/api/jobs', async (_req, res) => {
  try {
    const jobs = await listSavedJobs();
    res.json({
      jobs: jobs.map(j => ({
        jobId: j.jobId,
        originalName: j.originalName,
        completedPagesCount: j.completedPages.length,
        totalTargetPages: j.targetPages.length,
        totalDocPages: j.totalDocPages,
        status: j.status,
        createdAt: j.createdAt
      }))
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to list jobs' });
  }
});

// Load a previously saved job's page JSONs and summary for instant export
app.get('/api/jobs/:jobId', async (req, res) => {
  const { jobId } = req.params;
  try {
    const meta = await loadJobMeta(jobId);
    if (!meta) {
      return res.status(404).json({ error: 'Extraction job not found or expired' });
    }
    const pages = await loadJobPages(jobId);
    if (pages.length === 0) {
      return res.status(404).json({ error: 'No extracted pages found for this job' });
    }
    res.json(buildJobSummary(meta.jobId, meta.originalName, pages, 'table', 'docx'));
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load job' });
  }
});

// On-demand export endpoint (supports any format/layout/styling without re-running OCR)
app.get('/api/export/:jobId', async (req, res) => {
  const { jobId } = req.params;
  const rawFormat = String(req.query.format || 'docx').toLowerCase();
  const format: OutputFormat = (['docx', 'txt', 'md', 'rtf'].includes(rawFormat) ? rawFormat : 'docx') as OutputFormat;
  const layout: OutputLayout = req.query.layout === 'sequential' ? 'sequential' : 'table';
  const preserveStyles = req.query.preserveStyles !== 'false';

  try {
    const meta = await loadJobMeta(jobId);
    if (!meta) {
      return res.status(404).send('Extraction job not found or expired');
    }

    const pages = await loadJobPages(jobId);
    if (pages.length === 0) {
      return res.status(404).send('No extracted pages found for this job');
    }

    const downloadName = buildDownloadFilename(
      meta.originalName,
      pages.map(p => p.pageNumber),
      layout,
      format
    );
    const exportPath = path.join(getJobDir(jobId), 'exports', downloadName);

    await writeOutputFromPages(pages, exportPath, {
      format,
      layout,
      preserveStyles
    });

    res.download(exportPath, downloadName);
  } catch (err) {
    res.status(500).send(err instanceof Error ? err.message : 'Export failed');
  }
});

// Download endpoint (legacy direct path support)
app.get('/api/download', async (req, res) => {
  const filePath = req.query.path as string;
  const downloadName = (req.query.name as string) || (filePath ? path.basename(filePath) : 'extracted');
  if (!filePath) {
    return res.status(400).send('Missing path parameter');
  }

  try {
    await fs.access(filePath);
    res.download(filePath, downloadName);
  } catch {
    res.status(404).send('File not found');
  }
});

const PORT = APP_CONFIG.WEB_PORT;

if (process.env.NODE_ENV !== 'test') {
  cleanupExpiredJobs().catch(() => {});
  app.listen(PORT, () => {
    console.log(`\n🚀 OCR-Extractor Web UI running locally: http://localhost:${PORT}\n`);
  });
}

export default app;
