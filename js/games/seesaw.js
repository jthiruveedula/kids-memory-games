// Skill: balance; the side with more friends goes down, the same on both sides sits flat.
// Core loop: tap friends, they sit on an end, the beam moves.
// Machine: a seesaw with two fixed end spots and a dashed line showing flat.
// Feedback: the beam creaks and tips, or comes to rest level.
// Difficulty ramp: level 0 puts on three different friends, little, middle-size and big, to explore.
// The big one has an end to itself, so all three always come to rest flat. Levels 1 and 2 fill the gap.
// Some of those rounds have a heavy elephant, who weighs as much as two small friends.
// 3 to 9 use numbered weights: the left end holds a sum, the right end a weight and a space for one more.
// At 8 a balloon (a minus number) lifts; at 9 several closed boxes each hold the same number.
// At 10 there are closed boxes on both ends.
import { h, button, draw } from '../engine/dom.js';
import { int, one, shuffle } from '../engine/random.js';
import { TOP, value, text, signed, express, amountFor, near } from './basket.js';
import { art as frame, palArt } from '../pals.js';
import { answer, land, LINE, machine, move, point, rest, sky, thump, weather, wiggle, beside } from './drop.js';

// From level 1 all friends in a round are the same kind, so "more" is the only difference.
const FRIENDS = ['lion', 'owl', 'turtle'];
const SIGN = { left: -1, right: 1 };
// About six degrees for each friend more on one side, never past eighteen.
export const tilt = (l, r) => Math.max(-18, Math.min(18, (r - l) * 6));
const WORD = ['', 'One', 'Two', 'Three'];
const HEAVY = 'elephant';
// Level 0, by weight 1 to 3: how big the friend is drawn, what it is called, and how far out from the end it sits.
const SCALE = [0, 0.6, 0.8, 1], SIZE = ['', 'Little', 'Middle-size', 'Big'], OUT = [0, -42, 10, -6];
// The turtle is drawn shorter than the others: stretched to match, so only weight decides who looks bigger.
const fit = (friend, w) => SCALE[w] * (friend === 'turtle' ? 1.15 : 1);
// What sits there at the start, in small-friend weights.
const weight = ({ start, heavy }) => heavy ? start * 2 : start;

// Levels 1 and 2: `start` sit on one end, `have` already on the other; the child picks what is missing.
function gap(level, rng) {
  if (rng() < 0.35) return { heavy: true, start: 1, have: int(rng, 0, 1) };
  const need = int(rng, 1, level + 1);
  const start = int(rng, Math.max(need, level), 3);
  return { heavy: false, start, have: start - need };
}
const BASE = land(270) + '<path d="M150 232 184 272H116Z" class="f-wood"/>'
  + '<path d="M4 228H296" fill="none" class="s-ink" stroke-width="3" stroke-dasharray="8 10" opacity=".45"/>';
const sitter = (friend, side, seat, cls, k = 0.9, dx = 0) => `<g transform="translate(${SIGN[side] * 90 + dx} ${-9 - seat * k * 98})"><g class="${cls}">`
  + `<g transform="translate(${-50 * k} ${-120 * k}) scale(${k})">${palArt(friend)}</g></g></g>`;
const beam = (inner, deg = 0) => `<g transform="translate(150 228)"><g class="beam" transform="rotate(${deg})">`
  + `<rect x="-146" y="-9" width="292" height="18" rx="9" class="f-amber"/>${inner}</g></g>`;
const figure = (friend, n) => frame(Array.from({ length: n }, (_, i) =>
  `<g transform="translate(${i * 70} 0) scale(.7)">${palArt(friend)}</g>`).join(''), n * 70, 84);

