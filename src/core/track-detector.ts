import { PDFExtract } from 'pdf.js-extract';
import { ExtractionTrack, TextItem } from '../types/index.js';
import { APP_CONFIG } from '../utils/config.js';

export interface DetectionResult {
  track: ExtractionTrack;
  hasTextLayer: boolean;
  charCount: number;
}

/**
 * Detect whether a document page has an embedded digital/OCR text layer or requires OCR.
 */
export async function detectPageTrack(
  filePath: string,
  pageNumber: number,
  forceOcr: boolean = false
): Promise<DetectionResult> {
  if (forceOcr) {
    return { track: 'ocr', hasTextLayer: false, charCount: 0 };
  }

  const ext = filePath.toLowerCase();
  if (ext.endsWith('.jpg') || ext.endsWith('.jpeg') || ext.endsWith('.png') || ext.endsWith('.tiff') || ext.endsWith('.bmp')) {
    return { track: 'ocr', hasTextLayer: false, charCount: 0 };
  }

  try {
    const pdfExtract = new PDFExtract();
    const data = await pdfExtract.extract(filePath, {
      firstPage: pageNumber,
      lastPage: pageNumber
    });

    if (data && data.pages && data.pages.length > 0) {
      const page = data.pages[0];
      const totalChars = page.content.reduce((acc, item) => acc + item.str.trim().length, 0);

      if (totalChars >= APP_CONFIG.MIN_TEXT_LAYER_CHARS) {
        return {
          track: 'text-layer',
          hasTextLayer: true,
          charCount: totalChars
        };
      }
    }

    return { track: 'ocr', hasTextLayer: false, charCount: 0 };
  } catch {
    return { track: 'ocr', hasTextLayer: false, charCount: 0 };
  }
}

/**
 * Extract text items directly from the embedded digital/OCR text layer of a PDF page.
 */
export async function extractTextLayerItems(
  filePath: string,
  pageNumber: number
): Promise<TextItem[]> {
  const pdfExtract = new PDFExtract();
  const data = await pdfExtract.extract(filePath, {
    firstPage: pageNumber,
    lastPage: pageNumber
  });

  if (!data || !data.pages || data.pages.length === 0) {
    return [];
  }

  const page = data.pages[0];
  return page.content
    .filter(c => c.str && c.str.trim())
    .map(c => ({
      str: c.str,
      x: c.x,
      y: c.y,
      width: c.width,
      height: c.height,
      font: c.fontName,
      isBold: c.fontName?.toLowerCase().includes('bold') || false,
      isItalic: c.fontName?.toLowerCase().includes('italic') || false
    }));
}
