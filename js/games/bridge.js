import { h, pic, button, nudge, draw } from '../engine/dom.js';
import { at, int, one, sample, shuffle } from '../engine/random.js';
import { place, svg } from '../art.js';
import { art as frame } from '../pals.js';
import { scene as goalScene } from '../goal.js';

const GAPS = [4, 5, 6, 7, 8, 10, 10, 12, 14, 16];
const PARTS = [[2], [2], [2], [2, 3], [3], [2, 3], [3], [3], [3, 4], [3, 4]];
const DECOYS = [2, 2, 2, 2, 2, 2, 3, 3, 3, 4];
const WALKERS = ['cat', 'duck', 'frog'];

// The friends who cross are drawn whole and facing the far bank, with two poses for their feet.
const feet = (cls, xs, y, fill, rx) => `<g class="${cls}">${xs.map(x => `<ellipse class="${fill}" cx="${x}" cy="${y}" rx="${rx}" ry="5"/>`).join('')}</g>`;
const legs = (cls, lines) => `<g class="${cls}"><path class="s-wood" fill="none" stroke-width="7" stroke-linecap="round" d="${lines}"/></g>`;
const inner = name => svg(name).replace(/^<svg[^>]*>|<\/svg>$/g, '');
const WALK = {
  cat: () => '<path class="s-wood" fill="none" stroke-width="9" stroke-linecap="round" d="M20 72Q4 66 10 40"/>'
    + legs('br-a', 'M24 78L18 91M42 80L46 91M58 80L52 91M70 78L78 91') + feet('br-a', [19, 47, 53, 79], 92, 'f-wood', 7)
    + legs('br-b', 'M26 78L30 91M40 80L36 91M60 80L66 91M70 78L68 91') + feet('br-b', [31, 37, 67, 69], 92, 'f-wood', 7)
    + '<ellipse class="f-amber" cx="44" cy="72" rx="30" ry="17"/>' + place('cat', 66, 42, 0.66),
  duck: () => legs('br-a', 'M42 84L34 93M60 84L68 93') + feet('br-a', [37, 71], 93, 'f-amber', 9)
    + legs('br-b', 'M46 84L48 93M56 84L54 93') + feet('br-b', [52, 58], 93, 'f-amber', 9)
    // the sea it swims on elsewhere is left behind here
    + inner('duck').replace(/<path class="s-sea"[^>]*?(\/>|><\/path>)/, ''),
  frog: () => `<g transform="translate(0 4)">${inner('frog')}</g>`,
};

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

// The two smallest levels move one step around their gap, or there would be only two sums to find.
// Level 0 has one spare plank, level 1 two.
const decoysFor = level => level === 0 ? 1 : at(DECOYS, level);
const gapsFor = level => { const g = at(GAPS, level); return g <= 5 ? [g - 1, g, g + 1] : [g]; };

