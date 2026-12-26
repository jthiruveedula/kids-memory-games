import { h, pic, button, nudge, fit } from '../engine/dom.js';
import { at, int, shuffle } from '../engine/random.js';

// size, shortest-program range, rocks, needs shell, uses turns
const LEVELS = [
  [3, 3, 2, 3, 1, false, false],
  [3, 3, 3, 4, 2, false, false],
  [4, 3, 3, 5, 2, false, false],
  [4, 4, 4, 6, 4, false, false],
  [4, 4, 4, 7, 3, true, false],
  [5, 4, 6, 8, 5, true, false],
  [4, 4, 3, 5, 3, true, true],
  [5, 4, 5, 7, 5, true, true],
  [5, 5, 6, 9, 6, true, true],
  [6, 5, 7, 10, 8, true, true],
];
// 0 up, 1 right, 2 down, 3 left
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const ABS = { up: 0, right: 1, down: 2, left: 3 };
export const commands = puzzle => (puzzle.turns ? ['left', 'go', 'right'] : ['left', 'up', 'down', 'right']);
const NAME = { up: 'Up', down: 'Down', left: 'Left', right: 'Right', go: 'Go' };
const word = (puzzle, c) => (puzzle.turns && c !== 'go' ? `Turn ${c}` : NAME[c]);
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

// Breadth-first search: the shortest list of cards that gets home, or null.
export function solve(puzzle, from = begin(puzzle)) {
  const key = s => `${s.pos},${puzzle.turns ? s.dir : 0},${s.shell}`;
  const seen = new Set([key(from)]);
  const queue = [[from, []]];
  for (let i = 0; i < queue.length; i++) {
    const [state, path] = queue[i];
    if (arrived(puzzle, state)) return path;
    for (const cmd of commands(puzzle)) {
      const next = step(puzzle, state, cmd);
      if (next.bump || seen.has(key(next))) continue;
      seen.add(key(next));
      queue.push([next, [...path, cmd]]);
    }
  }
  return null;
}

// Walk a whole program. failAt is the card to blame (program.length = a card is missing).
export function simulate(puzzle, program) {
  const trace = [];
  let state = begin(puzzle);
  for (let i = 0; i < program.length; i++) {
    state = step(puzzle, state, program[i]);
    trace.push(state);
    if (state.bump) return { ok: false, reason: 'bump', failAt: i, trace };
    if (arrived(puzzle, state)) return { ok: true, failAt: -1, trace };
  }
  return { ok: false, reason: 'short', failAt: hint(puzzle, program).at, trace };
}

// How many leading cards are on a shortest way home, and the card that should follow.
export function hint(puzzle, program) {
  let state = begin(puzzle), left = solve(puzzle, state);
  let n = 0;
  for (; n < program.length && left.length; n++) {
    const next = step(puzzle, state, program[n]);
    const rest = next.bump ? null : solve(puzzle, next);
    if (!rest || rest.length !== left.length - 1) break;
    state = next; left = rest;
  }
  return { at: n, card: left[0] };
}

function make(level, rng) {
  const [cols, rows, lo, hi, count, needShell, turns] = at(LEVELS, level);
  for (let tries = 0; tries < 2000; tries++) {
    const cells = shuffle(rng, Array.from({ length: cols * rows }, (_, i) => i));
    const [start, home, third] = cells;
    const shell = needShell ? third : null;
    const rocks = cells.slice(3, 3 + count).sort((a, b) => a - b);
    const puzzle = { cols, rows, turns, start, home, shell, rocks, dir: turns ? int(rng, 0, 3) : 2 };
    const best = solve(puzzle);
    if (!best || best.length < lo || best.length > hi) continue;
    // turn levels must actually need a turn
    if (turns && best.every(c => c === 'go')) continue;
    return { ...puzzle, optimal: best.length, slots: best.length + 3 };
  }
  // Fallback that always fits the level: no rocks, a straight or L-shaped walk.
  const puzzle = turns
    ? { cols, rows, turns, start: 0, home: cols + 2, shell: 2, rocks: [], dir: 1 }
    : { cols, rows, turns, start: 0, home: cols + 2, shell: needShell ? 2 : null, rocks: [], dir: 2 };
  const best = solve(puzzle);
  return { ...puzzle, optimal: best.length, slots: best.length + 3 };
}

