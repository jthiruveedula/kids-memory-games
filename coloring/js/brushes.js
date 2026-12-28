// The brushes. Each one is a small picture stamped along the finger's path.
// Sizes are for a page 1200 wide; `k` scales them to the real canvas.

import { seeded } from '../../js/engine/random.js';

export const BRUSHES = {
  crayon: { id: 'crayon', say: 'Crayon', step: 6, size: 48, alpha: 1, note: 330 },
  marker: { id: 'marker', say: 'Marker', step: 4, size: 40, alpha: 0.9, note: 440 },
  water: { id: 'water', say: 'Watercolour', step: 4, size: 76, alpha: 1, note: 523, wet: true },
  pencil: { id: 'pencil', say: 'Pencil', step: 2, size: 9, alpha: 0.85, note: 392 },
  spray: { id: 'spray', say: 'Spray', step: 11, size: 72, alpha: 1, note: 294 },
  neon: { id: 'neon', say: 'Neon', step: 4, size: 52, alpha: 1, note: 587 },
};
export const ERASER = { id: 'eraser', say: 'Eraser', step: 4, size: 60, alpha: 1, note: 247 };
export const FIRST = { A: ['crayon', 'marker'], B: ['crayon', 'marker'], C: ['crayon', 'marker'] };
export const MORE = ['water', 'pencil', 'spray', 'neon'];

// What the bucket can lay besides flat colour (null).
export const PATTERNS = ['dots', 'stripes', 'checks', 'hearts'];
export const PATTERN_SAY = { dots: 'Dots', stripes: 'Stripes', checks: 'Checks', hearts: 'Hearts' };
// Whether the dot (x, y) takes the full colour; `u` is how far apart the shapes sit.
export function patternOn(id, x, y, u) {
  const mod = n => ((n % u) + u) % u;
  if (id === 'stripes') return mod(x + y) < u / 2;
  if (id === 'checks') return (Math.floor(x / (u / 2)) + Math.floor(y / (u / 2))) % 2 === 0;
  // Every other row is shifted half a step.
  const row = Math.floor(y / u);
  const dx = (mod(x + (row & 1 ? u / 2 : 0)) - u / 2) / u, dy = (mod(y) - u / 2) / u;
  if (id === 'dots') return dx * dx + dy * dy < 0.07;
  if (id !== 'hearts') return true;
  const hx = dx / 0.34, hy = -dy / 0.34 + 0.1;
  return (hx * hx + hy * hy - 1) ** 3 - hx * hx * hy * hy * hy <= 0;
}

// Two colours are not one colour: 'rainbow' turns as the finger travels, 'glitter' is gold with stars, 'glow' is a lamp's light.
export const GOLD = '#e8b021';
// One step round the rainbow, as '#rrggbb'.
export function bow(hue) {
  const part = n => {
    const t = (n + hue / 30) % 12;
    return Math.round(255 * (0.56 - 0.37 * Math.max(-1, Math.min(t - 3, 9 - t, 1)))).toString(16).padStart(2, '0');
  };
  return `#${part(0)}${part(8)}${part(4)}`;
}

// Three widths of line: thin, middle, thick. The middle one is the brush as it always was.
export const SIZES = [0.5, 1, 1.9];
export const sized = (base, f) => f === 1 ? base : { ...base, size: base.size * f, step: Math.max(1.5, base.step * f) };

const TAU = Math.PI * 2;
const sheet = size => {
  const c = document.createElement('canvas');
  c.width = c.height = Math.max(2, Math.ceil(size));
  return [c, c.getContext('2d')];
};

// The paper's tooth. Wax, lead and wet paint catch its bumps and miss its hollows: `floor` is how much the
// deepest hollow still takes, and the paper is full from `hi` up. It belongs to the page, not to the stroke,
// so two strokes side by side show one sheet of paper.
export const TOOTH = {
  crayon: { floor: 0.28, lo: 0, hi: 0.72 },
  pencil: { floor: 0.38, lo: 0, hi: 0.75 },
  water: { floor: 0.84, lo: 0, hi: 1 },
};
const ease = t => t * t * (3 - 2 * t);
export function toothAlpha(e, { floor, lo, hi }) {
  return floor + (1 - floor) * ease(Math.min(1, Math.max(0, (e - lo) / (hi - lo))));
}
// Which tooth a stroke gets. A lamp's light has none, and gold leaf only a little.
export function toothOf(brush, colour) {
  const spec = TOOTH[brush.id];
  if (!spec || colour === 'glow') return null;
  return colour === 'glitter' ? { ...spec, floor: Math.max(0.7, spec.floor) } : spec;
}

