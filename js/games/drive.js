// Drive Home: the child's own car or bike on a painted road. The road is a small graph on a grid;
// `a` runs along the long side (start to home) and `b` across it, so wide screens can turn it sideways.
import { h } from '../engine/dom.js';
import { art, at2, palArt, sceneArt, PALS } from '../pals.js';
import { waver, lessMotion } from './jam.js';
import { DEFAULT_RIDE, rideArt } from '../vehicle.js';

const PLAN = [
  { s: 3, l: 3 },
  { s: 3, l: 3, branches: 1 },
  { s: 3, l: 4, branches: 2, tunnel: true },
  { s: 3, l: 4, river: 1, stops: 1, kind: 'friend', extra: 1 },
  { s: 3, l: 4, stops: 2, kind: 'friend', extra: 1, tunnel: true },
  { s: 3, l: 4, stops: 3, kind: 'shop', extra: 1, river: 1 },
  { s: 3, l: 5, stops: 3, kind: 'friend', extra: 2, river: 2, tunnel: true },
  { s: 4, l: 4, stops: 2, kind: 'friend', extra: 5, oneway: 4 },
  { s: 4, l: 4, stops: 3, kind: 'shop', extra: 6, oneway: 5, tunnel: true },
  { s: 4, l: 4, stops: 2, kind: 'friend', extra: 3, river: 2, pumps: 1 },
  { s: 4, l: 5, stops: 3, kind: 'shop', extra: 5, oneway: 3, pumps: 2 },
];
const planFor = level => PLAN[Math.max(0, Math.min(10, level | 0))];

const SHOP = {
  apple: '<circle r="15" cy="4" class="f-red"/><path d="M0-10V-18" class="s-wood" stroke-width="4" fill="none"/><ellipse cx="8" cy="-14" rx="8" ry="4" class="f-leaf"/>',
  bread: '<path d="M-20 14V-2Q-26-16-8-16H8Q26-16 20-2V14Z" class="f-amber"/><path d="M-8-9V3M4-9V3" class="s-wood" stroke-width="4" stroke-linecap="round" fill="none"/>',
  milk: '<path d="M-12 20V-6L-6-13V-20H6V-13L12-6V20Z" class="f-foam s-navy" stroke-width="3"/><rect x="-12" y="0" width="24" height="12" class="f-sea"/>',
  ball: '<circle r="17" class="f-sun"/><path d="M-17 0Q0-10 17 0M-17 0Q0 10 17 0" class="s-red" stroke-width="4" fill="none"/>',
  flower: '<path d="M-11 6H11L8 20H-8Z" class="f-wood"/><path d="M0 6V-6" class="s-moss" stroke-width="4" fill="none"/><g class="f-pink"><circle cy="-17" r="7"/><circle cx="-8" cy="-10" r="7"/><circle cx="8" cy="-10" r="7"/></g><circle cy="-11" r="5" class="f-sun"/>',
};
const NAMES = { lion: 'the lion', apple: 'the apple', bread: 'the bread', milk: 'the milk', ball: 'the ball', flower: 'the flowers' };
const nameOf = kind => NAMES[kind] ?? `the ${kind}`;

