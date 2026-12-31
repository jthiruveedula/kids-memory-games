// Car Race.  Skill: looking ahead and choosing a lane in time, then planning a whole lap.
// Core loop: the road runs under the car; tap a lane to steer. From level 7, with the keyboard or with
// calm motion the car waits at each row for the choice. Nothing is lost: what is missed comes round again.
// Ramp: tap to go -> puddles -> three lanes -> stars -> numbered flags -> shape gates -> exact fuel -> few lane moves.
import { h, draw, button } from '../engine/dom.js';
import { int, one, shuffle } from '../engine/random.js';
import { art as frame, at2, palArt, point, unpoint, fresh, sceneArt } from '../pals.js';
import { COLOURS as PAINTS, rideSvg } from '../vehicle.js';

const LANES = [3, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4];
const GOAL = ['go', 'finish', 'finish', 'stars', 'stars', 'flags', 'gates', 'fuel', 'fuel', 'fuel', 'fuel'];
// Time for one row when the race runs by itself; levels 7 up always wait.
const BEAT = [600, 1600, 1500, 1400, 1300, 1300, 1200];
export const PLAN_FROM = 7;
export const COLOURS = ['red', 'sea', 'sun', 'leaf', 'plum'];
export const SHAPES = ['circle', 'triangle', 'square', 'star', 'heart'];
const BUMPS = ['puddle', 'cone', 'car'];
const clip = level => Math.max(0, Math.min(10, level));

// ---- the rules (pure) ----
export const start = p => ({ t: 0, lane: p.lane, used: 0, got: p.start ?? 0 });
const blocked = (row, t, lane) => Boolean(row.sw) && row.sw[(t + 1) % 2] === lane;
// The lanes the car may drive into next. It is never left with nowhere to go.
export function legal(p, s) {
  let lanes = [...Array(p.lanes).keys()];
  if (p.budget != null) lanes = lanes.filter(l => Math.abs(l - s.lane) <= 1 && (l === s.lane || s.used < p.budget));
  const free = lanes.filter(l => !blocked(p.rows[s.t], s.t, l));
  return free.length ? free : [s.lane];
}
// Drive one row in the chosen lane.
export function apply(p, s, lane) {
  const cell = p.rows[s.t].c[lane];
  let { got } = s;
  if (cell?.k === 'star') got |= 1 << s.t;
  if (cell?.k === 'flag' && cell.n === got + 1) got++;
  if (cell?.k === 'gate' && cell.shape === p.sign[got]) got++;
  if (cell?.k === 'fuel') got = cell.twice ? got * 2 : Math.max(0, got + cell.d);
  return { t: s.t + 1, lane, used: s.used + (p.budget != null && lane !== s.lane ? 1 : 0), got };
}
const starMask = p => p.rows.reduce((m, r, i) => (r.c.some(c => c?.k === 'star') ? m | (1 << i) : m), 0);
export function met(p, s) {
  if (p.goal === 'stars') return (s.got & starMask(p)) === starMask(p);
  if (p.goal === 'flags') return s.got === p.count;
  if (p.goal === 'gates') return s.got === p.sign.length;
  if (p.goal === 'fuel') return s.got === p.target;
  return true;
}
// Round again: stars, flags and gates are kept; the tank and the lane moves start afresh.
export const lap = (p, s) => (p.goal === 'fuel' ? start(p) : { t: 0, lane: s.lane, used: 0, got: s.got });

