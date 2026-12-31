// The Road Home.  Skill: turning pieces in the mind and planning a way through.
// Core loop: tap a road piece, it makes a quarter turn. Joined road lights up with a centre line.
// Ramp: a row of three -> bends -> junctions -> stops -> screwed-down pieces -> a river -> two cars
// -> stops in a set order -> bigger boards with mud to drive round.
import { h, draw, button, nudge, fit } from '../engine/dom.js';
import { int, shuffle } from '../engine/random.js';
import { art as frame, pipArt, palArt, sceneArt, at2, point, unpoint, fresh, PALS } from '../pals.js';
import { busy, nearTap } from './park.js';

// Openings are bits: top 1, right 2, bottom 4, left 8. A quarter turn clockwise shifts them.
export const turn = (m, n = 1) => ((m << (n & 3)) | (m >> (4 - (n & 3)))) & 15;
const SIDES = [1, 2, 4, 8];
const DX = { 1: 0, 2: 1, 4: 0, 8: -1 };
const DY = { 1: -1, 2: 0, 4: 1, 8: 0 };
const back = s => turn(s, 2);
const I = 5, L = 3, T = 7, X = 15;
const shapeOf = m => (m === X ? X : [I, L, T].find(b => [0, 1, 2, 3].some(n => turn(b, n) === m)));
const count = m => SIDES.filter(s => m & s).length;
const mirror = m => (m & 5) | (m & 2 ? 8 : 0) | (m & 8 ? 2 : 0);

// w, h, cars, turned-wrong pieces, stops, screwed pieces, river, junctions; from 11 the stops are in order,
// with mud patches and the fewest taps any answer can take.
const PLAN = [
  { w: 3, h: 1, wrong: 1 },
  { w: 3, h: 1, wrong: 2 },
  { w: 3, h: 2, wrong: 2, min: 4 },
  { w: 3, h: 3, wrong: 3, min: 4 },
  { w: 4, h: 3, wrong: 4, min: 6 },
  { w: 4, h: 4, wrong: 6, min: 7, junctions: 1 },
  { w: 4, h: 4, wrong: 7, min: 8, stops: 1, junctions: 1 },
  { w: 5, h: 4, wrong: 8, min: 9, stops: 1, fixed: 2, junctions: 1 },
  { w: 5, h: 5, wrong: 10, min: 9, stops: 1, fixed: 2, river: 2, junctions: 1 },
  { w: 5, h: 5, wrong: 12, min: 11, stops: 2, fixed: 3, river: 2, junctions: 2 },
  { w: 5, h: 5, wrong: 12, min: 6, cars: 2, fixed: 2 },
  { w: 5, h: 5, wrong: 14, min: 11, stops: 2, fixed: 3, river: 2, junctions: 2, order: true, taps: 15 },
  { w: 5, h: 6, wrong: 16, min: 13, stops: 2, fixed: 3, river: 2, junctions: 2, order: true, mud: 1, taps: 18 },
  { w: 5, h: 6, wrong: 18, min: 14, stops: 3, fixed: 3, river: 2, junctions: 2, order: true, mud: 1, taps: 21 },
  { w: 5, h: 6, wrong: 20, min: 16, stops: 3, fixed: 3, river: 2, junctions: 2, order: true, mud: 2, taps: 24 },
  { w: 5, h: 6, wrong: 21, min: 18, stops: 3, fixed: 3, river: 2, junctions: 2, order: true, mud: 2, taps: 27 },
  { w: 5, h: 6, wrong: 22, min: 19, stops: 3, fixed: 3, river: 2, junctions: 2, order: true, mud: 3, taps: 30 },
];
export const planFor = level => PLAN[Math.min(PLAN.length - 1, level)];
const STOPS = ['pump', 'shop', 'friend'];
const STOP_NAME = { pump: 'petrol pump', shop: 'shop', friend: 'friend waiting' };

const next = (p, i, s) => {
  const x = (i % p.w) + DX[s], y = Math.floor(i / p.w) + DY[s];
  return x < 0 || y < 0 || x >= p.w || y >= p.h ? -1 : y * p.w + x;
};
// Where each car starts and ends: the cell, and the side of it that faces off the board.
export const ends = p => p.cars.map(c => {
  const [a, b] = p.flip ? [p.w - 1, 0] : [0, p.w - 1];
  return { from: c.from * p.w + a, in: p.flip ? 2 : 8, to: c.to * p.w + b, out: p.flip ? 8 : 2 };
});

// The road joined to one car: cell -> the cell it was reached from.
export function joined(p, tiles, end) {
  const seen = new Map();
  if (!(tiles[end.from] & end.in)) return seen;
  seen.set(end.from, -1);
  for (const i of seen.keys()) {
    for (const s of SIDES) {
      const j = tiles[i] & s ? next(p, i, s) : -1;
      if (j >= 0 && !seen.has(j) && tiles[j] & back(s)) seen.set(j, i);
    }
  }
  return seen;
}
const degree = (p, tiles, i, end) => SIDES.filter(s => {
  if (!(tiles[i] & s)) return false;
  if ((i === end.from && s === end.in) || (i === end.to && s === end.out)) return true;
  const j = next(p, i, s);
  return j >= 0 && tiles[j] & back(s);
}).length;