const SPAN = 256; // the tile's side, in page dots
let bumps = null;
// Heights of the paper, evenly spread from 0 to 1, for a tile `T` pixels wide that repeats without a seam.
export function heights(T) {
  const rng = seeded(911);
  const lattice = n => Float32Array.from({ length: n * n }, () => rng());
  // Fine fibres, the grain they make, and slow drifts where the sheet lies a little higher or lower.
  const layers = [[224, 0.42], [120, 0.36], [22, 0.22]].map(([n, share]) => [lattice(n), n, share]);
  const noise = (grid, n, u, v) => {
    const x = Math.floor(u), y = Math.floor(v), fx = ease(u - x), fy = ease(v - y);
    const at = (i, j) => grid[(j % n) * n + i % n];
    const top = at(x, y) + (at(x + 1, y) - at(x, y)) * fx;
    const low = at(x, y + 1) + (at(x + 1, y + 1) - at(x, y + 1)) * fx;
    return top + (low - top) * fy;
  };
  const e = new Float32Array(T * T);
  const bins = new Uint32Array(1024);
  for (let j = 0; j < T; j++) {
    for (let i = 0; i < T; i++) {
      let h = 0;
      for (const [grid, n, share] of layers) h += share * noise(grid, n, i * n / T, j * n / T);
      e[j * T + i] = h;
      bins[Math.min(1023, h * 1024 | 0)]++;
    }
  }
  const below = new Float32Array(1024);
  for (let i = 0, sum = 0; i < 1024; i++) { sum += bins[i]; below[i] = sum / e.length; }
  return e.map(h => below[Math.min(1023, h * 1024 | 0)]);
}
const tiles = new Map();
export function toothTile(k, spec) {
  const T = Math.max(64, Math.round(SPAN * k));
  const key = [T, spec.floor, spec.lo, spec.hi].join();
  if (tiles.has(key)) return tiles.get(key);
  if (bumps?.T !== T) { bumps = { T, e: heights(T) }; tiles.clear(); }
  const [c, g] = sheet(T);
  const img = g.createImageData(T, T);
  for (let i = 0; i < bumps.e.length; i++) img.data[i * 4 + 3] = Math.round(255 * toothAlpha(bumps.e[i], spec));
  g.putImageData(img, 0, 0);
  tiles.set(key, c);
  return c;
}

// How a wash dries: thin in the middle, darker at the rim where the water stopped.
export const wash = colour => colour === 'glitter' ? { body: 0.8, rim: 0.5 } : { body: 0.5, rim: 0.3 };

// Turns the bare marks of one stroke into what lies on the paper, inside one rectangle. The stroke in progress
// and the stroke laid down both come from here, so nothing changes when the finger lifts.
export function finish(g, raw, [x, y, w, h], { clip, tooth, core, body, rim, lit } = {}) {
  const over = layer => g.drawImage(layer, x, y, w, h, x, y, w, h);
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.clearRect(x, y, w, h);
  over(raw);
  if (core) {
    g.globalCompositeOperation = 'destination-out'; over(core);
    g.globalCompositeOperation = 'destination-in'; g.fillStyle = `rgba(0,0,0,${rim})`; g.fillRect(x, y, w, h);
    g.globalCompositeOperation = 'destination-over'; g.globalAlpha = body; over(raw); g.globalAlpha = 1;
  }
  if (lit) { g.globalCompositeOperation = 'source-atop'; over(lit); }
  g.globalCompositeOperation = 'destination-in';
  if (clip) over(clip);
  if (tooth) { g.fillStyle = tooth; g.fillRect(x, y, w, h); }
  g.restore();
}

