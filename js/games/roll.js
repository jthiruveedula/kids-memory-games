// Roll Together! Skill: two small groups become one bigger group.
// Core loop: tap each hill, its apples roll down into one meadow; hear them counted.
// Machine: two slopes that meet; nothing is ever hidden, so together is what you see.
// Feedback: each apple in the meadow lights and rings as it is counted.
// Ramp: level 0 just rolls, up to three; level 1 up to four, picks of two pictures; level 2 up to five, of three.
// 3 to 9 roll crates and sums: add, take away, equal groups, parts, below zero, and a missing sack at 9.
import { h, pic, button } from '../engine/dom.js';
import { int, one, shuffle } from '../engine/random.js';
import { place } from '../art.js';
import { art as frame } from '../pals.js';
import { hop, hints, unhint, heard, unlike, FRUIT, TOP, value, text, say, signed, express, amountFor, amount, near } from './basket.js';
import { answer, point, thump, wiggle } from './drop.js';

export const SPLITS = [[1, 1], [1, 2], [2, 1]];
// Older levels put more together; a hill holds three at most.
const MORE = [SPLITS, [...SPLITS, [2, 2], [1, 3], [3, 1]], [...SPLITS, [2, 2], [1, 3], [3, 1], [2, 3], [3, 2]]];
const NUMBER = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];

// What each hill holds at levels 3 to 8. A minus on the right hill takes away.
// Level 5 has one sum to work out, level 6 has two.
function loads(level, rng) {
  const n = a => ({ f: 'n', a });
  if (level === 3) return [n(int(rng, 3, 10)), n(int(rng, 2, 10))];
  if (level === 4) return rng() < 0.5 ? [n(int(rng, 5, 12)), n(int(rng, 2, 8))] : [n(int(rng, 11, 20)), n(-int(rng, 2, 9))];
  const sum = () => express(rng, level, amountFor(level, rng));
  if (level === 7) return [sum(), n(-int(rng, 20, 70))];
  if (level === 5) return [sum(), n(int(rng, 5, 40))];
  if (level === 6) return [sum(), sum()];
  return [sum(), rng() < 0.5 ? sum() : n(int(rng, 5, 40))];
}
// The total the child picks; at levels 9 and 10 it is the number in one sack.
// Level 10 ('both'): a sacks and b loose weigh the same as m sacks and k loose.
const answerTo = ({ hills, sum }) => !sum ? value(hills[0]) + value(hills[1]) : sum.f === 'both' ? (sum.k - sum.b) / (sum.a - sum.m) : value(sum);
function bothSacks(rng) {
  const a = int(rng, 4, 7), m = int(rng, 2, a - 2), b = int(rng, 1, 12);
  return { f: 'both', a, b, m, k: (a - m) * int(rng, 3, 12) + b };
}

