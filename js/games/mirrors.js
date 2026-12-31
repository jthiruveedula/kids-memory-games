// Starlight Mirrors.  Skill: following a line of light ahead in the mind, then turning mirrors to steer it.
// Tap a mirror and it flips between / and \. A round is done when every sleeping star is awake.
// Levels 1-10: more mirrors, more stars. 11-12: splitting mirrors. 13-16: coloured crystals and coloured stars.
import { h, draw, button } from '../engine/dom.js';
import { int, one, shuffle } from '../engine/random.js';
import { art as frame, sceneArt, point, unpoint, fresh } from '../pals.js';

// ---- rules: pure, no DOM ----
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // east, south, west, north
const HEADING = ['right', 'down', 'left', 'up'];
// Where light goes after a mirror leaning / (0) or \ (1).
export const BEND = [[3, 2, 1, 0], [1, 0, 3, 2]];
const COLOURS = ['rose', 'leaf'];
const COLOUR_WORD = { rose: 'pink', leaf: 'green' };

// [grid, turns, stars, splitters, colours, spare mirrors, asteroids, fewest turns to finish]
export const LEVELS = [
  [4, 1, 1, 0, 0, 0, 1, 1], [4, 2, 1, 0, 0, 0, 2, 1], [5, 2, 1, 0, 0, 1, 2, 2], [5, 3, 1, 0, 0, 1, 3, 2],
  [5, 3, 2, 0, 0, 1, 3, 2], [5, 4, 2, 0, 0, 2, 3, 3], [6, 4, 2, 0, 0, 2, 4, 3], [6, 5, 2, 0, 0, 2, 4, 3],
  [6, 5, 3, 0, 0, 2, 5, 4], [6, 6, 3, 0, 0, 3, 5, 4], [6, 4, 2, 1, 0, 1, 4, 3], [6, 5, 3, 1, 0, 2, 4, 4],
  [6, 4, 2, 0, 1, 2, 3, 3], [6, 4, 2, 1, 1, 2, 3, 3], [6, 4, 2, 1, 2, 2, 3, 4], [6, 4, 3, 2, 2, 2, 3, 4],
];
const TOP = LEVELS.length;
const levelOf = level => Math.min(TOP, Math.max(1, Math.floor(level) || 1));
const inside = (x, y, n) => x >= 0 && y >= 0 && x < n && y < n;
const mapOf = puzzle => {
  const at = new Map(), put = (kind, list) => list.forEach((o, i) => at.set(o.y * puzzle.n + o.x, { kind, i, o }));
  put('mirror', puzzle.mirrors); put('star', puzzle.stars); put('rock', puzzle.rocks); put('filter', puzzle.filters);
  put('source', [puzzle.source]);
  return at;
};

// Follows the light. turns[i] is how mirror i leans now.
export function trace(puzzle, turns, at = mapOf(puzzle)) {
  const { n, source } = puzzle;
  const lines = [], lit = new Set(), touched = new Set(), cells = new Set(), seen = new Set();
  const queue = [{ x: source.x, y: source.y, d: source.d, c: null }];
  while (queue.length) {
    let { x, y, d, c } = queue.pop();
    let from = [x, y];
    const stop = (tx, ty) => lines.push({ x1: from[0], y1: from[1], x2: tx, y2: ty, c });
    for (;;) {
      const [dx, dy] = DIRS[d];
      x += dx; y += dy;
      if (!inside(x, y, n)) { stop(x - dx / 2, y - dy / 2); break; }
      // Each way through a square is followed once, so a loop of mirrors ends.
      const key = `${x},${y},${d},${c}`;
      if (seen.has(key)) { stop(x, y); break; }
      seen.add(key);
      cells.add(y * n + x);
      const here = at.get(y * n + x);
      if (!here) continue;
      if (here.kind === 'star') {
        if (!here.o.c || here.o.c === c) lit.add(here.i);
      } else if (here.kind === 'mirror') {
        touched.add(here.i);
        stop(x, y);
        if (here.o.split) queue.push({ x, y, d, c });
        d = BEND[turns[here.i]][d];
        from = [x, y];
      } else if (here.kind === 'filter') {
        stop(x, y);
        c = here.o.c;
        from = [x, y];
      } else { stop(x - dx * 0.34, y - dy * 0.34); break; }
    }
  }
  return { lines, lit, touched, cells };
}

export const solved = (puzzle, turns) => trace(puzzle, turns).lit.size === puzzle.stars.length;

