import { h, pic, button, nudge } from '../engine/dom.js';
import { at, int, one, sample, shuffle } from '../engine/random.js';

const GAPS = [4, 5, 6, 7, 8, 10, 10, 12, 14, 16];
const PARTS = [[2], [2], [2], [2, 3], [3], [2, 3], [3], [3], [3, 4], [3, 4]];
const DECOYS = [1, 1, 2, 2, 2, 2, 3, 3, 3, 4];
const WALKERS = ['cat', 'duck', 'frog'];

// Indices of planks (from `free`) that add up to exactly `space`, or null.
export function fill(planks, space, free = planks.map((_, i) => i)) {
  if (space === 0) return [];
  if (!free.length) return null;
  const [i, ...rest] = free;
  if (planks[i] <= space) {
    const with_ = fill(planks, space - planks[i], rest);
    if (with_) return [i, ...with_];
  }
  return fill(planks, space, rest);
}

// A gap can be filled in many ways: a child only practised this pair if one of its two lengths was laid.
export const usedPair = (laid, bond, gap) => laid.includes(bond) || laid.includes(gap - bond);

// pick() serves missed bonds first, so a bond the child slipped on comes back at this gap.
function make(level, rng, pick = (pool, n) => sample(rng, pool, n)) {
  const gap = at(GAPS, level);
  const min = gap >= 12 ? 2 : 1;
  const k = one(rng, at(PARTS, level));
  const pool = [];
  for (let a = min; a <= gap / 2; a++) pool.push(`${a}+${gap - a}`);
  const bond = Number(pick(pool, 1, 'bridge')[0].split('+')[0]);
  const planks = [bond];
  let left = gap - bond;
  for (let i = k - 1; i > 1; i--) {
    // stay near an even share so no plank is huge and the rest still fit
    const share = left / i;
    const n = int(rng, Math.max(min, Math.floor(share * 0.6)), Math.min(left - min * (i - 1), Math.ceil(share * 1.4)));
    planks.push(n);
    left -= n;
  }
  planks.push(left);
  const longest = Math.min(gap - 1, Math.ceil(gap * 0.7));
  for (let i = 0; i < at(DECOYS, level); i++) planks.push(int(rng, min, longest));
  return { gap, bond, planks: shuffle(rng, planks) };
}

// Is there a second set of lengths that also fills the gap?
export function anotherWay(planks, gap) {
  const ways = new Set();
  for (let m = 1; m < 1 << planks.length; m++) {
    const set = planks.filter((_, i) => m & (1 << i));
    if (set.reduce((s, n) => s + n, 0) === gap) ways.add(set.sort((a, b) => a - b).join());
  }
  return ways.size > 1;
}

function verify(puzzle, level) {
  const { gap, planks, bond } = puzzle;
  if (gap !== at(GAPS, level)) throw new Error(`gap ${gap} is wrong for level ${level}`);
  if (!Array.isArray(planks) || planks.length < 3 || planks.length > 9) throw new Error('need 3 to 9 planks');
  if (!planks.every(n => Number.isInteger(n) && n >= 1 && n < gap)) throw new Error('bad plank length');
  if (!fill(planks, gap)) throw new Error('no set of planks fills the gap');
  const k = planks.indexOf(bond);
  if (k < 0 || !fill(planks.filter((_, i) => i !== k), gap - bond)) throw new Error('the featured bond cannot be built');
  return true;
}

