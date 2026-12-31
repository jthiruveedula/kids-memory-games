// Steps to the Treehouse. Skill: biggest and smallest, then three sizes in order.
// Core loop: the dotted shape shows where the next block goes, tap it, it becomes a step.
// Machine: a staircase to the treehouse; when every step is in, the owl hops up it and into the door.
// Feedback: the block slides into its shape and rings; a wrong one stays in the tray.
// Ramp: 0 big or small of two; 1 small, middle, big, with the outlines fading after the first step;
// 2 the same, starting from either end.
// 3 to 9 are a number line of five steps with two missing: count on and back, skip count, tables,
// below zero, halves and quarters, "double and add" rules, and at 10 jumps that grow.
import { h, draw, button, nudge } from '../engine/dom.js';
import { int, one, shuffle } from '../engine/random.js';
import { palArt, art as frame } from '../pals.js';
import { hop, hints, unhint, unlike, wiggle, count, heard, signed, TOP } from './basket.js';

export const SIZES = ['small', 'middle', 'big'];
const NAME = { small: 'the small block', middle: 'the middle block', big: 'the big block' };
const house = '<path class="f-sand" d="M14 112V50H86V112Z"/><path class="f-coral roof" d="M2 56L50 8L98 56Z"/>'
  + '<path class="f-wood" d="M34 112V82Q50 58 66 82V112Z"/>';

// The treehouse at the top of the climb: leaves behind, an open door the owl fits in, and a lamp that lights.
const DOOR = 'M27 122V73Q27 50 50 50T73 73V122Z';
const TREEHOUSE = frame('<circle cx="19" cy="42" r="19" class="f-moss"/><circle cx="81" cy="42" r="19" class="f-moss"/><circle cx="50" cy="24" r="24" class="f-leaf"/>'
  + '<path class="f-sand" d="M11 124V46H89V124Z"/><path class="f-coral roof" d="M2 52L50 8L98 52Z"/>'
  + `<path class="f-ink" d="${DOOR}"/><circle cx="50" cy="34" r="8" class="f-ink"/>`
  + `<g class="lit"><path class="f-sun" d="${DOOR}"/><circle cx="50" cy="34" r="8" class="f-sun"/></g>`
  + `<path class="s-wood" fill="none" stroke-width="5" d="${DOOR}"/><circle cx="50" cy="34" r="8" class="s-wood" fill="none" stroke-width="3"/>`, 100, 124)
  .replace('<svg ', '<svg preserveAspectRatio="xMidYMax meet" ');

// The owl with wings folded, and spread for a hop: the two swap by opacity.
const WING = side => `<g class="s-navy" stroke-width="2.5" stroke-linejoin="round"${side}>`
  + '<path class="f-purple wing-rest" d="M22 58Q6 78 18 98Q31 86 28 66Z"/>'
  + '<path class="f-purple wing-up" d="M22 66Q2 62 1 36Q20 40 29 58Z"/></g>';
const owlArt = () => draw(frame(palArt('owl') + WING('') + WING(' transform="matrix(-1 0 0 1 100 0)"'), 100, 114), 'owl');

// One soft hop for each step, then up into the doorway, where the lamp comes on.
async function hopUp({ scope, audio }, owl, steps, house, root) {
  const start = owl.getBoundingClientRect();
  let i = 0;
  for (const step of [...steps, house]) {
    const s = step.getBoundingClientRect();
    owl.style.setProperty('--x', `${s.left + s.width / 2 - start.left - start.width / 2}px`);
    owl.style.setProperty('--y', `${(step === house ? s.bottom : s.top) - start.bottom}px`);
    nudge(scope, owl, 'hopping', 450);
    count(audio, ++i);
    await scope.wait(580);
  }
  root.classList.add('home');
  await scope.wait(500);
}

// Each step is the one before, times `mul`, plus `add`. `den` counts in halves or quarters.
function line(level, rng) {
  let start, add, mul = 1, den = 1, grow = 0;
  if (level === 3) { start = int(rng, 1, 12); add = int(rng, 1, 2); }
  else if (level === 4) { add = int(rng, 2, 4) * (rng() < 0.5 ? -1 : 1); start = add > 0 ? int(rng, 0, 20 - 4 * add) : int(rng, -4 * add, 20); }
  else if (level === 5) { add = one(rng, [2, 5, 10]); start = int(rng, 0, Math.floor((100 - 4 * add) / add)) * add; if (rng() < 0.3) { start += 4 * add; add = -add; } }
  else if (level === 6) { add = int(rng, 3, 9); start = int(rng, 1, 7) * add; }
  else if (level === 7) { add = int(rng, 2, 5) * (rng() < 0.5 ? -1 : 1); start = int(rng, 1, 2 * Math.abs(add)) * -Math.sign(add); }
  else if (level === 8) { den = one(rng, [2, 4]); add = den === 4 ? one(rng, [1, 3]) : 1; start = int(rng, 1, 12); }
  else if (level === 9) { mul = 2; add = int(rng, -1, 3); start = int(rng, 2, 6); }
  else {
    // Each jump is bigger than the last, counting up or down.
    const way = rng() < 0.5 ? -1 : 1;
    add = way * int(rng, 1, 6); grow = way * int(rng, 2, 5);
    start = way > 0 ? int(rng, 1, 20) : int(rng, 50, 90);
  }
  const seq = [start];
  while (seq.length < 5) seq.push(seq.at(-1) * mul + add + grow * (seq.length - 1));
  return { seq, mul, add, den, grow };
}
export function label(n, den = 1) {
  if (den === 1) return signed(n);
  const whole = Math.floor(n / den);
  let top = n - whole * den, under = den;
  if (top === 2 && under === 4) { top = 1; under = 2; }
  return !top ? `${whole}` : `${whole ? `${whole} ` : ''}${top}/${under}`;
}

