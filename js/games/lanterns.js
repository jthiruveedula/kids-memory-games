// Glow Beetles.  Skill: ruling places out, then saying why only one is left.
// One beetle in every row, column and patch, and no two touch, even at a corner. Level 0 keeps only the patches.
import { h, draw, button } from '../engine/dom.js';
import { one, sample } from '../engine/random.js';
import { art as frame, point, unpoint, fresh } from '../pals.js';

// [board, beetles already there]
const TABLE = [[3, 0], [4, 2], [4, 1], [4, 1], [5, 2], [5, 1], [5, 0], [6, 1], [6, 1], [6, 1],
  [6, 0], [6, 0], [6, 0], [6, 0], [6, 0], [6, 0], [6, 0]];
const RANK = 'SLPT'; // one space left, one line locked, several locked together, try it
const NEEDS = {
  4: g => RANK.indexOf(g.max) <= 1, 5: g => RANK.indexOf(g.max) <= 1, 6: g => RANK.indexOf(g.max) <= 1,
  7: g => g.max === 'S', 8: g => g.max === 'L', 9: g => g.max === 'L', 10: g => g.max === 'S',
  11: g => g.max === 'L' && g.locks === 1, 12: g => g.max === 'L' && g.locks === 2,
  13: g => (g.max === 'L' || g.max === 'P') && g.locks >= 3,
  14: g => g.max === 'T' && g.tries === 1, 15: g => g.max === 'T' && g.tries === 2, 16: g => g.max === 'T' && g.tries >= 3,
};
// Level 0 has no line or touch rule; no board that small could keep them.
const ruled = n => n > 3;
const span = n => Array.from({ length: n }, (_, i) => i);

const found = new Map();
// Every way to stand one beetle per row and column with neighbouring rows two or more columns apart.
function perms(n) {
  if (!found.has(n)) {
    const all = [];
    const grow = cols => {
      if (cols.length === n) return all.push(cols);
      for (let x = 0; x < n; x++) {
        if (!cols.includes(x) && (!cols.length || Math.abs(x - cols.at(-1)) > 1)) grow([...cols, x]);
      }
    };
    grow([]);
    found.set(n, all);
  }
  return found.get(n);
}

export function solutions(n, patch, given = [], limit = 2) {
  const out = [];
  for (const cols of perms(n)) {
    const cells = cols.map((x, y) => y * n + x);
    if (given.every(g => cells.includes(g)) && new Set(cells.map(c => patch[c])).size === n) out.push(cells);
    if (out.length >= limit) break;
  }
  return out;
}

const near = (n, c) => {
  const x = c % n, y = Math.floor(c / n);
  return [x > 0 && c - 1, x < n - 1 && c + 1, y > 0 && c - n, y < n - 1 && c + n].filter(d => d !== false);
};
// Why two beetles cannot both stay, or null.
function clash(n, patch, a, b) {
  if (ruled(n)) {
    const dx = Math.abs(a % n - b % n), dy = Math.abs(Math.floor(a / n) - Math.floor(b / n));
    if (!dy) return 'row';
    if (!dx) return 'column';
    if (patch[a] === patch[b]) return 'patch';
    return dx === 1 && dy === 1 ? 'corner' : null;
  }
  return patch[a] === patch[b] ? 'patch' : null;
}

// ---- reasoning, the way a child would do it ----
function board(n, patch) {
  const cells = span(n * n);
  const units = [
    ...span(n).map(i => ({ kind: 'patch', cells: cells.filter(c => patch[c] === i) })),
    ...span(n).map(i => ({ kind: 'row', cells: cells.filter(c => Math.floor(c / n) === i) })),
    ...span(n).map(i => ({ kind: 'column', cells: cells.filter(c => c % n === i) })),
  ];
  const kills = cells.map(a => cells.map(b => a !== b && clash(n, patch, a, b) !== null));
  return { n, patch, units, kills, open: new Uint8Array(n * n).fill(1), placed: new Set() };
}
function apply(b, step) {
  if (step.type !== 'S') { for (const c of step.cells) b.open[c] = 0; return; }
  b.placed.add(step.cell);
  b.kills[step.cell].forEach((dead, c) => { if (dead) b.open[c] = 0; });
}
function choose(list, k) {
  if (!k) return [[]];
  return list.flatMap((first, i) => choose(list.slice(i + 1), k - 1).map(rest => [first, ...rest]));
}

