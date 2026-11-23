import { runPipeline } from '../src/core/pipeline.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const input = path.join(__dirname, 'fixtures', 'sample-page-1.jpg');
  const output = path.join(__dirname, 'fixtures', 'preview-sample-1.txt');

  const result = await runPipeline(input, {
    format: 'txt',
    output
  });

  const text = await fs.readFile(result.outputPath, 'utf8');
  console.log('\n--- EXTRACTED_TEXT_START ---');
  console.log(text);
  console.log('--- EXTRACTED_TEXT_END ---\n');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