const GARAGE = '<path d="M-36-8 0-36 36-8Z" class="f-red"/><rect x="-30" y="-10" width="60" height="42" class="f-sand"/><rect x="-21" y="0" width="42" height="32" rx="6" class="f-navy"/>';
const PUMP = '<rect x="-13" y="-20" width="24" height="40" rx="5" class="f-red"/><rect x="-8" y="-14" width="14" height="11" rx="2" class="f-foam"/><path d="M11-10H17V10Q17 16 13 14" class="s-navy" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="-18" y="18" width="34" height="6" rx="3" class="f-navy"/>';
// Treads over the tyres, seen from above; they roll while the car moves.
function treads(ride) {
  const bike = ride?.kind === 'bike';
  const bars = bike ? [[26.5, 4], [26.5, 80]] : [[6.5, 19], [50.5, 19], [6.5, 63], [50.5, 63]];
  return bars.map(([x, y]) => `<g class="tread"><path d="M${x} ${y}h${bike ? 7 : 3}M${x} ${y + 5}h${bike ? 7 : 3}" class="s-stone" stroke-width="1.8" stroke-linecap="round"/></g>`).join('');
}
// The garage on the road: its doorway is tall enough for the whole car, so it drives in solid.
const HOUSE = '<path d="M-40-30 0-49 40-30Z" class="f-red"/><rect x="-30" y="-33" width="60" height="68" class="f-sand"/><rect x="-23" y="-30" width="46" height="65" rx="6" class="f-navy"/>';
// Its door, rolled down in front of the car once it is in.
const DOOR = '<g class="door"><rect x="-23" y="-30" width="46" height="65" rx="6" class="f-wood"/><path d="M-21-17H21M-21-4H21M-21 9H21M-21 22H21" class="s-navy" fill="none" stroke-width="2"/><rect x="-6" y="27" width="12" height="4" rx="2" class="f-sun"/></g>';
const SCENERY = [
  '<rect x="-4" y="4" width="8" height="18" class="f-wood"/><circle cy="-6" r="17" class="f-moss"/><circle cx="-7" cy="-10" r="8" class="f-leaf"/>',
  '<path d="M-18 18 0-20 18 18Z" class="f-moss"/><rect x="-3" y="18" width="6" height="7" class="f-wood"/>',
  '<rect x="-15" y="-4" width="30" height="24" class="f-sand"/><path d="M-20-2 0-20 20-2Z" class="f-red"/><rect x="-5" y="6" width="10" height="14" class="f-wood"/>',
  '<ellipse rx="24" ry="17" class="f-sea"/><ellipse cx="-2" cy="1" rx="10" ry="7" class="f-sun"/><circle cx="8" cy="-6" r="6" class="f-sun"/><path d="M13-6 20-4 13-2Z" class="f-amber"/>',
  '<g class="f-foam"><circle cx="-8" r="11"/><circle cx="6" cy="-3" r="12"/><circle cx="4" cy="6" r="10"/></g><circle cx="17" cy="-4" r="7" class="f-ink"/><path d="M-8 9V20M8 14V21" class="s-ink" stroke-width="3" fill="none"/>',
  '<g class="f-pink"><circle cx="-12" cy="6" r="6"/><circle cx="10" cy="-8" r="6"/></g><circle cx="6" cy="13" r="6" class="f-sun"/><g class="f-foam"><circle cx="-12" cy="6" r="2"/><circle cx="10" cy="-8" r="2"/></g>',
];

// --- pure road logic -------------------------------------------------------

const has = (list, u, v) => list.some(e => e[0] === u && e[1] === v);
const joined = (p, u, v) => has(p.edges, u, v) || has(p.edges, v, u);
export const legal = (p, u, v) => joined(p, u, v) && !has(p.oneway, v, u);
export const nextOf = (p, u) => p.edges.flatMap(([x, y]) => (x === u ? [y] : y === u ? [x] : [])).filter(v => legal(p, u, v));
export const nodesOf = p => [...new Set(p.edges.flat())].sort((x, y) => x - y);

// Shortest way to collect what is left, in order, and reach home: a list of nodes, or null.
export function solve(p, from = {}) {
  const start = { node: from.node ?? p.start, got: from.got ?? 0, fuel: from.fuel ?? p.tank, path: [] };
  const key = s => `${s.node},${s.got},${s.fuel}`;
  const seen = new Set([key(start)]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const s = queue[i];
    if (s.node === p.home && s.got === p.stops.length) return s.path;
    if (p.tank && s.fuel < 1) continue;
    for (const v of nextOf(p, s.node)) {
      const n = {
        node: v,
        got: s.got + (p.stops[s.got]?.at === v ? 1 : 0),
        fuel: !p.tank ? 0 : v === p.start || p.pumps.includes(v) ? p.tank : s.fuel - 1,
        path: [...s.path, v],
      };
      if (!seen.has(key(n))) { seen.add(key(n)); queue.push(n); }
    }
  }
  return null;
}

function roundTrip(p) {
  const all = nodesOf(p);
  return [false, true].every(back => {
    const seen = new Set([p.start]);
    for (const u of seen) for (const [x, y] of p.edges) {
      for (const [from, to] of [[x, y], [y, x]]) {
        if (from === u && legal(p, back ? to : from, back ? from : to)) seen.add(to);
      }
    }
    return all.every(n => seen.has(n));
  });
}

const gridEdges = (s, l) => {
  const out = [];
  for (let a = 0; a < l; a++) for (let b = 0; b < s; b++) {
    const u = a * s + b;
    if (b + 1 < s) out.push([u, u + 1]);
    if (a + 1 < l) out.push([u, u + s]);
  }
  return out;
};

const mixed = (rng, list) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const below = (rng, n) => Math.floor(rng() * n);

// One winding road from the near end to the far end.
function snake(rng, s, l) {
  let b = below(rng, s);
  const path = [b];
  for (let a = 0; a < l; a++) {
    const to = below(rng, s);
    while (b !== to) { b += Math.sign(to - b); path.push(a * s + b); }
    if (a + 1 < l) path.push((a + 1) * s + b);
  }
  return path;
}

