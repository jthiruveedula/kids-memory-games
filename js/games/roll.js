// Roll Together! Skill: two small groups become one bigger group.
// Core loop: tap each hill, its apples roll down into one meadow; hear them counted.
// Machine: two slopes that meet; nothing is ever hidden, so together is what you see.
// Feedback: each apple in the meadow lights and rings as it is counted.
// Ramp: level 0 just rolls, up to three; level 1 picks of two pictures, level 2 of three (one more, one fewer).
import { h, pic, button } from '../engine/dom.js';
import { int, one, shuffle } from '../engine/random.js';
import { place } from '../art.js';
import { art as frame } from '../pals.js';
import { hop, unhint, heard, apples, unlike, FRUIT, WORDS } from './basket.js';
import { answer, point, wiggle } from './drop.js';

export const SPLITS = [[1, 1], [1, 2], [2, 1]];

export default {
  id: 'roll',
  title: 'Roll Together!',
  place: 'The Two Hills',
  skill: 'Shows that two little groups put together make one bigger group.',
  tip: 'Put your apples and mine in one bowl, and count them all together.',
  free: false,
  top: 2,
  family: 'maths',
  voice: 'maths',
  paper: 'maths',
  close: 'Down they rolled, and there were more together.',
  ask: 'What happens when your toys and my toys go in one box?',
  scene: () => frame('<path d="M0 50Q30 54 50 104Q70 54 100 50V112H0Z" fill="currentColor" opacity=".25"/>'
    + place('apple', 16, 40, 0.26) + place('apple', 84, 40, 0.26) + place('apple', 50, 92, 0.26), 100, 120),
  art() { return this.scene(); },

  make(level, rng) {
    return unlike(rng, 'roll', () => {
      const groups = [...SPLITS[int(rng, 0, SPLITS.length - 1)]];
      // Where each waiting apple rests on its slope (0 high, 1 middle, 2 low).
      const rest = groups.map(n => n === 1 ? [int(rng, 0, 2)] : [0, 2]);
      const food = one(rng, FRUIT), total = groups[0] + groups[1];
      // The wrong pictures are one more or one fewer: it takes a real look to tell.
      const other = total + (rng() < 0.5 ? -1 : 1);
      const choices = level < 1 ? null : shuffle(rng, level < 2 ? [total, other] : [total - 1, total, total + 1]);
      return { food, groups, rest, choices };
    });
  },

  verify({ food, groups, rest, choices }, level) {
    if (!FRUIT.includes(food)) throw new Error('roll: unknown food');
    if (!SPLITS.some(([a, b]) => a === groups[0] && b === groups[1]) || groups.length !== 2) throw new Error('roll: groups are wrong');
    if (rest?.length !== 2 || rest.some((r, i) => r.length !== groups[i] || r.some(p => ![0, 1, 2].includes(p)))) throw new Error('roll: apples misplaced');
    if (level < 1) { if (choices !== null) throw new Error('roll: scored too early'); return true; }
    const total = groups[0] + groups[1];
    if (new Set(choices).size !== (level < 2 ? 2 : 3) || !choices.includes(total)) throw new Error('roll: missing answer');
    if (choices.some(c => !Number.isInteger(c) || c < 1 || Math.abs(c - total) > 1)) throw new Error('roll: choices not one apart');
    return true;
  },

  mount(ctx, { food, groups, rest, choices }) {
    const { scope, audio } = ctx;
    const total = groups[0] + groups[1];
    let rolled = 0, done = false, buttons = [];
    const spots = Array.from({ length: total }, () => h('span', { class: 'spot' }));
    const meadow = h('div', { class: 'meadow' }, spots);
    const hills = groups.map((n, i) => button(scope,
      { class: `hill ${i ? 'right' : 'left'}`, 'aria-label': `The ${food}s on the ${i ? 'right' : 'left'} hill` },
      roll, h('span', { class: 'group' }, rest[i].map(p => { const el = pic(food); el.classList.add(`at-${p}`); return el; }))));
    const low = h('div', { class: 'basin' }, meadow);
    const root = h('div', { class: 'g g-roll' }, h('div', { class: 'chutes' }, hills), low);
    ctx.stage.append(root);
    ctx.tell(`Tap the ${food}s. Let them roll together.`);
    const used = new Set();
    const hint = step => {
      if (rolled < 2) {
        const hill = hills[used.has(hills[0]) ? 1 : 0];
        point(scope, hill);
        return hill;
      }
      if (done || !buttons.length) return undefined;
      if (step === 1) { buttons.forEach(b => point(scope, b)); return buttons[0]; }
      const good = buttons[choices.indexOf(total)];
      buttons.forEach(b => b !== good && b.classList.add('faded'));
      point(scope, good);
      if (step > 2) { good.classList.add('glow'); ctx.tell(`This picture has the same ${food}s. Tap it.`); }
      return answer(good);
    };
    ctx.guide(hint);

    let next = 0;
    async function roll(el) {
      if (used.has(el)) return wiggle(ctx, el);
      used.add(el);
      audio.tap();
      audio.roll(0.8);
      const from = [...el.firstElementChild.children];
      for (const old of from) {
        const spot = spots[next++], thing = pic(food);
        spot.append(thing);
        hop(old, thing);
      }
      el.firstElementChild.classList.add('gone');
      if (++rolled < 2) return ctx.tell('And the other hill.');
      ctx.guide(null);
      await scope.wait(850);
      // One utterance, ending on how many there are; each apple lights as its word is said.
      const words = WORDS.slice(1, total + 1).join(', ').toLowerCase();
      ctx.tell(`${words[0].toUpperCase()}${words.slice(1)}!`);
      for (let i = 0; i < total; i++) {
        spots[i].classList.add('counted');
        if (audio.count) audio.count(i + 1);
        else audio.note((i + 1) * 2, 0.3);
        await scope.wait(550);
      }
      await heard(scope, 200);
      if (!choices) { done = true; return ctx.win(meadow); }
      ask();
    }

    function ask() {
      buttons = choices.map(n => button(scope,
        { class: 'choice', 'aria-label': n === 4 ? `Four ${food}s` : apples(n, food) },
        el => choose(n, el), Array.from({ length: n }, () => pic(food))));
      // The hills are finished with: the pictures take their place, the meadow stays.
      root.firstElementChild.replaceChildren(...buttons);
      root.firstElementChild.className = 'choices';
      ctx.tell('Which picture shows them together?');
      ctx.guide(hint);
    }

    function choose(n, el) {
      if (done) return wiggle(ctx, el);
      if (n !== total) {
        ctx.slip(el);
        return ctx.tell('Which picture shows them together?');
      }
      done = true;
      ctx.guide(null);
      unhint(buttons);
      el.classList.add('chosen');
      ctx.tell(`Yes! ${apples(total, food)}, all together.`);
      ctx.good(el);
      heard(scope, 900).then(() => ctx.win(el));
    }
  },
};