// Every way of leaning the mirrors that wakes all the stars, as bit masks. At most a few thousand to try.
function answers(puzzle) {
  const at = mapOf(puzzle), m = puzzle.mirrors.length, out = [], turns = new Array(m);
  for (let mask = 0; mask < 1 << m; mask++) {
    for (let i = 0; i < m; i++) turns[i] = (mask >> i) & 1;
    if (trace(puzzle, turns, at).lit.size === puzzle.stars.length) out.push(mask);
  }
  return out;
}
const bits = v => { let n = 0; for (; v; v &= v - 1) n++; return n; };
const maskOf = turns => turns.reduce((m, t, i) => m | (t << i), 0);
const fewest = (masks, mask) => masks.reduce((best, a) => Math.min(best, bits(a ^ mask)), Infinity);

// The finished board that needs the fewest turns from here, or null.
export function solve(puzzle, turns) {
  const now = maskOf(turns);
  let best = null;
  for (const a of answers(puzzle)) if (best === null || bits(a ^ now) < bits(best ^ now)) best = a;
  return best === null ? null : turns.map((_, i) => (best >> i) & 1);
}

// ---- making: lay the light first, then hide it by turning mirrors ----
// What happens along each branch of light, in order. Every branch ends on a star.
function plans(rng, turns, stars, splits, colours) {
  const list = Array.from({ length: splits + 1 }, () => []);
  for (let i = 0; i < turns; i++) list[i === 0 ? 0 : int(rng, 0, splits)].push('M');
  for (let i = splits + 1; i < stars; i++) list[int(rng, 0, splits)].push('*');
  const mixed = list.map(p => shuffle(rng, p));
  // Splitters go in last, each on an earlier branch, so every branch is reached.
  for (let b = 1; b <= splits; b++) {
    const parent = mixed[int(rng, 0, b - 1)];
    parent.splice(int(rng, 0, parent.length), 0, { split: b });
  }
  shuffle(rng, mixed.map((_, i) => i)).slice(0, colours).forEach((b, k) => {
    mixed[b].splice(int(rng, 0, mixed[b].length), 0, { filter: COLOURS[k] });
  });
  for (const p of mixed) p.push('*');
  return mixed;
}

function lay(rng, [n, turns, stars, splits, colours, spare, rocks]) {
  const puzzle = { n, source: null, mirrors: [], stars: [], rocks: [], filters: [] };
  const taken = new Set(), beam = new Set(), answer = [];
  const d0 = int(rng, 0, 3), along = int(rng, 0, n - 1);
  puzzle.source = { x: [0, along, n - 1, along][d0], y: [along, 0, along, n - 1][d0], d: d0 };
  taken.add(puzzle.source.y * n + puzzle.source.x);
  const plan = plans(rng, turns, stars, splits, colours);
  const queue = [{ x: puzzle.source.x, y: puzzle.source.y, d: d0, c: null, plan: plan[0] }];
  // A free square some way ahead, with nothing solid in between.
  const walk = ({ x, y, d }) => {
    const [dx, dy] = DIRS[d], open = [], passed = [];
    for (let k = 1; ; k++) {
      const tx = x + dx * k, ty = y + dy * k, key = ty * n + tx;
      if (!inside(tx, ty, n) || taken.has(key)) break;
      if (!beam.has(key)) open.push({ x: tx, y: ty, passed: [...passed] });
      passed.push(key);
    }
    return open.length ? one(rng, open) : null;
  };
  while (queue.length) {
    const branch = queue.shift();
    for (const step of branch.plan) {
      const to = walk(branch);
      if (!to) return null;
      for (const key of to.passed) beam.add(key);
      taken.add(to.y * n + to.x);
      const here = { x: to.x, y: to.y };
      Object.assign(branch, here);
      if (step === '*') puzzle.stars.push(branch.c ? { ...here, c: branch.c } : here);
      else if (step.filter) { branch.c = step.filter; puzzle.filters.push({ ...here, c: step.filter }); }
      else {
        const lean = int(rng, 0, 1), bent = BEND[lean][branch.d];
        answer.push(lean);
        if (step === 'M') { puzzle.mirrors.push(here); branch.d = bent; }
        else {
          puzzle.mirrors.push({ ...here, split: true });
          queue.push({ ...here, d: bent, c: branch.c, plan: plan[step.split] });
        }
      }
    }
  }
  // Spare mirrors and asteroids stay out of the finished light, so they cannot spoil it.
  const { lit, cells } = trace(puzzle, answer);
  if (lit.size !== puzzle.stars.length) return null;
  const free = shuffle(rng, Array.from({ length: n * n }, (_, i) => i).filter(i => !taken.has(i) && !cells.has(i)));
  if (free.length < spare + rocks) return null;
  for (const key of free.slice(0, spare)) { puzzle.mirrors.push({ x: key % n, y: Math.floor(key / n) }); answer.push(int(rng, 0, 1)); }
  puzzle.rocks = free.slice(spare, spare + rocks).map(key => ({ x: key % n, y: Math.floor(key / n) }));
  // Mirrors are listed as they are read, so the order gives nothing away.
  const order = puzzle.mirrors.map((m, i) => i).sort((a, b) => puzzle.mirrors[a].y - puzzle.mirrors[b].y || puzzle.mirrors[a].x - puzzle.mirrors[b].x);
  puzzle.mirrors = order.map(i => puzzle.mirrors[i]);
  return { puzzle, answer: order.map(i => answer[i]) };
}

