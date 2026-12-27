// The brushes. Each one is a small picture stamped along the finger's path.
// Sizes are for a page 1200 wide; `k` scales them to the real canvas.

export const BRUSHES = {
  crayon: { id: 'crayon', say: 'Crayon', step: 6, size: 48, alpha: 1, note: 330 },
  marker: { id: 'marker', say: 'Marker', step: 4, size: 40, alpha: 0.9, note: 440 },
  water: { id: 'water', say: 'Watercolour', step: 8, size: 76, alpha: 1, note: 523, wet: true },
  pencil: { id: 'pencil', say: 'Pencil', step: 2, size: 6, alpha: 0.85, note: 392 },
  spray: { id: 'spray', say: 'Spray', step: 14, size: 72, alpha: 1, note: 294 },
};
export const ERASER = { id: 'eraser', say: 'Eraser', step: 4, size: 60, alpha: 1, note: 247 };
export const FIRST = { A: ['crayon', 'marker'], B: ['crayon', 'marker'], C: ['crayon', 'marker'] };
export const MORE = ['water', 'pencil', 'spray'];

// Two colours are not one colour: 'rainbow' turns as the finger travels, 'glitter' is gold with stars, 'glow' is a lamp's light.
export const GOLD = '#e8b021';
const TURNS = 24;
// One step round the rainbow, as '#rrggbb'.
export function bow(hue) {
  const part = n => {
    const t = (n + hue / 30) % 12;
    return Math.round(255 * (0.56 - 0.37 * Math.max(-1, Math.min(t - 3, 9 - t, 1)))).toString(16).padStart(2, '0');
  };
  return `#${part(0)}${part(8)}${part(4)}`;
}

const TAU = Math.PI * 2;
const sheet = size => {
  const c = document.createElement('canvas');
  c.width = c.height = Math.max(2, Math.ceil(size));
  return [c, c.getContext('2d')];
};

// Wax only catches the bumps of the paper.
function grain(size, colour, rng) {
  const [c, g] = sheet(size);
  const r = c.width / 2;
  g.fillStyle = colour;
  for (let y = 0; y < c.width; y += 2) {
    for (let x = 0; x < c.width; x += 2) {
      const far = Math.hypot(x - r, y - r) / r;
      if (far > 1 || rng() < 0.28 + far * 0.45) continue;
      g.globalAlpha = 0.35 + rng() * 0.65;
      g.fillRect(x, y, 2, 2);
    }
  }
  return c;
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

// Makes the stamping function for one stroke: stamp(g, x, y, dist, speed).
export function stamper(brush, colour, k, rng) {
  if (colour === 'glitter') return stamper(brush, GOLD, k, rng);
  if (colour === 'glow') {
    // A soft edge round a pale middle, all inside the brush's own size. Still: nothing blinks.
    const s = brush.size * k, halo = soft(s, GLOW[1]);
    return (g, x, y) => {
      g.globalAlpha = 0.12; g.drawImage(halo, x - s / 2, y - s / 2);
      g.globalAlpha = 1; g.fillStyle = GLOW[0]; dot(g, x, y, s * 0.28);
    };
  }
  if (colour === 'rainbow') {
    // Once round every 140 page dots, one ready-made stamp for each turn.
    const made = [];
    return (g, x, y, dist, speed) => {
      const turn = Math.floor(dist / k / 140 * TURNS) % TURNS;
      made[turn] ??= stamper(brush, bow(turn / TURNS * 360), k, rng);
      made[turn](g, x, y, dist, speed);
    };
  }
  const size = brush.size * k;
  const r = size / 2;
  if (brush.id === 'crayon') {
    const grains = [0, 1, 2, 3].map(() => grain(size, colour, rng));
    return (g, x, y, dist, speed) => {
      g.globalAlpha = Math.max(0.3, 0.55 - Math.min(0.2, speed * 0.08));
      const j = 1 + (rng() - 0.5) * 0.2;
      g.drawImage(grains[(rng() * 4) | 0], x - r * j, y - r * j, size * j, size * j);
      g.globalAlpha = 1;
    };
  }
  if (brush.id === 'water') {
    const wet = soft(size, colour);
    return (g, x, y) => { g.globalAlpha = 0.18; g.drawImage(wet, x - r, y - r); g.globalAlpha = 1; };
  }
  if (brush.id === 'pencil') {
    return (g, x, y) => {
      g.fillStyle = colour;
      g.globalAlpha = 0.7;
      dot(g, x + (rng() - 0.5) * 2 * k, y + (rng() - 0.5) * 2 * k, r * (0.8 + rng() * 0.4));
      g.globalAlpha = 1;
    };
  }
  if (brush.id === 'spray') {
    return (g, x, y) => {
      g.fillStyle = colour;
      g.globalAlpha = 0.5;
      for (let i = 0; i < 25; i++) {
        const a = rng() * TAU;
        const d = Math.sqrt(rng()) * r;
        dot(g, x + Math.cos(a) * d, y + Math.sin(a) * d, 2 * k);
      }
      g.globalAlpha = 1;
    };
  }
  return (g, x, y) => { g.fillStyle = colour; dot(g, x, y, r); };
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
  end() {
    if (this.#points.length > 1) this.#curve(this.last, this.last, this.#points.at(-1), 0);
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
      this.dist += d;
      this.#left += d;
      if (this.#left >= this.#step) { this.#left = 0; this.#at(x, y, this.dist, speed); }
      px = x; py = y;
    }
  }
}