function soft(size, colour) {
  const [c, g] = sheet(size);
  const r = c.width / 2;
  const fade = g.createRadialGradient(r, r, r * 0.35, r, r, r);
  fade.addColorStop(0, colour);
  fade.addColorStop(1, `${colour}00`);
  g.fillStyle = fade;
  g.fillRect(0, 0, c.width, c.width);
  return c;
}

export function dot(g, x, y, r) {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
}

export function star(g, x, y, r, turn = 0) {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = turn + i * TAU / 8;
    const d = i % 2 ? r * 0.3 : r;
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
  g.fill();
}

export const GLOW = ['#fff6b8', '#ffd83d'];

// Makes the stamping function for one stroke: stamp(g, x, y, dist, speed, core).
// Marks are laid solid; the paper's tooth and the brush's alpha come afterwards, for the whole stroke at once.
export function stamper(brush, colour, k, rng) {
  const size = brush.size * k;
  const r = size / 2;
  if (brush.id === 'eraser') return (g, x, y) => { g.fillStyle = '#000'; dot(g, x, y, r); };
  if (colour === 'glow') {
    // A soft edge round a pale middle, all inside the brush's own size. Still: nothing blinks.
    const halo = soft(size, GLOW[1]);
    return (g, x, y) => {
      g.globalAlpha = 0.12; g.drawImage(halo, x - r, y - r);
      g.globalAlpha = 1; g.fillStyle = GLOW[0]; dot(g, x, y, size * 0.28);
    };
  }
  const tint = dist => colour === 'rainbow' ? bow(Math.round(dist / k % 360)) : colour === 'glitter' ? GOLD : colour;
  // A rainbow slips each new dab under the last, so the colours run on instead of lying in scales.
  const under = (g, draw) => {
    if (colour !== 'rainbow') return draw();
    g.save(); g.globalCompositeOperation = 'destination-over'; draw(); g.restore();
  };
  const near = by => (rng() - 0.5) * by * k;
  // A soft halo slips under what is there; the bright middle goes to its own layer and is laid on top.
  if (brush.id === 'neon') {
    const halos = new Map();
    return (g, x, y, dist, speed, core) => {
      const hue = tint(dist);
      if (!halos.has(hue)) halos.set(hue, soft(size, hue));
      g.save(); g.globalCompositeOperation = 'destination-over';
      g.globalAlpha = 0.07; g.drawImage(halos.get(hue), x - r, y - r);
      g.restore();
      g.fillStyle = hue; dot(g, x, y, size * 0.24);
      if (core) { core.fillStyle = 'rgba(255,255,255,.9)'; dot(core, x, y, size * 0.09); }
    };
  }
  if (brush.id === 'crayon') {
    return (g, x, y, dist) => under(g, () => {
      g.fillStyle = tint(dist);
      dot(g, x + near(2), y + near(2), r * (1 + (rng() - 0.5) * 0.12));
    });
  }
  if (brush.id === 'water') {
    // The puddle swells and narrows slowly, so its rim is one long line and not a row of scallops.
    const from = rng() * TAU;
    return (g, x, y, dist, speed, core) => {
      const wide = r * (0.95 + 0.035 * Math.sin(from + dist / (31 * k)) + 0.015 * Math.sin(from + dist / (11 * k)));
      under(g, () => { g.fillStyle = tint(dist); dot(g, x, y, wide); });
      if (core) under(core, () => { core.fillStyle = tint(dist); dot(core, x, y, Math.max(1, wide - 6 * k)); });
    };
  }
  if (brush.id === 'pencil') {
    return (g, x, y, dist) => under(g, () => {
      g.fillStyle = tint(dist);
      dot(g, x + near(1.6), y + near(1.6), r * (0.85 + 0.3 * rng()));
    });
  }
  if (brush.id === 'spray') {
    const n = Math.max(14, Math.min(130, Math.round(54 * (brush.size / 72) ** 2)));
    return (g, x, y, dist) => {
      g.fillStyle = tint(dist);
      g.globalAlpha = 0.6;
      g.beginPath();
      for (let i = 0; i < n; i++) {
        const drop = Math.min(r / 2, (0.8 + 1.7 * rng() ** 2) * k);
        const a = rng() * TAU;
        const d = (r - drop) * rng() ** 0.7;
        const cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d;
        g.moveTo(cx + drop, cy);
        g.arc(cx, cy, drop, 0, TAU);
      }
      g.fill();
      g.globalAlpha = 1;
    };
  }
  return (g, x, y, dist) => under(g, () => { g.fillStyle = tint(dist); dot(g, x, y, r); });
}

