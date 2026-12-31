// The coloured example: one friendly way to colour a page, shown while a button is held.
// Only a suggestion. It never touches the paint, and nothing is ever compared with it.
import { H, W, tinted } from './pen.js';
import { readId, sketch } from './draw.js';

// Colours by name. None is pure white, so a filled place can be told from bare paper.
const sky = '#d9efff', dusk = '#9a93cf', cream = '#fdf0d5', snow = '#fdfdf8';
const red = '#ee5a50', deepRed = '#c93a46', coral = '#ff8a75', orange = '#ff9a2e', amber = '#ffb52e', yellow = '#ffd646', lemon = '#ffe98a';
const lime = '#b5e05a', grass = '#a6da78', green = '#5fbc68', leafy = '#7ccc6c', forest = '#3f9a58', teal = '#46b7a6', aqua = '#a8ece6';
const pale = '#c5e9ff', blue = '#5c97e8', navy = '#5a78c8', lilac = '#c4a1ee', violet = '#9668d2', pink = '#ff94bb', rose = '#f26088', blush = '#ffb3c0';
const brown = '#b57c4e', wood = '#d69d62', sand = '#f4dba0', skin = '#ffd6a8', grey = '#cfd8e8', steel = '#6d6f86', coal = '#4d4e62';

// Starter pages: every place in the mask, by what it is a picture of. Place 1 is the background.
export const STARTERS = {
  lion: { [sky]: [1], '#ea8a35': [2, 6, 8], [yellow]: [3], '#ffcd66': [4, 11], [blush]: [5, 7, 9, 10, 14], '#f7b449': [12, 17, 19, 20, 21], '#9a5a42': [13], [rose]: [15], '#cc6420': [16], [lemon]: [18], [skin]: [22, 23, 24], [snow]: [25, 26] },
  elephant: { [sky]: [1], [aqua]: [2, 3, 6], [blush]: [4, 5], [coral]: [7, 8, 9, 11, 12, 14, 17], [yellow]: [10, 19], [lilac]: [13, 15, 18, 20, 21, 25, 26, 27], '#a9bbec': [16], [green]: [22, 23, 28, 30], '#8c9cd6': [24, 29] },
  oona: { [pale]: [1], [green]: [2], [brown]: [3], '#4a80d8': [4], [blue]: [5], [grass]: [6], [snow]: [7], '#d5e9ff': [8, 9], [orange]: [10], [pink]: [11], [yellow]: [12] },
  car: { [sky]: [1], [snow]: [2, 3, 13, 14], [red]: [4], [pale]: [5, 6], [deepRed]: [7, 8, 9, 12, 22], [yellow]: [10, 11, 16, 19, 20], [coal]: [15, 17], [grey]: [18], [steel]: [21, 23] },
  firetruck: { [sky]: [1, 3, 4, 5, 6, 7, 9, 10, 11, 12, 14], [grey]: [2, 41, 42, 43, 44], [amber]: [8, 28], [red]: [13, 15, 19, 21], [pale]: [16, 18], [coral]: [17], [blue]: [20], [snow]: [22, 23, 38], [yellow]: [24, 35, 25, 36, 46, 47], [deepRed]: [26, 27, 40, 45], [orange]: [31, 39], '#e8b132': [52, 53], '#a52f3a': [29, 30, 33], [lemon]: [32], [coal]: [34, 37, 49, 51], [steel]: [48, 50] },
  ambulance: { [sky]: [1], [blue]: [2], [red]: [3, 8, 19], [grey]: [4, 9, 10, 15, 16, 17, 18], [lemon]: [5, 11, 12], [yellow]: [6], [pale]: [7], [coal]: [13, 14] },
  police: { [sky]: [1, 21], [red]: [2, 12], [blue]: [3], [grey]: [4, 15, 16, 17, 18], '#6288dc': [5], [pale]: [6, 7, 8], '#8facef': [9], [yellow]: [10], [snow]: [11], [coal]: [13, 14], [navy]: [19], [steel]: [20] },
  bus: { [sky]: [1], [orange]: [2, 3], '#ffc93c': [4], [pale]: [5, 10, 11, 12, 13], '#f29c30': [6, 7, 8, 9, 16], [grey]: [14, 23, 24, 29, 30, 31], [lemon]: [15], [snow]: [17, 18, 20], [blue]: [19, 21], [red]: [22], '#de8c2a': [25, 26], [coal]: [27, 28], [yellow]: [32, 33] },
  'shapes-friends': { [cream]: [1], [blue]: [2], [orange]: [3], [green]: [4], [yellow]: [5], [lilac]: [6], [amber]: [7], [rose]: [8] },
  'shape-house': { [sky]: [1], [snow]: [2], [yellow]: [3, 15], [red]: [4], [forest]: [5], [skin]: [6], [pale]: [7, 8, 10, 11], [violet]: [9], [brown]: [12], [pink]: [13, 14], '#cfc2b2': [16, 19], [green]: [17, 18] },
  'shape-rocket': { '#a3b6ee': [1], [lemon]: [2], '#f0c968': [4, 6], [red]: [3, 8, 11, 13], [yellow]: [5, 10, 12, 18, 16], '#efeafc': [7], [skin]: [9], [amber]: [14], '#ff842e': [15], '#e8e6f6': [17, 19] },
  'shape-train': { [sky]: [1, 38, 39, 40], [yellow]: [2, 10, 13, 19, 31], [snow]: [3, 4], '#e2e8f4': [5, 6], [red]: [7, 17, 25, 28, 29, 30], [rose]: [8, 9], [blue]: [11, 26], [teal]: [12], [pale]: [14], [lilac]: [15, 16], [violet]: [18, 20], '#3a9686': [21], [grey]: [22, 23, 24], [amber]: [27], [steel]: [32, 33, 34, 35, 36, 37], [wood]: [41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60] },
};

