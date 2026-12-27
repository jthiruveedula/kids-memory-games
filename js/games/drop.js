// Skill: cause and effect; things let go of fall down.   (Shared physics stage helpers live here too.)
// Core loop: tap the treehouse, two soft things drop together, they land and stay, the next two wait.
// Machine: a treehouse branch, a ball or leaf-boat on it, and the ground below.
// Feedback: the ball bounces and pats, the leaf-boat sways down softly; both are only there to enjoy.
// Difficulty ramp: level 0 has three drops, level 1 has five and asks which of the first two lands first.
import { h, button, nudge, draw } from '../engine/dom.js';
import { int, one, shuffle } from '../engine/random.js';
import { art as frame } from '../pals.js';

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
// The waiting thing is big; once down it shrinks into its own place in the row.
const FALL = 170, GROUND = 270, SMALL = 0.4;
const PAIR = [135, 245]; // Side by side on the branch, so one tap shows which lands first.
const ITEM = { ball: { art: BALL, k: 3.2, foot: 51 }, boat: { art: BOAT, k: 2.4, foot: 26 } };
const STONE = '<path d="M-18 8Q-20 -12 -2 -15Q18 -14 19 4Q14 15 0 14Q-14 16 -18 8Z" class="f-stone s-ink" stroke-width="2"/>';
ITEM.stone = { art: STONE, k: 2.8, foot: 40 };
const HEAVY = ['ball', 'stone'];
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

export default {
  id: 'drop',
  title: 'Drop and Bounce',
  place: 'The Treehouse',
  skill: 'Practises cause and effect: one tap lets go, and two things fall. Two gentle sizes.',
  tip: 'Drop a soft ball and a leaf from the same height and watch them together.',
  top: 1,
  family: 'physics',
  voice: 'physics',
  paper: 'physics',
  close: 'Down they all came.',
  ask: 'What fell down?',

  make(level, rng) {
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

  verify({ drops }, level) {
    if (drops?.length !== DROPS[level]) throw new Error('wrong number of drops');
    if (drops.some(d => !(level ? KINDS : ['ball', 'boat']).includes(d.kind) || !SLOTS.includes(d.x))) throw new Error('bad drop');
    if (new Set(drops.map(d => d.x)).size !== drops.length) throw new Error('drops land on each other');
    const pair = [drops[0].kind, drops[1].kind];
    if (level && !(pair.includes('boat') && pair.some(k => HEAVY.includes(k)))) throw new Error('nothing to guess');
    return true;
  },

  art: () => frame(TREE + at('ball', 170, 79) + at('boat', 246, 244, 0.5), 300, 300),
  scene: () => frame(TREE + at('ball', 130, 219) + at('boat', 240, 244), 300, 300),

  mount(ctx, { drops, sky: today }) {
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
      draw(frame(at(kind, 60, 60), 120, 120)))) : [];
    const row = guesses.length ? h('div', { class: 'row' }, guesses) : null;
    ctx.stage.append(h('div', { class: 'g g-drop' }, tree, row));
    const top = kind => 130 - ITEM[kind].foot;
    // The pair due at i: two side by side, or the last one alone in the middle.
    const from = i => (i - i % 2 + 1 < drops.length ? PAIR[i % 2] : FALL);
    drops.forEach((d, i) => rest(el(i), from(i), top(d.kind)));
    ctx.tell(ctx.level ? 'Which lands first? Tap it, or the tree.' : 'Tap! Down they go.');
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
