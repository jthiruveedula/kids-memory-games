// Which pages there are, and which one to offer. Starter pages are pictures;
// drawn pages are made from a seed, so there is always another one.
import { dayOf, mix } from '../../js/today.js';
import { seeded, shuffle, one } from '../../js/engine/random.js';
import { STEP } from './mask.js';
import { DRAWN_VERSION, KINDS, blankPaper, build, drawnId, drawnPage, readId } from './draw.js';

// The picker's shelves. A page may sit on more than one. `few` ones are all the youngest are shown.
export const THEMES = [
  { id: 'animals', say: 'Animals', art: 'cat', few: true },
  { id: 'vehicles', say: 'Vehicles', art: 'bus', few: true },
  { id: 'food', say: 'Food', art: 'apple', few: true },
  { id: 'nature', say: 'Nature', art: 'flower', few: true },
  { id: 'seasons', say: 'Seasons', art: 'sun' },
  { id: 'festivals', say: 'Festivals', art: 'lantern' },
  { id: 'patterns', say: 'Patterns', art: 'star' },
  { id: 'wonders', say: 'Wonders', art: 'sun' },
  { id: 'puzzles', say: 'Puzzles', art: 'key' },
];
// Older pages say only which set they came from; a few sit somewhere else.
const BY_SET = { cast: ['animals'], sea: ['animals'], vehicles: ['vehicles'], food: ['food'], nature: ['nature'], shapes: ['patterns'], party: ['festivals'], puzzles: ['puzzles'] };
const BY_ID = {
  friends: [], fish: ['animals', 'nature'], butterflies: ['animals', 'nature'], crawlers: ['animals', 'nature'], balloons: ['festivals'],
  treats: ['food'], street: ['vehicles'], night: ['nature'], 'shape-house': ['patterns'], 'shape-rocket': ['patterns', 'vehicles'], 'shape-train': ['patterns', 'vehicles'],
};
/** The shelves a page or a kind of page belongs on. */
export function themesOf(item) {
  const kind = item.drawn ? readId(item.id).kind : item;
  return BY_ID[kind.id] ?? kind.themes ?? BY_SET[kind.set] ?? [];
}
const DOTS = ['sun', 'fish', 'circle'];
const base36 = n => (n >>> 0).toString(36);

const plain = KINDS.filter(k => !k.spooky);
const halloween = KINDS.filter(k => k.spooky);

/** Days from Halloween in the same year: -7 is a week before. */
function fromHalloween(day) {
  const year = new Date(day * 86400000).getUTCFullYear();
  return day - Date.UTC(year, 9, 31) / 86400000;
}
// From a week before to two weeks after, one more page joins the shelf each day.
// Outside that they stay on their own shelf, for a child who goes looking.
function seasonal(day) {
  const off = fromHalloween(day);
  return off < -7 || off > 14 ? [] : halloween.slice(0, off + 8);
}
// Three days at most, so a festival never takes over the daily page.
const FESTIVE_DAYS = [-4, -2, 0];

/** Whether this family wants to see the page at all. */
export const wanted = (page, spooky) => spooky || !page.spooky;
/** Some drawings are too fine for the youngest, and a few are for the oldest only. */
const oldEnough = (k, band) => !k.from || band === 'C' || (k.from === 'B' && band !== 'A');
const suits = (page, band) => (band !== 'A' || page.tier === 1) && oldEnough(page, band);
// There are so many foods that a mixed shelf would be half a grocer's. It takes a few.
const FEW = 3;
function mixed(rng, band) {
  const fit = plain.filter(k => oldEnough(k, band));
  return [...fit.filter(k => k.set !== 'food'), ...shuffle(rng, fit.filter(k => k.set === 'food')).slice(0, FEW)];
}
/** May this child open the page? Every list, the resume card and the address bar ask here. */
export const allowed = (page, { band, spooky }) => !!page && (!!page.blank || (suits(page, band) && wanted(page, spooky)));
/** Where an address leads. A page from an old link that is not for this child leads to hello. */
export function route(where, catalog, prefs) {
  const [name, id] = where.split('/');
  const page = name === 'page' ? catalog.page(id) : null;
  return page && !allowed(page, prefs) ? { name: '', id: undefined, page: null, refused: true } : { name, id, page, refused: false };
}

/** The same page all day long, and a different one tomorrow. */
export function todaysPage(day, band, starters = [], spooky = true) {
  const seed = mix(day, band !== 'A' ? 77 : 76);
  const rng = seeded(seed);
  const festive = spooky ? halloween[FESTIVE_DAYS.indexOf(fromHalloween(day))] : null;
  if (festive) return drawnId(festive.id, seed, band === 'A');
  const own = starters.filter(p => suits(p, band));
  // A festival drawing would look odd on most days, so it is never the daily page.
  const daily = mixed(rng, band).filter(k => !k.themes?.includes('festivals'));
  if (own.length && rng() < 1 / 3) return one(rng, own).id;
  return drawnId(one(rng, daily).id, seed, band === 'A');
}

/** n newly drawn pages, each a different kind. `theme` keeps to one shelf, which holds its festival pages all year. */
export function fresh(seed, band, { n = 6, spooky = true, theme, day = dayOf() } = {}) {
  const extra = !spooky ? [] : theme ? halloween : seasonal(day);
  const rng = seeded(seed);
  const shelf = theme ? [...plain, ...extra].filter(k => themesOf(k).includes(theme) && oldEnough(k, band)) : [...mixed(rng, band), ...extra];
  // On a shelf of its own, half the oldest painter's pages are the unhurried plates, so they are never buried.
  const plates = theme && band === 'C' ? shuffle(rng, shelf.filter(k => k.plate)).slice(0, n >> 1) : [];
  const out = [];
  while (shelf.length && out.length < n) {
    for (const k of [...plates, ...shuffle(rng, shelf.filter(k => !plates.includes(k)))]) if (out.length < n) out.push(drawnId(k.id, mix(seed, out.length + 1), band === 'A'));
  }
  return out;
}

export const blankId = seed => `blank-${base36(seed)}`;

/** Starter pages in an order that changes with the seed. Simple ones come first for the youngest. */
export function shelfOrder(starters, seed, band) {
  const all = shuffle(seeded(seed), [...starters]);
  return band !== 'A' ? all : [...all.filter(p => p.tier === 1), ...all.filter(p => p.tier !== 1)];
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
    // A page made from a photo. Only this device holds it; the easel fetches it from the gallery.
    if (/^photo-[0-9a-z]{1,9}$/.test(id)) return { id, title: 'My Picture', say: 'Your picture!', w: 1200, h: 900, packVersion: 1, tier: 1, photo: true };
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
