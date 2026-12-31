// Which Picnic Has More? Skill: see more and less at a glance, without counting.
// Core loop: two blankets in full view, tap the one with more.
// Machine: a balance under the blankets; it always sinks on the side with more.
// Feedback: any tap tips the balance toward the truth, then it levels again for another go.
// Ramp: 0 one against three, no slips; 1 also one against two; 2 the few are big and the many small.
// Never more than three on a plate.
// Levels 3 to 9: each blanket holds a number or a sum; the bigger one has more.
// Level 10: each blanket holds two sums, so both totals must be added up first.
import { h, draw, pic, button, nudge } from '../engine/dom.js';
import { int, one } from '../engine/random.js';
import { place } from '../art.js';
import { art as frame } from '../pals.js';
import { hints, unhint, heard, unlike, wiggle, TOP, value, text, say, express, amountFor, amount } from './basket.js';
import { scene } from '../goal.js';

export const FOODS = ['apple', 'carrot', 'mushroom', 'flower', 'shell'];
export const PAIRS = [[[1, 3]], [[1, 3], [1, 2]], [[1, 3], [1, 2]]];
const at = level => PAIRS[level];
// What a blanket is worth: a sum, or (at the top) two sums added together.
export const worth = pile => (Array.isArray(pile) ? pile.reduce((t, e) => t + value(e), 0) : value(pile));

