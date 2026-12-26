import { h, pic, button, nudge, fit } from '../engine/dom.js';
import { int, one, shuffle, at } from '../engine/random.js';

// Per level: grid side and number of stones on the path (start and lantern included).
const SIZE = [3, 3, 3, 4, 4, 4, 4, 5, 5, 5];
const LENGTH = [3, 4, 5, 5, 5, 6, 7, 7, 8, 9];
const STEP_MS = 620;

export function neighbours(i, size) {
  const x = i % size, y = Math.floor(i / size), out = [];
  if (x > 0) out.push(i - 1);
  if (x < size - 1) out.push(i + 1);
  if (y > 0) out.push(i - size);
  if (y < size - 1) out.push(i + size);
  return out;
}

// Depth-first walk that backs out of corners, so it always reaches the length asked for.
function walk(rng, size, length, path) {
  if (path.length === length) return path;
  for (const next of shuffle(rng, neighbours(path.at(-1), size))) {
    if (path.includes(next)) continue;
    const done = walk(rng, size, length, [...path, next]);
    if (done) return done;
  }
  return null;
}

export default {
  id: 'fireflies',
  title: 'Firefly Path',
  place: 'Firefly Wood',
  skill: 'Practises remembering a route in order. The grid and the path get longer as levels rise.',
  tip: 'Lay cushions on the floor, walk a route across them, and ask your child to walk the same way.',

  make(level, rng) {
    const size = at(SIZE, level);
    const start = int(rng, 0, size * size - 1);
    return { size, path: walk(rng, size, at(LENGTH, level), [start]) };
  },

  verify({ size, path }, level) {
    if (size !== at(SIZE, level)) throw new Error('wrong grid size');
    if (!Array.isArray(path) || path.length !== at(LENGTH, level)) throw new Error('wrong path length');
    if (path.some(i => !Number.isInteger(i) || i < 0 || i >= size * size)) throw new Error('stone off the grid');
    if (new Set(path).size !== path.length) throw new Error('path crosses itself');
    if (path.some((i, n) => n && !neighbours(path[n - 1], size).includes(i))) throw new Error('path has a jump');
    return true;
  },

  mount(ctx, { size, path }) {
    const { scope, audio } = ctx;
    let step = 1;          // index in path of the stone Pim needs next
    let slips = 0;         // on this step
    let replays = 0;
    let showing = true;
    let show = null;       // scope of the running light show

    ctx.tell(ctx.first ? 'Watch the fireflies. Then walk Pim the same way.' : 'Watch the fireflies light the way.');

    const stones = Array.from({ length: size * size }, (_, i) => {
      const goal = i === path.at(-1);
      const b = button(scope, { class: 'stone', tabindex: i === path[0] ? 0 : -1 }, () => tap(i),
        h('span', { class: 'pebble', 'aria-hidden': 'true' }),
        pic('firefly', 'fly'),
        goal ? pic('lantern', 'goal') : null);
      if (i === path[0]) b.classList.add('start');
      return b;
    });
    const pim = h('span', { class: 'pim', 'aria-hidden': 'true' }, pic('puffin'));
    const board = h('div', { class: 'board' }, stones, pim);
    const box = h('div', { class: 'box' }, board);
    const again = button(scope, { class: 'btn quiet again' }, () => {
      if (step >= path.length) return;
      // The first look back is free; after that it counts as a slip.
      if (replays++) ctx.slip(again); else audio.tap();
      ctx.tell('Here it is again. Watch closely.');
      lightShow(250);
    }, pic('replay'), h('span', {}, 'Show me again'));

    ctx.stage.append(h('div', { class: 'g g-fireflies' }, box, again));

    function name(i) {
      const where = `Row ${Math.floor(i / size) + 1}, stone ${i % size + 1}`;
      
      const extra = [
        i === path[step - 1] ? 'Pim is here' : '',
        i === path[0] ? 'start' : '',
        i === path.at(-1) ? 'lantern' : '',
        stones[i].classList.contains('lit') ? 'lit' : '',
      ].filter(Boolean);
      return [where, ...extra].join(', ');
    }

    function paint() {
      const walked = path.slice(0, step);
      stones.forEach((b, i) => {
        b.classList.toggle('lit', walked.includes(i));
        b.classList.remove('glim');
        b.setAttribute('aria-label', name(i));
      });
      if (slips >= 2) stones[path[step]]?.classList.add('glim');
      const here = path[step - 1];
      pim.style.setProperty('--x', here % size);
      pim.style.setProperty('--y', Math.floor(here / size));
    }

    async function lightShow(delay) {
      show?.dispose();
      const s = show = scope.child();
      showing = true;
      board.classList.add('watching');
      paint();
      stones.forEach((b, i) => { b.classList.remove('glim'); if (i !== path[0]) b.classList.remove('lit'); });
      await s.wait(delay);
      for (const [n, i] of path.entries()) {
        stones[i].classList.add('lit');
        nudge(s, stones[i], 'blink', STEP_MS);
        audio.note(Math.floor(n * Math.min(1, 6 / path.length)), 0.4);
        await s.wait(STEP_MS);
      }
      await s.wait(700);
      showing = false;
      board.classList.remove('watching');
      paint();
      // The runner parks focus on the stage between rounds: hand it to Pim's stone.
      if (document.activeElement === ctx.stage) rove(path[step - 1]);
      ctx.tell(step === 1 ? 'Your turn! Tap the next stone for Pim.' : 'Your turn. Keep going!');
    }

    function tap(i) {
      rove(i, false);
      const el = stones[i];
      if (step >= path.length) return;
      if (showing) {
        audio.tap();
        nudge(scope, el, 'ripple');
        ctx.tell('Watch first. Then it is your turn.', { say: false });
        return;
      }
      if (i !== path[step]) {
        // Stones already walked are safe to touch: Pim just waves.
        if (path.slice(0, step).includes(i)) {
          audio.tap();
          nudge(scope, pim, 'wave');
          ctx.tell('Pim has been there. Where next?');
          return;
        }
        slips++;
        ctx.slip(el);
        nudge(scope, el, 'splash', 600);
        paint();
        if (slips >= 2) ctx.tell('Look for the glimmer. Tap that stone.');
        else if (!neighbours(path[step - 1], size).includes(i)) ctx.tell('Pim hops to a stone right next to him.');
        else ctx.tell('Splish! Try another stone.');
        return;
      }
      step++; slips = 0;
      paint();
      audio.note(Math.floor((step - 1) * Math.min(1, 6 / path.length)), 0.4);
      nudge(scope, pim, 'hop');
      nudge(scope, el, 'blink', STEP_MS);
      if (step < path.length) {
        ctx.good(el);
        const left = path.length - step;
        ctx.tell(left === 1 ? 'One more hop to the lantern!' : one(ctx.rng, ['Yes! Keep going.', 'That is the way!', 'Hop! What comes next?']), { say: left === 1 });
        return;
      }
      again.setAttribute('aria-disabled', 'true');
      board.classList.add('home');
      ctx.good(el);
      ctx.tell('Pim is home. Thank you!');
      if (ctx.stage.contains(document.activeElement)) el.focus({ preventScroll: true });
      scope.after(900, () => ctx.win(el));
    }

    function rove(i, focus = true) {
      stones.forEach((b, n) => b.setAttribute('tabindex', n === i ? 0 : -1));
      if (focus) stones[i].focus();
    }
    scope.on(board, 'keydown', e => {
      const i = stones.indexOf(e.target);
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (i < 0 || !d) return;
      e.preventDefault();
      const x = i % size + d[0], y = Math.floor(i / size) + d[1];
      if (x >= 0 && x < size && y >= 0 && y < size) rove(y * size + x);
    });

    fit(scope, box, { cols: size, rows: size, gap: size > 4 ? 6 : 10, max: 130 });
    lightShow(1200);
  },
};