export default {
  id: 'roll',
  title: 'Roll Together!',
  place: 'The Two Hills',
  skill: 'Shows that two little groups put together make one bigger group.',
  tip: 'Put your apples and mine in one bowl, and count them all together.',
  free: false,
  top: TOP + 1,
  family: 'maths',
  css: ['maths', 'physics'],
  voice: 'maths',
  paper: 'maths',
  close: 'Down they rolled, and there were more together.',
  ask: 'What happens when your toys and my toys go in one box?',
  scene: () => frame('<path d="M0 50Q30 54 50 104Q70 54 100 50V112H0Z" fill="currentColor" opacity=".25"/>'
    + place('apple', 16, 40, 0.26) + place('apple', 84, 40, 0.26) + place('apple', 50, 92, 0.26), 100, 120),
  art() { return this.scene(); },

  make(level, rng) {
    return unlike(rng, 'roll', () => {
      if (level >= 3) {
        const round = level > TOP ? { food: one(rng, FRUIT), sum: bothSacks(rng) } : level >= 9 ? { food: one(rng, FRUIT), sum: { f: 'unk', a: int(rng, 2, 6), b: int(rng, 1, 12) } } : { food: one(rng, FRUIT), hills: loads(level, rng) };
        if (round.sum?.f === 'unk') round.sum.c = round.sum.a * int(rng, 2, 12) + round.sum.b;
        const v = answerTo(round);
        return { ...round, choices: near(rng, v, 3, level === 7 ? -100 : 0) };
      }
      const groups = [...one(rng, MORE[level])];
      // Where each waiting apple rests on its slope (0 high, 1 middle, 2 low).
      const rest = groups.map(n => shuffle(rng, [0, 1, 2]).slice(0, n).sort());
      const food = one(rng, FRUIT), total = groups[0] + groups[1];
      // The wrong pictures are one more or one fewer: it takes a real look to tell.
      const other = total + (rng() < 0.5 ? -1 : 1);
      const choices = level < 1 ? null : shuffle(rng, level < 2 ? [total, other] : [total - 1, total, total + 1]);
      return { food, groups, rest, choices };
    });
  },

  verify({ food, groups, rest, choices, hills, sum }, level) {
    if (!FRUIT.includes(food)) throw new Error('roll: unknown food');
    if (level >= 3) {
      const v = answerTo({ hills, sum });
      if (level > TOP && !(sum?.f === 'both' && v > 0 && sum.a * v + sum.b === sum.m * v + sum.k)) throw new Error('roll: sacks do not balance');
      if (!Number.isInteger(v) || choices.length !== 3 || new Set(choices).size !== 3 || !choices.includes(v)) throw new Error('roll: missing answer');
      return true;
    }
    if (groups?.length !== 2 || !MORE[level].some(([a, b]) => a === groups[0] && b === groups[1])) throw new Error('roll: groups are wrong');
    if (rest?.length !== 2 || rest.some((r, i) => r.length !== groups[i] || r.some(p => ![0, 1, 2].includes(p)))) throw new Error('roll: apples misplaced');
    if (level < 1) { if (choices !== null) throw new Error('roll: scored too early'); return true; }
    const total = groups[0] + groups[1];
    if (new Set(choices).size !== (level < 2 ? 2 : 3) || !choices.includes(total)) throw new Error('roll: missing answer');
    if (choices.some(c => !Number.isInteger(c) || c < 1 || Math.abs(c - total) > 1)) throw new Error('roll: choices not one apart');
    return true;
  },

  mount(ctx, puzzle) {
    if (ctx.level >= 3) return crateRoll(ctx, puzzle);
    const { food, groups, rest, choices } = puzzle;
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
      scope.after(800, () => thump(ctx, 'bounce'));
      if (++rolled < 2) return ctx.tell('Now tap the other hill.');
      ctx.guide(null);
      await scope.wait(850);
      // One utterance, ending on how many there are; each apple lights as its word is said.
      const words = NUMBER.slice(1, total + 1).join(', ').toLowerCase();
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
        { class: `choice${n > 3 ? ' small' : ''}`, 'aria-label': `${NUMBER[n]} ${food}${n === 1 ? '' : 's'}` },
        el => choose(n, el), Array.from({ length: n }, () => pic(food))));
      // The hills are finished with: the pictures take their place, the meadow stays.
      root.firstElementChild.replaceChildren(...buttons);
      root.firstElementChild.className = 'choices';
      ctx.tell('Tap the picture with all of them.');
      ctx.guide(hint);
    }

    function choose(n, el) {
      if (done) return wiggle(ctx, el);
      if (n !== total) {
        ctx.slip(el);
        return ctx.tell('Not that one. Count them all, then tap.');
      }
      done = true;
      ctx.guide(null);
      unhint(buttons);
      el.classList.add('chosen');
      ctx.tell(`Yes! ${NUMBER[total]} ${food}s, all together.`);
      ctx.good(el);
      heard(scope, 900).then(() => ctx.win(el));
    }
  },
};