export default {
  id: 'picnic',
  title: 'Which Picnic Has More?',
  place: 'The Two Blankets',
  skill: 'Practises seeing which pile has more, by looking.',
  tip: 'Put one block in one pile and lots in another, and ask which pile has more.',
  free: false,
  top: TOP + 1,
  voice: 'maths',
  paper: 'maths',
  family: 'maths',
  close: 'What a good picnic. You found the ones with more.',
  ask: 'Which has more, your plate or mine?',
  scene: () => frame('<path d="M8 76L92 92" stroke="currentColor" stroke-width="4"/><path d="M50 84L40 108H60Z" fill="currentColor"/>'
    + place('apple', 20, 60, 0.26) + place('apple', 72, 74, 0.26) + place('apple', 88, 77, 0.26) + place('apple', 80, 56, 0.26), 100, 120),
  art() { return this.scene(); },

  make(level, rng) {
    return unlike(rng, 'picnic', () => {
      if (level > TOP) {
        const a = int(rng, 30, 60), b = a + (rng() < 0.5 ? -1 : 1) * int(rng, 1, 3);
        const two = total => { const part = int(rng, 12, total - 12); return [express(rng, 6, part), express(rng, 7, total - part)]; };
        return { food: one(rng, FOODS), piles: [two(a), two(b)] };
      }
      if (level >= 3) {
        const v = amountFor(level, rng), gap = int(rng, 1, Math.max(2, Math.round(v / 5)));
        const w = v - gap >= 2 && rng() < 0.5 ? v - gap : v + gap;
        // Level 3 is met by four year olds in their first set: plain numbers there, sums from level 4.
        const sum = n => level === 3 ? { f: 'n', a: n } : express(rng, level, n);
        return { food: one(rng, FOODS), piles: [sum(v), sum(w)] };
      }
      const [few, many] = one(rng, at(level));
      const left = rng() < 0.5;
      // lay: how the food is set out on the two plates. bulky: the smaller pile is drawn large.
      return { food: one(rng, FOODS), piles: left ? [many, few] : [few, many], lay: int(rng, 0, 3), bulky: level >= 2 };
    });
  },

  verify({ food, piles, lay, bulky }, level) {
    if (level >= 3) {
      const v = piles.map(worth);
      if (level > TOP && !piles.every(p => Array.isArray(p) && p.length === 2)) throw new Error('picnic: piles are wrong');
      if (!FOODS.includes(food) || v.length !== 2 || v[0] === v[1] || v.some(n => !Number.isInteger(n) || n < 1 || n > 130)) throw new Error('picnic: piles are wrong');
      return true;
    }
    if (bulky !== (level >= 2)) throw new Error('picnic: wrong sizes');
    if (![0, 1, 2, 3].includes(lay)) throw new Error('picnic: unknown layout');
    if (!FOODS.includes(food)) throw new Error('picnic: unknown food');
    const [few, many] = [...piles].sort((a, b) => a - b);
    if (piles.length !== 2 || !at(level).some(p => p[0] === few && p[1] === many)) throw new Error('picnic: piles are wrong');
    return true;
  },

  mount(ctx, { food, piles, lay, bulky }) {
    const { scope, audio } = ctx;
    const sums = ctx.level >= 3;
    const sizes = sums ? piles.map(worth) : piles;
    const double = ctx.level > TOP;
    const forms = sums ? piles.flat().map(n => n.f) : [];
    const hidden = forms.filter(f => ['bond', 'unk', 'ratio'].includes(f)).length;
    const ask = double ? 'Add up each side. Tap the bigger total.'
      : !sums ? 'Tap the side with more.'
        : hidden === 1 ? 'Find the ? number. Then tap the bigger one.'
        : hidden ? 'Find both ? numbers. Tap the bigger one.'
          : forms.every(f => f === 'n') ? 'Tap the side with the bigger number.' : 'Work out both sides. Tap the bigger one.';
    const big = sizes[0] > sizes[1] ? 0 : 1;
    let busy = false, done = false;
    const blankets = piles.map((n, i) => button(scope,
      { class: 'blanket', 'aria-label': `${i ? 'This blanket, on the right' : 'This blanket, on the left'}${sums ? `: ${[n].flat().map(say).join(', and ')}` : ''}` },
      () => choose(i),
      draw('<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M50 0L3 100M50 0L97 100" fill="none" stroke="currentColor" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>', 'strings'),
      double ? h('span', { class: 'pan sum' }, [pic(food), h('b', {}, text(n[0])), h('b', {}, `+ ${text(n[1])}`)])
        : sums ? h('span', { class: 'pan sum' }, n.f === 'n' ? amount(n.a, food) : [pic(food), h('b', {}, text(n))])
        : h('span', { class: `pan lay-${lay}${bulky ? (i === big ? ' small' : ' large') : ''}` }, Array.from({ length: n }, () => pic(food)))));
    const root = h('div', { class: `g g-picnic${sums ? ' sums' : ''}` }, h('div', { class: 'scales' },
      h('span', { class: 'cloth', 'aria-hidden': 'true' }),
      h('span', { class: 'post', 'aria-hidden': 'true' }),
      h('span', { class: 'beam', 'aria-hidden': 'true' }),
      blankets,
      h('span', { class: 'knob', 'aria-hidden': 'true' })));
    ctx.stage.append(root);
    ctx.tell(ask);
    // A few, more, and the finger on the one with more.
    const pile = n => scene(120, Array.from({ length: n }, (_, k) => place(food, 30 + 60 * (k % 2), 28 + 44 * Math.floor(k / 2), 0.5)).join(''));
    ctx.goal?.([pile(2), pile(4), 'paw']);
    const pans = blankets.map(b => b.children[1]);
    hints(ctx, () => ({
      // The paw always shows the left blanket, so it says nothing about which has more.
      target: done ? null : blankets[big], gesture: blankets[0], others: [blankets[1 - big]],
      say: sums ? 'This one is bigger. Tap it.' : 'This one has more. Tap it.',
    }));

    function choose(i) {
      // The one with more is taken at once, even while the balance is still moving.
      if (done || (busy && i !== big)) return wiggle(ctx, pans[i]);
      root.classList.remove('tip-left', 'tip-right');
      root.classList.add(big ? 'tip-right' : 'tip-left');
      if (i === big) {
        ctx.thud?.('thud');
        done = true;
        ctx.guide(null);
        unhint(blankets);
        blankets[i].classList.add('chosen');
        ctx.tell('Yes! This one has more.');
        ctx.good(blankets[i]);
        heard(scope, 900).then(() => ctx.win(blankets[i]));
        return;
      }
      busy = true;
      // Two year olds are only shown, never marked wrong.
      if (ctx.level < 1) { audio.soft(); nudge(scope, pans[i], 'try-again'); } else ctx.slip(pans[i]);
      ctx.tell(sums ? `Not that one. ${ask}` : 'Not that one. Tap the one with more.');
      scope.after(1400, () => { if (!done) root.classList.remove('tip-left', 'tip-right'); busy = false; });
    }
  },
};
