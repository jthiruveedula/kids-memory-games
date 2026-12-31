import { h, pic, button, nudge } from '../engine/dom.js';
import { at, int, one, shuffle } from '../engine/random.js';

// size, shortest-program range, rocks, needs shell, uses turns. Each level is longer than the last.
const LEVELS = [
  [3, 3, 2, 2, 1, false, false],
  [3, 3, 3, 3, 2, false, false],
  [4, 3, 4, 4, 2, false, false],
  [4, 4, 5, 5, 4, false, false],
  [4, 4, 6, 6, 3, true, false],
  [5, 4, 7, 7, 4, true, false],
  [5, 4, 8, 8, 4, true, true],
  [5, 4, 9, 9, 5, true, true],
  [5, 5, 10, 10, 6, true, true],
  [6, 5, 11, 12, 8, true, true],
];
// Levels 11 to 16 have a box: a short list that one card runs. `plan` is the card limit,
// `total` the fewest cards (box and plan together), `walk` the fewest steps without the box.
const BOXES = [
  { cols: 6, rows: 5, rocks: 8, turns: false, kind: 'repeat', size: 2, plan: 3, total: 4, walk: 7 },
  { cols: 7, rows: 6, rocks: 10, turns: false, kind: 'repeat', size: 3, plan: 3, total: 5, walk: 8 },
  { cols: 7, rows: 6, rocks: 10, turns: false, kind: 'repeat', size: 3, plan: 4, total: 6, walk: 9 },
  { cols: 6, rows: 5, rocks: 8, turns: true, kind: 'move', size: 3, plan: 4, total: 7, walk: 8 },
  { cols: 6, rows: 6, rocks: 10, turns: true, kind: 'move', size: 4, plan: 4, total: 8, walk: 10 },
  { cols: 6, rows: 6, rocks: 10, turns: true, kind: 'move', size: 4, plan: 5, total: 9, walk: 11 },
];
// 0 up, 1 right, 2 down, 3 left
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const ABS = { up: 0, right: 1, down: 2, left: 3 };
export const commands = puzzle => (puzzle.turns ? ['left', 'go', 'right'] : ['left', 'up', 'down', 'right']);
export const boxCards = puzzle => (!puzzle.box ? [] : puzzle.box.kind === 'move' ? ['move'] : ['x2', 'x3', 'x4']);
const isBox = c => c === 'move' || c[0] === 'x';
const times = c => (c === 'move' ? 1 : Number(c.slice(1)));
const NAME = { up: 'Up', down: 'Down', left: 'Left', right: 'Right', go: 'Go' };
const word = (puzzle, c) => (c === 'move' ? 'My move' : isBox(c) ? `Box ${times(c)} times`
  : puzzle.turns && c !== 'go' ? `Turn ${c}` : NAME[c]);
const icon = (puzzle, c) => (c === 'go' ? 'up' : puzzle.turns ? `turn-${c}` : c);

export const begin = p => ({ pos: p.start, dir: p.dir, shell: p.shell == null });

// One card: the next state, and whether the crab bumped into a rock or the edge.
export function step(puzzle, state, cmd) {
  const { cols, rows, rocks } = puzzle;
  let dir = state.dir;
  if (puzzle.turns) {
    if (cmd === 'left') return { ...state, dir: (dir + 3) % 4 };
    if (cmd === 'right') return { ...state, dir: (dir + 1) % 4 };
  } else dir = ABS[cmd];
  const x = (state.pos % cols) + STEP[dir][0];
  const y = Math.floor(state.pos / cols) + STEP[dir][1];
  const pos = y * cols + x;
  if (x < 0 || y < 0 || x >= cols || y >= rows || rocks.includes(pos)) return { ...state, dir, bump: true };
  return { pos, dir, shell: state.shell || pos === puzzle.shell };
}

export const arrived = (puzzle, s) => s.shell && s.pos === puzzle.home;

// One card of the plan, which may run the whole box.
export function act(puzzle, state, card, box = []) {
  if (!isBox(card)) return step(puzzle, state, card);
  for (let n = times(card); n > 0; n--) {
    for (const cmd of box) {
      state = step(puzzle, state, cmd);
      if (state.bump || arrived(puzzle, state)) return state;
    }
  }
  return state;
}

// Breadth-first search: the shortest list of cards that gets home, or null.
export function solve(puzzle, from = begin(puzzle), box = []) {
  const key = s => `${s.pos},${puzzle.turns ? s.dir : 0},${s.shell}`;
  const cards = [...commands(puzzle), ...(box.length ? boxCards(puzzle) : [])];
  const seen = new Set([key(from)]);
  const queue = [[from, []]];
  for (let i = 0; i < queue.length; i++) {
    const [state, path] = queue[i];
    if (arrived(puzzle, state)) return path;
    for (const card of cards) {
      const next = act(puzzle, state, card, box);
      if (next.bump || seen.has(key(next))) continue;
      seen.add(key(next));
      queue.push([next, [...path, card]]);
    }
  }
  return null;
}

