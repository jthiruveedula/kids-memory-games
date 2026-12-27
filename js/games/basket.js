// Elephant's Basket. Skill: give a set of one, two or three, and (after age two) say when that is enough.
// Core loop: tap an apple, it hops into the basket; from level 1 press the tick when it is enough.
// Machine: one basket. A spare apple is kindly handed back.
// Feedback: each apple rings a higher note and is counted aloud.
// Ramp: 0 places show one or two; 1 places, one to three, tick; 2 a picture card instead of places.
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

export default {
  id: 'basket',
  title: "Elephant's Basket",
  place: "Elephant's Picnic",
  skill: 'Practises counting out one, two or three. After the first rounds, your child says when it is enough.',
  tip: 'At snack time ask for two grapes, and count them into a hand together.',
  free: false,
  top: 2,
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
      const supply = SUPPLY[level];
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
    if (supply !== SUPPLY[level] || lift?.length !== supply) throw new Error('basket: wrong supply');
    return true;
  },

  mount(ctx, { food, want, supply, lift }) {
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
    const ask = `Give the elephant ${apples(want, food).toLowerCase()}.`;
    ctx.tell(tick ? `${ask} Then tap the tick.` : ask);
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
      if (tick || got < want) return ctx.tell(`${WORDS[got]}.`);
      finish();
    }

    function finish() {
      if (over) return wiggle(ctx, done);
      if (got < want) {
        ctx.slip(done);
        return ctx.tell(ask);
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
