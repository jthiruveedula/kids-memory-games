// Dot-to-dot and maze pages, drawn from a seed like the other drawn pages. They
// share the draw(g, rng, big, fine) shape, so they can sit beside them. Nothing
// is checked: a child joins the dots or walks the maze with any brush.
import { int } from '../../js/engine/random.js';
import { H, INK, TAU, W, box, dot, line, round, shape } from './pen.js';

// How hard: 0 big (the youngest), 1 the usual page, 2 fine.
const levelOf = (big, fine) => (big ? 0 : fine ? 2 : 1);

// ---- dot-to-dot ----
// An outline is its corners, [x, y] in a box about 1 from the middle. Two more
// numbers bend the edge that arrives at that corner; the first corner's bend
// belongs to the closing edge. No more than ten corners, so ten dots are enough.
// Details sit well inside: ['o', x, y, rx, ry] round, ['p', x, y, ...] flat
// sides, ['e', x, y, r] an eye.
export const PICTURES = [
  { id: 'star', title: 'Dot Star',
    corners: [[0, -1], [0.26, -0.36], [0.95, -0.31], [0.42, 0.14], [0.59, 0.81], [0, 0.45], [-0.59, 0.81], [-0.42, 0.14], [-0.95, -0.31], [-0.26, -0.36]],
    details: [['o', 0, 0.02, 0.22, 0.22], ['e', -0.08, -0.03, 0.03], ['e', 0.08, -0.03, 0.03]] },
  { id: 'house', title: 'Dot House',
    corners: [[0, -1], [1.12, -0.1], [0.78, -0.1], [0.78, 0.95], [-0.78, 0.95], [-0.78, -0.1], [-1.12, -0.1]],
    details: [['p', -0.17, 0.72, -0.17, 0.25, 0.17, 0.25, 0.17, 0.72], ['p', -0.58, 0.12, -0.3, 0.12, -0.3, 0.4, -0.58, 0.4], ['p', 0.3, 0.12, 0.58, 0.12, 0.58, 0.4, 0.3, 0.4], ['o', 0, -0.4, 0.17, 0.17]] },
  { id: 'fish', title: 'Dot Fish',
    corners: [[-1.2, 0, -0.95, 0.65], [-0.3, -0.7, -0.95, -0.65], [0.55, -0.25, 0.2, -0.68], [1.2, -0.65], [0.95, 0], [1.2, 0.65], [0.55, 0.25], [-0.3, 0.7, 0.2, 0.68]],
    details: [['o', -0.65, -0.12, 0.14, 0.14], ['e', -0.65, -0.12, 0.05], ['o', 0, 0, 0.14, 0.36], ['o', 0.34, 0, 0.09, 0.18]] },
  { id: 'boat', title: 'Dot Boat',
    corners: [[0, -1], [0.78, -0.02], [0.32, 0.35], [1.2, 0.35], [0.75, 0.95], [-0.75, 0.95], [-1.2, 0.35], [-0.32, 0.35], [-0.78, -0.02]],
    details: [['o', -0.4, 0.65, 0.12, 0.12], ['o', 0, 0.65, 0.12, 0.12], ['o', 0.4, 0.65, 0.12, 0.12], ['o', 0, -0.3, 0.17, 0.17]] },
  { id: 'cat', title: 'Dot Cat',
    corners: [[-0.9, -1], [-0.35, -0.62], [0.35, -0.62, 0, -0.74], [0.9, -1], [0.98, 0], [0.6, 0.72, 0.98, 0.5], [0, 0.95, 0.35, 0.95], [-0.6, 0.72, -0.35, 0.95], [-0.98, 0, -0.98, 0.5]],
    details: [['o', -0.35, -0.12, 0.17, 0.17], ['o', 0.35, -0.12, 0.17, 0.17], ['e', -0.35, -0.1, 0.07], ['e', 0.35, -0.1, 0.07], ['p', -0.13, 0.24, 0.13, 0.24, 0, 0.4], ['o', -0.18, 0.6, 0.18, 0.11], ['o', 0.18, 0.6, 0.18, 0.11]] },
  { id: 'rocket', title: 'Dot Rocket',
    corners: [[0, -1, -0.4, -0.82], [0.45, -0.42, 0.4, -0.82], [0.45, 0.3], [0.9, 0.95], [0.3, 0.68], [-0.3, 0.68], [-0.9, 0.95], [-0.45, 0.3], [-0.45, -0.42]],
    details: [['o', 0, -0.38, 0.22, 0.22], ['o', 0, -0.38, 0.11, 0.11], ['o', 0, 0.22, 0.14, 0.2]] },
  { id: 'heart', title: 'Dot Heart',
    corners: [[0, -0.55, -0.15, -1], [0.55, -0.95, 0.15, -1], [1.05, -0.4, 1.05, -0.92], [0.75, 0.28, 1.05, -0.05], [0, 0.98], [-0.75, 0.28], [-1.05, -0.4, -1.05, -0.05], [-0.55, -0.95, -1.05, -0.92]],
    details: [['o', 0, 0, 0.36, 0.32], ['o', 0, 0, 0.17, 0.15]] },
  { id: 'mushroom', title: 'Dot Mushroom',
    corners: [[-1.15, 0.12], [-0.85, -0.65, -1.14, -0.35], [0, -1, -0.5, -0.99], [0.85, -0.65, 0.5, -0.99], [1.15, 0.12, 1.14, -0.35], [0.42, 0.12], [0.55, 0.95], [-0.55, 0.95], [-0.42, 0.12]],
    details: [['o', -0.5, -0.36, 0.18, 0.18], ['o', 0.05, -0.62, 0.16, 0.14], ['o', 0.52, -0.28, 0.17, 0.17], ['o', 0, 0.55, 0.17, 0.22]] },
  { id: 'crown', title: 'Dot Crown',
    corners: [[-1.1, -0.72], [-0.52, -0.08], [0, -0.95], [0.52, -0.08], [1.1, -0.72], [0.82, 0.78], [-0.82, 0.78]],
    details: [['o', -0.44, 0.42, 0.14, 0.14], ['o', 0, 0.42, 0.18, 0.18], ['o', 0.44, 0.42, 0.14, 0.14]] },
];