function compose(rng, plan) {
  const { s, l } = plan;
  const p = { s, l, edges: [], oneway: [], stops: [], pumps: [], tank: 0, river: -1, bridges: [], tunnel: -1, seed: below(rng, 100000) };
  if (!plan.stops) {
    const path = snake(rng, s, l);
    p.start = path[0];
    p.home = path.at(-1);
    p.edges = path.slice(1).map((v, i) => [path[i], v]);
    const used = new Set(path);
    let left = plan.branches ?? 0;
    for (const [x, y] of mixed(rng, gridEdges(s, l))) {
      const [u, v] = used.has(x) ? [x, y] : [y, x];
      if (!left || !used.has(u) || used.has(v) || u === p.start || u === p.home) continue;
      p.edges.push([u, v]);
      used.add(v);
      left--;
    }
    if (left) return null;
  } else {
    if (plan.river) p.river = 1 + below(rng, l - 3);
    const crosses = ([u, v]) => p.river >= 0 && Math.floor(u / s) === p.river && Math.floor(v / s) === p.river + 1;
    const all = mixed(rng, gridEdges(s, l));
    p.bridges = all.filter(crosses).slice(0, plan.river ?? 0);
    const up = [...Array(s * l).keys()];
    const find = x => (up[x] === x ? x : (up[x] = find(up[x])));
    let extra = plan.extra;
    for (const [u, v] of [...p.bridges, ...all.filter(e => !crosses(e))]) {
      const x = find(u), y = find(v);
      if (x !== y) up[x] = y;
      else if (extra > 0 && !has(p.bridges, u, v)) extra--;
      else continue;
      p.edges.push([u, v]);
    }
    p.start = below(rng, s);
    p.home = (l - 1) * s + below(rng, s);
    const ends = n => p.edges.filter(e => e.includes(n)).length;
    const free = mixed(rng, nodesOf(p).filter(n => n !== p.start && n !== p.home)).sort((x, y) => (ends(x) > 1) - (ends(y) > 1));
    const kinds = mixed(rng, plan.kind === 'shop' ? Object.keys(SHOP) : PALS);
    p.stops = mixed(rng, free.slice(0, plan.stops)).map((at, i) => ({ at, kind: kinds[i] }));
    p.pumps = mixed(rng, free.slice(plan.stops)).slice(0, plan.pumps ?? 0);
  }
  if (plan.oneway) {
    for (const [u, v] of mixed(rng, p.edges.filter(e => !has(p.bridges, ...e)))) {
      if (p.oneway.length === plan.oneway) break;
      const way = rng() < 0.5 ? [u, v] : [v, u];
      p.oneway.push(way);
      if (!roundTrip(p)) p.oneway.pop();
    }
    if (p.oneway.length < plan.oneway) return null;
    const freely = solve({ ...p, oneway: [] });
    if (solve(p)?.length <= freely.length) return null;
  }
  if (plan.pumps) {
    const far = solve(p)?.length;
    for (p.tank = 3; p.tank < far && !solve(p); p.tank++);
    if (p.tank >= far || !solve(p) || solve({ ...p, pumps: [] })) return null;
  }
  const way = solve(p);
  if (!way || (plan.stops && way.length < s + l - 1)) return null;
  if (plan.tunnel) {
    const trail = [p.start, ...way];
    const busy = [p.start, p.home, ...p.stops.map(x => x.at), ...p.pumps];
    const fits = p.edges.map((e, i) => [e, i]).filter(([[u, v]]) =>
      !busy.includes(u) && !busy.includes(v) && !has(p.bridges, u, v) && !has(p.oneway, u, v) && !has(p.oneway, v, u)
      && trail.some((n, k) => (n === u && trail[k + 1] === v) || (n === v && trail[k + 1] === u)));
    if (!fits.length) return null;
    p.tunnel = fits[below(rng, fits.length)][1];
  }
  return p;
}

// --- pictures --------------------------------------------------------------

const stopArt = kind => SHOP[kind] ?? at2(palArt(kind), -23, -28, 0.46);
const thumb = markup => art(markup, 64, 64);
const stopThumb = kind => thumb(at2(stopArt(kind), 32, 32, 1.05));
const homeThumb = () => thumb(at2(GARAGE, 32, 34, 0.8));

function scenery(p, at, w, hgt) {
  const out = [];
  let n = p.seed;
  const roll = m => (n = (n * 75 + 74) % 65537) % m;
  const put = (a, b, size) => {
    const [x, y] = at(a, b);
    if (p.river >= 0 && Math.abs(a - p.river - 0.5) < 0.4) return;
    if (x > 12 && y > 12 && x < w - 12 && y < hgt - 12) out.push(at2(SCENERY[roll(SCENERY.length)], x, y, size));
  };
  for (let a = -0.5; a < p.l; a++) for (let b = -0.5; b < p.s; b++) put(a, b, a < 0 || b < 0 || a > p.l - 1 || b > p.s - 1 ? 0.7 : 0.95);
  const used = new Set(nodesOf(p));
  for (let i = 0; i < p.s * p.l; i++) if (!used.has(i)) put(Math.floor(i / p.s), i % p.s, 1.3);
  return out.join('');
}