export default {
  id: 'steps',
  title: 'Steps to the Treehouse',
  place: 'The Treehouse',
  skill: 'Practises big and small, and later putting three sizes in order.',
  tip: 'Line up three cups or shoes from smallest to biggest together.',
  free: false,
  top: TOP + 1,
  voice: 'maths',
  paper: 'maths',
  family: 'maths',
  close: 'The owl is home in the treehouse.',
  ask: 'Who has the biggest shoes at home?',
  scene: () => frame(`<g transform="translate(50 4) scale(.5)">${house}</g>`
    + '<path class="f-wood" d="M6 116V98H24V80H42V62H96V116Z"/>'
    + `<g transform="translate(0 56) scale(.34)">${palArt('owl')}</g>`, 100, 120),
  art() { return this.scene(); },

  make(level, rng) {
    return unlike(rng, 'steps', () => {
      if (level >= 3) {
        const made = line(level, rng);
        const gaps = shuffle(rng, [1, 2, 3, 4]).slice(0, 2).sort();
        const have = new Set(made.seq);
        const tray = gaps.map(i => made.seq[i]);
        while (tray.length < 4) {
          const n = one(rng, tray.slice(0, 2)) + int(rng, 1, 3) * (rng() < 0.5 ? -1 : 1);
          if (!have.has(n) && !tray.includes(n)) tray.push(n);
        }
        return { ...made, gaps, tray: shuffle(rng, tray), paint: int(rng, 0, 3) };
      }
      // The blocks' colour, the roof's colour and which side the house stands on change too.
      const look = { paint: int(rng, 0, 3), roof: int(rng, 0, 2), flip: rng() < 0.5 };
      const blocks = (() => {
        if (level >= 1) {
          let tray;
          do tray = shuffle(rng, SIZES); while (tray.every((s, i) => s === SIZES[i]));
          return { tray, order: level >= 2 && rng() < 0.5 ? [...SIZES].reverse() : [...SIZES] };
        }
        return { tray: shuffle(rng, ['small', 'big']), order: [rng() < 0.5 ? 'small' : 'big'] };
      })();
      return { ...blocks, ...look };
    });
  },

  verify({ tray, order, seq, mul, add, den, grow, gaps }, level) {
    if (level >= 3) {
      const good = seq.length === 5 && seq.every((n, i) => Number.isInteger(n) && (!i || n === seq[i - 1] * mul + add + grow * (i - 1))) && new Set(seq).size === 5;
      if (!good || !grow !== (level <= TOP) || ![1, 2, 4].includes(den) || gaps.length !== 2 || !(gaps[0] > 0 && gaps[0] < gaps[1] && gaps[1] < 5)) throw new Error('steps: wrong line');
      if (tray.length !== 4 || new Set(tray).size !== 4 || gaps.some(i => !tray.includes(seq[i]))
        || tray.filter(n => seq.includes(n)).length !== 2) throw new Error('steps: wrong tray');
      return true;
    }
    const names = list => [...list].sort().join();
    if (level < 1) {
      if (names(tray) !== 'big,small' || order.length !== 1 || !tray.includes(order[0])) throw new Error('steps: wrong pair');
    } else {
      const ways = level >= 2 ? [SIZES.join(), [...SIZES].reverse().join()] : [SIZES.join()];
      if (names(tray) !== names(SIZES) || !ways.includes(order.join())) throw new Error('steps: wrong staircase');
    }
    return true;
  },

  mount(ctx, puzzle) {
    if (ctx.level >= 3) return numberLine(ctx, puzzle);
    const { tray, order, paint, roof, flip } = puzzle;
    const { scope, audio } = ctx;
    let placed = 0;
    // The steps stand small to big, whichever end is built first.
    const sizes = order.length === 1 ? order : SIZES;
    const spots = sizes.map(size => h('span', { class: `spot ${size}` }));
    const owl = owlArt();
    const nest = draw(TREEHOUSE, 'house');
    const home = h('span', { class: 'tree' }, nest);
    const single = order.length === 1;
    const yard = h('div', { class: `yard roof-${roof}${flip ? ' flip' : ''}${single ? ` single to-${order[0]}` : ''}` }, owl, spots, home);
    const blocks = tray.map(size => button(scope, { class: 'choice', 'aria-label': NAME[size].slice(4) },
      el => choose(size, el), h('span', { class: `block ${size}` })));
    const root = h('div', { class: `g g-steps paint-${paint}` }, yard, h('div', { class: 'tray' }, blocks));
    ctx.stage.append(root);
    const wanted = () => order[placed];
    const spotFor = size => spots[sizes.indexOf(size)];
    const line = () => (order.length === 1 ? `Tap ${NAME[wanted()]}.`
      : placed === 0 ? `Make steps. Tap ${NAME[wanted()]} first.` : `Now ${NAME[wanted()]}.`);
    const ask = () => {
      spotFor(wanted()).classList.add('next');
      ctx.tell(line());
    };
    ask();
    hints(ctx, () => ({
      target: placed < order.length ? blocks[tray.indexOf(wanted())] : null,
      gesture: blocks.find(b => !b.classList.contains('gone')),
      others: blocks.filter((b, i) => tray[i] !== wanted()),
      reveal: () => yard.classList.remove('bare'),
      say: `This is ${NAME[wanted()]}. Tap it.`,
    }));

    function choose(size, el) {
      if (placed >= order.length || el.classList.contains('gone')) return wiggle(ctx, el);
      if (size !== wanted()) {
        // Only a choice between two counts as a slip.
        if (blocks.filter(b => !b.classList.contains('gone')).length === 2) ctx.slip(el);
        else { audio.soft(); nudge(scope, el, 'try-again'); }
        return ctx.tell(`Not yet. ${line()}`);
      }
      const spot = spotFor(size);
      placed++;
      unhint(blocks);
      const stone = h('span', { class: 'stone' });
      spot.append(stone);
      spot.classList.remove('next');
      spot.classList.add('filled');
      const a = el.firstElementChild.getBoundingClientRect(), b = stone.getBoundingClientRect();
      hop(el.firstElementChild, stone);
      // Shrunk to fit inside the block it left, so no tall slab hangs below the board.
      if (b.width && b.height) stone.style.setProperty('--from', String(Math.min(a.width / b.width, a.height / b.height)));
      el.classList.add('gone');
      count(audio, placed);
      // After the first step the outlines go, so the child judges the sizes.
      if (ctx.level >= 1) yard.classList.add('bare');
      if (placed < order.length) return ask();
      ctx.guide(null);
      climb();
    }

    async function climb() {
      ctx.tell('Up goes the owl!');
      await scope.wait(700);
      await hopUp(ctx, owl, spots, nest, root);
      ctx.win(owl);
    }
  },
};

