// Skill: cause and effect; things let go of fall down.   (Shared physics stage helpers live here too.)
// Core loop: tap the treehouse, two soft things drop together, they land and stay, the next two wait.
// Machine: a treehouse branch, a ball or leaf-boat on it, and the ground below.
// Feedback: the ball bounces and pats, the leaf-boat sways down softly; both are only there to enjoy.
// Difficulty ramp: level 0 has three drops, level 1 has five and asks which of the first two lands first.
import { h, button, nudge, draw } from '../engine/dom.js';
import { int, one, shuffle } from '../engine/random.js';
import { art as frame } from '../pals.js';
import { scene } from '../goal.js';

export const still = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const css = ([x, y, r = 0, , s = 1]) => `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`;
// Carry an SVG group through [x, y, turn, easing, size, offset] points; it rests at the last one.
// Reduced motion goes the same way in a few slow steps: never a jump.
export function move(scope, el, pts, ms, easing = 'ease-in-out') {
  const end = pts[pts.length - 1], time = still() ? Math.max(ms, 1200) : ms;
  el.style.setProperty('transform', css(end));
  if (still()) el.animate([{ transform: css(pts[0]) }, { transform: css(end) }], { duration: time, easing: 'steps(5, end)' });
  else el.animate(pts.map(p => ({ transform: css(p), easing: p[3] ?? easing, ...(p[5] === undefined ? {} : { offset: p[5] }) })), { duration: time });
  return scope.wait(time);
}
export const rest = (el, x, y, r = 0) => el.style.setProperty('transform', css([x, y, r]));
export const point = (scope, el) => nudge(scope, el, 'point', 1000);
// Every tap gets an answer, even while something is still moving.
// A finger that lands in the gap beside the picks still gets an answer from the nearest one.
export function beside(ctx, row, picks) {
  ctx.scope.on(row, 'pointerdown', e => {
    if (e.target !== row) return;
    const off = el => { const r = el.getBoundingClientRect(); return Math.abs(e.clientX - r.left - r.width / 2); };
    wiggle(ctx, picks.reduce((a, b) => off(b) < off(a) ? b : a));
  });
}

export const wiggle = (ctx, el) => ctx.busy ? ctx.busy(el) : (ctx.audio.tap(), point(ctx.scope, el));
export const answer = el => ({ el, answer: true });
// A physical landing or bump: the engine's sound and buzz, or the plain sound without it. Never for a mistake.
export const thump = (ctx, kind) => ctx.thud ? ctx.thud(kind) : ctx.audio[kind]?.();
// Long enough to hear one short line before the next one speaks over it.
export const LINE = 1800;
// Gravity: a fall of height h lasts as sqrt(h), a hop (up and down) twice that. Offsets are where the floor is touched.
export function bounces(height, hops) {
  const parts = [Math.sqrt(height), ...hops.flatMap(h => [Math.sqrt(h), Math.sqrt(h)])];
  const total = parts.reduce((a, b) => a + b);
  let t = 0;
  const offsets = parts.map(p => (t += p) / total);
  offsets[offsets.length - 1] = 1;
  return { offsets, hits: offsets.filter((_, i) => i % 2 === 0) };
}
export const FALL_MS = { ball: 1100, stone: 1100, boat: 2000 };
export const machine = (markup, w, hgt, cls = '') => {
  const box = h('div', { class: `machine ${cls}` });
  box.innerHTML = frame(markup, w, hgt);
  return box;
};
// Sky and ground that run far past the drawing, so the picture fills any shape of stage.
export const land = (y, soil = 'f-moss') => '<rect x="-900" y="-900" width="2100" height="2100" class="f-sky"/>'
  + `<rect x="-900" y="${y}" width="2100" height="1200" class="${soil}"/>`;