function compose(rng, level) {
  const spec = LEVELS[level - 1], need = spec[7];
  for (let tries = 0; tries < 4000; tries++) {
    const made = lay(rng, spec);
    if (!made) continue;
    const { puzzle, answer } = made, masks = answers(puzzle), m = puzzle.mirrors.length;
    const hard = shuffle(rng, Array.from({ length: 1 << m }, (_, i) => i)).find(mask => fewest(masks, mask) >= need);
    if (hard === undefined) continue;
    puzzle.mirrors = puzzle.mirrors.map((o, i) => ({ ...o, s: (hard >> i) & 1 }));
    return { ...puzzle, answer };
  }
  throw new Error(`mirrors: no round for level ${level}`);
}

// ---- drawing, 100 units to a square ----
const mid = v => v * 100 + 50;
const STAR = 'M0-34 10-11 35-9 16 8 22 33 0 20-22 33-16 8-35-9-10-11Z';
const badge = (c, r = 12) => (c === 'rose'
  ? `<path d="M0 ${-r}L${r} ${r * 0.75}H${-r}Z" class="mi-badge"/>`
  : `<rect x="${-r * 0.8}" y="${-r * 0.8}" width="${r * 1.6}" height="${r * 1.6}" rx="2" class="mi-badge"/>`);
const starMarks = c => `<circle r="47" class="mi-halo"/>`
  + `<g class="mi-asleep"><path d="${STAR}" class="mi-body"/><path d="M-14 1q5 6 10 0M4 1q5 6 10 0" class="mi-lid"/></g>`
  + `<g class="mi-awake"><path d="M0-47v-4M33-33l3-3M-33-33l-3-3M46 6l4 1M-46 6l-4 1M24 42l2 3M-24 42l-2 3" class="mi-ray"/><path d="${STAR}" class="mi-body"/>`
  + '<circle cx="-9" cy="0" r="4.5" class="f-ink"/><circle cx="9" cy="0" r="4.5" class="f-ink"/><path d="M-9 9q9 9 18 0" class="mi-smile"/></g>'
  + (c ? `<g transform="translate(29 29)"><circle r="17" class="mi-tag mi-${c}"/>${badge(c, 10)}</g>` : '');
const rock = i => `<g transform="rotate(${(i * 73) % 360})"><path d="M-33-8-22-28 4-35 27-24 36 0 24 27-3 34-28 22Z" class="f-stone s-ink" stroke-width="4"/>`
  + '<circle cx="-10" cy="-9" r="9" class="mi-pit"/><circle cx="14" cy="11" r="7" class="mi-pit"/><circle cx="-12" cy="16" r="4" class="mi-pit"/></g>';
const crystal = c => `<path d="M0-40 32-20V20L0 40-32 20V-20Z" class="mi-crystal mi-${c}"/><path d="M0-40V-20M32 20 18 11M-32 20-18 11" class="mi-facet"/>`
  + `<g>${badge(c, 14)}</g>`;
// A little star lamp, drawn shining east.
const lamp = d => `<circle r="40" class="f-navy s-stone" stroke-width="5"/><g transform="rotate(${d * 90})">`
  + '<rect x="-24" y="-18" width="50" height="36" rx="12" class="f-stone s-ink" stroke-width="4"/><rect x="18" y="-24" width="16" height="48" rx="7" class="f-amber s-ink" stroke-width="4"/>'
  + '<circle cx="-6" cy="0" r="9" class="f-sun"/></g>';