// Every box worth trying, with the fewest cards it needs. Table driven, so make stays quick.
export function fewest(puzzle) {
  const { turns, box, cols, rows } = puzzle;
  const code = s => s.pos * 8 + (turns ? s.dir * 2 : 0) + (s.shell ? 1 : 0);
  const count = cols * rows * 8;
  const cmds = commands(puzzle);
  const table = cmds.map(() => new Int16Array(count).fill(-1));
  const done = new Uint8Array(count);
  for (let pos = 0; pos < cols * rows; pos++) {
    for (let dir = 0; dir < 4; dir++) {
      for (let shell = 0; shell < 2; shell++) {
        const state = { pos, dir, shell: shell === 1 };
        const id = code(state);
        done[id] = arrived(puzzle, state) ? 1 : 0;
        cmds.forEach((c, k) => {
          const next = step(puzzle, state, c);
          if (!next.bump) table[k][id] = code(next);
        });
      }
    }
  }
  const start = code(begin(puzzle));
  const queue = new Int16Array(count), dist = new Int16Array(count);
  const bfs = (moves, limit) => {
    dist.fill(-1);
    dist[start] = 0;
    queue[0] = start;
    for (let i = 0, n = 1; i < n; i++) {
      const id = queue[i];
      if (done[id]) return dist[id];
      if (dist[id] >= limit) continue;
      for (const move of moves) {
        const next = move[id];
        if (next < 0 || dist[next] >= 0) continue;
        dist[next] = dist[id] + 1;
        queue[n++] = next;
      }
    }
    return Infinity;
  };
  const walk = bfs(table, count);
  const macros = boxCards(puzzle).map(c => ({ n: times(c), move: new Int16Array(count) }));
  let total = Infinity, bodies = [];
  const tryBody = (body, keys) => {
    for (const { n, move } of macros) {
      for (let id = 0; id < count; id++) {
        let at = id;
        run: for (let r = 0; r < n; r++) {
          for (const k of keys) {
            at = table[k][at];
            if (at < 0 || done[at]) break run;
          }
        }
        move[id] = at;
      }
    }
    const main = bfs([...table, ...macros.map(m => m.move)], Math.min(puzzle.slots, total - body.length));
    const sum = main + body.length;
    if (main > puzzle.slots || sum > total) return;
    if (sum < total) { total = sum; bodies = []; }
    bodies.push(body);
  };
  const grow = (body, keys) => {
    if (body.length) tryBody(body, keys);
    if (body.length < box.size) cmds.forEach((c, k) => grow([...body, c], [...keys, k]));
  };
  grow([], []);
  return { total, walk, bodies };
}

// Walk a whole program. failAt is the card to blame (program.length = a card is missing).
// `spots` says which plan card (and which box card) each step of the trace belongs to.
export function simulate(puzzle, program, box = []) {
  const trace = [], spots = [];
  let state = begin(puzzle);
  for (let i = 0; i < program.length; i++) {
    const card = program[i];
    const list = isBox(card) ? Array.from({ length: times(card) }, () => box).flat() : [card];
    for (let j = 0; j < list.length; j++) {
      state = step(puzzle, state, list[j]);
      trace.push(state);
      spots.push({ card: i, inner: isBox(card) ? j % box.length : -1 });
      if (state.bump) return { ok: false, reason: 'bump', failAt: i, trace, spots };
      if (arrived(puzzle, state)) return { ok: true, failAt: -1, trace, spots };
    }
  }
  return { ok: false, reason: 'short', failAt: hint(puzzle, program, box).at, trace, spots };
}

const shared = (a, b) => { let n = 0; while (n < a.length && n < b.length && a[n] === b[n]) n++; return n; };
const best = new WeakMap();

