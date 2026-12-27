// Skill: balance; the side with more friends goes down, the same on both sides sits flat.
// Core loop: tap friends, they sit on an end, the beam moves.
// Machine: a seesaw with two fixed end spots and a dashed line showing flat.
// Feedback: the beam creaks and tips, or comes to rest level.
// Difficulty ramp: level 0 puts three friends on to explore, level 1 makes one flat, level 2 two or three.
// 3 to 9 use numbered weights: the left end holds a sum, the right end a weight and a space for one more.
// At 8 a balloon (a minus number) lifts; at 9 several closed boxes each hold the same number.
import { h, button, draw } from '../engine/dom.js';
import { int, one, shuffle } from '../engine/random.js';
import { TOP, value, text, say, signed, express, amountFor, near } from './basket.js';
import { art as frame, palArt } from '../pals.js';
import { answer, land, machine, move, point, rest, sky, weather, wiggle, beside } from './drop.js';

// All friends in a round are the same kind, so "more" is the only difference.
const FRIENDS = ['lion', 'owl', 'turtle'];
const SIGN = { left: -1, right: 1 };
// About six degrees for each friend more on one side, never past eighteen.
export const tilt = (l, r) => Math.max(-18, Math.min(18, (r - l) * 6));
const WORD = ['', 'One', 'Two', 'Three'];
const BASE = land(270) + '<path d="M150 232 184 272H116Z" class="f-wood"/>'
  + '<path d="M4 228H296" fill="none" class="s-ink" stroke-width="3" stroke-dasharray="8 10" opacity=".45"/>';
const sitter = (friend, side, seat, cls, k = 0.9) => `<g transform="translate(${SIGN[side] * 90} ${-9 - seat * k * 98})"><g class="${cls}">`
  + `<g transform="translate(${-50 * k} ${-120 * k}) scale(${k})">${palArt(friend)}</g></g></g>`;
const beam = (inner, deg = 0) => `<g transform="translate(150 228)"><g class="beam" transform="rotate(${deg})">`
  + `<rect x="-146" y="-9" width="292" height="18" rx="9" class="f-amber"/>${inner}</g></g>`;
const figure = (friend, n) => frame(Array.from({ length: n }, (_, i) =>
  `<g transform="translate(${i * 70} 0) scale(.7)">${palArt(friend)}</g>`).join(''), n * 70, 84);