function mount(ctx, puzzle) {
  const { scope, audio } = ctx;
  const { gap, planks, bond } = puzzle;
  const friend = one(ctx.rng, WALKERS);
  const laid = []; // plank indices, left to right
  let slips = 0, done = false, clean = true;

  const body = n => [
    h('span', { class: 'br-units', 'aria-hidden': 'true' }, Array.from({ length: n }, () => h('span', { class: 'br-unit' }))),
    h('span', { class: 'br-num', 'aria-hidden': 'true' }, String(n)),
  ];
  const plank = (i, label, fn, cls = '') => {
    const n = planks[i];
    const b = button(scope, { class: `br-plank ${cls}`, 'aria-label': label, style: { '--n': n } }, fn,
      h('span', { class: 'br-wood' }, body(n)));
    return b;
  };

  const eq = h('p', { class: 'br-eq', 'aria-live': 'polite' });
  const lift = button(scope, { class: 'icon-btn br-lift', 'aria-label': 'Lift the last plank' }, () => {
    if (!done && laid.length) take(laid.length - 1);
  }, pic('undo'));
  const deck = h('div', { class: 'br-deck' },
    h('div', { class: 'br-marks', 'aria-hidden': 'true' }, Array.from({ length: gap }, () => h('span'))));
  const row = h('div', { class: 'br-laid' });
  deck.append(row);
  const walker = pic(friend, 'br-walker');
  const scene = h('div', { class: 'br-scene' },
    h('div', { class: 'br-bank br-left' }), deck, h('div', { class: 'br-bank br-right' }), walker);
  const tray = h('div', { class: 'br-tray', role: 'group', 'aria-label': 'Planks' });
  const spare = planks.map((n, i) => {
    const b = plank(i, `Plank ${n} long`, (el, e) => put(i, e));
    tray.append(b);
    return b;
  });
  const root = h('div', { class: 'g g-bridge' }, h('div', { class: 'br-top' }, eq, lift), scene, tray);
  ctx.stage.append(root);

  const space = () => gap - laid.reduce((s, i) => s + planks[i], 0);
  const free = () => planks.map((_, i) => i).filter(i => !laid.includes(i));

  function equation() {
    const parts = laid.map(i => String(planks[i]));
    if (space()) parts.push('?');
    eq.replaceChildren(...parts.flatMap((p, k) => [k ? h('span', {}, '+') : null, h('span', { class: p === '?' ? 'br-ask' : 'br-part' }, p)]).filter(Boolean),
      h('span', {}, '='), h('span', { class: 'br-total' }, String(gap)));
    lift.setAttribute('aria-disabled', String(!laid.length || done));
  }

  // Slide an element in from where its twin used to be.
  function glide(el, from) {
    const to = el.getBoundingClientRect();
    el.style.setProperty('--dx', `${from.left - to.left}px`);
    el.style.setProperty('--dy', `${from.top - to.top}px`);
    nudge(scope, el, 'br-glide', 320);
  }

  function hint() {
    for (const el of root.querySelectorAll('.br-hint')) el.classList.remove('br-hint');
    if (slips < 2 || done) return false;
    const path = space() && fill(planks, space(), free());
    if (path) spare[path[0]].classList.add('br-hint');
    else lift.classList.add('br-hint');
    return true;
  }

  // Speaks up when the planks already laid can no longer lead to a full bridge.
  function check(slipped) {
    const left = space();
    const none = left > 0 && free().every(i => planks[i] > left);
    const dead = left > 0 && !fill(planks, left, free());
    const speak = none || (dead && (slipped || slips >= 2));
    lift.classList.toggle('br-want', speak);
    hint();
    if (speak) ctx.tell(none ? 'No plank fits now. Lift the last plank.' : 'Lift the last plank.');
    return speak;
  }

  function put(i, e) {
    if (done || laid.includes(i)) return;
    const b = spare[i], left = space();
    if (planks[i] > left) {
      slips++; clean = false;
      ctx.slip(b);
      nudge(scope, b, 'br-bump', 400);
      nudge(scope, deck, 'br-full', 600);
      if (!check(true)) ctx.tell(`Too long. There ${left === 1 ? 'is 1 space' : `are ${left} spaces`} left.`);
      return;
    }
    const from = b.firstChild.getBoundingClientRect();
    laid.push(i);
    b.classList.add('used');
    b.disabled = true;
    audio.note(laid.length, 0.25);
    const piece = plank(i, `Lift plank ${planks[i]}`, () => { if (!done) take(laid.indexOf(i)); }, 'br-set');
    row.append(piece);
    glide(piece, from);
    equation();
    if (!space()) return finish();
    if (!check()) ctx.tell(`${space()} more to go.`, { say: false });
    if (e && e.detail === 0) (spare[free().find(k => planks[k] <= space())] ?? lift).focus();
  }

  function take(k) {
    const [i] = laid.splice(k, 1);
    const piece = row.children[k];
    const from = piece.firstChild.getBoundingClientRect();
    const held = piece === document.activeElement;
    piece.remove();
    const b = spare[i];
    b.classList.remove('used');
    b.disabled = false;
    glide(b.firstChild, from);
    audio.tap();
    equation();
    ctx.tell(`${space()} spaces to fill.`, { say: false });
    check();
    if (held) b.focus();
  }

  function finish() {
    done = true;
    equation();
    hint();
    lift.classList.remove('br-want');
    for (const b of [...spare, ...row.children]) b.setAttribute('aria-disabled', 'true');
    if (!clean || usedPair(laid.map(i => planks[i]), bond, gap)) ctx.mark(`bridge:${bond}+${gap - bond}`, clean);
    ctx.good(deck);
    // keep keyboard users inside the game: a used plank drops focus to the page
    const focused = document.activeElement;
    if (!focused || focused === document.body || root.contains(focused)) row.lastElementChild.focus({ preventScroll: true });
    const nums = laid.map(i => planks[i]);
    ctx.tell(`${nums.slice(0, -1).join(', ')} and ${nums.at(-1)} make ${gap}!`);
    scope.after(700, () => {
      walker.style.setProperty('--walk', `${scene.clientWidth - walker.offsetWidth - 2 * walker.offsetLeft}px`);
      walker.classList.add('br-go');
      [0, 2, 3, 2, 4].forEach((n, k) => scope.after(k * 280, () => audio.note(n, 0.2)));
    });
    scope.after(2500, () => {
      ctx.win(walker);
      // a thought to take away, spoken only, after the cheer
      if (anotherWay(planks, gap)) scope.after(1200, () => audio.say('Can you make it another way?'));
    });
  }

  // One unit size for the gap and the tray, so lengths compare truly.
  function size() {
    const W = root.clientWidth, H = root.clientHeight;
    if (!W) return;
    const total = planks.reduce((s, n) => s + Math.max(n, 2.5), 0);
    const unit = Math.min(H > 480 ? 64 : 44, (W - 72) / gap, (W * (W < 500 ? 2.2 : 1.6)) / total);
    let u = Math.max(12, Math.floor(unit));
    root.style.setProperty('--u', `${u}px`);
    // short screens: shrink until the last row of planks is on screen
    while (u > 12 && tray.getBoundingClientRect().bottom > root.getBoundingClientRect().bottom) {
      root.style.setProperty('--u', `${--u}px`);
    }
  }
  const ro = new ResizeObserver(size);
  ro.observe(root);
  scope.add(() => ro.disconnect());
  size();
  equation();
  ctx.tell(ctx.first ? `Tap planks to fill ${gap} spaces so the ${friend} can cross.` : `Fill the gap so the ${friend} can cross.`);
}

export default {
  id: 'bridge',
  title: 'Plank Bridge',
  place: 'River Bend',
  skill: 'Number bonds: which smaller numbers add up to a bigger one, growing from 4 to 16.',
  tip: 'With blocks or spoons, ask how many ways you can split 10 into two or three piles.',
  make,
  verify,
  mount,
};