function numberLine(ctx, { seq, den, grow, gaps, tray, paint }) {
  const { scope, audio } = ctx;
  let placed = 0;
  const word = n => label(n, den).replace('−', 'minus ');
  const owl = owlArt();
  const nest = draw(TREEHOUSE, 'house');
  const spots = seq.map((n, i) => h('span', { class: `rung r${i}${gaps.includes(i) ? ' gap' : ''}` }, h('b', {}, gaps.includes(i) ? '?' : label(n, den))));
  const blocks = tray.map(n => button(scope, { class: 'choice', 'aria-label': word(n) }, el => choose(n, el), h('b', {}, label(n, den))));
  const root = h('div', { class: `g g-steps line paint-${paint}` }, h('div', { class: 'stairs' }, owl, spots, nest), h('div', { class: 'tray' }, blocks));
  ctx.stage.append(root);
  const wanted = () => seq[gaps[placed]];
  const ask = () => {
    spots[gaps[placed]].classList.add('next');
    ctx.tell(`Tap the number for the glowing step.${grow ? ' The jumps grow.' : ''}`);
  };
  ask();
  hints(ctx, () => ({
    target: placed < gaps.length ? blocks[tray.indexOf(wanted())] : null,
    gesture: blocks.find(b => !b.classList.contains('gone')),
    others: blocks.filter((b, i) => tray[i] !== wanted()),
    say: `It is ${word(wanted())}. Tap it.`,
  }));

  function choose(n, el) {
    if (placed >= gaps.length || el.classList.contains('gone')) return wiggle(ctx, el);
    if (n !== wanted()) {
      ctx.slip(el);
      return ctx.tell(grow ? 'Each jump is bigger than the last. Try another.' : 'Check the jump between two steps. Try another.');
    }
    const spot = spots[gaps[placed++]];
    unhint(blocks);
    const stone = h('b', {}, label(n, den));
    spot.replaceChildren(stone);
    spot.classList.remove('next', 'gap');
    hop(el, stone);
    el.classList.add('gone');
    count(audio, placed);
    if (placed < gaps.length) return ask();
    ctx.guide(null);
    climb();
  }

  async function climb() {
    ctx.tell('Up goes the owl!');
    await scope.wait(700);
    await hopUp(ctx, owl, spots, nest, root);
    await heard(scope, 200);
    ctx.win(owl);
  }
}
