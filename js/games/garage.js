// Tidy Garage. Skill: sorting by a rule, and letting go of a rule when it changes.
// Core loop: a vehicle waits at the front; tap its garage; it drives in, the door shuts, and it stays on show.
// Ramp: 0-1 sign shows the very same picture; 2 sign shows colour or kind only; 3-4 the rule turns over once
// and every vehicle pulls both ways; 5 it turns over often; 6 garages need colour AND kind.
// 7+ the signs are blank: one feature (7), "all the rest" (8), either/or (9), limited room (10+).
// A miss only counts when the vehicles already parked were enough to know the answer.
import { h, draw, button } from '../engine/dom.js';
import { int, one, shuffle } from '../engine/random.js';
import { art as frame, pipArt, wheelArt, sceneArt, at2, point, unpoint, fresh } from '../pals.js';
import { busy, nearTap } from './park.js';

const COLOURS = ['red', 'blue', 'yellow', 'green'];
const KINDS = ['car', 'bus', 'truck', 'tractor'];
const FILL = { red: 'f-red', blue: 'f-sea', yellow: 'f-sun', green: 'f-leaf' };
const INK = 'stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

// Each colour has its own mark, so colour is never the only cue.
const MARKS = {
  red: '<g class="f-foam"><circle cx="-13" r="4.5"/><circle r="4.5"/><circle cx="13" r="4.5"/></g>',
  blue: '<path d="M-12 6-8-6M-1 6 3-6M10 6 14-6" class="s-foam" fill="none" stroke-width="4" stroke-linecap="round"/>',
  yellow: '<path d="M-19 5-13-6-7 5ZM-6 5 0-6 6 5ZM7 5 13-6 19 5Z" class="f-ink"/>',
  green: '<path d="M-13-6v12M-19 0h12M0-6v12M-6 0H6M13-6v12M7 0h12" class="s-foam" fill="none" stroke-width="3.5" stroke-linecap="round"/>',
};
const box = (x, y, w, hh, r, cls) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${r}" class="${cls} s-ink" stroke-width="3"/>`;
const pane = (x, y, w, hh) => box(x, y, w, hh, 5, 'f-sky');
const SHAPES = {
  car: { mark: [60, 59], seats: [[46, 22], [64, 20], [82, 24]], draw: f =>
    `<path d="M26 48Q32 22 54 22H70Q88 24 96 48Z" class="${f} s-ink" ${INK}/>` + pane(41, 29, 18, 16) + pane(65, 29, 18, 16)
    + box(8, 44, 104, 28, 13, f) + wheelArt(31, 72, 12) + wheelArt(89, 72, 12, 'heart') },
  bus: { mark: [60, 56], seats: [[30, 14], [56, 14], [82, 14]], draw: f =>
    box(6, 16, 108, 56, 12, f) + pane(15, 24, 24, 20) + pane(46, 24, 24, 20) + pane(77, 24, 28, 20)
    + wheelArt(31, 73, 11) + wheelArt(89, 73, 11, 'heart') },
  truck: { mark: [38, 59], seats: [[18, 42], [36, 42], [54, 42]], draw: f =>
    box(6, 46, 66, 26, 4, f) + box(70, 22, 44, 50, 13, f) + pane(80, 30, 25, 18)
    + wheelArt(29, 73, 11) + wheelArt(91, 73, 11, 'heart') },
  tractor: { mark: [79, 59], seats: [[38, 15], [70, 41], [88, 43]], draw: f =>
    box(98, 24, 8, 26, 3, 'f-stone') + box(46, 46, 66, 24, 9, f) + box(18, 20, 40, 34, 6, f) + pane(26, 26, 24, 20)
    + wheelArt(33, 63, 21) + wheelArt(96, 73, 11, 'heart') },
};
const rider = ([x, y]) => `<circle cx="${x}" cy="${y}" r="9" class="f-sand s-ink" stroke-width="2.5"/>`
  + `<circle cx="${x - 3}" cy="${y - 2}" r="1.6" class="f-ink"/><circle cx="${x + 3}" cy="${y - 2}" r="1.6" class="f-ink"/>`
  + `<path d="M${x - 4} ${y + 3}q4 3 8 0" class="s-ink" fill="none" stroke-width="1.8" stroke-linecap="round"/>`;