// Any arrangement that does the job counts: each car reaches its own house (and only its own),
// and the road goes in and out of every stop.
export function solved(p, tiles) {
  if (p.ordered) return !!trail(p, tiles, { still: true }).path;
  const all = ends(p);
  return all.every((end, c) => {
    const road = joined(p, tiles, end);
    if (!road.has(end.to) || !(tiles[end.to] & end.out)) return false;
    if (all.some((o, k) => k !== c && (road.has(o.from) || road.has(o.to)))) return false;
    return c > 0 || p.stops.every(s => road.has(s.at) && degree(p, tiles, s.at, end) > 1);
  });
}

// The cells Pip drives over, calling at each stop on the way.
export function route(p, tiles, c) {
  if (p.ordered) return trail(p, tiles, { still: true }).path.map(([i]) => i);
  const end = ends(p)[c];
  const walk = (a, b) => {
    const road = joined(p, tiles, { from: b, in: tiles[b] });
    const path = [a];
    while (path.at(-1) !== b) path.push(road.get(path.at(-1)));
    return path;
  };
  const marks = [end.from, ...(c ? [] : p.stops.map(s => s.at)), end.to];
  return marks.slice(1).flatMap((b, k) => walk(marks[k], b).slice(k ? 1 : 0));
}

// Search the turns for a way home: a path per car that never reuses a cell, so two cars stay apart.
// Returns [[cell, sides needed], ...] per car, or null. Turns already right are tried first.
export function solve(p, tiles = p.tiles) {
  if (p.ordered) {
    const { path } = trail(p, tiles);
    return path && [path];
  }
  const all = ends(p);
  const used = new Set(), paths = all.map(() => []);
  let budget = 200000;
  const options = i => (p.fixed.includes(i) ? [tiles[i]] : [0, 1, 2, 3].map(n => turn(tiles[i], n)));
  const open = (start, goals) => {
    const seen = new Set([start]);
    for (const i of seen) for (const s of SIDES) {
      const j = next(p, i, s);
      if (j >= 0 && tiles[j] && !used.has(j)) seen.add(j);
    }
    return goals.every(g => seen.has(g));
  };
  const step = (c, i, from) => {
    if (--budget < 0 || i < 0 || used.has(i) || !tiles[i]) return false;
    const end = all[c], mine = options(i).filter(m => m & from);
    if (!mine.length) return false;
    used.add(i);
    const goals = [end.to, ...(c ? [] : p.stops.map(s => s.at))].filter(g => !used.has(g));
    if (i === end.to || open(i, goals)) {
      const outs = SIDES.filter(s => s !== from && mine.some(m => m & s))
        .sort((a, b) => Number(!(tiles[i] & a)) - Number(!(tiles[i] & b)));
      for (const s of outs) {
        paths[c].push([i, from | s]);
        if (i === end.to) {
          if (s === end.out && !goals.length && (c + 1 === all.length || step(c + 1, all[c + 1].from, all[c + 1].in))) return true;
        } else if (step(c, next(p, i, s), back(s))) return true;
        paths[c].pop();
      }
    }
    used.delete(i);
    return false;
  };
  return step(0, all[0].from, all[0].in) ? paths : null;
}

// Stops in order: one unbroken way that meets them in turn and keeps out of the mud.
// still: only the pieces as they lie now. cap: only ways that take that many taps or fewer.
// path is [[cell, sides needed], ...], reached the most stops any try got to, sure false when it gave up.
export function trail(p, tiles = p.tiles, { still = false, cap = Infinity, budget = 200000 } = {}) {
  const [end] = ends(p), stops = p.stops.map(s => s.at), used = new Set(), path = [];
  let reached = 0, left = budget;
  const open = (start, k) => {
    const seen = new Set([start]);
    for (const i of seen) for (const s of SIDES) {
      const j = next(p, i, s);
      if (j >= 0 && tiles[j] && !used.has(j)) seen.add(j);
    }
    return seen.has(end.to) && stops.slice(k).every(g => seen.has(g));
  };
  const taps = (i, need) => {
    for (let n = 0; n < (still || p.fixed.includes(i) ? 1 : 4); n++) if ((turn(tiles[i], n) & need) === need) return n;
    return Infinity;
  };
  const step = (i, from, k, spent) => {
    if (--left < 0 || i < 0 || used.has(i) || !tiles[i] || (still && !(tiles[i] & from))) return false;
    const stop = stops.indexOf(i);
    if (stop >= 0 && stop !== k) return false;
    const got = stop >= 0 ? k + 1 : k;
    used.add(i);
    if (i === end.to || still || open(i, got)) {
      reached = Math.max(reached, got);
      const tries = SIDES.filter(s => s !== from).map(s => [s, taps(i, from | s)])
        .filter(([, n]) => spent + n <= cap && n < 4).sort((a, b) => a[1] - b[1]);
      for (const [s, n] of tries) {
        path.push([i, from | s]);
        if (i === end.to) {
          if (s === end.out && got === stops.length) return true;
        } else if (step(next(p, i, s), back(s), got, spent + n)) return true;
        path.pop();
      }
    }
    used.delete(i);
    return false;
  };
  const found = step(end.from, end.in, 0, 0);
  return { path: found ? path : null, reached, sure: found || left >= 0 };
}
// No answer takes fewer taps than the level asks for.
const deep = (p, plan) => {
  const short = trail(p, p.tiles, { cap: plan.taps - 1 });
  return short.sure && !short.path;
};

