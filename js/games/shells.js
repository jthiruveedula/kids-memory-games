import { svg } from '../art.js';
import { h, draw, button, nudge, fit } from '../engine/dom.js';
import { int, shuffle } from '../engine/random.js';

// Levels 1 to 16. A four-year-old's first set (levels 1 to 3) is pictures only; number cards start at 4.
const TOP = 16;
const PAIRS = [3, 4, 4, 4, 5, 6, 6, 7, 7, 8, 8, 8, 8, 9, 9, 9];
const KINDS = ['shell', 'shell', 'shell', 'count', 'count', 'case', 'word', 'mean', 'sum', 'sum',
  'times', 'times', 'mean', 'equal', 'equal', 'equal'];
const rung = (table, level) => table[Math.max(1, Math.min(TOP, level)) - 1];
const SHELLS = ['shell1', 'shell2', 'shell3', 'shell4', 'shell5', 'shell6', 'shell7', 'shell8'];
const NUMBERS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
const LETTERS = [...'ABDEFGHJKMNPQRTUY']; // no I or L: a capital I looks like a small l
const MIRRORS = ['BD', 'PQ']; // never both of a mirrored couple on one beach
const WORDS = ('apple house snail cloud shell whale candle flower carrot puffin magpie bottle lantern spoon ' +
  'mushroom firefly crayon').split(' ');
// Two words with one meaning, for readers of eight and up.
const MEANS = Object.fromEntries(('big huge,quick fast,begin start,glad happy,shut close,little small,present gift,' +
  'angry cross,simple easy,silent quiet,ocean sea,stone rock,leap jump,shout yell,weary tired,brave bold,gaze stare,hurry rush')
  .split(',').map(pair => pair.split(' ')));
// Rarer words for the oldest players.
const HARD_MEANS = Object.fromEntries(('rapid swift,calm serene,hide conceal,help assist,choose select,odd peculiar,' +
  'empty vacant,rich wealthy,shy timid,answer reply,buy purchase,enough ample,old ancient,tiny minute')
  .split(',').map(pair => pair.split(' ')));
const ALL_MEANS = { ...MEANS, ...HARD_MEANS };

// Sums are written with + for plus, x for times and m for minus, so they are safe inside a saved item key.
const SHOWN = { x: '\u00d7', m: '\u2212' };
const shown = s => s.replace(/[xm]/g, c => SHOWN[c]);
function answer(s) {
  const [, a, op, b] = /^(\d+)([+xm])(\d+)$/.exec(s) ?? [];
  return op === '+' ? +a + +b : op === 'x' ? a * b : op === 'm' ? a - b : NaN;
}
const span = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const cross = (as, bs, op) => as.flatMap(a => bs.map(b => `${a}${op}${b}`));

function sumPool(min, max) {
  return cross(span(1, max - 1), span(1, max - 1), '+').filter(s => answer(s) >= min && answer(s) <= max);
}
const timesPool = (lo, hi) => cross(span(lo, hi), span(lo, hi), 'x');
// Two ways to write one number, joined by _: a times sum and then an adding, taking away or other times sum.
function equalPool(level) {
  const times = timesPool(2, level === 14 ? 9 : 12);
  const other = level === 14 ? cross(span(5, 89), span(2, 9), '+')
    : level === 15 ? cross(span(20, 99), span(2, 9), 'm') : times;
  const by = new Map();
  for (const s of other) by.set(answer(s), [...(by.get(answer(s)) ?? []), s]);
  return times.flatMap(a => (by.get(answer(a)) ?? [])
    .filter(b => a !== b && a.split('x').sort().join() !== b.split('x').sort().join())
    .map(b => `${a}_${b}`));
}
const valueOf = v => answer(v.split('_')[0]);

// The values that make up this round, one per pair.
function values(kind, level, n, rng, pick) {
  if (kind === 'shell') return { prefix: 'shell', list: pick(SHELLS, n, 'shell') };
  if (kind === 'count') return { prefix: 'num', list: pick(NUMBERS.slice(0, level === 4 ? 6 : 10), n, 'num') };
  if (kind === 'word') return { prefix: 'read', list: pick(WORDS, n, 'read') };
  if (kind === 'mean') return { prefix: 'read', list: pick(Object.keys(level > 8 ? HARD_MEANS : MEANS), n, 'read') };
  if (kind === 'case') {
    const list = [];
    const add = c => {
      const clash = MIRRORS.some(m => m.includes(c) && [...m].some(x => list.includes(x)));
      if (list.length < n && !clash && !list.includes(c)) list.push(c);
    };
    pick(LETTERS, n + 2, 'let').forEach(add);
    shuffle(rng, LETTERS).forEach(add);
    return { prefix: 'let', list };
  }
  const [prefix, pool] = kind === 'sum' ? ['sum', level <= 9 ? sumPool(3, 10) : sumPool(8, 18)]
    : kind === 'times' ? ['mul', level <= 11 ? timesPool(2, 5) : timesPool(3, 9)] : ['eq', equalPool(level)];
  const seen = new Set(), list = [];
  const add = s => {
    if (list.length < n && !seen.has(valueOf(s))) { seen.add(valueOf(s)); list.push(s); }
  };
  pick(pool, n * 4, prefix).forEach(add);
  shuffle(rng, pool).forEach(add);
  return { prefix, list };
}

