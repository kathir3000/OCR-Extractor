import { createWorker } from 'tesseract.js';
import { TextItem } from '../types/index.js';
import { APP_CONFIG } from '../utils/config.js';

export interface OcrEngineOptions {
  lang?: string;
  onProgress?: (progress: number) => void;
}

/**
 * Perform offline OCR on an image file using Tesseract.js with local traineddata.
 */
export async function runOfflineOcr(
  imagePath: string,
  options: OcrEngineOptions = {}
): Promise<TextItem[]> {
  const lang = options.lang || APP_CONFIG.DEFAULT_LANG;

  const worker = await createWorker(lang, 1, {
    langPath: APP_CONFIG.TESSDATA_PATH,
    cacheMethod: 'none',
    logger: m => {
      if (m.status === 'recognizing text' && options.onProgress && typeof m.progress === 'number') {
        options.onProgress(m.progress);
      }
    }
  });

  try {
    const { data } = await worker.recognize(imagePath);
    const items: TextItem[] = [];

    // Extract word-level text items with coordinates
    if (data && data.words) {
      for (const word of data.words) {
        if (!word.text || !word.text.trim()) continue;
        items.push({
          str: word.text,
          x: word.bbox.x0,
          y: word.bbox.y0,
          width: word.bbox.x1 - word.bbox.x0,
          height: word.bbox.y1 - word.bbox.y0,
          confidence: word.confidence,
          isBold: word.font_name?.toLowerCase().includes('bold') || false,
          isItalic: word.font_name?.toLowerCase().includes('italic') || false
        });
      }
    }

    return items;
  } finally {
    await worker.terminate();
  }
}
