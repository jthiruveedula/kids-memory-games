// The Car Parade. Skill: finding the rule in a line, then using it.
// Core loop: a parade crosses the street with places missing; tap a vehicle below to fill the glowing one.
// Ramp: AB, then ABC/AAB, gaps in the middle, two rules at once, growing and mirrored lines,
// counted loads, turning arrows, and at the top one vehicle in the wrong place.
import { h, draw, button } from '../engine/dom.js';
import { int, shuffle, one } from '../engine/random.js';
import { sendOff, lessMotion } from './jam.js';
import { art as frame, wheelArt, sceneArt, at2, point, unpoint, PALS } from '../pals.js';

const box = (x, y, w, h_, fill, r = 6) => `<rect x="${x}" y="${y}" width="${w}" height="${h_}" rx="${r}" class="${fill} s-ink" stroke-width="3"/>`;
const shape = (d, fill) => `<path d="${d}" class="${fill} s-ink" stroke-width="3" stroke-linejoin="round"/>`;
const pane = (x, y, w, h_) => box(x, y, w, h_, 'f-foam', 3);
const wheel = (x, r = 10) => wheelArt(x, 98 - r, r);

// All face right, on a road at y=98, between y=44 and 98.
const VEHICLES = [
  ['teal car', () => shape('M6 86V72q0-6 8-7l12-2 10-14q3-3 8-3h18q5 0 8 4l10 13 10 2q6 1 6 7v14Z', 'f-teal')
    + shape('M32 63l8-11h11v11ZM57 63V52h6l8 11Z', 'f-foam') + wheel(26) + wheel(76)],
  ['yellow bus', () => box(4, 44, 92, 42, 'f-sun', 10) + [12, 32, 52].map(x => pane(x, 51, 15, 15)).join('') + pane(74, 51, 16, 28)
    + wheel(24) + wheel(68)],
  ['green tractor', () => box(14, 46, 34, 32, 'f-leaf', 5) + pane(20, 52, 22, 15) + box(40, 66, 52, 20, 'f-leaf', 5)
    + box(72, 48, 7, 18, 'f-stone', 2) + wheel(28, 18) + wheel(80, 11)],
  ['red fire engine', () => box(4, 58, 66, 28, 'f-red') + box(68, 50, 28, 36, 'f-red', 8) + pane(74, 56, 17, 13)
    + `<path d="M8 46h56M8 55h56M16 46v9M28 46v9M40 46v9M52 46v9" class="s-ink" fill="none" stroke-width="3" stroke-linecap="round"/>`
    + box(77, 43, 9, 8, 'f-sun', 3) + wheel(22) + wheel(48) + wheel(80)],
  ['orange digger', () => box(26, 46, 30, 30, 'f-amber', 5) + pane(32, 51, 18, 15) + box(16, 68, 50, 14, 'f-amber', 4)
    + `<path d="M58 70 74 46 88 66" class="s-ink" fill="none" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<path d="M58 70 74 46 88 66" class="s-amber" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
    + shape('M80 64h18v10q-2 12-18 8Z', 'f-stone') + box(8, 80, 66, 18, 'f-ink', 9) + [19, 41, 63].map(x => wheelArt(x, 89, 7)).join('')],
  ['pink ice cream van', () => shape('M6 86V54q0-8 8-8h54q7 0 11 7l8 13q9 2 9 9v11Z', 'f-pink') + pane(14, 54, 36, 17)
    + pane(64, 53, 13, 13) + shape('M24 67 32 85 40 67Z', 'f-amber') + `<circle cx="32" cy="63" r="10" class="f-sand s-ink" stroke-width="3"/>`
    + wheel(20) + wheel(76)],
  ['blue tipper truck', () => shape('M4 48h62l-7 32H13Z', 'f-blue') + box(66, 56, 30, 30, 'f-blue', 7) + pane(73, 61, 17, 12)
    + box(6, 78, 62, 8, 'f-stone', 3) + wheel(22) + wheel(46) + wheel(80)],
];

const FLAGS = [
  ['red flag with a circle', 'f-red', '<circle cx="50" cy="19" r="9" class="f-foam"/>'],
  ['blue flag with a triangle', 'f-blue', '<path d="M50 9 61 28H39Z" class="f-foam"/>'],
  ['green flag with a square', 'f-leaf', '<rect x="41" y="10" width="18" height="18" rx="2" class="f-foam"/>'],
  ['purple flag with a star', 'f-purple', '<path d="M50 7 53 15h9l-7 5 3 9-8-5-8 5 3-9-7-5h9Z" class="f-foam"/>'],
];
const WORDS = ['one box', 'two boxes', 'three boxes', 'four boxes', 'five boxes', 'six boxes'];
const WAYS = ['up', 'right', 'down', 'left'];
const marks = {
  f: v => `<path d="M24 46V3" class="s-ink" stroke-width="4" stroke-linecap="round"/>${box(26, 3, 48, 32, FLAGS[v][1], 4)}${FLAGS[v][2]}`,
  l: v => Array.from({ length: v }, (_, i) => box(17 + (i % 3) * 23, i < 3 ? 23 : 2, 20, 20, 'f-wood', 3)).join(''),
  d: v => `<circle cx="50" cy="22" r="20" class="f-foam s-ink" stroke-width="3"/>`
    + `<path d="M50 6 64 22h-8v15H44V22h-8Z" class="f-ink" transform="rotate(${v * 90} 50 22)"/>`,
};
const markOf = it => ['f', 'l', 'd'].find(k => it[k] != null);
const nameOf = it => VEHICLES[it.k][0]
  + (it.f != null ? ` with a ${FLAGS[it.f][0]}` : it.l != null ? ` carrying ${WORDS[it.l - 1]}` : it.d != null ? ` with an arrow pointing ${WAYS[it.d]}` : '');
// `back` turns the vehicle round for the homeward row; its flag, boxes or arrow stay as they are.
const car = (it, back) => {
  const m = markOf(it), body = VEHICLES[it.k][1]();
  return `<svg viewBox="${m ? '0 0 100 100' : '0 32 100 68'}" aria-hidden="true" focusable="false">`
    + (back ? `<g transform="translate(100 0) scale(-1 1)">${body}</g>` : body) + (m ? marks[m](it[m]) : '') + '</svg>';
};

const ROW = 500; // the gap between one row setting off and the next

// ---- rules ----
const same = (a, b) => a.k === b.k && a.f === b.f && a.l === b.l && a.d === b.d;
const periodic = s => {
  for (let p = 1; p * 2 <= s.length; p++) if (s.every((v, i) => v === s[i % p])) return true;
  return false;
};
// A B, A BB, A BBB ... or A B, AA BB, AAA BBB ...
function growing(s) {
  const kinds = [...new Set(s)];
  if (kinds.length !== 2) return false;
  const [a, b] = s[0] === kinds[0] ? kinds : [kinds[1], kinds[0]];
  return [false, true].some(both => [1, 2].some(from => [1, 2].some(step => {
    const t = [];
    let blocks = 0, n = from;
    while (t.length < s.length) { t.push(...Array(both ? n : 1).fill(a), ...Array(n).fill(b)); n += step; blocks++; }
    return blocks >= 3 && s.every((v, i) => v === t[i]);
  })));
}
// The same step every `m` places.
const stairs = (s, mod) => [1, 2, 3].some(m => {
  if (s.length < m * 3) return false;
  return [-2, -1, 1, 2, 3].some(step => s.every((v, i) => {
    const want = s[0] + step * Math.floor(i / m);
    return mod ? v === ((want % mod) + mod) % mod : v === want;
  }));
});
const twin = s => s.length >= 6 && [0, 1].every(r => {
  const t = s.filter((_, i) => i % 2 === r);
  return t.every((v, i) => v === t[0] + i * (t[1] - t[0]));
});
export function explained(line, mirror) {
  const at = key => line.map(it => it[key]);
  const k = at('k');
  if (!(periodic(k) || growing(k) || (mirror && k.every((v, i) => v === k[k.length - 1 - i])))) return false;
  if (line[0].f != null && !periodic(at('f'))) return false;
  if (line[0].l != null && !(periodic(at('l')) || stairs(at('l')) || twin(at('l')))) return false;
  if (line[0].d != null && !(periodic(at('d')) || stairs(at('d'), 4))) return false;
  return true;
}
// Every way of filling the empty places from the tray that still follows a rule (stops at two).
function fits(shown, gaps, tray, mirror) {
  const found = [], line = [...shown];
  const go = i => {
    if (found.length > 1) return;
    if (i === gaps.length) { if (explained(line, mirror)) found.push(gaps.map(g => line[g])); return; }
    for (const t of tray) { line[gaps[i]] = t; go(i + 1); }
  };
  go(0);
  return found;
}
function swaps(shown, tray, mirror) {
  const found = [], line = [...shown];
  for (let i = 0; i < line.length && found.length < 2; i++) {
    for (const t of tray) {
      if (same(t, shown[i])) continue;
      line[i] = t;
      if (explained(line, mirror)) found.push([i, t]);
      line[i] = shown[i];
    }
  }
  return found;
}

// ---- making ----
const PAT = { AB: [0, 1], ABC: [0, 1, 2], AAB: [0, 0, 1], ABB: [0, 1, 1], ABCB: [0, 1, 2, 1], AABB: [0, 0, 1, 1] };
const typesAt = level => [['next'], ['next'], ['next'], ['gap'], ['gap'], ['two'], ['two'], ['grow', 'mirror'], ['load'], ['turn'], ['odd']][Math.min(level, 10)];
const gapsAt = level => (level < 3 ? 1 : level === 3 || level === 5 ? 1 : level < 9 ? 2 : 3);
const trayAt = level => (level === 0 ? 2 : level < 5 ? 3 : 4);
const kindsOf = (rng, pat, n) => {
  const set = shuffle(rng, VEHICLES.map((_, i) => i));
  return Array.from({ length: n }, (_, i) => set[pat[i % pat.length]]);
};
const names = list => list.map(x => PAT[x]);
const repeat = (pat, i) => pat[i % pat.length];

function compose(type, level, rng) {
  const gaps = gapsAt(level);
  let line, period = 0, mirror = false;
  if (type === 'next' || type === 'gap') {
    const pat = PAT[one(rng, level < 2 ? ['AB'] : level === 2 ? ['ABC', 'AAB'] : level === 3 ? ['ABB', 'ABCB', 'AAB'] : ['ABB', 'ABCB', 'AABB', 'ABC'])];
    period = pat.length;
    const n = period * 2 + gaps + (level === 0 ? 0 : level === 2 ? int(rng, 0, 1) : level < 2 ? int(rng, 0, 1) : int(rng, 0, 2));
    line = kindsOf(rng, pat, Math.min(n, 11)).map(k => ({ k }));
  } else if (type === 'two') {
    const [a, b] = shuffle(rng, names(level === 5 ? ['AB', 'AAB', 'ABB'] : ['AB', 'AAB', 'ABB', 'ABC', 'AABB']));
    if (a.length === b.length) return null;
    period = Math.max(a.length, b.length);
    const n = Math.min(period * 2 + gaps + int(rng, 0, 1) + (a.length + b.length < 6 ? 1 : 0), 10);
    const flags = shuffle(rng, [0, 1, 2, 3]);
    line = kindsOf(rng, a, n).map((k, i) => ({ k, f: flags[repeat(b, i)] }));
  } else if (type === 'grow') {
    const both = level > 7 && rng() < 0.4;
    const [a, b] = kindsOf(rng, [0, 1], 2);
    line = [1, 2, 3].flatMap(n => [...Array(both ? n : 1).fill(a), ...Array(n).fill(b)]).map(k => ({ k }));
  } else if (type === 'mirror') {
    mirror = true;
    const set = shuffle(rng, VEHICLES.map((_, i) => i)).slice(0, 4);
    const half = shuffle(rng, [...set.slice(0, 3), one(rng, set), one(rng, set)]).slice(0, int(rng, 4, 5));
    if (half.some((k, i) => i && k === half[i - 1])) return null;
    line = [...half, ...[...half].reverse()].map(k => ({ k }));
  } else if (type === 'load') {
    const pat = PAT[one(rng, ['AB', 'AAB', 'ABC', 'ABB'])];
    const rule = one(rng, ['pairs', 'down', 'round', 'twin']);
    const n = rule === 'round' ? 9 : rule === 'twin' ? 8 : 10;
    const steady = int(rng, 1, 2), up = rule === 'twin';
    const load = i => (rule === 'pairs' ? 1 + Math.floor(i / 2) : rule === 'down' ? 5 - Math.floor(i / 2)
      : rule === 'round' ? 1 + (i % 3) : up && i % 2 === 0 ? 1 + i / 2 : steady);
    line = kindsOf(rng, pat, n).map((k, i) => ({ k, l: load(i) }));
    period = pat.length;
  } else {
    const pat = PAT[one(rng, ['AB', 'AAB', 'ABC', 'ABB'])];
    const first = int(rng, 0, 3), step = one(rng, [1, 3]);
    line = kindsOf(rng, pat, 9 + int(rng, 0, 1)).map((k, i) => ({ k, d: (first + step * i) % 4 }));
    period = pat.length;
  }
  return { line, period, mirror };
}

// Near misses first: one thing wrong, then another, then other vehicles.
function trayFor(rng, line, need, size) {
  const tray = [];
  const add = it => { if (tray.length < size && !tray.some(t => same(t, it))) tray.push(it); };
  need.forEach(add);
  if (tray.length < need.filter((a, i) => need.findIndex(b => same(a, b)) === i).length) return null;
  const used = [...new Set(line.map(it => it.k))], m = markOf(line[0]);
  const near = [];
  for (const a of need) {
    if (m) {
      const values = m === 'f' ? [...new Set(line.map(it => it.f))] : m === 'd' ? [0, 1, 2, 3] : [a.l - 1, a.l + 1].filter(v => v > 0 && v < 7);
      values.forEach(v => near.push({ ...a, [m]: v }));
    }
    used.forEach(k => near.push({ ...a, k }));
  }
  shuffle(rng, near).forEach(add);
  shuffle(rng, VEHICLES.map((_, k) => k).filter(k => !used.includes(k))).forEach(k => add({ ...need[0], k }));
  return tray.length === size ? shuffle(rng, tray) : null;
}

function attempt(level, rng) {
  let type = one(rng, typesAt(level));
  const odd = type === 'odd';
  if (odd) type = one(rng, ['two', 'two', 'turn', 'load', 'grow']);
  const made = compose(type, level, rng);
  if (!made) return null;
  const { line, period, mirror } = made, n = line.length, size = trayAt(level);
  if (odd) {
    const at = int(rng, 1, n - 1), good = line[at], m = markOf(good);
    const others = [...new Set(line.map(it => it.k))].map(k => ({ ...good, k }))
      .concat(m ? [...new Set(line.map(it => it[m]))].map(v => ({ ...good, [m]: v })) : []);
    const bad = others.filter(t => !same(t, good));
    if (!bad.length) return null;
    const wrong = one(rng, bad);
    const tray = trayFor(rng, line, [good], size);
    if (!tray) return null;
    const shown = line.map((it, i) => (i === at ? wrong : it));
    if (explained(shown, mirror) || swaps(shown, tray, mirror).length !== 1) return null;
    return { type, line, gaps: [], tray, period, mirror, odd: { at, item: wrong } };
  }
  const count = type === 'grow' || type === 'mirror' ? 2 : gapsAt(level);
  const from = type === 'next' ? n - count : type === 'mirror' ? n / 2 : type === 'grow' ? 3 : 1;
  const spots = shuffle(rng, Array.from({ length: n - from }, (_, i) => from + i));
  const gaps = spots.slice(0, count).sort((a, b) => a - b);
  const tray = trayFor(rng, line, gaps.map(g => line[g]), size);
  if (!tray) return null;
  if (fits(line, gaps, tray, mirror).length !== 1) return null;
  return { type, line, gaps, tray, period, mirror, odd: null };
}

const TELL = {
  next: 'What comes next? Tap a car below.',
  gap: 'Tap a car below to fill the empty place.',
  two: 'Tap cars below. Cars and flags both repeat.',
  grow: 'This parade grows. Tap cars to fill it.',
  mirror: 'Both halves match. Tap cars to fill it.',
  load: 'Count the boxes. Then tap the missing car.',
  turn: 'The arrows turn. Tap the car that fits.',
  odd: 'Tap the car that does not fit. Then fix it.',
};

// How big each place can be, and how many go in a row, so the whole street fits.
function arrange(n, w, hgt, ratio) {
  let best = { cell: 0, per: n };
  for (let rows = 1; rows <= 3; rows++) {
    const per = Math.ceil(n / rows);
    const cell = Math.floor(Math.min(180, (w - 24) / per - 4, (hgt / rows - 22) / ratio));
    if (cell > best.cell * (n <= 5 && best.cell >= 96 ? 1.5 : 1.08)) best = { cell, per }; // a short line keeps to two rows once cars are big
  }
  return { cell: Math.max(44, best.cell), per: best.per };
}

export default {
  id: 'parade',
  title: 'The Car Parade',
  family: 'cars',
  place: 'Parade Street',
  skill: 'Spots what repeats in a line and works out what comes next. Later, two things change at once.',
  tip: 'Lay spoon, fork, spoon, fork, and ask what comes next.',
  free: false,
  top: 10,
  voice: 'cars',
  paper: 'cars',
  close: 'What a parade! Everyone found a place.',
  ask: 'What repeats in our day?',

  make(level, rng) {
    for (let i = 0; i < 400; i++) {
      const p = attempt(level, rng);
      if (p) return p;
    }
    throw new Error(`parade: no puzzle at level ${level}`);
  },

  verify({ type, line, gaps, tray, period, mirror, odd }, level) {
    const n = line?.length;
    const kind = it => it && VEHICLES[it.k] && (it.f == null || FLAGS[it.f]) && (it.l == null || WORDS[it.l - 1]) && (it.d == null || WAYS[it.d]);
    if (!(n >= 5 && n <= 12) || !line.every(kind) || !tray?.every(kind)) throw new Error('parade: unknown vehicle');
    if (tray.length !== trayAt(level) || tray.some((a, i) => tray.findIndex(b => same(a, b)) !== i)) throw new Error('parade: wrong tray');
    if (mirror !== (type === 'mirror')) throw new Error('parade: mirror does not match');
    if (!explained(line, mirror)) throw new Error('parade: the line follows no rule');
    if (!typesAt(level).includes(odd ? 'odd' : type)) throw new Error('parade: wrong kind of puzzle for the level');
    if (odd) {
      if (gaps.length || !kind(odd.item) || !(odd.at > 0 && odd.at < n)) throw new Error('parade: bad odd one');
      const shown = line.map((it, i) => (i === odd.at ? odd.item : it));
      const found = swaps(shown, tray, mirror);
      if (explained(shown, mirror) || found.length !== 1 || found[0][0] !== odd.at || !same(found[0][1], line[odd.at])) throw new Error('parade: more than one swap, or none');
      return true;
    }
    if (!gaps.length || gaps.some((g, i) => !(g > (gaps[i - 1] ?? 0) && g < n))) throw new Error('parade: bad places');
    if (period && n - gaps.length < period * 2) throw new Error('parade: not enough of the pattern shows');
    if (level < 3 && (gaps.length !== 1 || gaps[0] !== n - 1)) throw new Error('parade: the little ones fill the end');
    const found = fits(line, gaps, tray, mirror);
    if (found.length !== 1 || !found[0].every((it, i) => same(it, line[gaps[i]]))) throw new Error('parade: the answer is not the only one');
    return true;
  },

  mount(ctx, { type, line, gaps, tray, mirror, odd }) {
    const { scope, audio } = ctx;
    const n = line.length, ratio = markOf(line[0]) ? 1 : 0.68;
    const shown = line.map((it, i) => (odd?.at === i ? odd.item : gaps.includes(i) ? null : it));
    let finding = !!odd, done = false, current = gaps[0] ?? -1;
    const open = new Set(gaps);
    const back = [];
    const where = i => `Place ${i + 1} of ${n}`;

    const paint = i => {
      const el = spots[i], it = open.has(i) ? null : shown[i];
      el.classList.toggle('gap', !it);
      el.classList.toggle('now', i === current && !done);
      el.setAttribute('aria-label', it ? `${where(i)}: ${nameOf(it)}` : `${where(i)}: empty${i === current ? ', fill this one' : ''}`);
      const key = `${it ? JSON.stringify(it) : ''}${!!back[i]}`;
      if (el.dataset.key === key) return;
      el.dataset.key = key;
      el.innerHTML = it ? car(it, back[i]) : '';
    };
    const spots = line.map((_, i) => {
      const props = { class: 'spot' };
      if (!odd && !gaps.includes(i)) return h('div', { ...props, role: 'img' });
      return button(scope, props, el => touchSpot(i, el));
    });
    const choices = tray.map(it => {
      const b = button(scope, { class: 'choice', 'aria-label': nameOf(it) }, el => choose(it, el), draw(car(it)));
      return b;
    });
    const road = h('div', { class: `line${mirror ? ' mirrored' : ''}`, role: 'group', 'aria-label': 'The parade, in order' });
    const street = h('div', { class: 'street' }, draw(`<svg viewBox="0 0 1600 28" preserveAspectRatio="xMidYMin slice">${bunting(1600)}</svg>`, 'bunting'), road);
    const bar = h('div', { class: 'tray', role: 'group', 'aria-label': 'Vehicles to choose' }, choices);
    const root = h('div', { class: `g g-parade lvl-${Math.min(ctx.level, 10)}${finding ? ' finding' : ''}` }, street, bar);
    ctx.stage.append(root);

    let layout = '';
    const lay = () => {
      if (done) return; // the parade has set off: its rows stay as they are
      const { cell, per } = arrange(n, road.clientWidth || 600, road.clientHeight || 300, ratio);
      road.style.setProperty('--cell', `${cell}px`);
      road.style.setProperty('--ratio', ratio);
      if (layout === `${per}`) return;
      layout = `${per}`;
      const focused = document.activeElement;
      const rows = [];
      for (let i = 0; i < n; i += per) {
        const r = rows.length;
        spots.slice(i, i + per).forEach((_, j) => { back[i + j] = r % 2 === 1; paint(i + j); });
        rows.push(h('div', { class: `row${r % 2 ? ' homeward' : ''}` }, spots.slice(i, i + per)));
      }
      road.replaceChildren(...rows);
      if (mirror) {
        spots[n / 2].classList.toggle('halfway', per !== n / 2);
        road.classList.toggle('folded', per === n / 2);
      }
      if (spots.includes(focused)) focused.focus();
    };
    lay();
    if (globalThis.ResizeObserver) {
      const ro = new ResizeObserver(lay);
      ro.observe(road);
      scope.add(() => ro.disconnect());
    }

    const guide = () => ctx.guide(step => {
      if (done) return null;
      if (finding) {
        const el = spots[odd.at];
        if (step < 2) { point(scope, step, street); return street; }
        point(scope, step, el, spots);
        return { el, answer: true };
      }
      const right = choices[tray.findIndex(t => same(t, line[current]))];
      if (step < 2) { point(scope, step, spots[current]); return spots[current]; }
      point(scope, step, right, step > 2 ? choices : []);
      return { el: right, answer: true };
    });
    const calm = () => unpoint([...spots, ...choices, street]);

    ctx.tell(TELL[odd ? 'odd' : type]);
    guide();

    function touchSpot(i, el) {
      if (done) return ctx.busy?.(el);
      if (finding) {
        if (i !== odd.at) {
          audio.tap();
          ctx.slip(el);
          ctx.tell('That one fits. Which one does not?');
          return;
        }
        calm();
        finding = false;
        root.classList.remove('finding');
        current = i;
        open.add(i);
        shown[i] = null;
        paint(i);
        ctx.good(el);
        audio.tap();
        ctx.tell('Yes! Now pick who goes there.');
        guide();
        return;
      }
      if (!open.has(i)) return ctx.busy?.(el);
      calm();
      const was = current;
      current = i;
      if (was >= 0) paint(was);
      paint(i);
      audio.tap();
      guide();
    }

    function choose(it, el) {
      if (done) return ctx.busy?.(el);
      if (finding) {
        audio.tap();
        ctx.tell('First tap the car that does not fit.');
        return;
      }
      if (!same(it, line[current])) {
        ctx.slip(el);
        ctx.tell(markOf(it) ? `Check the car and the ${{ f: 'flag', l: 'boxes', d: 'arrow' }[markOf(it)]}.` : 'Say the line out loud. What repeats?');
        return;
      }
      calm();
      const i = current;
      open.delete(i);
      shown[i] = line[i];
      current = [...open].sort((a, b) => a - b)[0] ?? -1;
      if (!open.size) done = true;
      paint(i);
      spots[i].classList.add('arrived');
      if (current >= 0) paint(current);
      ctx.good(spots[i]);
      audio.note(i % 8, 0.25);
      if (!done) { guide(); return; }
      ctx.guide(null);
      ctx.tell('The parade is off! Toot toot!');
      audio.horn();
      leave(el);
    }

    // One row at a time drives right out of the street, then the whole parade pulls up before two friends.
    function leave(el) {
      const rows = [...road.children];
      const moving = !lessMotion();
      rows.forEach((row, r) => {
        const box = row.getBoundingClientRect?.();
        const off = !box ? 600 : r % 2 ? -(box.right + 40) : innerWidth - box.left + 40;
        row.style.setProperty('--off', `${Math.round(off)}px`);
        row.style.setProperty('--wait', `${350 + r * ROW}ms`);
        if (moving) scope.after(350 + r * ROW, () => audio.vroom(0.6));
      });
      root.classList.add('won');
      const gone = moving ? 750 + rows.length * ROW : 600; // the last row is well away
      scope.after(gone, () => {
        const [a, b] = shuffle(ctx.rng, PALS);
        const three = [...new Set(line.map(it => it.k))].slice(0, 3);
        const convoy = three.map((k, i) => at2(VEHICLES[k][1](), 200 - three.length * 62 + i * 124 + 4, 98, 1.16)).join('');
        root.append(draw(sendOff([a, b], convoy), 'finale'));
        root.classList.add('over'); // the street gives way to the picture
        audio.horn();
      });
      scope.after(gone + 1800, () => ctx.win(el));
    }
  },

  art: () => frame(`${bunting(160)}${[[1, 2], [5, 70]].map(([k, x]) => at2(VEHICLES[k][1](), x + 6, 14, 0.9)).join('')}`, 160, 112),
  scene: () => sceneArt('A parade of vehicles under the bunting',
    bunting(400) + [[2, 20], [3, 110], [5, 200], [1, 290]].map(([k, x]) => at2(VEHICLES[k][1](), x, 128, 0.9)).join('')),
};

// A string of little flags across the top of the street.
function bunting(w = 400) {
  return `<path d="M0 8H${w}" class="s-ink" stroke-width="2"/>` + Array.from({ length: w / 40 }, (_, i) =>
    `<path d="M${i * 40 + 11} 8h18l-9 18Z" class="f-${['coral', 'sun', 'teal'][i % 3]}"/>`).join('');
}
