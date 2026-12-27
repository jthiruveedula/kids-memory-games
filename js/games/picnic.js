// Which Picnic Is Bigger? Skill: see more and less at a glance, without counting.
// Core loop: two blankets in full view, tap the bigger pile.
// Machine: a balance under the blankets; it always sinks on the side with more.
// Feedback: any tap tips the balance toward the truth, then it levels again for another go.
// Ramp: age two sees one against three, no slips; age three sees at least double.
import { h, draw, pic, button } from '../engine/dom.js';
import { int, one } from '../engine/random.js';
import { place } from '../art.js';
import { art as frame } from '../pals.js';
import { hints, unhint, heard, unlike } from './basket.js';

export const FOODS = ['apple', 'carrot', 'mushroom', 'flower', 'shell'];
export const PAIRS = [[[1, 3]], [[1, 3], [1, 4], [2, 4], [2, 5]]];
const at = level => PAIRS[level < 1 ? 0 : 1];

export default {
  id: 'picnic',
  title: 'Which Picnic Is Bigger?',
  place: 'The Two Blankets',
  skill: 'Practises telling a big pile from a small one by looking.',
  tip: 'Put one block in one pile and lots in another, and ask which pile is bigger.',
  free: false,
  top: 1,
  voice: 'maths',
  paper: 'maths',
  close: 'What a good picnic. You found the big piles.',
  ask: 'Which has more, your plate or mine?',
  scene: () => frame('<path d="M8 76L92 92" stroke="currentColor" stroke-width="4"/><path d="M50 84L40 108H60Z" fill="currentColor"/>'
    + place('apple', 20, 60, 0.26) + place('apple', 72, 74, 0.26) + place('apple', 88, 77, 0.26) + place('apple', 80, 56, 0.26), 100, 120),
  art() { return this.scene(); },

  make(level, rng) {
    return unlike(rng, 'picnic', () => {
      const [few, many] = one(rng, at(level));
      const left = rng() < 0.5;
      // lay: how the food is set out on the two plates.
      return { food: one(rng, FOODS), piles: left ? [many, few] : [few, many], lay: int(rng, 0, 3) };
    });
  },

  verify({ food, piles, lay }, level) {
    if (![0, 1, 2, 3].includes(lay)) throw new Error('picnic: unknown layout');
    if (!FOODS.includes(food)) throw new Error('picnic: unknown food');
    const [few, many] = [...piles].sort((a, b) => a - b);
    if (piles.length !== 2 || !at(level).some(p => p[0] === few && p[1] === many)) throw new Error('picnic: piles are wrong');
    return true;
  },

  mount(ctx, { food, piles, lay }) {
    const { scope, audio } = ctx;
    const big = piles[0] > piles[1] ? 0 : 1;
    let busy = false, done = false;
    const blankets = piles.map((n, i) => button(scope,
      { class: 'blanket', 'aria-label': i ? 'This blanket, on the right' : 'This blanket, on the left' },
      () => choose(i),
      draw('<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M50 0L3 100M50 0L97 100" fill="none" stroke="currentColor" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>', 'strings'),
      h('span', { class: `pan lay-${lay}` }, Array.from({ length: n }, () => pic(food)))));
    const root = h('div', { class: 'g g-picnic' }, h('div', { class: 'scales' },
      h('span', { class: 'post', 'aria-hidden': 'true' }),
      h('span', { class: 'beam', 'aria-hidden': 'true' }),
      blankets,
      h('span', { class: 'knob', 'aria-hidden': 'true' })));
    ctx.stage.append(root);
    ctx.tell('Tap the bigger picnic.');
    hints(ctx, () => ({
      target: done ? null : blankets[big], others: [blankets[1 - big]],
      say: 'This one has more. Tap it.',
    }));

    function choose(i) {
      if (busy || done) return;
      const tip = big ? 'tip-right' : 'tip-left';
      root.classList.add(tip);
      audio.thud();
      if (i === big) {
        done = true;
        ctx.guide(null);
        unhint(blankets);
        blankets[i].classList.add('chosen');
        ctx.tell('Yes! The big side goes down.');
        ctx.good(blankets[i]);
        heard(scope, 900).then(() => ctx.win(blankets[i]));
        return;
      }
      busy = true;
      // Two year olds are only shown, never marked wrong.
      if (ctx.level < 1) audio.soft(); else ctx.slip(blankets[i]);
      ctx.tell('Look, the other side is bigger. Tap that one.');
      scope.after(1800, () => { root.classList.remove(tip); busy = false; });
    }
  },
};