function verify(puzzle, level) {
  const [cols, rows, lo, hi, , needShell, turns] = at(LEVELS, level);
  if (puzzle.cols !== cols || puzzle.rows !== rows || puzzle.turns !== turns) throw new Error('wrong board for level');
  const inside = c => Number.isInteger(c) && c >= 0 && c < cols * rows;
  const spots = [puzzle.start, puzzle.home, ...(needShell ? [puzzle.shell] : []), ...puzzle.rocks];
  if (!spots.every(inside)) throw new Error('something is off the board');
  if (new Set(spots).size !== spots.length) throw new Error('things overlap');
  if (!needShell && puzzle.shell !== null) throw new Error('unexpected shell');
  const best = solve(puzzle);
  if (!best) throw new Error('crab cannot get home');
  if (best.length !== puzzle.optimal || puzzle.slots !== best.length + 3) throw new Error('wrong slot count');
  if (best.length < lo || best.length > hi) throw new Error(`path length ${best.length} is wrong for level ${level}`);
  return true;
}

function mount(ctx, puzzle) {
  const { scope, audio } = ctx;
  const { cols, rows, turns, slots } = puzzle;
  let program = [], history = [], busy = false, won = false, fails = 0, bad = -1, selected = -1;

  const place = pos => ({ '--x': pos % cols, '--y': Math.floor(pos / cols) });
  const board = h('div', { class: 'cr-board', role: 'img' });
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
  const act = (cls, label, fn, ...kids) => button(scope, { class: cls, 'aria-label': label }, el => { if (!busy && !won) fn(el); }, ...kids);
  const cards = commands(puzzle).map(c => act(`cr-card cr-add cr-${c}`, `Add ${word(puzzle, c)}`, add.bind(null, c), pic(icon(puzzle, c))));
  const playBtn = act('btn cr-play', 'Play', play, pic('play'), h('span', {}, 'Play'));
  const undoBtn = act('icon-btn cr-undo', 'Undo', () => {
    if (!history.length) return;
    program = history.pop(); audio.tap(); refresh();
  }, pic('undo'));
  const clearBtn = act('icon-btn cr-clear', 'Clear the plan', () => {
    if (!program.length) return;
    change([]); audio.tap();
  }, pic('trash'));
  const panel = h('div', { class: 'cr-panel' }, line,
    h('div', { class: 'cr-palette', role: 'group', 'aria-label': 'Arrow cards' }, cards),
    h('div', { class: 'cr-actions' }, undoBtn, playBtn, clearBtn));
  const root = h('div', { class: 'g g-crab' }, sand, panel);
  ctx.stage.append(root);

  const goal = puzzle.shell == null ? 'Help the crab get home.' : 'Get the shell, then go home.';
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

  function draw() {
    // the cards are rebuilt, so put keyboard focus back where it was
    const held = [...line.children].findIndex(li => li.contains(document.activeElement));
    line.replaceChildren(...Array.from({ length: slots }, (_, i) => {
      const c = program[i];
      if (!c) return h('li', { class: `cr-slot${i === bad ? ' cr-bad' : ''}` }, h('span', { 'aria-hidden': 'true' }, String(i + 1)));
      const on = i === selected;
      const card = act(`cr-card${i === bad ? ' cr-bad' : ''}`,
        `Card ${i + 1}, ${word(puzzle, c)}. ${on ? 'Tap again to remove' : 'Change'}`, () => tapCard(i), pic(icon(puzzle, c)));
      card.setAttribute('aria-pressed', String(on));
      return h('li', { class: 'cr-slot full' }, card);
    }));
    if (held >= 0) focusCard(held);
  }

  const focusCard = i => (line.querySelectorAll('button')[Math.min(i, program.length - 1)] ?? cards[0]).focus();

  // First tap picks a card to change, a second tap takes it out.
  function tapCard(i) {
    audio.tap();
    if (selected === i) {
      change(program.filter((_, k) => k !== i));
      return focusCard(i);
    }
    selected = i;
    clearHint();
    draw();
    focusCard(i);
    if (fails >= 2 && hint(puzzle, program).at === i) helping();
    else ctx.tell('Pick a new arrow, or tap it again to remove.');
  }

  // Redraw, and replace whatever Pim last said about the old plan.
  function refresh() {
    bad = -1;
    selected = -1;
    clearHint();
    draw();
    if (fails >= 2) helping();
    else ctx.tell(program.length ? 'Press Play to try it.' : goal, { say: false });
  }

  function change(next) {
    history.push(program);
    program = next;
    refresh();
  }

  function clearHint() {
    for (const el of root.querySelectorAll('.cr-hint')) el.classList.remove('cr-hint');
  }

  function add(c) {
    const i = selected >= 0 ? selected : program.length;
    if (i >= slots) {
      nudge(scope, line, 'cr-shake', 400); audio.soft();
      ctx.tell('The plan is full. Tap a card to change it.');
      return;
    }
    const next = [...program];
    next[i] = c;
    audio.note((i + 1) % 5, 0.16);
    change(next);
    nudge(scope, line.children[i], 'cr-pop', 300);
  }

  function helping() {
    clearHint();
    const { at: n, card } = hint(puzzle, program);
    if (n < program.length && selected !== n) {
      line.children[n].classList.add('cr-hint');
      ctx.tell(`Tap card ${n + 1} to change it.`);
    } else if (card) {
      cards[commands(puzzle).indexOf(card)].classList.add('cr-hint');
      ctx.tell(n < program.length ? `Now tap ${word(puzzle, card)}.` : `Next, try ${word(puzzle, card)}.`);
    } else {
      playBtn.classList.add('cr-hint');
      ctx.tell('Your plan is ready. Press Play!');
    }
  }

  function lock(on) {
    busy = on;
    root.classList.toggle('running', on);
    for (const b of panel.querySelectorAll('button')) b.setAttribute('aria-disabled', String(on));
  }

  async function play() {
    if (!program.length) {
      cards.forEach(c => nudge(scope, c, 'cr-pop', 300));
      ctx.tell('Tap an arrow first. Then press Play.');
      return;
    }
    const run = simulate(puzzle, program);
    bad = -1; selected = -1; clearHint(); draw(); lock(true);
    ctx.tell('Off we go!', { say: false });
    let had = begin(puzzle).shell;
    for (let i = 0; i < run.trace.length; i++) {
      const state = run.trace[i];
      const card = line.children[i];
      card.classList.add('cr-now');
      await scope.wait(150);
      show(state);
      if (state.bump) {
        crab.style.setProperty('--bx', STEP[state.dir][0]);
        crab.style.setProperty('--by', STEP[state.dir][1]);
        nudge(scope, crab, 'cr-bonk', 450);
      } else audio.note(i % 5, 0.15);
      if (state.shell && !had) { had = true; ctx.good(crab); }
      await scope.wait(430);
      card.classList.remove('cr-now');
    }
    if (run.ok) return finish();
    fails++;
    // once helping, blame the same card the help will name
    const helpNext = fails >= 2;
    bad = helpNext ? hint(puzzle, program).at : run.failAt;
    draw();
    const target = line.children[Math.min(bad, slots - 1)];
    ctx.slip(target);
    const missedShell = !had && run.trace.at(-1).pos === puzzle.home;
    ctx.tell(run.reason === 'bump' ? (helpNext ? 'Bonk!' : `Bonk! Look at card ${bad + 1}.`)
      : missedShell ? 'Get the shell first, then go home.'
        : bad === program.length ? 'Good start! Add more cards.' : helpNext ? 'Not home yet.' : `Not home yet. Look at card ${bad + 1}.`);
    await scope.wait(700);
    show(begin(puzzle));
    await scope.wait(350);
    lock(false);
    if (fails >= 2) helping();
  }

  function finish() {
    won = true;
    const focused = document.activeElement;
    if (!focused || focused === document.body) playBtn.focus({ preventScroll: true });
    crab.classList.add('cr-dance');
    ctx.good(crab);
    ctx.tell('Hooray! The crab is home.');
    scope.after(1100, () => ctx.win(crab));
  }

  fit(scope, sand, { cols, rows, gap: 4, max: 110 });
  const ro = new ResizeObserver(() => {
    const W = root.clientWidth, H = root.clientHeight;
    // side by side when the stage is wide, or too short to stack (phone on its side)
    const wide = W > H * 1.25 || (H < 440 && W >= 380);
    root.classList.toggle('wide', wide);
    root.classList.toggle('tight', wide && W < 560);
  });
  ro.observe(root);
  scope.add(() => ro.disconnect());
  show(begin(puzzle));
  describe();
  draw();
  ctx.tell(turns ? `${goal} The point shows where he faces.` : ctx.first ? `${goal} Tap arrows, then Play.` : goal);
}

export default {
  id: 'crab',
  title: 'Crab Code',
  place: 'Crab Cove',
  skill: 'First coding: plan a whole list of steps before running it, then find and fix the wrong one. Later the crab turns left and right.',
  tip: 'Play robot: your child gives you steps and turns to walk you to the fridge, and you do exactly what they say.',
  make,
  verify,
  mount,
};
