// Steps to the Treehouse. Skill: biggest and smallest, then three sizes in order.
// Core loop: the dotted shape shows the block wanted, tap it, it becomes a step.
// Machine: a staircase to the treehouse; when every step is in, the owl climbs it.
// Feedback: the block slides into its shape and rings; a wrong one stays in the tray.
// Ramp: age two picks big or small of two; age three builds small, middle, big.
import { h, draw, button, nudge } from '../engine/dom.js';
import { int, shuffle } from '../engine/random.js';
import { palArt, art as frame } from '../pals.js';
import { hop, hints, unhint, unlike } from './basket.js';

export const SIZES = ['small', 'middle', 'big'];
const NAME = { small: 'the small block', middle: 'the middle block', big: 'the big block' };
const house = '<path class="f-sand" d="M14 112V50H86V112Z"/><path class="roof" d="M2 56L50 8L98 56Z"/>'
  + '<path class="f-wood" d="M34 112V82Q50 58 66 82V112Z"/>';

export default {
  id: 'steps',
  title: 'Steps to the Treehouse',
  place: 'The Treehouse',
  skill: 'Practises big and small, and putting three sizes in order.',
  tip: 'Line up three cups or shoes from smallest to biggest together.',
  free: false,
  top: 1,
  voice: 'maths',
  paper: 'maths',
  close: 'The owl is home in the treehouse.',
  ask: 'Who has the biggest shoes at home?',
  scene: () => frame(`<g transform="translate(50 4) scale(.5)">${house}</g>`
    + '<path class="f-wood" d="M6 116V98H24V80H42V62H96V116Z"/>'
    + `<g transform="translate(0 56) scale(.34)">${palArt('owl')}</g>`, 100, 120),
  art() { return this.scene(); },

  make(level, rng) {
    return unlike(rng, 'steps', () => {
      // The blocks' colour, the roof's colour and which side the house stands on change too.
      const look = { paint: int(rng, 0, 3), roof: int(rng, 0, 2), flip: rng() < 0.5 };
      const blocks = (() => {
        if (level >= 1) {
          let tray;
          do tray = shuffle(rng, SIZES); while (tray.every((s, i) => s === SIZES[i]));
          return { tray, order: [...SIZES] };
        }
        return { tray: shuffle(rng, ['small', 'big']), order: [rng() < 0.5 ? 'small' : 'big'] };
      })();
      return { ...blocks, ...look };
    });
  },

  verify({ tray, order }, level) {
    const names = list => [...list].sort().join();
    if (level < 1) {
      if (names(tray) !== 'big,small' || order.length !== 1 || !tray.includes(order[0])) throw new Error('steps: wrong pair');
    } else if (names(tray) !== names(SIZES) || order.join() !== SIZES.join()) throw new Error('steps: wrong staircase');
    return true;
  },

  mount(ctx, { tray, order, paint, roof, flip }) {
    const { scope, audio } = ctx;
    let placed = 0;
    const spots = order.map(size => h('span', { class: `spot ${size}` }));
    const owl = draw(frame(palArt('owl'), 100, 120), 'owl');
    const home = h('span', { class: 'tree' }, draw(frame(house, 100, 112), 'house'));
    const single = order.length === 1;
    const yard = h('div', { class: `yard roof-${roof}${flip ? ' flip' : ''}${single ? ` single to-${order[0]}` : ''}` }, owl, spots, home);
    const blocks = tray.map(size => button(scope, { class: 'choice', 'aria-label': NAME[size].slice(4) },
      el => choose(size, el), h('span', { class: `block ${size}` })));
    const root = h('div', { class: `g g-steps paint-${paint}` }, yard, h('div', { class: 'tray' }, blocks));
    ctx.stage.append(root);
    const wanted = () => order[placed];
    const ask = () => {
      spots[placed].classList.add('next');
      ctx.tell(order.length === 1 ? `Tap ${NAME[wanted()]}.`
        : placed === 0 ? 'Make steps. Tap the small block first.' : `Now ${NAME[wanted()]}.`);
    };
    ask();
    hints(ctx, () => ({
      target: placed < order.length ? blocks[tray.indexOf(wanted())] : null,
      others: blocks.filter((b, i) => tray[i] !== wanted()),
      say: `This is ${NAME[wanted()]}. Tap it.`,
    }));

    function choose(size, el) {
      if (placed >= order.length || el.disabled) return;
      if (size !== wanted()) {
        // Only a choice between two counts as a slip.
        if (blocks.filter(b => !b.disabled).length === 2) ctx.slip(el);
        else { audio.soft(); nudge(scope, el, 'try-again'); }
        return ctx.tell(`Look at the dotted shape. Find ${NAME[wanted()]}.`);
      }
      const spot = spots[placed++];
      unhint(blocks);
      const stone = h('span', { class: 'stone' });
      spot.append(stone);
      spot.classList.remove('next');
      spot.classList.add('filled');
      hop(el.firstElementChild, stone);
      el.disabled = true;
      el.classList.add('gone');
      audio.note(placed * 2, 0.35);
      if (placed < order.length) return ask();
      ctx.guide(null);
      for (const b of blocks) b.disabled = true;
      climb();
    }

    async function climb() {
      ctx.tell('Up goes the owl!');
      await scope.wait(300);
      const start = owl.getBoundingClientRect();
      let i = 0;
      // Up every step, then across to the door of the house.
      for (const step of [...spots, home.children[0]]) {
        const s = step.getBoundingClientRect();
        owl.style.setProperty('--x', `${s.left + s.width / 2 - start.left - start.width / 2}px`);
        owl.style.setProperty('--y', `${(step === home.children[0] ? s.bottom : s.top) - start.bottom}px`);
        audio.note(3 + i++ * 2, 0.25);
        await scope.wait(340);
      }
      ctx.win(owl);
    }
  },
};
