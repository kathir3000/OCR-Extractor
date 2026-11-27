import fs from 'node:fs/promises';
import path from 'node:path';
import { PageExtractionResult } from '../types/index.js';
import { APP_CONFIG } from '../utils/config.js';
import { writeDocx } from '../writers/docx-writer.js';
import { writeTxt } from '../writers/txt-writer.js';
import { writeMd } from '../writers/md-writer.js';
import { writeRtf } from '../writers/rtf-writer.js';

export interface JobMetadata {
  jobId: string;
  originalName: string;
  totalDocPages: number;
  targetPages: number[];
  completedPages: number[];
  status: 'processing' | 'completed' | 'failed';
  createdAt: string;
}

export type OutputFormat = 'docx' | 'txt' | 'md' | 'rtf';
export type OutputLayout = 'table' | 'sequential';

export function sanitizeJobId(jobId: string): string {
  const cleaned = jobId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleaned) {
    throw new Error('Invalid jobId');
  }
  return cleaned;
}

export function getJobsRootDir(): string {
  return path.join(APP_CONFIG.TEMP_DIR, 'jobs');
}

export function getJobDir(jobId: string): string {
  return path.join(getJobsRootDir(), sanitizeJobId(jobId));
}

export async function initJob(
  jobId: string,
  originalName: string,
  totalDocPages: number,
  targetPages: number[]
): Promise<JobMetadata> {
  const jobDir = getJobDir(jobId);
  await fs.mkdir(path.join(jobDir, 'pages'), { recursive: true });
  await fs.mkdir(path.join(jobDir, 'exports'), { recursive: true });

  const meta: JobMetadata = {
    jobId: sanitizeJobId(jobId),
    originalName,
    totalDocPages,
    targetPages,
    completedPages: [],
    status: 'processing',
    createdAt: new Date().toISOString()
  };

  await fs.writeFile(path.join(jobDir, 'meta.json'), JSON.stringify(meta, null, 2), 'utf8');
  return meta;
}

export async function savePageResult(jobId: string, pageResult: PageExtractionResult): Promise<void> {
  const jobDir = getJobDir(jobId);
  const pageFile = `page-${String(pageResult.pageNumber).padStart(4, '0')}.json`;
  await fs.writeFile(
    path.join(jobDir, 'pages', pageFile),
    JSON.stringify(pageResult),
    'utf8'
  );

  const meta = await loadJobMeta(jobId);
  if (meta) {
    if (!meta.completedPages.includes(pageResult.pageNumber)) {
      meta.completedPages.push(pageResult.pageNumber);
      meta.completedPages.sort((a, b) => a - b);
    }
    await fs.writeFile(path.join(jobDir, 'meta.json'), JSON.stringify(meta, null, 2), 'utf8');
  }
}

export async function updateJobStatus(jobId: string, status: 'processing' | 'completed' | 'failed'): Promise<void> {
  const meta = await loadJobMeta(jobId);
  if (!meta) return;
  meta.status = status;
  await fs.writeFile(path.join(getJobDir(jobId), 'meta.json'), JSON.stringify(meta, null, 2), 'utf8');
}

export async function loadJobMeta(jobId: string): Promise<JobMetadata | null> {
  try {
    const raw = await fs.readFile(path.join(getJobDir(jobId), 'meta.json'), 'utf8');
    return JSON.parse(raw) as JobMetadata;
  } catch {
    return null;
  }
}

export async function loadJobPages(jobId: string): Promise<PageExtractionResult[]> {
  const pagesDir = path.join(getJobDir(jobId), 'pages');
  const files = await fs.readdir(pagesDir);
  const jsonFiles = files.filter(f => f.endsWith('.json')).sort();

  const pages: PageExtractionResult[] = [];
  for (const file of jsonFiles) {
    const raw = await fs.readFile(path.join(pagesDir, file), 'utf8');
    pages.push(JSON.parse(raw) as PageExtractionResult);
  }
  return pages.sort((a, b) => a.pageNumber - b.pageNumber);
}

/**
 * Write extracted pages to any supported output format.
 */
export async function writeOutputFromPages(
  pageResults: PageExtractionResult[],
  outputPath: string,
  options: { format: OutputFormat; layout: OutputLayout; preserveStyles: boolean }
): Promise<string> {
  const { format, layout, preserveStyles } = options;
  if (format === 'docx') {
    return writeDocx(pageResults, outputPath, { layout, preserveStyles });
  }
  if (format === 'md') {
    return writeMd(pageResults, outputPath, { layout, preserveStyles });
  }
  if (format === 'rtf') {
    return writeRtf(pageResults, outputPath, { layout, preserveStyles });
  }
  return writeTxt(pageResults, outputPath);
}

/**
 * Remove expired job directories older than maxAgeMs (default: 24 hours).
 */
export async function cleanupExpiredJobs(maxAgeMs = 24 * 60 * 60 * 1000): Promise<number> {
  const jobsRoot = getJobsRootDir();
  let removed = 0;
  try {
    const entries = await fs.readdir(jobsRoot, { withFileTypes: true });
    const now = Date.now();

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const dirPath = path.join(jobsRoot, entry.name);
      try {
        const stat = await fs.stat(dirPath);
        if (now - stat.mtimeMs > maxAgeMs) {
          await fs.rm(dirPath, { recursive: true, force: true });
          removed++;
        }
      } catch {
        // ignore individual directory stat/rm failures
      }
    }
  } catch {
    // jobsRoot may not exist yet
  }
  return removed;
}

/**
 * List all saved extraction jobs in .temp/jobs that have at least 1 completed page,
 * sorted newest first.
 */
export async function listSavedJobs(): Promise<JobMetadata[]> {
  const jobsRoot = getJobsRootDir();
  const jobs: JobMetadata[] = [];
  try {
    const entries = await fs.readdir(jobsRoot, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const meta = await loadJobMeta(entry.name);
      if (meta && Array.isArray(meta.completedPages) && meta.completedPages.length > 0) {
        jobs.push(meta);
      }
    }
  } catch {
    // jobsRoot may not exist yet
  }

  return jobs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