// A random wandering way from the left edge to the right edge.
function wander(rng, p, y0, y1, taken, min) {
  const goal = y1 * p.w + p.w - 1;
  const path = [], seen = new Set(taken);
  let budget = 900;
  const go = i => {
    if (--budget < 0 || seen.has(i)) return false;
    path.push(i);
    seen.add(i);
    if (i === goal) { if (path.length >= min) return true; }
    else for (const s of shuffle(rng, SIDES)) {
      const j = next(p, i, s);
      if (j >= 0 && go(j)) return true;
    }
    path.pop();
    seen.delete(i);
    return false;
  };
  return go(y0 * p.w) ? path : null;
}

function compose(rng, level) {
  const plan = planFor(level);
  const { w, h: tall, cars = 1 } = plan;
  const p = { w, h: tall, flip: int(rng, 0, 1) === 1, pal: PALS[int(rng, 0, PALS.length - 1)], tiles: [], fixed: [], bridge: [], water: [], stops: [], cars: [] };
  if (plan.order) Object.assign(p, { ordered: true, mud: [] });
  if (plan.river) {
    const col = int(rng, 1, w - 2);
    const spans = shuffle(rng, [...Array(tall).keys()]).slice(0, plan.river);
    for (let y = 0; y < tall; y++) (spans.includes(y) ? p.bridge : p.water).push(y * w + col);
  }
  const taken = new Set(p.water), paths = [];
  const rows = shuffle(rng, [...Array(tall).keys()]);
  const froms = rows.slice(0, cars).sort();
  const tos = shuffle(rng, [...Array(tall).keys()]).slice(0, cars).sort();
  for (let c = 0; c < cars; c++) {
    const path = wander(rng, p, froms[c], tos[c], taken, plan.min ?? w);
    if (!path) return null;
    paths.push(path);
    path.forEach(i => taken.add(i));
    p.cars.push({ from: froms[c], to: tos[c] });
  }
  // Each piece on the way, as it must lie.
  const right = new Map();
  paths.forEach(path => path.forEach((i, k) => {
    const side = j => SIDES.find(s => next(p, i, s) === j);
    const a = k ? side(path[k - 1]) : 8;
    const b = k < path.length - 1 ? side(path[k + 1]) : 2;
    right.set(i, a | b);
  }));
  const anyTurn = m => turn(m, int(rng, 0, 3));
  const kinds = [I, L, L, ...(plan.junctions ? [T] : []), ...(plan.junctions > 1 ? [X] : [])];
  for (let i = 0; i < w * tall; i++) p.tiles.push(p.water.includes(i) ? 0 : right.get(i) ?? anyTurn(p.bridge.includes(i) ? I : kinds[int(rng, 0, kinds.length - 1)]));
  const path0 = paths[0];
  // A few pieces on the way are junctions, with an arm to spare.
  for (const i of shuffle(rng, path0.filter(k => !p.bridge.includes(k))).slice(0, plan.junctions ?? 0)) {
    const m = p.tiles[i];
    p.tiles[i] = m | shuffle(rng, SIDES.filter(s => !(m & s)))[0];
    right.set(i, p.tiles[i]);
  }
  if (plan.stops) {
    const spots = shuffle(rng, path0.slice(1, -1).filter(i => !p.bridge.includes(i))).slice(0, plan.stops);
    if (plan.order) spots.sort((a, b) => path0.indexOf(a) - path0.indexOf(b));
    if (spots.length < plan.stops) return null;
    const names = shuffle(rng, STOPS);
    p.stops = spots.map((at, k) => ({ at, kind: names[k] }));
  }
  if (plan.mud) {
    // Mud goes beside the way, where a short cut looks tempting.
    const beside = shuffle(rng, [...Array(w * tall).keys()].filter(i => !right.has(i) && !p.water.includes(i) && SIDES.some(s => right.has(next(p, i, s)))));
    if (beside.length < plan.mud) return null;
    p.mud = beside.slice(0, plan.mud);
  }
  const free = shuffle(rng, [...right.keys()].filter(i => !p.bridge.includes(i) && !p.stops.some(s => s.at === i)));
  p.fixed = free.slice(0, plan.fixed ?? 0).sort((a, b) => a - b);
  const loose = shuffle(rng, [...right.keys()].filter(i => !p.fixed.includes(i) && right.get(i) !== X));
  for (const i of loose.slice(0, plan.wrong)) p.tiles[i] = turn(p.tiles[i], p.tiles[i] === I || p.tiles[i] === 10 ? 1 : int(rng, 1, 3));
  if (p.flip) {
    const at = i => i - (i % w) + (w - 1 - (i % w));
    const tiles = p.tiles.slice();
    tiles.forEach((m, i) => { p.tiles[at(i)] = mirror(m); });
    for (const k of ['fixed', 'bridge', 'water', ...(p.mud ? ['mud'] : [])]) p[k] = p[k].map(at).sort((a, b) => a - b);
    p.stops = p.stops.map(s => ({ ...s, at: at(s.at) }));
  }
  p.mud?.forEach(i => { p.tiles[i] = 0; });
  return solved(p, p.tiles) ? null : p;
}

