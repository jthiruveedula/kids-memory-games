// Elephant's Basket. Skill: give a set of one, two or three, and (after age two) say when that is enough.
// Core loop: tap an apple, it hops into the basket; from level 1 press the tick when it is enough.
// Machine: one basket. A spare apple is kindly handed back.
// Feedback: each apple rings a higher note and is counted aloud.
// Ramp: 0 places show one or two; 1 places, one to three, tick; 2 a picture card instead of places.
import { h, draw, pic, button, nudge } from '../engine/dom.js';
import { int, one, shuffle } from '../engine/random.js';
import { place } from '../art.js';
import { art as frame } from '../pals.js';
import { line } from '../goal.js';

export const WORDS = ['', 'One', 'Two', 'Three'];
export const apples = (n, food = 'apple') => `${WORDS[n]} ${food}${n === 1 ? '' : 's'}`;
export const FRUIT = ['apple', 'carrot', 'mushroom', 'flower', 'shell'];

// Compose a round from rng, and compose again if it came out the same as the one before.
// Remembered per rng, so one seed still gives one and the same run of rounds.
const before = new WeakMap();
export function unlike(rng, game, compose) {
  if (!before.has(rng)) before.set(rng, {});
  const seen = before.get(rng);
  let round = compose();
  for (let i = 0; i < 20 && JSON.stringify(round) === seen[game]; i++) round = compose();
  seen[game] = JSON.stringify(round);
  return round;
}

// Shared by the maths games: the drawing at `to` travels there from where `from` is.
export function hop(from, to) {
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  to.style.setProperty('--dx', `${a.left + a.width / 2 - b.left - b.width / 2}px`);
  to.style.setProperty('--dy', `${a.top + a.height / 2 - b.top - b.height / 2}px`);
  to.style.setProperty('--from', String(b.width ? a.width / b.width : 1));
  to.classList.add('hop');
}

// Let the spoken line finish before moving on (the runner's cheer would cut it off). Never more than four seconds.
export async function heard(scope, least) {
  await scope.wait(least);
  const voice = globalThis.speechSynthesis;
  for (let i = 0; i < 20 && (voice?.speaking || voice?.pending); i++) await scope.wait(200);
}

// One elephant in one outline: big ears behind, a head that runs into the body, and a trunk over the basket.
const EAR = 'M70 38C44 2 4 16 6 62C8 104 44 122 72 92Z';
const ELEPHANT = '<g stroke="var(--a-navy)" stroke-width="3" stroke-linejoin="round">'
  + `<path class="f-blue" d="${EAR}"/><path class="f-blue" d="${EAR}" transform="matrix(-1 0 0 1 200 0)"/></g>`
  + '<path class="f-pink" d="M58 42C42 24 18 34 19 62C20 88 42 100 60 84Z"/>'
  + '<path class="f-pink" d="M142 42C158 24 182 34 181 62C180 88 158 100 140 84Z"/>'
  + '<path class="f-blue" stroke="var(--a-navy)" stroke-width="3" d="M38 170C36 134 48 112 64 100C50 86 48 62 52 46C58 18 78 8 100 8S142 18 148 46C152 62 150 86 136 100C152 112 164 134 162 170Z"/>'
  + '<circle cx="78" cy="50" r="9" class="f-foam"/><circle cx="122" cy="50" r="9" class="f-foam"/>'
  + '<circle cx="79" cy="52" r="6" class="f-ink"/><circle cx="121" cy="52" r="6" class="f-ink"/>'
  + '<circle cx="66" cy="68" r="6" class="f-pink"/><circle cx="134" cy="68" r="6" class="f-pink"/>'
  + '<path class="f-blue" stroke="var(--a-navy)" stroke-width="3" d="M86 60C90 90 82 120 90 140C98 158 130 156 132 134L118 132C118 142 108 144 107 134C104 112 112 90 114 60"/>';
const elephant = () => frame(ELEPHANT, 200, 170);

// Every tap gets an answer, even while something is moving.
export function wiggle(ctx, el) {
  if (ctx.busy) return ctx.busy(el);
  ctx.audio.tap();
  nudge(ctx.scope, el, 'point', 600);
}
// One rising note for the n-th thing counted.
export const count = (audio, n) => (audio.count ? audio.count(n) : audio.note(n * 2, 0.35));

