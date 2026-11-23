import fs from 'node:fs/promises';
import path from 'node:path';
import { PageExtractionResult, PairedEntry } from '../types/index.js';

export interface MdWriterOptions {
  layout?: 'table' | 'sequential';
  preserveStyles?: boolean;
}

/**
 * Generate a Markdown (.md) document from extracted pages.
 */
export async function writeMd(
  results: PageExtractionResult[],
  outputPath: string,
  options: MdWriterOptions = {}
): Promise<string> {
  const { layout = 'table', preserveStyles = true } = options;
  const lines: string[] = [];

  for (const page of results) {
    const confBadge = page.confidence ? ` *(OCR Quality: ${page.confidence}% - ${page.qualityRating?.toUpperCase()})*` : '';
    lines.push(`## Page ${page.pageNumber}${confBadge}\n`);

    if (layout === 'table') {
      lines.push('| English | Tamil |');
      lines.push('| :--- | :--- |');

      for (const entry of page.entries) {
        const engText = formatMdCell(entry.english.text, true, preserveStyles);
        const tamText = formatMdCell(entry.tamil.text, false, preserveStyles);
        lines.push(`| ${engText} | ${tamText} |`);
      }
      lines.push('\n');
    } else {
      for (const entry of page.entries) {
        const eng = formatMdBlock(entry.english.text, true, preserveStyles);
        const tam = entry.tamil.text.trim();
        lines.push(eng);
        if (tam) {
          lines.push(tam);
        }
        lines.push('\n---\n');
      }
    }
  }

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, lines.join('\n'), 'utf8');

  return outputPath;
}

function formatMdCell(text: string, isEnglish: boolean, preserveStyles: boolean): string {
  const clean = text.split('\n').map(l => l.trim()).filter(Boolean);
  if (clean.length === 0) return '';

  return clean.map((line, idx) => {
    let formatted = line.replace(/\|/g, '\\|');
    if (preserveStyles && isEnglish && idx === 0 && formatted.includes(':')) {
      const parts = formatted.split(':');
      formatted = `**${parts[0]}:**${parts.slice(1).join(':')}`;
    }
    return formatted;
  }).join('<br>');
}

function formatMdBlock(text: string, isEnglish: boolean, preserveStyles: boolean): string {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) return '';

  return lines.map((line, idx) => {
    if (preserveStyles && isEnglish && idx === 0 && line.includes(':')) {
      const parts = line.split(':');
      return `**${parts[0]}:** ${parts.slice(1).join(':').trim()}`;
    }
    return line;
  }).join('\n');
}
