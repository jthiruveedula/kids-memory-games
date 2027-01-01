// Which pages there are, and which one to offer. Starter pages are pictures;
// drawn pages are made from a seed, so there is always another one.
import { dayOf, mix } from '../../js/today.js';
import { seeded, shuffle, one } from '../../js/engine/random.js';
import { distance, nearby, southern } from './calendar.js';
import { STEP } from './mask.js';
import { pixelIds, pixelPage } from './pixels.js';
import { DRAWN_VERSION, KINDS, blankPaper, build, drawnId, drawnPage, readId } from './draw.js';

// How far a starter page's places reach under its black lines: raised when only that changes, so new
// copies are fetched while a saved picture, which knows places by number, stays good.
const REACH = 3;

// The picker's shelves. A page may sit on more than one. `few` ones are all the youngest are shown.
export const THEMES = [
  { id: 'numbers', say: 'By number', art: 'crayon', few: true },
  { id: 'animals', say: 'Animals', art: 'cat', few: true },
  { id: 'birds', say: 'Birds', art: 'duck', few: true },
  { id: 'cars', say: 'Cars', art: 'car', few: true },
  { id: 'makers', say: 'Car Makers', ride: { kind: 'car', body: 2 }, few: true },
  { id: 'bikes', say: 'Bikes', ride: { kind: 'bike', body: 2 }, few: true },
  { id: 'vehicles', say: 'Vehicles', art: 'bus', few: true },
  { id: 'shapes', say: 'Shapes', art: 'shapes', few: true },
  { id: 'food', say: 'Food', art: 'apple', few: true },
  { id: 'nature', say: 'Nature', art: 'flower', few: true },
  { id: 'seasons', say: 'Seasons', art: 'sun' },
  { id: 'festivals', say: 'Festivals', art: 'lantern' },
  { id: 'patterns', say: 'Patterns', art: 'star' },
  { id: 'wonders', say: 'Wonders', art: 'moon' },
  { id: 'puzzles', say: 'Puzzles', art: 'key' },
];
// Older pages say only which set they came from; a few sit somewhere else.
const BY_SET = { cast: ['animals'], sea: ['animals'], vehicles: ['vehicles'], food: ['food'], nature: ['nature'], shapes: ['patterns'], party: ['festivals'], puzzles: ['puzzles'] };
const BY_ID = {
  car: ['cars', 'vehicles'], police: ['cars', 'vehicles'], ambulance: ['cars', 'vehicles'], firetruck: ['cars', 'vehicles'],
  friends: [], fish: ['animals', 'nature'], butterflies: ['animals', 'nature'], crawlers: ['animals', 'nature'], balloons: ['festivals'],
  treats: ['food'], street: ['nature'], night: ['nature'], 'shape-house': ['shapes', 'patterns'], 'shape-rocket': ['shapes', 'vehicles'], 'shape-train': ['shapes', 'vehicles'],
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

// A page with no time of its own is right on any day.
const inTime = (k, near) => !k.when || k.when.some(w => near.includes(w));

/** The same page all day long, and a different one tomorrow. */
export function todaysPage(day, band, starters = [], spooky = true, south = southern()) {
  const seed = mix(day, band !== 'A' ? 77 : 76);
  const rng = seeded(seed);
  const festive = spooky ? halloween[FESTIVE_DAYS.indexOf(fromHalloween(day))] : null;
  if (festive) return drawnId(festive.id, seed, band === 'A');
  const own = starters.filter(p => suits(p, band));
  // A festival drawing would look odd on most days, so it is never the daily page.
  // Nor is one from another season: no sunflowers in the snow.
  const near = nearby(day, { spooky, south });
  const daily = mixed(rng, band).filter(k => !k.themes?.includes('festivals') && inTime(k, near));
  if (own.length && rng() < 1 / 3) return one(rng, own).id;
  return drawnId(one(rng, daily).id, seed, band === 'A');
}

const whenOf = (k) => k.when ?? (k.spooky ? ['halloween'] : []);
// These shelves show every page they have: two hold every time of year, and nobody wants to miss an animal, a car or a shape.
export const WHOLE = ['numbers', 'seasons', 'festivals', 'animals', 'birds', 'cars', 'makers', 'bikes', 'shapes'];
const own = (seed, k, band) => drawnId(k.id, mix(seed, KINDS.indexOf(k) + 1), band === 'A');

/**
 * The pages for this time of year: festivals close by and the season, taken in turn.
 * `keys` are those with a page to show, the nearest first. The same all day.
 */
export function rightNow(day, band, { spooky = true, south = southern() } = {}) {
  const rng = seeded(mix(day, 78));
  const shelves = nearby(day, { spooky, south }).map((key) => ({ key, kinds: shuffle(rng,
    KINDS.filter((k) => whenOf(k).includes(key) && oldEnough(k, band) && wanted(k, spooky))) })).filter((s) => s.kinds.length);
  const max = band === 'A' ? 4 : 6;
  const picked = new Set();
  for (let i = 0; picked.size < max && shelves.some((s) => i < s.kinds.length); i++) {
    for (const s of shelves) if (picked.size < max && s.kinds[i]) picked.add(s.kinds[i]);
  }
  return { keys: shelves.map((s) => s.key), ids: [...picked].map((k) => own(day, k, band)) };
}

/**
 * n newly drawn pages, each a different kind. `theme` keeps to one shelf, which holds its festival pages all year.
 * The seasons, festivals, animals, birds, cars, car makers and shapes shelves give every kind they have, nearest in time first, whatever `n` says.
 */
export function fresh(seed, band, { n = 6, spooky = true, theme, day = dayOf(), south = southern() } = {}) {
  // Number pictures are a set of their own, and never turn up in the general rolls.
  if (theme === 'numbers') return pixelIds(band);
  const extra = !spooky ? [] : theme ? halloween : seasonal(day);
  const rng = seeded(seed);
  if (WHOLE.includes(theme)) {
    const away = (k) => Math.min(Infinity, ...whenOf(k).map((key) => distance(key, day, { south })));
    return [...plain, ...extra].filter((k) => themesOf(k).includes(theme) && oldEnough(k, band))
      .map((k) => [k, away(k)]).sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0)).map(([k]) => own(seed, k, band));
  }
  // Without a shelf to ask for, a page waits until its festival or season is near.
  const near = theme ? [] : nearby(day, { spooky, south });
  const shelf = theme ? [...plain, ...extra].filter(k => themesOf(k).includes(theme) && oldEnough(k, band))
    : [...mixed(rng, band).filter(k => inTime(k, near)), ...extra];
  // On a shelf of its own, half the oldest painter's pages are the unhurried plates, so they are never buried.
  const plates = theme && band === 'C' ? shuffle(rng, shelf.filter(k => k.plate)).slice(0, n >> 1) : [];
  const out = [];
  while (shelf.length && out.length < n) {
    for (const k of [...plates, ...shuffle(rng, shelf.filter(k => !plates.includes(k)))]) if (out.length < n) out.push(drawnId(k.id, mix(seed, out.length + 1), band === 'A'));
  }
  return out;
}