// The three hints: show the gesture, then fade the rest, then show how. `now()` names what matters:
// `gesture` is what the paw may touch first (never the answer in a choice), `target` is the answer.
export function hints(ctx, now) {
  ctx.guide(step => {
    const { target, gesture, answer, reveal, others = [], say } = now();
    if (!target) return;
    if (step === 1) {
      const el = gesture ?? target;
      nudge(ctx.scope, el, 'point', 1100);
      return answer ? { el, answer: true } : el;
    }
    reveal?.();
    for (const el of others) el.classList.add('faded');
    if (step === 3) {
      target.classList.add('glow');
      ctx.tell(say);
    }
    return { el: target, answer: true };
  });
}
export const unhint = els => { for (const el of els) el.classList.remove('faded', 'glow'); };

const SUPPLY = [3, 4, 5];

// Numbers for older children (levels 3 to 9), shared by the maths games. A sum is a small record
// such as {f:'times', a:3, b:4}; value() works it out, text() writes it and say() reads it aloud.
// 3-4 add, bonds, take away; 5-6 tables, halves and quarters; 7 two steps; 8 fractions and percent; 9 unknowns and ratios.
export const TOP = 9;
const FORMS = [null, null, null, ['add', 'bond'], ['add', 'sub', 'bond'], ['times'], ['times', 'part'], ['two'], ['pct', 'part'], ['unk', 'ratio'], ['both']];
export function value({ f, a, b, c, d }) {
  if (f === 'n') return a;
  if (f === 'add') return a + b;
  if (f === 'sub') return a - b;
  if (f === 'bond') return b - a;
  if (f === 'times') return a * b;
  if (f === 'two') return a * b + c;
  if (f === 'both') return a * b - c * d;
  if (f === 'part') return c * a / b;
  if (f === 'pct') return a * b / 100;
  if (f === 'unk') return (c - b) / a;
  if (f === 'ratio') return a * c / b;
  throw new Error('unknown sum');
}
export const signed = n => (n < 0 ? `−${-n}` : `${n}`);
export function text({ f, a, b, c, d }) {
  return {
    n: () => signed(a), add: () => `${a} + ${b}`, sub: () => `${a} − ${b}`, bond: () => `${a} + ? = ${b}`,
    times: () => `${a} × ${b}`, two: () => `${a} × ${b} ${c < 0 ? '−' : '+'} ${Math.abs(c)}`,
    both: () => `${a} × ${b} − ${c} × ${d}`,
    part: () => `${a}/${b} of ${c}`, pct: () => `${a}% of ${b}`,
    unk: () => `${a} × ? + ${b} = ${c}`, ratio: () => `${a} : ${b} = ? : ${c}`,
  }[f]();
}
const PART = { '1/2': 'half', '1/4': 'a quarter', '3/4': 'three quarters', '1/3': 'a third', '2/3': 'two thirds', '1/5': 'a fifth' };
export function say(e) {
  const { f, a, b, c, d } = e;
  return {
    n: () => (a < 0 ? `minus ${-a}` : `${a}`), add: () => `${a} and ${b} more`, sub: () => `${a} take away ${b}`,
    bond: () => `what goes with ${a} to make ${b}`, times: () => `${a} groups of ${b}`,
    two: () => `${a} groups of ${b}, ${c < 0 ? 'take away' : 'and'} ${Math.abs(c)}${c < 0 ? '' : ' more'}`,
    both: () => `${a} groups of ${b}, take away ${c} groups of ${d}`,
    part: () => `${PART[`${a}/${b}`]} of ${c}`, pct: () => `${a} percent of ${b}`,
    unk: () => `${a} sacks and ${b} loose make ${c}. How many in one sack`,
    ratio: () => `${a} to ${b} is the same as what to ${c}`,
  }[f]();
}

// A number that suits the level. Tables from level 5, so it has factors.
export const amountFor = (level, rng) => level === 3 ? int(rng, 6, 20) : level === 4 ? int(rng, 4, 15)
  : level < 7 ? int(rng, 2, 10) * int(rng, 2, 10) : level === 7 ? int(rng, 8, 60) : level === 8 ? int(rng, 3, 30) : level === 9 ? int(rng, 2, 20) : int(rng, 8, 60);