// c colour, k kind, s size (0 small, 1 big), n riders.
export function vehicle({ c, k, s = 1, n = 0 }) {
  const shape = SHAPES[k], f = c ? FILL[c] : 'f-stone';
  const body = shape.draw(f) + (c ? at2(MARKS[c], ...shape.mark) : '') + shape.seats.slice(0, n).map(rider).join('');
  return s ? body : `<g transform="translate(60 84) scale(.68) translate(-60 -84)">${body}</g>`;
}
// Cropped close to the vehicle, so the parked ones stay readable.
const pictureOf = car => frame(vehicle(car), 120, 88).replace('0 0 120 88', '3 3 114 84');
const nameOf = (car, full) => `${full ? (car.s ? 'big ' : 'small ') : ''}${car.c} ${car.k}${full ? `, ${car.n} ${car.n === 1 ? 'rider' : 'riders'}` : ''}`;

const blob = c => frame(`<circle cx="60" cy="44" r="38" class="${FILL[c]} s-ink" stroke-width="3"/>${at2(MARKS[c], 60, 44, 1.6)}`, 120, 88);
const QUERY = frame('<path d="M45 32q2-18 18-17 15 1 14 15-1 8-10 14-7 4-7 13" class="s-ink" fill="none" stroke-width="9" stroke-linecap="round"/><circle cx="60" cy="74" r="6" class="f-ink"/>', 120, 88);
const CONE = frame('<path d="M60 10 84 70H36Z" class="f-amber s-ink" stroke-width="3" stroke-linejoin="round"/><path d="M50 36h20M44 53h32" class="s-foam" stroke-width="7"/><rect x="24" y="68" width="72" height="12" rx="5" class="f-amber s-ink" stroke-width="3"/>', 120, 88);

/* ---- rules ---- */

// Shown rules: the garage whose sign agrees with the vehicle on every feature the phase names.
const fits = (sign, car, by) => [...by].every(a => sign[a] === car[a]);
const phaseAt = (p, i) => p.phases.filter(x => x.at <= i).at(-1).by;

// Hidden rules: garage 0 if any term holds (flip swaps); with limited room the last garage takes the rest.
const has = (car, [a, v]) => car[a] === v;
function predict(rule, car, caps, used) {
  if (!caps) return (rule.t.some(t => has(car, t)) ? 0 : 1) ^ rule.flip;
  const g = rule.t.findIndex((t, j) => has(car, t) && used[j] < caps[j]);
  return g < 0 ? 2 : g;
}
// Every rule a child could have in mind at this stage.
export function hypotheses(fam, vals) {
  const terms = Object.entries(vals).flatMap(([a, list]) => list.map(v => [a, v]));
  if (fam === 'room') {
    return terms.flatMap(x => terms.filter(y => y[0] === x[0] && y[1] !== x[1]).map(y => ({ t: [x, y], flip: 0 })));
  }
  if (fam === 'one') return terms.map(t => ({ t: [t], flip: 0 }));
  const sets = terms.map(t => [t]);
  if (fam === 'either') terms.forEach((x, i) => terms.slice(i + 1).forEach(y => { if (x[0] !== y[0]) sets.push([x, y]); }));
  return sets.flatMap(t => [{ t, flip: 0 }, { t, flip: 1 }]);
}
// The right garage for each vehicle, and whether it could be known from those parked before it.
export function solve(p) {
  if (!p.fam) {
    return { answers: p.cars.map((car, i) => p.signs.findIndex(sg => fits(sg, car, phaseAt(p, i)))), known: p.cars.map(() => true) };
  }
  let live = hypotheses(p.fam, p.vals);
  const used = [0, 0, 0], answers = [], known = [];
  for (const car of p.cars) {
    const g = predict(p.rule, car, p.caps, used);
    known.push(live.every(r => predict(r, car, p.caps, used) === g));
    live = live.filter(r => predict(r, car, p.caps, used) === g);
    used[g]++;
    answers.push(g);
  }
  return { answers, known };
}
const TAIL = 4;
function hiddenOk(p) {
  const { answers, known } = solve(p);
  const n = p.cars.length;
  if (!known.slice(n - TAIL).every(Boolean)) return false;
  const count = [0, 1, 2].map(g => answers.filter(a => a === g).length);
  if (!count[0] || !count[1]) return false;
  if (p.fam !== 'room') return count[0] > 1 && count[1] > 1;
  // Somebody has to be turned away from a full garage, after the rule could be known.
  const used = [0, 0, 0];
  return p.cars.some((car, i) => {
    const turned = known[i] && answers[i] === 2 && p.rule.t.some((t, j) => has(car, t) && used[j] >= p.caps[j]);
    used[answers[i]]++;
    return turned;
  });
}

