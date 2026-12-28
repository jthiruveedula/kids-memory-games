// Prepares coloring pages: clear line art, the map of parts, a small picture
// and the page facts. Needs ImageMagick (`magick`). Run it only when art changes:
//   node scripts/coloring-pages.mjs <folder with color-*.webp> [folder for check pictures]
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { STEP, describe, findParts } from '../coloring/js/mask.js';

const [from, check] = process.argv.slice(2);
if (!from) throw new Error('Name the folder that holds the color-*.webp files');
const OUT = 'coloring/pages';
const list = JSON.parse(readFileSync(join(OUT, 'pages.json'), 'utf8'));

function magick(args, input) {
  const run = spawnSync('magick', args, { input, maxBuffer: 1 << 28 });
  if (run.status !== 0) throw new Error(String(run.stderr));
  return run.stdout;
}

const manifest = [];
for (const page of list) {
  const file = join(from, page.file);
  if (!existsSync(file)) throw new Error(`${file} is missing`);
  const [w, h] = String(magick(page.shape
    ? [file, ...page.shape, '-format', '%w %h', 'info:'] : [file, '-format', '%w %h', 'info:'])).split(' ').map(Number);
  const gray = magick([file, ...(page.shape || []), '-colorspace', 'Gray', '-depth', '8', 'gray:-']);
  if (gray.length !== w * h) throw new Error(`${page.id}: ${gray.length} bytes for ${w}x${h}`);

  const ink = new Uint8Array(w * h);
  for (let i = 0; i < ink.length; i++) ink[i] = gray[i] < 150 ? 1 : 0;
  const { map, parts } = findParts(ink, w, h, { gap: page.gap ?? 2 });

  const dir = join(OUT, page.id);
  mkdirSync(dir, { recursive: true });

  // Line art: warm black, see-through where the paper was.
  const rgba = Buffer.alloc(w * h * 4);
  for (let i = 0; i < ink.length; i++) {
    rgba[i * 4] = 0x2b; rgba[i * 4 + 1] = 0x21; rgba[i * 4 + 2] = 0x18;
    rgba[i * 4 + 3] = Math.max(0, Math.min(255, Math.round((235 - gray[i]) * 1.2)));
  }
  const size = ['-size', `${w}x${h}`, '-depth', '8'];
  magick([...size, 'rgba:-', '-define', 'webp:alpha-quality=80', '-quality', '60', join(dir, 'lines.webp')], rgba);
  magick([...size, 'rgba:-', '-background', '#FFFEF8', '-flatten', '-resize', '800x600', '-gravity', 'center',
    '-extent', '800x600', '-quality', '78', join(dir, 'thumb.webp')], rgba);

  const spread = Buffer.from(map, 0, map.length).map((v) => v * STEP);
  magick([...size, 'gray:-', '-strip', '-define', 'png:color-type=0', '-define', 'png:bit-depth=8',
    '-define', 'png:compression-level=9', join(dir, 'mask.png')], spread);
  // A picture tool may round the greys, and that would join parts together.
  const back = magick([join(dir, 'mask.png'), '-depth', '8', 'gray:-']);
  if (!back.equals(spread)) throw new Error(`${page.id}: the mask changed when it was saved`);

  const facts = {
    id: page.id, title: page.title, set: page.set, tier: page.tier, w, h, packVersion: page.packVersion ?? 1,
    // Numbers 1 to 199 are drawn parts. 200 to 254 are kept free for things added while playing.
    maskVersion: 1, symmetric: page.symmetric ?? false, slots: page.slots ?? [],
    regions: describe(map, w, h, ink).map((p) => ({ id: p.id, seed: p.seed, area: +(p.area / (w * h)).toFixed(4), box: p.box })),
  };
  writeFileSync(join(dir, 'page.json'), `${JSON.stringify(facts)}\n`);
  manifest.push({
    id: page.id, title: page.title, say: page.say, set: page.set, tier: page.tier, regionCount: parts.length - 1,
    teaches: page.teaches, promptId: page.promptId, version: 1, status: page.status, dualTierOf: null,
    festivalWindow: page.festivalWindow ?? null, alt: page.alt, w, h, packVersion: facts.packVersion,
  });
  console.log(page.id, `${w}x${h}`, 'parts', parts.length - 1, 'smallest', Math.min(...parts.map((p) => p.area / (w * h))).toFixed(4));

  if (check) {
    mkdirSync(check, { recursive: true });
    const rgb = Buffer.alloc(w * h * 3);
    for (let i = 0; i < map.length; i++) {
      const v = map[i];
      const hue = v < 2 ? [235, 235, 235] : [60 + (v * 97) % 190, 60 + (v * 151) % 190, 60 + (v * 53) % 190];
      const c = !v ? [255, 0, 0] : ink[i] ? hue.map((n) => n * 0.35) : hue;
      rgb.set(c, i * 3);
    }
    magick([...size, 'rgb:-', '-resize', '640x', join(check, `${page.id}.png`)], rgb);
  }
}
writeFileSync(join(OUT, 'manifest.json'), `${JSON.stringify(manifest, null, 1)}\n`);