// How many leading cards are on a shortest way home, and the card that should follow.
// With a box, `where` says which list to look at; no card means "take this one out".
export function hint(puzzle, program, box = []) {
  let rest = puzzle.box ? null : solve(puzzle);
  if (puzzle.box) {
    rest = box.length ? solve(puzzle, begin(puzzle), box) : null;
    // the child's box does not work: mend the box first, from the closest one that does
    if (!rest || rest.length > puzzle.slots) {
      if (!best.has(puzzle)) best.set(puzzle, fewest(puzzle).bodies);
      const goal = best.get(puzzle).reduce((a, b) => (shared(b, box) > shared(a, box) ? b : a));
      const n = shared(goal, box);
      if (n < goal.length || box.length > goal.length) return { where: 'box', at: n, card: goal[n] };
      rest = solve(puzzle, begin(puzzle), box);
    }
  }
  let state = begin(puzzle);
  let n = 0;
  for (; n < program.length && rest.length; n++) {
    const next = act(puzzle, state, program[n], box);
    const after = next.bump ? null : solve(puzzle, next, box);
    if (!after || after.length !== rest.length - 1) break;
    state = next; rest = after;
  }
  return { ...(puzzle.box && { where: 'plan' }), at: n, card: rest[0] };
}

// What a child should do next: plan, run it and watch, then mend the first wrong card.
// `ran` is true when this very plan has already been tried.
export function advise(puzzle, program, ran, box = []) {
  const { where, at: n, card } = hint(puzzle, program, box);
  const list = where === 'box' ? box : program;
  const kind = !program.length && !box.length ? 'plan' : n < list.length ? (ran ? 'fix' : 'run') : card ? 'next' : 'play';
  // there is nothing to run until the plan has a card
  return { kind: kind === 'run' && !program.length ? 'fix' : kind, at: n, card, ...(where && { where }) };
}

function makePlain(level, rng) {
  const [cols, rows, lo, hi, count, needShell, turns] = at(LEVELS, level);
  for (let tries = 0; tries < 20000; tries++) {
    const cells = shuffle(rng, Array.from({ length: cols * rows }, (_, i) => i));
    const [start, home, third] = cells;
    const shell = needShell ? third : null;
    const rocks = cells.slice(3, 3 + count).sort((a, b) => a - b);
    const puzzle = { cols, rows, turns, start, home, shell, rocks, dir: turns ? int(rng, 0, 3) : 2 };
    const way = solve(puzzle);
    if (!way || way.length < lo || way.length > hi) continue;
    // turn levels must actually need a turn
    if (turns && way.every(c => c === 'go')) continue;
    return { ...puzzle, optimal: way.length, slots: way.length + 3 };
  }
  throw new Error(`crab: no board for level ${level}`);
}

// Build a walk that uses the box, lay rocks beside it, then prove nothing shorter gets home.
function makeBox(level, rng) {
  const spec = BOXES[level - 11];
  const { cols, rows, turns, kind, size, plan, total } = spec;
  const cmds = turns ? ['left', 'go', 'right'] : ['left', 'up', 'down', 'right'];
  const any = () => one(rng, turns && rng() < 0.5 ? ['go'] : cmds);
  const open = { cols, rows, turns, rocks: [], shell: null };
  for (let tries = 0; tries < 20000; tries++) {
    const body = Array.from({ length: size }, any);
    if (turns ? !body.includes('go') || body.every(c => c === 'go') : new Set(body).size < 2) continue;
    const length = total - size;
    let main;
    if (kind === 'move') {
      const rest = Array.from({ length: length - 2 }, any);
      const gap = int(rng, 1, rest.length - 1), lead = int(rng, 0, rest.length - gap);
      main = [...rest.slice(0, lead), 'move', ...rest.slice(lead, lead + gap), 'move', ...rest.slice(lead + gap)];
    } else {
      main = Array.from({ length }, any);
      for (let n = int(rng, 1, length - 1); n > 0; n--) main[int(rng, 0, length - 1)] = `x${int(rng, 2, 4)}`;
      if (!main.some(c => c[0] === 'x')) continue;
    }
    // walk it on open sand from somewhere it stays on the board
    const start = int(rng, 0, cols * rows - 1);
    const dir = turns ? int(rng, 0, 3) : 2;
    let state = { pos: start, dir, shell: false };
    const path = [start];
    const clear = main.every(card => (card === 'move' || card[0] === 'x' ? Array.from({ length: times(card) }, () => body).flat() : [card])
      .every(cmd => {
        const next = step(open, state, cmd);
        if (next.bump) return false;
        if (next.pos !== state.pos) path.push(next.pos);
        state = next;
        return true;
      }));
    if (!clear || path.length < 5 || state.pos === start) continue;
    const beside = [];
    for (let c = 0; c < cols * rows; c++) {
      const x = c % cols, y = Math.floor(c / cols);
      if (!path.includes(c) && path.some(p => Math.abs((p % cols) - x) + Math.abs(Math.floor(p / cols) - y) === 1)) beside.push(c);
    }
    if (beside.length < spec.rocks) continue;
    const rocks = shuffle(rng, beside).slice(0, spec.rocks).sort((a, b) => a - b);
    const shell = path[int(rng, 2, path.length - 3)];
    if (shell === start || shell === state.pos) continue;
    const puzzle = { cols, rows, turns, start, home: state.pos, shell, rocks, dir, box: { kind, size }, slots: plan };
    // the whole plan must be needed, not just its first steps
    const plain = solve(puzzle);
    if (!plain || plain.length < spec.walk || plain.length <= plan) continue;
    const way = fewest(puzzle);
    if (way.total !== total || way.walk < spec.walk || way.walk <= plan) continue;
    return { ...puzzle, optimal: total, walk: way.walk };
  }
  throw new Error(`crab: no board for level ${level}`);
}

