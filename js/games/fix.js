// Fix It With Shapes.  Skill: seeing which shape fits a space, then turning and joining shapes.
// Levels 0-6 put whole shapes back into a picture; 7 and up fill a gap on a grid with several pieces
// (any exact filling counts), turning them and, from level 9, flipping them.
import { h, draw, button, nudge } from '../engine/dom.js';
import { one, shuffle, int } from '../engine/random.js';
import { art as frame, sceneArt, at2, point, unpoint, fresh } from '../pals.js';

const NAMES = { c: 'circle', s: 'square', b: 'bar', t: 'triangle', h: 'half circle', q: 'corner triangle' };
const COLOUR = { c: 'amber', s: 'blue', b: 'leaf', t: 'coral', h: 'purple', q: 'teal' };

// Pictures in a 200x150 box: [shape, x, y, width, height, quarter turns, colour, fixed]
const P = (rows, go) => ({ go, parts: rows.split(';').map(r => {
  const [s, x, y, w, hh, rot, c, fix] = r.trim().split(' ');
  return { s, x: +x, y: +y, w: +w, h: +hh, r: +rot, c, fix: !!fix };
}) });
const PICS = {
  car: P('b 100 95 150 42 0 red 1; b 97 64 82 34 0 red 1; c 55 118 36 36 0 ink; c 145 118 36 36 0 ink; s 82 63 24 24 0 sky; s 114 63 24 24 0 sky; h 180 92 24 12 1 sun; q 36 62 24 24 0 navy', 'drive'),
  bus: P('b 100 80 160 70 0 amber 1; s 46 68 26 26 0 sky; s 82 68 26 26 0 sky; s 118 68 26 26 0 sky; c 52 118 34 34 0 ink; c 146 118 34 34 0 ink; b 154 84 48 24 1 navy; h 100 34 44 22 0 red', 'drive'),
  train: P('b 116 90 96 44 0 leaf 1; b 52 80 52 64 0 red 1; s 52 72 26 26 0 sky; b 138 54 30 18 1 ink; h 52 36 52 26 0 navy; t 178 92 40 28 1 amber; c 50 120 38 38 0 ink; c 108 123 28 28 0 ink; c 144 123 28 28 0 ink', 'drive'),
  rocket: P('b 100 80 76 46 1 sand 1; t 100 24 46 36 0 red; c 100 62 28 28 0 sky; b 100 96 46 18 0 blue; q 62 104 30 30 3 red; q 138 104 30 30 0 red; t 100 135 34 26 2 amber', 'lift'),
  boat: P('b 100 112 108 28 0 red 1; b 100 66 66 8 1 wood 1; q 32 112 28 28 2 red; q 168 112 28 28 1 red; q 126 68 44 52 0 sun; q 79 74 34 34 3 sky; t 114 26 20 18 1 leaf; c 76 112 18 18 0 sky; c 124 112 18 18 0 sky', 'sail'),
  crane: P('b 46 78 100 16 1 amber 1; b 100 30 124 14 0 amber 1; b 68 116 100 22 0 blue 1; b 162 56 40 4 1 ink 1; c 40 133 26 26 0 ink; c 96 133 26 26 0 ink; s 162 92 34 34 0 wood; h 162 68 30 15 0 ink; s 24 46 26 26 0 navy; s 82 89 32 32 0 sky; c 162 30 26 26 0 red', 'cheer'),
  digger: P('b 82 122 116 30 0 ink 1; b 72 92 84 32 0 amber 1; b 134 66 58 14 0 amber 1; c 42 122 24 24 0 stone; c 82 122 24 24 0 stone; c 122 122 24 24 0 stone; s 58 58 36 36 0 sky; h 172 82 38 19 2 navy; t 58 28 36 22 0 red; q 18 90 24 24 3 navy', 'drive'),
  house: P('b 100 104 104 68 0 sand 1; t 100 48 124 44 0 red 1; b 100 115 46 26 1 wood; s 70 92 24 24 0 sky; s 130 92 24 24 0 sky; c 100 52 22 22 0 sun; b 138 36 32 16 1 navy; h 28 130 44 22 0 leaf; t 176 112 36 52 0 moss; c 172 28 32 32 0 amber', 'cheer'),
  castle: P('b 100 108 104 58 0 stone 1; b 40 92 90 32 1 stone 1; b 160 92 90 32 1 stone 1; t 40 30 42 34 0 red; t 160 30 42 34 0 red; h 100 100 38 19 0 navy; s 100 123 38 38 0 wood; c 40 74 20 20 0 sky; c 160 74 20 20 0 sky; q 110 58 26 26 0 amber; b 98 58 42 4 1 ink 1', 'cheer'),
  bird: P('c 92 88 78 78 0 blue 1; c 138 54 46 46 0 blue 1; t 172 56 26 24 1 amber; c 146 48 14 14 0 ink; h 84 92 52 26 2 navy; q 40 68 34 34 3 purple; b 82 135 22 9 1 amber; b 106 135 22 9 1 amber; t 136 22 22 18 0 red', 'fly'),
  fish: P('c 106 80 90 90 0 amber 1; t 40 80 56 36 1 coral; t 106 24 40 24 0 coral; t 106 136 36 22 2 coral; c 130 64 22 22 0 sky; b 92 80 52 16 1 red; h 138 98 22 11 2 red; c 178 46 18 18 0 sky; c 186 22 14 14 0 sky', 'sail'),
  plane: P('b 104 80 130 36 0 sky 1; h 177 80 36 18 1 red; t 96 115 44 34 2 navy; t 96 45 44 34 0 navy; q 52 47 30 30 0 red; s 76 76 18 18 0 sun; s 104 76 18 18 0 sun; c 136 76 20 20 0 sun; b 22 80 34 14 1 ink', 'fly'),
  truck: P('b 72 80 100 60 0 leaf 1; b 156 96 52 44 0 red 1; c 42 120 34 34 0 ink; c 88 120 34 34 0 ink; c 158 122 34 34 0 ink; s 160 88 24 24 0 sky; h 156 64 44 22 0 red; s 52 78 36 36 0 wood; t 96 78 36 36 0 sun', 'drive'),
};