// Drawn pages: the colours of each thing in the order it is drawn. A list inside the list is a
// choice, so that one flower or balloon on a page differs from the next. The last colour repeats.
const each = (...sets) => ({ sets });
const PARTS = {
  flower: each([coral], [lilac], [pink], [amber], [blue]), middle: [yellow], fruit: [red],
  balloon: each([red, red, yellow], [blue, blue, yellow], [green, green, lemon], [violet, violet, yellow], [orange, orange, lemon]),
  fish: each([orange, amber, orange, yellow], [rose, pink, rose, lemon], [teal, aqua, teal, yellow], [violet, lilac, violet, pink]),
  butterfly: each([orange, amber, lemon, yellow, orange, amber, lemon, yellow, brown, brown], [violet, lilac, pink, lemon, violet, lilac, pink, lemon, brown, brown], [blue, pale, yellow, pink, blue, pale, yellow, pink, brown, brown]),
  cupcake: each([amber, pink, blush, '#ffd0da', red], [teal, lilac, '#d9c2f5', '#ecdffb', yellow], [violet, lemon, '#fff0ad', cream, rose]),
  snail: [sand, orange, amber, yellow], caterpillar: [leafy, lime, leafy, lime, orange, orange, yellow],
  friend: each([lilac, lilac, violet, violet, lilac, cream, snow], [teal, teal, forest, forest, teal, aqua, snow], [amber, amber, orange, orange, amber, lemon, snow]),
  pumpkin: [forest, orange, orange, amber, amber, '#ffc04a'],
  ghost: ['#f1eefc', '#f1eefc', '#f7f5ff', pink], bat: [violet, violet, violet, violet, violet, violet, '#8a62c0', lilac],
  house: each([skin, red, brown, pale], [lemon, blue, violet, pale], [aqua, violet, rose, lemon], [blush, teal, brown, pale]),
  tree: [brown, green, leafy, '#92d67c'], sun: [amber, yellow], cloud: [snow], moon: [lemon], star: [yellow], plainStar: [yellow],
  heart: [rose, blush], circle: each([blue, pale], [orange, lemon]), square: each([green, lime], [violet, lilac]), triangle: [amber, pink], shell: [sand, blush],
  hill: [grass], stalk: [green], leaf: [leafy], calyx: [green], seed: ['#5a3a2a'],
  wedge: [amber], petal: [leafy], blade: [leafy], hand: [leafy], blossom: [yellow, yellow, yellow, yellow, yellow, orange],
  fig: ['#8e5aa8'], figOpen: ['#8e5aa8', cream, blush], 'figOpen>seed': [rose], 'vine-tomato': [red], pod: [red, green],
  'ring-okra': [leafy, grass], 'ring-okra>wedge': [cream],
  'food-apple': [red], 'food-banana': [yellow], 'food-mango': [amber], 'food-orange': [orange], 'food-pear': [lime],
  'food-strawberry': [red], 'food-carrot': [orange], 'food-tomato': [red], 'food-brinjal': ['#8a55ac', green],
  'food-pumpkin': [orange, orange, amber, amber, '#ffc04a'], 'food-watermelon': [leafy, forest], 'food-kiwi': ['#b0844c', '#cda466'],
  'food-onion': ['#cc6a9e', '#de8ab6', '#eaaccc', '#b85a8e'], 'food-capsicum': ['#f4673e', '#ff8a5c'],
  'food-pomegranate': [deepRed, '#de4256'], 'food-okra': ['#86c250', forest], 'food-peas': ['#6fc04c', lime, lime, lime, lime, lime, forest],
  'food-cabbage': ['#8fcf6a', '#a2da7a', '#c6e89c', '#e4f6ba'], 'food-chilli': [red, forest], 'food-potato': ['#dcb070'], 'food-radish': [rose],
  'cut-orange': [orange, cream], 'cut-orange>wedge': [amber], 'cut-watermelon': ['#56a645', '#dcf0b4', '#f7606a'],
  'cut-kiwi': ['#b0844c', '#a4d654', '#f3f6c8'], 'cut-kiwi>wedge': ['#bfe372'],
  'cut-apple': [red, cream, '#f6dfae'], 'cut-apple>wedge': ['#e9c98a'],
  'cut-peas': [leafy, grass, lime, lime, lime, lime, lime, green, forest],
  'cut-capsicum': ['#f4673e', cream], 'cut-capsicum>wedge': ['#ffb08a'], 'cut-capsicum>seed': [lemon],
  'cut-okra': [green, '#d8efa8', snow], 'cut-okra>wedge': [cream],
  'cut-onion': ['#c4609a', '#f6dcea', '#dd94bd', '#fae8f2', '#e4a9ca', '#fdf2f8', '#b98a6a'],
  'cut-pomegranate': [deepRed, red, cream], 'cut-pomegranate>wedge': [blush], 'cut-pomegranate>seed': [deepRed],
  'cut-cabbage': ['#86c862', '#a2da7a', '#bee590', '#d4eea8', '#e8f7c4', cream],
};
// Shapes a page draws for itself, and anything that differs on one page.
const PAGES = {
  flowers: { '': [green] }, fish: { '': [aqua], hill: [sand] }, wheel: { '': { cycle: [violet, yellow, coral, teal, pink, lime, blue, amber] } },
  market: { '': [wood, wood, sand, sand, sand, sand, brown, amber, amber, amber, amber, amber, amber, red, cream, red, cream, red, cream, red, cream] },
  patch: { '': [yellow, brown] },
  chillies: { '': ['#d9764a', '#ee9260'] },
  halved: { '': [deepRed, red, cream, cream, deepRed, red], wedge: [blush], seed: [deepRed] },
  rosette: { '': [leafy, cream, lemon], wedge: [amber] },
  night: { cloud: ['#e9e6fa'] },
  longbridge: { hill: [aqua] },
};
const NIGHT = ['night', 'pumpkins', 'ghosts', 'bats'];
const BOWL = [wood, blue, lemon];
const OTHER = [coral, yellow, teal, lilac, lime, amber, blue, pink];