// ---- the drive ----
export const HALF_CAR = 0.32; // half a car's length, in cells
// The way one car drives, in cell units from the board's top left corner: [{ x, y, deg }, ...].
// It starts on its drive in the gutter, follows each piece's own curve and pulls up nose to the door.
export function drivePath(p, way, c, gutter) {
  const end = ends(p)[c], out = [];
  const heading = p.flip ? -1 : 1;
  const mid = (i, s) => [(i % p.w) + 0.5 + DX[s] / 2, Math.floor(i / p.w) + 0.5 + DY[s] / 2];
  const bez = (a, b, q, d, n = 12) => {
    for (let k = 1; k <= n; k++) {
      const t = k / n, u = 1 - t;
      out.push([0, 1].map(j => u * u * u * a[j] + 3 * u * u * t * b[j] + 3 * u * t * t * q[j] + t * t * t * d[j]));
    }
  };
  const straight = (a, d) => bez(a, [0, 1].map(j => a[j] + (d[j] - a[j]) / 3), [0, 1].map(j => a[j] + (d[j] - a[j]) * 2 / 3), d, 8);
  out.push([p.flip ? p.w + gutter / 2 : -gutter / 2, p.cars[c].from + 0.5]);
  straight(out[0], mid(way[0], end.in));
  way.forEach((i, k) => {
    const side = j => SIDES.find(s => next(p, i, s) === j);
    const a = k ? side(way[k - 1]) : end.in, last = k === way.length - 1, b = last ? end.out : side(way[k + 1]);
    const from = mid(i, a), centre = [(i % p.w) + 0.5, Math.floor(i / p.w) + 0.5];
    // A point `along` cells from the centre towards a side, and `over` cells to the right of that line.
    const to = (s, along, over = 0) => [centre[0] + DX[s] * along - DY[s] * over, centre[1] + DY[s] * along + DX[s] * over];
    if (last) {
      const stop = to(b, 0.5 - HALF_CAR);
      bez(from, to(a, 0.2), to(b, 0.35 - HALF_CAR), stop, 20);
    } else if (a === b) {
      // A dead end such as a stop: drive in, loop round and drive out again.
      const R = 0.13, K = R * 4 / 3;
      bez(from, to(a, 0.25), to(a, 0.2, R), to(a, 0, R));
      bez(to(a, 0, R), to(a, -K, R), to(a, -K, -R), to(a, 0, -R));
      bez(to(a, 0, -R), to(a, 0.2, -R), to(a, 0.25), from);
    } else {
      // The same curve the piece is painted with: through the centre.
      const q = mid(i, b);
      bez(from, [0, 1].map(j => from[j] + (centre[j] - from[j]) * 2 / 3), [0, 1].map(j => q[j] + (centre[j] - q[j]) * 2 / 3), q);
    }
  });
  let deg = heading > 0 ? 0 : 180;
  return out.map(([x, y], k) => {
    const a = out[Math.max(0, k - 1)], b = out[Math.min(out.length - 1, k + 1)];
    if (k && k < out.length - 1 && Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-6) {
      const want = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
      deg += ((want - deg) % 360 + 540) % 360 - 180; // the short way round
    } else if (k === out.length - 1) deg = Math.round(deg / 90) * 90;
    return { x, y, deg };
  });
}
// Keyframes for a car element one cell square that rests where the path starts.
export function driveFrames(path) {
  const far = [0];
  for (let k = 1; k < path.length; k++) far.push(far[k - 1] + Math.hypot(path[k].x - path[k - 1].x, path[k].y - path[k - 1].y));
  const total = far.at(-1), n2 = v => Math.round(v * 100) / 100;
  return {
    length: total,
    frames: path.map((s, k) => ({ offset: k === path.length - 1 ? 1 : far[k] / total,
      transform: `translate(${n2((s.x - path[0].x) * 100)}%, ${n2((s.y - path[0].y) * 100)}%) rotate(${n2(s.deg)}deg)` })),
  };
}

// ---- drawing ----
const ROAD = {
  [I]: 'M50 0V100',
  [L]: 'M50 0Q50 50 100 50',
  [T]: 'M50 0V100M50 50H100',
  [X]: 'M50 0V100M0 50H100',
};
const line = (d, cls, width, extra = '') => `<path d="${d}" class="${cls}" fill="none" stroke-width="${width}"${extra}/>`;
const SCREWS = [[13, 13], [87, 13], [13, 87], [87, 87]].map(([x, y]) =>
  `<circle cx="${x}" cy="${y}" r="8" class="f-stone s-ink" stroke-width="2.5"/>` + line(`M${x - 4} ${y - 4}l8 8M${x + 4} ${y - 4}l-8 8`, 's-ink', 2.5)).join('');