// ---- whole shapes ----
const SYM = { c: 1, s: 1, b: 2, t: 4, h: 4, q: 4 };
const turns = p => (p.s === 'c' || p.s === 's' ? 0 : p.r % SYM[p.s]);
const size = p => `${p.s}:${p.w}x${p.h}`;
export const fits = (piece, hole, turnable) => size(piece) === size(hole) && (turnable || turns(piece) === turns(hole));
// Two of one shape are either the same size or plainly different: nobody should have to measure.
export const plain = (a, b) => a.s !== b.s || size(a) === size(b)
  || Math.max(a.w / b.w, b.w / a.w, a.h / b.h, b.h / a.h) >= 1.25;
const bare = ({ s, w, h: hh, r }) => ({ s, w, h: hh, r });
const outline = ({ s, w, h: hh }, cls) => {
  const x = w / 2, y = hh / 2;
  if (s === 'c') return `<circle r="${x}" class="${cls}"/>`;
  if (s === 's' || s === 'b') return `<rect x="${-x}" y="${-y}" width="${w}" height="${hh}" rx="3" class="${cls}"/>`;
  const d = s === 't' ? `M0 ${-y}L${x} ${y}H${-x}Z` : s === 'h' ? `M${-x} ${y}A${x} ${hh} 0 0 1 ${x} ${y}Z` : `M${-x} ${-y}V${y}H${x}Z`;
  return `<path d="${d}" class="${cls}"/>`;
};
const place = (p, cls, x = p.x, y = p.y) => `<g transform="translate(${x} ${y}) rotate(${90 * p.r})">${outline(p, cls)}</g>`;
const solid = p => `f-${p.c || COLOUR[p.s]} s-ink fx-ink`;
const GAP = 'f-foam s-ink fx-gap';

const BASIC = ['c', 's', 't'];
const PLANS = [
  { holes: [1, 2], spare: null },
  { holes: [2, 3], spare: 0 },
  { holes: [3, 3], spare: 1 },
  { holes: [3, 3], spare: 2 },
  { holes: [4, 4], spare: 2 },
  { holes: [3, 3], spare: 1, turn: true },
  { holes: [4, 4], spare: 2, turn: true },
];
const LIKE = { c: 'h', h: 'c', s: 'b', b: 's', t: 'q', q: 't' };
const clamp = n => Math.max(12, Math.min(58, Math.round(n)));
function lookalike(rng, hole, level) {
  const kind = level >= 3 ? int(rng, 0, level >= 4 ? 2 : 0) : -1;
  const base = bare(hole);
  if (kind === 0) {
    const s = LIKE[hole.s], big = Math.max(hole.w, hole.h);
    const dims = { c: [big, big], s: [hole.w, hole.w], b: [clamp(big * 1.5), clamp(big * 0.75)], h: [hole.w, hole.w / 2], t: [big, big], q: [big, big] }[s];
    return { s, w: dims[0], h: dims[1], r: base.r };
  }
  if (kind === 1 && hole.s !== 'c' && hole.s !== 's' && level < 5) return { ...base, r: (base.r + (hole.s === 'b' ? 1 : int(rng, 1, 3))) % 4 };
  if (kind >= 1) {
    const k = hole.w > 34 ? 0.6 : 1.55;
    return { ...base, w: clamp(hole.w * k), h: clamp(hole.h * k) };
  }
  const s = one(rng, ['c', 's', 't', 'b', 'h'].filter(x => x !== hole.s));
  const w = clamp(Math.max(hole.w, hole.h));
  return { s, w, h: s === 'b' ? clamp(w / 2) : s === 'h' ? w / 2 : w, r: 0 };
}

function makeShapes(level, rng) {
  const plan = PLANS[level], turnable = !!plan.turn;
  for (;;) {
    const pic = one(rng, Object.keys(PICS));
    const parts = PICS[pic].parts;
    const open = shuffle(rng, parts.map((p, i) => i).filter(i => !parts[i].fix && (level > 1 || BASIC.includes(parts[i].s))));
    const n = int(rng, ...plan.holes);
    const holes = [];
    // Young children get different shapes; older ones at least one that needs a careful look.
    for (const i of open) if (holes.length < n && (level > 2 || !holes.some(j => parts[j].s === parts[i].s))) holes.push(i);
    if (holes.length < plan.holes[0]) continue;
    if (level >= 3 && !holes.some(i => 'bhtq'.includes(parts[i].s))) continue;
    if (turnable && !holes.some(i => 'bhtq'.includes(parts[i].s))) continue;
    const tray = holes.map(i => bare(parts[i]));
    const spares = level === 0 ? 2 - tray.length : plan.spare;
    for (let tries = 0; tray.length < holes.length + spares && tries < 40; tries++) {
      const h0 = parts[one(rng, holes)];
      const p = level === 0 ? { s: one(rng, BASIC), w: 34, h: 34, r: 0 } : lookalike(rng, h0, level);
      if (holes.some(i => fits(p, parts[i], turnable)) || tray.some(t => fits(p, t, turnable) || !plain(p, t))) continue;
      if (level === 0 && tray.some(t => t.s === p.s)) continue;
      tray.push(p);
    }
    if (tray.length !== holes.length + spares) continue;
    if (tray.some((a, i) => tray.slice(i + 1).some(b => !plain(a, b)))) continue;
    if (turnable) {
      for (const p of tray) if (p.s !== 'c' && p.s !== 's') p.r = int(rng, 0, 3);
      if (tray.slice(0, holes.length).every((p, i) => fits(p, parts[holes[i]], false))) continue;
    }
    return { pic, holes: holes.sort((a, b) => a - b), tray: shuffle(rng, tray), turn: turnable };
  }
}