// A sum of this level that comes to v (v at least 2).
export function express(rng, level, v) {
  const f = one(rng, FORMS[level]);
  if (f === 'both') {
    // two tables, one taken from the other: both must be worked out before the answer
    const both = [];
    for (let c = 2; c <= 9; c++) for (let d = 2; d <= 9; d++) for (let a = 3; a <= 12; a++) {
      const b = (v + c * d) / a;
      if (Number.isInteger(b) && b >= 3 && b <= 12) both.push({ f, a, b, c, d });
    }
    return one(rng, both);
  }
  if (f === 'add') { const a = int(rng, 1, v - 1); return { f, a, b: v - a }; }
  if (f === 'sub') { const b = int(rng, 1, Math.max(1, Math.min(9, 20 - v))); return { f, a: v + b, b }; }
  if (f === 'bond') { const a = int(rng, 1, 10); return { f, a, b: a + v }; }
  if (f === 'two') {
    const a = int(rng, 2, 5);
    let b = Math.max(1, Math.round(v / a) + int(rng, -1, 1));
    if (a * b === v) b++;
    return { f, a, b, c: v - a * b };
  }
  if (f === 'part') {
    const fits = (level < 7 ? [[1, 2], [1, 4]] : [[1, 2], [1, 4], [3, 4], [1, 3], [2, 3], [1, 5]])
      .filter(([a, b]) => v % a === 0 && v / a * b <= 100);
    if (fits.length) { const [a, b] = one(rng, fits); return { f, a, b, c: v / a * b }; }
  }
  if (f === 'pct') { const a = one(rng, [10, 20, 25, 50, 75].filter(p => v * 100 % p === 0 && v * 100 / p <= 300).concat(50)); return { f, a, b: v * 100 / a }; }
  if (f === 'unk') { const a = int(rng, 2, 6), b = int(rng, 1, 12); return { f, a, b, c: a * v + b }; }
  if (f === 'ratio') {
    const k = one(rng, Array.from({ length: v - 1 }, (_, i) => i + 2).filter(k => v % k === 0));
    let b = int(rng, 2, 9);
    if (b === v / k) b++;
    return { f, a: v / k, b, c: b * k };
  }
  const pairs = [];
  for (let a = 2; a <= 10; a++) if (v % a === 0 && v / a >= 2 && v / a <= 12) pairs.push([a, v / a]);
  if (!pairs.length) { const a = int(rng, 1, v - 1); return { f: 'add', a, b: v - a }; }
  const [a, b] = one(rng, pairs);
  return { f: 'times', a, b };
}

// `n` different whole numbers, the answer among them and the others close by.
export function near(rng, answer, n = 3, least = 0) {
  const out = new Set([answer]);
  const span = Math.max(3, Math.min(10, Math.round(Math.abs(answer) / 5)));
  while (out.size < n) {
    const v = answer + (rng() < 0.3 && Math.abs(answer) >= 12 ? 10 : int(rng, 1, span)) * (rng() < 0.5 ? -1 : 1);
    if (v >= least) out.add(v);
  }
  return shuffle(rng, [...out]);
}

// A big number as crates of ten and loose ones, never dozens of little pictures.
export const amount = (n, food = 'apple') => h('span', { class: 'amount', role: 'img', 'aria-label': `${n} ${food}s` },
  h('b', { class: 'total', 'aria-hidden': 'true' }, `${n}`),
  h('span', { class: 'crates', 'aria-hidden': 'true' },
    Array.from({ length: Math.floor(n / 10) }, () => h('i', { class: 'crate' }, '10')),
    Array.from({ length: n % 10 }, () => h('i', { class: 'unit' }))));

const CRATES = [10, 5, 1];

