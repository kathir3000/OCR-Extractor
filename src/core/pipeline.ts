import path from 'node:path';
import fs from 'node:fs/promises';
import {
  ExtractionOptions,
  PageExtractionResult,
  ProgressUpdate
} from '../types/index.js';
import { APP_CONFIG } from '../utils/config.js';
import { parsePageRange } from '../utils/page-range.js';
import { detectPageTrack } from './track-detector.js';
import { rasterizePdfPage, getPdfPageCount } from './pdf-to-image.js';
import { preprocessImage } from './preprocessor.js';
import { runOfflineOcr } from './ocr-engine.js';
import { splitIntoColumns } from './column-splitter.js';
import { pairEntries } from './entry-pairer.js';
import {
  initJob,
  savePageResult,
  updateJobStatus,
  writeOutputFromPages
} from './job-store.js';

export interface PipelineResult {
  jobId: string;
  outputPath: string;
  totalPagesProcessed: number;
  totalEntriesExtracted: number;
  pages: PageExtractionResult[];
}

/**
 * End-to-end extraction pipeline.
 */
export async function runPipeline(
  inputPath: string,
  options: ExtractionOptions = {}
): Promise<PipelineResult> {
  const resolvedInput = path.resolve(inputPath);
  const ext = path.extname(resolvedInput).toLowerCase();
  const isPdf = ext === '.pdf';

  const format = options.format || APP_CONFIG.DEFAULT_FORMAT;
  const layout = options.layout || APP_CONFIG.DEFAULT_LAYOUT;
  const dpi = options.dpi || APP_CONFIG.DEFAULT_DPI;
  const lang = options.lang || APP_CONFIG.DEFAULT_LANG;
  const preserveStyles = options.preserveStyles ?? false;
  const forceOcr = options.forceOcr ?? false;

  const defaultOutputName = `${path.basename(resolvedInput, ext)}_extracted.${format}`;
  const outputPath = options.output
    ? path.resolve(options.output)
    : path.join(path.dirname(resolvedInput), defaultOutputName);

  const notify = (update: ProgressUpdate) => {
    if (options.onProgress) {
      options.onProgress(update);
    }
  };

  // Determine accurate total pages
  let totalDocPages = 1;
  if (isPdf) {
    totalDocPages = await getPdfPageCount(resolvedInput);
  }

  const targetPages = isPdf ? parsePageRange(options.pages, totalDocPages) : [1];
  if (targetPages.length === 0) {
    throw new Error(`No valid pages found in range "${options.pages}" for this ${totalDocPages}-page document.`);
  }

  const jobId = options.jobId || `job-${Date.now()}-${Math.round(Math.random() * 1e6)}`;
  await initJob(
    jobId,
    options.originalName || path.basename(resolvedInput),
    totalDocPages,
    targetPages
  );

  const pageResults: PageExtractionResult[] = [];
  let totalEntriesExtracted = 0;

  try {
    for (let idx = 0; idx < targetPages.length; idx++) {
      const pageNum = targetPages[idx];
      const progressPercent = Math.round((idx / targetPages.length) * 100);

      notify({
        stage: 'detecting',
        currentPage: pageNum,
        totalPages: targetPages.length,
        percent: progressPercent,
        message: `Analyzing page ${pageNum}...`
      });

      const detection = await detectPageTrack(resolvedInput, pageNum, forceOcr);
      let textItems: any[] = [];

      if (detection.hasTextLayer) {
        notify({
          stage: 'detecting',
          currentPage: pageNum,
          totalPages: targetPages.length,
          percent: progressPercent,
          message: `Extracting digital text layer from page ${pageNum}...`
        });
        const { extractTextLayerItems } = await import('./track-detector.js');
        textItems = await extractTextLayerItems(resolvedInput, pageNum);
      } else {
        let pageImagePath = resolvedInput;
        let rasterizedPath: string | null = null;
        const preprocessedPath = path.join(APP_CONFIG.TEMP_DIR, `preprocessed-${jobId}-p${pageNum}.png`);

        try {
          if (isPdf) {
            notify({
              stage: 'rasterizing',
              currentPage: pageNum,
              totalPages: targetPages.length,
              percent: progressPercent,
              message: `Rasterizing page ${pageNum} at ${dpi} DPI...`
            });
            rasterizedPath = await rasterizePdfPage(resolvedInput, pageNum, APP_CONFIG.TEMP_DIR, { dpi });
            pageImagePath = rasterizedPath;
          }

          notify({
            stage: 'preprocessing',
            currentPage: pageNum,
            totalPages: targetPages.length,
            percent: progressPercent,
            message: `Enhancing page ${pageNum} image...`
          });
          await preprocessImage(pageImagePath, preprocessedPath);

          notify({
            stage: 'ocr',
            currentPage: pageNum,
            totalPages: targetPages.length,
            percent: progressPercent,
            message: `Running offline OCR (${lang}) on page ${pageNum}...`
          });
          textItems = await runOfflineOcr(preprocessedPath, {
            lang,
            onProgress: p => {
              notify({
                stage: 'ocr',
                currentPage: pageNum,
                totalPages: targetPages.length,
                percent: Math.round(progressPercent + (p * (100 / targetPages.length))),
                message: `Recognizing text on page ${pageNum} (${Math.round(p * 100)}%)...`
              });
            }
          });
        } finally {
          // Clean up intermediate page images immediately to keep memory/disk low on large PDFs
          if (rasterizedPath) {
            await fs.unlink(rasterizedPath).catch(() => {});
          }
          await fs.unlink(preprocessedPath).catch(() => {});
        }
      }

      notify({
        stage: 'pairing',
        currentPage: pageNum,
        totalPages: targetPages.length,
        percent: progressPercent,
        message: `Splitting columns and pairing entries on page ${pageNum}...`
      });
      const { leftBlocks, rightBlocks } = splitIntoColumns(textItems);
      const pairing = pairEntries(leftBlocks, rightBlocks, pageNum);

      const confidences = textItems
        .map(i => i.confidence)
        .filter((c): c is number => typeof c === 'number' && c > 0);
      const avgConfidence = confidences.length > 0
        ? Math.round(confidences.reduce((a, b) => a + b, 0) / confidences.length)
        : (detection.hasTextLayer ? 100 : 85);

      const qualityRating: 'high' | 'medium' | 'low' = avgConfidence >= 85
        ? 'high'
        : avgConfidence >= 70
          ? 'medium'
          : 'low';

      const pageResult: PageExtractionResult = {
        pageNumber: pageNum,
        trackUsed: detection.track,
        entries: pairing.pairedEntries,
        unpairedBlocks: pairing.unpairedRight,
        confidence: avgConfidence,
        qualityRating
      };

      // Persist page immediately to disk before moving to next page
      await savePageResult(jobId, pageResult);

      pageResults.push(pageResult);
      totalEntriesExtracted += pairing.pairedEntries.length;

      const runningAvgConf = Math.round(
        pageResults.reduce((acc, p) => acc + (p.confidence || 0), 0) / pageResults.length
      );

      notify({
        stage: 'pairing',
        currentPage: idx + 1,
        totalPages: targetPages.length,
        completedPagesCount: idx + 1,
        entriesExtracted: totalEntriesExtracted,
        averageConfidence: runningAvgConf,
        percent: Math.round(((idx + 1) / targetPages.length) * 100),
        message: `Completed page ${pageNum} (${idx + 1} of ${targetPages.length})`
      });
    }

    await updateJobStatus(jobId, 'completed');
  } catch (err) {
    await updateJobStatus(jobId, 'failed').catch(() => {});
    throw err;
  }

  if (!options.skipWrite) {
    notify({
      stage: 'writing',
      currentPage: targetPages.length,
      totalPages: targetPages.length,
      percent: 95,
      message: `Generating ${format.toUpperCase()} output file...`
    });

    await writeOutputFromPages(pageResults, outputPath, {
      format,
      layout,
      preserveStyles
    });
  }

  notify({
    stage: 'completed',
    currentPage: targetPages.length,
    totalPages: targetPages.length,
    percent: 100,
    message: options.skipWrite
      ? 'Extraction complete! Ready to export in any format.'
      : `Successfully generated ${outputPath}`
  });

  return {
    jobId,
    outputPath: options.skipWrite ? '' : outputPath,
    totalPagesProcessed: targetPages.length,
    totalEntriesExtracted,
    pages: pageResults
  };
}