// ---- grid pieces ----
// Each cell is four little triangles (north, east, south, west), so halves and slants line up exactly.
const HALF = { '#': [0, 1, 2, 3], a: [1, 2], b: [2, 3], c: [3, 0], d: [0, 1] };
const cells = rows => rows.flatMap((row, y) => [...row].flatMap((ch, x) => (HALF[ch] || []).map(q => [x, y, q])));
export const PIECES = {
  square: ['#'], domino: ['##'], line: ['###'], corner: ['#.', '##'], ell: ['#.', '#.', '##'], tee: ['###', '.#.'],
  wedge: ['a'], roof: ['ab'], slant: ['ac'], ramp: ['a#'], sail: ['.a', 'a#'],
};
const PIECE_NAMES = { square: 'square', domino: 'long block', line: 'long bar', corner: 'corner', ell: 'L block', tee: 'T block', wedge: 'small triangle', roof: 'wide triangle', slant: 'slanted block', ramp: 'ramp', sail: 'big triangle' };
const PIECE_COLOUR = { square: 'blue', domino: 'leaf', line: 'moss', corner: 'purple', ell: 'navy', tee: 'plum', wedge: 'coral', roof: 'red', slant: 'teal', ramp: 'wood', sail: 'amber' };

const norm = units => {
  const mx = Math.min(...units.map(u => u[0])), my = Math.min(...units.map(u => u[1]));
  return units.map(([x, y, q]) => [x - mx, y - my, q]).sort((a, b) => a[1] - b[1] || a[0] - b[0] || a[2] - b[2]);
};
// Flip first, then r quarter turns clockwise.
export const shapeOf = (name, r = 0, f = 0) => {
  let u = cells(PIECES[name]);
  if (f) u = u.map(([x, y, q]) => [-x, y, [0, 3, 2, 1][q]]);
  for (let i = 0; i < r; i++) u = u.map(([x, y, q]) => [-y, x, (q + 1) % 4]);
  return norm(u);
};
const seen = new Map();
function orients(name, flip) {
  const key = name + flip;
  if (!seen.has(key)) {
    const all = new Map();
    for (const f of flip ? [0, 1] : [0]) for (let r = 0; r < 4; r++) {
      const u = shapeOf(name, r, f);
      if (!all.has(`${u}`)) all.set(`${u}`, u);
    }
    seen.set(key, [...all.values()]);
  }
  return seen.get(key);
}

// Grid pictures, five cells wide at most, with wheels and water drawn around them: [kind, x, y, size]
const G = (rows, deco, go) => ({ rows: rows.split(' '), deco, go });
const wheels = (y, ...xs) => xs.map(x => ['wheel', x, y]);
const GRIDS = {
  car: G('.a##. a###b #####', wheels(3, 1, 4), 'drive'),
  bus: G('####b ##### #####', wheels(3, 1, 4), 'drive'),
  train: G('##.## ##.## ####b', wheels(3, 0.7, 2.2, 4), 'drive'),
  rocket: G('.ab. .##. .##. a##b', [['flame', 2, 4]], 'lift'),
  boat: G('..b.. ..#b. ..##b d###c', [['wave', 2.5, 4]], 'sail'),
  crane: G('####b .#..# .#... ###..', wheels(4, 0.6, 2.4), 'cheer'),
  digger: G('##... ##.ab ####c', wheels(3, 0.6, 2, 3.4), 'drive'),
  house: G('.ab. a##b #### ####', [['sun', 4, 0]], 'cheer'),
  castle: G('#.#.# ##### ##### ##.##', [['flag', 2.5, 0]], 'cheer'),
  bird: G('..##b d###c .d#c.', [['eye', 3.6, 0.45]], 'fly'),
  fish: G('b.ab. ####b c.dc.', [['eye', 3.6, 1.4]], 'sail'),
  plane: G('b.b.. ##### ..c..', [['eye', 4.4, 1.5]], 'fly'),
  truck: G('###.. ###ab #####', wheels(3, 0.8, 2.3, 4.2), 'drive'),
};

const WIDTH = 5;
const id = (x, y, q) => (y * WIDTH + x) * 4 + q;
const at = u => [Math.floor(u / 4) % WIDTH, Math.floor(u / 20), u % 4];
// Every way to lay a shape so that it stays on free units.
function lay(shape, free, dx, dy) {
  const out = [];
  for (const [x, y, q] of shape) {
    const cx = x + dx, u = id(cx, y + dy, q);
    if (cx < 0 || cx >= WIDTH || !free.has(u)) return null;
    out.push(u);
  }
  return out;
}

