// The easel: one page, its colours, and the finger that paints it.
//
// From the bottom up: under (one colour per part), paint (brush strokes),
// decor (sparkles), fx (the stroke being drawn), assist (hints), and the line
// art on top. The map, the fills and the hints are kept at the size of the art;
// paint is kept as sharp as the screen can show. Only the view scales.
import { BACKGROUND, describe, nearest, resize } from './mask.js';
import { ERASER, GLOW, GOLD, Path, bow, finish, patternOn, sized, stamper, star, toothOf, toothTile, wash as drying } from './brushes.js';
import { tintMap } from './example.js';
import { History, Tiles } from './undo.js';
import { seeded } from '../../js/engine/random.js';
import { press } from './stamps.js';
import { WHOLE, css, shift, zoomTo } from './view.js';

export const PAPER = '#fffef8';
export const REACH = 12;
const PALM = 60;
// Two touches closer together than this belong to one hand; an older one is only resting.
const TOGETHER = 700;
// After such a second touch lifts, the paper waits a moment before it listens again.
const REST = 120;
// How long, and how far, one finger may be the first of two before it starts to paint.
const HOLD = 120;
const DRIFT = 6;
// A finger that has strayed no farther than this is only resting.
const STILL = 24;
export const STAMP = 130;
const WIDEST = 1600;
// Slower devices paint a smaller copy, and the page remembers that it did.
const LIGHT = 1100;
// How many times each brush touches the paper for a plain tap; the others touch once.
const TAPS = { crayon: 3, spray: 2, pencil: 6 };
const LAYERS = ['under', 'paint', 'decor', 'fx', 'assist', 'raw', 'clip'];

// How wide the paint is kept: enough for the screen's own dots, and never more than the device can carry.
// A page already begun keeps the width it began with.
export function paintWidth({ css, dpr, artW, tier, zooms, saved }) {
  if (saved) return saved.w ?? Math.min(artW, saved.lowRes ? LIGHT : WIDEST);
  if (tier === 2) return Math.min(artW, LIGHT);
  const cap = tier === 1 ? WIDEST : 2048;
  const want = Math.ceil(css * Math.min(dpr, 3) * (zooms ? 1.25 : 1) / 4) * 4;
  return Math.max(Math.min(artW, 1200), Math.min(cap, want));
}
// How wide the lines are drawn. They are a single sheet, so they can be finer than the paint, and stay
// clean when a page is zoomed. Slower devices keep the size the art came in.
export function lineWidth({ css, dpr, artW, tier, zooms }) {
  if (tier === 2) return artW;
  const want = Math.ceil(css * Math.min(dpr, 3) * (zooms ? 2 : 1) / 4) * 4;
  return Math.max(artW, Math.min(tier === 1 ? 2048 : 3200, want));
}
// The width of a picture that is kept, shared or put on the wall, and of one that is printed.
export const KEPT = 2048;
export const PRINTED = 3000;
// 1 on a device with little memory or few cores, else 0.
const modest = () => (navigator.deviceMemory <= 4 || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ? 1 : 0);

// Draws one layer into another size. A big step down goes by halves, so thin lines stay whole.
const fit = (g, from, w, h) => {
  let now = from, nw = from.naturalWidth || from.width, nh = from.naturalHeight || from.height;
  while (nw > w * 2) {
    const half = canvas(Math.ceil(nw / 2), Math.ceil(nh / 2));
    half.ctx.imageSmoothingQuality = 'high';
    half.ctx.drawImage(now, 0, 0, half.width, half.height);
    if (now !== from) now.width = 0;
    now = half; nw = half.width; nh = half.height;
  }
  g.imageSmoothingQuality = 'high';
  g.drawImage(now, 0, 0, w, h);
  if (now !== from) now.width = 0;
};

const canvas = (w, h, opts) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.ctx = c.getContext('2d', opts);
  return c;
};
const rgba = hex => {
  const n = parseInt(hex.slice(1), 16);
  return (255 << 24 | (n & 255) << 16 | (n & 0xff00) | n >> 16) >>> 0;
};
const RAINBOW = Array.from({ length: 256 }, (_, i) => rgba(bow(i / 256 * 320)));

const blend = (a, b, t) => {
  const mid = shift => Math.round((a >>> shift & 255) * (1 - t) + (b >>> shift & 255) * t);
  return (255 << 24 | mid(16) << 16 | mid(8) << 8 | mid(0)) >>> 0;
};
const RIM = rgba('#000000');