// One box or weight of `pick`, times `boxes`, plus `fixed` must equal the left side.
function weights(level, rng) {
  const v = amountFor(level, rng);
  if (level >= 9) {
    const boxes = int(rng, 2, 5), pick = int(rng, 2, 12), fixed = int(rng, 1, 12);
    return { left: { f: 'n', a: boxes * pick + fixed }, fixed, boxes, pick };
  }
  const left = level === 3 ? { f: 'n', a: v } : express(rng, level, v);
  const fixed = level === 8 ? v + int(rng, 1, 12) : int(rng, 1, v - 1);
  return { left, fixed, boxes: 1, pick: v - fixed };
}
const block = (x, w, label, cls = 'f-sand', y = -61) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="52" rx="8" class="${cls} s-ink" stroke-width="3"/>`
  + `<text x="${w / 2}" y="34" text-anchor="middle" class="f-ink" font-size="${label.length > 8 ? 17 : 24}" font-weight="700">${label}</text></g>`;

export default {
  id: 'seesaw',
  title: 'Friend Seesaw',
  place: 'The Meadow',
  skill: 'Practises balance: more on one side tips it down. Later the child makes both sides the same.',
  tip: 'Balance a ruler on a crayon and put one block, then two, on each end.',
  top: TOP,
  family: 'physics',
  voice: 'physics',
  paper: 'physics',
  close: 'The friends had a lovely ride.',
  ask: 'Which side went down?',

  make(level, rng) {
    if (level >= 3) {
      const { left, fixed, boxes, pick } = weights(level, rng);
      return { left, fixed, boxes, choices: near(rng, pick, 3, level === 8 ? -40 : 0), sky: sky(rng) };
    }
    const friend = one(rng, FRIENDS), first = one(rng, ['left', 'right']);
    const start = level === 2 ? one(rng, [2, 3]) : level;
    return { friend, first, start, choices: level ? shuffle(rng, level === 2 ? [1, 2, 3] : [1, 2]) : [1, 1, 1], sky: sky(rng) };
  },

  verify({ friend, first, start, choices, left, fixed, boxes }, level) {
    if (level >= 3) {
      const pick = (value(left) - fixed) / boxes;
      if (!Number.isInteger(pick) || !Number.isInteger(fixed) || fixed < 1 || boxes < 1 || (level < 8 && pick < 1)) throw new Error('bad weights');
      if (choices.length !== 3 || new Set(choices).size !== 3 || !choices.includes(pick)) throw new Error('wrong choices');
      return true;
    }
    if (!FRIENDS.includes(friend) || !SIGN[first]) throw new Error('bad seesaw');
    const want = ['1,1,1', '1,2', '1,2,3'][level];
    if (!(level === 2 ? [2, 3] : [level]).includes(start)) throw new Error('bad start');
    if ([...(choices ?? [])].sort().join() !== want) throw new Error('wrong choices');
    return true;
  },

  art: () => frame(BASE + beam(sitter('owl', 'left', 0, 'a') + sitter('owl', 'right', 0, 'b') + sitter('owl', 'right', 1, 'c'), 6), 300, 300),
  scene: () => frame(BASE + beam(sitter('lion', 'left', 0, 'a') + sitter('lion', 'right', 0, 'b')), 300, 300),

  mount(ctx, puzzle) {
    if (ctx.level >= 3) return weigh(ctx, puzzle);
    const { friend, first, start, choices, sky: today } = puzzle;
    const { scope, audio, level } = ctx;
    const other = first === 'left' ? 'right' : 'left';
    const count = { left: 0, right: 0 };
    const size = level === 2 ? 0.65 : 0.9;
    // Every sitter is drawn once, hidden until its turn.
    let seats = '';
    for (let k = 0; k < start; k++) seats += sitter(friend, first, k, 'sit start', size);
    const plan = choices.map((n, i) => Array.from({ length: n }, (_, k) => {
      const side = level ? other : i % 2 ? other : first;
      const seat = level ? k : Math.floor(i / 2);
      seats += sitter(friend, side, seat, `sit s-${i}-${k} away`, size);
      return side;
    }));
    const box = machine(BASE + weather(today, 36) + beam(seats), 300, 300);
    const bar = box.querySelector('.beam');
    let busy = false, angle = 0;
    const used = new Set();
    const tipTo = deg => {
      const from = angle;
      angle = deg;
      return move(scope, bar, [[0, 0, from], [0, 0, deg]], 800);
    };
    const picks = choices.map((n, i) => button(scope,
      { class: 'pick', 'aria-label': `${WORD[n]} ${friend}${n > 1 ? 's' : ''}` }, () => hop(i), draw(figure(friend, n))));
    const row = h('div', { class: 'row' }, picks);
    ctx.stage.append(h('div', { class: 'g g-seesaw' }, box, row));
    beside(ctx, row, picks);
    if (level) { count[first] = start; angle = tilt(count.left, count.right); }
    rest(bar, 0, 0, angle);
    const good = () => picks[level ? choices.indexOf(start) : picks.findIndex((_, i) => !used.has(i))];
    const ask = level ? 'Make the seesaw flat.' : 'Tap a friend. Up and down!';
    const hint = step => {
      if (!level) { point(scope, good()); return good(); }
      if (step === 1) { picks.forEach(p => point(scope, p)); return picks[0]; }
      picks.forEach(p => p !== good() && p.classList.add('faded'));
      point(scope, good());
      if (step > 2) ctx.tell('Just as many on this side.');
      return answer(good());
    };
    ctx.tell(ask);
    ctx.guide(hint);

    async function hop(i) {
      if (busy || used.has(i)) return wiggle(ctx, picks[i]);
      busy = true;
      ctx.guide(null);
      for (const p of picks) p.classList.remove('faded');
      const sitters = plan[i].map((side, k) => box.querySelector(`.s-${i}-${k}`));
      audio.tap();
      picks[i].classList.add('gone');
      for (const s of sitters) { s.classList.remove('away'); move(scope, s, [[0, -60], [0, 0]], 600, 'ease-in'); }
      await scope.wait(600);
      for (const side of plan[i]) count[side]++;
      audio.creak(plan[i].length > 1);
      await tipTo(tilt(count.left, count.right));
      if (!level) {
        used.add(i);
        if (used.size === choices.length) return ctx.win(box);
      } else if (angle === 0) return ctx.win(box);
      else {
        ctx.slip(picks[i]);
        ctx.tell(ask);
        await scope.wait(900);
        for (const side of plan[i]) count[side]--;
        for (const s of sitters) s.classList.add('away');
        picks[i].classList.remove('gone');
        audio.creak();
        await tipTo(tilt(count.left, count.right));
      }
      busy = false;
      ctx.guide(hint);
    }
  },
};

function weigh(ctx, { left, fixed, boxes, choices, sky: today }) {
  const { scope, audio } = ctx;
  const total = value(left);
  const need = (total - fixed) / boxes;
  // Flat only when the two ends weigh the same; otherwise the heavier end goes down.
  const lean = n => tilt(total, fixed + boxes * n);
  const unknown = boxes > 1 ? `${boxes} × ?` : '?';
  const box = machine(BASE + weather(today, 36) + beam(block(-146, 120, text(left))
    + block(20, 56, `${fixed}`) + block(82, 64, unknown, 'f-foam')), 300, 300);
  const bar = box.querySelector('.beam');
  let busy = false, done = false, angle = lean(0);
  const tipTo = deg => {
    const from = angle;
    angle = deg;
    return move(scope, bar, [[0, 0, from], [0, 0, deg]], 800);
  };
  const picks = choices.map(n => button(scope, { class: 'pick num', 'aria-label': n < 0 ? `Balloon minus ${-n}` : `Weight ${n}` },
    el => put(n, el), h('b', { class: n < 0 ? 'balloon' : 'iron' }, signed(n))));
  const row = h('div', { class: 'row' }, picks);
  const card = h('p', { class: 'sum-card' }, `${text(left)} = ${fixed} + ${boxes > 1 ? `${boxes} × ` : ''}?`);
  ctx.stage.append(h('div', { class: 'g g-seesaw sums' }, card, box, row));
  beside(ctx, row, picks);
  rest(bar, 0, 0, angle);
  const good = () => picks[choices.indexOf(need)];
  const ask = `Make it flat. One end is ${say(left)}.`;
  const hint = step => {
    if (done) return undefined;
    if (step === 1) { picks.forEach(p => point(scope, p)); return picks[0]; }
    picks.forEach(p => p !== good() && p.classList.add('faded'));
    point(scope, good());
    if (step > 2) { good().classList.add('glow'); ctx.tell(`Try ${need}.`); }
    return answer(good());
  };
  ctx.tell(ask);
  ctx.guide(hint);

  async function put(n, el) {
    if (busy || done) return wiggle(ctx, el);
    busy = true;
    ctx.guide(null);
    for (const p of picks) p.classList.remove('faded', 'glow');
    audio.tap();
    el.classList.add('gone');
    audio.creak();
    await tipTo(lean(n));
    if (n === need) { done = true; return ctx.win(box); }
    ctx.slip(el);
    ctx.tell(total > fixed + boxes * n ? 'Not heavy enough yet. Try another.' : 'That is too heavy. Try another.');
    await scope.wait(900);
    el.classList.remove('gone');
    audio.creak();
    await tipTo(lean(0));
    busy = false;
    ctx.guide(hint);
  }
}