// Lanes to drive from here so the goal is met at the flag, or null. One more lap is allowed for what was missed.
export function solve(p, from = start(p)) {
  const dead = new Set();
  const go = (s, laps) => {
    if (s.t === p.rows.length) {
      if (met(p, s)) return [];
      return p.goal !== 'fuel' && laps ? go(lap(p, s), laps - 1) : null;
    }
    const key = `${s.t},${s.lane},${s.used},${s.got},${laps}`;
    if (dead.has(key)) return null;
    // Stay in lane first, and keep out of puddles when another lane does as well.
    const bump = l => (BUMPS.includes(p.rows[s.t].c[l]?.k) ? 1 : 0);
    const lanes = legal(p, s).sort((a, b) => bump(a) - bump(b) || Math.abs(a - s.lane) - Math.abs(b - s.lane));
    for (const l of lanes) {
      const rest = go(apply(p, s, l), laps);
      if (rest) return [l, ...rest];
    }
    dead.add(key);
    return null;
  };
  // Do it in this lap if it can be done at all.
  return go(from, 0) ?? go(from, 1);
}
// Every total a single lap can end on -> how many routes make it, and the fewest lane moves.
export function totals(p) {
  const seen = new Map();
  const go = s => {
    if (s.t === p.rows.length) {
      const at = seen.get(s.got) ?? { routes: 0, moves: Infinity };
      seen.set(s.got, { routes: at.routes + 1, moves: Math.min(at.moves, s.used) });
      return;
    }
    for (const l of legal(p, s)) go(apply(p, s, l));
  };
  go(start(p));
  return seen;
}
// What happens if nobody steers.
const coast = p => {
  let s = start(p);
  let bumps = 0;
  while (s.t < p.rows.length) {
    if (BUMPS.includes(p.rows[s.t].c[s.lane]?.k)) bumps++;
    s = apply(p, s, s.lane);
  }
  return { s, bumps };
};

// ---- making a track ----
const empty = lanes => ({ c: Array(lanes).fill(null) });
const rowsOf = (lanes, n) => Array.from({ length: n }, () => empty(lanes));
// Put n bumps in free lanes of a row, always leaving a way past.
function litter(rng, row, n, kinds) {
  const free = shuffle(rng, row.c.map((c, i) => (c ? -1 : i)).filter(i => i >= 0));
  for (const i of free.slice(0, Math.min(n, free.length - 1))) row.c[i] = { k: one(rng, kinds) };
}

const FUEL = {
  7: { gates: 4, values: [1, 2, 3, -1], most: 12 },
  8: { gates: 6, values: [1, 2, 3, 4, 5, -1, -2, -3], most: 8 },
  9: { gates: 6, values: [1, 2, 3, 4, 5, -1, -2, -3], rivals: 1, moves: 3, spare: 1 },
  10: { gates: 7, values: [1, 2, 3, 4, 5, -2, -3, -4], rivals: 2, moves: 4, spare: 0, twice: true },
};
function fuelTrack(rng, level, p) {
  const plan = FUEL[level];
  p.start = 5;
  const rows = [];
  for (let i = 0; i < plan.gates; i++) {
    const values = shuffle(rng, plan.values);
    rows.push({ c: Array.from({ length: p.lanes }, (_, l) => ({ k: 'fuel', d: values[l] })) });
  }
  if (plan.twice) rows[int(rng, 2, plan.gates - 1)].c[int(rng, 0, p.lanes - 1)] = { k: 'fuel', twice: true };
  // A rival weaves between two neighbouring lanes, in a row with no gates.
  for (let i = 0; i < (plan.rivals ?? 0); i++) {
    const a = int(rng, 0, p.lanes - 2);
    rows.splice(2 + i * 3, 0, { c: Array(p.lanes).fill(null), sw: shuffle(rng, [a, a + 1]) });
  }
  p.rows = rows;
  if (plan.moves) p.budget = 99;
  const idle = coast(p).s.got;
  const picks = [...totals(p)].filter(([total, at]) => total > p.start && total <= 30 && total !== idle
    && (plan.moves ? at.moves >= plan.moves : at.routes >= 2 && at.routes <= plan.most));
  if (!picks.length) return null;
  const [target, at] = one(rng, picks);
  p.target = target;
  if (plan.moves) {
    // Tucking in behind the rival once the moves are gone must not be a short cut.
    if (totals({ ...p, budget: at.moves - 1 }).has(target)) return null;
    p.budget = at.moves + plan.spare;
  }
  return p;
}