export const BALL = '<circle r="16" class="f-amber"/><path d="M-15 -3Q0 9 15 -3" fill="none" class="s-foam" stroke-width="4"/>';
const BOAT = '<path d="M-24 0Q0 22 24 0Q0 6 -24 0Z" class="f-leaf"/><path d="M0 4V-20L17 -6Z" class="f-sand"/>';
// Where today's sun and cloud sit, so no two rounds look alike.
export const sky = rng => [int(rng, 0, 7), int(rng, 0, 7)];
export const weather = ([sun, cloud] = [6, 2], y = 30) => `<circle cx="${22 + sun * 36}" cy="${y}" r="20" class="f-sand"/>`
  + `<g transform="translate(${30 + cloud * 34} ${y + 36})" class="f-foam"><ellipse rx="34" ry="12"/><ellipse cx="6" cy="-9" rx="17" ry="11"/></g>`;

const TREE = land(270)
  + '<rect x="10" y="100" width="30" height="180" rx="10" class="f-wood"/>'
  + '<rect x="20" y="130" width="262" height="14" rx="7" class="f-wood"/>'
  + '<path d="M4 120V62L46 28l42 34v58Z" class="f-sand"/><path d="M-4 66 46 18l50 48Z" class="f-moss"/>'
  + '<rect x="33" y="80" width="26" height="40" rx="13" class="f-wood"/>';