export default {
  id: 'basket',
  title: "Elephant's Basket",
  place: "Elephant's Picnic",
  skill: 'Practises counting out one, two or three. After the first rounds, your child says when it is enough.',
  tip: 'At snack time ask for two grapes, and count them into a hand together.',
  free: false,
  top: TOP + 1,
  voice: 'maths',
  paper: 'maths',
  family: 'maths',
  close: 'Thank you for the picnic, says the elephant.',
  ask: 'Can you bring me two spoons?',
  scene: () => frame(ELEPHANT
    + '<path class="f-wood" stroke="var(--a-navy)" stroke-width="3" d="M26 138H174L160 196H40Z"/>'
    + place('apple', 72, 160, 0.34) + place('apple', 128, 160, 0.34), 200, 200),
  art() { return this.scene(); },

  make(level, rng) {
    return unlike(rng, 'basket', () => {
      // Level 3 is met by four year olds in their first set: a small number to make, sums from level 4.
      if (level === 3) return { food: one(rng, FRUIT), sum: { f: 'n', a: int(rng, 3, 9) } };
      if (level > 3) return { food: one(rng, FRUIT), sum: express(rng, level, amountFor(level, rng)) };
      const supply = SUPPLY[level];
      return {
        food: one(rng, FRUIT), want: int(rng, 1, level < 1 ? 2 : 3), supply,
        // Which of the waiting things sit a little higher, so the row never looks the same twice.
        lift: Array.from({ length: supply }, () => int(rng, 0, 1)),
      };
    });
  },

  verify({ food, want, supply, lift, sum }, level) {
    if (level >= 3) {
      const v = value(sum);
      if (!FRUIT.includes(food) || !Number.isInteger(v) || v < 2 || v > 100) throw new Error('basket: wrong sum');
      return true;
    }
    if (!FRUIT.includes(food)) throw new Error('basket: unknown food');
    if (![1, 2, 3].includes(want) || (level < 1 && want > 2)) throw new Error('basket: wrong number wanted');
    if (supply !== SUPPLY[level] || lift?.length !== supply) throw new Error('basket: wrong supply');
    return true;
  },

  mount(ctx, puzzle) {
    if (ctx.level >= 3) return fill(ctx, puzzle);
    const { food, want, supply, lift } = puzzle;
    const { scope, audio, level } = ctx;
    const tick = level >= 1; // the child says when it is enough
    const card = level >= 2; // no places to fill: a picture shows how many
    let got = 0, over = false;
    const slots = card ? [] : Array.from({ length: want }, () => h('span', { class: 'slot' }));
    const basket = h('div', { class: 'basket' }, slots);
    const items = Array.from({ length: supply }, (_, i) =>
      button(scope, { class: lift[i] ? 'item up' : 'item', 'aria-label': food }, give, pic(food)));
    const done = tick && button(scope, { class: 'enough', 'aria-label': 'That is enough' }, finish, pic('check'));
    const order = card && h('div', { class: 'order', role: 'img', 'aria-label': apples(want, food) },
      Array.from({ length: want }, () => pic(food)));
    const root = h('div', { class: `g g-basket${tick ? ' choose' : ''}${supply > 4 ? ' many' : ''}` },
      h('div', { class: 'figure' }, draw(elephant(), 'friend'), basket), order, done, h('div', { class: 'supply' }, items));
    ctx.stage.append(root);
    const ask = `Tap ${apples(want, food).toLowerCase()} for the elephant.`;
    ctx.tell(tick ? `${ask} Then tap the tick.` : ask);
    // So many of the food, into the elephant's basket; the tick when the child says it is enough.
    const wantLine = line(Array.from({ length: Math.min(want, 5) }, () => food));
    ctx.goal?.(ctx.baby ? [wantLine] : [wantLine, elephant(), ...(tick ? ['check'] : [])]);
    hints(ctx, () => (over ? { target: null } : tick && got === want
      ? { target: done, answer: true, say: 'That is enough. Tap the tick.' }
      : { target: items.find(b => !b.classList.contains('gone')), say: `Tap the ${food}. It hops into the basket.` }));

    function give(el) {
      if (over || el.classList.contains('gone')) return wiggle(ctx, el);
      if (got >= want) {
        // One too many: it comes straight back.
        audio.soft();
        nudge(scope, el, 'handed-back', 900);
        return ctx.tell(`Here is your ${food} back. The elephant has enough.`);
      }
      got++;
      unhint([...items, ...(done ? [done] : [])]);
      const thing = pic(food);
      const slot = card ? h('span', { class: 'slot' }) : slots[got - 1];
      if (card) basket.append(slot);
      slot.append(thing);
      slot.classList.add('full');
      hop(el, thing);
      el.classList.add('gone');
      count(audio, got);
      if (tick || got < want) {
        ctx.tell(tick ? `${ask} Then tap the tick.` : ask, { say: false });
        return audio.say(`${WORDS[got]}.`);
      }
      finish();
    }

    function finish() {
      if (over) return wiggle(ctx, done);
      if (got < want) {
        ctx.slip(done);
        return ctx.tell(`Not enough yet. Tap another ${food}.`);
      }
      over = true;
      ctx.guide(null);
      unhint([...items, ...(done ? [done] : [])]);
      for (const b of items) if (!b.classList.contains('gone')) b.classList.add('faded');
      ctx.tell(`${apples(want, food)}. Thank you!`);
      root.classList.add('done');
      heard(scope, 900).then(() => ctx.win(basket));
    }
  },
};