function faces(kind, v) {
  if (kind === 'shell') return [{ t: 'pic', v }, { t: 'pic', v }];
  if (kind === 'count') return [{ t: 'num', v }, { t: 'dots', v }];
  if (kind === 'case') return [{ t: 'text', v }, { t: 'text', v: v.toLowerCase() }];
  if (kind === 'word') return [{ t: 'pic', v }, { t: 'text', v }];
  if (kind === 'mean') return [{ t: 'text', v }, { t: 'text', v: ALL_MEANS[v] }];
  if (kind === 'equal') return v.split('_').map(s => ({ t: 'text', v: s }));
  return [{ t: 'text', v }, { t: 'num', v: String(answer(v)) }];
}

// Level 0 is for the youngest: two pairs, pictures only.
const kindFor = level => level === 0 ? 'shell' : rung(KINDS, level);
const pairsFor = level => level === 0 ? 2 : rung(PAIRS, level);

function make(level, rng, pick) {
  const kind = kindFor(level);
  const { prefix, list } = values(kind, level, pairsFor(level), rng, pick);
  const cards = list.flatMap((v, pair) => faces(kind, v).map(face => ({ pair, key: `${prefix}:${v}`, face })));
  // A turn of the whole beach so partners do not tend to sit side by side.
  let out = shuffle(rng, cards);
  for (let tries = int(rng, 4, 6); tries && out.some((c, i) => i % 2 === 0 && out[i + 1]?.pair === c.pair); tries--) {
    out = shuffle(rng, cards);
  }
  return { kind, cards: out };
}

function verify(puzzle, level) {
  const fail = why => { throw new Error(`shells: ${why}`); };
  if (puzzle.kind !== kindFor(level)) fail('wrong match kind for this level');
  const n = pairsFor(level);
  if (puzzle.cards?.length !== n * 2) fail('wrong number of cards');
  const keys = new Set(), answers = new Set();
  for (let pair = 0; pair < n; pair++) {
    const two = puzzle.cards.filter(c => c.pair === pair);
    if (two.length !== 2) fail(`pair ${pair} does not have two cards`);
    const [a, b] = two;
    if (a.key !== b.key || !/^[\w:+]{1,40}$/.test(a.key)) fail('bad item key');
    if (keys.has(a.key)) fail('the same item appears twice');
    keys.add(a.key);
    const v = a.key.slice(a.key.indexOf(':') + 1);
    const want = faces(puzzle.kind, v).map(f => `${f.t}=${f.v}`).sort().join();
    if (two.map(c => `${c.face.t}=${c.face.v}`).sort().join() !== want) fail('the two cards do not match');
    if (puzzle.kind === 'case' && /^[IL]$/.test(v)) fail('confusable letter');
    if (puzzle.kind === 'word' && !WORDS.includes(v)) fail('unknown word');
    if (puzzle.kind === 'mean' && !ALL_MEANS[v]) fail('unknown word');
    if (['sum', 'times', 'equal'].includes(puzzle.kind)) {
      const n = valueOf(v);
      if (!v.split('_').every(s => answer(s) === n)) fail('the two sums do not match');
      if (answers.has(n)) fail('two sums share an answer');
      answers.add(n);
    }
  }
  return true;
}