/* ---- making rounds ---- */

const some = (rng, list, n) => shuffle(rng, list).slice(0, n);
const any = one;
// n garage numbers out of `of`, every garage used.
const spread = (rng, n, of) => shuffle(rng, Array.from({ length: n }, (_, i) => (i < of ? i : int(rng, 0, of - 1))));

function shown(level, rng) {
  const many = level < 2 ? 2 : level === 3 ? 2 : level === 6 ? 4 : 3;
  const c = some(rng, COLOURS, many), k = some(rng, KINDS, many);
  const plain = (cc, kk) => ({ c: cc, k: kk, s: 1, n: 1 });
  if (level < 2) {
    const signs = c.map((cc, i) => ({ c: cc, k: k[i] }));
    return { signs, look: 'same', phases: [{ at: 0, by: 'ck' }], cars: spread(rng, level + 3, 2).map(g => plain(c[g], k[g])) };
  }
  if (level === 2) {
    const by = any(rng, ['c', 'k']);
    const signs = (by === 'c' ? c : k).map(v => ({ [by]: v }));
    return { signs, look: by, phases: [{ at: 0, by }], cars: spread(rng, 5, 3).map(g => (by === 'c' ? plain(c[g], any(rng, k)) : plain(any(rng, c), k[g]))) };
  }
  if (level === 6) {
    const two = some(rng, COLOURS, 2), kk = some(rng, KINDS, 2);
    const signs = two.flatMap(cc => kk.map(v => ({ c: cc, k: v })));
    return { signs, look: 'same', phases: [{ at: 0, by: 'ck' }], cars: spread(rng, 8, 4).map(g => ({ ...signs[g], s: int(rng, 0, 1), n: int(rng, 1, 3) })) };
  }
  const signs = c.map((cc, i) => ({ c: cc, k: k[i] }));
  const starts = level === 3 ? [0, 3] : level === 4 ? [0, 4] : [0, 3, 5, 7];
  const first = level < 5 ? 'c' : any(rng, ['c', 'k']);
  const phases = starts.map((at, i) => ({ at, by: (i % 2 === 0) === (first === 'c') ? 'c' : 'k' }));
  // Colour points one way and kind another, every time.
  const cars = [], total = level === 3 ? 6 : level === 4 ? 8 : 9;
  while (cars.length < total) {
    const [x, y] = some(rng, [...signs.keys()], 2);
    const last = cars.at(-1);
    if (!last || last.c !== c[x] || last.k !== k[y]) cars.push(plain(c[x], k[y]));
  }
  return { signs, look: 'same', phases, cars };
}