const pick = (spec, i, nth) => {
  if (spec.cycle) return spec.cycle[i % spec.cycle.length];
  const set = spec.sets ? spec.sets[nth % spec.sets.length] : spec;
  return set[Math.min(i, set.length - 1)];
};

// Follows the drawing: which thing is being drawn, and how many of its places are filled.
function painter(kind) {
  const own = PAGES[kind.id] ?? {}, rest = own[''] ?? (kind.plate ? [leafy] : kind.set === 'food' ? BOWL : OTHER);
  const seen = new Map(), used = new Set();
  let at = { name: '', under: kind.id, n: 0, nth: 0 };
  return {
    used,
    enter(name) {
      const outer = at, nth = seen.get(name) ?? 0;
      seen.set(name, nth + 1);
      at = { name, under: outer.name || kind.id, n: 0, nth };
      return outer;
    },
    leave(outer) { at = outer; },
    next() {
      if (at.name[0] === '#') { used.add(at.name); at.n++; return at.name; }
      const spec = at.name ? own[at.name] ?? PARTS[`${at.under}>${at.name}`] ?? PARTS[at.name] ?? OTHER : rest;
      const colour = pick(spec, at.n++, at.nth);
      used.add(colour);
      return colour;
    },
  };
}

const newCanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// What shows where nothing is painted: night, a table top or the sky.
const behindOf = kind => kind.behind ?? (NIGHT.includes(kind.id) ? dusk : kind.plate || kind.set === 'food' ? cream : sky);

