// Bike Race.  Skill: reading the track ahead and choosing the right move, then planning a whole ride.
// Side view: stretches of dirt track, one picture each, read left to right like a comic.
// Ramp: tap to ride -> hop the logs -> two and three moves -> lay the moves first -> one card does two or three -> energy and forks.
import { h, draw, button } from '../engine/dom.js';
import { int, one, shuffle } from '../engine/random.js';
import { art as frame, point, unpoint, fresh } from '../pals.js';
import { cleanRide, rideArt } from '../vehicle.js';
import { busy } from './park.js';

export const MOVES = { hop: 'Hop', low: 'Low gear', fast: 'Fast', brake: 'Brake' };
// What each stretch asks for, what it costs when energy counts, and the kind line after a miss.
export const KINDS = {
  grass: { name: 'grass' },
  log: { name: 'log', move: 'hop', gain: -2, help: 'Hop gets you over the log.' },
  puddle: { name: 'puddle', move: 'hop', help: 'Hop keeps your socks out of the puddle.' },
  hill: { name: 'hill up', move: 'low', gain: -3, help: 'Low gear helps you up the hill.' },
  down: { name: 'hill down', move: 'brake', gain: 1, help: 'Brake keeps you steady going down.' },
  bend: { name: 'sharp bend', move: 'brake', help: 'Brake before the sharp bend.' },
  ramp: { name: 'ramp', move: 'fast', gain: -1, help: 'Fast carries you off the ramp.' },
  flat: { name: 'flat road', move: 'fast', help: 'Fast is best on the flat road.' },
  apple: { name: 'apple stop', gain: 3 },
};

const ALL = ['log', 'puddle', 'hill', 'down', 'bend', 'ramp', 'flat'];
const PLAN = [
  { mode: 'tap', n: 3 },
  { mode: 'live', kinds: ['log'], n: 2, grass: 4 },
  { mode: 'live', kinds: ['log', 'puddle'], n: 4, grass: 1 },
  { mode: 'live', kinds: ['log', 'puddle', 'hill'], n: 5 },
  { mode: 'live', kinds: ['log', 'puddle', 'hill', 'down', 'bend'], n: 7 },
  { mode: 'plan', kinds: ['log', 'hill', 'down', 'ramp'], n: 5, cards: 5, max: 1 },
  { mode: 'plan', kinds: ALL, n: 7, cards: 7, max: 1 },
  { mode: 'plan', kinds: ALL, n: 8, cards: 5, max: 2 },
  { mode: 'plan', kinds: ALL, n: 12, cards: 6, max: 3 },
  { mode: 'energy', forks: 3, cap: 7, need: 2 },
  { mode: 'energy', forks: 4, cap: 8, need: 3 },
];
export const planFor = level => PLAN[Math.min(level, 10)];
const movesOf = kinds => Object.keys(MOVES).filter(m => kinds.some(k => KINDS[k].move === m));

// The fewest cards that cover these moves when one card may count up to `max` in a row.
export function cardsFor(needs, max) {
  const cards = [];
  for (const m of needs) {
    const last = cards.at(-1);
    if (last && last.m === m && last.n < max) last.n++;
    else cards.push({ m, n: 1 });
  }
  return cards;
}
const needsOf = p => p.track.map(k => KINDS[k].move);
export const expand = cards => cards.flatMap(c => Array(c.n).fill(c.m));

// The next thing worth touching while planning: a move, 'again', 'undo' or 'go'.
export function nextAction(p, cards) {
  const needs = needsOf(p), laid = expand(cards);
  if (laid.some((m, i) => m !== needs[i])) return 'undo';
  if (laid.length >= needs.length) return 'go';
  const rest = needs.slice(laid.length), last = cards.at(-1);
  let taken = 0;
  while (last && taken < p.max - last.n && rest[taken] === last.m) taken++;
  if (cardsFor(rest.slice(taken), p.max).length > p.cards - cards.length) return 'undo';
  return taken ? 'again' : rest[0];
}

