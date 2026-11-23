import fs from 'node:fs/promises';
import path from 'node:path';
import { PageExtractionResult } from '../types/index.js';

export interface TxtWriterOptions {
  includeDividers?: boolean;
}

/**
 * Serialize extracted pages and paired entries into a clean plain text file.
 */
export async function writeTxt(
  results: PageExtractionResult[],
  outputPath: string,
  options: TxtWriterOptions = {}
): Promise<string> {
  const { includeDividers = true } = options;
  const lines: string[] = [];

  for (const page of results) {
    const confTag = page.confidence ? ` (OCR Quality: ${page.confidence}% - ${page.qualityRating?.toUpperCase()})` : '';
    lines.push(`=== Page ${page.pageNumber}${confTag} ===\n`);

    for (const entry of page.entries) {
      if (entry.english.text.trim()) {
        lines.push(entry.english.text.trim());
      }
      if (entry.tamil.text.trim()) {
        lines.push(entry.tamil.text.trim());
      }
      if (includeDividers) {
        lines.push('\n---\n');
      } else {
        lines.push('\n');
      }
    }

    if (page.unpairedBlocks && page.unpairedBlocks.length > 0) {
      lines.push('\n[Unpaired Annotations]');
      for (const block of page.unpairedBlocks) {
        lines.push(block.text.trim());
      }
      lines.push('\n');
    }
  }

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, lines.join('\n'), 'utf8');

  return outputPath;
}
