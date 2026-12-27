// Skill: cause and effect; things let go of fall down.   (Shared physics stage helpers live here too.)
// Core loop: tap the treehouse, one soft thing drops, it lands and stays, the next one waits.
// Machine: a treehouse branch, a ball or leaf-boat on it, and the ground below.
// Feedback: the ball bounces and pats, the leaf-boat sways down softly; both are only there to enjoy.
// Difficulty ramp: level 0 has three drops, level 1 has five.
import { h, button, nudge } from '../engine/dom.js';
import { int, shuffle } from '../engine/random.js';
import { art as frame } from '../pals.js';

export const still = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const css = ([x, y, r = 0, , s = 1]) => `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`;
// Carry an SVG group through [x, y, turn, easing, size] points; it rests at the last one. Reduced motion fades.
export function move(scope, el, pts, ms, easing = 'ease-in-out') {
  el.style.setProperty('transform', css(pts[pts.length - 1]));
  if (still()) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
  else el.animate(pts.map(p => ({ transform: css(p), easing: p[3] ?? easing })), { duration: ms });
  return scope.wait(still() ? 250 : ms);
}
export const rest = (el, x, y, r = 0) => el.style.setProperty('transform', css([x, y, r]));
export const point = (scope, el) => nudge(scope, el, 'point', 1000);
export const machine = (markup, w, hgt, cls = '') => {
  const box = h('div', { class: `machine ${cls}` });
  box.innerHTML = frame(markup, w, hgt);
  return box;
};
// Sky and ground that run far past the drawing, so the picture fills any shape of stage.
export const land = (y, soil = 'f-moss') => '<rect x="-900" y="-900" width="2100" height="2100" class="f-sky"/>'
  + `<rect x="-900" y="${y}" width="2100" height="1200" class="${soil}"/>`;
export const BALL = '<circle r="16" class="f-amber"/><path d="M-15 -3Q0 9 15 -3" fill="none" class="s-foam" stroke-width="4"/>';
const BOAT = '<path d="M-24 0Q0 22 24 0Q0 6 -24 0Z" class="f-leaf"/><path d="M0 4V-20L17 -6Z" class="f-sand"/>';
// Where today's sun and cloud sit, so no two rounds look alike.
export const sky = rng => [int(rng, 0, 7), int(rng, 0, 7)];
export const weather = ([sun, cloud] = [6, 2], y = 30) => `<circle cx="${22 + sun * 36}" cy="${y}" r="20" class="f-sand"/>`
  + `<g transform="translate(${30 + cloud * 34} ${y + 36})" class="f-foam"><ellipse rx="34" ry="12"/><ellipse cx="6" cy="-9" rx="17" ry="11"/></g>`;

const TREE = land(270)
  + '<rect x="10" y="100" width="30" height="180" rx="10" class="f-wood"/>'
  + '<rect x="20" y="130" width="262" height="14" rx="7" class="f-wood"/>'
  + '<path d="M4 120V62L46 28l42 34v58Z" class="f-sand"/><path d="M-4 66 46 18l50 48Z" class="f-moss"/>'
  + '<rect x="33" y="80" width="26" height="40" rx="13" class="f-wood"/>';
const SLOTS = [90, 132, 174, 216, 258];
// The waiting thing is big; once down it shrinks into its own place in the row.
const FALL = 170, GROUND = 270, SMALL = 0.4;
const ITEM = { ball: { art: BALL, k: 3.2, foot: 51 }, boat: { art: BOAT, k: 2.4, foot: 26 } };
const thing = kind => `<g transform="scale(${ITEM[kind].k})">${ITEM[kind].art}</g>`;
const at = (kind, x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${thing(kind)}</g>`;
const DROPS = [3, 5];

export default {
  id: 'drop',
  title: 'Drop and Bounce',
  place: 'The Treehouse',
  skill: 'Practises cause and effect: one tap lets go, and the thing falls. Level 1 has a few more drops.',
  tip: 'Drop a soft ball and a leaf from the same height and watch them together.',
  top: 1,
  voice: 'physics',
  paper: 'physics',
  close: 'Down they all came.',
  ask: 'What fell down?',

  make(level, rng) {
    const n = DROPS[level];
    const kinds = shuffle(rng, ['ball', 'boat', 'ball', 'boat', 'ball']).slice(0, n);
    if (!kinds.includes('ball')) kinds[0] = 'ball';
    if (!kinds.includes('boat')) kinds[n - 1] = 'boat';
    const xs = shuffle(rng, SLOTS);
    return { drops: kinds.map((kind, i) => ({ kind, x: xs[i] })), sky: sky(rng) };
  },

  verify({ drops }, level) {
    if (drops?.length !== DROPS[level]) throw new Error('wrong number of drops');
    if (drops.some(d => !['ball', 'boat'].includes(d.kind) || !SLOTS.includes(d.x))) throw new Error('bad drop');
    if (new Set(drops.map(d => d.x)).size !== drops.length) throw new Error('drops land on each other');
    return true;
  },

  art: () => frame(TREE + at('ball', 170, 79) + at('boat', 246, 244, 0.5), 300, 300),
  scene: () => frame(TREE + at('ball', 130, 219) + at('boat', 240, 244), 300, 300),

  mount(ctx, { drops, sky: today }) {
    const { scope, audio } = ctx;
    const items = drops.map((d, i) =>
      `<g class="item item-${i}${i ? ' away' : ''}"><g class="face">${thing(d.kind)}</g></g>`).join('');
    const box = machine(TREE + weather(today) + items, 300, 300);
    let next = 0, busy = false;
    const el = i => box.querySelector(`.item-${i}`);
    const face = i => box.querySelector(`.item-${i} .face`);
    const tree = button(scope, { class: 'tree', 'aria-label': 'Drop' }, drop, box);
    ctx.stage.append(h('div', { class: 'g g-drop' }, tree));
    const top = kind => 130 - ITEM[kind].foot;
    drops.forEach((d, i) => rest(el(i), FALL, top(d.kind)));
    ctx.tell('Tap! Down it goes.');
    ctx.guide(() => point(scope, face(next)));

    async function drop() {
      if (busy || next >= drops.length) return;
      busy = true;
      ctx.guide(null);
      const { kind, x } = drops[next];
      const y = GROUND - ITEM[kind].foot, up = top(kind), low = GROUND - ITEM[kind].foot * SMALL;
      if (kind === 'ball') {
        audio.bounce(0);
        await move(scope, el(next), [[FALL, up, 0, 'ease-in'], [FALL, y, 0, 'ease-out'], [FALL, y - 70, 0, 'ease-in'],
          [FALL, y, 0, 'ease-out'], [FALL, y - 26, 0, 'ease-in'], [FALL, y]], 1200);
        audio.bounce(1);
      } else {
        audio.roll(0.9);
        await move(scope, el(next), [[FALL, up], [FALL - 30, up + 50, -10], [FALL + 24, up + 100, 10], [FALL, y]], 1200);
        audio.thud();
      }
      el(next).style.setProperty('transform', `translate(${x}px, ${low}px) scale(${SMALL})`);
      if (!still()) el(next).animate([{ transform: `translate(${FALL}px, ${y}px) scale(1)` },
        { transform: `translate(${x}px, ${low}px) scale(${SMALL})` }], { duration: 350, easing: 'ease-in-out' });
      await scope.wait(350);
      next++;
      if (next === drops.length) return ctx.win(tree);
      el(next).classList.remove('away');
      busy = false;
      ctx.guide(() => point(scope, face(next)));
    }
  },
};