const PLANKS = '<rect x="20" width="60" height="100" class="f-wood"/>' + line('M22 0V100M78 0V100', 's-ink', 4)
  + line('M22 17H78M22 50H78M22 83H78', 's-sand', 4);
const MUD = '<rect class="f-sand" width="100" height="100" rx="12"/>'
  + '<path class="f-wood s-ink" stroke-width="4" d="M12 56C4 38 24 30 36 34C38 14 66 12 68 32C86 26 98 48 86 60C96 80 70 94 56 82C42 96 16 88 22 72C14 70 12 64 12 56Z"/>'
  + '<path class="s-ink" fill="none" stroke-width="4" stroke-linecap="round" opacity=".5" d="M30 52q8-7 16 0t16 0M38 68q8-7 16 0t16 0"/>'
  + '<g class="f-wood"><circle cx="86" cy="18" r="6"/><circle cx="16" cy="18" r="4"/><circle cx="88" cy="90" r="4"/></g>';
const WAVES = line('M12 28q10-9 20 0t20 0M46 66q10-9 20 0t20 0', 's-sea', 6, ' stroke-linecap="round"');
const HEART = 'M0 9C-15-1-9-13 0-5 9-13 15-1 0 9Z';
const STAR = 'M0-11 3-4 11-3.5 5 2 7 10 0 5.5-7 10-5 2-11-3.5-3-4Z';
const badge = (c, x, y, s = 1) => `<path d="${c ? HEART : STAR}" transform="translate(${x} ${y}) scale(${s})" class="${c ? 'f-pink' : 'f-sun'} s-ink" stroke-width="2"/>`;
// Home, marked with the same sign as its car: Pip's star, or the van's heart.
const house = c => `<path d="M16 48H84V94H16Z" class="f-sand s-ink" stroke-width="4"/>`
  + `<path d="M6 52 50 12 94 52Z" class="${c ? 'f-sea' : 'f-red'} s-ink" stroke-width="4" stroke-linejoin="round"/>`
  + '<rect x="39" y="62" width="22" height="32" rx="10" class="f-wood s-ink" stroke-width="3"/>'
  + '<rect x="42" y="65" width="16" height="28" rx="7" class="lamp f-sun"/>' + badge(c, 50, 40, 1.1);
// The short drive across the gutter, so no car ever stands or travels off the road. w: gutter width in cells.
const lane = (w, leading) => {
  const d = leading ? `M14 50H${w * 100}` : `M0 50H${w * 30}`;
  return `<svg class="art" viewBox="0 0 ${w * 100} 100" aria-hidden="true" focusable="false">`
    + line(d, 's-ink', 44, ' stroke-linecap="round"') + line(d, 'tar', 36, ' stroke-linecap="round"') + line(d, 'mid', 5) + '</svg>';
};
// Both cars are seen from above, nose to the right, so they can turn with the road.
// Pip: red, with the leaf spoiler at the back and a star on the roof. The van: blue, boxier, with a heart.
const WHEELS = [[24, 23], [62, 23], [24, 68], [62, 68]].map(([x, y]) => `<rect x="${x}" y="${y}" width="15" height="9" rx="4" class="f-ink"/>`).join('');
const LAMPS = '<circle cx="78" cy="35" r="3.5" class="f-sun"/><circle cx="78" cy="65" r="3.5" class="f-sun"/>';
const PIP = WHEELS
  + '<rect x="18" y="28" width="64" height="44" rx="19" class="f-red s-ink" stroke-width="3.5"/>'
  + '<path d="M58 35Q69 38 69 50T58 65Q62 50 58 35Z" class="f-sky s-ink" stroke-width="2.5" stroke-linejoin="round"/>'
  + '<rect x="33" y="34" width="24" height="32" rx="9" class="f-sand s-ink" stroke-width="2.5"/>' + badge(0, 45, 50, 0.9)
  + '<path d="M17 30Q31 36 30 50T17 70Q22 60 22 50T17 30Z" class="f-leaf s-ink" stroke-width="2.5" stroke-linejoin="round"/>' + LAMPS;
const VAN = WHEELS
  + '<rect x="18" y="27" width="64" height="46" rx="10" class="f-sea s-ink" stroke-width="3.5"/>'
  + '<rect x="64" y="33" width="9" height="34" rx="3" class="f-sky s-ink" stroke-width="2.5"/>'
  + '<rect x="24" y="33" width="35" height="34" rx="5" class="f-sky"/>' + badge(1, 42, 51, 1) + LAMPS;
const carArt = c => frame(c ? VAN : PIP, 100, 100);
const PUMP = '<rect x="28" y="20" width="34" height="62" rx="7" class="f-red s-ink" stroke-width="5"/><rect x="35" y="28" width="20" height="17" rx="3" class="f-foam"/>'
  + line('M62 38q18 2 14 24t-4 14', 's-ink', 6) + line('M20 84H70', 's-ink', 8);