function compose(rng, level) {
  const lanes = LANES[level];
  const goal = GOAL[level];
  const p = { level, lanes, goal, lane: int(rng, 0, lanes - 1), car: one(rng, COLOURS), rows: [] };
  if (goal === 'go') p.rows = rowsOf(lanes, 2);
  if (goal === 'finish') {
    p.rows = rowsOf(lanes, level === 1 ? 8 : 10);
    for (let i = 1; i < p.rows.length; i += 2) litter(rng, p.rows[i], level, level === 1 ? ['puddle'] : ['puddle', 'cone']);
  }
  if (goal === 'stars') {
    const stars = level === 3 ? 3 : 5;
    p.rows = rowsOf(lanes, stars * 2 + 2);
    let last = p.lane;
    for (let n = 0; n < stars; n++) {
      last = one(rng, [...Array(lanes).keys()].filter(l => l !== last));
      p.rows[n * 2 + 1].c[last] = { k: 'star' };
      litter(rng, p.rows[n * 2 + 1], level - 2, level === 3 ? ['puddle'] : ['puddle', 'car']);
      litter(rng, p.rows[n * 2 + 2], level - 2, level === 3 ? ['puddle'] : ['puddle', 'cone', 'car']);
    }
  }
  if (goal === 'flags') {
    p.count = 4;
    p.rows = rowsOf(lanes, 9);
    for (let n = 1; n <= p.count; n++) {
      const row = p.rows[n * 2 - 1];
      const [a, b] = shuffle(rng, [...Array(lanes).keys()]);
      row.c[a] = { k: 'flag', n };
      row.c[b] = { k: 'flag', n: one(rng, [1, 2, 3, 4].filter(m => m !== n)) };
      litter(rng, p.rows[n * 2], 2, ['puddle', 'cone', 'car']);
    }
  }
  if (goal === 'gates') {
    const three = shuffle(rng, SHAPES).slice(0, 3);
    const beat = one(rng, [[0, 1, 2], [0, 0, 1], [0, 1, 1]]).map(i => three[i]);
    p.sign = [...beat, ...beat];
    p.rows = rowsOf(lanes, 12);
    for (let i = 0; i < 6; i++) p.rows[i * 2 + 1].c = shuffle(rng, three).map(shape => ({ k: 'gate', shape }));
  }
  if (goal === 'fuel') return fuelTrack(rng, level, p);
  const idle = coast(p);
  const restful = goal === 'finish' ? !idle.bumps : goal !== 'go' && met(p, idle.s);
  return restful ? null : p;
}

// ---- drawing ----
const STAR = 'M30 6 37 22 55 24 41 36 45 54 30 45 15 54 19 36 5 24 23 22Z';
const SHAPE = {
  circle: ['<circle cx="30" cy="30" r="23"', 'sea'],
  triangle: ['<path d="M30 5 56 52H4Z"', 'sun'],
  square: ['<rect x="8" y="8" width="44" height="44" rx="4"', 'plum'],
  star: [`<path d="${STAR}"`, 'amber'],
  heart: ['<path d="M30 54C-12 28 12-4 30 17 48-4 72 28 30 54Z"', 'pink'],
};
const shapeArt = name => `${SHAPE[name][0]} class="f-${SHAPE[name][1]} s-ink" stroke-width="3" stroke-linejoin="round"/>`;
// A car seen from above, pointing up the road. The child's car has a star on its roof.
const carArt = (colour, mine) => '<g>'
  + [[3, 14], [45, 14], [3, 58], [45, 58]].map(([x, y]) => `<rect x="${x}" y="${y}" width="12" height="22" rx="4" class="f-ink"/>`).join('')
  + `<rect x="9" y="4" width="42" height="82" rx="17" class="f-${colour} s-ink" stroke-width="3"/>`
  + '<path d="M15 30Q30 22 45 30L42 42H18Z" class="f-sky s-ink" stroke-width="2"/><rect x="18" y="64" width="24" height="9" rx="4" class="f-sky"/>'
  + (mine ? `<path d="${STAR}" transform="translate(15 39) scale(.5)" class="f-foam s-ink" stroke-width="4"/>`
    : '<path d="M24 44V62M36 44V62" class="s-foam" fill="none" stroke-width="5"/>')
  + '</g>';
const car = (colour, mine) => frame(carArt(colour, mine), 60, 90);
const PUDDLE = '<path d="M10 34C2 16 26 8 36 16 52 6 66 22 54 34 66 48 42 60 30 50 14 60-2 48 10 34Z" class="f-sea s-ink" stroke-width="2"/>'
  + '<path d="M18 30q8-7 16 0t14 0M20 44q7-6 14 0" class="s-foam" fill="none" stroke-width="3" stroke-linecap="round"/>';
const CONE = '<rect x="8" y="46" width="44" height="10" rx="3" class="f-ink"/><path d="M30 6 47 47H13Z" class="f-amber s-ink" stroke-width="3" stroke-linejoin="round"/>'
  + '<path d="M23 24H37M19 35H41" class="s-foam" fill="none" stroke-width="5"/>';