// Energy: ride some legs from a full battery. The battery never holds more than `cap`.
export function power(p, picks, cap = p.cap, top = p.cap) {
  let e = top;
  for (let f = 0; f < picks.length; f++) {
    for (const k of p.forks[f][picks[f]]) {
      e = Math.min(cap, e + KINDS[k].gain);
      if (e < 0) return -1;
    }
  }
  return e;
}
const picksFor = n => Array.from({ length: 1 << n }, (_, i) => Array.from({ length: n }, (_, f) => (i >> f) & 1));
export const stars = (p, picks) => picks.reduce((sum, s, f) => sum + p.stars[f][s], 0);
// The ways that reach the banner: energy never runs out and enough stars are picked up.
export const routes = (p, cap = p.cap) => picksFor(p.forks.length).filter(picks => power(p, picks, cap) >= 0 && stars(p, picks) >= p.need);
// Two easy habits, fork by fork: keep the most energy, or grab every star.
export function greedy(p, byStars = false) {
  const picks = [];
  for (let f = 0; f < p.forks.length; f++) {
    const [a, b] = [0, 1].map(s => power(p, [...picks, s]) + (byStars ? 100 * p.stars[f][s] : 0));
    picks.push(b > a ? 1 : 0);
  }
  return picks;
}
const works = (p, picks) => power(p, picks) >= 0 && stars(p, picks) >= p.need;

const LEGS = ['log', 'log', 'hill', 'hill', 'ramp', 'down', 'apple'];
function tryEnergy(rng, plan) {
  const leg = () => [one(rng, LEGS), one(rng, LEGS)];
  const p = {
    mode: 'energy', cap: plan.cap, need: plan.need,
    forks: Array.from({ length: plan.forks }, () => [leg(), leg()]),
    stars: Array.from({ length: plan.forks }, () => shuffle(rng, [1, int(rng, 0, 4) ? 0 : 1])),
  };
  if (p.forks.some(([a, b]) => String([...a].sort()) === String([...b].sort()))) return null;
  if (routes(p).length !== 1 || works(p, greedy(p)) || works(p, greedy(p, true))) return null;
  // At the last level the size of the battery matters too: a bigger one would open more ways.
  if (plan.forks > 3 && routes(p, 99).length < 2) return null;
  return p;
}

function compose(rng, level) {
  const plan = planFor(level);
  if (plan.mode === 'tap') return { mode: 'tap', track: Array.from({ length: plan.n }, () => one(rng, ['grass', 'log', 'puddle', 'hill', 'down'])) };
  if (plan.mode === 'energy') {
    for (let i = 0; i < 20000; i++) {
      const p = tryEnergy(rng, plan);
      if (p) return p;
    }
    throw new Error('bikes: could not lay the forks');
  }
  const moves = movesOf(plan.kinds);
  const kind = m => one(rng, plan.kinds.filter(k => KINDS[k].move === m));
  for (let i = 0; i < 4000; i++) {
    let needs;
    if (plan.mode === 'plan' && plan.max > 1) {
      // Exactly `cards` runs, so the cards only just cover the track.
      const lengths = Array(plan.cards).fill(1);
      for (let left = plan.n - plan.cards; left > 0;) {
        const j = int(rng, 0, plan.cards - 1);
        if (lengths[j] < plan.max) { lengths[j]++; left--; }
      }
      let last = null;
      needs = lengths.flatMap(len => Array(len).fill(last = one(rng, moves.filter(m => m !== last))));
    } else {
      needs = Array.from({ length: plan.n }, () => one(rng, moves));
    }
    if (moves.some(m => !needs.includes(m))) continue;
    const track = needs.map(kind);
    if (plan.mode === 'plan') return { mode: 'plan', track, moves, cards: plan.cards, max: plan.max };
    const all = shuffle(rng, [...track, ...Array(plan.grass ?? 0).fill('grass')]);
    return { mode: 'live', track: all, moves };
  }
  throw new Error('bikes: could not lay a track');
}