function crateRoll(ctx, puzzle) {
  const { scope, audio } = ctx;
  const { food, hills, sum, choices } = puzzle;
  const total = answerTo(puzzle);
  // What is written on each hill and how it is read.
  const both = sum?.f === 'both';
  const parts = both ? [{ text: `${sum.a} × ? + ${sum.b}`, say: `${sum.a} sacks and ${sum.b}` }, { text: `= ${sum.m} × ? + ${sum.k}`, say: `${sum.m} sacks and ${sum.k}` }]
    : sum ? [{ text: `${sum.a} × ?`, say: `${sum.a} sacks` }, { text: `+ ${sum.b}`, say: `${sum.b} loose ones` }]
    : hills.map((e, i) => e.f === 'n' && e.a < 0 ? { text: `take away ${-e.a}`, say: `take away ${-e.a}` }
      : { text: e.f === 'n' ? '' : `${i ? '+ ' : ''}${text(e)}`, say: say(e), load: e.f === 'n' ? e.a : null });
  const show = p => p.load != null ? amount(p.load, food) : h('b', {}, p.text);
  const question = sum ? 'Tap how many are in one sack.' : 'Tap how many there are now.';
  let rolled = 0, done = false;
  const used = new Set();
  const meadow = h('div', { class: 'meadow' }, sum && h('b', { class: 'goal' }, both ? 'both the same' : `makes ${sum.c}`));
  const buttons = parts.map((p, i) => button(scope, { class: `hill ${i ? 'right' : 'left'}`, 'aria-label': p.say }, roll,
    h('span', { class: 'group' }, show(p))));
  const picks = choices.map(n => button(scope, { class: 'choice', 'aria-label': signed(n).replace('−', 'minus ') }, el => choose(n, el), h('b', {}, signed(n))));
  const top = h('div', { class: 'chutes' }, buttons);
  const root = h('div', { class: 'g g-roll sums' }, top, h('div', { class: 'basin' }, meadow));
  ctx.stage.append(root);
  ctx.tell(both ? 'Both hills hold the same. Tap each one.'
    : sum ? 'Tap both hills. Then find one sack.' : 'Tap both hills. Then add them up.');
  hints(ctx, () => done ? { target: null } : rolled < 2
    ? { target: buttons[used.has(buttons[0]) ? 1 : 0], say: 'Tap this hill.' }
    : { target: picks[choices.indexOf(total)], gesture: picks[0], answer: true, others: picks.filter((b, i) => choices[i] !== total), say: `It is ${total}. Tap it.` });

  function roll(el) {
    if (used.has(el)) return wiggle(ctx, el);
    used.add(el);
    unhint(buttons);
    audio.tap();
    audio.roll(0.8);
    const p = parts[buttons.indexOf(el)];
    const thing = h('span', { class: 'landed' }, show(p));
    meadow.append(thing);
    hop(el.firstElementChild, thing);
    el.firstElementChild.classList.add('gone');
    scope.after(800, () => thump(ctx, 'thud'));
    if (++rolled < 2) return ctx.tell(`${p.say}. And the other hill.`);
    top.replaceChildren(...picks);
    top.className = 'choices';
    ctx.tell(both ? `${parts[0].say}, the same as ${parts[1].say}. ${question}`
      : `${parts[0].say}, ${sum ? 'and ' : 'then '}${parts[1].say}${sum ? `, make ${sum.c}` : ''}. ${question}`);
  }

  function choose(n, el) {
    if (done) return wiggle(ctx, el);
    if (n !== total) {
      ctx.slip(el);
      return ctx.tell(both ? 'Not yet. Try that number in both hills.'
        : sum ? `Not yet. Take away ${sum.b}, then share by ${sum.a}.` : 'Not that one. Work out both hills again.');
    }
    done = true;
    ctx.guide(null);
    unhint(picks);
    el.classList.add('chosen');
    ctx.tell(`Yes! ${signed(total).replace('−', 'minus ')}.`);
    ctx.good(el);
    heard(scope, 900).then(() => ctx.win(el));
  }
}
