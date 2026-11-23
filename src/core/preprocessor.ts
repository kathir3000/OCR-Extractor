import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

export interface PreprocessOptions {
  grayscale?: boolean;
  normalize?: boolean;
  sharpen?: boolean;
  threshold?: number;
}

/**
 * Preprocess image using Sharp to enhance text contrast and character edges for OCR.
 */
export async function preprocessImage(
  inputPath: string,
  outputPath: string,
  options: PreprocessOptions = {}
): Promise<string> {
  const {
    grayscale = true,
    normalize = true,
    sharpen = true
  } = options;

  let pipeline = sharp(inputPath);

  if (grayscale) {
    pipeline = pipeline.grayscale().toColourspace('b-w');
  }

  if (normalize) {
    pipeline = pipeline.normalize();
  }

  if (sharpen) {
    pipeline = pipeline.sharpen({ sigma: 1.0, m1: 1.5, m2: 0.5 });
  }

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await pipeline.toFile(outputPath);

  return outputPath;
}