// Exact cover: the lowest free unit must be covered by some piece still in hand. Returns placements or null.
export function solve(free, names, flip, rng, budget = { n: 40000 }) {
  if (!free.size) return [];
  if (--budget.n < 0) return null;
  let first = Infinity;
  for (const u of free) if (u < first) first = u;
  const [tx, ty, tq] = at(first);
  const tried = new Set();
  let order = names.map((name, i) => i).filter(i => names[i]);
  if (rng) order = shuffle(rng, order);
  for (const i of order) {
    if (tried.has(names[i])) continue;
    tried.add(names[i]);
    const all = orients(names[i], flip);
    for (const shape of rng ? shuffle(rng, all) : all) {
      for (const [x, y, q] of shape) {
        if (q !== tq) continue;
        const used = lay(shape, free, tx - x, ty - y);
        if (!used) continue;
        used.forEach(u => free.delete(u));
        const rest = solve(free, names.map((n, j) => (j === i ? null : n)), flip, rng, budget);
        used.forEach(u => free.add(u));
        if (rest) return [{ i, name: names[i], units: used }, ...rest];
      }
    }
  }
  return null;
}

const pictureUnits = pic => cells(GRIDS[pic].rows).map(([x, y, q]) => id(x, y, q));
const touching = (a, b) => a.some(u => {
  const [x, y, q] = at(u);
  const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][q];
  return b.some(v => {
    const [bx, by, bq] = at(v);
    return (bx === x && by === y && (bq - q + 4) % 2 === 1) || (bx === x + dx && by === y + dy && bq === (q + 2) % 4);
  });
});

// Can some of these pieces, no more than `most`, fill the gap? A spare must not make a big puzzle a tiny one.
export function shortcut(hole, names, flip, most) {
  const area = names.map(n => shapeOf(n).length);
  const from = (i, left, chosen) => {
    if (!left) return !!solve(new Set(hole), chosen, flip, null, { n: 4000 })?.length;
    if (i === names.length || left < 0 || chosen.length === most) return false;
    return from(i + 1, left - area[i], [...chosen, names[i]]) || from(i + 1, left, chosen);
  };
  return from(0, hole.length, []);
}

const missing = level => Math.min(7, level - 4);
// A bag with several of every kind, so a tiling can reuse one; the order decides which get used.
const BAG = ['square', 'square', 'domino', 'domino', 'line', 'corner', 'corner', 'ell', 'tee', 'wedge', 'wedge', 'wedge', 'wedge',
  'roof', 'roof', 'slant', 'slant', 'ramp', 'ramp', 'sail', 'sail'];
function makeGrid(level, rng) {
  const k = missing(level), flip = level >= 9 ? 1 : 0;
  for (;;) {
    const pic = one(rng, Object.keys(GRIDS));
    const bag = k >= 6 ? BAG.filter(n => !['ell', 'tee', 'sail', 'line'].includes(n)).concat('square', 'wedge', 'slant', 'domino') : BAG;
    const tiling = solve(new Set(pictureUnits(pic)), bag, flip, rng, { n: 600 });
    if (!tiling || tiling.length < k) continue;
    const gone = [one(rng, tiling)];
    while (gone.length < k) {
      const next = shuffle(rng, tiling).find(p => !gone.includes(p) && gone.some(g => touching(g.units, p.units)));
      if (!next) break;
      gone.push(next);
    }
    if (gone.length < k) continue;
    // A real composing gap: slants in it, and not a heap of little squares and triangles.
    if (!gone.some(p => ['wedge', 'roof', 'slant', 'ramp', 'sail'].includes(p.name))) continue;
    if (gone.filter(p => p.name === 'square').length > 1 || gone.filter(p => p.name === 'wedge').length > 2) continue;
    const spare = level >= 9 ? 2 : 1;
    const names = [...gone.map(p => p.name), ...shuffle(rng, Object.keys(PIECES)).slice(0, spare)];
    if (k > 2 && shortcut(gone.flatMap(p => p.units), names, flip, k - 2)) continue;
    const tray = shuffle(rng, names).map(p => ({ p, r: int(rng, 0, 3), f: flip ? int(rng, 0, 1) : 0 }));
    return {
      pic, k,
      fixed: tiling.filter(p => !gone.includes(p)).map(p => ({ p: p.name, u: [...p.units].sort((a, b) => a - b) })),
      hole: gone.flatMap(p => p.units).sort((a, b) => a - b),
      tray,
    };
  }
}

