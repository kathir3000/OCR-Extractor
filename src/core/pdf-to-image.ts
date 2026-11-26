import path from 'node:path';
import fs from 'node:fs/promises';
// @ts-ignore
import pdfPoppler from 'pdf-poppler';
import { APP_CONFIG } from '../utils/config.js';

export interface RasterizeOptions {
  dpi?: number;
  format?: 'png' | 'jpeg';
}

/**
 * Accurately determine total pages of a PDF document using poppler info or pdf.js.
 */
export async function getPdfPageCount(pdfPath: string): Promise<number> {
  const resolved = path.resolve(pdfPath);
  try {
    const info = await pdfPoppler.info(resolved);
    if (info && info.pages) {
      const p = parseInt(String(info.pages), 10);
      if (!isNaN(p) && p > 0) return p;
    }
  } catch {
    // fallback below
  }

  try {
    const { PDFExtract } = await import('pdf.js-extract');
    const pdfExtract = new PDFExtract();
    const data = await pdfExtract.extract(resolved, {});
    if (data && data.pdfInfo && data.pdfInfo.numPages) {
      return data.pdfInfo.numPages;
    }
    if (data && data.pages) {
      return data.pages.length;
    }
  } catch {
    // fallback below
  }

  // Quick regex check on raw buffer as ultimate fallback
  try {
    const buf = await fs.readFile(resolved);
    const text = buf.toString('latin1');
    const matches = [...text.matchAll(/\/Count\s+(\d+)/g)];
    if (matches.length > 0) {
      const counts = matches.map(m => parseInt(m[1], 10)).filter(n => !isNaN(n) && n > 0);
      if (counts.length > 0) return Math.max(...counts);
    }
  } catch {
    // ignore
  }

  return 1;
}

/**
 * Rasterize a specific page of a PDF document to an image file.
 * Uses pdf-poppler's bundled poppler binaries without requiring external OS installations.
 */
export async function rasterizePdfPage(
  pdfPath: string,
  pageNumber: number,
  outputDir: string = APP_CONFIG.TEMP_DIR,
  options: RasterizeOptions = {}
): Promise<string> {
  const dpi = options.dpi || APP_CONFIG.DEFAULT_DPI;
  const format = options.format || 'png';
  await fs.mkdir(outputDir, { recursive: true });

  const outputPrefix = `page-${pageNumber}-${Date.now()}`;

  const popplerOptions = {
    format: format === 'png' ? 'png' : 'jpeg',
    out_dir: outputDir,
    out_prefix: outputPrefix,
    page: pageNumber,
    scale: Math.round((dpi / 72) * 1000) // scale factor
  };

  try {
    await pdfPoppler.convert(path.resolve(pdfPath), popplerOptions);

    const files = await fs.readdir(outputDir);
    const matched = files.find(f => f.startsWith(outputPrefix));

    if (matched) {
      return path.join(outputDir, matched);
    }
    throw new Error(`Rasterized image for page ${pageNumber} not found.`);
  } catch (err) {
    throw new Error(`Failed to rasterize PDF page ${pageNumber}: ${err instanceof Error ? err.message : String(err)}`);
  }
}