function hidden(level, rng) {
  const fam = level === 7 ? 'one' : level === 8 ? 'not' : level === 9 ? 'either' : 'room';
  const wide = level > 7;
  const vals = { c: some(rng, COLOURS, wide ? 3 : 2), k: some(rng, KINDS, wide ? 3 : 2), s: [0, 1], n: [1, 3] };
  const over = Math.max(0, level - 10);
  const n = level === 7 ? 8 : level === 8 ? 9 : level === 9 ? 11 : 12 + Math.min(over, 8);
  const caps = fam === 'room' ? [3 + Math.min(2, Math.floor(over / 3)), 2 + Math.min(2, Math.floor(over / 4))] : null;
  const all = hypotheses(fam, vals);
  for (;;) {
    let rule = any(rng, all);
    if (fam === 'either') rule = any(rng, all.filter(r => r.t.length === 2));
    if (fam === 'not') rule = any(rng, all.filter(r => r.t[0][0] === 'c' || r.t[0][0] === 'k'));
    const car = () => ({ c: any(rng, vals.c), k: any(rng, vals.k), s: any(rng, vals.s), n: any(rng, vals.n) });
    // Early vehicles are picked to be telling ones: the best of a few at splitting the rules still possible.
    let live = all;
    const used = [0, 0, 0], cars = [];
    while (cars.length < n) {
      const picks = Array.from({ length: cars.length < n - TAIL ? 4 : 1 }, car);
      const score = x => live.length - Math.max(...[0, 1, 2].map(g => live.filter(r => predict(r, x, caps, used) === g).length));
      const best = picks.reduce((a, b) => (score(b) > score(a) ? b : a));
      const g = predict(rule, best, caps, used);
      live = live.filter(r => predict(r, best, caps, used) === g);
      used[g]++;
      cars.push(best);
    }
    const p = { fam, vals, rule, ...(caps && { caps }), cars };
    if (hiddenOk(p)) return p;
  }
}

/* ---- the game ---- */

const WORD = { c: 'Colour', k: 'Kind' };
const ASK = { one: 'Find the sorting rule. Tap the right garage.', not: 'Tap a garage. One takes one sort, one the rest.', either: 'Tap a garage. One garage may take two sorts.', room: 'Tap a garage. If it is full, tap the cone.' };