const SLOTS = [90, 132, 174, 216, 258];
// The waiting thing is easy to see; once down it shrinks only a little, into its own place in the row.
const FALL = 170, GROUND = 270, SMALL = 0.65;
const PAIR = [135, 245]; // Side by side on the branch, so one tap shows which lands first.
const ITEM = { ball: { art: BALL, k: 2, foot: 32 }, boat: { art: BOAT, k: 1.5, foot: 17 } };
const STONE = '<path d="M-18 8Q-20 -12 -2 -15Q18 -14 19 4Q14 15 0 14Q-14 16 -18 8Z" class="f-stone s-ink" stroke-width="2"/>';
ITEM.stone = { art: STONE, k: 1.7, foot: 24 };
const HEAVY = ['ball', 'stone'];
// A push or a height is energy: a smooth square takes one, a rough one two, and what is left over is not enough.
export function rolled(from, energy, rough, max) {
  let at = from;
  while (at < max) {
    const cost = rough.includes(at + 1) ? 2 : 1;
    if (energy < cost) break;
    energy -= cost;
    at++;
  }
  return at;
}
const KINDS = ['ball', 'boat', 'stone'];
const CALLED = { ball: 'ball', boat: 'leaf boat', stone: 'stone' };
// The idea in one short line, for the things that have just landed. Air is the reason, never weight:
// a ball and a stone land together, and only the leaf is held up.
function landed(kinds) {
  const leaf = 'The leaf catches the air, so it floats down slowly.', pair = 'The ball and stone fall together.';
  const both = HEAVY.every(k => kinds.includes(k));
  if (kinds.includes('boat')) return both ? `${leaf} ${pair}` : leaf;
  return both ? pair : `Down goes the ${CALLED[kinds[0]]}!`;
}
const thing = kind => `<g transform="scale(${ITEM[kind].k})">${ITEM[kind].art}</g>`;
const at = (kind, x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${thing(kind)}</g>`;
const DROPS = [3, 5];

// --- Levels 2 and up: say what will happen before letting go ---
// Air slows a wide chute more; more stones under the same chute pull it through faster.
export const fallTime = ({ area, load }) => area ? Math.sqrt(area / load) : 0.55;
export const dotsOf = ({ area }) => area + 1;
const COLS = 7, col = i => 30 + i * 40;
export const PLANS = {
  2: { mode: 'order' }, 3: { mode: 'race' }, 4: { mode: 'order' }, 5: { mode: 'basket', layers: 1 },
  6: { mode: 'spot', layers: 1 }, 7: { mode: 'thing', layers: 1 }, 8: { mode: 'spot', layers: 2 }, 9: { mode: 'pair', layers: 2 },
};
const BALLED = { area: 0, load: 1 };
const DOTTED = [BALLED, { area: 1, load: 1 }, { area: 2, load: 1 }];
export const push = winds => winds.reduce((a, b) => a + b, 0);
export const landing = (spot, spec, winds) => spot + push(winds) * dotsOf(spec);
const named = ({ area, load }) => area ? `${['Small', 'Middle', 'Big'][area - 1]} chute, ${load === 1 ? '1 stone' : `${load} stones`}` : 'Ball';
// Sure from the two rules alone: no bigger chute and no fewer stones.
const surer = (a, b) => a.area <= b.area && a.load >= b.load && fallTime(a) < fallTime(b);
export function solve(p) {
  switch (p.mode) {
    case 'order': case 'race': return [p.things.map((_, i) => i).sort((a, b) => fallTime(p.things[a]) - fallTime(p.things[b]))];
    case 'basket': return p.baskets.flatMap((at, i) => at === landing(p.spot, p.things[0], p.winds) ? [i] : []);
    case 'spot': return p.spots.filter(spot => landing(spot, p.things[0], p.winds) === p.baskets[0]);
    case 'thing': return p.things.flatMap((thing, i) => landing(p.spot, thing, p.winds) === p.baskets[0] ? [i] : []);
    default: return p.spots.filter(spot => p.things.map(t => landing(spot, t, p.winds)).sort().join() === [...p.baskets].sort().join());
  }
}
const inside = i => i >= 0 && i < COLS;
function windy(rng, layers) {
  if (layers === 1) return [one(rng, [-2, -1, 1, 2])];
  // Two layers that fight each other, and do not cancel.
  const a = one(rng, [-2, -1, 1, 2]);
  return [a, -Math.sign(a) * (3 - Math.abs(a))];
}
function draft(rng, level) {
  const { mode, layers } = PLANS[level];
  const p = { mode, sky: sky(rng) };
  if (level === 2) return { ...p, things: shuffle(rng, [BALLED, { area: 1, load: one(rng, [1, 2]) }, { area: 3, load: 1 }]) };
  const chute = () => ({ area: int(rng, 1, 3), load: int(rng, 1, 3) });
  if (mode === 'race') return { ...p, things: [chute(), chute()] };
  if (mode === 'order') return { ...p, things: [chute(), chute(), chute()] };
  const winds = windy(rng, layers);
  const spot = int(rng, 0, COLS - 1);
  if (mode === 'thing') {
    const things = shuffle(rng, DOTTED);
    return { ...p, winds, spot, things, baskets: [landing(spot, one(rng, things), winds)] };
  }
  if (mode === 'pair') {
    const things = shuffle(rng, DOTTED).slice(0, 2);
    const baskets = things.map(t => landing(spot, t, winds));
    return { ...p, winds, things, baskets, spots: [spot, ...shuffle(rng, [...Array(COLS).keys()].filter(i => i !== spot)).slice(0, 2)].sort() };
  }
  const things = [one(rng, DOTTED)];
  const to = landing(spot, things[0], winds);
  const others = shuffle(rng, [...Array(COLS).keys()]);
  if (mode === 'basket') return { ...p, winds, things, spot, baskets: [to, ...others.filter(i => i !== to).slice(0, 2)].sort() };
  return { ...p, winds, things, baskets: [to], spots: [spot, ...others.filter(i => i !== spot).slice(0, 2)].sort() };
}
function fair(p) {
  if (p.mode === 'order' || p.mode === 'race') {
    const line = solve(p)[0].map(i => p.things[i]);
    return line.every((t, i) => !i || surer(line[i - 1], t));
  }
  const froms = p.spots ?? [p.spot];
  // Every thing on offer lands on the board, even the wrong ones.
  const offered = p.mode === 'thing' ? p.things.map(t => landing(p.spot, t, p.winds))
    : p.mode === 'spot' || p.mode === 'pair' ? p.spots.flatMap(s => p.things.map(t => landing(s, t, p.winds))) : [];
  return offered.every(inside) && solve(p).length === 1 && p.baskets.every(inside) && froms.every(inside)
    && new Set(p.baskets).size === p.baskets.length && new Set(froms).size === froms.length;
}
function compose(rng, level) {
  for (let i = 0; i < 2000; i++) {
    const p = draft(rng, level);
    if (fair(p)) return p;
  }
  throw new Error('drop: no round');
}
function check(p, level) {
  const plan = PLANS[level];
  const fail = why => { throw new Error(`drop: ${why}`); };
  const count = { 2: 3, 3: 2, 4: 3 }[level] ?? { basket: 1, spot: 1, thing: 3, pair: 2 }[p.mode];
  if (p.mode !== plan.mode || p.things?.length !== count) fail('wrong round');
  if (p.things.some(t => !(t.area >= 0 && t.area <= 3 && t.load >= 1 && t.load <= 3))) fail('bad thing');
  if (plan.layers && p.winds?.length !== plan.layers) fail('wrong wind');
  if (!fair(p)) fail('not one answer');
  return true;
}

const icon = ({ area, load }) => {
  if (!area) return `<g transform="scale(.9)">${BALL}</g>`;
  const w = 11 + area * 7;
  return `<path d="M${-w} -10Q0 ${-18 - w} ${w} -10Z" class="f-amber s-ink" stroke-width="2"/><path d="M${-w} -10L0 12 ${w} -10M0 -10V12" fill="none" class="s-ink" stroke-width="1.5"/>`
    + Array.from({ length: load }, (_, i) => `<g transform="translate(${(i - (load - 1) / 2) * 11} 18) scale(.34)">${STONE}</g>`).join('');
};
const dotRow = n => Array.from({ length: n }, (_, i) => `<circle cx="${(i - (n - 1) / 2) * 9}" cy="34" r="3.5" class="f-ink"/>`).join('');
const badge = (spec, dots) => frame(`<g transform="translate(40 42)">${icon(spec)}${dots ? dotRow(dotsOf(spec)) : ''}</g>`, 80, 84);
const arrows = (w, y) => [40, 150, 260].map(x => Array.from({ length: Math.abs(w) }, (_, i) => {
  const d = Math.sign(w), top = y + i * 14;
  return `<path d="M${x - d * 20} ${top}h${d * 40}m${-d * 9} -6l${d * 9} 6 ${-d * 9} 6" fill="none" class="s-sea" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
}).join('')).join('');
const basket = (i, n) => `<g transform="translate(${col(i)} 240)"><path d="M-17 0H17L12 24H-12Z" class="f-wood s-ink" stroke-width="2"/>`
  + (n ? `<circle cy="12" r="8" class="f-foam"/><path d="${DIGIT[n]}" fill="none" class="s-ink" stroke-width="2.5" transform="translate(0 12)"/>` : '') + '</g>';