// The easiest thing that can be worked out from here. `keep` is the part of the board the reason talks about.
function findStep(b) {
  const { n, patch, units, kills, open, placed } = b;
  const waiting = units.filter(u => !u.cells.some(c => placed.has(c))).map(u => ({ ...u, live: u.cells.filter(c => open[c]) }));
  for (const u of waiting) {
    if (u.live.length === 1) return { type: 'S', cell: u.live[0], cells: u.live, keep: u.cells, say: `This ${u.kind} has one space left.` };
  }
  const lineOf = { row: c => Math.floor(c / n), column: c => c % n };
  const patches = waiting.filter(u => u.kind === 'patch');
  const lock = (type, from, into, say) => {
    const cells = into.filter(c => open[c] && !from.includes(c));
    return cells.length ? { type, cell: cells[0], cells, keep: [...new Set([...from, ...into])], say } : null;
  };
  for (const u of patches) {
    for (const [kind, of] of Object.entries(lineOf)) {
      const line = of(u.live[0]);
      if (!u.live.every(c => of(c) === line)) continue;
      const step = lock('L', u.cells, units.find(v => v.kind === kind && of(v.cells[0]) === line).cells,
        `This patch only fits this ${kind}. Put pebbles on the rest.`);
      if (step) return step;
    }
  }
  for (const u of waiting.filter(w => w.kind !== 'patch')) {
    const id = patch[u.live[0]];
    if (!u.live.every(c => patch[c] === id)) continue;
    const step = lock('L', u.cells, units[id].cells, `This ${u.kind} only fits this patch.`);
    if (step) return step;
  }
  for (const k of [2, 3]) {
    for (const group of choose(patches, k)) {
      for (const [kind, of] of Object.entries(lineOf)) {
        const lines = new Set(group.flatMap(u => u.live.map(of)));
        if (lines.size !== k) continue;
        const step = lock('P', group.flatMap(u => u.cells), span(n * n).filter(c => lines.has(of(c))),
          `These patches fill these ${kind}s between them.`);
        if (step) return step;
      }
    }
  }
  for (let c = 0; c < n * n; c++) {
    if (!open[c] || placed.has(c)) continue;
    const u = waiting.find(w => !w.cells.includes(c) && w.live.every(d => kills[c][d]));
    if (u) return { type: 'T', cell: c, cells: [c], keep: [c, ...u.cells], say: `A beetle here would leave a ${u.kind} no room.` };
  }
  return null;
}

function start(puzzle, beetles = []) {
  const b = board(puzzle.n, puzzle.patch);
  for (const c of new Set([...puzzle.given, ...beetles])) apply(b, { type: 'S', cell: c });
  return b;
}

// How hard a board is: the hardest kind of step, and how often the harder ones are needed. Null if it gets stuck.
export function grade(puzzle) {
  const b = start(puzzle);
  let max = 0, locks = 0, tries = 0;
  while (b.placed.size < puzzle.n) {
    const step = findStep(b);
    if (!step) return null;
    max = Math.max(max, RANK.indexOf(step.type));
    if (step.type === 'L' || step.type === 'P') locks++;
    if (step.type === 'T') tries++;
    apply(b, step);
  }
  return { max: RANK[max], locks, tries };
}

// The next thing to show a child: a beetle to lift ('bad'), a space to fill ('S') or a space to mark.
// Marks already made are not asked for again.
export function nextStep(puzzle, beetles = [], pebbles = []) {
  const { n, patch, given } = puzzle;
  const marked = new Set(pebbles);
  if (ruled(n)) {
    const answer = solutions(n, patch, given, 1)[0];
    const bad = beetles.find(c => !answer.includes(c));
    if (bad != null) return { type: 'bad', cell: bad, cells: [bad], keep: [bad], say: 'With this one here, the garden cannot fill.' };
  }
  const b = start(puzzle, beetles);
  while (b.placed.size < n) {
    if (!ruled(n)) {
      const keep = b.units.find(u => u.kind === 'patch' && !u.cells.some(c => b.placed.has(c))).cells;
      const cell = keep.find(c => !marked.has(c)) ?? keep[0];
      return { type: 'S', cell, cells: [cell], keep, say: 'This patch needs a beetle.' };
    }
    const step = findStep(b);
    if (!step || step.type === 'S') return step;
    const rest = step.cells.filter(c => !marked.has(c));
    if (rest.length) return { ...step, cell: rest[0], cells: rest };
    apply(b, step);
  }
  return null;
}

