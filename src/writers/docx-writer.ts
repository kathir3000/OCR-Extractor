import fs from 'node:fs/promises';
import path from 'node:path';
import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableRow,
  TableCell,
  TextRun,
  WidthType,
  BorderStyle,
  HeadingLevel
} from 'docx';
import { PageExtractionResult, PairedEntry } from '../types/index.js';

export interface DocxWriterOptions {
  layout?: 'table' | 'sequential';
  preserveStyles?: boolean;
}

/**
 * Generate a Word document (.docx) from extracted pages.
 * Supports a 2-column table layout (default) or sequential interleaved layout.
 */
export async function writeDocx(
  results: PageExtractionResult[],
  outputPath: string,
  options: DocxWriterOptions = {}
): Promise<string> {
  const { layout = 'table', preserveStyles = false } = options;

  const children: (Paragraph | Table)[] = [];

  for (const page of results) {
    const confText = page.confidence ? ` (OCR Quality: ${page.confidence}% - ${page.qualityRating?.toUpperCase()})` : '';
    // Page Header
    children.push(
      new Paragraph({
        text: `Page ${page.pageNumber}${confText}`,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 240, after: 120 }
      })
    );

    if (layout === 'table') {
      children.push(createTableFromEntries(page.entries, preserveStyles));
    } else {
      for (const entry of page.entries) {
        children.push(...createSequentialParagraphs(entry, preserveStyles));
      }
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children
      }
    ]
  });

  const buffer = await Packer.toBuffer(doc);
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, buffer);

  return outputPath;
}

function createTableFromEntries(entries: PairedEntry[], preserveStyles: boolean): Table {
  const rows = entries.map(entry => {
    return new TableRow({
      children: [
        new TableCell({
          width: { size: 50, type: WidthType.PERCENTAGE },
          margins: { top: 100, bottom: 100, left: 120, right: 120 },
          children: formatCellText(entry.english.text, true, preserveStyles)
        }),
        new TableCell({
          width: { size: 50, type: WidthType.PERCENTAGE },
          margins: { top: 100, bottom: 100, left: 120, right: 120 },
          children: formatCellText(entry.tamil.text, false, preserveStyles)
        })
      ]
    });
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1, color: 'E0E0E0' },
      bottom: { style: BorderStyle.SINGLE, size: 1, color: 'E0E0E0' },
      left: { style: BorderStyle.NONE },
      right: { style: BorderStyle.NONE },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: 'F0F0F0' },
      insideVertical: { style: BorderStyle.SINGLE, size: 1, color: 'F0F0F0' }
    },
    rows
  });
}

function createSequentialParagraphs(entry: PairedEntry, preserveStyles: boolean): Paragraph[] {
  return [
    ...formatCellText(entry.english.text, true, preserveStyles),
    ...formatCellText(entry.tamil.text, false, preserveStyles),
    new Paragraph({
      text: '— — —',
      spacing: { before: 80, after: 120 }
    })
  ];
}

function formatCellText(text: string, isEnglish: boolean, preserveStyles: boolean): Paragraph[] {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) {
    return [new Paragraph({ text: '' })];
  }

  return lines.map((line, idx) => {
    // If preserveStyles is active and line looks like a headword
    const isHeadword = preserveStyles && isEnglish && idx === 0 && line.includes(':');

    if (isHeadword) {
      const parts = line.split(':');
      const headword = parts[0] + ':';
      const remainder = parts.slice(1).join(':');

      return new Paragraph({
        children: [
          new TextRun({ text: headword, bold: true }),
          new TextRun({ text: remainder })
        ],
        spacing: { after: 60 }
      });
    }

    return new Paragraph({
      children: [new TextRun({ text: line })],
      spacing: { after: 60 }
    });
  });
}