// Short enough to stay on two lines of Pim's bubble on a small phone.
// First line of a board: what to tap and what winning is.
export const goalLine = (kind, first = false) => (first ? ASK[kind][1] : `${FIND[kind]} Find every pair.`);
const FIND = {
  shell: 'Tap two matching shells.',
  count: 'Tap a number and its dots.',
  case: 'Tap a big and small letter.',
  word: 'Tap a picture and its word.',
  mean: 'Tap words that mean the same.',
  sum: 'Tap a sum and its answer.',
  times: 'Tap a times sum and its answer.',
  equal: 'Tap two sums with the same answer.',
};
const ASK = {
  shell: ['Find two shells that match.', 'Tap two shells that match.'],
  count: ['Match each number to its dots.', 'Tap a number, then its dots.'],
  case: ['Match big and small letters.', 'Tap big A, then small a.'],
  word: ['Match each picture to its word.', 'Tap a picture, then its word.'],
  mean: ['Match words that mean the same.', 'Tap big, then huge: they mean the same.'],
  sum: ['Match each sum to its answer.', 'Tap a sum, then its answer.'],
  times: ['Match each times sum to its answer.', 'Tap a times sum, then its answer.'],
  equal: ['Match sums with the same answer.', 'Tap two sums that make the same number.'],
};
// The lid of a closed shell, resting in the sand.
const LID = '<svg class="art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">'
  + '<path class="f-pink s-ink" stroke-width="3" stroke-linejoin="round" d="M38 80 12 50C8 28 28 14 50 14s42 14 38 36L62 80Z"/>'
  + '<path class="s-ink" stroke-width="3" stroke-linecap="round" fill="none" d="M44 76 24 34M48 76 40 22M52 76 60 22M56 76 76 34"/>'
  + '<path class="f-amber s-ink" stroke-width="3" stroke-linejoin="round" d="M34 78h32l4 10H30Z"/></svg>';

const DOTS = {
  1: [1], 2: [2], 3: [3], 4: [2, 2], 5: [2, 1, 2], 6: [3, 3], 7: [4, 3], 8: [4, 4], 9: [3, 3, 3], 10: [5, 5],
};
function dots(n) {
  const rows = DOTS[n];
  const circles = rows.flatMap((count, r) => Array.from({ length: count }, (_, i) =>
    `<circle class="f-ink" r="8.5" cx="${50 + (i - (count - 1) / 2) * 20}" cy="${50 + (r - (rows.length - 1) / 2) * 24}"/>`));
  return `<svg class="art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${circles.join('')}</svg>`;
}

function front({ t, v }) {
  if (t === 'pic') return draw(svg(v), 'shells-pic');
  if (t === 'dots') return draw(dots(v), 'shells-pic');
  return h('span', { class: `shells-text${v.length > 2 ? ' is-long' : ''}${v.length > 4 ? ' is-longer' : ''}` }, shown(v));
}

const spoken = ({ t, v }) => t === 'dots' ? `${v} dots`
  : t === 'pic' ? (v.startsWith('shell') ? `shell number ${v.slice(5)}` : `picture of a ${v}`)
    : /^\d+[+xm]\d+$/.test(v) ? v.replace('+', ' plus ').replace('x', ' times ').replace('m', ' minus ')
      : /^[A-Z]$/.test(v) ? `big ${v}` : /^[a-z]$/.test(v) ? `small ${v}` : v;