const MID = { x: W / 2, y: H / 2 + 8 };
const DOTS = [{ r: 13, font: 54, gap: 85 }, { r: 11, font: 48, gap: 85 }, { r: 7, font: 28, gap: 48 }];
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** A point t of the way along an edge, straight or bent. */
const along = ({ a, b, c }, t) => c
  ? { x: (1 - t) ** 2 * a.x + 2 * t * (1 - t) * c.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * t * (1 - t) * c.y + t * t * b.y }
  : { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
function edgeLength(e) {
  let sum = 0;
  for (let i = 1; i <= 12; i++) sum += far(along(e, (i - 1) / 12), along(e, i / 12));
  return sum;
}

const closest = dots => Math.min(...dots.flatMap((a, i) => dots.slice(i + 1).map(b => far(a, b))));
// Up to n dots: every corner, and the rest wherever the spaces are widest and stay `gap` apart.
function spread(edges, lengths, n, gap) {
  const cuts = edges.map(() => 1);
  const dots = () => edges.flatMap((e, i) => Array.from({ length: cuts[i] }, (_, k) => along(e, k / cuts[i])));
  for (let count = edges.length; count < n; count++) {
    const widest = edges.map((_, i) => i).sort((a, b) => lengths[b] / cuts[b] - lengths[a] / cuts[a]);
    const room = widest.find(i => { cuts[i]++; const fits = closest(dots()) >= gap; cuts[i]--; return fits; });
    if (room === undefined) break;
    cuts[room]++;
  }
  return dots();
}

export function inside(p, poly) {
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < a.x + (p.y - a.y) / (b.y - a.y) * (b.x - a.x)) odd = !odd;
  }
  return odd;
}
// Does a straight line from a to b pass through the box?
function crosses(a, b, l) {
  let from = 0, to = 1;
  for (const [p, d, lo, hi] of [[a.x, b.x - a.x, l.x - l.w / 2, l.x + l.w / 2], [a.y, b.y - a.y, l.y - l.h / 2, l.y + l.h / 2]]) {
    if (!d) { if (p < lo || p > hi) return false; continue; }
    const one = (lo - p) / d, two = (hi - p) / d;
    from = Math.max(from, Math.min(one, two)); to = Math.min(to, Math.max(one, two));
  }
  return from <= to;
}

