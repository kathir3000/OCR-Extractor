import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const APP_CONFIG = {
  // Tessdata path resolution (offline language packs)
  TESSDATA_PATH: path.resolve(__dirname, '../../tessdata'),
  TEMP_DIR: path.resolve(__dirname, '../../.temp'),
  DEFAULT_LANG: 'eng+tam',
  DEFAULT_DPI: 300,
  DEFAULT_FORMAT: 'docx' as const,
  DEFAULT_LAYOUT: 'table' as const,
  WEB_PORT: parseInt(process.env.PORT || '3000', 10),
  
  // OCR and spatial thresholds
  MIN_TEXT_LAYER_CHARS: 50,
  COLUMN_SPLIT_MIDPOINT_RATIO: 0.5,
  ENTRY_Y_OVERLAP_TOLERANCE: 18, // px
  BLOCK_Y_GAP_THRESHOLD: 14 // px to break new block
};