export const blankId = seed => `blank-${base36(seed)}`;

/** Blank paper that repeats every mark `n` times round its middle. */
export const kaleidoId = (n, seed) => 'kaleido-' + n + '-' + base36(seed);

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
    if (id?.startsWith('pixel-')) return pixelPage(id);
    if (/^blank-[0-9a-z]{1,7}$/.test(id)) return { id, title: 'Blank Page', say: 'Your own page!', w: 1200, h: 900, packVersion: DRAWN_VERSION, blank: true };
    const round = /^kaleido-(4|6|8|12)-[0-9a-z]{1,7}$/.exec(id);
    if (round) return { id, title: 'Kaleidoscope', say: 'Turn it round!', w: 1200, h: 900, packVersion: DRAWN_VERSION, blank: true, turns: Number(round[1]) };
    // A page made from a photo. Only this device holds it; the easel fetches it from the gallery.
    if (/^photo-[0-9a-z]{1,9}$/.test(id)) return { id, title: 'My Picture', say: 'Your picture!', w: 1200, h: 900, packVersion: 1, tier: 1, photo: true };
    // A page the child drew. Like a photo page, only this device holds it.
    if (/^draw-[0-9a-z]{1,9}$/.test(id)) return { id, title: 'My Drawing', say: 'Your drawing!', w: 1200, h: 900, packVersion: 1, tier: 1, own: true };
    return this.#starters.find(p => p.id === id) ?? (readId(id) ? drawnPage(id) : null);
  }

  /** Everything the easel needs. Rejects when a starter's art is not here and there is no network. */
  async art(page, band) {
    if (page.blank) return blankPaper(band !== 'A' || page.turns ? 'none' : DOTS[parseInt(page.id.slice(6), 36) % DOTS.length]);
    if (page.drawn) return build(page.id);
    const at = `pages/${page.id}`, v = `?v=${page.packVersion}`;
    const [lines, mask] = await Promise.all([picture(`${at}/lines.webp${v}`),
      // Without a network, a page opened before its places reached under the lines still opens.
      picture(`${at}/mask.png${v}.${REACH}`).catch(() => picture(`${at}/mask.png${v}`))]);
    const { naturalWidth: w, naturalHeight: h } = mask;
    if (lines.naturalWidth !== w || lines.naturalHeight !== h) throw new Error(`${page.id}: mask and lines differ in size`);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(mask, 0, 0);
    const px = g.getImageData(0, 0, w, h).data;
    const map = new Uint8Array(w * h);
    for (let i = 0; i < map.length; i++) map[i] = Math.round(px[i * 4] / STEP);
    return { w, h, map, lines, hd: width => finer(lines, width) };
  }
}

// A picture of lines made larger with its edges kept crisp: enlarged smoothly, then the soft rim that
// leaves on every line is drawn in again. Null when the device has no room for it.
export function crisp(d, scale) {
  const steep = Math.max(1, scale * 1.4);
  for (let i = 3; i < d.length; i += 4) d[i] = Math.max(0, Math.min(255, (d[i] - 128) * steep + 128));
}
function finer(lines, width) {
  const c = document.createElement('canvas');
  c.width = width; c.height = Math.round(width * lines.naturalHeight / lines.naturalWidth);
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  g.imageSmoothingQuality = 'high';
  g.drawImage(lines, 0, 0, c.width, c.height);
  const px = g.getImageData(0, 0, c.width, c.height);
  crisp(px.data, width / lines.naturalWidth);
  g.putImageData(px, 0, 0);
  return c;
}

async function picture(src) {
  const img = new Image();
  img.alt = '';
  img.src = src;
  await img.decode();
  return img;
}