// One box or weight of `pick`, times `boxes`, plus `fixed` must equal the left side.
function weights(level, rng) {
  if (level > TOP) {
    // Boxes on both ends: the box weight has to be worked out from the difference.
    const extra = int(rng, 1, 3), boxes = extra + int(rng, 1, 3), pick = int(rng, 2, 12), fixed = int(rng, 1, 12);
    return { left: { f: 'n', a: fixed + (boxes - extra) * pick }, fixed, boxes, extra, pick };
  }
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
  top: TOP + 1,
  family: 'physics',
  voice: 'physics',
  paper: 'physics',
  close: 'The friends had a lovely ride.',
  ask: 'Which side went down?',

  make(level, rng) {
    if (level >= 3) {
      const { left, fixed, boxes, pick, extra = 0 } = weights(level, rng);
      return { left, fixed, boxes, extra, choices: near(rng, pick, 3, level === 8 ? -40 : 0), sky: sky(rng) };
    }
    const friend = one(rng, FRIENDS), first = one(rng, ['left', 'right']);
    const round = level ? gap(level, rng) : { heavy: false, start: 0, have: 0 };
    const tiny = level ? {} : { riders: shuffle(rng, FRIENDS), hefts: shuffle(rng, [1, 2, 3]) };
    return { friend, first, ...round, ...tiny, choices: level ? shuffle(rng, level === 2 ? [1, 2, 3] : [1, 2]) : [1, 1, 1], sky: sky(rng) };
  },

  verify(p, level) {
    const { friend, first, start, have, heavy, choices, left, fixed, boxes, extra, riders, hefts } = p;
    if (level >= 3) {
      const pick = (value(left) - fixed) / (boxes - extra);
      if (level > TOP ? !(extra >= 1 && boxes > extra) : extra !== 0) throw new Error('bad weights');
      if (!Number.isInteger(pick) || !Number.isInteger(fixed) || fixed < 1 || boxes < 1 || (level < 8 && pick < 1)) throw new Error('bad weights');
      if (choices.length !== 3 || new Set(choices).size !== 3 || !choices.includes(pick)) throw new Error('wrong choices');
      return true;
    }
    if (!FRIENDS.includes(friend) || !SIGN[first]) throw new Error('bad seesaw');
    const want = ['1,1,1', '1,2', '1,2,3'][level];
    if ([...(choices ?? [])].sort().join() !== want) throw new Error('wrong choices');
    if (!level) {
      if (start !== 0 || have !== 0 || heavy) throw new Error('bad start');
      if ([...(riders ?? [])].sort().join() !== [...FRIENDS].sort().join()) throw new Error('bad riders');
      if ([...(hefts ?? [])].sort().join() !== '1,2,3') throw new Error('bad hefts');
      return true;
    }
    if (![1, 2, 3].includes(start) || (heavy && start !== 1) || !(have >= 0) || !choices.includes(weight(p) - have)) throw new Error('bad start');
    return true;
  },

  css: ['physics', 'seesaw'],

  art: () => frame(BASE + beam(sitter('owl', 'left', 0, 'a') + sitter('owl', 'right', 0, 'b') + sitter('owl', 'right', 1, 'c'), 6), 300, 300),
  scene: () => frame(BASE + beam(sitter('lion', 'left', 0, 'a') + sitter('lion', 'right', 0, 'b')), 300, 300),

  mount(ctx, puzzle) {
    if (ctx.level >= 3) return weigh(ctx, puzzle);
    const { friend, first, start, have, heavy, choices, riders, hefts, sky: today } = puzzle;
    const { scope, audio, level } = ctx;
    const other = first === 'left' ? 'right' : 'left';
    const count = { left: 0, right: 0 };
    const size = level ? 0.65 : 0.9;
    // Two small friends share a row, so nobody is stacked off the top.
    const small = (side, seat, cls) => level ? sitter(friend, side, Math.floor(seat / 2) * 0.9, cls, size, seat % 2 ? 30 : -30)
      : sitter(friend, side, seat, cls, size);
    // Every sitter is drawn once, hidden until its turn.
    let seats = '';
    if (heavy) seats += sitter(HEAVY, first, 0, 'sit start', 1.15);
    else for (let k = 0; k < start; k++) seats += small(first, k, 'sit start');
    for (let k = 0; k < have; k++) seats += small(other, k, 'sit had');
    const plan = choices.map((n, i) => {
      if (!level) {
        const w = hefts[i], side = w === 3 ? first : other;
        seats += sitter(riders[i], side, 0, `sit s-${i}-0 away`, fit(riders[i], w), SIGN[side] * OUT[w]);
        return [side];
      }
      return Array.from({ length: n }, (_, k) => {
        seats += small(other, have + k, `sit s-${i}-${k} away`);
        return other;
      });
    });
    // What one choice adds to its end.
    const adds = i => (level ? choices[i] : hefts[i]);
    const box = machine(BASE + weather(today, 36) + beam(seats), 300, 300);
    const bar = box.querySelector('.beam');
    let busy = false, angle = 0;
    const used = new Set();
    const tipTo = deg => {
      const from = angle;
      angle = deg;
      return move(scope, bar, [[0, 0, from], [0, 0, deg]], 800);
    };
    // Level 0 draws each friend in the same box, standing on its floor, so size is easy to compare.
    const one0 = i => {
      const k = fit(riders[i], hefts[i]);
      return frame(`<g transform="translate(${50 - 50 * k} ${120 - 120 * k}) scale(${k})">${palArt(riders[i])}</g>`, 100, 120);
    };
    const picks = choices.map((n, i) => button(scope,
      { class: 'pick', 'aria-label': level ? `${WORD[n]} ${friend}${n > 1 ? 's' : ''}` : `${SIZE[hefts[i]]} ${riders[i]}` },
      () => hop(i), draw(level ? figure(friend, n) : one0(i))));
    const row = h('div', { class: 'row' }, picks);
    ctx.stage.append(h('div', { class: level ? 'g g-seesaw' : 'g g-seesaw tiny' }, box, row));
    beside(ctx, row, picks);
    if (level) { count[first] = weight(puzzle); count[other] = have; angle = tilt(count.left, count.right); }
    rest(bar, 0, 0, angle);
    const need = weight(puzzle) - have;
    const good = () => picks[level ? choices.indexOf(need) : picks.findIndex((_, i) => !used.has(i))];
    const ask = !level ? 'Tap a friend. Up and down!'
      : heavy ? `The elephant is heavy. Tap ${friend}s to balance it.` : `Tap the ${friend}s that make it flat.`;
    const hint = step => {
      if (!level) { point(scope, good()); return good(); }
      if (step === 1) { picks.forEach(p => point(scope, p)); return picks[0]; }
      picks.forEach(p => p !== good() && p.classList.add('faded'));
      point(scope, good());
      if (step > 2) ctx.tell(heavy ? 'The elephant weighs as much as two.' : 'Just as many on this side.');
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
      // A bump is only felt for a fitting choice.
      if (!level || choices[i] === need) thump(ctx, 'thud');
      for (const side of new Set(plan[i])) count[side] += adds(i);
      audio.creak(adds(i) > 1);
      await tipTo(tilt(count.left, count.right));
      if (!level) {
        used.add(i);
        ctx.tell(angle ? 'The heavy side goes down.' : 'Same weight. It is flat!');
        if (used.size === choices.length) { await scope.wait(LINE); return ctx.win(box); }
      } else if (angle === 0) {
        ctx.tell(heavy ? 'Two small friends weigh one elephant!' : 'Same weight on both sides. Flat!');
        await scope.wait(LINE);
        return ctx.win(box);
      } else {
        ctx.slip(picks[i]);
        ctx.tell(choices[i] > need ? 'Too heavy! That side went down.' : 'Not heavy enough yet. Try again.');
        await scope.wait(900);
        for (const side of new Set(plan[i])) count[side] -= adds(i);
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

function weigh(ctx, { left, fixed, boxes, extra = 0, choices, sky: today }) {
  const { scope, audio } = ctx;
  const total = value(left);
  const need = (total - fixed) / (boxes - extra);
  const heft = n => total + extra * n;
  // Flat only when the two ends weigh the same; otherwise the heavier end goes down.
  const lean = n => tilt(heft(n), fixed + boxes * n);
  const unknown = boxes > 1 ? `${boxes} × ?` : '?';
  const leftEnd = extra ? `${extra > 1 ? `${extra} × ` : ''}? + ${text(left)}` : text(left);
  const box = machine(BASE + weather(today, 36) + beam(block(-146, 120, leftEnd)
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
  const card = h('p', { class: 'sum-card' }, `${leftEnd} = ${fixed} + ${unknown}`);
  ctx.stage.append(h('div', { class: 'g g-seesaw sums' }, card, box, row));
  beside(ctx, row, picks);
  rest(bar, 0, 0, angle);
  const good = () => picks[choices.indexOf(need)];
  const ask = extra ? 'Both ends have boxes. Tap what one box weighs.'
    : boxes > 1 ? 'The boxes match. Tap what one box weighs.'
      : choices.some(n => n < 0) ? 'Tap what makes it flat. Balloons lift weight.' : 'Tap the weight that makes both ends equal.';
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
    if (n === need) {
      done = true;
      // The sum is finished on screen too.
      const shown = n < 0 ? `(${signed(n)})` : String(n);
      for (const word of [card, ...box.querySelectorAll('.beam text')]) word.textContent = word.textContent.replaceAll('?', shown);
      // A longer sum gets smaller letters, so it stays inside its box.
      for (const word of box.querySelectorAll('.beam text')) {
        const room = 2 * Number(word.getAttribute('x')) - 8;
        word.setAttribute('font-size', Math.min(Number(word.getAttribute('font-size')), Math.floor(room / (word.textContent.length * 0.55))));
      }
      thump(ctx, 'thud');
      ctx.tell('Both sides weigh the same. Flat!');
      await scope.wait(LINE);
      return ctx.win(box);
    }
    ctx.slip(el);
    ctx.tell(heft(n) > fixed + boxes * n ? 'Not heavy enough yet. Try a bigger one.' : 'That is too heavy. Try a smaller one.');
    await scope.wait(900);
    el.classList.remove('gone');
    audio.creak();
    await tipTo(lean(0));
    busy = false;
    ctx.guide(hint);
  }
}