const SHOP = '<rect x="18" y="42" width="64" height="42" class="f-sand s-ink" stroke-width="5"/>'
  + '<path d="M14 20H86l4 22q-9 10-19 0-10 10-21 0-10 10-21 0-10 10-19 0Z" class="f-leaf s-ink" stroke-width="4"/>'
  + '<rect x="40" y="58" width="20" height="26" class="f-wood"/>';
const stopArt = (kind, pal) => frame('<circle cx="50" cy="50" r="47" class="f-foam s-ink" stroke-width="5"/>'
  + (kind === 'friend' ? at2(palArt(pal), 17, 10, 0.67) : kind === 'pump' ? PUMP : SHOP), 100, 100);
function tileArt(m, { fixed, bridge }) {
  const shape = shapeOf(m);
  const base = [0, 1, 2, 3].find(n => turn(shape, n) === m);
  const d = ROAD[shape];
  return {
    base,
    under: frame('<rect x="1" y="1" width="98" height="98" rx="9" class="ground s-ink" stroke-width="2"/>' + (bridge ? WAVES : ''), 100, 100, 'under'),
    road: frame((bridge ? PLANKS : '') + line(d, 's-ink', 44) + line(d, 'tar', 36) + line(d, 'mid', 5), 100, 100, 'road'),
    over: fixed ? frame(SCREWS, 100, 100, 'screws') : null,
  };
}
const openWords = m => SIDES.map((s, k) => (m & s ? ['top', 'right', 'bottom', 'left'][k] : '')).filter(Boolean).join(' and ');
const NAMES = { [I]: 'Straight road', [L]: 'Bend', [T]: 'Three-way road', [X]: 'Crossroads' };

// The first thing said on a board: what to tap and what winning is, in 60 characters or fewer.
export function goalLine(p, level, first = false) {
  if (p.ordered) {
    if (level === 11) return 'Tap roads. Visit stop 1, then stop 2, then home.';
    if (level === 12) return 'Tap roads round the mud. Go 1, 2, then home.';
    return level === 13 ? 'Tap roads. Now three stops: 1, 2, 3, then home.' : `Tap roads. Go ${p.stops.length === 3 ? '1, 2, 3' : '1, 2'}, round the mud, then home.`;
  }
  if (p.cars.length > 1) return 'Tap roads to get both cars home. Keep them apart.';
  const names = p.stops.map(s => (s.kind === 'friend' ? 'your friend' : `the ${s.kind === 'pump' ? 'pump' : 'shop'}`));
  if (names.length) return `Tap roads. Go by ${names.join(' and ')}, then home.`;
  if (p.water.length) return 'Tap roads to turn. Cross the bridge to get home.';
  return first || level < 2 ? 'Tap the road to turn it. Get Pip home!' : 'Tap the roads to turn them. Get Pip home.';
}