// ---- drawing ----
const CORNERS = [[[0, 0], [1, 0]], [[1, 0], [1, 1]], [[1, 1], [0, 1]], [[0, 1], [0, 0]]];
const tri = (x, y, q) => `M${x * 10 + 5} ${y * 10 + 5}L${CORNERS[q].map(([a, b]) => `${(x + a) * 10} ${(y + b) * 10}`).join('L')}Z`;
// A piece as one fill plus its true edges (those not shared with another unit of the same piece).
function blob(list, cls, edge) {
  const has = new Set(list.map(u => `${u}`));
  let fill = '', line = '';
  for (const [x, y, q] of list) {
    fill += tri(x, y, q);
    const [[ax, ay], [bx, by]] = CORNERS[q];
    const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][q];
    if (!has.has(`${[x + dx, y + dy, (q + 2) % 4]}`)) line += `M${(x + ax) * 10} ${(y + ay) * 10}L${(x + bx) * 10} ${(y + by) * 10}`;
    // the two slopes inside the cell: towards the next quarter round, each way
    for (const [n, cx, cy] of [[(q + 1) % 4, bx, by], [(q + 3) % 4, ax, ay]]) {
      if (!has.has(`${[x, y, n]}`)) line += `M${x * 10 + 5} ${y * 10 + 5}L${(x + cx) * 10} ${(y + cy) * 10}`;
    }
  }
  return `<path d="${fill}" class="f-${cls} s-${cls} fx-fill"/><path d="${line}" class="${edge}" fill="none"/>`;
}
const DECO = {
  wheel: () => '<circle r="5" class="f-ink"/><circle r="2" class="f-sand"/>',
  flame: () => '<path d="M-5 0H5L0 7Z" class="f-amber"/><path d="M-2.5 0h5L0 4Z" class="f-sun"/>',
  wave: () => '<path d="M-25 2q5-4 10 0t10 0t10 0t10 0t10 0" fill="none" class="s-blue" stroke-width="2.5" stroke-linecap="round"/>',
  sun: () => '<circle cx="5" cy="4" r="4" class="f-sun"/>',
  flag: () => '<path d="M0 8V-4" class="s-ink" stroke-width="1"/><path d="M0-4l7 3-7 3Z" class="f-red"/>',
  eye: () => '<circle r="2.6" class="f-foam"/><circle r="1.4" class="f-ink"/>',
};
const trayShape = (t, span) => {
  const u = shapeOf(t.p, t.r, t.f);
  const w = Math.max(...u.map(c => c[0])) + 1, hh = Math.max(...u.map(c => c[1])) + 1;
  return `<svg viewBox="${(w - span) * 5 - 1} ${(hh - span) * 5 - 1} ${span * 10 + 2} ${span * 10 + 2}">${blob(u, PIECE_COLOUR[t.p], 's-ink fx-ink')}</svg>`;
};

const WORDS = { drive: 'drives off', lift: 'blasts off', fly: 'flies off', sail: 'sails away', cheer: 'is as good as new' };
const spot = (x, y) => `${y < 0.34 ? 'top' : y < 0.67 ? 'middle' : 'bottom'} ${x < 0.34 ? 'left' : x < 0.67 ? 'centre' : 'right'}`;

function finish(ctx, root, el, pic, go) {
  ctx.guide(null);
  root.classList.add('won', `go-${go}`);
  ctx.tell(`Fixed! The ${pic} ${WORDS[go]}.`);
  ctx.audio[go === 'drive' ? 'horn' : go === 'cheer' ? 'win' : 'roll']?.();
  ctx.scope.after(1500, () => ctx.win(el));
}
const stageFor = (ctx, cls, ratio, scene, spaces, side) => {
  const box = h('div', { class: 'box', style: { '--ar': ratio } }, scene, ...spaces);
  const root = h('div', { class: `g g-fix ${cls}` }, h('div', { class: 'board' }, box), h('div', { class: 'side' }, side));
  ctx.stage.append(root);
  return { root, box };
};
const pick = (buttons, i) => buttons.forEach((b, j) => {
  b.classList.toggle('picked', i === j);
  b.setAttribute('aria-pressed', String(i === j));
});