// ---- making ----
function grow(rng, n, seeds) {
  const patch = Array(n * n).fill(-1);
  seeds.forEach((c, i) => { patch[c] = i; });
  // Some patches grow faster than others, so sizes differ and there is something to reason from.
  const weight = seeds.map(() => rng() ** 2 + 0.1);
  for (let left = n * n - seeds.length; left > 0; left--) {
    const edge = seeds.map(() => []);
    patch.forEach((p, c) => { if (p >= 0) for (const d of near(n, c)) if (patch[d] < 0) edge[p].push(d); });
    let pick = rng() * weight.reduce((sum, w, i) => sum + (edge[i].length ? w : 0), 0);
    const i = weight.findIndex((w, j) => edge[j].length && (pick -= w) < 0);
    const p = i < 0 ? edge.findIndex(e => e.length) : i;
    patch[one(rng, edge[p])] = p;
  }
  const names = [...new Set(patch)];
  return patch.map(p => names.indexOf(p));
}

function compose(level, rng) {
  const [n, count] = TABLE[level];
  for (let tries = 0; tries < 5000; tries++) {
    if (!ruled(n)) {
      const patch = grow(rng, n, sample(rng, span(n * n), n));
      if (span(n).every(i => patch.filter(p => p === i).length > 1)) return { n, patch, given: [] };
      continue;
    }
    const answer = one(rng, perms(n)).map((x, y) => y * n + x);
    const patch = grow(rng, n, answer);
    const puzzle = { n, patch, given: sample(rng, answer, count).sort((a, b) => a - b) };
    if (solutions(n, patch, puzzle.given).length !== 1) continue;
    const g = grade(puzzle);
    if (g && (NEEDS[level]?.(g) ?? true)) return puzzle;
  }
  throw new Error(`lanterns: no garden for level ${level}`);
}

function joined(n, patch, id) {
  const all = span(n * n).filter(c => patch[c] === id);
  const seen = new Set(all.slice(0, 1));
  for (const c of seen) for (const d of near(n, c)) if (patch[d] === id) seen.add(d);
  return all.length > 0 && seen.size === all.length;
}

// ---- drawing ----
const BEETLE = '<circle class="f-sun glow" cx="50" cy="52" r="44"/>'
  + '<path class="s-ink legs" d="M44 20 34 9M56 20 66 9M32 46 18 40M31 60H15M34 73 22 84M68 46 82 40M69 60H85M66 73 78 84" fill="none" stroke-width="4" stroke-linecap="round"/>'
  + '<ellipse class="f-navy" cx="50" cy="59" rx="22" ry="27"/><circle class="f-ink" cx="50" cy="27" r="12"/>'
  + '<rect class="f-foam" x="48" y="40" width="4" height="44" rx="2"/>';
const PEBBLE = '<ellipse class="f-stone s-ink" cx="50" cy="56" rx="21" ry="15" stroke-width="5"/>';
const NAMES = ['plain', 'dotted', 'rising stripe', 'falling stripe', 'flat stripe', 'checked'];
const SAID = {
  row: 'Two beetles in one row.', column: 'Two beetles in one column.', patch: 'Two beetles in one patch.',
  corner: 'Beetles need a gap, even at corners.',
};