// --- the game --------------------------------------------------------------

export default {
  id: 'drive',
  title: 'Drive Home',
  family: 'cars',
  place: 'Sunny Lane',
  skill: 'Steers along a road to get home. Later, plans a route round one-way roads, friends to pick up and a small tank.',
  tip: 'Draw a map of your street on the floor and drive a toy along it.',
  free: false,
  top: 10,
  voice: 'cars',
  paper: 'cars',
  close: 'Home at last. Well driven!',
  ask: 'Which way would you go to get home?',

  make(level, rng) {
    const plan = planFor(level);
    for (let i = 0; i < 3000; i++) {
      const p = compose(rng, plan);
      if (p) return p;
    }
    throw new Error('drive: could not lay a road');
  },

  verify(p, level) {
    const plan = planFor(level);
    const fail = why => { throw new Error(`drive: ${why}`); };
    if (p.s !== plan.s || p.l !== plan.l) fail('wrong size');
    const grid = gridEdges(p.s, p.l);
    if (p.edges.some(([u, v]) => !has(grid, Math.min(u, v), Math.max(u, v)))) fail('road off the grid');
    const nodes = nodesOf(p);
    if (!nodes.includes(p.start) || !nodes.includes(p.home) || p.start === p.home) fail('wrong ends');
    if (p.stops.length !== (plan.stops ?? 0) || p.stops.some(x => !nodes.includes(x.at) || x.at === p.home || x.at === p.start)) fail('wrong stops');
    if (p.pumps.length !== (plan.pumps ?? 0) || !!p.tank !== !!plan.pumps) fail('wrong fuel');
    if (p.oneway.length !== (plan.oneway ?? 0) || !roundTrip(p)) fail('a road with no way back');
    if (p.bridges.length !== (plan.river ?? 0)) fail('wrong bridges');
    if ((p.tunnel >= 0) !== !!plan.tunnel) fail('wrong tunnel');
    if (level === 0 && nodes.some(n => p.edges.filter(e => e.includes(n)).length > 2)) fail('a choice on the first road');
    if (!solve(p)) fail('no way home');
    if (plan.pumps && solve({ ...p, pumps: [] })) fail('pumps not needed');
    return true;
  },

  art: () => art('<path d="M-4 92H76Q112 92 112 60H132" class="s-stone" fill="none" stroke-width="28" stroke-linecap="round"/>'
    + '<path d="M-4 92H76Q112 92 112 60H132" class="s-foam" fill="none" stroke-width="3" stroke-dasharray="10 9"/>'
    + at2(SCENERY[0], 30, 30, 1.3) + at2(GARAGE, 130, 38, 0.9) + at2(rideArt(DEFAULT_RIDE), 30, 52, 0.72), 160, 112),

  scene: () => sceneArt('A car driving along the road to the garage', '<path d="M-10 236H410" class="s-stone" fill="none" stroke-width="30"/>'
    + '<path d="M-10 236H410" class="s-foam" fill="none" stroke-width="4" stroke-dasharray="14 12"/>'
    + at2(SCENERY[0], 40, 180, 1.6) + at2(SCENERY[4], 120, 196, 1.2) + at2(GARAGE, 320, 172, 1.5) + at2(rideArt(DEFAULT_RIDE), 160, 170, 1.2)),

  mount(ctx, p) {
    const { scope, audio } = ctx;
    const nodes = nodesOf(p);
    const still = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      || document.documentElement.classList.contains('calm');   // `still` only stops buzzing
    let node = p.start, got = 0, fuel = p.tank, edge = null, heading = null;
    let saved = { node, got }, route = [], finger = null, frame = 0, phase = 'play', press = null, dragged = false;
    let wide = false, cols = p.s, rows = p.l, at, xy;
    // Where the car is drawn: a step behind where it is, so a corner becomes a small arc.
    let drawn = null, turn = null, gliding = 0;

    const goalList = [...p.stops.map(x => stopThumb(x.kind)), homeThumb()];
    const ticks = goalList.map((pic, i) => {
      const li = h('li', { class: 'want', 'aria-label': p.stops[i] ? nameOf(p.stops[i].kind) : 'then home' });
      li.innerHTML = pic;
      return li;
    });
    const list = h('ol', { class: 'wants', 'aria-label': 'Pick up in this order' }, ticks);
    const gauge = p.tank ? h('div', { class: 'gauge', role: 'img' }, Array.from({ length: p.tank }, () => h('span'))) : null;
    const map = h('div', { class: 'map', 'aria-hidden': 'true' });
    const spots = h('div', { class: 'spots' });
    const board = h('div', { class: 'board', 'data-drag': '', role: 'group', 'aria-label': 'The road' }, map, spots);
    const yard = h('div', { class: 'yard' }, board);
    const root = h('div', { class: 'g g-drive' }, p.stops.length ? h('div', { class: 'strip' }, list, gauge) : null, yard);
    ctx.stage.append(root);

    const btn = new Map(nodes.map(n => [n, h('button', { type: 'button', class: 'spot' })]));
    spots.append(...btn.values());
    let car, stopEls = [];

    function paint() {
      cols = wide ? p.l : p.s;
      rows = wide ? p.s : p.l;
      at = (a, b) => (wide ? [a * 100 + 50, b * 100 + 50] : [b * 100 + 50, (p.l - 1 - a) * 100 + 50]);
      xy = n => at(Math.floor(n / p.s), n % p.s);
      const W = cols * 100, H = rows * 100;
      const line = ([u, v]) => `M${xy(u)}L${xy(v)}`;
      const roads = p.edges.map(line).join('');
      let water = '', rails = '';
      if (p.river >= 0) {
        const [x, y] = at(p.river + 0.5, (p.s - 1) / 2);
        water = wide ? `<rect x="${x - 24}" y="0" width="48" height="${H}" class="f-sea"/>` : `<rect x="0" y="${y - 24}" width="${W}" height="48" class="f-sea"/>`;
        water += `<path d="${wide ? `M${x} 8V${H}` : `M8 ${y}H${W}`}" class="s-sky" fill="none" stroke-width="4" stroke-linecap="round" stroke-dasharray="10 30"/>`;
        rails = p.bridges.map(([u, v]) => {
          const [x1, y1] = xy(u), [x2, y2] = xy(v), mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
          return (wide ? [-25, 25].map(d => `M${mx - 32} ${my + d}h64`) : [-25, 25].map(d => `M${mx + d} ${my - 32}v64`))
            .map(d => `<path d="${d}" class="s-wood" stroke-width="9" stroke-linecap="round" fill="none"/>`).join('');
        }).join('');
      }
      const arrows = p.oneway.map(([u, v]) => {
        const [x1, y1] = xy(u), [x2, y2] = xy(v);
        return `<g transform="translate(${(x1 + x2) / 2} ${(y1 + y2) / 2}) rotate(${Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI})">`
          + '<path d="M-14-7H1V-15L18 0 1 15V7H-14Z" class="f-sun s-navy" stroke-width="3" stroke-linejoin="round"/></g>';
      }).join('');
      let hill = '';
      if (p.tunnel >= 0) {
        const [u, v] = p.edges[p.tunnel];
        const [x1, y1] = xy(u), [x2, y2] = xy(v);
        const turn = y1 === y2 ? 0 : 90;
        // A stone tunnel over the road: an arch at each mouth, brickwork, and the road's own dashes
        // running across the roof, so it never looks like the road stops or forks there.
        const mouth = '<rect x="26" y="-28" width="12" height="56" class="f-navy" opacity=".5"/><rect x="36" y="-38" width="10" height="76" rx="4" class="f-wood"/>';
        hill = `<g transform="translate(${(x1 + x2) / 2} ${(y1 + y2) / 2}) rotate(${turn})"><rect x="-36" y="-36" width="72" height="72" rx="8" class="f-stone"/>`
          + `${mouth}<g transform="scale(-1 1)">${mouth}</g>`
          + '<path d="M-26-18H26M-26 18H26M-8-36V-18M10 18V36M10-36V-18M-8 18V36" class="s-navy" stroke-width="3" opacity=".3"/>'
          + '<path d="M-24 0H24" class="s-foam" stroke-width="4" stroke-dasharray="9 10"/></g>';
      }
      const [hx, hy] = xy(p.home);
      const road = (cls, width, extra = '') => `<path d="${roads}" class="${cls}" fill="none" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
      const big = p.s < 4 && p.l < 4 ? 54 : 44;
      map.innerHTML = art(water + scenery(p, at, W, H) + road('s-sand', big + 12) + road('s-stone', big)
        + road('s-foam', 3, ' stroke-dasharray="9 11"') + rails + arrows + at2(HOUSE, hx, hy)
        + p.pumps.map(n => at2(PUMP, xy(n)[0] - 25, xy(n)[1] - 16, 0.9)).join('')
        + p.stops.map((x, i) => `<g class="stop" data-i="${i}">${at2(stopArt(x.kind), ...xy(x.at))}</g>`).join('')
        + `<g class="car"><g class="body">${rideArt(ctx.ride, { view: 'top' })}${treads(ctx.ride)}</g></g>` + hill, W, H);
      car = map.querySelector('.car');
      stopEls = [...map.querySelectorAll('.stop')];
      for (const [n, b] of btn) {
        const [x, y] = xy(n);
        b.style.setProperty('--x', (x - 50) / 100);
        b.style.setProperty('--y', (y - 50) / 100);
        const stop = p.stops.find(s => s.at === n);
        const what = n === p.home ? 'the garage' : stop ? nameOf(stop.kind) : p.pumps.includes(n) ? 'the fuel pump' : 'the road';
        b.setAttribute('aria-label', `Drive to ${what}, row ${(y + 50) / 100} column ${(x + 50) / 100}`);
      }
      board.style.setProperty('--w', cols);
      board.style.setProperty('--h', rows);
      show();
    }

    const where = () => {
      if (!edge) return xy(node);
      const [x1, y1] = xy(edge.from), [x2, y2] = xy(edge.to);
      return [x1 + (x2 - x1) * edge.t, y1 + (y2 - y1) * edge.t];
    };
    function place() {
      const snap = heading == null;
      if (heading == null) {
        const [x1, y1] = xy(node), [x2, y2] = xy(nextOf(p, node)[0]);
        heading = Math.atan2(x2 - x1, y1 - y2) * 180 / Math.PI;
      }
      if (snap || !drawn || lessMotion() || !globalThis.requestAnimationFrame) {
        cancelAnimationFrame?.(gliding);
        gliding = 0;
        const [x, y] = where();
        drawn = { x, y, a: heading };
        turn = null;
        car.classList.remove('rolling');
        pose();
      } else {
        pose();
        if (!gliding) glide();
      }
    }
    const pose = () => car.setAttribute('transform', `translate(${drawn.x},${drawn.y}) rotate(${drawn.a}) scale(.66) translate(-30 -45)`);
    function glide() {
      let last = null;
      car.classList.add('rolling');
      const tick = time => {
        if (scope.dead) return;
        const passed = last == null ? 16 : Math.min(40, time - last);
        last = time;
        const [x, y] = where(), k = 1 - Math.exp(-passed / 70);
        drawn.x += (x - drawn.x) * k;
        drawn.y += (y - drawn.y) * k;
        // Turn the short way round, easing in and out over about a third of a second.
        const to = drawn.a + ((((heading - drawn.a) % 360) + 540) % 360 - 180);
        if (Math.abs(to - drawn.a) > 0.1 && (!turn || Math.abs(((turn.to - to) % 360 + 540) % 360 - 180) > 0.1)) turn = { from: drawn.a, to, at: time };
        if (turn) {
          const t = Math.min(1, (time - turn.at) / 320), ease = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
          drawn.a = turn.from + (turn.to - turn.from) * ease;
          if (t === 1) turn = null;
        }
        const there = !turn && Math.hypot(x - drawn.x, y - drawn.y) < 0.6;
        if (there) { drawn.x = x; drawn.y = y; car.classList.remove('rolling'); }
        pose();
        gliding = there ? 0 : requestAnimationFrame(tick);
      };
      gliding = requestAnimationFrame(tick);
    }
    scope.add(() => globalThis.cancelAnimationFrame?.(gliding));
    function show() {
      stopEls.forEach((g, i) => { g.style.display = i < got ? 'none' : ''; });
      ticks.forEach((li, i) => {
        li.classList.toggle('done', i < got);
        li.classList.toggle('now', i === got);
      });
      if (gauge) {
        [...gauge.children].forEach((pip, i) => pip.classList.toggle('full', i < fuel));
        gauge.setAttribute('aria-label', `Fuel: ${fuel} of ${p.tank}`);
      }
      place();
    }

    const face = (from, to) => {
      const [x1, y1] = xy(from), [x2, y2] = xy(to);
      heading = Math.atan2(x2 - x1, y1 - y2) * 180 / Math.PI;
    };

    // The car fades in where it now stands, when it did not roll there.
    const fadeIn = () => {
      car.classList.remove('back');
      void car.getBoundingClientRect();
      car.classList.add('back');
    };

    function goBack() {
      const back = solve(p, { node: saved.node, got: saved.got }) ? saved : { node: p.start, got: 0 };
      stop();
      node = back.node;
      got = back.got;
      fuel = p.tank;
      edge = null;
      heading = null;
      show();
      fadeIn();
      ctx.slip(null);
      ctx.tell(back.node === p.start ? 'No more fuel. Back to the start.'
        : p.pumps.includes(back.node) ? 'No more fuel. Back to the pump.' : 'No more fuel. Try from your last stop.');
    }

    function arrive(v) {
      node = v;
      edge = null;
      if (p.tank) fuel = v === p.start || p.pumps.includes(v) ? p.tank : fuel - 1;
      const next = p.stops[got];
      if (next?.at === v) {
        ctx.mark(`stop${got}`, true);
        got++;
        ctx.good(btn.get(v));
      } else if (p.stops.some((x, i) => i > got && x.at === v)) {
        ctx.busy(ticks[got]);
      }
      if (p.tank && (v === p.start || p.pumps.includes(v))) {
        saved = { node: v, got };
        if (v !== p.start) ctx.thud('tap');
      }
      show();
      if (v === p.home && got === p.stops.length) return home();
      if (p.tank && (fuel < 1 || ((v === p.start || p.pumps.includes(v)) && !solve(p, { node, got, fuel })))) goBack();
    }

    function home() {
      phase = 'done';
      stop();
      ctx.guide(null);
      ticks.at(-1).classList.add('done');
      board.classList.add('home');
      audio.horn?.();
      // The car turns into the doorway, the door comes down in front of it and a friend waves goodnight.
      scope.after(lessMotion() ? 0 : 400, () => {
        heading = 0;
        const [hx, hy] = xy(p.home);
        const svg = map.querySelector('svg');
        const pal = PALS.find(name => !p.stops.some(x => x.kind === name)) ?? PALS[0];
        const right = hx + 100 <= cols * 100;
        const extra = document.createElement('div');
        extra.innerHTML = art(`<g transform="translate(${hx} ${hy})">${DOOR}</g>`
          + `<g transform="translate(${right ? hx + 40 : hx - 88} ${hy - 34}) scale(.48)"><g class="friend">${waver(pal, !right)}</g></g>`);
        svg.append(...extra.querySelector('svg').childNodes);
        place();
      });
      scope.after(2300, () => ctx.win(board));
    }

    // Move at most `reach` units towards the finger, or along the chosen way. Off the road the car waits at the edge.
    function advance(reach) {
      for (let hop = 0; hop < 4 && reach > 0.5 && phase === 'play'; hop++) {
        if (!edge) {
          let to = null;
          if (finger) {
            const [x, y] = xy(node);
            let best = Math.hypot(finger[0] - x, finger[1] - y) - 3;
            for (const v of nextOf(p, node)) {
              const [x2, y2] = xy(v);
              const t = Math.max(0, Math.min(1, ((finger[0] - x) * (x2 - x) + (finger[1] - y) * (y2 - y)) / 1e4));
              const d = Math.hypot(finger[0] - x - (x2 - x) * t, finger[1] - y - (y2 - y) * t);
              if (d < best) { best = d; to = v; }
            }
          } else to = route.shift() ?? null;
          if (to == null) return;
          edge = { from: node, to, t: 0 };
        }
        const { from, to } = edge;
        const [x1, y1] = xy(from), [x2, y2] = xy(to);
        let aim = 1;
        if (finger) {
          aim = ((finger[0] - x1) * (x2 - x1) + (finger[1] - y1) * (y2 - y1)) / 1e4;
          // Close to the end counts as there: little fingers stop short.
          aim = aim > 0.8 ? 1 : Math.max(0, aim);
        }
        else if (route[0] === from) aim = 0;
        if (aim < edge.t && has(p.oneway, from, to)) return;
        const move = Math.max(-reach / 100, Math.min(reach / 100, aim - edge.t));
        if (move) face(move > 0 ? from : to, move > 0 ? to : from);
        edge.t += move;
        reach -= Math.abs(move) * 100;
        place();
        if (edge.t > 0.999) {
          if (route[0] === to) route.shift();
          arrive(to);
        } else if (edge.t < 0.001 && (move < 0 || aim === 0)) {
          if (route[0] === from) route.shift();
          edge = null;
          place();
          if (!move) return;
        } else return;
      }
    }

    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      route = [];
      finger = null;
      press = null;
    }
    function run() {
      if (frame) return;
      let last = null;
      const tick = time => {
        if (scope.dead) return;
        const passed = last == null ? 16 : Math.min(40, time - last);
        last = time;
        const before = `${node} ${edge?.to} ${edge?.t}`;
        advance(passed * (finger ? 0.5 : 0.35));
        // A finger that has lifted stays the target until the car gets as near as it can.
        if (!press && finger && before === `${node} ${edge?.to} ${edge?.t}`) finger = null;
        frame = (finger || route.length || (edge && !dragged)) && phase === 'play' ? requestAnimationFrame(tick) : 0;
      };
      frame = requestAnimationFrame(tick);
    }

    function steps(from, to) {
      const seen = new Map([[from, []]]);
      for (const [u, path] of seen) for (const v of nextOf(p, u)) if (!seen.has(v)) seen.set(v, [...path, v]);
      return seen.get(to);
    }
    function driveTo(n) {
      if (phase !== 'play') return ctx.busy(board);
      finger = null;
      dragged = false;
      let way;
      if (edge) {
        const { from, to, t } = edge;
        const on = steps(to, n);
        const off = has(p.oneway, from, to) ? undefined : steps(from, n);
        const forward = on && (!off || on.length + 1 - t <= off.length + t);
        way = forward ? [to, ...on] : off && [from, ...off];
      } else way = steps(node, n);
      if (!way?.length) return ctx.busy(btn.get(n));
      audio.roll?.(0.3);
      ctx.guide(hint);
      route = way;
      if (still()) return hop();
      run();
    }
    // With less motion the car moves a whole stretch at a time.
    function hop() {
      const v = route.shift();
      if (v == null || phase !== 'play') return;
      if (edge && v === edge.from) { edge = null; show(); } else {
        face(edge ? edge.from : node, v);
        const rest = route.slice();
        arrive(v);
        if (!route.length && rest.length && phase === 'play' && node === v) route = rest;
      }
      fadeIn();
      if (route.length) scope.after(400, hop);
    }

    const point = e => {
      const r = board.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width * cols * 100, (e.clientY - r.top) / r.height * rows * 100];
    };
    scope.on(board, 'pointerdown', e => {
      if (phase !== 'play' || e.button > 0) return;
      press = { x: e.clientX, y: e.clientY, id: e.pointerId };
      dragged = false;
    });
    scope.on(board, 'pointermove', e => {
      if (!press || e.pointerId !== press.id || phase !== 'play') return;
      if (!dragged) {
        if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 10) return;
        dragged = true;
        route = [];
        board.setPointerCapture?.(e.pointerId);
        audio.roll?.(0.3);
      }
      finger = point(e);
      run();
    });
    for (const type of ['pointerup', 'pointercancel']) scope.on(board, type, e => {
      if (!press || e.pointerId !== press.id) return;
      press = null;
      if (dragged) ctx.guide(phase === 'play' ? hint : null);
    });
    scope.on(board, 'click', e => {
      // A drag ends with a click too; that one is not a tap.
      if (dragged && e.detail) { dragged = false; return; }
      const b = e.target.closest?.('.spot');
      if (b) return driveTo([...btn].find(x => x[1] === b)[0]);
      const [x, y] = point(e);
      const far = n => Math.hypot(xy(n)[0] - x, xy(n)[1] - y);
      driveTo(nodes.reduce((m, n) => (far(n) < far(m) ? n : m)));
    });
    scope.on(board, 'keydown', e => {
      const d = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0] }[e.key];
      if (!d) return;
      e.preventDefault();
      const here = edge ? edge.to : node;
      const [x, y] = xy(here);
      const to = nextOf(p, here).find(v => xy(v)[0] === x + d[0] * 100 && xy(v)[1] === y + d[1] * 100);
      if (to == null) return ctx.busy(btn.get(here));
      btn.get(to).focus();
      driveTo(to);
    });
    scope.add(() => cancelAnimationFrame(frame));

    // First point at what is wanted next, then at the next stretch of road towards it.
    function hint(step) {
      const way = solve(p, { node, got, fuel });
      const want = p.stops[got]?.at ?? p.home;
      btn.forEach(b => b.classList.remove('hint'));
      if (!way?.length) return null;
      const target = ctx.baby ? p.home : step > 1 ? way[0] : want;
      const el = btn.get(target);
      el.classList.add('hint');
      scope.after(2000, () => el.classList.remove('hint'));
      if (ctx.baby) return [btn.get(node), btn.get(way[Math.min(way.length, 2) - 1])];
      return step > 1 ? { el, answer: true } : el;
    }

    const fitBoard = () => {
      const W = yard.clientWidth, H = yard.clientHeight;
      if (!W || !H) return;
      const turn = Math.min(W / p.l, H / p.s) > Math.min(W / p.s, H / p.l) * 1.1;
      if (turn !== wide) {
        wide = turn;
        // Keep the car's place on the road; only the picture turns.
        heading = null;
        paint();
      }
      board.style.setProperty('--cell', `${Math.floor(Math.min(W / cols, H / rows, 160))}px`);
    };
    paint();
    fitBoard();
    if (globalThis.ResizeObserver) {
      const watch = new ResizeObserver(fitBoard);
      watch.observe(yard);
      scope.add(() => watch.disconnect());
    }

    ctx.tell(ctx.level === 0 ? 'Tap the garage to drive home.'
      : p.tank ? 'Watch your fuel. Pick up in order, then go home.'
        : p.oneway.length ? 'Arrows go one way. Pick up in order, then go home.'
          : p.stops.length === 1 ? `Pick up ${nameOf(p.stops[0].kind)}. Then drive home.`
            : p.stops.length ? (PALS.includes(p.stops[0].kind) ? 'Pick up your friends in order. Then go home.' : 'Get the shopping in order. Then go home.')
              : 'Tap the road to drive to the garage.');
    // With stops the strip is the goal and ticks them off; without, show the car going home.
    if (!p.stops.length) ctx.goal?.([thumb(at2(at2(rideArt(ctx.ride), -50, -26, 1), 32, 34, .6)), homeThumb()]);
    ctx.guide(hint);
  },
};