function mount(ctx, puzzle) {
  const { scope, audio } = ctx;
  const { cards, kind } = puzzle;
  const seen = new Set(), found = new Set();
  const helped = new Set(); // pairs missed or hinted: not learnt yet
  let open = [], cancelClose = () => {}, slips = 0, done = false;

  const board = h('div', { class: 'shells-board' });
  const root = h('div', { class: `g g-shells is-${kind}` }, board);

  const els = cards.map((card, i) => button(scope, { class: 'shells-card' }, () => tap(i),
    h('span', { class: 'shells-back' }, draw(LID, 'shells-lid')),
    h('span', { class: 'shells-front' }, front(card.face)),
    h('span', { class: 'shells-check' }, draw(svg('check'))),
    h('span', { class: 'shells-paw' }, draw(svg('paw')))));
  const label = i => {
    const state = found.has(i) ? `, found: ${spoken(cards[i].face)}`
      : open.includes(i) ? `, open: ${spoken(cards[i].face)}` : ', closed';
    els[i].setAttribute('aria-label', `Shell ${i + 1}${state}`);
  };
  const set = (i, cls, on) => { els[i].classList.toggle(cls, on); label(i); };
  const partner = i => cards.findIndex((c, j) => j !== i && c.pair === cards[i].pair);
  const unhint = () => els.forEach(el => el.classList.remove('is-hint', 'is-point', 'is-dim', 'is-paw'));

  // 1 shows the tapping gesture on a shell that is not the friend, 2 fades the rest, 3 puts a paw on the friend.
  function hint(step) {
    const first = open.length ? open[0] : cards.findIndex((_, i) => !found.has(i));
    if (done || first < 0) return;
    const { pair } = cards[first];
    const targets = cards.map((_, i) => i).filter(i => cards[i].pair === pair && !open.includes(i) && !found.has(i));
    if (!targets.length) return;
    unhint();
    if (step === 1) {
      const shut = els.map((_, i) => i).filter(i => !found.has(i) && !open.includes(i));
      const any = shut.find(i => !targets.includes(i)) ?? shut[0];
      els[any].classList.add('is-paw');
      return els[any];
    }
    helped.add(pair);
    els.forEach((el, i) => {
      if (targets.includes(i)) el.classList.add('is-hint');
      else if (!open.includes(i) && !found.has(i)) el.classList.add('is-dim');
    });
    if (step > 2) {
      targets.forEach(i => els[i].classList.add('is-paw'));
      ctx.tell('Tap the paw.');
    }
    return { el: els[targets[0]], answer: true };
  }

  function close() {
    cancelClose();
    const two = open;
    open = [];
    two.forEach(i => { els[i].classList.remove('is-miss'); set(i, 'is-open', false); });
  }

  function tap(i) {
    if (done) { nudge(scope, els[i], 'is-seen'); audio.tap(); return; }
    // Found and already-open shells still answer a tap, so nothing feels dead.
    if (found.has(i) || open.includes(i)) {
      nudge(scope, els[i], 'is-seen');
      audio.tap();
      if (cards[i].face.t !== 'pic') audio.say(spoken(cards[i].face));
      return;
    }
    if (open.length === 2) close();
    unhint();
    const seenBefore = new Set(seen);
    seen.add(i);
    open.push(i);
    set(i, 'is-open', true);
    audio.tap();
    const seeing = kind === 'shell' ? '' : `${spoken(cards[i].face)}. `;

    if (open.length === 1) {
      if (seeing) audio.say(seeing);
      if (slips >= 2) {
        helped.add(cards[i].pair);
        els[partner(i)].classList.add('is-hint');
        ctx.tell('Its friend has a dotted ring.');
      }
      return;
    }
    const [a, b] = open;
    if (cards[a].pair === cards[b].pair) {
      open = [];
      slips = 0;
      [a, b].forEach(j => { found.add(j); els[j].setAttribute('aria-disabled', 'true'); set(j, 'is-found', true); });
      ctx.mark(cards[a].key, true, helped.has(cards[a].pair));
      ctx.good(els[b]);
      const left = (cards.length - found.size) / 2;
      if (left) {
        ctx.tell(left === 1 ? 'A pair! Just one more.' : 'A pair! Find another.', { say: false });
        audio.say(`${seeing}A pair!`);
      } else finish();
      return;
    }
    els[a].classList.add('is-miss');
    els[b].classList.add('is-miss');
    nudge(scope, els[a], 'try-again');
    nudge(scope, els[b], 'try-again');
    // Only a slip when the child had already been shown where the friend was.
    if (seenBefore.has(partner(a))) {
      slips++;
      helped.add(cards[a].pair);
      ctx.slip(els[b]);
      ctx.mark(cards[a].key, false);
      if (ctx.baby) ctx.tell(`Not a pair. ${ASK[kind][0]}`);
      else if (slips >= 2) ctx.tell('Not a pair. Tap a shell. I will help you.');
      else {
        ctx.tell('Not a pair. Where was its friend?', { say: false });
        audio.say(`${seeing}Not a pair.`);
      }
    } else {
      audio.soft();
      if (ctx.baby) ctx.tell(`Not a pair. ${ASK[kind][0]}`);
      else {
        ctx.tell('Not a pair. Remember them.', { say: false });
        audio.say(`${seeing}Not a pair.`);
      }
    }
    cancelClose = scope.after(2200, close);
  }

  function finish() {
    done = true;
    ctx.guide(null);
    unhint();
    ctx.tell('You found every pair!');
    scope.after(900, () => ctx.win(board));
  }

  cards.forEach((_, i) => label(i));
  board.append(...els);
  ctx.stage.append(root);
  // A tighter gap keeps 72px shells for little hands on a full beach.
  fit(scope, board, { n: cards.length, gap: ctx.baby && cards.length > 12 ? 2 : 8, max: 260 });
  ctx.tell(goalLine(kind, ctx.first));
  ctx.guide(hint);
  // The app moves focus to the stage between rounds; hand it on to a real control.
  scope.after(0, () => { if (document.activeElement === ctx.stage) els[0].focus({ preventScroll: true }); });
}

export default {
  id: 'shells',
  title: 'Shell Pairs',
  top: TOP,
  place: 'Shell Beach',
  skill: 'Remembering where things are, then matching shells, numbers, letters, words, sums and times tables as it gets harder.',
  tip: 'Lay a few pairs of cards or socks face down and take turns finding two that go together.',
  make,
  verify,
  mount,
};