export default {
  id: 'lanterns',
  title: 'Glow Beetles',
  family: 'wild',
  voice: 'maths',
  top: 16,
  place: 'Night Garden',
  free: false,
  backdrop: false,
  close: 'The whole garden is glowing.',
  ask: 'How did you know where one went?',
  skill: 'Rules places out and explains why one is left. Later boards need several reasons in a row.',
  tip: 'Draw a grid of four by four on paper, colour four patches and use buttons as beetles.',
  art: () => frame([[6, 6, 'f-sky'], [50, 6, 'f-sand'], [6, 50, 'f-leaf'], [50, 50, 'f-pink']]
    .map(([x, y, c]) => `<rect x="${x}" y="${y}" width="44" height="44" class="${c} s-ink" stroke-width="4"/>`).join('')
    + `<g transform="translate(20 18) scale(0.6)">${BEETLE}</g>`, 100, 100),

  make(level, rng) {
    return fresh(`lanterns${level}`, () => compose(level, rng));
  },

  verify(puzzle, level) {
    const fail = why => { throw new Error(`lanterns: ${why}`); };
    const { n, patch, given } = puzzle;
    const [size, count] = TABLE[level] ?? fail('no such level');
    if (n !== size) fail('wrong board size');
    if (patch.length !== n * n || !patch.every(p => Number.isInteger(p) && p >= 0 && p < n)) fail('bad patch list');
    if (!span(n).every(i => joined(n, patch, i))) fail('a patch is missing or in pieces');
    if (given.length !== count || new Set(given).size !== count || !given.every(c => Number.isInteger(c) && c >= 0 && c < n * n)) fail('bad givens');
    if (!ruled(n)) {
      if (!span(n).every(i => patch.filter(p => p === i).length > 1)) fail('a patch is too small');
      return true;
    }
    if (solutions(n, patch, given).length !== 1) fail('there is not exactly one answer');
    const g = grade(puzzle);
    if (!g || !(NEEDS[level]?.(g) ?? true)) fail('the reasoning does not fit the level');
    return true;
  },

  mount(ctx, puzzle) {
    const { scope, audio, level } = ctx;
    const { n, patch, given } = puzzle;
    const EMPTY = 0, BEETLED = 1, MARKED = 2;
    const fixed = new Set(given);
    const state = span(n * n).map(c => (fixed.has(c) ? BEETLED : EMPTY));
    const drawn = [], history = [];
    let marking = false, done = false, more = null;

    const beetles = () => span(n * n).filter(c => state[c] === BEETLED);
    const pebbles = () => span(n * n).filter(c => state[c] === MARKED);
    const clashes = c => beetles().filter(d => d !== c && clash(n, patch, c, d));

    const cells = span(n * n).map(c => {
      const x = c % n, y = Math.floor(c / n);
      const wall = (other, side) => (other != null && patch[other] !== patch[c] ? ` wall-${side}` : '');
      return button(scope, {
        class: `cell p${patch[c]}${x === n - 1 ? ' last-col' : wall(c + 1, 'r')}${y === n - 1 ? ' last-row' : wall(c + n, 'b')}${fixed.has(c) ? ' given' : ''}`,
        tabindex: c ? '-1' : '0',
        'aria-disabled': fixed.has(c) ? 'true' : null,
      }, () => tap(c));
    });
    const grid = h('div', { class: 'board', role: 'group', 'aria-label': 'Garden', style: { '--n': n } }, cells);

    const tool = (cls, name, fn, extra = {}) => button(scope, { class: `btn quiet ${cls}`, ...extra }, fn, name);
    const pebble = tool('pebble', 'Pebble', () => mode(), { 'aria-pressed': 'false' });
    const undo = tool('undo', 'Undo', () => back());
    const again = tool('again', 'Again', () => reset(), { 'aria-label': 'Start again' });
    const root = h('div', { class: 'g g-lanterns' }, h('div', { class: 'field' }, grid),
      h('div', { class: 'tools' }, pebble, undo, again));
    ctx.stage.append(root);

    function render() {
      const all = beetles();
      // The garden grows brighter with each beetle that can stay where it is.
      root.style.setProperty('--lit', all.filter(c => !clashes(c).length).length / n);
      cells.forEach((el, c) => {
        const what = state[c], broken = what === BEETLED && all.some(d => d !== c && clash(n, patch, c, d));
        if (drawn[c] !== what) {
          drawn[c] = what;
          el.replaceChildren(...(what === EMPTY ? [] : [draw(`<svg class="art" viewBox="0 0 100 100">${what === BEETLED ? BEETLE : PEBBLE}</svg>`, what === BEETLED ? 'beetle' : 'stone')]));
        }
        el.classList.toggle('lit', what === BEETLED);
        el.classList.toggle('broken', broken);
        const holds = what === BEETLED ? (fixed.has(c) ? 'fixed beetle' : 'beetle') : what === MARKED ? 'pebble' : 'empty';
        el.setAttribute('aria-label', `Row ${Math.floor(c / n) + 1}, column ${c % n + 1}, ${NAMES[patch[c]]} patch, ${holds}${broken ? ', too close' : ''}`);
      });
    }

    function mode() {
      if (done) { ctx.busy(pebble); return; }
      marking = !marking;
      pebble.setAttribute('aria-pressed', String(marking));
      audio.tap();
      complaint = false;
      ctx.tell(marking ? 'Pebbles mark places with no beetle.' : rule);
    }
    const rule = ruled(n) ? 'One beetle per row, column, patch. No touching.' : 'Tap each patch. Give it a beetle.';
    let complaint = false;
    function back() {
      const last = done ? null : history.pop();
      if (!last) { ctx.busy(undo); return; }
      for (const [c, from] of last) state[c] = from;
      audio.tap();
      moved();
    }
    // Clearing the garden is one step, so Undo brings it all back.
    function reset() {
      const cleared = span(n * n).filter(c => !fixed.has(c) && state[c] !== EMPTY).map(c => [c, state[c]]);
      if (done || !cleared.length) { ctx.busy(again); return; }
      history.push(cleared);
      for (const [c] of cleared) state[c] = EMPTY;
      audio.tap();
      moved();
    }
    function set(c, to) {
      history.push([[c, state[c]]]);
      state[c] = to;
    }

    function tap(c) {
      const el = cells[c];
      rove(c);
      if (done || fixed.has(c) || (marking && state[c] === BEETLED)) { ctx.busy(el); return; }
      if (marking || state[c] === BEETLED) {
        set(c, marking && state[c] !== MARKED ? MARKED : EMPTY);
        audio.tap();
        moved();
        return;
      }
      // The youngest have one beetle for each patch, and nothing to get wrong.
      if (!ruled(n) && clashes(c).length) { ctx.busy(el); return; }
      place(c);
    }

    function place(c) {
      set(c, BEETLED);
      const whys = clashes(c).map(d => clash(n, patch, c, d));
      const why = Object.keys(SAID).find(k => whys.includes(k));
      if (why) {
        more?.();
        moved();
        if (level > 0) ctx.slip(cells[c]);
        // A hint may already have taken the beetle away again.
        if (cells[c].classList.contains('broken')) { complaint = true; ctx.tell(SAID[why]); }
        return;
      }
      audio.note(beetles().length, 0.3);
      if (ruled(n)) {
        for (const d of span(n * n)) if (d % n === c % n || Math.floor(d / n) === Math.floor(c / n)) beam(cells[d]);
      }
      moved();
    }
    function beam(el) {
      el.classList.remove('beam');
      void el.offsetWidth;
      el.classList.add('beam');
      scope.after(700, () => el.classList.remove('beam'));
    }

    function moved() {
      unpoint(cells);
      render();
      // A complaint leaves with the beetles it was about.
      if (complaint && !cells.some(el => el.classList.contains('broken'))) { complaint = false; ctx.tell(rule); }
      const all = beetles();
      if (all.length === n && all.every(c => !clashes(c).length)) win();
      else ctx.guide(hint);
    }

    function hint(step) {
      if (done) return null;
      unpoint(cells);
      const next = nextStep(puzzle, beetles(), pebbles());
      if (!next) return null;
      const el = cells[next.cell];
      const keep = new Set(next.keep);
      ctx.tell(next.say);
      if (step > 2) {
        if (next.type === 'bad') { set(next.cell, EMPTY); audio.tap(); moved(); }
        else if (next.type === 'S') place(next.cell);
        else { set(next.cell, MARKED); audio.tap(); moved(); }
      }
      if (!done) point(scope, step, el, cells.filter((_, c) => !keep.has(c)));
      return step > 2 ? { el, answer: true } : el;
    }

    function win() {
      done = true;
      more?.();
      ctx.guide(null);
      const hadFocus = root.contains(document.activeElement);
      for (const el of cells) el.setAttribute('aria-disabled', 'true');
      grid.classList.add('won');
      if (hadFocus) {
        grid.setAttribute('tabindex', '-1');
        grid.focus({ preventScroll: true });
      }
      scope.after(900, () => ctx.win(grid));
    }

    // One cell at a time is in the tab order; arrows walk the garden.
    function rove(c) {
      cells.forEach((el, d) => el.setAttribute('tabindex', d === c ? '0' : '-1'));
    }
    scope.on(document, 'keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      const key = e.key.toLowerCase();
      if (key === 'p') return mode();
      if (key === 'u') return back();
      const c = cells.indexOf(e.target);
      if (c < 0) return;
      const x = c % n, row = c - x;
      const to = {
        arrowleft: x > 0 ? c - 1 : c, arrowright: x < n - 1 ? c + 1 : c,
        arrowup: c >= n ? c - n : c, arrowdown: c < n * n - n ? c + n : c,
        home: row, end: row + n - 1,
      }[key];
      if (to == null) return;
      e.preventDefault();
      rove(to);
      cells[to].focus({ preventScroll: true });
    });

    render();
    ctx.tell(rule);
    ctx.guide(hint);
  },
};