const DIGIT = { 1: 'M-2 -3L1 -5V5', 2: 'M-3 -3Q0 -7 3 -3Q2 0 -3 5H3', 3: 'M-3 -5H3L0 -1Q4 0 3 3Q0 7 -3 4' };
const faller = (spec, x, y, dots) => `<g class="fall" data-x="${x}"><g>${icon(spec)}${dots ? dotRow(dotsOf(spec)) : ''}</g></g>`;

function mountSky(ctx, p) {
  const { scope, audio } = ctx;
  const { mode, things, winds, spot, spots, baskets, sky: today } = p;
  const still0 = mode === 'order' || mode === 'race';
  const answer0 = solve(p)[0];
  const starts = still0 ? things.map((_, i) => [(i + 1) * 300 / (things.length + 1), 64])
    : mode === 'pair' ? [[col(spots[1]) - 22, 58], [col(spots[1]) + 22, 58]]
      : [[col(spot ?? spots[1]), 58]];
  const steps = Array.from({ length: COLS }, (_, i) => `<path d="M${col(i)} 262v10" class="s-ink" stroke-width="3"/>`).join('');
  const art = still0 ? '' : steps + baskets.map((b, i) => basket(b, mode === 'basket' ? i + 1 : 0)).join('')
    + winds.map((w, i) => arrows(w, 108 + i * 60)).join('')
    + (spots ?? []).map((x, i) => `<g transform="translate(${col(x)} 12)"><circle r="11" class="f-foam s-ink" stroke-width="2"/><path d="${DIGIT[i + 1]}" fill="none" class="s-ink" stroke-width="2.5"/></g>`).join('');
  // In 'thing' rounds one empty holder waits unseen until a thing is chosen.
  const shown = mode === 'thing' ? [BALLED] : things;
  const box = machine(land(264) + weather(today, 18) + art
    + shown.map((t, i) => faller(t, ...starts[i], !still0)).join(''), 300, 284);
  const falls = [...box.querySelectorAll('.fall')];
  const park = () => falls.forEach((el, i) => {
    rest(el, ...starts[i]);
    if (mode === 'thing') el.classList.add('away');
  });
  park();
  const values = still0 ? things.map((_, i) => i) : mode === 'basket' ? baskets.map((_, i) => i) : mode === 'thing' ? things.map((_, i) => i) : spots;
  const picks = values.map((v, i) => {
    const thingly = still0 || mode === 'thing';
    const label = thingly ? named(things[v]) : mode === 'basket' ? `Basket ${i + 1}` : `Drop spot ${i + 1}`;
    const face = thingly ? draw(badge(things[v], mode === 'thing')) : h('span', {}, String(i + 1));
    return button(scope, { class: thingly ? 'pick thing' : 'pick num', 'aria-label': label }, () => choose(i), face);
  });
  const row = h('div', { class: 'row' }, picks);
  ctx.stage.append(h('div', { class: 'g g-drop g-sky' }, box, row));
  beside(ctx, row, picks);

  const order = still0 ? answer0 : null;
  let done = 0, busy = false;
  ctx.tell({
    order: 'Tap them all, first to land first.',
    race: 'Which one will land first? Tap it.',
    basket: 'The wind will push it. Tap where it lands.',
    spot: winds?.length > 1 ? 'Both winds push. Tap where to drop it in.' : 'The wind pushes. Tap where to drop it in.',
    thing: 'Tap the one the wind will blow into the basket.',
    pair: 'Tap where to drop, to fill both baskets.',
  }[mode]);
    // Tap, then watch it come down where it should.
    ctx.goal?.(mode === 'order' || mode === 'race' ? ['paw', 'down', 'check'] : ['paw', 'right', 'down', 'check']);

  const wanted = () => still0 ? order[done] : values.indexOf(answer0);
  const hint = step => {
    if (step === 1) {
      for (const b of picks) point(scope, b);
      return picks[0];
    }
    const next = picks[wanted()];
    for (const b of picks) if (b !== next && !b.classList.contains('chosen')) b.classList.add('faded');
    point(scope, next);
    if (step > 2) ctx.tell('This one. Tap it.');
    return answer(next);
  };
  ctx.guide(hint);

  async function fall(v) {
    let movers = falls.map((el, i) => ({ el, from: starts[i], spec: things[i] }));
    if (mode === 'thing') {
      falls[0].classList.remove('away');
      falls[0].innerHTML = `<g>${icon(things[v])}${dotRow(dotsOf(things[v]))}</g>`;
      movers = [{ el: falls[0], from: starts[0], spec: things[v] }];
    }
    audio.note(0, 0.5);
    await Promise.all(movers.map(({ el, from, spec }) => {
      const at = mode === 'spot' || mode === 'pair' ? col(v) + (from[0] - col(spots[1])) : from[0];
      const to = still0 ? at : col(landing(mode === 'spot' || mode === 'pair' ? v : spot, spec, winds));
      const time = Math.round(1100 * fallTime(spec));
      // Two layers of wind: drift with the upper one first, then with the lower one.
      const turn = winds?.length > 1 ? [[at + winds[0] * dotsOf(spec) * (col(1) - col(0)), 145]] : [];
      return move(scope, el, [[at, from[1]], ...turn, [to, 232]], Math.max(600, time), turn.length ? 'linear' : 'ease-in');
    }));
    thump(ctx, 'thud');
  }

  async function reset(line, el) {
    ctx.slip(el);
    ctx.tell(line);
    await scope.wait(LINE);
    park();
    done = 0;
    for (const b of picks) b.classList.remove('chosen');
    busy = false;
    ctx.guide(hint);
  }

  async function choose(i) {
    const el = picks[i];
    if (busy || el.classList.contains('chosen')) return wiggle(ctx, el);
    ctx.guide(null);
    audio.tap();
    for (const b of picks) b.classList.remove('faded');
    if (still0) {
      const right = i === order[done];
      if (right) {
        el.classList.add('chosen');
        done++;
        if (mode === 'order' && done < order.length) {
          ctx.tell('Good. Which lands next?');
          return ctx.guide(hint);
        }
      }
      busy = true;
      await fall();
      if (!right) return reset('Watch them fall. Big chutes are slow ones.', el);
    } else {
      busy = true;
      const v = values[i];
      await fall(v);
      if (v !== answer0) return reset('It lands there. Count dots and arrows again.', el);
    }
    ctx.tell('You saw it before it happened!');
    await scope.wait(LINE);
    return ctx.win(box);
  }
}