/** A drawn page in its example colours, for a preview. Same page, same colours as the full example. */
export function colourSketch(g, id, k = 1) {
  const { kind } = readId(id);
  tinted(painter(kind), () => sketch(g, id, k, behindOf(kind)));
}

/** Every pixel of the coloured example, without its lines: red, green, blue, alpha packed in 32 bits. */
export function tintPixels(map, w, h, colours) {
  const shade = [];
  for (const [id, hex] of colours) {
    const n = parseInt(hex.slice(1), 16);
    shade[id] = (255 << 24 | (n & 255) << 16 | (n & 0xff00) | n >> 16) >>> 0;
  }
  const words = new Uint32Array(w * h), queue = new Int32Array(w * h);
  let end = 0;
  for (let i = 0; i < words.length; i++) if (map[i] && shade[map[i]]) { words[i] = shade[map[i]]; queue[end++] = i; }
  // Colour runs on under the lines, so that no pale edge shows beside them.
  const spread = (to, from) => { if (!words[to]) { words[to] = words[from]; queue[end++] = to; } };
  for (let n = 0; n < end; n++) {
    const i = queue[n], x = i % w;
    if (x) spread(i - 1, i);
    if (x < w - 1) spread(i + 1, i);
    if (i >= w) spread(i - w, i);
    if (i < words.length - w) spread(i + w, i);
  }
  return words;
}

/** The same on a canvas as large as the map of places. Null when the device has no room for one. */
export function tintMap(map, w, h, colours) {
  const sheet = newCanvas(w, h), g = sheet.getContext('2d');
  if (!g) return null;
  const pixels = g.createImageData(w, h);
  new Uint32Array(pixels.data.buffer).set(tintPixels(map, w, h, colours));
  g.putImageData(pixels, 0, 0);
  return sheet;
}

// Draws the page again in colour, then gives each place of the mask the colour it mostly shows.
function drawn(page, art, canvas) {
  const { kind } = readId(page.id), brush = painter(kind);
  const g = canvas(W, H).getContext('2d', { willReadFrequently: true });
  tinted(brush, () => sketch(g, page.id, 1));
  const px = g.getImageData(0, 0, W, H).data;
  const names = new Map([...brush.used].map(c => [parseInt(c.slice(1), 16), c]));
  const votes = [], sizes = [];
  for (let y = 0; y < art.h; y++) {
    const row = Math.floor((y + 0.5) * H / art.h) * W;
    for (let x = 0; x < art.w; x++) {
      const id = art.map[y * art.w + x];
      if (!id) continue;
      sizes[id] = (sizes[id] ?? 0) + 1;
      const o = (row + Math.floor((x + 0.5) * W / art.w)) * 4;
      const c = names.get((px[o] << 16) | (px[o + 1] << 8) | px[o + 2]);
      if (c) { const v = votes[id] ??= new Map(); v.set(c, (v.get(c) ?? 0) + 1); }
    }
  }
  const behind = behindOf(kind);
  const colours = new Map();
  sizes.forEach((size, id) => {
    let best = behind, most = size * 0.3;
    for (const [c, n] of votes[id] ?? []) if (n > most) { best = c; most = n; }
    colours.set(id, best);
  });
  return colours;
}

/** A colour for every place on the page: Map of place number to '#rrggbb'. Empty for blank paper. */
export function exampleColours(page, art, canvas = newCanvas) {
  if (page.blank || !art?.map) return new Map();
  if (page.drawn && readId(page.id)) return drawn(page, art, canvas);
  const known = new Map();
  for (const [colour, ids] of Object.entries(STARTERS[page.id] ?? {})) for (const id of ids) known.set(id, colour);
  const colours = new Map();
  for (const id of new Set(art.map)) if (id) colours.set(id, known.get(id) ?? (id === 1 ? sky : OTHER[id % OTHER.length]));
  return colours;
}