export default {
  id: 'garage',
  title: 'Tidy Garage',
  family: 'colour',
  place: 'Busy Garage',
  skill: 'Sorting by a rule and switching when it changes (flexible thinking); older children work out hidden rules from what they see.',
  tip: 'Sort the socks by colour, then sort them all again by size.',
  free: false,
  top: 10,
  voice: 'colour',
  paper: 'colour',
  close: 'Everything is parked where it belongs.',
  ask: 'How else could we sort them?',

  make: (level, rng) => fresh(`garage${level}`, () => (level >= 7 ? hidden(level, rng) : shown(level, rng))),

  verify(p, level) {
    const need = (ok, why) => { if (!ok) throw new Error(`garage: ${why}`); };
    need(p?.cars?.length >= 3, 'too few vehicles');
    need(p.cars.every(c => COLOURS.includes(c.c) && KINDS.includes(c.k)), 'unknown vehicle');
    need(!!p.fam === level >= 7, 'wrong family for the level');
    if (p.fam) {
      const same = r => JSON.stringify(r) === JSON.stringify(p.rule);
      need(hypotheses(p.fam, p.vals).some(same), 'rule is not one a child could find');
      need(p.cars.every(c => Object.keys(p.vals).every(a => p.vals[a].includes(c[a]))), 'vehicle outside the round');
      need((p.fam === 'room') === !!p.caps, 'room limits');
      need(hiddenOk(p), 'the rule cannot be worked out from what is shown');
      return true;
    }
    need(p.signs?.length >= 2 && p.phases?.[0]?.at === 0, 'signs or phases');
    p.cars.forEach((car, i) => need(p.signs.filter(sg => fits(sg, car, phaseAt(p, i))).length === 1, `vehicle ${i} has no single garage`));
    if (level >= 3 && level <= 5) {
      need(p.phases.length > 1, 'the rule never changes');
      p.cars.forEach((car, i) => {
        const other = phaseAt(p, i) === 'c' ? 'k' : 'c';
        need(p.signs.some((sg, g) => sg[other] === car[other] && g !== solve(p).answers[i]), `vehicle ${i} does not conflict`);
      });
    } else need(p.signs.every((_, g) => solve(p).answers.includes(g)), 'an unused garage');
    return true;
  },

  mount(ctx, puzzle) {
    const { scope, audio } = ctx;
    const { cars, fam, caps } = puzzle;
    const { answers, known } = solve(puzzle);
    const count = fam ? (fam === 'room' ? 3 : 2) : puzzle.signs.length;
    const changes = !fam && puzzle.phases.length > 1;
    const full = !!fam || cars.some(c => c.s === 0 || c.n !== 1);
    const inside = Array.from({ length: count }, () => []);
    let at = 0, ready = false, slips = 0, said = '';

    const signArt = i => {
      if (fam) return caps && i === 2 ? CONE : QUERY;
      const sg = puzzle.signs[i];
      return puzzle.look === 'c' ? blob(sg.c) : frame(vehicle(sg), 120, 88);
    };
    const signName = i => {
      if (fam) return caps && i === 2 ? 'cone sign, takes the rest' : 'blank sign';
      return `${Object.values(puzzle.signs[i]).join(' ')} sign`;
    };
    const rooms = Array.from({ length: count }, () => h('span', { class: 'shelf' }));
    const bays = Array.from({ length: count }, (_, i) => button(scope, { class: 'bay' }, el => choose(i, el),
      h('span', { class: 'sign' }, draw(signArt(i))),
      h('span', { class: 'room' }, rooms[i], h('span', { class: 'shutter', 'aria-hidden': 'true' }))));
    const show = i => {
      const list = inside[i], cap = caps?.[i];
      const spots = list.map(car => draw(pictureOf(car), 'mini'));
      for (let j = list.length; j < (cap ?? 0); j++) spots.push(h('span', { class: 'spot' }));
      rooms[i].replaceChildren(...spots);
      arrange(i);
      bays[i].setAttribute('aria-label', `Garage ${i + 1}, ${signName(i)}. ${cap ? `Room for ${cap - list.length} more. ` : ''}`
        + `Inside: ${list.length ? list.map(c => nameOf(c, full)).join('; ') : 'nobody yet'}`);
    };

    // The columns that draw the parked vehicles largest for this garage's shape.
    function arrange(i) {
      const n = Math.max(1, rooms[i].children.length), W = rooms[i].clientWidth || 100, H = rooms[i].clientHeight || 100;
      let best = { size: 0 };
      for (let per = 1; per <= 4; per++) {
        const rows = Math.max(per > 1 ? 1 : 2, Math.ceil(n / per));
        const size = Math.min(W / per, (H / rows) * 1.36);
        if (size > best.size) best = { size, per, rows };
      }
      rooms[i].style.setProperty('--per', best.per);
      rooms[i].style.setProperty('--rows', best.rows);
    }

    const car = h('div', { class: 'car', role: 'img' });
    const queue = h('div', { class: 'queue', 'aria-hidden': 'true' }, cars.map(() => h('i', {})));
    const front = h('div', { class: 'front', 'aria-live': 'polite' }, h('div', { class: 'lane' }, car), queue);
    const board = changes ? h('div', { class: 'board' }) : null;
    const paint = by => {
      const icons = puzzle.signs.map(sg => draw(by === 'c' ? blob(sg.c) : pictureOf({ k: sg.k }), 'icon'));
      board.replaceChildren(h('b', {}, `${WORD[by]}!`), ...icons);
    };
    const root = h('div', { class: `g g-garage bays-${count}${fam ? ' blank' : ''}` }, board, h('div', { class: 'bays' }, bays), front);
    ctx.stage.append(root);
    nearTap(scope, root, () => busy(ctx, front));
    bays.forEach((_, i) => show(i));
    if (globalThis.ResizeObserver) {
      const ro = new ResizeObserver(() => rooms.forEach((_, i) => arrange(i)));
      ro.observe(root);
      scope.add(() => ro.disconnect());
    }

    const say = words => { if (words !== said) ctx.tell(said = words); };
    const opening = () => {
      if (fam) return ASK[fam];
      if (changes) return `Sort by ${WORD[puzzle.phases[0].by].toLowerCase()}. Tap the right garage.`;
      return ctx.first ? 'Tap the garage where it belongs.' : 'Tap the garage where it goes.';
    };
    ctx.tell(opening());
    if (board) paint(puzzle.phases[0].by);
    arrive();

    function arrive() {
      const now = cars[at];
      car.replaceChildren(draw(pictureOf(now)));
      car.setAttribute('aria-label', `Waiting: ${nameOf(now, full)}`);
      car.className = 'car arrive';
      queue.children[at].className = 'now';
      bays.forEach(b => b.classList.remove('no'));
      slips = 0;
      const turn = changes && puzzle.phases.find(x => x.at === at && at > 0);
      if (turn) return change(turn.by);
      if (fam && at) {
        if (!known[at]) say('Let’s find out! Try a garage.');
        else say('Look who is inside. You can work it out!');
      }
      scope.after(400, turnNow);
    }
    function change(by) {
      const card = h('div', { class: 'announce', 'aria-hidden': 'true' },
        h('b', {}, `New rule: ${WORD[by]}!`), h('span', {}, puzzle.signs.map(sg => draw(by === 'c' ? blob(sg.c) : pictureOf({ k: sg.k }), 'icon'))));
      front.append(card);
      board.classList.add('flip');
      audio.horn?.();
      ctx.tell(said = `New rule! Now sort by ${WORD[by].toLowerCase()}.`);
      scope.after(350, () => paint(by));
      scope.after(1700, () => { card.remove(); board.classList.remove('flip'); turnNow(); });
    }
    function turnNow() {
      ready = true;
      ctx.guide(step => {
        const target = bays[answers[at]];
        point(scope, step, target, bays);
        return { el: target, answer: true };
      });
    }

    function choose(i, el) {
      if (!ready) return busy(ctx, el);
      unpoint(bays);
      if (i !== answers[at]) return miss(i, el);
      ready = false;
      ctx.guide(null);
      const now = cars[at];
      // Drive from the front into the chosen garage.
      const from = car.getBoundingClientRect?.(), to = rooms[i].getBoundingClientRect?.();
      if (from?.width && to?.width) {
        car.style.setProperty('--dx', `${to.left + to.width / 2 - from.left - from.width / 2}px`);
        car.style.setProperty('--dy', `${to.top + to.height / 2 - from.top - from.height / 2}px`);
      }
      car.className = 'car go';
      audio.vroom?.(0.4);
      queue.children[at].className = 'done';
      scope.after(450, () => {
        car.className = 'car gone';
        inside[i].push(now);
        show(i);
        el.classList.add('shut');
        audio.thud?.();
        ctx.good(el);
      });
      scope.after(900, () => {
        el.classList.remove('shut');
        if (++at < cars.length) return arrive();
        finish();
      });
    }
    function miss(i, el) {
      // Before the answer can be known, a try is finding out, not a slip.
      if (!known[at]) {
        el.classList.add('no');
        audio.tap();
        say('Not that one. Now you know more!');
        return;
      }
      ctx.slip(el);
      slips++;
      say(fam ? 'Look at who is inside each garage.' : changes ? `This time, look at the ${WORD[phaseAt(puzzle, at)].toLowerCase()}.` : 'Look at the signs again.');
      if (slips > 1) point(scope, slips - 1, bays[answers[at]], bays);
    }
    function finish() {
      root.classList.add('won');
      car.replaceChildren(draw(frame(pipArt(), 160, 112)));
      car.setAttribute('aria-label', 'Pip waves. All parked.');
      car.className = 'car arrive';
      audio.horn?.();
      ctx.tell('Beep beep! All tidy!');
      scope.after(1100, () => ctx.win(front));
    }
  },

  art: () => frame('<path d="M8 44 60 8l52 36Z" class="f-amber s-ink" stroke-width="3" stroke-linejoin="round"/>'
    + box(16, 44, 88, 70, 4, 'f-sand') + `<g transform="translate(20 62) scale(.66)">${vehicle({ c: 'red', k: 'car', n: 1 })}</g>`, 120, 120),
  scene: () => sceneArt('Three garages with a bus, a truck and a tractor parked inside', ['bus', 'truck', 'tractor'].map((k, i) => {
    const x = 20 + i * 125;
    return `<path d="M${x - 4} 100 ${x + 55} 56l59 44Z" class="f-amber"/>${box(x, 100, 110, 116, 4, 'f-sand')}`
      + at2(vehicle({ c: COLOURS[i], k, n: 2 }), x + 6, 128, 0.82);
  }).join('')),
};
