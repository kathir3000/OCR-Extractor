import { runOfflineOcr } from '../src/core/ocr-engine.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const items = await runOfflineOcr(path.join(__dirname, 'fixtures', 'sample-page-1.jpg'));

  const minX = Math.min(...items.map(i => i.x));
  const maxX = Math.max(...items.map(i => i.x + i.width));
  const midpoint = minX + (maxX - minX) * 0.5;

  const rightItems = items.filter(i => i.x + i.width / 2 >= midpoint);
  const sortedRight = [...rightItems].sort((a, b) => a.y - b.y || a.x - b.x);

  const rightLines: { y: number; text: string }[] = [];
  for (const item of sortedRight) {
    const line = rightLines.find(l => Math.abs(l.y - item.y) <= 8);
    if (line) {
      line.text += ' ' + item.str;
    } else {
      rightLines.push({ y: item.y, text: item.str });
    }
  }

  console.log('\nDetected Right Lines (first 15):');
  rightLines.slice(0, 15).forEach((l, i) => {
    console.log(`Right Line ${i + 1} (y=${l.y}): ${l.text}`);
  });
}

main().catch(console.error);