// How a filled part looks, dot by dot: flat, a slanted rainbow, or gold with still sparkles.
// Canvas matrices [a, b, c, d, e, f] that carry a mark round (cx, cy): n turns, and with `flip`
// the n reflections across the upright middle line, turned the same way. The first leaves it where it is.
export function spokes(n, flip, cx, cy) {
  return (flip ? [1, -1] : [1]).flatMap(side => Array.from({ length: n }, (_, i) => {
    const cos = Math.cos(i / n * 2 * Math.PI), sin = Math.sin(i / n * 2 * Math.PI);
    const a = side * cos, b = side * sin, c = -sin, d = cos;
    return [a, b, c, d, cx - a * cx - c * cy, cy - b * cx - d * cy];
  }));
}
export const apply = ([a, b, c, d, e, f], x, y) => [a * x + c * y + e, b * x + d * y + f];
// The box round a box once it has been carried.
const carried = (m, [x0, y0, x1, y1]) => {
  const corners = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => apply(m, x, y));
  const xs = corners.map(q => q[0]), ys = corners.map(q => q[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};
// Where the keys put a stamp on kaleidoscope paper, in degrees round the middle: a space's own point
// is the middle, where every copy would land on one.
const ROUND = [-80, -55, -30, -5, 20];

export function painter(colour, [x0, y0, x1, y1], k, rng) {
  if (colour === 'rainbow') {
    const span = x1 - x0 + y1 - y0 + 1;
    return (x, y) => RAINBOW[Math.floor((x - x0 + y - y0) / span * 256)];
  }
  if (colour === 'glow') {
    // Palest in the middle of the part, warmer towards its edge.
    const steps = Array.from({ length: 24 }, (_, i) => blend(rgba(GLOW[0]), rgba(GLOW[1]), i / 23));
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, far = Math.hypot(x1 - cx, y1 - cy) || 1;
    return (x, y) => steps[Math.min(23, Math.floor(Math.hypot(x - cx, y - cy) / far * 24))];
  }
  if (colour !== 'glitter') {
    const word = colour ? rgba(colour) : 0;
    return () => word;
  }
  const n = Math.max(6, Math.min(30, Math.round((x1 - x0) * (y1 - y0) / (5200 * k * k))));
  const stars = Array.from({ length: n }, () => [x0 + rng() * (x1 - x0), y0 + rng() * (y1 - y0), (10 + rng() * 12) * k]);
  const gold = rgba(GOLD), light = rgba('#fffbe0');
  return (x, y) => (stars.some(([sx, sy, r]) => {
    const dx = Math.abs(x - sx), dy = Math.abs(y - sy);
    return dx < r && dy < r && Math.sqrt(dx) + Math.sqrt(dy) < Math.sqrt(r);
  }) ? light : gold);
}

// The ground is a pale tone of the paint and the shapes are the paint; a very pale paint gets darker shapes.
export function patterned(flat, id, u) {
  return (x, y) => {
    const word = flat(x, y), on = patternOn(id, x, y, u);
    const pale = (word & 255) + (word >> 8 & 255) + (word >> 16 & 255) > 660;
    if (pale) return on ? blend(word, 0xff808080, .45) : word;
    return on ? word : blend(word, 0xffffffff, .62);
  };
}

// The order keys walk the spaces in: top to bottom in eight bands, left to right. The paper round the drawing comes last.
export function readingOrder(parts, [, height]) {
  const band = p => Math.floor(p.seed[1] * 8 / height);
  const inside = parts.filter(p => p.id > 1 && p.deep > 2).sort((a, b) => band(a) - band(b) || a.seed[0] - b.seed[0]);
  return inside.concat(parts.filter(p => p.id === 1));
}

// Pages kept before parts remembered their tool held only [part, colour].
export const recall = saved => new Map(saved?.regions ?? (saved?.fills ?? []).map(([id, colour]) => [id, { colour, tool: 'fill', patternId: null }]));

// Parts that share a line: looks along rows and columns for a change of part.
export function neighbours(map, w, h, reach = 16) {
  const near = new Map();
  const link = (a, b) => {
    if (!near.has(a)) near.set(a, new Set());
    near.get(a).add(b);
  };
  const walk = (from, step, n) => {
    let last = 0;
    let gap = 0;
    for (let i = 0, p = from; i < n; i++, p += step) {
      const id = map[p];
      if (!id) { gap++; continue; }
      if (last && id !== last && gap <= reach) { link(last, id); link(id, last); }
      last = id; gap = 0;
    }
  };
  for (let y = 0; y < h; y += 4) walk(y * w, 1, w);
  for (let x = 0; x < w; x += 4) walk(x, w, h);
  return near;
}

// Where a stroke may leave colour. Stage 1 keeps it in the part it began in.
export function allowed(stage, start, near, ids) {
  if (stage >= 4) return null;
  if (stage === 3 && start !== BACKGROUND) return new Set(ids.filter(id => id !== BACKGROUND));
  if (stage === 2) return new Set([start, ...(near.get(start) ?? [])].filter(id => start === BACKGROUND || id !== BACKGROUND));
  return new Set([start]);
}

export class Easel {
  // 'fill', 'paint' or 'stamp'.
  mode = 'fill';
  brush = null;
  stamp = 'apple';
  mirror = false;   // every mark twice, the second across the centre line
  turns = 1;        // above 1, kaleidoscope paper: every mark repeats this many times round the middle
  flip = false;     // and is reflected too
  pattern = null;   // what the bucket lays; null is flat
  // How big a stamp is, and how far from a part a tap still finds it, on a page 1200 or 1600 across.
  size = STAMP;
  reach = REACH;
  // Two fingers look closer. Off for the youngest, whose second finger is never meant.
  zooms = false;    // a closer look is on offer
  pinches = false;  // and two fingers or a wheel can ask for it
  stage = 1;
  // 0, 1 or 2: raised on devices that could not keep up, so the next page opens smaller.
  level = 0;
  // The narrowest a middle line may look, in screen dots, and the chosen thickness of brush and eraser.
  nib = 0;
  thick = { brush: 1, rub: 1 };
  #colour = '#e23b3b'; #box; #on; #rng; #page = null; #pointer = null; #stroke = null; #frame = 0; #clips = new Map(); #history = new History(); #demo = 0;
  #example = null; #keyed = 0; #held = new Map(); #lock = 0; #wait = null; #pinch = null; #view = WHOLE;

  // `on` hears: change(kind), fill(id, colour), start(), end(brush), sound(speed), touch(), slow(), stamp(), view().
  constructor(box, on, rng = Math.random) {
    this.#box = box; this.#on = on; this.#rng = rng;
    box.addEventListener('pointerdown', e => this.#down(e));
    box.addEventListener('pointermove', e => this.#move(e));
    box.addEventListener('pointerup', e => this.#up(e));
    box.addEventListener('pointercancel', e => this.#up(e));
    box.addEventListener('wheel', e => this.#wheel(e), { passive: false });
    box.addEventListener('contextmenu', e => e.preventDefault());
  }

  get view() { return this.#view; }
  // Moves the paper under the eye. Never while a stroke runs, and never into the undo list.
  look(view) {
    if (this.#stroke || view === this.#view) return;
    this.#view = view;
    this.#box.style.transform = css(view);
    this.#on.view?.();
  }

  // Kaleidoscope paper has its own way of repeating, so the mirror stays out of it.
  get #mirrored() { return this.mirror && this.turns === 1; }
  #round() { return spokes(this.turns, this.flip, this.#page.w / 2, this.#page.h / 2); }

  get canUndo() { return this.#history.canUndo; }
  get canRedo() { return this.#history.canRedo; }
  get busy() { return Boolean(this.#stroke); }
  get showing() { return Boolean(this.#example); }
  get filled() { return this.#page?.regions.size ?? 0; }
  get blank() { return !this.#page || (!this.#page.regions.size && !this.#page.painted); }
  get tier() { return Math.max(modest(), this.level); }
  // How wide a finished picture is kept. A slower device keeps a smaller one.
  get keptWidth() { return this.tier === 2 ? 1200 : KEPT; }
  get lowRes() { return Boolean(this.#page?.lowRes); }
  get parts() { return this.#page?.parts ?? []; }
  get map() { return this.#page?.map ?? null; }
  // The size of the map the parts are measured on.
  get mapSize() { return this.#page ? [this.#page.mw, this.#page.mh] : [0, 0]; }
  fillOf(id) { return this.#page?.regions.get(id)?.colour; }

  // '#rrggbb', 'rainbow' or 'glitter'. A second finger may change it while the first still draws.
  get colour() { return this.#colour; }
  set colour(colour) {
    this.#colour = colour;
    const s = this.#stroke;
    if (s && !s.wiping) this.#ink(s);
  }

  // art: { w, h, map, lines } where `lines` is an image or canvas with see-through paper.
  async open(art, saved = null) {
    this.close();
    // A page begun small stays small, so its strokes are never stretched and called sharp.
    const lowRes = saved ? Boolean(saved.lowRes) : this.tier === 2;
    const mw = Math.min(art.w, lowRes ? LIGHT : WIDEST);
    const mh = Math.round(mw * art.h / art.w);
    const map = mw === art.w && mh === art.h ? art.map : resize(art.map, art.w, art.h, mw, mh);
    const screen = { css: this.#box.clientWidth || Math.min(innerWidth, innerHeight * 4 / 3), dpr: devicePixelRatio || 1, artW: art.w, tier: this.tier, zooms: this.zooms };
    let w = paintWidth({ ...screen, saved });
    let sheets = this.#sheets(w, Math.round(w * art.h / art.w));
    // Some phones run out of room for paper; a smaller sheet still opens.
    if (!sheets) { w = Math.min(art.w, 1200); sheets = this.#sheets(w, Math.round(w * art.h / art.w)); }
    const h = Math.round(w * art.h / art.w);
    const page = {
      art, mw, mh, mk: mw / 1200, map, w, h, k: w / 1200, s: w / mw,
      reach: Math.max(4, this.reach * mw / art.w), regions: new Map(), painted: false, lowRes, pace: [], teeth: new Map(),
      parts: describe(map, mw, mh, art.wall ?? 0), near: neighbours(map, mw, mh),
      under: canvas(mw, mh), assist: canvas(mw, mh), ...sheets,
    };
    const lineW = lineWidth(screen);
    page.lines = (art.hd && lineW > art.w && art.hd(lineW)) || art.lines;
    page.pixels = new ImageData(mw, mh);
    page.words = new Uint32Array(page.pixels.data.buffer);
    page.tiles = new Tiles({ paint: page.paint.ctx, decor: page.decor.ctx }, w, h);
    this.#history = new History(w <= 1200 ? { cap: 40, bytes: 24e6, floor: 30 } : { cap: 40, bytes: 64e6, floor: 30 });
    page.assist.className = 'glow';
    page.lines.classList.add('lines');
    for (const layer of ['paint', 'decor']) if (saved?.[layer]) {
      const picture = await createImageBitmap(saved[layer]);
      page[layer].ctx.imageSmoothingQuality = 'high';
      page[layer].ctx.drawImage(picture, 0, 0, w, h);
      picture.close();
      page.painted = true;
      if (layer === 'decor') page.decorated = true;
    }
    this.#page = page;
    for (const [id, look] of recall(saved)) if (page.parts.some(p => p.id === id)) this.#colourPart(id, look);
    this.#box.replaceChildren(page.under, page.paint, page.decor, page.fx, page.assist, page.lines);
  }

  // The layers that hold paint, or null when the device has no room for them.
  #sheets(w, h) {
    const often = { willReadFrequently: true };
    const all = { paint: canvas(w, h, often), decor: canvas(w, h, often), fx: canvas(w, h), raw: canvas(w, h), clip: canvas(w, h) };
    if (Object.values(all).every(c => c.ctx)) return all;
    for (const c of Object.values(all)) c.width = 0;
    return null;
  }

  // The coloured example lies over the paint and under the lines, and only while it is asked for.
  // It is not part of the picture: nothing is saved from it, and painting waits until it goes.
  showExample(colours) {
    const page = this.#page;
    if (!page || this.#example) return;
    this.stopDemo();
    const sheet = tintMap(page.map, page.mw, page.mh, colours);
    if (!sheet) return;
    sheet.className = 'example';
    sheet.style.background = PAPER;
    this.#example = sheet;
    this.#box.insertBefore(sheet, page.lines);
  }

  /** The same, small and with its lines, to stand beside the paper. Null when there is no room for one. */
  examplePicture(colours, wide) {
    const page = this.#page, sheet = page && tintMap(page.map, page.mw, page.mh, colours);
    if (!sheet) return null;
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.className = 'thumb'; c.width = wide; c.height = Math.round(wide * page.mh / page.mw);
    c.setAttribute('aria-hidden', 'true');
    g.fillStyle = PAPER; g.fillRect(0, 0, c.width, c.height);
    for (const layer of [sheet, page.lines]) g.drawImage(layer, 0, 0, c.width, c.height);
    sheet.width = 0;
    return c;
  }

  hideExample() {
    if (!this.#example) return;
    this.#example.width = 0;
    this.#example.remove();
    this.#example = null;
  }

  close() {
    cancelAnimationFrame(this.#frame);
    this.stopDemo();
    this.hideExample();
    // Zero-size canvases hand their memory back at once on phones.
    if (this.#page) {
      for (const c of LAYERS) this.#page[c].width = 0;
      if (this.#page.core) this.#page.core.width = 0;
      for (const c of Object.values(this.#page.twin ?? {})) if (c) c.width = 0;
      if (this.#page.lines !== this.#page.art.lines) this.#page.lines.width = 0;
    }
    this.#page = null; this.#stroke = null; this.#pointer = null; this.#frame = 0;
    clearTimeout(this.#wait?.timer);
    this.#wait = null; this.#pinch = null; this.#lock = 0; this.#held.clear();
    this.look(WHOLE);
    this.#clips.clear();
    this.#history.clear();
    this.#box.replaceChildren();
  }

  undo() { return this.#step(() => this.#history.undo()); }
  redo() { return this.#step(() => this.#history.redo()); }

  // The picture as seen, for the gallery.
  picture(width = 1200, clean = false) {
    const { art, lines, under, paint, decor } = this.#page;
    const c = canvas(width, Math.round(width * art.h / art.w));
    c.ctx.fillStyle = clean && this.turns === 1 ? '#ffffff' : PAPER;
    c.ctx.fillRect(0, 0, c.width, c.height);
    const own = art.hd && width > (lines.naturalWidth || lines.width) ? art.hd(width) : null;
    // Lines alone would print a kaleidoscope as white paper.
    for (const layer of clean && this.turns === 1 ? [own ?? lines] : [under, paint, decor, own ?? lines]) fit(c.ctx, layer, c.width, c.height);
    if (own) own.width = 0;
    return c;
  }

  async save() {
    const p = this.#page;
    const blob = layer => new Promise(done => layer.toBlob(done));
    const regions = [...p.regions].map(([id, look]) => [id, { ...look }]);
    const [paint, decor] = await Promise.all([p.painted ? blob(p.paint) : null, p.decorated ? blob(p.decor) : null]);
    return { regions, paint, decor, lowRes: p.lowRes, w: p.w };
  }

  // Clean paper again. One step back brings everything home.
  wash() {
    const p = this.#page;
    if (!p || this.#stroke || this.blank) return false;
    const regions = [...p.regions];
    p.tiles.begin();
    p.tiles.touch('paint', 0, 0, p.w, p.h);
    p.tiles.touch('decor', 0, 0, p.w, p.h);
    const step = p.tiles.end(), was = p.painted;
    const wipe = () => {
      for (const [id] of regions) this.#colourPart(id, null);
      p.painted = false;
    };
    for (const layer of [p.paint, p.decor]) layer.ctx.clearRect(0, 0, p.w, p.h);
    wipe();
    this.#push({ bytes: step.bytes, swap: back => {
      p.tiles.swap(step);
      if (back) { for (const [id, look] of regions) this.#colourPart(id, look); p.painted = was; }
      else wipe();
    } });
    return true;
  }

  // A slow soft light on one part.
  glow(id) {
    const { assist: glow, map, parts, mw: w } = this.#page;
    const part = parts.find(p => p.id === id);
    if (!part) return;
    const [x0, y0, x1, y1] = part.box;
    const light = new ImageData(x1 - x0 + 1, y1 - y0 + 1);
    const words = new Uint32Array(light.data.buffer);
    for (let y = y0, i = 0; y <= y1; y++) for (let x = x0; x <= x1; x++, i++) if (map[y * w + x] === id) words[i] = 0xff8fdfff;
    glow.ctx.clearRect(0, 0, glow.width, glow.height);
    glow.ctx.putImageData(light, x0, y0);
    glow.classList.add('on');
    setTimeout(() => glow.classList.remove('on'), 1100);
  }

  // A pretend hand colours one part in quiet grey, then the grey fades away.
  demo(hand, done) {
    const p = this.#page;
    this.stopDemo();
    const part = p.parts.filter(q => q.id !== BACKGROUND && !p.regions.has(q.id)).sort((a, b) => b.area - a.area)[0] ?? p.parts.at(-1);
    if (!part) return;
    const [x0, y0, x1, y1] = part.box;
    const gap = 34 * p.mk;
    const points = [];
    for (let y = y0 + gap / 2, row = 0; y < y1 + gap / 2; y += gap, row++) {
      let from = Infinity;
      let to = -1;
      const line = Math.min(y1, Math.round(y)) * p.mw;
      for (let x = x0; x <= x1; x++) if (p.map[line + x] === part.id) { from = Math.min(from, x); to = x; }
      if (to >= 0) points.push(...(row % 2 ? [[to, y], [from, y]] : [[from, y], [to, y]]));
    }
    this.#useClip(new Set([part.id]));
    const g = p.assist.ctx;
    g.clearRect(0, 0, p.mw, p.mh);
    p.raw.ctx.setTransform(p.s, 0, 0, p.s, 0, 0);
    p.raw.ctx.clearRect(0, 0, p.mw, p.mh);
    p.assist.classList.add('show');
    this.#box.append(hand);
    const length = points.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - points[i][0], q[1] - points[i][1]), 0);
    const speed = Math.max(0.35 * p.mk, length / 12000);
    const started = performance.now();
    let i = 0;
    let walked = 0;
    let [hx, hy] = points[0];
    const raw = p.raw.ctx;
    raw.fillStyle = '#b9b2a8';
    const tick = now => {
      let left = (now - started) * speed - walked;
      while (left > 0 && i < points.length - 1) {
        const [tx, ty] = points[i + 1];
        const far = Math.hypot(tx - hx, ty - hy);
        const go = Math.min(far, left, 6);
        if (far > 0) { hx += (tx - hx) * go / far; hy += (ty - hy) * go / far; }
        walked += go; left -= go;
        if (far <= go) i++;
        raw.beginPath(); raw.arc(hx, hy, gap * 0.62, 0, 7); raw.fill();
        if (!go) break;
      }
      g.globalCompositeOperation = 'copy';
      g.drawImage(p.raw, 0, 0, p.mw, p.mh);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(p.clip, 0, 0, p.mw, p.mh);
      g.globalCompositeOperation = 'source-over';
      hand.style.transform = `translate(${hx / p.mw * this.#box.clientWidth}px, ${hy / p.mh * this.#box.clientHeight}px)`;
      if (i < points.length - 1) this.#demo = requestAnimationFrame(tick);
      else { this.stopDemo(); done?.(); }
    };
    this.#demo = requestAnimationFrame(tick);
  }

  stopDemo() {
    if (!this.#demo) return;
    cancelAnimationFrame(this.#demo);
    this.#demo = 0;
    this.#page.assist.classList.remove('show');
    this.#page.raw.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.#page.raw.ctx.clearRect(0, 0, this.#page.w, this.#page.h);
    this.#box.querySelector('.ghost')?.remove();
  }

  // The part under a point of the page (0 to 1 each way).
  partAt(u, v) {
    const p = this.#page;
    const x = Math.max(0, Math.min(p.mw - 1, Math.floor(u * p.mw)));
    const y = Math.max(0, Math.min(p.mh - 1, Math.floor(v * p.mh)));
    return nearest(p.map, p.mw, p.mh, x, y, p.reach) || BACKGROUND;
  }

  // A space chosen by key: the stamp lands in it, and every other tool fills it.
  keyPress(part) {
    if (!this.#page || this.#stroke) return;
    const [w, h] = this.mapSize;
    const u = (part.seed[0] + .5) / w, v = (part.seed[1] + .5) / h;
    if (this.mode === 'stamp') {
      const { w: wide, h: high } = this.#page;
      if (this.turns === 1) this.#stampAt(u * wide, v * high);
      else {
        const angle = ROUND[this.#keyed++ % ROUND.length] * Math.PI / 180;
        this.#stampAt(wide / 2 + Math.cos(angle) * high * .3, high / 2 + Math.sin(angle) * high * .3);
      }
      return;
    }
    const wiping = this.brush === 'eraser';
    const mid = this.#mirrored ? this.partAt(1 - u, v) : null;
    const colour = wiping ? null : this.colour;
    const changed = this.fillPart(part.id, colour, wiping ? null : this.pattern, mid === BACKGROUND && part.id !== BACKGROUND ? null : mid);
    this.#on.fill(part.id, changed ? colour : undefined);
  }

  // `twin` is the mirrored part, coloured in the same step.
  fillPart(id, colour, patternId = null, twin = null) {
    const look = colour && { colour, tool: 'fill', patternId };
    const changes = (twin === null || twin === id ? [id] : [id, twin])
      .map(q => [q, this.#page.regions.get(q) ?? null])
      .filter(([, old]) => (old?.colour ?? null) !== colour || (colour !== null && (old?.patternId ?? null) !== patternId));
    if (!changes.length) return false;
    for (const [q] of changes) this.#colourPart(q, look);
    this.#push({ bytes: 32, swap: back => { for (const [q, old] of changes) this.#colourPart(q, back ? old : look); } });
    return true;
  }

  #step(move) {
    if (!this.#page || this.#stroke || !move()) return false;
    this.#on.change('undo');
    return true;
  }

  // A step that lays paint. Going back over it also goes back to whether the paper held any.
  #mark(step, before, lays = true, sparkled = false) {
    const p = this.#page;
    const after = [before[0] || lays, before[1] || p.decorated || sparkled];
    [p.painted, p.decorated] = after;
    this.#push({ bytes: step.bytes, swap: back => { p.tiles.swap(step); [p.painted, p.decorated] = back ? before : after; } });
  }

  #push(step) { this.#history.push(step); this.#on.change('paint'); }

  #colourPart(id, look) {
    const p = this.#page;
    const part = p.parts.find(q => q.id === id);
    const flat = painter(look?.colour, part.box, p.mk, seeded(id));
    const dot = look?.patternId ? patterned(flat, look.patternId, 44 * p.mk) : flat;
    const [x0, y0, x1, y1] = part.box;
    // Paint gathers a touch darker along a part's edge, as it does on paper.
    const rim = Math.max(1, Math.round(2 * p.mk));
    const edge = (x, y, i) => x < rim || y < rim || x >= p.mw - rim || y >= p.mh - rim
      || p.map[i - rim] !== id || p.map[i + rim] !== id || p.map[i - rim * p.mw] !== id || p.map[i + rim * p.mw] !== id;
    for (let y = y0; y <= y1; y++) for (let x = x0, i = y * p.mw + x0; x <= x1; x++, i++) {
      if (p.map[i] === id) p.words[i] = look?.colour && edge(x, y, i) ? blend(dot(x, y), RIM, .08) : dot(x, y);
    }
    p.under.ctx.putImageData(p.pixels, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    if (look) p.regions.set(id, look); else p.regions.delete(id);
  }

  // Paints the clip layer with the parts in the set, a little fatter so colour tucks under the lines.
  #useClip(ids, clip = this.#page.clip, slot = 'now') {
    const p = this.#page;
    const key = [...ids].sort((a, b) => a - b).join();
    if (this.#clips.get(slot) === key) return;
    this.#clips.set(slot, key);
    const g = clip.ctx;
    g.clearRect(0, 0, p.w, p.h);
    const boxes = p.parts.filter(q => ids.has(q.id)).map(q => q.box);
    if (!boxes.length) return;
    const pad = Math.ceil(4 * p.mk) + 1;
    const x0 = Math.max(0, Math.min(...boxes.map(b => b[0])) - pad), y0 = Math.max(0, Math.min(...boxes.map(b => b[1])) - pad);
    const x1 = Math.min(p.mw - 1, Math.max(...boxes.map(b => b[2])) + pad), y1 = Math.min(p.mh - 1, Math.max(...boxes.map(b => b[3])) + pad);
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    const keep = new Uint8Array(256);
    for (const id of ids) keep[id] = 1;
    const shape = new ImageData(bw, bh);
    const words = new Uint32Array(shape.data.buffer);
    for (let y = y0, i = 0; y <= y1; y++) for (let x = x0, q = y * p.mw + x0; x <= x1; x++, i++, q++) if (keep[p.map[q]]) words[i] = 0xffffffff;
    const sharp = canvas(bw, bh);
    sharp.ctx.putImageData(shape, 0, 0);
    const r = 4 * p.k;
    for (const dx of [-r, 0, r]) for (const dy of [-r, 0, r]) g.drawImage(sharp, x0 * p.s + dx, y0 * p.s + dy, bw * p.s, bh * p.s);
    sharp.width = 0;
  }

  #where(e) {
    const r = this.#box.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  }

  #down(e) {
    if (!this.#page || this.#example || e.button > 0 || e.target.closest('button')) return;
    const touch = e.pointerType === 'touch';
    if (touch && e.width > PALM) return;
    e.preventDefault();
    if (touch && !this.#first(e)) return;
    if (this.#pointer !== null || this.#wait) return;
    this.stopDemo();
    this.#on.touch();
    const [u, v] = this.#where(e);
    if (!touch || !this.pinches) { this.#press(u, v, e.pointerId, e.timeStamp); return; }
    // Where two fingers can look closer, one finger first shows that it is alone.
    // A fill or a stamp waits for the finger to lift, a brush only a moment.
    this.#wait = { id: e.pointerId, u, v, x: e.clientX, y: e.clientY, time: e.timeStamp };
    if (this.mode === 'paint') this.#wait.timer = setTimeout(() => this.#go(), HOLD);
  }

  // Notes a touch, and says whether it may paint. A second finger never does.
  #first(e) {
    const others = [...this.#held];
    const mine = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, time: e.timeStamp, extra: true };
    this.#held.set(e.pointerId, mine);
    // Without a pinch to wait for, a finger that draws may take the stroke from one that only rests.
    if (!this.pinches && this.#resting()) { mine.next = true; return false; }
    if (this.#pointer !== null || this.#pinch) return false;
    const partner = this.#wait?.id ?? others.find(([, h]) => this.pinches && h.pinched)?.[0];
    if (partner !== undefined) { this.#grip(partner, e.pointerId); return false; }
    if (e.timeStamp < this.#lock || others.some(([, h]) => e.timeStamp - h.time < TOGETHER)) return false;
    mine.extra = false;
    return true;
  }

  #resting() {
    const h = this.#held.get(this.#pointer);
    return !!this.#stroke && !!h && !h.moved;
  }

  // Ends the resting finger's stroke and starts one where the other finger came down.
  #takeOver(id) {
    const h = this.#held.get(id);
    h.next = h.extra = false;
    this.#end();
    const [u, v] = this.#where({ clientX: h.x0, clientY: h.y0 });
    this.#press(u, v, id, h.time);
  }

  #go() {
    const w = this.#wait;
    if (!w) return;
    clearTimeout(w.timer);
    this.#wait = null;
    this.#press(w.u, w.v, w.id, w.time);
  }

  // Two fingers take hold of the paper; whatever the first was about to do is dropped.
  #grip(a, b) {
    clearTimeout(this.#wait?.timer);
    this.#wait = null;
    const pair = [a, b].map(id => this.#held.get(id));
    if (pair.some(h => !h)) return;
    for (const h of pair) h.pinched = h.extra = true;
    this.#pinch = { a, b, view: this.#view, ...this.#span(pair) };
  }

  // The middle of two fingers as a share of the paper, and how far apart they are.
  #span([a, b]) {
    const r = this.#box.getBoundingClientRect();
    const { z, x, y } = this.#view;
    const w = r.width / z, h = r.height / z;
    return {
      mid: [((a.x + b.x) / 2 - r.left) / w + x, ((a.y + b.y) / 2 - r.top) / h + y],
      gap: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)),
    };
  }

  // A trackpad pinch or ctrl with the wheel looks closer; plain scrolling moves a page already close.
  #wheel(e) {
    if (!this.pinches || !this.#page || (!e.ctrlKey && this.#view.z === 1)) return;
    e.preventDefault();
    const r = this.#box.getBoundingClientRect();
    const { z, x, y } = this.#view;
    const w = r.width / z, h = r.height / z;
    if (e.ctrlKey) this.look(zoomTo(this.#view, z * Math.exp(-e.deltaY * .01), [(e.clientX - r.left) / w + x, (e.clientY - r.top) / h + y]));
    else this.look(shift(this.#view, -e.deltaX / w, -e.deltaY / h));
  }

  #press(u, v, pointer, time) {
    const id = this.partAt(u, v);
    const p = this.#page;
    const wiping = this.brush === 'eraser';
    const mid = this.#mirrored ? this.partAt(1 - u, v) : null;
    // The bucket and the dry rub leave the background alone when it is only on the mirrored side.
    const twin = mid === BACKGROUND && id !== BACKGROUND ? null : mid;
    if (this.mode === 'fill') {
      if (this.fillPart(id, wiping ? null : this.colour, wiping ? null : this.pattern, twin)) this.#on.fill(id, wiping ? null : this.colour);
      else this.#on.fill(id, undefined);
      return;
    }
    const x = u * p.w;
    const y = v * p.h;
    if (this.mode === 'stamp') { this.#stampAt(x, y); return; }
    // A dry rub on a filled part takes the fill off, so the eraser always does something.
    if (wiping && !this.#wet(x, y) && !(this.#mirrored && this.#wet(p.w - x, y)) && (p.regions.has(id) || p.regions.has(twin))) {
      this.fillPart(id, null, null, twin); this.#on.fill(id, null); return;
    }
    this.#pointer = pointer;
    try { this.#box.setPointerCapture(pointer); } catch { /* a made-up pointer has nothing to capture */ }
    this.#begin(id, x, y, time, mid);
  }

  // One tap, one stamp, one step to undo. It lies with the sparkles, over the paint.
  #stampAt(x, y) {
    const p = this.#page;
    const size = this.size * p.k;
    const half = size / 2 + 4;
    const was = [p.painted, p.decorated];
    p.tiles.begin();
    if (this.turns > 1) {
      // Each copy is turned whole, so stamps face outward. In the very middle one is enough.
      const all = this.#round();
      for (const m of Math.hypot(x - p.w / 2, y - p.h / 2) <= size / 4 ? all.slice(0, 1) : all) {
        const [cx, cy] = apply(m, x, y);
        p.tiles.touch('decor', cx - half * 1.5, cy - half * 1.5, half * 3, half * 3);
        p.decor.ctx.save();
        p.decor.ctx.setTransform(...m);
        press(p.decor.ctx, this.stamp, x, y, size, this.colour);
        p.decor.ctx.restore();
      }
    } else {
      // On the centre line one stamp is its own mirror.
      for (const at of this.mirror && Math.abs(p.w - 2 * x) > size / 4 ? [x, p.w - x] : [x]) {
        p.tiles.touch('decor', at - half, y - half, half * 2, half * 2);
        press(p.decor.ctx, this.stamp, at, y, size, this.colour);
      }
    }
    this.#mark(p.tiles.end(), was, true, true);
    this.#on.stamp?.();
  }

  #wet(x, y) {
    const p = this.#page;
    const r = Math.max(1, Math.round(this.#tool().size * p.k / 2));
    return (p.decorated ? [p.paint, p.decor] : [p.paint]).some(layer => {
      const { data } = layer.ctx.getImageData(Math.round(x) - r, Math.round(y) - r, r * 2, r * 2);
      for (let i = 3; i < data.length; i += 4) if (data[i] > 8) return true;
      return false;
    });
  }

  // The brush in hand at the thickness chosen, never thinner on screen than `nib` asks for.
  #tool() {
    const base = this.brush === 'eraser' ? ERASER : this.brush;
    const wide = this.#box.clientWidth;
    const auto = this.nib && wide ? Math.min(2.4, Math.max(1, this.nib / (48 * wide / 1200))) : 1;
    return sized(base, Math.min(3, auto * (base === ERASER ? this.thick.rub : this.thick.brush)));
  }

  // What a stroke is made of: its stamp, the tooth of the paper, and how it dries.
  #ink(s) {
    const p = this.#page;
    s.stamp = stamper(s.brush, this.#colour, p.k, this.#rng);
    if (s.wiping) return;
    const spec = toothOf(s.brush, this.#colour);
    const key = spec && JSON.stringify(spec);
    if (spec && !p.teeth.has(key)) p.teeth.set(key, p.fx.ctx.createPattern(toothTile(p.k, spec), 'repeat'));
    s.tooth = spec ? p.teeth.get(key) : null;
    s.dry = s.brush.id === 'water' && this.#colour !== 'glow' ? drying(this.#colour) : null;
    s.lit = s.brush.id === 'neon' && this.#colour !== 'glow';
    if (s.dry || s.lit) {
      p.core ??= canvas(p.w, p.h);
      if (s.twin) p.twin.core ??= canvas(p.w, p.h);
    }
  }

  // The mirrored half draws on sheets of its own, so it keeps inside its own lines.
  #twinSheets() {
    const p = this.#page;
    if (!p.twin) {
      p.twin = { raw: canvas(p.w, p.h), fx: canvas(p.w, p.h), clip: canvas(p.w, p.h), core: null };
      p.twin.fx.className = p.fx.className;
      p.fx.after(p.twin.fx);
    }
    return p.twin;
  }

  #begin(id, x, y, time, mid = null) {
    const p = this.#page;
    const brush = this.#tool();
    const wiping = brush.id === ERASER.id;
    const round = this.turns > 1 ? this.#round() : null;
    const ids = wiping || p.art.free || round ? null : allowed(this.stage, id, p.near, p.parts.map(q => q.id));
    if (ids) this.#useClip(ids);
    let twin = null;
    if (mid !== null) {
      twin = { ...this.#twinSheets(), ids: ids && allowed(this.stage, mid, p.near, p.parts.map(q => q.id)) };
      if (twin.ids) this.#useClip(twin.ids, twin.clip, 'twin');
    }
    const r = brush.size * p.k * 0.6 + 2;
    const s = { brush, wiping, ids, twin, round, dirty: null, all: null, from: [x, y], last: [x, y, time], seen: [] };
    this.#ink(s);
    p.fx.style.opacity = wiping ? '' : brush.alpha;
    if (twin) p.twin.fx.style.opacity = p.fx.style.opacity;
    p.tiles.begin();
    if (wiping) for (const layer of [p.paint, p.decor]) layer.ctx.globalCompositeOperation = 'destination-out';
    const ink = (px, py, dist, speed, raw, core) => {
      const gold = !wiping && this.#colour === 'glitter';
      const pad = gold ? r + 24 * p.k : r;
      p.tiles.touch('paint', px - r, py - r, r * 2, r * 2);
      if (p.decorated || gold) p.tiles.touch('decor', px - pad, py - pad, pad * 2, pad * 2);
      if (wiping) for (const layer of p.decorated ? [p.paint, p.decor] : [p.paint]) s.stamp(layer.ctx, px, py, dist, speed);
      else s.stamp(raw.ctx, px, py, dist, speed, s.dry || s.lit ? core.ctx : null);
      if (gold) s.seen.push([px, py]);
    };
    s.put = (px, py, dist, speed) => {
      s.dirty = join(s.dirty, [px - r, py - r, px + r, py + r]);
      // Every copy goes into the same sheets, so there is nothing more to keep or to undo.
      if (round) for (const m of round) ink(...apply(m, px, py), dist, speed, p.raw, p.core);
      else ink(px, py, dist, speed, p.raw, p.core);
      if (twin) ink(p.w - px, py, dist, speed, p.twin.raw, p.twin.core);
    };
    s.path = new Path(brush.step * p.k, s.put);
    this.#stroke = s;
    this.#box.classList.add('stroking');
    s.path.add(x, y);
    this.#on.start();
    this.#draw();
  }

  // A plain tap leaves a proper mark, not one faint touch.
  #dot(s) {
    const { k } = this.#page;
    const [x, y] = s.from;
    const near = s.brush.size * k * (s.brush.id === 'pencil' ? 0.6 : 0.2);
    for (let i = TAPS[s.brush.id] ?? 0; i > 0; i--) s.put(x + (this.#rng() - 0.5) * near, y + (this.#rng() - 0.5) * near, 0, 0);
  }

  #extend(one) {
    const p = this.#page, s = this.#stroke;
    const [u, v] = this.#where(one);
    const x = u * p.w, y = v * p.h;
    const far = Math.hypot(x - s.last[0], y - s.last[1]);
    if (far < 1) return;
    const speed = far / p.k / Math.max(8, one.timeStamp - s.last[2]);
    s.last = [x, y, one.timeStamp];
    s.path.add(x, y, speed);
    this.#on.sound(s.brush, speed);
  }

  #move(e) {
    const mine = this.#held.get(e.pointerId);
    if (mine) {
      mine.x = e.clientX; mine.y = e.clientY;
      const far = Math.hypot(mine.x - mine.x0, mine.y - mine.y0);
      if (far > STILL) mine.moved = true;
      if (mine.next && far > DRIFT && this.#resting()) this.#takeOver(e.pointerId);
    }
    const two = this.#pinch;
    if (two) {
      if (e.pointerId !== two.a && e.pointerId !== two.b) return;
      const now = this.#span([this.#held.get(two.a), this.#held.get(two.b)]);
      this.look(zoomTo(two.view, two.view.z * now.gap / two.gap, two.mid, now.mid));
      return;
    }
    const w = this.#wait;
    if (w?.id === e.pointerId) {
      if (this.mode !== 'paint' || Math.hypot(e.clientX - w.x, e.clientY - w.y) <= DRIFT) return;
      this.#go();
    }
    if (e.pointerId !== this.#pointer || !this.#stroke) return;
    const many = e.getCoalescedEvents?.() ?? [];
    for (const one of many.length ? many : [e]) this.#extend(one);
    if (!this.#frame) this.#frame = requestAnimationFrame(now => { this.#frame = 0; this.#time(now); this.#draw(); });
  }

  // Watches how smoothly strokes follow the finger. Half the frames later than 55 a second is too slow.
  #time(now) {
    const s = this.#stroke, { pace, w } = this.#page;
    if (s.frame && now - s.frame < 100) pace.push(now - s.frame);
    s.frame = now;
    if (w <= LIGHT || pace.length < 240) return;
    const middle = pace.sort((a, b) => a - b)[120];
    pace.length = 0;
    if (middle > 1000 / 55 + 2) this.#on.slow?.();
  }

  // Shows the stroke so far, only where it changed.
  #draw() {
    const s = this.#stroke;
    const p = this.#page;
    if (!s?.dirty) return;
    const [x0, y0, x1, y1] = s.dirty;
    // One small box for each copy: together they could cover the whole sheet every frame.
    const sides = s.round ? s.round.map(m => [p, null, carried(m, s.dirty)]) : [[p, s.ids, s.dirty]];
    if (s.twin) sides.push([p.twin, s.twin.ids, [p.w - x1, y0, p.w - x0, y1]]);
    s.dirty = null;
    for (const [sheets, ids, box] of sides) {
      s.all = join(s.all, box);
      const [x, y, w, h] = whole(box, p.w, p.h);
      if (s.wiping || w <= 0 || h <= 0) continue;
      const core = s.dry || s.lit ? sheets.core : null;
      finish(sheets.fx.ctx, sheets.raw, [x, y, w, h], { clip: ids ? sheets.clip : null, tooth: s.tooth, core: s.dry ? core : null, lit: s.lit ? core : null, ...s.dry });
    }
  }

  #up(e) {
    const mine = this.#held.get(e.pointerId);
    // A tap beside a resting finger still leaves its dot.
    if (mine?.next && e.type === 'pointerup' && this.#resting()) this.#takeOver(e.pointerId);
    this.#held.delete(e.pointerId);
    if (mine?.extra) this.#lock = e.timeStamp + REST;
    if (this.#pinch && (e.pointerId === this.#pinch.a || e.pointerId === this.#pinch.b)) { this.#pinch = null; return; }
    if (this.#wait?.id === e.pointerId) {
      if (e.type === 'pointercancel') { clearTimeout(this.#wait.timer); this.#wait = null; return; }
      this.#go();
    }
    if (e.pointerId === this.#pointer) this.#end(e);
  }

  #end(e) {
    this.#pointer = null;
    const s = this.#stroke;
    if (!s) return;
    // The last few dots of the way often arrive only as the finger lifts.
    if (e?.type === 'pointerup') this.#extend(e);
    s.path.end();
    if (!s.wiping && s.path.dist < s.brush.size * this.#page.k * 0.25) this.#dot(s);
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
    this.#draw();
    const was = [this.#page.painted, this.#page.decorated];
    this.#commit(s);
    this.#stroke = null;
    this.#box.classList.remove('stroking');
    const step = this.#page.tiles.end();
    // An eraser lays nothing down, so it never makes clean paper count as painted.
    if (step.tiles.length) this.#mark(step, was, !s.wiping);
    this.#on.end(s.brush);
  }

  #commit(s) {
    const p = this.#page;
    p.fx.style.opacity = '';
    if (s.wiping) { for (const layer of [p.paint, p.decor]) layer.ctx.globalCompositeOperation = 'source-over'; return; }
    const [x, y, w, h] = whole(s.all, p.w, p.h);
    if (s.twin) p.fx.ctx.drawImage(p.twin.fx, 0, 0);
    if (w > 0 && h > 0) {
      if (s.seen.length || p.decorated) this.#decorate(s, x, y, w, h);
      const g = p.paint.ctx;
      g.save();
      g.globalAlpha = s.brush.alpha;
      g.drawImage(p.fx, x, y, w, h, x, y, w, h);
      g.restore();
    }
    for (const layer of [p.raw, p.fx, p.core, p.twin?.raw, p.twin?.fx, p.twin?.core]) layer?.ctx.clearRect(0, 0, p.w, p.h);
  }

  // Colour laid over old sparkles hides them; gold brings its own.
  #decorate(s, x, y, w, h) {
    const p = this.#page;
    const g = p.decor.ctx;
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = s.brush.alpha;
    g.drawImage(p.fx, x, y, w, h, x, y, w, h);
    g.restore();
    if (!s.seen.length) return;
    // Stars are cut to the stroke in `raw`, which the commit clears afterwards.
    const r = p.raw.ctx;
    r.save();
    r.beginPath(); r.rect(x, y, w, h); r.clip();
    r.clearRect(x, y, w, h);
    this.#sparkle(s, r);
    r.globalCompositeOperation = 'destination-in';
    r.drawImage(p.fx, 0, 0);
    r.restore();
    g.drawImage(p.raw, x, y, w, h, x, y, w, h);
    p.decorated = true;
  }

  #sparkle(s, g) {
    const { k } = this.#page;
    const n = Math.min(30, 8 + Math.floor(s.seen.length / 12));
    for (let i = 0; i < n; i++) {
      const [x, y] = s.seen[Math.floor(this.#rng() * s.seen.length)];
      g.fillStyle = i % 3 ? '#ffffff' : '#fff0a8';
      star(g, x + (this.#rng() - 0.5) * 26 * k, y + (this.#rng() - 0.5) * 26 * k, (5 + this.#rng() * 6) * k, this.#rng());
    }
  }
}

const join = (a, b) => (a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b);
const whole = ([x0, y0, x1, y1], w, h) => {
  const x = Math.max(0, Math.floor(x0));
  const y = Math.max(0, Math.floor(y0));
  return [x, y, Math.min(w, Math.ceil(x1)) - x, Math.min(h, Math.ceil(y1)) - y];
};