const glass = split => (split
  ? '<rect x="8" y="42" width="84" height="16" rx="8" class="mi-clear"/><path d="M14 50H34M66 50H86" class="mi-shine"/><circle cx="50" cy="50" r="14" class="mi-gem"/><circle cx="50" cy="50" r="4" class="f-ink"/>'
  : '<rect x="7" y="40" width="86" height="21" rx="9" class="mi-back"/><rect x="9" y="39" width="82" height="13" rx="6" class="mi-face"/><path d="M18 45H56" class="mi-shine"/>');
const mirrorArt = split => `<svg class="mi-base" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle cx="50" cy="50" r="43" class="mi-ring"/></svg>`
  + `<span class="mi-glass"><svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${glass(split)}</svg></span>`;

// Faint far-off stars, placed from the board so the same round always has the same sky.
function sky(puzzle) {
  const { n, source } = puzzle, size = n * 100;
  let k = source.x * 31 + source.y * 17 + puzzle.mirrors.length * 7 + 3;
  const next = () => (k = (k * 137 + 71) % 997) / 997;
  let dust = `<rect width="${size}" height="${size}" class="mi-night"/><circle cx="${size * 0.72}" cy="${size * 0.3}" r="${size * 0.34}" class="mi-cloud"/>`
    + `<circle cx="${size * 0.22}" cy="${size * 0.78}" r="${size * 0.28}" class="mi-cloud"/>`;
  for (let i = 0; i < n * n; i++) dust += `<circle cx="${Math.round(next() * size)}" cy="${Math.round(next() * size)}" r="${i % 5 ? 2.5 : 4}" class="mi-dust"/>`;
  for (let y = 1; y < n; y++) for (let x = 1; x < n; x++) dust += `<circle cx="${x * 100}" cy="${y * 100}" r="3" class="mi-dot"/>`;
  return dust;
}
// Each layer is faded as one group, so joints in the glow do not add up to bright patches.
const beamArt = lines => ['mi-wide', 'mi-near', 'mi-core'].map(layer => `<g class="${layer}">${lines.map(l =>
  `<path d="M${mid(l.x1)} ${mid(l.y1)}L${mid(l.x2)} ${mid(l.y2)}" class="mi-${l.c ?? 'plain'}"/>`).join('')}</g>`).join('');

const GOAL = [
  frame('<g transform="rotate(-45 50 50)"><rect x="10" y="39" width="80" height="22" rx="10" class="f-sky s-ink" stroke-width="6"/></g>', 100, 100),
  frame(`<circle cx="50" cy="50" r="46" class="f-navy"/><g transform="translate(50 52)"><path d="${STAR}" class="f-sun s-ink" stroke-width="4"/></g>`, 100, 100),
];