// Levels 3 and up: the card says how many; load the basket with crates of ten, five and one, then tap the tick.
function fill(ctx, { food, sum }) {
  const { scope, audio } = ctx;
  const want = value(sum);
  const load = [];
  let got = 0, over = false;
  const basket = h('div', { class: 'load', role: 'status' }, amount(0, food));
  const crates = CRATES.map(n => button(scope, { class: 'item crate-pick', 'aria-label': `Add ${n} ${food}${n > 1 ? 's' : ''}` },
    () => add(n), h('b', {}, `+${n}`), pic(food)));
  const back = button(scope, { class: 'back-out', 'aria-label': 'Take the last one back' }, takeBack, '↶');
  const done = button(scope, { class: 'enough', 'aria-label': 'That is enough' }, finish, pic('check'));
  const root = h('div', { class: 'g g-basket sums' },
    h('p', { class: 'sum-card', 'aria-label': say(sum) }, text(sum)),
    h('div', { class: 'figure' }, draw(elephant(), 'friend'), basket),
    h('div', { class: 'supply' }, crates, back, done));
  ctx.stage.append(root);
  const q = say(sum);
  // The top sum is too long to say in words on a short screen: the card shows it.
  const ask = ctx.level >= 10 ? 'Work out the card. Tap crates, then the tick.'
    : sum.f === 'n' ? `Make ${q}. Tap crates, then the tick.`
      : `${q[0].toUpperCase()}${q.slice(1)}? Tap crates, then the tick.`;
  ctx.tell(ask);
  ctx.goal?.([food, elephant(), 'check']);
  hints(ctx, () => {
    if (over) return { target: null };
    if (got === want) return { target: done, answer: true, say: 'That is just right. Tap the tick.' };
    if (got > want) return { target: back, say: 'Too many. Take one back.' };
    const i = CRATES.findIndex(n => n <= want - got);
    return { target: crates[i], say: `You need ${want}. Add ${CRATES[i]}.` };
  });
  function show() {
    unhint([...crates, back, done]);
    basket.replaceChildren(amount(got, food));
    // The question stays on screen; the count is only spoken.
    ctx.tell(ask, { say: false });
    ctx.audio.say(`${got}.`);
  }
  function add(n) {
    if (over || got + n > 120) return wiggle(ctx, basket);
    got += n;
    load.push(n);
    audio.tap();
    count(audio, load.length % 8 || 8);
    show();
  }
  function takeBack() {
    if (over || !load.length) return wiggle(ctx, back);
    got -= load.pop();
    audio.soft();
    show();
  }
  function finish() {
    if (over) return wiggle(ctx, done);
    if (got !== want) {
      ctx.slip(done);
      return ctx.tell(got < want ? 'Not enough yet. Tap another crate.' : 'Too many. Tap the back arrow.');
    }
    over = true;
    ctx.guide(null);
    unhint([...crates, back, done]);
    ctx.tell(`${want} ${food}s. Thank you!`);
    root.classList.add('done');
    heard(scope, 900).then(() => ctx.win(basket));
  }
}