export default {
  id: 'road',
  title: 'The Road Home',
  family: 'cars',
  place: 'Winding Road',
  skill: 'Turns pieces of road until they join up into one way home. Later, plans longer roads with stops on the way.',
  tip: 'Build a road from paper strips, then drive a toy car along it.',
  free: false,
  top: 16,
  voice: 'cars',
  paper: 'cars',
  close: 'The road is whole again. Home we go!',
  ask: 'Which way do we go to get to the shop?',

  make(level, rng) {
    return fresh(`road${level}`, () => {
      const plan = planFor(level);
      for (let i = 0; i < 2000; i++) {
        const p = compose(rng, level);
        if (p && (!plan.taps || deep(p, plan))) return p;
      }
      throw new Error('road: could not lay a road');
    });
  },

  verify(p, level) {
    const plan = planFor(level);
    const fail = why => { throw new Error(`road: ${why}`); };
    if (p.w !== plan.w || p.h !== plan.h || p.tiles?.length !== p.w * p.h) fail('wrong size');
    if (p.cars?.length !== (plan.cars ?? 1) || p.cars.some(c => !(c.from >= 0 && c.from < p.h && c.to >= 0 && c.to < p.h))) fail('wrong cars');
    if (p.tiles.some((m, i) => (p.water.includes(i) || p.mud?.includes(i) ? m !== 0 : !shapeOf(m)))) fail('wrong tile');
    if ((p.mud?.length ?? 0) !== (plan.mud ?? 0) || !!p.ordered !== !!plan.order) fail('wrong mud');
    if (p.water.length + p.bridge.length !== (plan.river ? p.h : 0)) fail('wrong river');
    if (p.stops.length !== (plan.stops ?? 0) || p.stops.some(s => !STOPS.includes(s.kind) || !p.tiles[s.at])) fail('wrong stops');
    if (p.fixed.length !== (plan.fixed ?? 0)) fail('wrong screws');
    if (!PALS.includes(p.pal)) fail('wrong friend');
    if (solved(p, p.tiles)) fail('already solved');
    if (!solve(p)) fail('no way home');
    if (plan.taps && !deep(p, plan)) fail('too easy');
    return true;
  },

  mount(ctx, p) {
    const { scope, audio } = ctx;
    const tiles = p.tiles.slice();
    const all = ends(p);
    const two = all.length > 1;
    const gutter = p.w > 3 ? 0.7 : 0.52;
    const spot = (x, y) => ({ 'grid-column': x, 'grid-row': y });
    const cells = [], pics = [], turns = [];
    let phase = 'play', stale = 0, stuck = 0, best = 0, finish = () => {};

    const board = h('div', { class: 'board', style: { '--n': p.w, '--m': p.h, '--g': gutter } });
    for (let i = 0; i < p.w * p.h; i++) {
      const x = i % p.w, y = Math.floor(i / p.w);
      if (p.mud?.includes(i)) {
        board.append(h('div', { class: 'mud', role: 'img', 'aria-label': `Mud, row ${y + 1} column ${x + 1}`, style: spot(x + 2, y + 1) }, draw(frame(MUD, 100, 100))));
        continue;
      }
      if (!tiles[i]) {
        board.append(h('div', { class: 'water', role: 'img', 'aria-label': `River, row ${y + 1} column ${x + 1}`, style: spot(x + 2, y + 1) }, draw(frame(WAVES, 100, 100))));
        continue;
      }
      const fixed = p.fixed.includes(i), bridge = p.bridge.includes(i);
      const a = tileArt(tiles[i], { fixed, bridge });
      const stop = p.stops.find(s => s.at === i);
      const road = draw(a.road, 'turner');
      road.style.setProperty('--turn', a.base);
      turns[i] = a.base;
      const el = button(scope, { class: `piece${fixed ? ' fixed' : ''}${bridge ? ' bridge' : ''}`, style: spot(x + 2, y + 1), 'aria-disabled': fixed ? 'true' : null }, () => tap(i),
        draw(a.under), road, a.over && draw(a.over), stop && draw(stopArt(stop.kind, p.pal), `stop ${stop.kind}`),
        stop && p.ordered && h('b', { class: 'turnno', 'aria-hidden': 'true' }, String(p.stops.indexOf(stop) + 1)));
      scope.on(el, 'keydown', e => {
        const s = { ArrowUp: 1, ArrowRight: 2, ArrowDown: 4, ArrowLeft: 8 }[e.key];
        if (!s) return;
        e.preventDefault();
        for (let j = next(p, i, s); j >= 0; j = next(p, j, s)) if (cells[j]) return cells[j].focus();
      });
      cells[i] = el;
      pics[i] = road;
      board.append(el);
    }
    const lanes = [];
    const cars = all.map((end, c) => {
      const west = p.flip ? p.w + 2 : 1, east = p.flip ? 1 : p.w + 2;
      const from = p.cars[c].from, to = p.cars[c].to;
      const drive = (col, row, leading) => {
        const el = h('div', { class: `lane${p.flip === leading ? ' back' : ''}`, 'aria-hidden': 'true', style: spot(col, row + 1) }, draw(lane(gutter, leading)));
        board.append(el);
        return el;
      };
      lanes[c] = [drive(west, from, true), drive(east, to, false)];
      board.append(h('div', { class: 'home', role: 'img', 'aria-label': c ? 'Home of the blue van, with a heart' : 'Home of Pip, with a star', style: spot(east, to + 1) }, draw(frame(house(c), 100, 100))));
      const car = h('div', { class: 'car', role: 'img', 'aria-label': c ? 'Blue van waiting' : 'Pip waiting' }, draw(carArt(c)));
      car.style.setProperty('--x', p.flip ? p.w + gutter * 1.5 - 0.5 : gutter / 2 - 0.5);
      car.style.setProperty('--y', from);
      car.style.setProperty('transform', `rotate(${p.flip ? 180 : 0}deg)`);
      board.append(car);
      return car;
    });
    const yard = h('div', { class: 'yard' }, board);
    const root = h('div', { class: `g g-road${two ? ' two' : ''}` }, yard);
    ctx.stage.append(root);
    nearTap(scope, root);
    if (globalThis.ResizeObserver) fit(scope, yard, { cols: p.w + 2 * gutter, rows: p.h, gap: 0, max: 180 });

    const label = i => {
      const m = tiles[i], stop = p.stops.find(s => s.at === i);
      return `${p.bridge.includes(i) ? 'Bridge' : NAMES[shapeOf(m)]}, row ${Math.floor(i / p.w) + 1} column ${(i % p.w) + 1}, open ${openWords(m)}`
        + `${stop ? `, with the ${STOP_NAME[stop.kind]}${p.ordered ? `, stop ${p.stops.indexOf(stop) + 1}` : ''}` : ''}${p.fixed.includes(i) ? ', screwed down' : ''}`;
    };
    // Light the joined road, and answer with how much of it there is.
    const light = () => {
      const roads = all.map(end => joined(p, tiles, end));
      cells.forEach((el, i) => {
        if (!el) return;
        const c = roads.findIndex(r => r.has(i));
        el.classList.toggle('lit', c === 0);
        el.classList.toggle('lit2', c === 1);
        el.setAttribute('aria-label', label(i) + (c < 0 ? '' : `, joined to ${c ? 'the van' : 'Pip'}`));
      });
      // Each car's own two drives light up with its road.
      lanes.forEach((pair, c) => {
        const lit = [roads[c].size > 0, roads[c].has(all[c].to) && !!(tiles[all[c].to] & all[c].out)];
        pair.forEach((el, k) => el.classList.toggle(c ? 'lit2' : 'lit', lit[k]));
      });
      const inTurn = p.ordered && trail(p, tiles, { still: true }).reached;
      p.stops.forEach((s, k) => cells[s.at].classList.toggle('called', p.ordered ? k < inTurn : roads[0].has(s.at) && degree(p, tiles, s.at, all[0]) > 1));
      return roads.reduce((n, r) => n + r.size, 0);
    };
    best = light();

    if (p.ordered) ctx.goal?.([...p.stops.map(s => stopArt(s.kind, p.pal)), frame(house(0), 100, 100)]);
    ctx.tell(goalLine(p, ctx.level, ctx.first));

    // The first piece, along a way that still works, which is not yet lying right.
    const wanted = () => {
      const way = solve(p, tiles)?.flat() ?? [];
      const hit = way.find(([i, need]) => (tiles[i] & need) !== need);
      return hit && cells[hit[0]];
    };
    const show = step => {
      const target = wanted();
      unpoint(cells.filter(Boolean));
      return point(scope, step, target, cells.filter(Boolean), () => ctx.tell('Turn this ringed piece.'));
    };
    const guide = () => ctx.guide(show);
    guide();

    function tap(i) {
      const el = cells[i];
      if (phase !== 'play') return busy(ctx, el);
      if (p.fixed.includes(i)) {
        ctx.tell('That one is screwed down. Turn another piece.');
        return busy(ctx, el);
      }
      unpoint(cells.filter(Boolean));
      tiles[i] = turn(tiles[i]);
      pics[i].style.setProperty('--turn', ++turns[i]);
      audio.tap();
      const size = light();
      if (solved(p, tiles)) return drive();
      if (size > best) {
        best = size;
        stale = 0;
        ctx.good(el);
      } else stale++;
      const all0 = joined(p, tiles, all[0]);
      if (!two && p.stops.length && all0.has(all[0].to) && tiles[all[0].to] & all[0].out) ctx.tell('Home is joined. Now go by every stop!');
      else if (two && all.some((e, c) => all.some((o, k) => k !== c && (joined(p, tiles, e).has(o.to) || joined(p, tiles, e).has(o.from))))) ctx.tell('Those two roads touch. Keep them apart!');
      // Turning to look is never a mistake. Only a long while with no new road brings a ringed piece.
      if (stale >= 6 + cells.filter(Boolean).length) {
        stale = 0;
        show(++stuck);
        ctx.tell('Try the ringed road piece.');
      }
      guide();
    }

    function drive() {
      phase = 'drive';
      ctx.guide(null);
      root.classList.add('won');
      audio.vroom?.(1);
      ctx.tell(two ? 'Beep beep! Everyone is home!' : 'Beep beep! Pip is going home!');
      const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        || globalThis.document?.documentElement?.classList.contains('calm');
      const runs = cars.map((car, c) => {
        const { frames, length } = driveFrames(drivePath(p, route(p, tiles, c), c, gutter));
        return { car, frames, ms: Math.round(Math.min(3600, Math.max(1600, length * 300))) };
      });
      const ms = Math.max(...runs.map(r => r.ms));
      // The last piece finishes turning before anyone sets off.
      const wait = 320;
      const anims = runs.map(r => {
        r.car.classList.add('driving');
        if (calm) {
          r.car.style.setProperty('transform', r.frames.at(-1).transform);
          return r.car.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
        }
        return r.car.animate?.(r.frames, { duration: r.ms, delay: wait, fill: 'both', easing: 'ease-in-out' });
      });
      let done = false;
      finish = () => {
        if (done) return;
        done = true;
        phase = 'done';
        anims.forEach(a => a?.finish?.());
        root.classList.add('arrived');
        audio.horn?.();
        scope.after(700, () => ctx.win(board));
      };
      scope.after(calm ? 700 : wait + ms, finish);
      // A tap during the drive goes straight to the arrival. The tap that finished the road is not one.
      scope.after(0, () => scope.on(root, 'click', () => finish()));
    }
  },

  art: () => frame('<path d="M0 92H100Q122 92 122 70H160" class="s-stone" fill="none" stroke-width="26"/>'
    + '<path d="M0 92H100Q122 92 122 70H160" class="s-sun" fill="none" stroke-width="4" stroke-dasharray="10 9"/>'
    + at2(house(0), 98, 6, 0.62) + at2(pipArt(), 8, 30, 0.55), 160, 112),
  scene: () => sceneArt('Pip driving along the winding road to a little house', '<path d="M0 232H180Q240 232 240 205H330" class="s-stone" fill="none" stroke-width="24"/>'
    + '<path d="M0 232H180Q240 232 240 205H330" class="s-sun" fill="none" stroke-width="4" stroke-dasharray="12 10"/>'
    + at2(house(0), 290, 108, 1) + at2(pipArt(), 60, 128) + at2(palArt('turtle'), 225, 95)),
};