const make = (level, rng) => (level > 10 ? makeBox(level, rng) : makePlain(level, rng));

function verify(puzzle, level) {
  const spec = level > 10 ? BOXES[level - 11] : null;
  const [cols, rows, lo, hi, , needShell, turns] = spec ? [spec.cols, spec.rows, 0, 0, 0, true, spec.turns] : at(LEVELS, level);
  if (puzzle.cols !== cols || puzzle.rows !== rows || puzzle.turns !== turns) throw new Error('wrong board for level');
  const inside = c => Number.isInteger(c) && c >= 0 && c < cols * rows;
  const spots = [puzzle.start, puzzle.home, ...(needShell ? [puzzle.shell] : []), ...puzzle.rocks];
  if (!spots.every(inside)) throw new Error('something is off the board');
  if (new Set(spots).size !== spots.length) throw new Error('things overlap');
  if (!needShell && puzzle.shell !== null) throw new Error('unexpected shell');
  const way = solve(puzzle);
  if (!way) throw new Error('crab cannot get home');
  if (spec) {
    if (puzzle.box?.kind !== spec.kind || puzzle.box.size !== spec.size || puzzle.slots !== spec.plan) throw new Error('wrong slot count');
    const boxed = fewest(puzzle);
    if (boxed.total !== spec.total || puzzle.optimal !== spec.total) throw new Error(`${boxed.total} cards is wrong for level ${level}`);
    if (way.length < spec.walk || way.length !== puzzle.walk || way.length <= spec.plan) throw new Error(`path length ${way.length} is wrong for level ${level}`);
    return true;
  }
  if (puzzle.box) throw new Error('unexpected box');
  if (way.length !== puzzle.optimal || puzzle.slots !== way.length + 3) throw new Error('wrong slot count');
  if (way.length < lo || way.length > hi) throw new Error(`path length ${way.length} is wrong for level ${level}`);
  return true;
}

// What to tap and what winning is, in 60 characters or fewer. `first` adds how to go.
export function goalLine(p, first = false) {
  if (p.box) {
    const win = p.shell == null ? 'Then get home.' : 'Get the shell, then home.';
    return p.box.kind === 'move' ? `Tap the star box, make a move. ${win}`
      : `Tap the box, fill it. ×3 repeats it. ${p.shell == null ? win : 'Shell, then home.'}`;
  }
  const what = p.shell == null ? 'Tap arrows to get home.' : p.turns ? 'Tap arrows: shell, then home.' : 'Tap arrows: get the shell, then home.';
  if (!first) return what;
  return `${what} ${p.turns ? 'The point is the front.' : 'Then press Play.'}`;
}