export default {
  id: 'drop',
  title: 'Drop and Bounce',
  place: 'The Treehouse',
  skill: 'Practises cause and effect: one tap lets go, and two things fall. Two gentle sizes.',
  tip: 'Drop a soft ball and a leaf from the same height and watch them together.',
  top: 9,
  css: ['physics', 'drop'],
  family: 'physics',
  voice: 'physics',
  paper: 'physics',
  close: 'Down they all came.',
  ask: 'What fell down?',

  make(level, rng) {
    if (level > 1) return compose(rng, level);
    const n = DROPS[level];
    let kinds;
    if (level) {
      // The first pair is one heavy and one light thing, so there is something to guess.
      const first = shuffle(rng, [one(rng, HEAVY), 'boat']);
      const more = [0, 1, 2].map(() => one(rng, KINDS));
      if (!more.includes('ball') && !first.includes('ball')) more[0] = 'ball';
      kinds = [...first, ...more];
    } else {
      kinds = shuffle(rng, ['ball', 'boat', 'ball', 'boat', 'ball']).slice(0, n);
      if (!kinds.includes('ball')) kinds[0] = 'ball';
      if (!kinds.includes('boat')) kinds[n - 1] = 'boat';
    }
    const xs = shuffle(rng, SLOTS);
    return { drops: kinds.map((kind, i) => ({ kind, x: xs[i] })), sky: sky(rng) };
  },

  verify(p, level) {
    if (level > 1) return check(p, level);
    const { drops } = p;
    if (drops?.length !== DROPS[level]) throw new Error('wrong number of drops');
    if (drops.some(d => !(level ? KINDS : ['ball', 'boat']).includes(d.kind) || !SLOTS.includes(d.x))) throw new Error('bad drop');
    if (new Set(drops.map(d => d.x)).size !== drops.length) throw new Error('drops land on each other');
    const pair = [drops[0].kind, drops[1].kind];
    if (level && !(pair.includes('boat') && pair.some(k => HEAVY.includes(k)))) throw new Error('nothing to guess');
    return true;
  },

  art: () => frame(TREE + at('ball', 170, 79) + at('boat', 246, 244, 0.5), 300, 300),
  scene: () => frame(TREE + at('ball', 130, 219) + at('boat', 240, 244), 300, 300),

  mount(ctx, p) {
    if (p.mode) return mountSky(ctx, p);
    const { drops, sky: today } = p;
    const { scope, audio } = ctx;
    const items = drops.map((d, i) =>
      `<g class="item item-${i}${i > 1 ? ' away' : ''}"><g class="face">${thing(d.kind)}</g></g>`).join('');
    const box = machine(TREE + weather(today) + items, 300, 300);
    let next = 0, busy = false;
    const el = i => box.querySelector(`.item-${i}`);
    const face = i => box.querySelector(`.item-${i} .face`);
    const tree = button(scope, { class: 'tree', 'aria-label': 'Drop' }, drop, box);
    // From level 1 the child may say which lands first. Tapping the tree instead just drops.
    let guess = null;
    const guesses = ctx.level ? [drops[0].kind, drops[1].kind].map(kind => button(scope,
      { class: 'pick', 'aria-label': `The ${CALLED[kind]} lands first` }, () => { if (!busy && !next) { guess = kind; drop(); } },
      draw(frame(at(kind, 60, 60, 1.5), 120, 120)))) : [];
    const row = guesses.length ? h('div', { class: 'row' }, guesses) : null;
    ctx.stage.append(h('div', { class: 'g g-drop' }, tree, row));
    const top = kind => 130 - ITEM[kind].foot;
    // The pair due at i: two side by side, or the last one alone in the middle.
    const from = i => (i - i % 2 + 1 < drops.length ? PAIR[i % 2] : FALL);
    drops.forEach((d, i) => rest(el(i), from(i), top(d.kind)));
    ctx.tell(ctx.level ? 'Which lands first? Tap one below.' : 'Tap the tree. Watch them fall!');
    // Tap, and down they come to the grass.
    const grass = '<path class="f-leaf" d="M0 80H160V100H0Z"/>';
    ctx.goal?.(['paw',
      scene(160, `${at(drops[0].kind, 30, 36, 0.7)}${at(drops[1].kind, 130, 36, 0.7)}<path class="s-navy" fill="none" stroke-width="7" stroke-linecap="round" d="M80 22V74M64 60L80 76L96 60"/>`),
      scene(160, `${grass}${drops.slice(0, 2).map((d, i) => at(d.kind, 40 + 80 * i, 80 - ITEM[d.kind].foot * 0.7, 0.7)).join('')}`)]);
    const hint = () => { point(scope, face(next)); return tree; };
    ctx.guide(hint);

    async function fall(i) {
      const { kind, x } = drops[i];
      const y = GROUND - ITEM[kind].foot, up = top(kind), low = GROUND - ITEM[kind].foot * SMALL;
      const ms = FALL_MS[kind], cx = from(i);
      if (kind === 'ball') {
        const [one, two] = [30, 8], { offsets, hits } = bounces(y - up, [one, two]);
        const at = [y, y - one, y, y - two, y];
        if (!still()) hits.slice(0, -1).forEach((t, n) => scope.after(t * ms, () => audio.bounce(n)));
        await move(scope, el(i), [[cx, up, 0, 'ease-in', 1, 0],
          ...at.map((v, n) => [cx, v, 0, n % 2 ? 'ease-in' : 'ease-out', 1, offsets[n]])], ms);
        thump(ctx, 'bounce');
      } else if (kind === 'stone') {
        await move(scope, el(i), [[cx, up, 0, 'ease-in'], [cx, y]], ms);
        thump(ctx, 'thud');
      } else {
        audio.roll(1.6);
        await move(scope, el(i), [[cx, up], [cx - 24, up + 40, -10], [cx + 20, up + 80, 10],
          [cx - 12, up + 115, -6], [cx, y]], ms);
        thump(ctx, 'thud');
      }
      // Then it shrinks into its own place in the row, slowly enough to follow.
      await move(scope, el(i), [[cx, y], [x, low, 0, undefined, SMALL]], 700);
    }

    async function drop() {
      if (busy || next >= drops.length) return wiggle(ctx, tree);
      busy = true;
      ctx.guide(null);
      audio.tap();
      const pair = [next, next + 1].filter(i => i < drops.length);
      for (const g of guesses) g.classList.add('away');
      await Promise.all(pair.map(fall));
      next += pair.length;
      const kinds = pair.map(i => drops[i].kind);
      const heavy = kinds.find(k => HEAVY.includes(k));
      // A guess is only ever looked at, never marked.
      ctx.tell(guess ? `${guess === heavy ? 'You guessed it!' : 'Look!'} The ${CALLED[heavy]} was first.` : landed(kinds));
      guess = null;
      await scope.wait(LINE);
      if (next === drops.length) return ctx.win(tree);
      for (const i of [next, next + 1]) if (i < drops.length) el(i).classList.remove('away');
      busy = false;
      ctx.guide(hint);
    }
  },
};
