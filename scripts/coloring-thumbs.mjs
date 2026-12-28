// Makes the small coloured picture of each starter page from its map of places, its lines and
// its example colours. Needs ImageMagick (`magick`). Run it after coloring-pages.mjs, or when
// STARTERS in coloring/js/example.js changes:
//   node scripts/coloring-thumbs.mjs
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { exampleColours, tintPixels } from '../coloring/js/example.js';
import { STEP } from '../coloring/js/mask.js';

const OUT = 'coloring/pages';

function magick(args, input) {
  const run = spawnSync('magick', args, { input, maxBuffer: 1 << 28 });
  if (run.status !== 0) throw new Error(String(run.stderr));
  return run.stdout;
}

for (const { id } of JSON.parse(readFileSync(join(OUT, 'pages.json'), 'utf8'))) {
  const mask = join(OUT, id, 'mask.png');
  const [w, h] = String(magick([mask, '-format', '%w %h', 'info:'])).split(' ').map(Number);
  const map = Uint8Array.from(magick([mask, '-depth', '8', 'gray:-']), v => Math.round(v / STEP));
  const words = tintPixels(map, w, h, exampleColours({ id }, { w, h, map }));
  magick(['-size', `${w}x${h}`, '-depth', '8', 'rgba:-', join(OUT, id, 'lines.webp'), '-composite', '-background', '#FFFEF8', '-flatten',
    '-resize', '800x600', '-gravity', 'center', '-extent', '800x600', '-quality', '80', join(OUT, id, 'thumb.webp')], Buffer.from(words.buffer));
  console.log(id);
}
