import { runPipeline } from '../src/core/pipeline.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const input = path.join(__dirname, 'fixtures', 'sample-page-1.jpg');
  const output = path.join(__dirname, 'fixtures', 'preview-sample-1.docx');

  const result = await runPipeline(input, {
    format: 'docx',
    layout: 'table',
    preserveStyles: true,
    output
  });

  const exists = await fs.stat(result.outputPath).then(() => true).catch(() => false);
  const size = (await fs.stat(result.outputPath)).size;
  console.log('DOCX generated successfully:', exists, 'Size:', size, 'bytes');
}

main().catch(console.error);