function mountShapes(ctx, { pic, holes, tray, turn }) {
  const { scope, audio, level } = ctx;
  const parts = PICS[pic].parts;
  const span = Math.max(...tray.map(p => Math.max(p.w, p.h))) + 6;
  const pieces = tray.map(p => ({ ...p }));
  const filled = new Set(), used = new Set();
  let held = -1;

  const scene = h('span', { class: 'pic scene', 'aria-hidden': 'true' });
  const paint = () => {
    const ground = /sail|fly/.test(PICS[pic].go) ? '' : '<path d="M4 140H196" class="s-moss" stroke-width="4" stroke-linecap="round"/>';
    scene.innerHTML = frame(ground
      + parts.map((p, i) => {
        const gap = holes.includes(i) && !filled.has(i);
        return place(p, gap ? GAP : solid(p));
      }).join(''), 200, 150);
  };
  // Turned twins need telling apart by name, in the tray and on the picture.
  const way = p => level > 0 && SYM[p.s] > 1 ? `, turned ${(p.r % SYM[p.s]) * 90} degrees` : '';
  const spaces = holes.map(i => {
    const p = parts[i];
    const [w, hh] = p.r % 2 ? [p.h, p.w] : [p.w, p.h];
    return button(scope, {
      class: 'space', 'aria-label': `Empty ${NAMES[p.s]} space${way(p)}, ${spot(p.x / 200, p.y / 150)}`,
      style: { '--x': `${p.x / 2}%`, '--y': `${p.y / 1.5}%`, '--w': `${w / 2}%`, '--h': `${hh / 1.5}%` },
    }, el => tapSpace(i, el));
  });
  const slots = pieces.map((p, i) => button(scope, { class: 'piece', 'aria-pressed': 'false' }, el => choose(i, el)));
  const show = i => {
    const p = pieces[i];
    const big = pieces.some(o => o !== p && o.s === p.s && o.w < p.w) ? 'big ' : pieces.some(o => o.s === p.s && o.w > p.w) ? 'small ' : '';
    slots[i].setAttribute('aria-label', used.has(i) ? 'Used shape' : `${big}${NAMES[p.s]}${way(p)}`);
    slots[i].replaceChildren(...(used.has(i) ? [] : [draw(`<svg viewBox="${-span / 2} ${-span / 2} ${span} ${span}">${place(p, solid(p), 0, 0)}</svg>`)]));
  };
  const turner = turn && button(scope, { class: 'btn tool', 'aria-label': 'Turn the picked shape' }, el => {
    if (root.classList.contains('won')) return ctx.busy(el);
    if (held < 0) return ctx.tell('Pick a shape first, then turn it.');
    pieces[held].r = (pieces[held].r + 1) % 4;
    audio.tap();
    show(held);
  }, 'Turn ↻');
  const { root } = stageFor(ctx, 'whole', 4 / 3, scene, spaces, [turner, h('div', { class: 'tray' }, slots)]);
  root.classList.add(`n${tray.length}`);
  pieces.forEach((p, i) => show(i));
  paint();

  const open = () => holes.filter(i => !filled.has(i));
  const match = hole => pieces.findIndex((p, j) => !used.has(j) && fits(p, parts[hole], turn));

  function choose(i, el) {
    if (root.classList.contains('won') || used.has(i)) return ctx.busy(el);
    // The youngest only tap a shape: there is never a doubt where it goes.
    if (level === 0) {
      const hole = open().find(j => fits(pieces[i], parts[j], false));
      if (hole === undefined) return ctx.slip(el);
      return put(i, hole);
    }
    held = i;
    audio.tap();
    pick(slots, i);
    unpoint([...slots, ...spaces]);
    guide();
  }
  function tapSpace(hole, el) {
    if (root.classList.contains('won') || filled.has(hole)) return ctx.busy(el);
    if (held < 0) {
      const i = level === 0 ? match(hole) : -1;
      if (i >= 0) return put(i, hole);
      return ctx.tell('Pick a shape first, then its space.');
    }
    const p = pieces[held];
    if (fits(p, parts[hole], false)) return put(held, hole);
    ctx.slip(el);
    ctx.tell(turn && fits(p, parts[hole], true) ? 'Nearly! Give it a turn.' : 'That shape does not fit there.');
  }
  function put(i, hole) {
    const el = spaces[holes.indexOf(hole)];
    used.add(i);
    filled.add(hole);
    held = -1;
    pick(slots, -1);
    unpoint([...slots, ...spaces]);
    slots[i].setAttribute('aria-disabled', 'true');
    slots[i].classList.add('used');
    slots[i].setAttribute('tabindex', '-1');
    show(i);
    paint();
    // Focus moves on before this space goes away.
    const next = slots.find((b, j) => !used.has(j));
    if (open().length) next?.focus?.({ preventScroll: true });
    el.classList.add('filled');
    el.setAttribute('aria-disabled', 'true');
    el.setAttribute('tabindex', '-1');
    el.setAttribute('aria-label', `Filled ${NAMES[parts[hole].s]}`);
    ctx.good(el);
    if (!open().length) return finish(ctx, root, el, pic, PICS[pic].go);
    ctx.tell(level === 0 ? 'Yes! One more.' : 'It fits! Now the next one.');
    guide();
  }
  function guide() {
    ctx.guide(step => {
      const hole = held >= 0 ? open().find(j => fits(pieces[held], parts[j], turn)) ?? open()[0] : open()[0];
      const i = held >= 0 && fits(pieces[held], parts[hole], turn) ? held : match(hole);
      const space = spaces[holes.indexOf(hole)];
      unpoint([...slots, ...spaces]);
      if (step >= 3) {
        pieces[i].r = parts[hole].r;
        held = i;
        pick(slots, i);
        show(i);
        point(scope, step, slots[i], slots);
        point(scope, step, space);
        return { el: space, answer: true };
      }
      const target = held === i ? space : slots[i];
      point(scope, step, target, held === i ? spaces : slots);
      return target;
    });
  }
  ctx.tell(level === 0 ? `Tap a shape to fix the ${pic}.` : turn ? 'Pick a shape, turn it, then tap its space.' : `Fix the ${pic}! Pick a shape, then its space.`);
  guide();
}

