import { h, pic, button, nudge } from '../engine/dom.js';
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

// What a child should do next: plan, run it and watch, then mend the first wrong card.
// `ran` is true when this very plan has already been tried.
export function advise(puzzle, program, ran) {
  const { at: n, card } = hint(puzzle, program);
  const kind = !program.length ? 'plan' : n < program.length ? (ran ? 'fix' : 'run') : card ? 'next' : 'play';
  return { kind, at: n, card };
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
  const act = (cls, label, fn, ...kids) => button(scope, { class: cls, 'aria-label': label }, el => { if (busy || won) return wiggle(el); fn(el); }, ...kids);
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
  const turnPage = d => () => { audio.tap(); page += d; paint(); };
  const prevBtn = act('icon-btn cr-page', 'Earlier cards', turnPage(-1), pic('left'));
  const nextBtn = act('icon-btn cr-page', 'Later cards', turnPage(1), pic('right'));
  const panel = h('div', { class: 'cr-panel' }, h('div', { class: 'cr-line' }, prevBtn, line, nextBtn),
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
    paint();
    if (held >= 0) focusCard(held);
  }

  function focusCard(i) {
    const k = Math.min(i, program.length - 1);
    if (k < 0) return cards[0].focus();
    showCard(k);
    line.children[k].firstChild.focus();
  }

  // First tap picks a card to change, a second tap takes it out.
  function tapCard(i) {
    audio.tap();
    if (selected === i) {
      change(program.filter((_, k) => k !== i), i);
      return focusCard(i);
    }
    selected = i;
    clearHint();
    draw();
    focusCard(i);
    if (fails >= 2 && hint(puzzle, program).at === i) tips(3);
    else ctx.tell('Pick a new arrow, or tap it again to remove.');
  }

  // Redraw, and replace whatever Pim last said about the old plan.
  function refresh(touched = program.length - 1) {
    bad = -1;
    selected = -1;
    ran = false;
    clearHint();
    draw();
    showCard(touched);
    if (fails >= 2) tips(3);
    else ctx.tell(program.length ? 'Press Play to try it.' : goal, { say: false });
  }

  function change(next, touched) {
    history.push(program);
    program = next;
    refresh(touched);
  }

  function clearHint() {
    for (const c of ['cr-hint', 'cr-dim', 'cr-point-at', 'cr-end']) {
      for (const el of root.querySelectorAll(`.${c}`)) el.classList.remove(c);
    }
  }

  function add(c) {
    const i = selected >= 0 ? selected : program.length;
    if (i >= slots) {
      nudge(scope, line, 'try-again'); audio.soft();
      ctx.tell('The plan is full. Tap a card to change it.');
      return;
    }
    const next = [...program];
    next[i] = c;
    audio.note((i + 1) % 5, 0.16);
    change(next, i);
  }

  // 1 points, 2 fades the rest and marks where the good part of the plan ends, 3 shows the tap.
  function tips(level) {
    if (busy || won) return;
    clearHint();
    const { kind, at: n, card } = advise(puzzle, program, ran);
    const arrow = card && cards[commands(puzzle).indexOf(card)];
    if (kind === 'fix' || kind === 'next') showCard(n);
    const slot = line.children[Math.min(n, slots - 1)];
    const wrong = slot?.firstChild;
    const target = kind === 'run' || kind === 'play' ? playBtn : kind === 'fix' && selected !== n ? slot : arrow;
    if (level === 1) {
      // Step 1 shows the tapping gesture; it names the fix only when there is nothing else to tap.
      const gesture = kind === 'plan' || kind === 'next' ? cards : [target];
      for (const el of gesture) nudge(scope, el, 'cr-point-at', 1000);
      ctx.tell(kind === 'plan' ? 'Plan first. Find home, then tap arrows.'
        : kind === 'run' ? 'Try your plan. Press Play and watch.'
          : kind === 'fix' ? `Watch card ${n + 1}. It goes wrong there.`
            : kind === 'next' ? 'Where does your plan end? Add more.' : 'Your plan is ready. Press Play!');
      return kind === 'fix' ? { el: target, answer: true } : gesture[0];
    }
    if (kind === 'run' || kind === 'play') {
      target.classList.add('cr-hint');
      ctx.tell(level === 2 ? 'Run it to find out.' : 'Press Play!');
      return target;
    }
    // where the good cards leave the crab
    const end = program.slice(0, n).reduce((s, c) => step(puzzle, s, c), begin(puzzle));
    board.children[end.pos].classList.add('cr-end');
    if (level === 2) {
      for (const el of cards) if (el !== arrow) el.classList.add('cr-dim');
      [...line.children].forEach((li, i) => { if (kind === 'fix' && i !== n) li.classList.add('cr-dim'); });
      if (kind === 'fix' && wrong) slot.classList.add('cr-hint');
      ctx.tell(kind === 'fix' ? `Cards before ${n + 1} are good. Fix card ${n + 1}.` : 'Look at the ring. What comes next?');
      return { el: kind === 'fix' ? slot : arrow, answer: true };
    }
    target.classList.add('cr-hint');
    ctx.tell(target === slot ? `Tap card ${n + 1} to change it.` : `Now tap ${word(puzzle, card)}.`);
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
      ctx.tell('Tap an arrow first. Then press Play.');
      return;
    }
    const run = simulate(puzzle, program);
    ctx.guide(null);
    bad = -1; selected = -1; ran = true; clearHint(); draw(); lock(true);
    ctx.tell('Off we go! Tap to go faster.', { say: false });
    let had = begin(puzzle).shell;
    for (let i = 0; i < run.trace.length; i++) {
      const state = run.trace[i];
      const card = line.children[i];
      showCard(i);
      card.classList.add('cr-now');
      show(state);
      if (state.bump) nudge(scope, crab, 'try-again');
      else audio.note(i % 5, 0.15);
      if (state.shell && !had) { had = true; ctx.good(crab); }
      await pause(360);
      card.classList.remove('cr-now');
    }
    if (run.ok) return finish();
    fails++;
    // once helping, blame the same card the help will name
    const helpNext = fails >= 2;
    bad = helpNext ? hint(puzzle, program).at : run.failAt;
    draw();
    showCard(bad);
    ctx.slip(line.children[Math.min(bad, slots - 1)]);
    const missedShell = !had && run.trace.at(-1).pos === puzzle.home;
    ctx.tell(run.reason === 'bump' ? (helpNext ? 'Bonk!' : `Bonk! Look at card ${bad + 1}.`)
      : missedShell ? 'Get the shell first, then go home.'
        : bad === program.length ? 'Good start! Add more cards.' : helpNext ? 'Not home yet.' : `Not home yet. Look at card ${bad + 1}.`);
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
    let per = wide ? (tight ? 4 : 5) : Math.min(6, Math.floor((W - 4) / (card + 4)));
    const most = wide ? Math.max(1, Math.floor((H - card - 80) / (card + 4))) : H < 500 ? 1 : H < 640 ? 2 : 3;
    if (slots > per * most) per = Math.min(per, Math.floor((W - 100) / (card + 4)));
    per = Math.max(2, per);
    const lines = Math.min(most, Math.ceil(slots / per));
    size = per * lines;
    root.classList.toggle('wide', wide);
    root.classList.toggle('tight', tight);
    root.classList.toggle('big', big);
    root.style.setProperty('--card', `${card}px`);
    root.style.setProperty('--per', per);
    root.style.setProperty('--lines', lines);
    showCard(selected >= 0 ? selected : program.length - 1);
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
  ctx.tell(turns ? `${goal} The point shows the way it faces.` : ctx.first ? `${goal} Tap arrows, then Play.` : goal);
  ctx.guide(tips);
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