// Walks a smooth line through the finger's points and calls `at` every `step` pixels.
export class Path {
  #points = []; #left = 0; #at; #step;
  dist = 0;
  constructor(step, at) { this.#step = step; this.#at = at; }

  add(x, y, speed = 0) {
    const p = this.#points;
    p.push([x, y]);
    if (p.length === 1) return this.#at(x, y, 0, speed);
    const [a, b] = p.slice(-2);
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    this.#curve(this.last ?? a, a, mid, speed);
    this.last = mid;
    if (p.length > 3) p.shift();
  }
  // Closes the line, with a last stamp where the finger stopped.
  end() {
    if (this.#points.length < 2) return;
    this.#curve(this.last, this.last, this.#points.at(-1), 0);
    if (this.#left <= this.#step / 2) return;
    const [x, y] = this.#points.at(-1);
    this.#at(x, y, this.dist, 0);
    this.#left = 0;
  }

  #curve(from, by, to, speed) {
    const rough = Math.hypot(by[0] - from[0], by[1] - from[1]) + Math.hypot(to[0] - by[0], to[1] - by[1]);
    const n = Math.max(1, Math.ceil(rough / 2));
    let [px, py] = from;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      const x = u * u * from[0] + 2 * u * t * by[0] + t * t * to[0];
      const y = u * u * from[1] + 2 * u * t * by[1] + t * t * to[1];
      const d = Math.hypot(x - px, y - py);
      if (d > 0) {
        this.dist += d;
        this.#left += d;
        while (this.#left >= this.#step) {
          this.#left -= this.#step;
          const back = this.#left / d;
          this.#at(x - (x - px) * back, y - (y - py) * back, this.dist - this.#left, speed);
        }
      }
      px = x; py = y;
    }
  }
}

// A real mark of a brush, for its button: the same stamps, tooth and wash as on the page.
export function sample(id, colour, d = Math.min(3, globalThis.devicePixelRatio || 1)) {
  const brush = BRUSHES[id];
  const k = 0.75 * d, w = Math.round(144 * d), h = Math.round(72 * d);
  const [[out, g], [raw, marks], [core, middle]] = [1, 2, 3].map(() => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c, c.getContext('2d')];
  });
  const wet = brush.wet && colour !== 'glow';
  const stamp = stamper(brush, colour, k, seeded(1));
  const lit = brush.id === 'neon' && colour !== 'glow';
  const path = new Path(brush.step * k, (x, y, dist, speed) => stamp(marks, x, y, dist, speed, wet || lit ? middle : null));
  // Watercolour is the widest mark, so its line bends less to stay inside the card.
  const line = brush.wet ? [44, 30, 37, 44, 31] : [50, 20, 40, 56, 24];
  line.forEach((y, i) => path.add((16 + 28 * i) * d, y * d));
  path.end();
  const spec = toothOf(brush, colour);
  finish(g, raw, [0, 0, w, h], { tooth: spec && g.createPattern(toothTile(k, spec), 'repeat'), ...(wet && { core, ...wash(colour) }), lit: lit ? core : null });
  out.style.opacity = brush.alpha;
  raw.width = core.width = 0;
  return out;
}

// A square of a pattern for its button: the colour on a pale ground of itself.
export function patternSample(id, colour, d = Math.min(3, globalThis.devicePixelRatio || 1)) {
  const side = Math.round(48 * d);
  const c = document.createElement('canvas');
  c.width = c.height = side;
  const g = c.getContext('2d');
  g.fillStyle = colour;
  g.fillRect(0, 0, side, side);
  if (id) {
    g.fillStyle = 'rgba(255,255,255,.62)';
    for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) if (!patternOn(id, x, y, side / 2)) g.fillRect(x, y, 1, 1);
  }
  c.className = 'ico';
  return c;
}