function mountGrid(ctx, { pic, fixed, hole, tray }) {
  const { scope, audio, level } = ctx;
  const flips = level >= 9;
  const { deco, go } = GRIDS[pic];
  const units = pictureUnits(pic).map(at);
  const cols = Math.max(...units.map(u => u[0])) + 1, rows = Math.max(...units.map(u => u[1])) + 1;
  const W = cols * 10 + 6, H = rows * 10 + 13;
  const pieces = tray.map(t => ({ ...t }));
  const span = Math.max(2, ...pieces.map(t => Math.max(...shapeOf(t.p, t.r, t.f).map(c => Math.max(c[0], c[1]))) + 1));
  const laid = new Map(); // tray index -> units
  let held = -1, justLaid = -1;
  const free = () => {
    const f = new Set(hole);
    for (const list of laid.values()) list.forEach(u => f.delete(u));
    return f;
  };
  const scene = h('span', { class: 'pic scene', 'aria-hidden': 'true' });
  const paint = () => {
    const f = free();
    scene.innerHTML = frame(`<g transform="translate(3 6)">`
      + fixed.map(p => blob(p.u.map(at), PIECE_COLOUR[p.p], 's-ink fx-ink')).join('')
      + (f.size ? blob([...f].map(at), 'foam', 's-ink fx-gap') : '')
      + [...f].map(at).filter(([, , q]) => q === 0).map(([x, y]) => `<circle cx="${x * 10 + 5}" cy="${y * 10 + 5}" r=".8" class="f-stone"/>`).join('')
      + [...laid].map(([i, list]) => blob(list.map(at), PIECE_COLOUR[pieces[i].p], 's-ink fx-ink')).join('')
      + deco.map(([k, x, y]) => at2(DECO[k](), x * 10, y * 10 + (k === 'wheel' ? 2 : 0))).join('')
      + '</g>', W, H);
  };
  const where = [...new Set(hole.map(u => Math.floor(u / 4)))].sort((a, b) => a - b);
  const spaces = where.map(c => {
    const x = c % WIDTH, y = Math.floor(c / WIDTH);
    return button(scope, {
      class: 'space cell', style: { '--x': `${(x * 10 + 8) / W * 100}%`, '--y': `${(y * 10 + 11) / H * 100}%`, '--w': `${1000 / W}%`, '--h': `${1000 / H}%` },
    }, (el, e) => tapCell(c, el, e));
  });
  const label = () => {
    const f = free();
    spaces.forEach((b, n) => {
      const c = where[n];
      const names = [...laid].filter(([, l]) => l.some(u => Math.floor(u / 4) === c)).map(([i]) => PIECE_NAMES[pieces[i].p]);
      const gap = [...f].some(u => Math.floor(u / 4) === c);
      b.setAttribute('aria-label', `Row ${Math.floor(c / WIDTH) + 1}, column ${(c % WIDTH) + 1}: ${names.length ? `${names.join(' and ')}, press to take back${gap ? ' or to fill' : ''}` : 'empty'}`);
    });
  };
  const slots = pieces.map((p, i) => button(scope, { class: 'piece', 'aria-pressed': 'false' }, el => choose(i, el)));
  const show = i => {
    const t = pieces[i], gone = laid.has(i);
    slots[i].setAttribute('aria-label', gone ? `${PIECE_NAMES[t.p]}, in the picture` : `${PIECE_NAMES[t.p]}, turned ${t.r * 90} degrees${t.f ? ', flipped' : ''}`);
    slots[i].classList.toggle('used', gone);
    slots[i].setAttribute('aria-disabled', String(gone));
    slots[i].replaceChildren(...(gone ? [] : [draw(trayShape(t, span))]));
  };
  const change = (el, fn) => {
    if (root.classList.contains('won')) return ctx.busy(el);
    if (held < 0) return ctx.tell('Pick a piece first.');
    fn(pieces[held]);
    audio.tap();
    show(held);
  };
  const turner = button(scope, { class: 'btn tool', 'aria-label': 'Turn the picked piece' }, el => change(el, t => { t.r = (t.r + 1) % 4; }), 'Turn ↻');
  // Flipping mirrors what is seen, left to right.
  const flipper = flips && button(scope, { class: 'btn tool', 'aria-label': 'Flip the picked piece' }, el => change(el, t => { t.f ^= 1; t.r = (4 - t.r) % 4; }), 'Flip ⇆');
  const { root } = stageFor(ctx, 'grid', W / H, scene, spaces, [h('div', { class: 'tools' }, turner, flipper), h('div', { class: 'tray' }, slots)]);
  root.classList.add(`n${tray.length}`);
  pieces.forEach((p, i) => show(i));
  paint();
  label();

  function choose(i, el) {
    if (root.classList.contains('won') || laid.has(i)) return ctx.busy(el);
    held = i;
    audio.tap();
    pick(slots, i);
    unpoint([...slots, ...spaces]);
    guide();
  }
  function tapCell(c, el, e) {
    if (root.classList.contains('won')) return ctx.busy(el);
    const x = c % WIDTH, y = Math.floor(c / WIDTH);
    // Where in the square the finger landed; the keyboard has no such point.
    const r = e?.detail && el.getBoundingClientRect?.();
    const px = r ? x + (e.clientX - r.left) / r.width : null, py = r ? y + (e.clientY - r.top) / r.height : null;
    const dx = r ? px - x - 0.5 : 0, dy = r ? py - y - 0.5 : 0;
    const q = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
    const f = free();
    const under = [...laid].reverse().find(([, l]) => (r ? l.includes(id(x, y, q)) : l.some(u => Math.floor(u / 4) === c)));
    // The second half of a double tap must not lift the piece that just went in.
    if (under && under[0] === justLaid) return;
    if (under && (r || held < 0)) return take(under[0]);
    if (held >= 0) {
      const shape = shapeOf(pieces[held].p, pieces[held].r, pieces[held].f);
      const options = [];
      for (const [sx, sy] of shape) {
        const used = lay(shape, f, x - sx, y - sy);
        if (!used) continue;
        const mid = used.map(at).reduce((a, [ux, uy]) => [a[0] + (ux + 0.5) / used.length, a[1] + (uy + 0.5) / used.length], [0, 0]);
        // Keyboard: the piece's first square goes here; a tap: the piece lands nearest the finger.
        const first = x - sx + shape[0][0] === x && y - sy + shape[0][1] === y;
        const inCell = !r || used.includes(id(x, y, q));
        options.push({ used, score: r ? Math.hypot(mid[0] - px, mid[1] - py) + (inCell ? 0 : 9) : first ? 0 : 1 });
      }
      if (options.length) return put(held, options.sort((a, b) => a.score - b.score)[0].used, el);
    }
    if (under) return take(under[0]);
    if (held < 0) return ctx.tell('Pick a piece first, then tap a square.');
    ctx.slip(el);
    ctx.tell('It does not fit there. Move it or turn it.');
  }
  function put(i, list, el) {
    laid.set(i, list);
    justLaid = i;
    scope.after(400, () => { if (justLaid === i) justLaid = -1; });
    held = -1;
    pick(slots, -1);
    unpoint([...slots, ...spaces]);
    show(i);
    paint();
    label();
    ctx.good(el);
    if (!free().size) {
      spaces.forEach(b => { b.setAttribute('aria-disabled', 'true'); });
      el.focus?.({ preventScroll: true });
      return finish(ctx, root, el, pic, go);
    }
    slots.find((b, j) => !laid.has(j))?.focus?.({ preventScroll: true });
    ctx.tell('In it goes! Tap a piece in the picture to undo.');
    guide();
  }
  function take(i) {
    laid.delete(i);
    held = i;
    show(i);
    pick(slots, i);
    paint();
    label();
    audio.soft();
    slots[i].focus?.({ preventScroll: true });
    ctx.tell('Taken back. Try another way.');
    guide();
  }
  function guide() {
    ctx.guide(step => {
      unpoint([...slots, ...spaces]);
      const names = pieces.map((t, i) => (laid.has(i) ? null : t.p));
      const way = solve(free(), names, flips ? 1 : 0);
      if (!way?.length) {
        // No filling from here: point at the last piece laid, so it can come out.
        const last = [...laid.values()].pop();
        const el = last ? spaces[where.indexOf(Math.floor(last[0] / 4))] : spaces[0];
        ctx.tell('Try taking a piece back.');
        return point(scope, step, el, spaces);
      }
      const move = way.find(m => m.i === held) || way[0];
      const cell = spaces[where.indexOf(Math.floor(Math.min(...move.units) / 4))];
      if (step >= 3) {
        const t = pieces[move.i], want = `${norm(move.units.map(at))}`;
        for (const f of flips ? [0, 1] : [0]) for (let r = 0; r < 4; r++) if (`${shapeOf(t.p, r, f)}` === want) Object.assign(t, { r, f });
        held = move.i;
        pick(slots, held);
        show(held);
        point(scope, step, cell, spaces);
        return { el: cell, answer: true };
      }
      const target = held === move.i ? cell : slots[move.i];
      point(scope, step, target, held === move.i ? spaces : slots);
      return target;
    });
  }
  ctx.tell(`Fill the gap in the ${pic}. Pick a piece, tap a square.`);
  guide();
}