// pick() serves missed bonds first, so a bond the child slipped on comes back at this gap.
function make(level, rng, pick = (pool, n) => sample(rng, pool, n)) {
  const gap = one(rng, gapsFor(level));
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
  for (let i = 0; i < decoysFor(level); i++) planks.push(int(rng, min, longest));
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
  if (!gapsFor(level).includes(gap)) throw new Error(`gap ${gap} is wrong for level ${level}`);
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

  const eq = h('p', { class: ctx.level < 4 ? 'br-eq br-quiet' : 'br-eq', 'aria-live': 'polite' });
  const lift = button(scope, { class: 'icon-btn br-lift', 'aria-label': 'Lift the last plank' }, () => {
    if (!done && laid.length) take(laid.length - 1);
  }, pic('undo'));
  const deck = h('div', { class: 'br-deck' },
    h('div', { class: 'br-marks', 'aria-hidden': 'true' }, Array.from({ length: gap }, () => h('span'))));
  const row = h('div', { class: 'br-laid' });
  deck.append(row);
  const walker = h('span', { class: `br-walker is-${friend}` }, h('span', { class: 'br-gait' }, draw(frame(WALK[friend](), 100, 100), 'br-friend')));
  const need = h('div', { class: 'br-need', 'aria-hidden': 'true' }, h('span'));
  deck.append(need);
  const scene = h('div', { class: 'br-scene' },
    h('div', { class: 'br-hill' }), pic('sun', 'br-sun'), pic('cloud', 'br-cloud'), pic('cloud', 'br-cloud br-cloud2'),
    pic('tree', 'br-tree'), pic('house', 'br-house'), pic('fish', 'br-fish'),
    h('div', { class: 'br-bank br-left' }), deck, h('div', { class: 'br-bank br-right' }), walker);
  const tray = h('div', { class: 'br-tray', role: 'group', 'aria-label': 'Planks' });
  const spare = planks.map((n, i) => {
    const b = plank(i, `Plank ${n} long`, (el, e) => put(i, e));
    tray.append(b);
    return b;
  });
  const root = h('div', { class: ctx.level === 0 ? 'g g-bridge br-little' : 'g g-bridge' }, h('div', { class: 'br-top' }, eq, lift), scene, tray);
  ctx.stage.append(root);

  const space = () => gap - laid.reduce((s, i) => s + planks[i], 0);
  const free = () => planks.map((_, i) => i).filter(i => !laid.includes(i));

  function equation() {
    const parts = laid.map(i => String(planks[i]));
    if (space()) parts.push('?');
    eq.replaceChildren(...parts.flatMap((p, k) => [k ? h('span', {}, '+') : null, h('span', { class: p === '?' ? 'br-ask' : 'br-part' }, p)]).filter(Boolean),
      h('span', {}, '='), h('span', { class: 'br-total' }, String(gap)));
    lift.setAttribute('aria-disabled', String(!laid.length || done));
    // the empty part of the gap, drawn as well as counted
    need.hidden = !space();
    need.style.setProperty('--at', gap - space());
    need.style.setProperty('--n', space());
    need.firstChild.textContent = `${space()} left`;
  }

  // A plank laid against the gap: it shows what fits, or how far it sticks out.
  let ghostEl = null;
  function noGhost() {
    ghostEl?.remove();
    ghostEl = null;
    deck.classList.remove('br-toolong');
  }
  function ghost(n, ms) {
    noGhost();
    const left = space(), over = n - left;
    const el = h('div', { class: 'br-ghost', 'aria-hidden': 'true', style: { '--at': gap - left, '--n': n, '--fit': left } },
      Array.from({ length: n }, (_, k) => h('span', { class: k < left ? 'br-cell' : 'br-cell br-out' })),
      over > 0 ? h('span', { class: 'br-overby' }, `${over} too long`) : null);
    ghostEl = el;
    deck.append(el);
    if (over > 0) deck.classList.add('br-toolong');
    if (ms) scope.after(ms, () => { if (ghostEl === el) noGhost(); });
  }

  // Slide an element in from where its twin used to be.
  function glide(el, from) {
    const to = el.getBoundingClientRect();
    el.style.setProperty('--dx', `${from.left - to.left}px`);
    el.style.setProperty('--dy', `${from.top - to.top}px`);
    nudge(scope, el, 'br-glide', 320);
  }

  function clearHints() {
    for (const c of ['br-hint', 'br-dim', 'br-point']) for (const el of root.querySelectorAll(`.${c}`)) el.classList.remove(c);
    noGhost();
  }

  // 1 points at a plank, 2 fades the others, 3 shows it lying in the gap.
  function tips(step) {
    if (done) return;
    clearHints();
    const path = fill(planks, space(), free());
    if (!path) {
      lift.classList.add('br-hint');
      ctx.tell('Tap the arrow to lift the last plank.');
      return { el: lift, answer: true };
    }
    const i = path[0];
    if (step === 1) {
      // the tapping gesture only: not one of the planks that solve it, when there is another
      const any = free().find(k => !path.includes(k)) ?? i;
      nudge(scope, spare[any], 'br-point', 1000);
      ctx.tell(`${space()} to fill. Which plank fits?`);
      return spare[any];
    }
    for (const k of free()) if (!path.includes(k)) spare[k].classList.add('br-dim');
    if (step === 2) {
      ctx.tell('These planks can fill the space.');
      return { el: spare[i], answer: true };
    }
    spare[i].classList.add('br-hint');
    ghost(planks[i]);
    ctx.tell(`Try the ${planks[i]} plank.`);
    return { el: spare[i], answer: true };
  }

  // Speaks up when the planks already laid can no longer lead to a full bridge.
  function check(slipped) {
    const left = space();
    const none = left > 0 && free().every(i => planks[i] > left);
    const dead = left > 0 && !fill(planks, left, free());
    const speak = none || (dead && (slipped || slips >= 2));
    lift.classList.toggle('br-want', speak);
    if (speak) ctx.tell(none ? 'No plank fits. Tap the arrow to lift one.' : 'Tap the arrow to lift the last plank.');
    return speak;
  }

  function put(i, e) {
    if (done || laid.includes(i)) {
      if (ctx.busy) return ctx.busy(spare[i]);
      audio.tap();
      return nudge(scope, spare[i], 'busy-tap', 300);
    }
    const b = spare[i], left = space();
    if (planks[i] > left) {
      slips++; clean = false;
      ctx.slip(b);
      nudge(scope, deck, 'br-full', 1000);
      ghost(planks[i], 2500);
      if (!check(true)) ctx.tell(`Too long by ${planks[i] - left}. Try a shorter plank.`);
      return;
    }
    const from = b.firstChild.getBoundingClientRect();
    clearHints();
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
    clearHints();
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
    ctx.guide(null);
    clearHints();
    lift.classList.remove('br-want');
    for (const b of [...spare, ...row.children]) b.setAttribute('aria-disabled', 'true');
    if (!clean || usedPair(laid.map(i => planks[i]), bond, gap)) ctx.mark(`bridge:${bond}+${gap - bond}`, true, true);
    ctx.good(deck);
    // keep keyboard users inside the game: a used plank drops focus to the page
    const focused = document.activeElement;
    if (!focused || focused === document.body || root.contains(focused)) row.lastElementChild.focus({ preventScroll: true });
    const nums = laid.map(i => planks[i]);
    ctx.tell(`${nums.slice(0, -1).join(', ')} and ${nums.at(-1)} make ${gap}!`);
    scope.after(200, () => {
      walker.style.setProperty('--walk', `${scene.clientWidth - walker.offsetWidth - 2 * walker.offsetLeft}px`);
      walker.classList.add('br-go');
      [0, 2, 3, 4].forEach((n, k) => scope.after(k * 500, () => audio.note(n, 0.2)));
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
    const unit = Math.min(H > 480 ? 96 : 44, (W - 72) / gap, (W * (W < 500 ? 2.2 : 1.6)) / total);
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
  ctx.tell(`Tap planks to fill ${gap} spaces for the ${friend}.`);
  // A gap between two banks, then the friend across it.
  const banks = '<path class="f-moss" d="M0 62H34V96H0ZM146 62H180V96H146Z"/>';
  // A small phone needs the picture card's room for the planks.
  if (ctx.baby || !globalThis.matchMedia?.('(max-width: 480px) and (max-height: 700px)').matches) ctx.goal?.([
    goalScene(180, `${banks}<path class="f-wood" d="M52 16H128V34H52Z"/><path class="s-navy" fill="none" stroke-width="7" stroke-linecap="round" d="M90 42V72M76 60L90 74L104 60"/>`),
    goalScene(180, `${banks}<path class="f-wood" d="M34 62H146V78H34Z"/>${place(friend, 90, 36, 0.56)}`),
  ]);
  ctx.guide(tips);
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
