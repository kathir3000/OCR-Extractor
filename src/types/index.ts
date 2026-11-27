/**
 * Core type definitions for OCR-Extractor
 */

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TextItem extends BoundingBox {
  str: string;
  confidence?: number;
  font?: string;
  fontSize?: number;
  isBold?: boolean;
  isItalic?: boolean;
}

export type ColumnType = 'left' | 'right' | 'full';

export interface TextBlock {
  items: TextItem[];
  column: ColumnType;
  yStart: number;
  yEnd: number;
  xStart: number;
  xEnd: number;
  text: string;
  isHeadword?: boolean;
}

export interface PairedEntry {
  id: string;
  pageNumber: number;
  english: TextBlock;
  tamil: TextBlock;
}

export type ExtractionTrack = 'text-layer' | 'digital' | 'ocr';

export type QualityRating = 'high' | 'medium' | 'low';

export interface PageExtractionResult {
  pageNumber: number;
  trackUsed: ExtractionTrack;
  entries: PairedEntry[];
  unpairedBlocks?: TextBlock[];
  confidence?: number;
  qualityRating?: QualityRating;
}

export interface ExtractionOptions {
  pages?: string;
  format?: 'docx' | 'txt' | 'md' | 'rtf';
  lang?: string;
  dpi?: number;
  preserveStyles?: boolean;
  forceOcr?: boolean;
  layout?: 'table' | 'sequential';
  output?: string;
  jobId?: string;
  originalName?: string;
  skipWrite?: boolean;
  onProgress?: (progress: ProgressUpdate) => void;
}

export interface ProgressUpdate {
  stage: 'detecting' | 'rasterizing' | 'preprocessing' | 'ocr' | 'pairing' | 'writing' | 'completed';
  currentPage: number;
  totalPages: number;
  completedPagesCount?: number;
  entriesExtracted?: number;
  averageConfidence?: number;
  percent: number;
  message: string;
}