/* ---- drawing ---- */
const stroke = (d, cls, w) => `<path d="${d}" class="${cls}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const solid = (d, cls, w = 3) => `<path d="${d}" class="${cls} s-ink" stroke-width="${w}" stroke-linejoin="round"/>`;
const GROUND = '<rect y="70" width="100" height="20" class="f-moss"/><rect y="70" width="100" height="7" class="f-wood"/>';
const FEATURE = {
  grass: GROUND + stroke('M20 70l-4-9M22 70l3-10M68 70l-3-8M70 70l5-9', 's-leaf', 4),
  log: GROUND + solid('M44 50h26a9 12 0 0 1 0 24H44Z', 'f-wood') + '<ellipse cx="44" cy="62" rx="9" ry="12" class="f-sand s-ink" stroke-width="3"/><circle cx="44" cy="62" r="3" class="f-wood"/>',
  puddle: GROUND + '<ellipse cx="55" cy="73" rx="30" ry="8" class="f-sea s-ink" stroke-width="3"/>' + stroke('M42 72q7-4 13 0t13 0', 's-foam', 3),
  hill: '<rect y="70" width="100" height="20" class="f-moss"/>' + solid('M0 70L84 26H100V90H0Z', 'f-moss') + stroke('M2 70L84 27H100', 's-sand', 6) + stroke('M34 30L56 18M56 18l-12 0M56 18l-5 11', 's-ink', 5),
  down: '<rect y="70" width="100" height="20" class="f-moss"/>' + solid('M0 26H16L100 70V90H0Z', 'f-moss') + stroke('M0 27H16L98 70', 's-sand', 6) + stroke('M44 18L66 30M66 30l-12 1M66 30l-5-11', 's-ink', 5),
  bend: GROUND + stroke('M62 70V46', 's-ink', 5) + solid('M62 10L84 30 62 50 40 30Z', 'f-sun') + stroke('M54 40V30q0-8 8-8h9M66 16l6 6-6 6', 's-ink', 4),
  ramp: GROUND + solid('M24 70L68 42V70Z', 'f-sand') + stroke('M40 70V61M54 70V52', 's-ink', 3),
  flat: GROUND + stroke('M8 73.5h14M38 73.5h14M68 73.5h14', 's-foam', 4) + stroke('M26 38h30M18 50h24M40 26h30', 's-sea', 4),
  apple: GROUND + stroke('M58 70V36', 's-ink', 5) + '<circle cx="58" cy="30" r="17" class="f-red s-ink" stroke-width="3"/>' + stroke('M58 14q2-8 9-9', 's-leaf', 5),
};
const tileArt = kind => frame('<rect width="100" height="90" class="f-sky"/>' + FEATURE[kind], 100, 90);
const wheel = x => `<g class="wheel"><circle cx="${x}" cy="47" r="11" class="f-foam s-ink" stroke-width="4"/>${stroke(`M${x - 8} 47h16M${x} 39v16`, 's-stone', 2.5)}</g>`;
// The child's own bike with the child on it. A child who built a car gets a bicycle painted to match.
const HIPS = [17, 24, 21, 19];
export const bikeOf = ride => {
  const r = cleanRide(ride);
  return r.kind === 'bike' ? r : { ...r, kind: 'bike', body: 0 };
};
function riderSvg(bike, helmet) {
  const y = HIPS[bike.body];
  return rideArt(bike, { view: 'side' })
    + stroke(`M36 ${y}L45 ${y + 14}L50 46`, 's-navy', 6) + stroke(`M36 ${y}L47 ${y - 17}`, 's-navy', 9) + stroke(`M46 ${y - 14}L56 ${y - 5}L65 17`, 's-sand', 4.5)
    + `<circle cx="51" cy="${y - 24}" r="8" class="f-sand s-ink" stroke-width="2.5"/><circle cx="54" cy="${y - 24}" r="1.5" class="f-ink"/>`
    + solid(`M40 ${y - 24}a11 10 0 0 1 22-2L40 ${y - 24}Z`, helmet, 2.5);
}
const riderArt = (ride, helmet = ride.colour === 2 ? 'f-plum' : 'f-sun') => frame(`<g transform="translate(6 26)">${riderSvg(ride, helmet)}</g>`, 110, 88);
const PUFFS = frame('<circle cx="18" cy="70" r="12" class="f-foam s-ink" stroke-width="2.5"/><circle cx="34" cy="78" r="9" class="f-foam s-ink" stroke-width="2.5"/><circle cx="92" cy="72" r="11" class="f-foam s-ink" stroke-width="2.5"/>', 110, 88);
const ARCH = '<rect width="100" height="90" class="f-sky"/>' + GROUND + stroke('M10 70V14M90 70V14', 's-ink', 5)
  + '<rect x="10" y="10" width="80" height="22" class="f-foam s-ink" stroke-width="3"/>'
  + [0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${10 + i * 10}" y="${i % 2 ? 21 : 10}" width="10" height="11" class="f-ink"/>`).join('');
