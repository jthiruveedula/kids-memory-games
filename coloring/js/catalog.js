// Which pages there are, and which one to offer. Starter pages are pictures;
// drawn pages are made from a seed, so there is always another one.
import { mix } from '../../js/today.js';
import { seeded, shuffle, one } from '../../js/engine/random.js';
import { STEP } from './mask.js';
import { DRAWN_VERSION, KINDS, blankPaper, build, drawnId, drawnPage, readId } from './draw.js';

export const SETS = [
  { id: 'cast', say: 'Friends', art: 'whale' },
  { id: 'vehicles', say: 'Cars and trucks', art: 'bus' },
  { id: 'nature', say: 'Outside', art: 'flower' },
  { id: 'scenes', say: 'Places', art: 'house' },
  { id: 'shapes', say: 'Shapes', art: 'star' },
  { id: 'sea', say: 'The sea', art: 'fish' },
];
const DOTS = ['sun', 'fish', 'circle'];
const base36 = n => (n >>> 0).toString(36);

const kinds = spooky => KINDS.filter(k => spooky || !k.spooky);
const suits = (page, band) => band !== 'A' || page.tier === 1;

/** The same page all day long, and a different one tomorrow. */
export function todaysPage(day, band, starters = [], spooky = true) {
  const seed = mix(day, band !== 'A' ? 77 : 76);
  const rng = seeded(seed);
  const own = starters.filter(p => suits(p, band));
  if (own.length && rng() < 1 / 3) return one(rng, own).id;
  return drawnId(one(rng, kinds(spooky)).id, seed, band !== 'B');
}

/** n newly drawn pages, each a different kind. `set` keeps to one shelf. */
export function fresh(seed, band, { n = 6, spooky = true, set } = {}) {
  const shelf = kinds(spooky).filter(k => !set || k.set === set);
  const rng = seeded(seed);
  const out = [];
  while (shelf.length && out.length < n) {
    for (const k of shuffle(rng, shelf)) if (out.length < n) out.push(drawnId(k.id, mix(seed, out.length + 1), band !== 'B'));
  }
  return out;
}

export const blankId = seed => `blank-${base36(seed)}`;

/** Starter pages in an order that changes with the seed. Simple ones come first for the youngest. */
export function shelfOrder(starters, seed, band) {
  const mixed = shuffle(seeded(seed), [...starters]);
  return band !== 'A' ? mixed : [...mixed.filter(p => p.tier === 1), ...mixed.filter(p => p.tier !== 1)];
}

export class Catalog {
  #starters = [];
  get starters() { return this.#starters; }

  async open() {
    try {
      const answer = await fetch('pages/manifest.json');
      if (answer.ok) this.#starters = await answer.json();
    } catch { /* offline before the first visit finished: drawn pages still work */ }
    return this;
  }

  /** What a page is called, or null when the id means nothing. */
  page(id) {
    if (/^blank-[0-9a-z]{1,7}$/.test(id)) return { id, title: 'Blank Page', say: 'Your own page!', w: 1200, h: 900, packVersion: DRAWN_VERSION, blank: true };
    return this.#starters.find(p => p.id === id) ?? (readId(id) ? drawnPage(id) : null);
  }

  /** Everything the easel needs. Rejects when a starter's art is not here and there is no network. */
  async art(page, band) {
    if (page.blank) return blankPaper(band !== 'A' ? 'none' : DOTS[parseInt(page.id.slice(6), 36) % DOTS.length]);
    if (page.drawn) return build(page.id);
    const [lines, mask] = await Promise.all(['lines.webp', 'mask.png'].map(f => picture(`pages/${page.id}/${f}?v=${page.packVersion}`)));
    const { naturalWidth: w, naturalHeight: h } = mask;
    if (lines.naturalWidth !== w || lines.naturalHeight !== h) throw new Error(`${page.id}: mask and lines differ in size`);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(mask, 0, 0);
    const px = g.getImageData(0, 0, w, h).data;
    const map = new Uint8Array(w * h);
    for (let i = 0; i < map.length; i++) map[i] = Math.round(px[i * 4] / STEP);
    return { w, h, map, lines };
  }
}

async function picture(src) {
  const img = new Image();
  img.alt = '';
  img.src = src;
  await img.decode();
  return img;
}