// Friends waiting past the line, between two chequered flags, for the end of the race.
const CHEQUER = '<path d="M8 4V92" class="s-ink" fill="none" stroke-width="5" stroke-linecap="round"/><path d="M10 6H58V42H10Z" class="f-foam s-ink" stroke-width="3"/>'
  + [0, 1, 2].flatMap(y => [0, 1, 2, 3].filter(x => (x + y) % 2 === 0).map(x => `<rect x="${10 + x * 12}" y="${6 + y * 12}" width="12" height="12" class="f-ink"/>`)).join('');
const crowd = () => h('div', { class: 'crowd', 'aria-hidden': 'true' }, draw(frame(CHEQUER, 64, 96)),
  ...['lion', 'turtle', 'owl'].map(name => draw(frame(`<g transform="translate(4 4)">${palArt(name)}</g>`, 108, 128))), draw(frame(CHEQUER, 64, 96)));
const flagArt = '<path d="M10 6V56" class="s-ink" fill="none" stroke-width="4" stroke-linecap="round"/><path d="M10 8H54L46 24 54 40H10Z" class="f-foam s-ink" stroke-width="3"/>';
// Nobody else on the road is painted like the child's own ride.
const rivalColour = (mine, i) => COLOURS.filter(c => c !== mine)[i % 4];
// What a bump looks like, drawn beside the ride for a moment.
const REACTIONS = {
  puddle: [[18, 30, 9], [8, 52, 6], [28, 12, 5], [82, 30, 9], [92, 52, 6], [72, 12, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" class="f-sea"/>`).join(''),
  cone: '<g transform="rotate(64 80 34)"><path d="M80 10 92 46H68Z" class="f-amber"/><rect x="63" y="44" width="34" height="7" rx="3" class="f-ink"/></g>',
  car: [[34, 14, 12], [52, 8, 15], [70, 16, 11]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" class="f-foam s-ink" stroke-width="3"/>`).join(''),
};
const reaction = kind => h('span', { class: 'react', 'aria-hidden': 'true' },
  draw(`<svg class="art" viewBox="0 0 100 70" aria-hidden="true" focusable="false">${REACTIONS[kind]}</svg>`));

function cellNode(p, cell, row, lane, mine) {
  if (cell.k === 'star') return draw(frame(`<path d="${STAR}" class="f-sun s-ink" stroke-width="3"/>`, 60, 60));
  if (cell.k === 'puddle') return draw(frame(PUDDLE, 60, 60));
  if (cell.k === 'cone') return draw(frame(CONE, 60, 60));
  if (cell.k === 'car') return draw(car(rivalColour(mine, row + lane), false));
  if (cell.k === 'flag') return h('span', { class: 'flag' }, draw(frame(flagArt, 60, 60)), h('b', {}, String(cell.n)));
  if (cell.k === 'gate') return h('span', { class: 'arch' }, draw(frame(shapeArt(cell.shape), 60, 60)));
  const text = cell.twice ? '×2' : cell.d > 0 ? `+${cell.d}` : `−${-cell.d}`;
  return h('span', { class: `arch fuel${cell.d < 0 ? ' less' : ''}` }, h('b', {}, text));
}
// The same, said aloud for a lane button.
function words(p, row, lane, t) {
  if (row.sw) return blocked(row, t, lane) ? 'a car will be there' : 'clear';
  const c = row.c[lane];
  if (!c) return 'clear';
  if (c.k === 'flag') return `flag ${c.n}`;
  if (c.k === 'gate') return `${c.shape} gate`;
  if (c.k === 'fuel') return c.twice ? 'double the fuel' : `${c.d > 0 ? 'add' : 'take'} ${Math.abs(c.d)} fuel`;
  return c.k === 'car' ? 'slow car' : c.k;
}

function ask(p, vehicle) {
  if (p.goal === 'go') return `Tap your ${vehicle} to go.`;
  if (p.goal === 'finish') return p.level === 1 ? 'Tap a lane to miss the puddles. Reach the flag.' : 'Tap lanes to miss puddles and cones. Reach the flag.';
  if (p.goal === 'stars') return p.level === 3 ? 'Tap a lane to collect every star.' : 'Tap lanes to get all stars. Dodge the cars.';
  if (p.goal === 'flags') return 'Tap lanes to drive through flags in order.';
  if (p.goal === 'gates') return 'Tap the lane with the sign’s next shape.';
  if (p.level >= PLAN_FROM) return p.budget == null ? `Pick a lane in each row. Make exactly ${p.target} fuel.`
    : `Pick a lane in each row for ${p.target} fuel. Only ${p.budget} moves.`;
  return p.budget == null ? `Tap lanes to make the fuel exactly ${p.target}.`
    : `Tap lanes to make fuel ${p.target}. Only ${p.budget} moves.`;
}

export default {
  id: 'race',
  title: 'Car Race',
  family: 'cars',
  place: 'Winding Road',
  skill: 'Looks ahead and picks a lane in time. Later, collects in order, adds and takes away, and plans a whole lap before moving.',
  tip: 'Draw a road with three lanes on paper and take turns steering a toy car round spoons and cups.',
  free: false,
  top: 10,
  voice: 'cars',
  paper: 'cars',
  close: 'Across the finish line. What a drive!',
  ask: 'Which lane would you choose first, and why?',

  make(level, rng) {
    const at = clip(level);
    return fresh(`race${at}`, () => {
      for (let i = 0; i < 500; i++) {
        const p = compose(rng, at);
        if (p) return p;
      }
      throw new Error('race: could not lay a track');
    });
  },

  verify(p, level) {
    const at = clip(level);
    const fail = why => { throw new Error(`race: ${why}`); };
    if (p.lanes !== LANES[at] || p.goal !== GOAL[at] || !(p.lane >= 0 && p.lane < p.lanes)) fail('wrong road');
    if (!COLOURS.includes(p.car) || !p.rows?.length || p.rows.some(r => r.c.length !== p.lanes)) fail('wrong rows');
    if (p.rows.some(r => r.c.every(c => c && BUMPS.includes(c.k)))) fail('road closed');
    if ((p.budget != null) !== (at >= 9)) fail('wrong moves');
    if (!solve(p)) fail('cannot finish');
    if (p.goal !== 'go' && p.goal !== 'finish' && met(p, coast(p).s)) fail('nothing to do');
    if (p.goal === 'fuel') {
      const one = totals(p).get(p.target);
      if (!one) fail('cannot finish in one lap');
      if (p.budget == null && one.routes < 2) fail('only one route');
    }
    return true;
  },

  mount(ctx, p) {
    const { scope, audio } = ctx;
    const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      || document.documentElement.classList.contains('calm');
    const map = p.level >= PLAN_FROM; // the whole lap is in view and the car drives up it
    let step = map || calm;
    let s = start(p);
    let phase = 'wait', want = s.lane, moves = 0;
    const len = p.rows.length;
    const ride = ctx.ride ?? { kind: 'car', body: 0, colour: COLOURS.indexOf(p.car), wheels: 0, flag: 0 };
    const paint = PAINTS[ride.colour];
    const vehicle = ride.kind === 'bike' ? 'bike' : 'car';
    let path = []; // the lanes planned so far, on a whole-track race

    // The one beat in flight. A hidden page holds it until the page is seen again.
    let beat = null, stop = () => {};
    const later = (ms, fn) => {
      stop();
      beat = { ms, fn: () => { beat = null; fn(); } };
      stop = scope.after(ms, beat.fn);
    };
    scope.on(document, 'visibilitychange', () => {
      if (document.hidden) stop();
      else if (beat) stop = scope.after(beat.ms, beat.fn);
    });

    const set = (el, name, v) => el.style.setProperty(name, v);
    const row = (i, cls, ...kids) => {
      const el = h('div', { class: `line ${cls}` }, ...kids);
      set(el, '--i', i);
      return el;
    };
    const rows = p.rows.map((r, i) => row(i, r.sw ? 'weave' : '', ...r.c.map((c, l) => {
      const cell = h('span', { class: 'cell' }, c && cellNode(p, c, i, l, paint));
      if (r.sw?.includes(l)) cell.append(draw(car(rivalColour(paint, i), false)), h('b', { class: 'swap' }, l === Math.min(...r.sw) ? '→' : '←'));
      return cell;
    })));
    const others = [...Array(p.lanes).keys()].filter(l => l !== p.lane);
    const rivals = row(-1, 'grid', ...[...Array(p.lanes).keys()].map(l => h('span', { class: 'cell' }, l !== p.lane && draw(car(rivalColour(paint, others.indexOf(l)), false)))));
    const finishLine = row(len, 'finish', crowd(), h('span', { class: 'chequer' }));
    const belt = h('div', { class: 'belt' }, ...rows, rivals, finishLine);
    const me = h('div', { class: 'me', role: 'img', 'aria-label': `Your ${vehicle}` }, draw(rideSvg(ride, { view: 'top' })));
    const lamps = h('div', { class: 'lamps', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
    const lanes = [...Array(p.goal === 'go' ? 1 : p.lanes).keys()].map(l => {
      const b = button(scope, { class: 'lane' }, (_, e) => {
        if (e?.detail === 0) keyboard();
        choose(l);
      });
      set(b, '--l', l);
      return b;
    });
    const road = h('div', { class: 'road' }, h('div', { class: 'kerb left' }), h('div', { class: 'kerb right' }), belt, me, lamps, ...lanes);
    set(road, '--lanes', p.lanes);
    set(road, '--len', len);
    set(me, '--lane', s.lane);

    const hud = h('div', { class: 'hud' });
    const again = map ? button(scope, { class: 'btn quiet again' }, () => restart('Back to the start. Plan your way.'), 'Start again') : null;
    const side = h('div', { class: 'side' }, hud, again);
    const root = h('div', { class: `g g-race${map ? ' map' : ''}${p.goal === 'go' ? ' tap' : ''}` }, side, road);
    ctx.stage.append(root);

    const chip = (cls, label, ...kids) => h('span', { class: `chip ${cls}`, role: 'img', 'aria-label': label }, ...kids);
    function board() {
      const kids = [];
      if (p.goal === 'go' || p.goal === 'finish') kids.push(chip('to', 'Drive to the chequered flag', h('span', { class: 'chequer' })));
      if (p.goal === 'stars') {
        p.rows.forEach((r, i) => {
          if (!r.c.some(c => c?.k === 'star')) return;
          const has = Boolean(s.got & (1 << i));
          kids.push(chip(has ? 'done' : '', has ? 'Star collected' : 'Star to collect', draw(frame(`<path d="${STAR}" class="${has ? 'f-sun' : 'f-foam'} s-ink" stroke-width="4"/>`, 60, 60))));
        });
      }
      if (p.goal === 'flags' || p.goal === 'gates') {
        const list = p.goal === 'gates' ? p.sign : [...Array(p.count).keys()].map(n => n + 1);
        list.forEach((v, i) => {
          const state = i < s.got ? 'done' : i === s.got ? 'next' : '';
          const name = p.goal === 'gates' ? `${v} gate` : `Flag ${v}`;
          kids.push(chip(state, `${name}${state ? `, ${state}` : ''}`, p.goal === 'gates' ? draw(frame(shapeArt(v), 60, 60)) : h('b', {}, String(v)),
            state === 'done' && h('em', {}, '✓')));
        });
      }
      if (p.goal === 'fuel') {
        kids.push(h('p', { class: 'tank' }, 'Fuel ', h('b', {}, String(s.got)), ' of ', h('b', {}, String(p.target))));
        const bar = h('span', { class: 'bar', 'aria-hidden': 'true' }, h('i'));
        set(bar, '--full', Math.min(1, s.got / p.target));
        kids.push(bar);
        if (p.budget != null) kids.push(h('p', { class: 'tank' }, 'Moves left ', h('b', {}, String(p.budget - s.used))));
      }
      hud.replaceChildren(...kids);
    }

    // Lane buttons say what is just ahead in each lane.
    function name() {
      const next = p.rows[s.t];
      lanes.forEach((b, l) => b.setAttribute('aria-label', p.goal === 'go' ? `Go! Drive your ${vehicle}`
        : `Lane ${l + 1} of ${p.lanes}${next ? `. Ahead: ${words(p, next, l, s.t)}` : ''}`));
      // The weaving car is solid where it will be when you reach it, a ghost where it is not.
      rows.forEach((el, i) => {
        const r = p.rows[i];
        if (r.sw) r.sw.forEach(l => el.children[l].classList.toggle('away', r.sw[(s.t + 1) % 2] !== l));
      });
    }
    function place(t, ms) {
      set(road, '--t', t);
      set(road, '--beat', `${ms}ms`);
    }

    // On a whole-track race the taps draw a plan; the ride drives it back when it is finished.
    const clear = () => rows.forEach(el => {
      el.classList.remove('next');
      for (const cell of el.children) cell.classList.remove('planned', 'passed');
    });
    const ahead = () => rows.forEach((el, i) => el.classList.toggle('next', map && i === s.t));

    function driveBack(then) {
      phase = 'lap';
      ctx.guide(null);
      ahead();
      ctx.tell(`Watch your ${vehicle} drive your plan.`);
      audio.vroom?.(1);
      const go = i => {
        if (i === path.length) return then();
        const cell = p.rows[i].c[path[i]];
        set(me, '--lane', path[i]);
        place(i + 1, 300);
        later(300, () => {
          rows[i].children[path[i]].classList.add('passed');
          if (cell) audio.tap();
          go(i + 1);
        });
      };
      later(350, () => go(0));
    }

    const show = level => {
      unpoint(lanes);
      let target = lanes[0];
      if (p.goal !== 'go') {
        const way = solve(p, s);
        target = way ? lanes[way[0]] : again;
      }
      return point(scope, level, target, lanes, () => ctx.tell(target === again ? 'Tap Start again.' : p.goal === 'go' ? `Tap your ${vehicle}.` : 'Tap the ringed lane.'));
    };
    const guide = () => ctx.guide(show);

    function keyboard() {
      if (step || p.goal === 'go') return;
      step = true;
      if (phase === 'run') stop(), beat = null, phase = 'wait';
      if (phase !== 'home') ctx.tell(`The ${vehicle} waits now. Choose left, straight or right.`);
    }
    scope.on(document, 'keydown', e => {
      const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 0 }[e.key];
      if (by === undefined) return;
      e.preventDefault();
      if (p.goal === 'go') return choose(0);
      keyboard();
      // With puddle-free steps, up drives straight on; left and right drive into the next lane.
      choose(Math.max(0, Math.min(p.lanes - 1, want + by)));
    });

    function choose(l) {
      if (phase === 'home' || phase === 'lap' || phase === 'step') return;
      unpoint(lanes);
      if (p.goal === 'go') return away();
      if (step) {
        if (!legal(p, s).includes(l)) {
          const why = blocked(p.rows[s.t], s.t, l) ? 'A car will be there. Pick another lane.'
            : Math.abs(l - s.lane) > 1 ? 'Move one lane at a time.' : 'No moves left. Go straight, or start again.';
          ctx.tell(why);
          return ctx.slip(lanes[l]);
        }
        want = l;
        root.classList.add('go');
        if (map) {
          audio.tap();
          rows[s.t].children[l].classList.add('planned');
          path.push(l);
          s = apply(p, s, l);
          board();
          name();
          ahead();
          if (s.t < len) return guide();
          return driveBack(met(p, s) ? () => home(1) : () => { phase = 'wait'; round(); });
        }
        set(me, '--lane', l);
        phase = 'step';
        audio.tap();
        place(s.t + 1, 450);
        return later(calm ? 250 : 460, () => arrive(l));
      }
      want = l;
      set(me, '--lane', l);
      audio.tap();
      if (phase === 'wait') light();
      guide();
    }

    // Three lamps, then the race runs. The child starts it, so nothing is missed while listening.
    function light() {
      phase = 'run';
      if (root.classList.contains('go')) return run();
      const [a, b, c] = lamps.children;
      a.classList.add('on');
      later(350, () => {
        b.classList.add('on');
        later(350, () => {
          c.classList.add('on');
          root.classList.add('go');
          audio.vroom?.(1);
          run();
        });
      });
    }
    let slow = 0;
    function run() {
      const ms = BEAT[p.level] + slow;
      slow = 0;
      place(s.t + 1, ms);
      later(ms, () => arrive(want));
    }

    function arrive(lane) {
      const before = s;
      const r = p.rows[s.t];
      const cell = r.c[lane];
      s = apply(p, s, lane);
      const hit = BUMPS.includes(cell?.k) || blocked(r, before.t, lane);
      if (hit) {
        slow = 500;
        audio[cell?.k === 'puddle' ? 'splash' : 'thud']?.();
        const drawn = reaction(cell?.k === 'puddle' || cell?.k === 'cone' ? cell.k : 'car');
        me.append(drawn);
        scope.after(800, () => drawn.remove());
        ctx.tell(cell?.k === 'puddle' ? 'Splash! Try a dry lane next time.' : cell?.k === 'cone' ? 'Bump! Steer past the next cone.' : 'Toot! Go round the slow car.');
      }
      if (s.got !== before.got) {
        ctx.good(me);
        if (p.goal !== 'fuel') rows[before.t].children[lane].classList.add('taken');
      } else if (cell?.k === 'flag' && cell.n > s.got) ctx.tell(`Find flag ${s.got + 1} first.`);
      else if (cell?.k === 'gate' && s.got < p.sign.length) ctx.tell(`Look for the ${p.sign[s.got]} gate.`);
      board();
      name();
      if (p.goal !== 'go' && p.goal !== 'finish' && p.goal !== 'fuel' && met(p, s)) return home(len + 1 - s.t);
      if (s.t === len) return met(p, s) ? home(1) : round();
      if (step) {
        phase = 'wait';
        return guide();
      }
      run();
    }

    // The goal is met: drive to the flag.
    function home(left) {
      phase = 'home';
      ctx.guide(null);
      const ms = Math.min(600, 300 * left);
      place(len + 1, ms);
      later(ms, () => {
        root.classList.add('won');
        audio.horn?.();
        ctx.tell(p.goal === 'fuel' ? `Exactly ${p.target}! Over the line!` : 'Hooray! Over the finish line!');
        road.classList.add('leave');
        // Long enough to see who is waiting.
        later(1600, () => ctx.win(road));
      });
    }

    function round() {
      phase = 'lap';
      const line = p.goal === 'fuel' ? `You made ${s.got}, not ${p.target}. Try another way.`
        : p.goal === 'stars' ? 'Round again for the stars you missed.' : 'Round again. You can get the rest.';
      place(len + 1, 450);
      later(600, () => restart(line));
    }

    function restart(line) {
      if (phase === 'home') return;
      stop();
      beat = null;
      s = lap(p, s);
      want = s.lane;
      path = [];
      clear();
      phase = 'wait';
      unpoint(lanes);
      road.classList.add('jump', 'fresh');
      place(0, 0);
      set(me, '--lane', s.lane);
      void road.offsetWidth;
      road.classList.remove('jump');
      scope.after(300, () => road.classList.remove('fresh'));
      if (p.goal === 'stars') rows.forEach((el, i) => p.rows[i].c.forEach((c, l) => el.children[l].classList.toggle('taken', c?.k === 'star' && Boolean(s.got & (1 << i)))));
      board();
      name();
      ahead();
      ctx.tell(line);
      guide();
    }

    // Level 0: one tap and the car drives to the flag.
    function away() {
      root.classList.add('go');
      audio.vroom?.(1);
      s = { ...s, t: len };
      home(len + 1);
    }

    if (p.goal === 'go') {
      set(lanes[0], '--l', p.lane);
      for (const l of lamps.children) l.classList.add('on');
    }
    place(0, 0);
    board();
    name();
    ahead();
    ctx.tell(ask(p, vehicle));
    guide();
  },

  art: () => frame('<rect x="34" width="92" height="112" class="f-stone"/><path d="M34 0V112M126 0V112" class="s-red" fill="none" stroke-width="8" stroke-dasharray="14 14"/>'
    + '<path d="M80 0V112" class="s-foam" fill="none" stroke-width="4" stroke-dasharray="12 12"/>'
    + at2(carArt('red', true), 44, 30, 0.5) + at2(carArt('sea'), 88, 8, 0.5) + at2(flagArt, 120, 46, 0.6), 160, 112),
  scene: () => sceneArt('Three little cars racing to the finish flag', '<rect y="150" width="400" height="64" class="f-stone"/>'
    + '<path d="M0 182H400" class="s-foam" fill="none" stroke-width="4" stroke-dasharray="20 16"/>'
    + at2(flagArt, 300, 90, 1.6) + at2(`<g transform="rotate(90 30 45)">${carArt('red', true)}</g>`, 210, 122, 0.9)
    + at2(`<g transform="rotate(90 30 45)">${carArt('sea')}</g>`, 110, 156, 0.9)),
};