export default {
  id: 'mirrors',
  title: 'Starlight Mirrors',
  family: 'physics',
  place: 'Night Observatory',
  skill: 'Predicts where light will go and plans which mirrors to turn. Later, splits light and matches its colour.',
  tip: 'In a dim room, bounce torch light off a small hand mirror onto a toy. Take turns aiming it.',
  free: false,
  top: TOP,
  voice: 'physics',
  paper: 'physics',
  close: 'Every star is awake. Bright thinking!',
  ask: 'Which mirror did the light meet first?',

  make(level, rng) {
    const l = levelOf(level);
    return fresh(`mirrors${l}`, () => compose(rng, l));
  },

  verify(puzzle, level) {
    const l = levelOf(level), [n, turns, stars, splits, colours, spare, rocks, need] = LEVELS[l - 1];
    const fail = why => { throw new Error(`mirrors: ${why}`); };
    const { source, mirrors, answer, filters } = puzzle ?? {};
    if (puzzle?.n !== n || ![mirrors, puzzle.stars, puzzle.rocks, filters, answer].every(Array.isArray) || !source) fail('wrong sky');
    const split = mirrors.filter(m => m.split).length;
    if (split !== splits || mirrors.length !== turns + splits + spare) fail('wrong number of mirrors');
    if (puzzle.stars.length !== stars || puzzle.rocks.length !== rocks || filters.length !== colours) fail('wrong number of things');
    const taken = new Set();
    for (const o of [source, ...mirrors, ...puzzle.stars, ...puzzle.rocks, ...filters]) {
      if (!Number.isInteger(o.x) || !Number.isInteger(o.y) || !inside(o.x, o.y, n) || taken.has(o.y * n + o.x)) fail('things overlap or leave the sky');
      taken.add(o.y * n + o.x);
    }
    const [dx, dy] = DIRS[source.d] ?? fail('the lamp points nowhere');
    if (inside(source.x - dx, source.y - dy, n)) fail('the lamp is not at the edge');
    const lean = v => v === 0 || v === 1;
    if (!mirrors.every(m => lean(m.s)) || answer.length !== mirrors.length || !answer.every(lean)) fail('a mirror leans oddly');
    if (new Set(filters.map(f => f.c)).size !== colours) fail('two crystals of one colour');
    for (const f of filters) if (!COLOURS.includes(f.c) || !puzzle.stars.some(s => s.c === f.c)) fail('a crystal has no star');
    for (const s of puzzle.stars) if (s.c && !filters.some(f => f.c === s.c)) fail('a star has no crystal');
    if (!solved(puzzle, answer)) fail('the answer leaves a star asleep');
    const short = fewest(answers(puzzle), maskOf(mirrors.map(m => m.s)));
    if (short < need) fail(`only ${short} turns needed, not ${need}`);
    return true;
  },

  mount(ctx, puzzle) {
    const { scope, audio } = ctx;
    const { n, source } = puzzle;
    const turns = puzzle.mirrors.map(m => m.s);
    const at = mapOf(puzzle);
    let done = false, woken = 0;
    const where = o => `row ${o.y + 1}, column ${o.x + 1}`;
    const thing = (o, inner, cls = '') => `<g transform="translate(${mid(o.x)} ${mid(o.y)})"${cls ? ` class="${cls}"` : ''}>${inner}</g>`;

    const picture = draw(`<svg viewBox="0 0 ${n * 100} ${n * 100}" aria-hidden="true" focusable="false">${sky(puzzle)}<g class="mi-beam"></g>`
      + puzzle.rocks.map((o, i) => thing(o, rock(i + o.x))).join('')
      + puzzle.filters.map(o => thing(o, crystal(o.c))).join('')
      + puzzle.stars.map(o => thing(o, starMarks(o.c), `mi-star${o.c ? ` mi-wants-${o.c}` : ''}`)).join('')
      + thing(source, lamp(source.d)) + '</svg>', 'mi-picture');
    const board = h('div', { class: 'board', role: 'group', 'aria-label': 'Night sky', style: { '--n': n } }, picture);
    const beam = picture.querySelector('.mi-beam');
    const stars = [...picture.querySelectorAll('.mi-star')];

    const mirrors = puzzle.mirrors.map((m, i) => {
      const el = button(scope, { class: `mirror${m.split ? ' split' : ''}`, style: { '--x': m.x, '--y': m.y } }, () => turn(i));
      el.innerHTML = mirrorArt(m.split);
      scope.on(el, 'keydown', e => {
        const d = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].indexOf(e.key);
        if (d < 0) return;
        e.preventDefault();
        near(m, d)?.focus({ preventScroll: true });
      });
      return el;
    });
    board.append(...mirrors);

    // The closest mirror that way, favouring ones in line.
    function near(m, d) {
      const [dx, dy] = DIRS[d];
      let best = null, score = Infinity;
      puzzle.mirrors.forEach((o, j) => {
        const ahead = (o.x - m.x) * dx + (o.y - m.y) * dy, aside = Math.abs((o.x - m.x) * dy) + Math.abs((o.y - m.y) * dx);
        if (ahead > 0 && ahead + aside * 2 < score) { score = ahead + aside * 2; best = mirrors[j]; }
      });
      return best;
    }

    const count = h('p', { class: 'count', role: 'status' });
    const told = h('p', { class: 'sr-only' });
    const root = h('div', { class: 'g g-mirrors' }, h('div', { class: 'room' }, board, count), told);
    ctx.stage.append(root);

    function shine() {
      const { lines, lit, touched } = trace(puzzle, turns, at);
      beam.innerHTML = beamArt(lines);
      stars.forEach((el, i) => el.classList.toggle('awake', lit.has(i)));
      mirrors.forEach((el, i) => {
        const m = puzzle.mirrors[i];
        el.classList.toggle('back', turns[i] === 1);
        el.classList.toggle('on', touched.has(i));
        el.setAttribute('aria-label', `${m.split ? 'Splitting mirror' : 'Mirror'}, ${where(m)}, top leans ${turns[i] ? 'left' : 'right'}, ${touched.has(i) ? 'in the light' : 'dark'}`);
      });
      const awake = `${lit.size} of ${stars.length} ${stars.length > 1 ? 'stars' : 'star'} awake`;
      if (count.textContent !== awake) count.textContent = awake;
      told.textContent = `The lamp is at ${where(source)} and shines ${HEADING[source.d]}. `
        + puzzle.stars.map((s, i) => `${s.c ? `A ${COLOUR_WORD[s.c]} star` : 'A star'} at ${where(s)} is ${lit.has(i) ? 'awake' : 'asleep'}.`).join(' ')
        + puzzle.filters.map(f => ` A ${COLOUR_WORD[f.c]} crystal at ${where(f)}.`).join('')
        + puzzle.rocks.map(r => ` A rock at ${where(r)}.`).join('');
      return lit.size;
    }

    function turn(i) {
      if (done) return;
      unpoint(mirrors);
      turns[i] ^= 1;
      audio.tap();
      const now = shine();
      if (now > woken) audio.note?.(now + 2, 0.35);
      woken = now;
      if (now < stars.length) return guide();
      done = true;
      ctx.guide(null);
      for (const el of mirrors) el.setAttribute('aria-disabled', 'true');
      root.classList.add('all-awake');
      ctx.tell(stars.length > 1 ? 'All the stars are awake!' : 'The star is awake!', { say: false });
      ctx.good(stars[0]);
      scope.after(1200, () => ctx.win(board));
    }

    function guide() {
      ctx.guide(step => {
        if (done) return null;
        const best = solve(puzzle, turns);
        if (!best) return null;
        const wrong = turns.map((t, i) => i).filter(i => turns[i] !== best[i]);
        const { touched } = trace(puzzle, turns, at);
        const i = wrong.find(k => touched.has(k)) ?? wrong[0];
        if (i === undefined) return null;
        const el = mirrors[i];
        unpoint(mirrors);
        point(scope, step, el, mirrors);
        if (step > 2) turn(i);
        return step > 2 ? { el, answer: true } : el;
      });
    }

    woken = shine();
    ctx.goal?.(GOAL);
    ctx.tell(puzzle.filters.length ? 'Pink and green stars need light of their own colour.'
      : puzzle.mirrors.some(m => m.split) ? 'A mirror with a round bead splits the light in two.'
        : stars.length > 1 ? 'Tap a mirror to turn it. Wake every star!' : 'Tap a mirror to turn it. Wake the star!');
    guide();
  },

  scene: () => sceneArt('Starlight bounces between two mirrors and wakes the stars over an observatory',
    '<path d="M40 214V170Q40 120 96 120T152 170V214Z" class="f-stone s-ink" stroke-width="4"/><path d="M86 122h22v46H86Z" class="f-ink"/>'
    + '<path d="M97 150 250 150 250 70 340 70" class="s-sun" fill="none" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" opacity="0.35"/>'
    + '<path d="M97 150 250 150 250 70 340 70" class="s-foam" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
    + [[250, 150], [250, 70]].map(([x, y]) => `<g transform="translate(${x} ${y}) rotate(-45)"><rect x="-26" y="-7" width="52" height="14" rx="7" class="f-sky s-ink" stroke-width="3"/></g>`).join('')
    + [[340, 70, 1], [196, 56, 0.6], [330, 160, 0.7]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="${STAR}" class="f-sun s-ink" stroke-width="4"/>`
      + '<circle cx="-9" r="4" class="f-ink"/><circle cx="9" r="4" class="f-ink"/><path d="M-9 9q9 9 18 0" class="s-ink" fill="none" stroke-width="3" stroke-linecap="round"/></g>').join('')),

  art: () => frame('<rect x="4" y="4" width="92" height="92" rx="16" class="f-navy"/>'
    + '<path d="M4 68H50V30H78" class="s-sun" fill="none" stroke-width="14" opacity="0.4"/><path d="M4 68H50V30H78" class="s-foam" fill="none" stroke-width="5"/>'
    + [[50, 68], [50, 30]].map(([x, y]) => `<g transform="translate(${x} ${y}) rotate(-45)"><rect x="-19" y="-6" width="38" height="12" rx="6" class="f-sky s-ink" stroke-width="3"/></g>`).join('')
    + `<g transform="translate(77 30) scale(0.55)"><path d="${STAR}" class="f-sun s-ink" stroke-width="6"/></g>`, 100, 100),
};