export default {
  id: 'fix',
  title: 'Fix It With Shapes',
  family: 'maths',
  place: 'Shape Workshop',
  skill: 'Finds the shape that fits each space, then turns and joins shapes to finish a picture.',
  tip: 'Look for circles, squares and triangles on cars in the street.',
  free: false,
  top: 10,
  voice: 'maths',
  paper: 'maths',
  close: 'Good as new! Look at those shapes.',
  ask: 'What shapes can you see in this room?',

  make(level, rng) {
    return fresh(`fix${level}`, () => (level < PLANS.length ? makeShapes(level, rng) : makeGrid(level, rng)));
  },

  verify(puzzle, level) {
    const fail = why => { throw new Error(`fix: ${why}`); };
    const { pic, tray } = puzzle;
    if (level < PLANS.length) {
      const plan = PLANS[level], { holes, turn } = puzzle, parts = PICS[pic]?.parts;
      if (!parts || turn !== !!plan.turn) fail('wrong picture');
      if (holes.length < plan.holes[0] || holes.length > plan.holes[1] || new Set(holes).size !== holes.length) fail('wrong spaces');
      if (tray.length !== (level === 0 ? 2 : holes.length + plan.spare)) fail('wrong tray');
      if (tray.some(p => !NAMES[p.s] || !(p.w > 0 && p.h > 0))) fail('unknown shape');
      // Fitting is "same shape, size and turn", so counting each off once is a full matching.
      const left = [...tray];
      for (const i of holes) {
        if (!parts[i] || parts[i].fix) fail('no such space');
        if (level === 0 && !BASIC.includes(parts[i].s)) fail('too hard for level 0');
        const at0 = left.findIndex(p => fits(p, parts[i], turn));
        if (at0 < 0) fail('a space has no shape');
        left.splice(at0, 1);
      }
      if (left.some(p => holes.some(i => fits(p, parts[i], turn)) && level === 0)) fail('two right answers');
      return true;
    }
    const { fixed, hole, k } = puzzle;
    if (!GRIDS[pic] || k !== missing(level)) fail('wrong picture');
    if (tray.length !== k + (level >= 9 ? 2 : 1) || tray.some(t => !PIECES[t.p])) fail('wrong tray');
    const all = [...hole, ...fixed.flatMap(p => p.u)].sort((a, b) => a - b);
    if (`${all}` !== `${pictureUnits(pic).sort((a, b) => a - b)}`) fail('gap and pieces do not make the picture');
    if (!hole.length || !solve(new Set(hole), tray.map(t => t.p), level >= 9 ? 1 : 0, null, { n: 200000 })) fail('cannot be filled');
    return true;
  },

  mount(ctx, puzzle) {
    (puzzle.hole ? mountGrid : mountShapes)(ctx, puzzle);
  },

  art: () => frame([[PICS.car.parts, 0]].flatMap(([parts]) => parts.map((p, i) => place(p, i === 2 ? GAP : solid(p)))).join(''), 200, 150),
  scene: () => sceneArt('A rocket, a house and a car made of shapes',
    ['rocket', 'house', 'car'].map((n, i) => at2(PICS[n].parts.map(p => place(p, solid(p))).join(''), 10 + i * 128, 128, 0.62)).join('')),
};
