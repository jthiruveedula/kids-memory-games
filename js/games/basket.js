// Elephant's Basket. Skill: give a set of one, two or three (one tag each, last word says how many).
// Core loop: the empty places show how many, tap an apple, it hops into a place.
// Machine: one basket with exactly that many places; it is done when no place is empty.
// Feedback: each apple rings a higher note and is counted aloud; nothing can be wrong.
// Ramp: age two gives one or two, age three gives one to three.
import { h, draw, pic, button, nudge } from '../engine/dom.js';
import { int, one } from '../engine/random.js';
import { place } from '../art.js';
import { art as frame } from '../pals.js';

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

// The three hints: point at the answer, fade the rest, then show how. `now()` names what matters.
export function hints(ctx, now) {
  ctx.guide(step => {
    const { target, others = [], say } = now();
    if (!target) return;
    if (step === 1) nudge(ctx.scope, target, 'point', 1100);
    if (step >= 2) for (const el of others) el.classList.add('faded');
    if (step === 3) {
      target.classList.add('glow');
      ctx.tell(say);
    }
  });
}
export const unhint = els => { for (const el of els) el.classList.remove('faded', 'glow'); };

export default {
  id: 'basket',
  title: "Elephant's Basket",
  place: "Elephant's Picnic",
  skill: 'Practises counting out a small set, one apple for each place.',
  tip: 'At snack time ask for two grapes, and count them into a hand together.',
  free: false,
  top: 1,
  voice: 'maths',
  paper: 'maths',
  close: 'The elephant has a full basket. Thank you.',
  ask: 'Can you bring me two spoons?',
  scene: () => frame(ELEPHANT
    + '<path class="f-wood" stroke="var(--a-navy)" stroke-width="3" d="M26 138H174L160 196H40Z"/>'
    + place('apple', 72, 160, 0.34) + place('apple', 128, 160, 0.34), 200, 200),
  art() { return this.scene(); },

  make(level, rng) {
    return unlike(rng, 'basket', () => {
      const supply = level < 1 ? 3 : 4;
      return {
        food: one(rng, FRUIT), want: int(rng, 1, level < 1 ? 2 : 3), supply,
        // Which of the waiting things sit a little higher, so the row never looks the same twice.
        lift: Array.from({ length: supply }, () => int(rng, 0, 1)),
      };
    });
  },

  verify({ food, want, supply, lift }, level) {
    if (!FRUIT.includes(food)) throw new Error('basket: unknown food');
    if (![1, 2, 3].includes(want) || (level < 1 && want > 2)) throw new Error('basket: wrong number wanted');
    if (supply !== (level < 1 ? 3 : 4) || lift?.length !== supply) throw new Error('basket: wrong supply');
    return true;
  },

  mount(ctx, { food, want, supply, lift }) {
    const { scope, audio } = ctx;
    let got = 0;
    const slots = Array.from({ length: want }, () => h('span', { class: 'slot' }));
    const basket = h('div', { class: 'basket' }, slots);
    const items = Array.from({ length: supply }, (_, i) =>
      button(scope, { class: lift[i] ? 'item up' : 'item', 'aria-label': food }, give, pic(food)));
    const root = h('div', { class: 'g g-basket' },
      h('div', { class: 'figure' }, draw(elephant(), 'friend'), basket), h('div', { class: 'supply' }, items));
    ctx.stage.append(root);
    ctx.tell(`Give the elephant ${apples(want, food).toLowerCase()}.`);
    hints(ctx, () => ({
      target: got < want ? items.find(b => !b.disabled) : null,
      say: `Tap the ${food}. It hops into the basket.`,
    }));

    function give(el) {
      if (got >= want || el.disabled) return;
      const slot = slots[got++];
      unhint(items);
      const thing = pic(food);
      slot.append(thing);
      slot.classList.add('full');
      hop(el, thing);
      el.disabled = true;
      el.classList.add('gone');
      audio.note(got * 2, 0.35);
      if (got < want) return ctx.tell(`${WORDS[got]}.`);
      ctx.guide(null);
      for (const b of items) { b.disabled = true; if (!b.classList.contains('gone')) b.classList.add('faded'); }
      ctx.tell(`${apples(want, food)}. Thank you!`);
      root.classList.add('done');
      heard(scope, 900).then(() => ctx.win(basket));
    }
  },
};
