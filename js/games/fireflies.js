import { h, pic, button, nudge, fit } from '../engine/dom.js';
import { int, one, shuffle, at } from '../engine/random.js';

// Per level: grid side and number of stones on the path (start and lantern included).
const SIZE = [3, 3, 3, 4, 4, 4, 4, 5, 5, 5];
const LENGTH = [3, 4, 5, 5, 5, 6, 7, 7, 8, 9];
const STEP_MS = 620;
// How much of the unwalked path stays faintly visible: support fades as levels rise.
const GHOST = [0.55, 0.35, 0.18];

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
    const size = level === 0 ? int(rng, 2, 3) : at(SIZE, level);
    const length = level === 0 ? 2 : at(LENGTH, level);
    const start = int(rng, 0, size * size - 1);
    return { size, path: walk(rng, size, length, [start]) };
  },

  verify({ size, path }, level) {
    if (level === 0 ? size !== 2 && size !== 3 : size !== at(SIZE, level)) throw new Error('wrong grid size');
    if (!Array.isArray(path) || path.length !== (level === 0 ? 2 : at(LENGTH, level))) throw new Error('wrong path length');
    if (path.some(i => !Number.isInteger(i) || i < 0 || i >= size * size)) throw new Error('stone off the grid');
    if (new Set(path).size !== path.length) throw new Error('path crosses itself');
    if (path.some((i, n) => n && !neighbours(path[n - 1], size).includes(i))) throw new Error('path has a jump');
    return true;
  },

  mount(ctx, { size, path }) {
    const { scope, audio, level, baby } = ctx;
    let step = 1;          // index in path of the stone Pim needs next
    let slips = 0;         // on this step
    let showing = true;
    let show = null;       // scope of the running light show

    ctx.guide(null);
    ctx.tell(level === 0 ? 'Watch the light. Then tap that stone.' : ctx.first ? 'Watch the fireflies. Then walk Pim the same way.' : 'Watch the fireflies light the way.');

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
    // Every tap gets an answer. The light show is always watched to the end.
    const busy = el => {
      if (ctx.busy) return ctx.busy(el);
      audio.tap();
      nudge(scope, el, 'busy-tap', 300);
    };
    const again = button(scope, { class: `btn quiet again${baby ? ' big' : ''}`, 'aria-label': 'Show me again' }, () => {
      if (showing || step >= path.length) return busy(again);
      // Looking again is help, never a slip. Walked stones stay lit.
      ctx.helped();
      audio.tap();
      ctx.tell('Here it is again. Watch closely.');
      lightShow(250);
    }, pic('replay'), level === 0 ? null : h('span', {}, 'Show me again'));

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

    // Lights the walked stones, clears any hint, and leaves the faint trail.
    function paint() {
      const walked = path.slice(0, step);
      stones.forEach((b, i) => {
        b.classList.toggle('lit', walked.includes(i));
        b.classList.remove('glim', 'faded', 'hinting');
        b.classList.toggle('ghost', !showing && path.includes(i) && !walked.includes(i) && level < GHOST.length);
        b.setAttribute('aria-label', name(i));
      });
      const here = path[step - 1];
      pim.style.setProperty('--x', here % size);
      pim.style.setProperty('--y', Math.floor(here / size));
    }

    // 1 shows the tapping gesture on Pim's own stone, 2 fades stones out of reach, 3 shows the next one.
    function hint(n) {
      if (showing || step >= path.length) return;
      const next = path[step];
      if (n === 1) {
        const here = stones[path[step - 1]];
        nudge(scope, here, 'hinting', 1000);
        return here;
      }
      if (n === 2) {
        const near = neighbours(path[step - 1], size);
        stones.forEach((b, i) => {
          const keep = i === next || path.slice(0, step).includes(i) || (level > 0 && near.includes(i));
          b.classList.toggle('faded', !keep);
        });
      }
      if (n === 3) {
        stones[next].classList.add('glim');
        ctx.tell('Look for the glimmer. Tap that stone.');
      }
      nudge(scope, stones[next], 'hinting', 1000);
      return { el: stones[next], answer: true };
    }

    function ready() {
      showing = false;
      board.classList.remove('watching');
      paint();
      // The runner parks focus on the stage between rounds: hand it to Pim's stone.
      if (document.activeElement === ctx.stage) rove(path[step - 1]);
      ctx.tell(step === 1 ? 'Your turn! Tap the next stone for Pim.' : 'Your turn. Keep going!');
      ctx.guide(hint);
    }

    async function lightShow(delay) {
      show?.dispose();
      const s = show = scope.child();
      showing = true;
      ctx.guide(null);
      board.classList.add('watching');
      paint();
      await s.wait(delay);
      for (const [n, i] of path.entries()) {
        stones[i].classList.add('lit');
        nudge(s, stones[i], 'hinting', 1000);
        audio.note(Math.floor(n * Math.min(1, 6 / path.length)), 0.4);
        await s.wait(STEP_MS);
      }
      await s.wait(700);
      ready();
    }

    function tap(i) {
      rove(i, false);
      const el = stones[i];
      if (showing || step >= path.length) return busy(el);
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
        if (slips >= 2) {
          ctx.helped();
          stones[path[step]].classList.add('glim');
          ctx.tell('Look for the glimmer. Tap that stone.');
        } else if (baby) ctx.tell('Tap the next stone for Pim.');
        else if (!neighbours(path[step - 1], size).includes(i)) ctx.tell('Pim hops to a stone right next to him.');
        else ctx.tell('Splish! Try another stone.');
        return;
      }
      step++; slips = 0;
      paint();
      audio.note(Math.floor((step - 1) * Math.min(1, 6 / path.length)), 0.4);
      nudge(scope, pim, 'hop');
      if (step < path.length) {
        ctx.good(el);
        ctx.guide(hint);
        const left = path.length - step;
        ctx.tell(left === 1 ? 'One more hop to the lantern!' : one(ctx.rng, ['Yes! Keep going.', 'That is the way!', 'Hop! What comes next?']), { say: left === 1 });
        return;
      }
      ctx.guide(null);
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

    if (level < GHOST.length) board.style.setProperty('--ghost', GHOST[level]);
    scope.on(box, 'click', e => { if (showing && !stones.some(s => s.contains(e.target))) busy(board); });
    // A tight gap keeps 4 stones at 72px on the narrowest phone for the youngest.
    const gap = baby && size > 3 ? 2 : size > 4 ? 6 : 10;
    fit(scope, box, { cols: size, rows: size, gap, max: size === 2 ? 210 : size === 3 ? 180 : 150 });
    lightShow(level === 0 ? 600 : 1200);
  },
};
