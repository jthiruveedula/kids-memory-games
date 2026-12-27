// The easel: one page, its colours, and the finger that paints it.
//
// From the bottom up: under (one colour per part), paint (brush strokes),
// decor (sparkles), fx (the stroke being drawn), assist (hints), and the line
// art on top. Everything is kept at the size of the art; only the view scales.
import { BACKGROUND, describe, nearest, resize } from './mask.js';
import { ERASER, GLOW, GOLD, Path, bow, stamper, star } from './brushes.js';
import { History, Tiles } from './undo.js';
import { seeded } from '../../js/engine/random.js';

export const PAPER = '#fffef8';
const REACH = 12;
const PALM = 60;
const WIDEST = 1600;
// Slower devices paint a smaller copy, and the page remembers that it did.
const LIGHT = 1100;
const LAYERS = ['under', 'paint', 'decor', 'fx', 'assist', 'raw', 'clip'];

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
  mode = 'fill';
  brush = null;
  stage = 1;
  // Set on devices that could not keep up; the next page opens smaller.
  light = false;
  #colour = '#e23b3b'; #box; #on; #rng; #page = null; #pointer = null; #stroke = null; #frame = 0; #clips = new Map(); #history = new History(); #demo = 0;

  // `on` hears: change(kind), fill(id, colour), start(), end(brush), sound(speed), touch(), slow().
  constructor(box, on, rng = Math.random) {
    this.#box = box; this.#on = on; this.#rng = rng;
    box.addEventListener('pointerdown', e => this.#down(e));
    box.addEventListener('pointermove', e => this.#move(e));
    box.addEventListener('pointerup', e => this.#up(e));
    box.addEventListener('pointercancel', e => this.#up(e));
    box.addEventListener('contextmenu', e => e.preventDefault());
  }

  get canUndo() { return this.#history.canUndo; }
  get canRedo() { return this.#history.canRedo; }
  get busy() { return Boolean(this.#stroke); }
  get filled() { return this.#page?.regions.size ?? 0; }
  get blank() { return !this.#page || (!this.#page.regions.size && !this.#page.painted); }
  get lowRes() { return Boolean(this.#page?.lowRes); }
  get parts() { return this.#page?.parts ?? []; }
  fillOf(id) { return this.#page?.regions.get(id)?.colour; }

  // '#rrggbb', 'rainbow' or 'glitter'. A second finger may change it while the first still draws.
  get colour() { return this.#colour; }
  set colour(colour) {
    this.#colour = colour;
    const s = this.#stroke;
    if (s && !s.wiping) s.stamp = stamper(s.brush, colour, this.#page.k, this.#rng);
  }

  // art: { w, h, map, lines } where `lines` is an image or canvas with see-through paper.
  async open(art, saved = null) {
    this.close();
    // A page begun small stays small, so its strokes are never stretched and called sharp.
    const lowRes = Boolean(saved?.lowRes ?? this.light);
    const w = Math.min(art.w, lowRes ? LIGHT : WIDEST);
    const h = Math.round(w * art.h / art.w);
    const map = w === art.w && h === art.h ? art.map : resize(art.map, art.w, art.h, w, h);
    const page = {
      art, w, h, map, k: w / 1200, reach: Math.max(4, REACH * w / art.w), regions: new Map(), painted: false, lowRes, pace: [],
      parts: describe(map, w, h, art.wall ?? 0), near: neighbours(map, w, h),
      under: canvas(w, h), paint: canvas(w, h, { willReadFrequently: true }), decor: canvas(w, h, { willReadFrequently: true }),
      fx: canvas(w, h), assist: canvas(w, h),
      raw: canvas(w, h), clip: canvas(w, h),
    };
    page.pixels = new ImageData(w, h);
    page.words = new Uint32Array(page.pixels.data.buffer);
    page.tiles = new Tiles({ paint: page.paint.ctx, decor: page.decor.ctx }, w, h);
    page.assist.className = 'glow';
    art.lines.classList.add('lines');
    for (const layer of ['paint', 'decor']) if (saved?.[layer]) {
      const picture = await createImageBitmap(saved[layer]);
      page[layer].ctx.drawImage(picture, 0, 0, w, h);
      picture.close();
      page.painted = true;
      if (layer === 'decor') page.decorated = true;
    }
    this.#page = page;
    for (const [id, look] of recall(saved)) if (page.parts.some(p => p.id === id)) this.#colourPart(id, look);
    this.#box.replaceChildren(page.under, page.paint, page.decor, page.fx, page.assist, art.lines);
  }

  close() {
    cancelAnimationFrame(this.#frame);
    this.stopDemo();
    // Zero-size canvases hand their memory back at once on phones.
    if (this.#page) for (const c of LAYERS) this.#page[c].width = 0;
    this.#page = null; this.#stroke = null; this.#pointer = null; this.#frame = 0;
    this.#clips.clear();
    this.#history.clear();
    this.#box.replaceChildren();
  }

  undo() { return this.#step(() => this.#history.undo()); }
  redo() { return this.#step(() => this.#history.redo()); }

  // The picture as seen, for the gallery.
  picture(width = 1200) {
    const { art, under, paint, decor } = this.#page;
    const c = canvas(width, Math.round(width * art.h / art.w));
    c.ctx.fillStyle = PAPER;
    c.ctx.fillRect(0, 0, c.width, c.height);
    for (const layer of [under, paint, decor, art.lines]) c.ctx.drawImage(layer, 0, 0, c.width, c.height);
    return c;
  }

  async save() {
    const p = this.#page;
    const blob = layer => new Promise(done => layer.toBlob(done));
    const regions = [...p.regions].map(([id, look]) => [id, { ...look }]);
    const [paint, decor] = await Promise.all([p.painted ? blob(p.paint) : null, p.decorated ? blob(p.decor) : null]);
    return { regions, paint, decor, lowRes: p.lowRes };
  }

  // Clean paper again. One step back brings everything home.
  wash() {
    const p = this.#page;
    if (!p || this.#stroke || this.blank) return false;
    const regions = [...p.regions];
    p.tiles.begin();
    p.tiles.touch('paint', 0, 0, p.w, p.h);
    p.tiles.touch('decor', 0, 0, p.w, p.h);
    const step = p.tiles.end();
    const wipe = () => {
      for (const [id] of regions) this.#colourPart(id, null);
      p.painted = false;
    };
    for (const layer of [p.paint, p.decor]) layer.ctx.clearRect(0, 0, p.w, p.h);
    wipe();
    this.#push({ bytes: step.bytes, swap: back => {
      p.tiles.swap(step);
      if (back) for (const [id, look] of regions) this.#colourPart(id, look);
      else wipe();
    } });
    return true;
  }

  // A slow soft light on one part.
  glow(id) {
    const { assist: glow, map, parts, w } = this.#page;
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
    const gap = 34 * p.k;
    const points = [];
    for (let y = y0 + gap / 2, row = 0; y < y1 + gap / 2; y += gap, row++) {
      let from = Infinity;
      let to = -1;
      const line = Math.min(y1, Math.round(y)) * p.w;
      for (let x = x0; x <= x1; x++) if (p.map[line + x] === part.id) { from = Math.min(from, x); to = x; }
      if (to >= 0) points.push(...(row % 2 ? [[to, y], [from, y]] : [[from, y], [to, y]]));
    }
    this.#useClip(new Set([part.id]));
    const g = p.assist.ctx;
    g.clearRect(0, 0, p.w, p.h);
    p.raw.ctx.clearRect(0, 0, p.w, p.h);
    p.assist.classList.add('show');
    this.#box.append(hand);
    const length = points.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - points[i][0], q[1] - points[i][1]), 0);
    const speed = Math.max(0.35 * p.k, length / 12000);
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
      g.drawImage(p.raw, 0, 0);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(p.clip, 0, 0);
      g.globalCompositeOperation = 'source-over';
      hand.style.transform = `translate(${hx / p.w * this.#box.clientWidth}px, ${hy / p.h * this.#box.clientHeight}px)`;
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
    this.#page.raw.ctx.clearRect(0, 0, this.#page.w, this.#page.h);
    this.#box.querySelector('.ghost')?.remove();
  }

  // The part under a point of the page (0 to 1 each way).
  partAt(u, v) {
    const p = this.#page;
    const x = Math.max(0, Math.min(p.w - 1, Math.floor(u * p.w)));
    const y = Math.max(0, Math.min(p.h - 1, Math.floor(v * p.h)));
    return nearest(p.map, p.w, p.h, x, y, p.reach) || BACKGROUND;
  }

  fillPart(id, colour) {
    const old = this.#page.regions.get(id) ?? null;
    if ((old?.colour ?? null) === colour) return false;
    const look = colour && { colour, tool: 'fill', patternId: null };
    this.#colourPart(id, look);
    this.#push({ bytes: 32, swap: back => this.#colourPart(id, back ? old : look) });
    return true;
  }

  #step(move) {
    if (!this.#page || this.#stroke || !move()) return false;
    this.#page.painted = true;
    this.#on.change('undo');
    return true;
  }

  #push(step) { this.#history.push(step); this.#on.change('paint'); }

  #colourPart(id, look) {
    const p = this.#page;
    const part = p.parts.find(q => q.id === id);
    const dot = painter(look?.colour, part.box, p.k, seeded(id));
    const [x0, y0, x1, y1] = part.box;
    // Paint gathers a touch darker along a part's edge, as it does on paper.
    const rim = Math.max(1, Math.round(2 * p.k));
    const edge = (x, y, i) => x < rim || y < rim || x >= p.w - rim || y >= p.h - rim
      || p.map[i - rim] !== id || p.map[i + rim] !== id || p.map[i - rim * p.w] !== id || p.map[i + rim * p.w] !== id;
    for (let y = y0; y <= y1; y++) for (let x = x0, i = y * p.w + x0; x <= x1; x++, i++) {
      if (p.map[i] === id) p.words[i] = look?.colour && edge(x, y, i) ? blend(dot(x, y), RIM, .08) : dot(x, y);
    }
    p.under.ctx.putImageData(p.pixels, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    if (look) p.regions.set(id, look); else p.regions.delete(id);
  }

  // Paints the clip layer with the parts in the set, a little fatter so colour tucks under the lines.
  #useClip(ids) {
    const p = this.#page;
    const key = [...ids].sort((a, b) => a - b).join();
    if (this.#clips.get('now') === key) return;
    this.#clips.set('now', key);
    const shape = new ImageData(p.w, p.h);
    const words = new Uint32Array(shape.data.buffer);
    for (let i = 0; i < words.length; i++) if (ids.has(p.map[i])) words[i] = 0xff000000;
    const sharp = canvas(p.w, p.h);
    sharp.ctx.putImageData(shape, 0, 0);
    p.clip.ctx.clearRect(0, 0, p.w, p.h);
    const r = 4 * p.k;
    for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]]) p.clip.ctx.drawImage(sharp, dx, dy);
    sharp.width = 0;
  }

  #where(e) {
    const r = this.#box.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  }

  #down(e) {
    if (!this.#page || this.#pointer !== null || e.button > 0 || e.target.closest('button')) return;
    if (e.pointerType === 'touch' && e.width > PALM) return;
    e.preventDefault();
    this.stopDemo();
    this.#on.touch();
    const [u, v] = this.#where(e);
    const id = this.partAt(u, v);
    const p = this.#page;
    const wiping = this.brush === 'eraser';
    if (this.mode === 'fill') {
      if (this.fillPart(id, wiping ? null : this.colour)) this.#on.fill(id, wiping ? null : this.colour);
      else this.#on.fill(id, undefined);
      return;
    }
    const x = u * p.w;
    const y = v * p.h;
    // A dry rub on a filled part takes the fill off, so the eraser always does something.
    if (wiping && !this.#wet(x, y) && p.regions.has(id)) { this.fillPart(id, null); this.#on.fill(id, null); return; }
    this.#pointer = e.pointerId;
    try { this.#box.setPointerCapture(e.pointerId); } catch { /* a made-up pointer has nothing to capture */ }
    this.#begin(id, x, y, e.timeStamp);
  }

  #wet(x, y) {
    const p = this.#page;
    const r = Math.round(ERASER.size * p.k / 2);
    const { data } = p.paint.ctx.getImageData(Math.round(x) - r, Math.round(y) - r, r * 2, r * 2);
    for (let i = 3; i < data.length; i += 4) if (data[i] > 8) return true;
    return false;
  }

  #begin(id, x, y, time) {
    const p = this.#page;
    const brush = this.brush === 'eraser' ? ERASER : this.brush;
    const wiping = brush === ERASER;
    const ids = wiping ? null : allowed(this.stage, id, p.near, p.parts.map(q => q.id));
    if (ids) this.#useClip(ids);
    const r = brush.size * p.k * 0.6 + 2;
    const s = { brush, wiping, ids, dirty: null, all: null, last: [x, y, time], seen: [], stamp: stamper(brush, this.colour, p.k, this.#rng) };
    p.tiles.begin();
    if (wiping) for (const layer of [p.paint, p.decor]) layer.ctx.globalCompositeOperation = 'destination-out';
    s.path = new Path(brush.step * p.k, (px, py, dist, speed) => {
      s.dirty = join(s.dirty, [px - r, py - r, px + r, py + r]);
      if (!wiping) s.stamp(p.raw.ctx, px, py, dist, speed);
      else for (const layer of p.decorated ? ['paint', 'decor'] : ['paint']) {
        p.tiles.touch(layer, px - r, py - r, r * 2, r * 2);
        s.stamp(p[layer].ctx, px, py, dist, speed);
      }
      if (!wiping && this.#colour === 'glitter') s.seen.push([px, py]);
    });
    this.#stroke = s;
    this.#box.classList.add('stroking');
    s.path.add(x, y);
    this.#on.start();
    this.#draw();
  }

  #move(e) {
    if (e.pointerId !== this.#pointer || !this.#stroke) return;
    const p = this.#page;
    const s = this.#stroke;
    const many = e.getCoalescedEvents?.() ?? [];
    for (const one of many.length ? many : [e]) {
      const [u, v] = this.#where(one);
      const x = u * p.w;
      const y = v * p.h;
      const far = Math.hypot(x - s.last[0], y - s.last[1]);
      if (far < 1) continue;
      const speed = far / Math.max(1, one.timeStamp - s.last[2]);
      s.last = [x, y, one.timeStamp];
      s.path.add(x, y, speed);
      this.#on.sound(s.brush, speed);
    }
    if (!this.#frame) this.#frame = requestAnimationFrame(now => { this.#frame = 0; this.#time(now); this.#draw(); });
  }

  // Watches how smoothly strokes follow the finger. Half the frames later than 55 a second is too slow.
  #time(now) {
    const s = this.#stroke, { pace, lowRes } = this.#page;
    if (s.frame && now - s.frame < 100) pace.push(now - s.frame);
    s.frame = now;
    if (lowRes || pace.length < 240) return;
    const middle = pace.sort((a, b) => a - b)[120];
    pace.length = 0;
    if (middle > 1000 / 55 + 2) this.#on.slow?.();
  }

  // Shows the stroke so far, only where it changed.
  #draw() {
    const s = this.#stroke;
    const p = this.#page;
    if (!s?.dirty) return;
    const [x, y, w, h] = whole(s.dirty, p.w, p.h);
    s.all = join(s.all, s.dirty);
    s.dirty = null;
    if (s.wiping || w <= 0 || h <= 0) return;
    const g = p.fx.ctx;
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.clearRect(x, y, w, h);
    g.drawImage(p.raw, x, y, w, h, x, y, w, h);
    if (s.ids) { g.globalCompositeOperation = 'destination-in'; g.drawImage(p.clip, x, y, w, h, x, y, w, h); }
    g.restore();
  }

  #up(e) {
    if (e.pointerId !== this.#pointer) return;
    this.#pointer = null;
    const s = this.#stroke;
    if (!s) return;
    s.path.end();
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
    this.#draw();
    this.#commit(s);
    this.#stroke = null;
    this.#box.classList.remove('stroking');
    this.#page.painted = true;
    const step = this.#page.tiles.end();
    if (step.tiles.length) this.#push({ bytes: step.bytes, swap: () => this.#page.tiles.swap(step) });
    this.#on.end(s.brush);
  }

  #commit(s) {
    const p = this.#page;
    const g = p.paint.ctx;
    if (s.wiping) { for (const layer of [p.paint, p.decor]) layer.ctx.globalCompositeOperation = 'source-over'; return; }
    const [x, y, w, h] = whole(s.all, p.w, p.h);
    if (w > 0 && h > 0) {
      const lay = (from, alpha, how = 'source-over') => {
        g.globalAlpha = alpha;
        g.globalCompositeOperation = how;
        g.drawImage(from, x, y, w, h, x, y, w, h);
      };
      p.tiles.touch('paint', x, y, w, h);
      if (s.seen.length || p.decorated) this.#decorate(s, x, y, w, h);
      g.save();
      if (s.brush.wet && 'filter' in g) {
        this.#soften(s, [x, y, w, h], 3, true);
        lay(p.raw, 0.12);
        this.#soften(s, [x, y, w, h], 2);
        lay(p.raw, s.brush.alpha);
        lay(p.raw, 0.15, 'multiply');
      } else lay(p.fx, s.brush.alpha);
      g.restore();
    }
    p.raw.ctx.clearRect(0, 0, p.w, p.h);
    p.fx.ctx.clearRect(0, 0, p.w, p.h);
  }

  // Wet colour: a soft copy of the stroke in `raw`, or only the ring where it
  // dries darker. Either way it stops at the lines the stroke stops at.
  #soften({ ids }, [x, y, w, h], blur, ring = false) {
    const { raw, fx, clip, k } = this.#page;
    const r = raw.ctx;
    const from = layer => r.drawImage(layer, x, y, w, h, x, y, w, h);
    r.save();
    r.beginPath(); r.rect(x, y, w, h); r.clip();
    r.clearRect(x, y, w, h);
    r.filter = `blur(${blur * k}px)`;
    from(fx);
    r.filter = 'none';
    if (ring) { r.globalCompositeOperation = 'destination-out'; from(fx); }
    if (ids) { r.globalCompositeOperation = 'destination-in'; from(clip); }
    r.restore();
  }

  // Colour laid over old sparkles hides them; gold brings its own.
  #decorate(s, x, y, w, h) {
    const p = this.#page;
    const g = p.decor.ctx;
    p.tiles.touch('decor', x, y, w, h);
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
    r.clearRect(0, 0, p.w, p.h);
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