// Each number goes just outside its dot, clear of the others, the dots and the lines to be drawn.
function numbers(dots, { r, font }) {
  const placed = [];
  const turns = [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.2, -2.2, Math.PI];
  const area = dots.reduce((s, a, i) => { const b = dots[(i + 1) % dots.length]; return s + a.x * b.y - b.x * a.y; }, 0);
  const out = (a, b) => { const n = far(a, b) || 1, way = area > 0 ? 1 : -1; return { x: way * (b.y - a.y) / n, y: -way * (b.x - a.x) / n }; };
  dots.forEach((p, i) => {
    const before = out(dots.at(i - 1), p), after = out(p, dots[(i + 1) % dots.length]);
    const aim = Math.atan2(before.y + after.y, before.x + after.x);
    const w = String(i + 1).length * font * 0.6, h = font * 0.8;
    const clear = (l, lines) => l.x - w / 2 > 8 && l.x + w / 2 < W - 8 && l.y - h / 2 > 8 && l.y + h / 2 < H - 8
      && placed.every(o => Math.abs(o.x - l.x) > (o.w + w) / 2 + 3 || Math.abs(o.y - l.y) > (o.h + h) / 2 + 3)
      && dots.every((d, k) => (k === i || far(l, d) > far(l, p)) && Math.hypot(Math.max(0, Math.abs(d.x - l.x) - w / 2), Math.max(0, Math.abs(d.y - l.y) - h / 2)) > r + 2)
      && (!lines || (!inside(l, dots) && dots.every((a, k) => !crosses(a, dots[(k + 1) % dots.length], l))));
    let found;
    // First try outside and off the lines; in a tight corner, anywhere clear.
    for (const lines of [true, false]) {
      for (let step = 0; !found && step < 5; step++) for (const turn of turns) {
        const dir = aim + turn, reach = r + 5 + Math.abs(Math.cos(dir)) * w / 2 + Math.abs(Math.sin(dir)) * h / 2 + step * 7;
        const l = { x: p.x + Math.cos(dir) * reach, y: p.y + Math.sin(dir) * reach, w, h, n: i + 1 };
        if (clear(l, lines)) { found = l; break; }
      }
      if (found) break;
    }
    placed.push(found ?? { x: p.x + Math.cos(aim) * (r + h), y: p.y + Math.sin(aim) * (r + h), w, h, n: i + 1, tight: true });
  });
  return placed;
}

/** Where everything on a dot page goes: dots in counting order, their numbers, and the details to colour. */
export function dotLayout(picture, rng, level) {
  const flip = rng() < 0.5 ? -1 : 1, size = 330 + rng() * 20;
  const at = (x, y) => ({ x: MID.x + x * flip * size, y: MID.y + y * size });
  const corners = picture.corners;
  const edges = corners.map(([x, y], i) => {
    const [bx, by, cx, cy] = corners[(i + 1) % corners.length];
    return { a: at(x, y), b: at(bx, by), c: cx === undefined ? null : at(cx, cy) };
  });
  const lengths = edges.map(edgeLength);
  const { r, font, gap } = DOTS[level];
  const n = level === 0 ? corners.length : level === 1 ? 10 : int(rng, 32, 40);
  let dots = spread(edges, lengths, n, gap);
  // Start at any corner and go either way, so the same picture counts differently.
  const corner = int(rng, 0, corners.length - 1), start = dots.findIndex(d => far(d, edges[corner].a) < 0.01);
  dots = [...dots.slice(start), ...dots.slice(0, start)];
  if (rng() < 0.5) dots = [dots[0], ...dots.slice(1).reverse()];
  const details = picture.details.map(([kind, ...v]) => {
    if (kind === 'p') return { kind, points: Array.from({ length: v.length / 2 }, (_, i) => at(v[i * 2], v[i * 2 + 1])) };
    const [x, y, rx, ry = rx] = v;
    return { kind, ...at(x, y), rx: rx * size, ry: ry * size };
  });
  return { dots, labels: numbers(dots, { r, font }), details, r, font };
}