const friend = (colour, at) => `<g transform="${at}">${riderSvg(cleanRide({ kind: 'bike', colour }), 'f-sun')}</g>`;
const BANNER = ARCH + friend(1, 'translate(14 38) scale(.55)') + friend(4, 'translate(52 40) scale(.52)');
// On the track the banner keeps its left side clear, so the child can pull up beside a friend and hide nobody.
const FINISH = ARCH + friend(4, 'translate(50 42) scale(.48)');
const START = '<rect width="100" height="90" class="f-sky"/>' + GROUND + stroke('M88 70V30', 's-ink', 4) + solid('M88 30L62 38 88 46Z', 'f-leaf');
const ICON = {
  hop: GROUND + solid('M40 56h20a7 8 0 0 1 0 16H40Z', 'f-wood') + stroke('M16 62Q50 2 84 58M84 58l-13-6M84 58l1-15', 's-ink', 6),
  low: GROUND + solid('M4 70L96 30V70Z', 'f-moss') + '<circle cx="34" cy="28" r="17" class="f-sun s-ink" stroke-width="8" stroke-dasharray="7 6"/><circle cx="34" cy="28" r="6" class="f-foam s-ink" stroke-width="3"/>',
  fast: GROUND + stroke('M18 20l24 22-24 22M48 20l24 22-24 22', 's-ink', 9),
  brake: GROUND + '<circle cx="50" cy="38" r="28" class="f-red s-ink" stroke-width="4"/><rect x="34" y="33" width="32" height="10" class="f-foam"/>',
  again: stroke('M72 45a22 22 0 1 1-8-17M66 12v18H48', 's-ink', 9),
  undo: stroke('M26 40h30a19 19 0 0 1 0 38H40M38 24L22 40l16 16', 's-ink', 9),
  go: solid('M28 14L80 45 28 76Z', 'f-leaf', 5),
};
const icon = id => frame(ICON[id], 100, 90);
const starArt = frame('<path d="M25 3l6 15 16 1-12 10 4 17-14-9-14 9 4-17L3 19l16-1Z" class="f-sun s-ink" stroke-width="3" stroke-linejoin="round"/>', 50, 50);
const NTH = ['top', 'bottom'];