function mount(ctx, puzzle) {
  const { scope, audio } = ctx;
  const { cols, rows, turns, slots, box: kit } = puzzle;
  let program = [], box = [], history = [], busy = false, won = false, fails = 0, bad = null, selected = -1;
  // which list the arrows go into
  let into = kit ? 'box' : 'plan';
  const list = area => (area === 'box' ? box : program);
  const room = area => (area === 'box' ? kit.size : slots);
  let ran = false, page = 0, size = slots;

  const place = pos => ({ '--x': pos % cols, '--y': Math.floor(pos / cols) });
  const board = h('div', { class: 'cr-board', role: 'img', style: { '--cols': cols } });
  for (let i = 0; i < cols * rows; i++) {
    board.append(h('span', { class: 'cr-cell' },
      puzzle.rocks.includes(i) ? pic('rock', 'cr-rock') : null,
      i === puzzle.home ? pic('house', 'cr-home') : null));
  }
  const shell = puzzle.shell == null ? null : h('span', { class: 'cr-token cr-shell', style: place(puzzle.shell) }, pic('shell'));
  const nose = h('span', { class: 'cr-nose' }, h('span', { class: 'cr-point' }));
  const crab = h('span', { class: 'cr-token cr-crab', style: place(puzzle.start) },
    h('span', { class: 'cr-body' }, pic('crab')), turns ? nose : null);
  board.append(...[shell, crab].filter(Boolean));
  const sand = h('div', { class: 'cr-sand' }, board);

  const line = h('ol', { class: 'cr-program', 'aria-label': 'Your plan' });
  const wiggle = el => {
    if (ctx.busy) return ctx.busy(el);
    audio.tap();
    nudge(scope, el, 'busy-tap', 300);
  };
  const tool = (cls, label, fn, ...kids) => button(scope, { class: cls, 'aria-label': label }, el => { if (busy || won) return wiggle(el); fn(el); }, ...kids);
  const face = c => (c === 'move' ? pic('star') : isBox(c) ? h('b', { class: 'cr-times' }, `×${times(c)}`) : pic(icon(puzzle, c)));
  const deck = [...commands(puzzle), ...boxCards(puzzle)];
  const cards = deck.map(c => tool(`cr-card cr-add cr-${c}`, `Add ${word(puzzle, c)}`, add.bind(null, c), face(c)));
  const boxLine = kit ? h('ol', { class: 'cr-program cr-boxline', 'aria-label': 'Your box', style: { '--per': kit.size } }) : null;
  const tab = (area, label, mark) => tool('cr-card cr-tab', label, () => {
    audio.tap(); into = area; selected = -1; clearHint(); draw();
  }, mark);
  const tabs = kit && {
    box: tab('box', 'Fill the box', kit.kind === 'move' ? pic('star') : h('span', { class: 'cr-crate', 'aria-hidden': 'true' })),
    plan: tab('plan', 'Fill the plan', pic('crab')),
  };
  const playBtn = tool('btn cr-play', 'Play', play, pic('play'), h('span', {}, 'Play'));
  const undoBtn = tool('icon-btn cr-undo', 'Undo', () => {
    if (!history.length) return;
    [program, box] = history.pop(); audio.tap(); refresh();
  }, pic('undo'));
  const clearBtn = tool('icon-btn cr-clear', 'Clear the plan', () => {
    if (!program.length && !box.length) return;
    into = kit ? 'box' : 'plan';
    change([], 0, []); audio.tap();
  }, pic('trash'));
  const turnPage = d => () => { audio.tap(); page += d; paint(); };
  const prevBtn = tool('icon-btn cr-page', 'Earlier cards', turnPage(-1), pic('left'));
  const nextBtn = tool('icon-btn cr-page', 'Later cards', turnPage(1), pic('right'));
  const panel = h('div', { class: 'cr-panel' }, ...(kit ? [h('div', { class: 'cr-line' }, tabs.box, boxLine)] : []),
    h('div', { class: 'cr-line' }, ...(kit ? [tabs.plan] : [prevBtn]), line, ...(kit ? [] : [nextBtn])),
    h('div', { class: 'cr-palette', role: 'group', 'aria-label': 'Arrow cards' }, cards),
    h('div', { class: 'cr-actions' }, undoBtn, playBtn, clearBtn));
  const root = h('div', { class: `g g-crab${kit ? ' boxed' : ''}` }, sand, panel);
  ctx.stage.append(root);

  const goal = goalLine(puzzle);
  let angle = puzzle.dir * 90;
  function show(state) {
    crab.style.setProperty('--x', state.pos % cols);
    crab.style.setProperty('--y', Math.floor(state.pos / cols));
    // turn the short way round
    angle += ((state.dir * 90 - angle) % 360 + 540) % 360 - 180;
    nose.style.setProperty('--rot', `${angle}deg`);
    shell?.classList.toggle('got', state.shell);
  }

  function describe() {
    const where = p => `row ${Math.floor(p / cols) + 1} column ${(p % cols) + 1}`;
    board.setAttribute('aria-label', [
      `Sand with ${rows} rows and ${cols} columns.`,
      `Crab at ${where(puzzle.start)}${turns ? `, facing ${['up', 'right', 'down', 'left'][puzzle.dir]}` : ''}.`,
      `Home at ${where(puzzle.home)}.`,
      puzzle.shell == null ? '' : `Shell at ${where(puzzle.shell)}.`,
      puzzle.rocks.length ? `Rocks at ${puzzle.rocks.map(where).join('; ')}.` : '',
    ].join(' '));
  }

  // Long plans are shown a page at a time, so cards never get small.
  function paint() {
    const pages = Math.ceil(slots / size);
    page = Math.max(0, Math.min(page, pages - 1));
    [...line.children].forEach((li, i) => { li.hidden = Math.floor(i / size) !== page; });
    for (const b of [prevBtn, nextBtn]) b.hidden = pages < 2;
    prevBtn.setAttribute('aria-disabled', String(busy || page === 0));
    nextBtn.setAttribute('aria-disabled', String(busy || page === pages - 1));
  }
  const showCard = i => { page = Math.floor(Math.max(0, Math.min(i, slots - 1)) / size); paint(); };
  const lineOf = area => (area === 'box' ? boxLine : line);

  function fill(area) {
    lineOf(area).replaceChildren(...Array.from({ length: room(area) }, (_, i) => {
      const c = list(area)[i];
      const wrong = bad?.area === area && bad.i === i ? ' cr-bad' : '';
      if (!c) return h('li', { class: `cr-slot${wrong}` }, h('span', { 'aria-hidden': 'true' }, String(i + 1)));
      const on = area === into && i === selected;
      const card = tool(`cr-card${wrong}`,
        `${area === 'box' ? 'Box card' : 'Card'} ${i + 1}, ${word(puzzle, c)}. ${on ? 'Tap again to remove' : 'Change'}`,
        () => tapCard(area, i), face(c));
      card.setAttribute('aria-pressed', String(on));
      return h('li', { class: 'cr-slot full' }, card);
    }));
  }

  function draw() {
    // the cards are rebuilt, so put keyboard focus back where it was
    const holds = el => el?.contains(document.activeElement);
    const area = ['plan', 'box'].find(a => holds(lineOf(a)));
    const held = area ? [...lineOf(area).children].findIndex(holds) : -1;
    fill('plan');
    if (kit) {
      fill('box');
      for (const a of ['box', 'plan']) tabs[a].setAttribute('aria-pressed', String(a === into));
      // a box cannot hold itself
      deck.forEach((c, i) => { if (isBox(c)) cards[i].classList.toggle('cr-off', into === 'box'); });
    }
    paint();
    if (held >= 0) focusCard(area, held);
  }

  function focusCard(area, i) {
    const k = Math.min(i, list(area).length - 1);
    if (k < 0) return cards[0].focus();
    if (area === 'plan') showCard(k);
    lineOf(area).children[k].firstChild.focus();
  }

  // First tap picks a card to change, a second tap takes it out.
  function tapCard(area, i) {
    audio.tap();
    if (selected === i && into === area) {
      const next = list(area).filter((_, k) => k !== i);
      change(area === 'plan' ? next : program, i, area === 'box' ? next : box);
      return focusCard(area, i);
    }
    into = area;
    selected = i;
    clearHint();
    draw();
    focusCard(area, i);
    const tip = hint(puzzle, program, box);
    if (fails >= 2 && (tip.where ?? 'plan') === area && tip.at === i) tips(3);
    else ctx.tell('Pick a new arrow, or tap it again to remove.');
  }

  // Redraw, and replace whatever Pim last said about the old plan.
  function refresh(touched = program.length - 1) {
    bad = null;
    selected = -1;
    ran = false;
    clearHint();
    draw();
    showCard(touched);
    if (fails >= 2) tips(3);
    else ctx.tell(program.length ? 'Press Play to try it.' : box.length ? 'Now use your box in the plan.' : goal, { say: false });
  }

  function change(next, touched, inside = box) {
    history.push([program, box]);
    program = next;
    box = inside;
    refresh(into === 'plan' ? touched : undefined);
  }

  function clearHint() {
    for (const c of ['cr-hint', 'cr-dim', 'cr-point-at', 'cr-end']) {
      for (const el of root.querySelectorAll(`.${c}`)) el.classList.remove(c);
    }
  }

  function add(c) {
    if (into === 'box' && isBox(c)) {
      // the box is finished: carry on in the plan
      into = 'plan'; selected = -1;
    }
    const now = list(into);
    const i = selected >= 0 ? selected : now.length;
    if (i >= room(into)) {
      // a full box hands the next arrow to the plan
      if (into === 'box' && program.length < slots) { into = 'plan'; return add(c); }
      nudge(scope, lineOf(into), 'try-again'); audio.soft();
      ctx.tell('The plan is full. Tap a card to change it.');
      return;
    }
    const next = [...now];
    next[i] = c;
    audio.note((i + 1) % 5, 0.16);
    change(into === 'plan' ? next : program, i, into === 'box' ? next : box);
  }

  // 1 points, 2 fades the rest and marks where the good part of the plan ends, 3 shows the tap.
  function tips(level) {
    if (busy || won) return;
    clearHint();
    const { kind, at: n, card, where = 'plan' } = advise(puzzle, program, ran, box);
    const arrow = card && cards[deck.indexOf(card)];
    // first the right list, then the arrow
    if (kit && where !== into && (kind === 'plan' || kind === 'next')) {
      const to = tabs[where];
      if (level === 1) nudge(scope, to, 'cr-point-at', 1000);
      else to.classList.add('cr-hint');
      ctx.tell(where === 'box' ? 'Tap the box, then fill it.' : 'Tap the crab, then plan the way.');
      return level === 1 ? to : { el: to, answer: true };
    }
    if (where === 'plan' && (kind === 'fix' || kind === 'next')) showCard(n);
    const row = lineOf(where).children;
    const slot = row[Math.min(n, row.length - 1)];
    const wrong = slot?.firstChild;
    const picked = selected === n && into === where && arrow;
    const target = kind === 'run' || kind === 'play' ? playBtn : kind === 'fix' && !picked ? slot : arrow;
    const name = where === 'box' ? 'box card' : 'card';
    if (level === 1) {
      // Step 1 shows the tapping gesture; it names the fix only when there is nothing else to tap.
      const gesture = kind === 'plan' || kind === 'next' ? cards : [target];
      for (const el of gesture) nudge(scope, el, 'cr-point-at', 1000);
      ctx.tell(kind === 'plan' ? 'Plan first. Find home, then tap arrows.'
        : kind === 'run' ? 'Try your plan. Press Play and watch.'
          : kind === 'fix' ? `Watch ${name} ${n + 1}. It goes wrong there.`
            : kind === 'next' ? 'Where does your plan end? Add more.' : 'Your plan is ready. Press Play!');
      return kind === 'fix' ? { el: target, answer: true } : gesture[0];
    }
    if (kind === 'run' || kind === 'play') {
      target.classList.add('cr-hint');
      ctx.tell(level === 2 ? 'Run it to find out.' : 'Press Play!');
      return target;
    }
    // where the good cards leave the crab
    if (where === 'plan') {
      const end = program.slice(0, n).reduce((s, c) => act(puzzle, s, c, box), begin(puzzle));
      board.children[end.pos].classList.add('cr-end');
    }
    if (level === 2) {
      for (const el of cards) if (el !== arrow) el.classList.add('cr-dim');
      [...row].forEach((li, i) => { if (kind === 'fix' && i !== n) li.classList.add('cr-dim'); });
      if (kind === 'fix' && wrong) slot.classList.add('cr-hint');
      ctx.tell(kind === 'fix' ? `Cards before ${n + 1} are good. Fix ${name} ${n + 1}.`
        : where === 'box' ? 'What comes next in the box?' : 'Look at the ring. What comes next?');
      return { el: kind === 'fix' ? slot : arrow, answer: true };
    }
    target.classList.add('cr-hint');
    ctx.tell(target === slot ? (card ? `Tap ${name} ${n + 1} to change it.` : `Tap ${name} ${n + 1} twice to take it out.`) : `Now tap ${word(puzzle, card)}.`);
    return { el: target, answer: true };
  }

  function lock(on) {
    busy = on;
    root.classList.toggle('running', on);
    for (const b of panel.querySelectorAll('button')) b.setAttribute('aria-disabled', String(on));
    paint();
  }

  const pause = ms => new Promise(done => scope.after(ms, done));
  // The run is always watched to the end; a tap meanwhile only wiggles.
  scope.on(root, 'click', e => {
    if (!busy || won) return;
    e.stopPropagation();
    wiggle(e.target.closest('button') ?? board);
  }, true);

  async function play() {
    if (!program.length) {
      cards.forEach(c => nudge(scope, c, 'cr-point-at', 1000));
      if (box.length) { into = 'plan'; selected = -1; draw(); }
      ctx.tell(box.length ? 'Now use your box in the plan.' : 'Tap an arrow first. Then press Play.');
      return;
    }
    const run = simulate(puzzle, program, box);
    ctx.guide(null);
    bad = null; selected = -1; ran = true; clearHint(); draw(); lock(true);
    ctx.tell('Off we go! Tap to go faster.', { say: false });
    let had = begin(puzzle).shell;
    for (let i = 0; i < run.trace.length; i++) {
      const state = run.trace[i];
      const { card: k, inner } = run.spots[i];
      showCard(k);
      const lit = [line.children[k], ...(inner < 0 ? [] : [boxLine.children[inner]])];
      lit.forEach(el => el.classList.add('cr-now'));
      show(state);
      if (state.bump) {
        // Feel for the rock: a short way toward it and back.
        crab.style.setProperty('--bx', STEP[state.dir][0]);
        crab.style.setProperty('--by', STEP[state.dir][1]);
        nudge(scope, crab, 'cr-bump', 600);
      }
      else audio.note(i % 5, 0.15);
      if (state.shell && !had) { had = true; ctx.good(crab); }
      await pause(360);
      lit.forEach(el => el.classList.remove('cr-now'));
    }
    if (run.ok) return finish();
    fails++;
    // once helping, blame the same card the help will name
    const helpNext = fails >= 2;
    const tip = hint(puzzle, program, box);
    bad = helpNext || tip.where === 'box' ? { area: tip.where ?? 'plan', i: tip.at } : { area: 'plan', i: run.failAt };
    draw();
    if (bad.area === 'plan') showCard(bad.i);
    ctx.slip(lineOf(bad.area).children[Math.min(bad.i, room(bad.area) - 1)]);
    const missedShell = !had && run.trace.at(-1)?.pos === puzzle.home;
    const at = `${bad.area === 'box' ? 'box card' : 'card'} ${bad.i + 1}`;
    ctx.tell(run.reason === 'bump' ? (helpNext ? 'Bonk!' : `Bonk! Look at ${at}.`)
      : missedShell ? 'Get the shell first, then go home.'
        : bad.area === 'plan' && bad.i === program.length ? 'Good start! Add more cards.' : helpNext ? 'Not home yet.' : `Not home yet. Look at ${at}.`);
    await pause(900);
    show(begin(puzzle));
    lock(false);
    ctx.guide(tips);
    if (helpNext) tips(3);
  }

  function finish() {
    won = true;
    const focused = document.activeElement;
    if (!focused || focused === document.body) playBtn.focus({ preventScroll: true });
    crab.classList.add('cr-dance');
    root.classList.add('cr-arrived');
    ctx.good(crab);
    ctx.tell('Hooray! The crab is home.');
    scope.after(900, () => ctx.win(crab));
  }

  // Choose card size, pages and board cell so board and controls sit together and fit.
  function layout() {
    const W = root.clientWidth, H = root.clientHeight;
    if (!W || !H) return;
    // side by side when the stage is wide, or too short to stack (phone on its side)
    const wide = W > H * 1.25 || (H < 440 && W >= 380);
    const tight = wide && W < 560;
    const big = W >= 700 && H >= 520;
    const card = big ? (ctx.baby ? 72 : 64) : H < 480 || W < 360 || tight ? 44 : 48;
    let per = kit ? (tight ? 4 : slots) : wide ? (tight ? 4 : 5) : Math.min(6, Math.floor((W - 4) / (card + 4)));
    const most = wide ? Math.max(1, Math.floor((H - card - 80) / (card + 4))) : H < 500 ? 1 : H < 640 ? 2 : 3;
    if (!kit && slots > per * most) per = Math.min(per, Math.floor((W - 100) / (card + 4)));
    per = Math.max(2, per);
    // A short phone on its side: a narrower plan leaves the sand the room.
    if (tight && !kit && slots <= 12 && H >= 300) per = 3;
    // A boxed plan has no page buttons, so all its cards must show.
    const lines = kit ? Math.ceil(slots / per) : Math.min(most, Math.ceil(slots / per));
    size = per * lines;
    root.classList.toggle('short', H < 520);
    root.classList.toggle('wide', wide);
    root.classList.toggle('tight', tight);
    root.classList.toggle('big', big);
    root.style.setProperty('--card', `${card}px`);
    root.style.setProperty('--per', per);
    root.style.setProperty('--lines', lines);
    showCard(into === 'plan' && selected >= 0 ? selected : program.length - 1);
    const gap = wide ? (tight ? 8 : 24) : 8;
    const availW = wide ? W - panel.offsetWidth - gap : W;
    const availH = wide ? H : H - panel.offsetHeight - gap;
    const cell = Math.min(140, Math.floor((availW - 4 * (cols - 1)) / cols), Math.floor((availH - 4 * (rows - 1)) / rows));
    board.style.setProperty('--cell', `${Math.max(24, cell)}px`);
  }
  const ro = new ResizeObserver(layout);
  ro.observe(root);
  scope.add(() => ro.disconnect());
  show(begin(puzzle));
  describe();
  draw();
  layout();
  ctx.tell(goalLine(puzzle, true));
  // A boxed board on a small phone needs the picture card's room for Play; those levels are for readers.
  if (!kit || !globalThis.matchMedia?.('(max-width: 480px) and (max-height: 600px)').matches) ctx.goal?.(puzzle.shell == null ? ['crab', 'house'] : ['crab', 'shell', 'house']);
  ctx.guide(tips);
}

export default {
  id: 'crab',
  top: 16,
  title: 'Crab Code',
  place: 'Crab Cove',
  skill: 'First coding: plan a whole list of steps before running it, then find and fix the wrong one. Later the crab turns, repeats a box of steps, and uses a move the child makes up.',
  tip: 'Play robot: your child gives you steps and turns to walk you to the fridge, and you do exactly what they say.',
  make,
  verify,
  mount,
};