function drawDots(picture, g, rng, big, fine) {
  const { dots, labels, details, r, font } = dotLayout(picture, rng, levelOf(big, fine));
  for (const d of details) {
    if (d.kind === 'p') shape(g, p => d.points.forEach((q, i) => (i ? p.lineTo(q.x, q.y) : p.moveTo(q.x, q.y))));
    else if (d.kind === 'e') dot(g, d.x, d.y, d.rx);
    else round(g, d.x, d.y, d.rx, d.ry);
  }
  for (const d of dots) dot(g, d.x, d.y, r);
  g.fillStyle = INK; g.font = `bold ${font}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const l of labels) g.fillText(String(l.n), l.x, l.y);
}

// ---- mazes ----
// Little pictures for both ends, drawn around 0,0, about `s` from middle to edge.
const ENDS = {
  bee(g, s) {
    for (const d of [-1, 1]) round(g, d * s * 0.28, -s * 0.5, s * 0.3, s * 0.45, d * 0.5);
    round(g, 0, s * 0.12, s * 0.85, s * 0.6);
    for (const x of [0, 0.38]) line(g, p => { p.moveTo(x * s, -s * 0.4); p.lineTo(x * s, s * 0.64); });
    dot(g, -s * 0.52, 0, s * 0.1);
  },
  flower(g, s) {
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; round(g, Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55, s * 0.4); }
    round(g, 0, 0, s * 0.38);
  },
  car(g, s) {
    box(g, -s * 0.5, -s * 0.62, s, s * 0.7, s * 0.22);
    box(g, -s, -s * 0.15, s * 2, s * 0.62, s * 0.2);
    for (const d of [-1, 1]) round(g, d * s * 0.56, s * 0.5, s * 0.27);
  },
  house(g, s) {
    box(g, -s * 0.66, -s * 0.15, s * 1.32, s * 1.05, 4);
    shape(g, p => { p.moveTo(-s * 0.95, -s * 0.15); p.lineTo(0, -s * 0.95); p.lineTo(s * 0.95, -s * 0.15); });
    box(g, -s * 0.2, s * 0.3, s * 0.4, s * 0.6, 4);
  },
  rocket(g, s) {
    for (const d of [-1, 1]) shape(g, p => { p.moveTo(d * s * 0.3, s * 0.1); p.lineTo(d * s * 0.82, s * 0.85); p.lineTo(d * s * 0.25, s * 0.66); });
    shape(g, p => { p.moveTo(0, -s); p.quadraticCurveTo(s * 0.62, -s * 0.5, s * 0.36, s * 0.7); p.lineTo(-s * 0.36, s * 0.7); p.quadraticCurveTo(-s * 0.62, -s * 0.5, 0, -s); });
    round(g, 0, -s * 0.2, s * 0.22);
  },
  moon(g, s) {
    shape(g, p => { p.arc(0, 0, s * 0.9, 0.7, TAU - 0.7); p.quadraticCurveTo(-s * 0.1, 0, Math.cos(0.7) * s * 0.9, Math.sin(0.7) * s * 0.9); });
    dot(g, -s * 0.38, -s * 0.12, s * 0.09);
  },
  mouse(g, s) {
    line(g, p => { p.moveTo(s * 0.55, s * 0.3); p.quadraticCurveTo(s * 1.15, s * 0.3, s * 0.9, -s * 0.35); });
    round(g, s * 0.1, s * 0.22, s * 0.68, s * 0.48);
    round(g, -s * 0.5, -s * 0.38, s * 0.28);
    round(g, -s * 0.42, s * 0.08, s * 0.44, s * 0.36);
    dot(g, -s * 0.56, 0, s * 0.08); dot(g, -s * 0.87, s * 0.14, s * 0.09);
  },
  cheese(g, s) {
    shape(g, p => { p.moveTo(-s * 0.95, s * 0.6); p.lineTo(s * 0.9, -s * 0.7); p.lineTo(s * 0.9, s * 0.6); });
    round(g, s * 0.5, s * 0.15, s * 0.19); round(g, -s * 0.08, s * 0.33, s * 0.13);
  },
};

const GRID = [[3, 2], [5, 4], [8, 6]];
const WALL = [22, 18, 12];
export const EDGE = 60;

/** A maze with exactly one way between any two squares. `open[cell]` lists the squares it leads to. */
export function makeMaze(rng, level) {
  const [cols, rows] = GRID[level];
  const open = Array.from({ length: cols * rows }, () => []);
  const near = c => [c % cols ? c - 1 : -1, c % cols < cols - 1 ? c + 1 : -1, c - cols, c + cols < cols * rows ? c + cols : -1].filter(n => n >= 0);
  const seen = new Set([0]), path = [0];
  while (path.length) {
    const here = path.at(-1), next = near(here).filter(n => !seen.has(n));
    if (!next.length) { path.pop(); continue; }
    const to = next[int(rng, 0, next.length - 1)];
    open[here].push(to); open[to].push(here); seen.add(to); path.push(to);
  }
  // Start in any corner; the finish is the opposite one.
  const start = [0, cols - 1, cols * (rows - 1), cols * rows - 1][int(rng, 0, 3)];
  return { cols, rows, open, start, finish: cols * rows - 1 - start };
}

function drawMaze([from, to], g, rng, big, fine) {
  const level = levelOf(big, fine);
  const { cols, rows, open, start, finish } = makeMaze(rng, level);
  const cw = (W - EDGE * 2) / cols, ch = (H - EDGE * 2) / rows;
  g.lineWidth = WALL[level];
  line(g, p => { p.moveTo(EDGE, EDGE); p.lineTo(W - EDGE, EDGE); p.lineTo(W - EDGE, H - EDGE); p.lineTo(EDGE, H - EDGE); p.closePath(); });
  open.forEach((ways, c) => {
    const x = EDGE + (c % cols) * cw, y = EDGE + Math.floor(c / cols) * ch;
    if (c % cols < cols - 1 && !ways.includes(c + 1)) line(g, p => { p.moveTo(x + cw, y); p.lineTo(x + cw, y + ch); });
    if (c + cols < open.length && !ways.includes(c + cols)) line(g, p => { p.moveTo(x, y + ch); p.lineTo(x + cw, y + ch); });
  });
  g.lineWidth = [9, 8, 6][level];
  const size = Math.min(cw, ch) * 0.34;
  for (const [name, c] of [[from, start], [to, finish]]) {
    g.save();
    g.translate(EDGE + (c % cols + 0.5) * cw, EDGE + (Math.floor(c / cols) + 0.5) * ch);
    ENDS[name](g, size);
    g.restore();
  }
}

// ---- the pages ----
// `plate` gives each one a finer version, the same way the garden plates have.
const page = (id, activity, title, say, draw) => ({ id, activity, title, say, set: 'puzzles', plate: true, draw });

export const ACTIVITIES = [
  ...PICTURES.map(p => page(`dot${p.id}`, 'dots', p.title, 'Join the dots! Start at one, then come back to one.', (g, rng, big, fine) => drawDots(p, g, rng, big, fine))),
  ...[['bee', 'flower'], ['car', 'house'], ['rocket', 'moon'], ['mouse', 'cheese']].map(ends =>
    page(`maze${ends[0]}`, 'maze', `${ends[0][0].toUpperCase()}${ends[0].slice(1)} Maze`, `Help the ${ends[0]} find the ${ends[1]}!`, (g, rng, big, fine) => drawMaze(ends, g, rng, big, fine))),
];