export default {
  id: 'bikes',
  title: 'Bike Race',
  family: 'cars',
  place: 'Winding Road',
  skill: 'Reads the track ahead and picks the right move. Later, plans a whole ride and saves energy for the finish.',
  tip: 'On a walk, say what is coming next and what your body should do: hop, slow down, go.',
  free: false,
  top: 10,
  voice: 'cars',
  paper: 'cars',
  close: 'What a ride! Everyone reached the banner.',
  ask: 'What would you do before a big hill?',

  art() { return this.scene(); },
  scene() { return frame(BANNER, 100, 90); },

  make(level, rng) {
    return fresh(`bikes${level}`, () => compose(rng, level));
  },

  verify(p, level) {
    const plan = planFor(level);
    const fail = why => { throw new Error(`bikes: ${why}`); };
    if (p.mode !== plan.mode) fail('wrong kind of ride');
    if (p.mode === 'energy') {
      if (p.cap !== plan.cap || p.need !== plan.need || p.forks?.length !== plan.forks || p.stars?.length !== plan.forks) fail('wrong forks');
      if (p.forks.some(f => f.length !== 2 || f.some(l => l.length !== 2 || l.some(k => KINDS[k]?.gain == null)))) fail('wrong path');
      if (routes(p).length !== 1) fail('not exactly one way');
      if (works(p, greedy(p)) || works(p, greedy(p, true))) fail('the obvious way works');
      return true;
    }
    if (p.track?.length !== plan.n + (plan.grass ?? 0) || p.track.some(k => !KINDS[k])) fail('wrong track');
    if (p.mode === 'tap') return true;
    if (p.track.some(k => k !== 'grass' && !plan.kinds.includes(k)) || p.track.filter(k => k !== 'grass').length !== plan.n) fail('wrong stretches');
    if (String(p.moves) !== String(movesOf(plan.kinds))) fail('wrong moves');
    if (p.moves.some(m => !needsOf(p).includes(m))) fail('a move never used');
    if (p.mode === 'plan') {
      if (p.cards !== plan.cards || p.max !== plan.max) fail('wrong cards');
      if (cardsFor(needsOf(p), p.max).length !== p.cards) fail('cards do not fit');
    }
    return true;
  },

  mount(ctx, p) {
    const { scope, audio } = ctx;
    const planning = p.mode === 'plan', forked = p.mode === 'energy';
    const n = forked ? 0 : p.track.length;
    const picks = [], cards = [], tiles = [], legs = [], paths = [], slots = [], marks = [], moveBtn = {};
    let pos = 0, phase = 'play', held = null, misses = 0, forkAt = 0;

    const calm = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      || globalThis.document?.documentElement?.classList.contains('calm');
    // A beat of the ride. A hidden page keeps it until someone looks again.
    const later = (ms, fn) => scope.after(ms, () => (globalThis.document?.hidden ? (held = fn) : fn()));
    if (globalThis.document?.addEventListener) {
      scope.on(document, 'visibilitychange', () => {
        const fn = held;
        if (document.hidden || !fn) return;
        held = null;
        fn();
      });
    }

    const bike = bikeOf(ctx.ride);
    const rider = h('span', { class: 'rider', role: 'img', 'aria-label': 'You, on your bike' }, draw(riderArt(bike)));
    const pal = h('span', { class: 'pal' }, draw(riderArt({ kind: 'bike', body: 0, colour: bike.colour === 1 ? 3 : 1, wheels: 0, flag: 0 }, 'f-foam')));
    const act = (cls, label, pictureId, fn, word = label) => button(scope, { class: `act ${cls}`, 'aria-label': label }, fn,
      draw(pictureId === 'ride' ? riderArt(bike) : icon(pictureId)), ctx.level ? h('span', { class: 'word' }, word) : null);

    // Take the rider to a new holder. It only ever glides forwards along one row. Onto the next row it
    // rides off to the right, then rides in from the left; going back, it fades out and in where it stands.
    let trip = 0, leaving = null;
    const travel = (holder, how) => {
      const run = ++trip;
      leaving?.cancel?.();
      leaving = null;
      const from = rider.getBoundingClientRect?.();
      const to = holder.getBoundingClientRect?.();
      const here = rider.parentNode?.getBoundingClientRect?.();
      const roll = ms => {
        rider.classList.add('riding');
        scope.after(ms, () => { if (run === trip) rider.classList.remove('riding'); });
      };
      audio.tap?.();
      if (calm() || !from || !to || !here || !rider.animate) {
        holder.append(rider);
        rider.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
        return calm() ? 300 : 450;
      }
      const lift = how === 'hop' ? -(from.height ?? 40) * 0.6 : 0;
      const forward = to.left > here.left;
      if (forward && Math.abs(to.top - here.top) < (to.height ?? 0) / 2) {
        holder.append(rider);
        const now = rider.getBoundingClientRect();
        const x = from.left - now.left, y = from.top - now.top;
        roll(450);
        rider.animate([
          { transform: `translate(${x}px, ${y}px)` },
          { transform: `translate(${x / 2}px, ${y / 2 + lift}px)` },
          { transform: 'translate(0px, 0px)' },
        ], { duration: 450, easing: 'ease-in-out' });
        return 450;
      }
      const onward = to.top > here.top + (to.height ?? 0) / 2 || forward;
      const off = onward ? 'translate(30%, 0%)' : 'translate(0%, 0%)';
      roll(700);
      leaving = rider.animate([{ transform: 'translate(0%, 0%)', opacity: 1 }, { transform: off, opacity: 0 }],
        { duration: 300, easing: 'ease-in', fill: 'forwards' });
      scope.after(300, () => {
        if (run !== trip) return;
        holder.append(rider);
        leaving?.cancel?.();
        leaving = null;
        rider.animate([
          { transform: onward ? 'translate(-30%, 0%)' : 'translate(0%, 0%)', opacity: 0 },
          { transform: onward && how === 'hop' ? 'translate(-15%, -50%)' : onward ? 'translate(-15%, 0%)' : 'translate(0%, 0%)', opacity: 1 },
          { transform: 'translate(0%, 0%)', opacity: 1 },
        ], { duration: 400, easing: 'ease-out' });
      });
      return 700;
    };
    // A missed move: a little dust round the wheels, and the bike stays upright.
    const bump = () => {
      const dust = h('span', { class: 'dust', 'aria-hidden': 'true' }, draw(PUFFS));
      rider.append(dust);
      scope.after(800, () => dust.remove?.());
    };
    const miss = (el, line) => {
      misses++;
      bump();
      ctx.tell(line);
      ctx.slip(el);
    };

    const root = h('div', { class: `g g-bikes ${p.mode}` });
    let course, finishTile, startTile, battery, goBtn, againBtn, undoBtn, rideBtn;

    function finish() {
      phase = 'done';
      ctx.guide(null);
      const ms = travel(finishTile);
      tiles.forEach(t => t.classList.remove('next'));
      ctx.tell('You all reached the banner. What a ride!');
      audio.horn?.();
      later(ms + 800, () => ctx.win(course));
    }

    /* ---- the track of stretches ---- */
    if (!forked) {
      const count = n + 2;
      const narrow = count <= 4 ? count : count <= 6 ? 3 : 4;
      const wide = count <= 7 ? count : Math.ceil(count / 2);
      const low = count <= 5 ? count : Math.ceil(count / 2); // a short landscape screen: never more than two rows
      course = h('div', { class: 'course', style: { '--cn': narrow, '--rn': Math.ceil(count / narrow), '--cw': wide, '--rw': Math.ceil(count / wide), '--cl': low, '--rl': Math.ceil(count / low) } });
      startTile = h('div', { class: 'tile', role: 'img', 'aria-label': 'Start' }, draw(frame(START, 100, 90)));
      p.track.forEach((k, i) => {
        tiles[i] = h('div', { class: 'tile', role: 'img', 'aria-label': `Stretch ${i + 1}: ${KINDS[k].name}` }, draw(tileArt(k)));
        tiles[i].setAttribute('data-ground', k); // the other rider stands on this tile's own ground
        if (planning) tiles[i].append(marks[i] = h('span', { class: 'mark', 'aria-hidden': 'true' }));
      });
      finishTile = h('div', { class: 'tile finish', role: 'img', 'aria-label': 'Finish banner, with your friend' }, draw(frame(FINISH, 100, 90)));
      course.append(startTile, ...tiles, finishTile);
      startTile.append(rider);
      root.append(h('div', { class: 'view' }, course));
    }
    // The tile of stretch i, or the start when nothing is behind yet.
    const at = i => (i ? tiles[i - 1] : startTile);
    const rival = () => {
      (tiles[pos] ?? finishTile).append(pal);
      if (!calm()) pal.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    };
    const ahead = () => tiles.forEach((t, i) => t.classList[i === pos && phase === 'play' ? 'add' : 'remove']('next'));

    function advance(how) {
      pos++;
      misses = 0;
      const ms = travel(at(pos), how);
      rival();
      return ms;
    }

    /* ---- level 0: tap the bike ---- */
    if (p.mode === 'tap') {
      rideBtn = act('ride', 'Ride', 'ride', el => {
        if (phase !== 'play') return busy(ctx, el);
        unpoint([rideBtn]);
        const ms = advance('roll');
        ctx.good(el);
        if (pos === n) { phase = 'ride'; later(ms, finish); } else ctx.guide(show);
      });
      root.append(h('div', { class: 'panel' }, h('div', { class: 'moves' }, rideBtn)));
    }

    /* ---- levels 1-4: one move at a time; grass rolls by itself ---- */
    function arrive() {
      if (pos === n) return finish();
      if (p.track[pos] === 'grass') {
        phase = 'ride';
        ahead();
        return later(500, () => later(advance('roll'), arrive));
      }
      phase = 'play';
      ahead();
      ctx.guide(show);
    }
    function ride(el, move) {
      if (phase !== 'play') return busy(ctx, el);
      unpoint(Object.values(moveBtn));
      const k = KINDS[p.track[pos]];
      if (move !== k.move) return miss(el, k.help);
      phase = 'ride';
      ctx.guide(null);
      const ms = advance(move);
      ctx.good(el);
      ahead();
      later(ms, arrive);
    }

    /* ---- levels 5-8: lay the moves, then watch ---- */
    const controls = () => [...Object.values(moveBtn), againBtn, undoBtn, goBtn].filter(Boolean);
    function showCards() {
      const laid = expand(cards);
      slots.forEach((slot, i) => {
        const c = cards[i];
        slot.className = `slot${c ? ' full' : ''}`;
        slot.setAttribute('aria-label', c ? `Card ${i + 1}: ${MOVES[c.m]}${c.n > 1 ? `, ${c.n} times` : ''}` : `Card ${i + 1}, empty`);
        slot.replaceChildren(...(c ? [draw(icon(c.m)), h('span', { class: 'times' }, c.n > 1 ? `x${c.n}` : '')] : [h('span', { class: 'times' }, `${i + 1}`)]));
      });
      marks.forEach((m, i) => m.replaceChildren(...(laid[i] ? [draw(icon(laid[i]))] : [])));
    }
    function lay(el, move) {
      if (phase !== 'play') return busy(ctx, el);
      unpoint(controls());
      if (cards.length >= p.cards) {
        ctx.tell(p.max > 1 ? 'All cards are used. Tap Again, Go or Undo.' : 'All cards are full. Tap Go or Undo.');
        return busy(ctx, el);
      }
      cards.push({ m: move, n: 1 });
      audio.tap?.();
      showCards();
      ctx.guide(show);
    }
    function again(el) {
      if (phase !== 'play') return busy(ctx, el);
      unpoint(controls());
      const last = cards.at(-1);
      if (!last || last.n >= p.max) {
        ctx.tell(last ? 'That card is full. Pick a move.' : 'Pick a move first, then tap Again.');
        return busy(ctx, el);
      }
      last.n++;
      audio.tap?.();
      showCards();
      ctx.guide(show);
    }
    function undo(el) {
      if (phase !== 'play') return busy(ctx, el);
      unpoint(controls());
      const last = cards.at(-1);
      if (!last) return busy(ctx, el);
      if (--last.n === 0) cards.pop();
      audio.tap?.();
      showCards();
      const back = Math.min(pos, expand(cards).length);
      if (back !== pos) { pos = back; travel(at(pos)); rival(); }
      ctx.guide(show);
    }
    function go(el) {
      if (phase !== 'play') return busy(ctx, el);
      unpoint(controls());
      if (expand(cards).length <= pos) {
        ctx.tell('Tap a move for the next stretch first.');
        return busy(ctx, el);
      }
      phase = 'ride';
      ctx.guide(null);
      const stop = () => { phase = 'play'; ctx.guide(show); };
      const beat = () => {
        if (pos === n) return finish();
        const laid = expand(cards), move = laid[pos], k = KINDS[p.track[pos]];
        if (!move) {
          ctx.tell(cards.length < p.cards ? 'Add more moves, then tap Go.' : 'No cards left. Tap Undo, then use Again.');
          return stop();
        }
        if (move !== k.move) {
          // Keep the cards that worked; the rest come off.
          let left = pos;
          const keep = [];
          for (const c of cards) if (left > 0) { keep.push({ m: c.m, n: Math.min(c.n, left) }); left -= c.n; }
          cards.length = 0;
          cards.push(...keep);
          showCards();
          miss(el, k.help);
          return later(700, stop);
        }
        later(advance(move) + 100, beat);
      };
      beat();
    }

    /* ---- levels 9-10: forks and energy ---- */
    const meter = (e, got = 0) => {
      battery.setAttribute('aria-label', `Energy ${e} of ${p.cap}. Stars ${got} of ${p.need}.`);
      battery.replaceChildren(
        h('span', { class: 'word' }, `Energy ${e}`), ...Array.from({ length: p.cap }, (_, i) => h('span', { class: `cell${i < e ? ' on' : ''}` })),
        h('span', { class: 'word goal' }, `Stars ${got}/${p.need}`), ...Array.from({ length: p.need }, (_, i) => h('span', { class: `want${i < got ? ' got' : ''}` }, draw(starArt))));
    };
    const choose = () => paths.forEach((pair, f) => pair.forEach((b, s) => b.setAttribute('aria-pressed', picks[f] === s ? 'true' : 'false')));
    function pick(el, f, s) {
      if (phase !== 'play') return busy(ctx, el);
      if (f < forkAt) {
        ctx.tell('You rode past that fork. Choose a later one.');
        return busy(ctx, el);
      }
      unpoint([...paths.flat(), goBtn]);
      picks[f] = s;
      choose();
      audio.tap?.();
      ctx.guide(show);
    }
    function set(el) {
      if (phase !== 'play') return busy(ctx, el);
      unpoint([...paths.flat(), goBtn]);
      const empty = p.forks.findIndex((_, f) => picks[f] == null);
      if (empty >= 0) {
        ctx.tell(`Choose a path at fork ${empty + 1} first.`);
        return busy(ctx, el);
      }
      phase = 'ride';
      ctx.guide(null);
      let f = forkAt, j = 0, e = power(p, picks.slice(0, f)), got = stars(p, picks.slice(0, f));
      // Back to just before the first fork that has to change.
      const retry = line => {
        const good = routes(p)[0];
        const bad = Math.max(forkAt, picks.findIndex((s, i) => s !== good[i]));
        miss(el, `${line} Change fork ${bad + 1}.`);
        later(900, () => {
          forkAt = bad;
          picks.length = bad;
          choose();
          travel(bad ? legs[bad - 1][picks[bad - 1]][1] : startTile);
          meter(power(p, picks), stars(p, picks));
          phase = 'play';
          ctx.guide(show);
        });
      };
      const beat = () => {
        if (f === p.forks.length) return got >= p.need ? finish() : retry(`You need ${p.need} stars.`);
        e = Math.min(p.cap, e + KINDS[p.forks[f][picks[f]][j]].gain);
        const ms = travel(legs[f][picks[f]][j]);
        if (j === 1) got += p.stars[f][picks[f]];
        meter(Math.max(0, e), got);
        if (e < 0) return retry('Your energy ran out.');
        if (++j === 2) { j = 0; f++; }
        later(ms + 150, beat);
      };
      beat();
    }
    if (forked) {
      startTile = h('span', { class: 'start', role: 'img', 'aria-label': 'Start' });
      finishTile = h('span', { class: 'end', role: 'img', 'aria-label': 'Finish banner' }, draw(frame(FINISH, 100, 90)));
      battery = h('div', { class: 'battery', role: 'img' });
      startTile.append(rider);
      meter(p.cap);
      const forks = h('div', { class: 'forks' });
      p.forks.forEach((fork, f) => {
        legs[f] = [];
        paths[f] = fork.map((leg, s) => {
          legs[f][s] = leg.map(k => h('span', { class: 'mini' }, draw(tileArt(k)), h('span', { class: 'cost' }, `${KINDS[k].gain > 0 ? '+' : '−'}${Math.abs(KINDS[k].gain)}`)));
          const words = leg.map(k => `${KINDS[k].name} ${KINDS[k].gain > 0 ? 'gives' : 'costs'} ${Math.abs(KINDS[k].gain)}`).join(', then ');
          const star = p.stars[f][s] ? h('span', { class: 'star', 'aria-hidden': 'true' }, draw(starArt)) : null;
          return button(scope, { class: 'path', 'aria-label': `Fork ${f + 1}, ${NTH[s]} path: ${words}${star ? ', with a star' : ''}`, 'aria-pressed': 'false' }, el => pick(el, f, s), ...legs[f][s], star);
        });
        forks.append(h('div', { class: 'fork', role: 'group', 'aria-label': `Fork ${f + 1}` }, h('span', { class: 'num' }, `${f + 1}`), ...paths[f]));
      });
      course = h('div', { class: 'course', style: { '--f': p.forks.length } }, h('div', { class: 'top' }, startTile, battery, finishTile), forks);
      goBtn = act('go', 'Go', 'go', set);
      root.append(h('div', { class: 'view' }, course), h('div', { class: 'panel' }, h('div', { class: 'moves' }, goBtn)));
    } else if (p.mode !== 'tap') {
      for (const m of p.moves) moveBtn[m] = act('move', MOVES[m], m, el => (planning ? lay(el, m) : ride(el, m)));
      const panel = h('div', { class: 'panel' });
      if (planning) {
        const row = h('div', { class: 'cards', role: 'group', 'aria-label': 'Your cards' });
        for (let i = 0; i < p.cards; i++) slots.push(h('div', { role: 'img' }));
        row.append(...slots);
        panel.append(row);
      }
      panel.append(h('div', { class: 'moves' }, ...Object.values(moveBtn)));
      if (planning) {
        againBtn = p.max > 1 ? act('again', 'Again', 'again', again) : null;
        undoBtn = act('undo', 'Undo', 'undo', undo);
        goBtn = act('go', 'Go', 'go', go);
        panel.append(h('div', { class: 'actions' }, ...[againBtn, undoBtn, goBtn].filter(Boolean)));
        showCards();
      }
      root.append(panel);
    }
    ctx.stage.append(root);

    /* ---- what to do, and the next real thing to touch ---- */
    const target = () => {
      if (phase !== 'play') return null;
      if (p.mode === 'tap') return rideBtn;
      if (p.mode === 'live') return moveBtn[KINDS[p.track[pos]]?.move];
      if (planning) {
        const a = nextAction(p, cards);
        return { again: againBtn, undo: undoBtn, go: goBtn }[a] ?? moveBtn[a];
      }
      const good = routes(p)[0];
      const f = good.findIndex((s, i) => picks[i] !== s);
      return f < 0 ? goBtn : paths[f][good[f]];
    };
    function show(step) {
      const el = target();
      const all = p.mode === 'tap' ? [rideBtn] : forked ? [...paths.flat(), goBtn] : controls();
      unpoint(all);
      return point(scope, step, el, all, () => ctx.tell(el === goBtn ? 'Tap Go.' : 'Tap the button with the ring.'));
    }

    const level = ctx.level;
    ctx.tell({
      tap: 'Tap the bike to ride.',
      live: p.moves?.length === 1 ? (level < 2 ? 'Tap Hop to jump the log.' : 'Tap Hop to jump logs and puddles.')
        : p.moves?.length === 2 ? 'Tap Hop for logs. Tap Low gear for hills.'
          : 'Tap the button for what is ahead. Brake for bends and downhills.',
      plan: p.max === 1 ? `Tap one move for each stretch, then Go.${level > 5 ? ' Brake is for bends too.' : ''}`
        : p.max === 2 ? 'Lay moves, tap Go. Again does the last card twice.' : 'Lay moves, tap Go. Again repeats the last card.',
      energy: `Tap one path at each fork, then Go. Bring ${p.need} stars.`,
    }[p.mode]);

    if (p.mode === 'live') arrive();
    else { if (p.mode === 'tap') rival(); ctx.guide(show); }
  },
};
