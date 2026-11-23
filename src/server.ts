import express, { Response } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { runPipeline } from './core/pipeline.js';
import { APP_CONFIG } from './utils/config.js';
import { ProgressUpdate } from './types/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const uploadDir = path.join(APP_CONFIG.TEMP_DIR, 'uploads');

// Map to store active SSE progress listeners
const sseListeners = new Map<string, Response>();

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
    jobId,
    pages = 'all',
    format = 'docx',
    layout = 'table',
    preserveStyles = 'false',
    forceOcr = 'false'
  } = req.body;

  const sseRes = jobId ? sseListeners.get(jobId) : null;

  try {
    const result = await runPipeline(inputPath, {
      pages,
      format: format as 'docx' | 'txt',
      layout: layout as 'table' | 'sequential',
      preserveStyles: preserveStyles === 'true',
      forceOcr: forceOcr === 'true',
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

    const avgConf = result.pages.length > 0
      ? Math.round(result.pages.reduce((acc, p) => acc + (p.confidence || 0), 0) / result.pages.length)
      : 0;

    res.json({
      success: true,
      outputPath: result.outputPath,
      downloadUrl: `/api/download?path=${encodeURIComponent(result.outputPath)}`,
      totalPagesProcessed: result.totalPagesProcessed,
      totalEntriesExtracted: result.totalEntriesExtracted,
      averageConfidence: avgConf,
      qualityRating: avgConf >= 85 ? 'High' : avgConf >= 70 ? 'Medium' : 'Low',
      preview: result.pages.flatMap(p => p.entries).slice(0, 10).map(e => ({
        english: e.english.text,
        tamil: e.tamil.text
      }))
    });
  } catch (err) {
    if (sseRes) {
      sseRes.write(`data: ${JSON.stringify({ stage: 'error', percent: 100, message: err instanceof Error ? err.message : String(err) })}\n\n`);
      sseRes.end();
      sseListeners.delete(jobId);
    }

    res.status(500).json({
      error: err instanceof Error ? err.message : String(err)
    });
  }
});

// Download endpoint
app.get('/api/download', async (req, res) => {
  const filePath = req.query.path as string;
  if (!filePath) {
    return res.status(400).send('Missing path parameter');
  }

  try {
    await fs.access(filePath);
    res.download(filePath);
  } catch {
    res.status(404).send('File not found');
  }
});

const PORT = APP_CONFIG.WEB_PORT;

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`\n🚀 OCR-Extractor Web UI running locally: http://localhost:${PORT}\n`);
  });
}

export default app;
