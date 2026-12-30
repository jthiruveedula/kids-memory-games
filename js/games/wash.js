// Wash, Fuel, GO!  Skill: doing steps in the right order (first, next, last).
// Core loop: look at the picture cards, then tap each station while Pip rolls to it.
// Machine: a wash-and-go station; bubbles, drops, a basket and a leaf flag do the work.
// Feedback: a step out of turn gives a story reason; a finished card gets a tick.
// Ramp: 1, 2, 3, 4 jobs then GO -> two cards hide -> two cars share the washer -> order from clues
// -> the shortest plan for two, then three cars, one car per station per turn.
import { h, draw, button, nudge, pic } from '../engine/dom.js';
import { shuffle, one, sample } from '../engine/random.js';
import { art as frame, pipArt, palArt, sceneArt, at2, point, unpoint, fresh, PALS } from '../pals.js';
import { cleanRide, rideArt } from '../vehicle.js';
import { busy, host, nearTap } from './park.js';

const circles = (list, cls) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`).join('');
export const STEPS = {
  wash: {
    word: 'wash', done: 'Splish splash! All clean.', sound: 'splash',
    art: '<path d="M12 56h76l-8 30q-2 8-12 8H32q-10 0-12-8Z" class="f-sea"/><rect x="6" y="50" width="88" height="10" rx="5" class="f-wood"/>',
    fx: circles([[28, 40, 9], [50, 30, 12], [72, 40, 8]], 'f-foam'),
  },
  fuel: {
    word: 'fuel', done: 'Glug, glug, glug. All full.', sound: 'bounce',
    art: '<rect x="22" y="22" width="44" height="72" rx="10" class="f-amber"/><rect x="31" y="32" width="26" height="22" rx="5" class="f-foam"/>'
      + '<path d="M66 40h10q10 0 10 12v20" class="s-ink" fill="none" stroke-width="6" stroke-linecap="round"/>',
    fx: [[82, 84], [72, 70], [86, 62]].map(([x, y]) => `<path d="M${x} ${y - 12}q9 12 0 15-9-3 0-15Z" class="f-sun"/>`).join(''),
  },
  basket: {
    word: 'snacks', done: 'Grapes in the basket. Yum!', sound: 'bounce',
    art: '<path d="M22 52q28-48 56 0" class="s-wood" fill="none" stroke-width="7"/><path d="M12 52h76l-10 40H22Z" class="f-wood"/><path d="M18 68h64M22 80h56" class="s-sand" stroke-width="4"/>',
    fx: circles([[38, 46, 9], [54, 46, 9], [46, 34, 9], [64, 38, 8]], 'f-plum'),
  },
  rinse: {
    word: 'rinse', done: 'Whoosh! The soap is gone.', sound: 'splash',
    art: '<path d="M12 30h46q12 0 12 14v6" class="s-ink" fill="none" stroke-width="9" stroke-linecap="round"/><path d="M52 50h36l-6 14H58Z" class="f-stone"/>',
    fx: [[60, 76], [72, 90], [84, 76]].map(([x, y]) => `<path d="M${x} ${y - 10}q8 12 0 15-8-3 0-15Z" class="f-sea"/>`).join(''),
  },
  dry: {
    word: 'dry', done: 'Whirr! Warm and dry.', sound: 'bounce',
    art: '<circle cx="50" cy="50" r="38" class="f-stone"/><path d="M50 50C30 40 34 16 50 18s8 24 0 32c10-20 34-16 32 0s-24 8-32 0c20 10 16 34 0 32s-8-24 0-32C40 70 16 66 18 50s24-8 32 0Z" class="f-amber"/><circle cx="50" cy="50" r="7" class="f-ink"/>',
    fx: '<path d="M4 20q10-8 18 0M4 84q10-8 18 0M80 92q10-8 18 0" class="s-ink" fill="none" stroke-width="4"/>',
  },
  air: {
    word: 'tyres', done: 'Psst! The tyres are round.', sound: 'bounce',
    art: '<circle cx="50" cy="56" r="36" class="f-ink"/><circle cx="50" cy="56" r="18" class="f-foam"/><circle cx="50" cy="56" r="6" class="f-ink"/>',
    fx: '<path d="M50 4v12M30 10l6 10M70 10l-6 10" class="s-ink" stroke-width="5" stroke-linecap="round"/>',
  },
  // Only a bike has this job: it takes the place of fuel.
  oil: {
    word: 'oil', done: 'Drip, drip. The chain is smooth.', sound: 'bounce',
    art: '<path d="M58 44 90 20" class="s-ink" stroke-width="7" stroke-linecap="round"/><path d="M20 46h44l8 46H12Z" class="f-amber"/><rect x="28" y="32" width="28" height="16" rx="6" class="f-ink"/>',
    fx: [[92, 42], [84, 60]].map(([x, y]) => `<path d="M${x} ${y - 12}q9 12 0 15-9-3 0-15Z" class="f-sun"/>`).join(''),
  },
  polish: {
    word: 'shine', done: 'Rub a dub. So shiny!', sound: 'bounce',
    art: '<path d="M16 62q0-30 34-30t34 30Z" class="f-pink"/><rect x="12" y="62" width="76" height="20" rx="8" class="f-wood"/>',
    fx: [[20, 24], [80, 20], [86, 92]].map(([x, y]) => `<path d="M${x} ${y - 10}l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" class="f-sun"/>`).join(''),
  },
  go: {
    word: 'go', done: 'Beep beep! Off we go!', sound: 'horn',
    art: '<path d="M26 94V10" class="s-wood" stroke-width="7" stroke-linecap="round"/><path d="M30 14q34-10 60 18-26 28-60 18Z" class="f-leaf"/><rect x="12" y="88" width="30" height="9" rx="4" class="f-wood"/>',
    fx: circles([[56, 70, 7], [74, 66, 9], [90, 72, 6]], 'f-sun'),
  },
};
const stepArt = id => frame(`${STEPS[id].art}<g class="fx">${STEPS[id].fx}</g>`, 100, 100);
const SPOTS = [[30, 66, 9], [44, 78, 7], [104, 56, 10], [120, 70, 8], [70, 30, 7], [58, 60, 8], [92, 76, 9]];
const mud = muck => `<g class="mud">${circles(muck.map(i => SPOTS[i]), 'f-wood')}</g>`;
// What the youngest is told when the first job is the only one before GO.
const ASK = { wash: 'Muddy! Tap the wash tub.', fuel: 'No fuel! Tap the fuel pump.', basket: 'Picnic time! Tap the basket.', go: 'All ready. Tap the flag!',
  rinse: 'Soapy! Tap the shower.', dry: 'Dripping! Tap the fan.', air: 'Flat tyre! Tap the tyre.', oil: 'Squeaky! Tap the oil can.', polish: 'Dull! Tap the sponge.',
};
const JOBS = ['wash', 'fuel', 'basket'];
const ALL = [...JOBS, 'rinse', 'dry', 'air', 'polish'];
/** A bike takes no fuel: its chain is oiled instead. */
export const forRide = (puzzle, ride) => ride.kind === 'bike'
  ? JSON.parse(JSON.stringify(puzzle), (_, v) => (v === 'fuel' ? 'oil' : v)) : puzzle;
const NAME = { wash: 'washer', rinse: 'shower', dry: 'fan', fuel: 'fuel pump', basket: 'snack stall', air: 'tyre pump', oil: 'oil can', polish: 'polisher' };
// Jobs that only make sense in this order.
const SENSE = ['wash', 'rinse', 'dry', 'polish'];
const sensible = list => String(list.filter(x => SENSE.includes(x))) === String(SENSE.filter(x => list.includes(x)));
// The machine: one bay per step, each 200 x 220, with a back layer behind Pip and a front layer over him.
const box = (inner, cls) => frame(inner, 200, 220, cls).replace('<svg ', '<svg preserveAspectRatio="xMidYMax meet" ');
const belt = '<rect x="-200" y="199" width="600" height="14" rx="7" class="f-stone"/>'
  + Array.from({ length: 9 }, (_, i) => `<circle cx="${12 + i * 22}" cy="206" r="4" class="f-ink"/>`).join('');
const gate = cls => `<path d="M8 200V26M192 200V26" class="s-wood" fill="none" stroke-width="9"/><rect x="2" y="14" width="196" height="22" rx="10" class="${cls}"/>`;
const brush = x => `<rect x="${x + 9}" y="34" width="6" height="34" class="f-stone"/><rect x="${x}" y="62" width="24" height="100" rx="12" class="f-sea"/>`
  + `<path d="M${x} 80h24M${x} 102h24M${x} 124h24M${x} 146h24" class="s-ink" stroke-width="3"/>`;
const BAYS = {
  wash: {
    back: gate('f-sea') + [50, 100, 150].map(x => `<rect x="${x - 10}" y="34" width="20" height="12" rx="4" class="f-stone"/>`).join(''),
    front: `<g class="brush left">${brush(2)}</g><g class="brush right">${brush(174)}</g>`
      + `<g class="spray">${[[52, 62], [74, 82], [100, 56], [126, 80], [150, 64], [88, 104], [118, 110]].map(([x, y]) => `<path d="M${x} ${y - 10}q8 12 0 15-8-3 0-15Z" class="f-sea"/>`).join('')}</g>`
      + `<g class="suds">${circles([[40, 150, 13], [62, 168, 10], [104, 92, 11], [140, 156, 14], [166, 134, 9], [96, 176, 12]], 'f-foam')}</g>`
      + '<path d="M4 188h192l-10 26H14Z" class="f-sea"/>' + circles([[30, 188, 8], [52, 190, 6], [150, 188, 9], [172, 191, 6]], 'f-foam'),
  },
  fuel: {
    back: gate('f-amber') + '<rect x="18" y="40" width="54" height="160" rx="10" class="f-amber"/><rect x="28" y="50" width="34" height="34" rx="6" class="f-foam"/>'
      + '<rect class="gauge f-leaf" x="33" y="54" width="24" height="26" rx="4"/>',
    front: '<g class="hose"><path d="M66 62q34 4 6 70" class="s-ink" fill="none" stroke-width="7" stroke-linecap="round"/><rect x="56" y="126" width="24" height="12" rx="5" class="f-ink"/></g>',
  },
  basket: {
    back: gate('f-plum') + '<path d="M100 36v12" class="s-ink" stroke-width="5"/>',
    front: '<g class="drop"><path d="M76 66q24-38 48 0" class="s-wood" fill="none" stroke-width="6"/>'
      + circles([[86, 62, 9], [101, 60, 10], [115, 63, 9]], 'f-plum') + '<path d="M70 66h60l-8 30H78Z" class="f-wood"/></g>',
  },
  rinse: {
    back: gate('f-sea') + [50, 100, 150].map(x => `<rect x="${x - 10}" y="34" width="20" height="12" rx="4" class="f-stone"/>`).join(''),
    front: `<g class="spray">${[[40, 62], [66, 84], [92, 58], [118, 82], [144, 62], [168, 90], [104, 110]].map(([x, y]) => `<path d="M${x} ${y - 10}q8 12 0 15-8-3 0-15Z" class="f-sea"/>`).join('')}</g>`,
  },
  dry: {
    back: gate('f-stone') + '<circle cx="100" cy="62" r="28" class="f-amber"/><path d="M72 62h56M100 34v56" class="s-ink" stroke-width="4"/>',
    front: '<g class="suds"><path d="M30 110q30-16 60 0M110 130q30-16 60 0M50 160q30-16 60 0" class="s-ink" fill="none" stroke-width="5"/></g>',
  },
  air: {
    back: gate('f-wood') + '<rect x="18" y="90" width="44" height="110" rx="10" class="f-stone"/><circle cx="40" cy="116" r="14" class="f-foam"/>',
    front: '<g class="hose"><path d="M62 130q26 0 16 54" class="s-ink" fill="none" stroke-width="7" stroke-linecap="round"/></g>',
  },
  oil: {
    back: gate('f-amber') + '<rect x="18" y="120" width="44" height="80" rx="8" class="f-wood"/><path d="M26 84h26l5 36H21Z" class="f-amber"/>',
    front: '<g class="hose"><path d="M50 92 84 128" class="s-ink" fill="none" stroke-width="6" stroke-linecap="round"/><path d="M88 134q8 12 0 15-8-3 0-15Z" class="f-sun"/></g>',
  },
  polish: {
    back: gate('f-pink'),
    front: '<g class="suds">' + [[44, 110], [100, 92], [156, 120], [130, 170]].map(([x, y]) => `<path d="M${x} ${y - 14}l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" class="f-sun"/>`).join('') + '</g>',
  },
  go: {
    back: gate('f-leaf') + [0, 1, 2, 3, 4, 5].map(i => `<path d="M${18 + i * 29} 36h26l-13 28Z" class="${i % 2 ? 'f-sun' : 'f-leaf'}"/>`).join(''),
    front: '',
  },
};
// The child's own ride in the bay: tyres on the belt, mud across its sides.
const car = (ride, muck) => box(belt + `<g transform="translate(12.5 94) scale(1.75)">${rideArt(ride)}</g>`
  + (muck ? `<g transform="translate(12 130) scale(1.1 .7)">${mud(muck)}</g>` : ''));
// Everybody stacked in a silly tower on top of Pip, in a new order each round.
const tower = (who = PALS, ride) => frame((ride ? at2(rideArt(ride), 0, 190, 1.6) : at2(pipArt(), 0, 180)) + at2(palArt(who[0]), 34, 100, 0.8) + at2(palArt(who[1]), 44, 40, 0.65)
  + at2(palArt(who[2]), 52, 0, 0.45) + at2(palArt(who[3]), 98, 130, 0.5), 160, 292);
const cap = s => s[0].toUpperCase() + s.slice(1);

// The plans: each turn a station takes one car. Tap cars to send them, then Go.
function turns(ctx, { cars, turns: limit, friends }) {
  const { scope, audio } = ctx;
  let at = cars.map(() => 0), used = 0, send = [], over = false;
  const who = cars.map((_, i) => (i ? friends[i - 1] : 'Pip'));
  const chips = cars.map(list => list.map(s => h('span', { class: 'job' }, draw(stepArt(s)), h('span', {}, STEPS[s].word))));
  const rows = cars.map((list, i) => button(scope, {
    class: 'carrow', 'aria-pressed': 'false', 'aria-label': `${who[i]}: ${list.map(s => STEPS[s].word).join(', then ')}`,
  }, el => toggle(i, el), h('span', { class: 'name' }, draw(i ? frame(palArt(who[i]), 100, 120) : frame(pipArt(), 160, 112)), h('span', {}, cap(who[i]))),
  h('span', { class: 'jobs' }, chips[i])));
  const dots = Array.from({ length: limit }, () => h('span', { class: 'turn' }));
  const count = h('p', { class: 'count' });
  const go = button(scope, { class: 'btn go' }, el => run(el), h('span', {}, 'Go!'));
  const again = button(scope, { class: 'btn quiet again', 'data-far': '' }, () => restart(), h('span', {}, 'Start again'));
  const list = h('div', { class: 'carrows' }, rows);
  const root = h('div', { class: `g g-wash mode-turns cars-${cars.length}` },
    h('div', { class: 'budget' }, count, h('div', { class: 'turns', 'aria-hidden': 'true' }, dots)), list, h('div', { class: 'moves' }, again, go));
  ctx.stage.append(root);
  nearTap(scope, root);
  ctx.guide(null);
  paint();
  ctx.tell(`Tap cars, then Go. Finish every job in ${limit} turns.`);
  guide();

  function paint() {
    count.textContent = `Turns left: ${limit - used}. One car per station.`;
    dots.forEach((d, i) => d.classList.toggle('spent', i < used));
    rows.forEach((r, i) => {
      r.setAttribute('aria-pressed', String(send.includes(i)));
      chips[i].forEach((c, k) => {
        c.classList.toggle('done', k < at[i]);
        c.classList.toggle('now', k === at[i]);
      });
    });
  }
  // Too few turns are left for the jobs still waiting, so only Start again helps.
  function stuck() { return plan(cars, at).turns > limit - used; }
  function startOver() {
    busy(ctx, again);
    ctx.tell('Not enough turns now. Tap Start again.');
  }
  function guide() {
    ctx.guide(step => {
      const best = plan(cars, at);
      const spare = send.find(i => !best.first?.includes(i));
      const want = best.turns > limit - used ? again
        : spare !== undefined ? rows[spare]
          : rows[best.first.find(i => !send.includes(i))] ?? go;
      if (step < 2) { point(scope, step, list); return list; }
      point(scope, step, want, [...rows, go, again]);
      return { el: want, answer: true };
    });
  }
  function clear() {
    ctx.guide(null);
    unpoint([...rows, go, again, list]);
  }
  function toggle(i, el) {
    if (over || at[i] >= cars[i].length) return busy(ctx, el);
    if (stuck()) return startOver();
    clear();
    if (send.includes(i)) send = send.filter(k => k !== i);
    else if (clash(cars, at, [...send, i])) {
      ctx.slip(el);
      ctx.tell(`The ${NAME[cars[i][at[i]]]} is taken. Pick another car.`);
      return guide();
    } else send.push(i);
    audio.tap();
    paint();
    guide();
  }
  function run(el) {
    if (over) return busy(ctx, el);
    if (stuck()) return startOver();
    if (!send.length) { busy(ctx, list); return ctx.tell('First tap a car to send.'); }
    clear();
    send.forEach(i => { at[i]++; });
    send = [];
    used++;
    audio.roll(0.8, true);
    paint();
    if (at.every((n, i) => n === cars[i].length)) {
      over = true;
      root.classList.add('won');
      ctx.good(el);
      audio.horn();
      ctx.tell('All cars are ready. What a plan!');
      return scope.after(1400, () => ctx.win(list));
    }
    if (stuck()) ctx.tell('Not enough turns now. Tap Start again.');
    else ctx.tell('Good. Tap the next cars, then Go.');
    guide();
  }
  function restart() {
    if (over) return;
    clear();
    at = cars.map(() => 0);
    used = 0;
    send = [];
    audio.tap();
    paint();
    ctx.tell('Fresh start. Try a different car first.');
    guide();
  }
}

// Jobs before GO, cards that hide, the odd station out; clue kinds; cars and jobs for the plans.
const PLAN = [
  { mode: 'line', jobs: 1 }, { mode: 'line', jobs: 2 }, { mode: 'line', jobs: 3 }, { mode: 'line', jobs: 4 },
  { mode: 'line', jobs: 4, hide: 2, extra: 1 },
  { mode: 'turns', cars: 2, jobs: 3, of: 3, spare: 1 },
  { mode: 'clue', jobs: 4, types: ['after', 'first', 'just'] },
  { mode: 'clue', jobs: 5, types: ['after', 'just', 'notfirst', 'notlast'] },
  { mode: 'turns', cars: 2, jobs: 4, of: 4 },
  { mode: 'turns', cars: 3, jobs: 3, of: 3 },
  { mode: 'turns', cars: 3, jobs: 4, of: 4 },
];
const planFor = level => PLAN[Math.min(level, 10)];

const perms = list => (list.length ? list.flatMap((x, i) => perms(list.filter((_, k) => k !== i)).map(p => [x, ...p])) : [[]]);
const HOLDS = {
  first: (c, o) => o[0] === c.a,
  notfirst: (c, o) => o[0] !== c.a,
  notlast: (c, o) => o.at(-1) !== c.a,
  after: (c, o) => o.indexOf(c.a) > o.indexOf(c.b),
  just: (c, o) => o.indexOf(c.a) === o.indexOf(c.b) + 1,
};
// "Tyres come", "Shine comes".
const verb = (c, one, many) => (['tyres', 'snacks'].includes(STEPS[c.a].word) ? many : one);
const SAY = {
  first: c => `${cap(STEPS[c.a].word)} ${verb(c, 'comes', 'come')} first.`,
  notfirst: c => `${cap(STEPS[c.a].word)} ${verb(c, 'is', 'are')} not first.`,
  notlast: c => `${cap(STEPS[c.a].word)} ${verb(c, 'is', 'are')} not just before go.`,
  after: c => `${cap(STEPS[c.a].word)} ${verb(c, 'comes', 'come')} after ${STEPS[c.b].word}.`,
  just: c => `${cap(STEPS[c.a].word)} ${verb(c, 'comes', 'come')} straight after ${STEPS[c.b].word}.`,
};
// Every order of the jobs that fits all the clues.
export const orders = (jobs, clues) => perms(jobs).filter(o => clues.every(c => HOLDS[c.t](c, o)));
function clueSet(rng, jobs, types) {
  const all = types.flatMap(t => jobs.flatMap(a => (t === 'after' || t === 'just' ? jobs.filter(b => b !== a).map(b => ({ t, a, b })) : [{ t, a }])));
  let clues = [];
  for (const c of shuffle(rng, all.filter(c => HOLDS[c.t](c, jobs)))) {
    const before = orders(jobs, clues).length;
    if (before === 1) break;
    if (orders(jobs, [...clues, c]).length < before) clues.push(c);
  }
  for (const c of [...clues]) {
    const rest = clues.filter(x => x !== c);
    if (orders(jobs, rest).length === 1) clues = rest;
  }
  return clues;
}

// One turn: the cars in \`send\` each do their next job. \`at\` counts the jobs each car has done.
export const clash = (cars, at, send) => new Set(send.map(i => cars[i][at[i]])).size !== send.length;
const moves = (cars, at) => {
  const open = cars.map((c, i) => i).filter(i => at[i] < cars[i].length);
  return Array.from({ length: 1 << open.length }, (_, m) => open.filter((_, k) => m & (1 << k)))
    .filter(send => send.length && !clash(cars, at, send));
};
// The fewest turns still needed, and the move that starts such a plan.
export function plan(cars, from = cars.map(() => 0)) {
  const seen = new Set([from.join()]);
  let layer = [[from, null]];
  for (let turns = 0; layer.length; turns++) {
    const hit = layer.find(([at]) => at.every((n, i) => n === cars[i].length));
    if (hit) return { turns, first: hit[1] };
    const next = [];
    for (const [at, first] of layer) {
      for (const send of moves(cars, at)) {
        const to = at.map((n, i) => n + (send.includes(i) ? 1 : 0));
        if (!seen.has(to.join())) { seen.add(to.join()); next.push([to, first ?? send]); }
      }
    }
    layer = next;
  }
  return { turns: Infinity, first: null };
}
// Turns taken by simply sending the top cars first. A hard round needs better than this.
export function greedy(cars) {
  const at = cars.map(() => 0);
  let turns = 0;
  for (; at.some((n, i) => n < cars[i].length); turns++) {
    const taken = new Set();
    cars.forEach((c, i) => { if (at[i] < c.length && !taken.has(c[at[i]])) { taken.add(c[at[i]]); at[i]++; } });
  }
  return turns;
}

function compose(rng, level) {
  const { mode, jobs, hide = 0, extra = 0, types, cars, of, spare = 0 } = planFor(level);
  const look = { muck: sample(rng, SPOTS.map((_, i) => i), 4), friends: shuffle(rng, PALS) };
  if (mode === 'turns') {
    for (;;) {
      const pool = ['wash', ...shuffle(rng, ALL.filter(x => x !== 'wash'))].slice(0, of);
      const list = Array.from({ length: cars }, () => shuffle(rng, pool).slice(0, jobs));
      if (!list.every(c => c.includes('wash'))) continue;
      const best = plan(list).turns;
      if (!spare && greedy(list) <= best) continue;
      if (spare && best === jobs) continue;
      return { mode, cars: list, turns: best + spare, stations: shuffle(rng, pool), ...look };
    }
  }
  let picked;
  if (level < 3) picked = shuffle(rng, JOBS).slice(0, jobs);
  else do picked = shuffle(rng, ALL).slice(0, jobs); while (!sensible(picked));
  const steps = [...picked, 'go'];
  const stations = shuffle(rng, [...steps, ...shuffle(rng, ALL.filter(x => !steps.includes(x))).slice(0, extra)]);
  const puzzle = { mode, steps, stations, ...look };
  if (hide) puzzle.hide = sample(rng, picked.map((_, i) => i), hide).sort();
  if (types) puzzle.clues = clueSet(rng, picked, types);
  return puzzle;
}

export default {
  id: 'wash',
  title: 'Wash, Fuel, GO!',
  family: 'cars',
  place: 'Leaf Lane Station',
  skill: 'Doing things in order, working an order out from clues, and planning shared stations.',
  tip: 'At bath time, ask what comes first, what comes next and what comes last.',
  free: false,
  top: 10,
  css: ['cars', 'wash'],
  voice: 'cars',
  paper: 'cars',
  close: 'All clean and home again.',
  ask: 'What do you do first in the morning?',

  make(level, rng) {
    return fresh(`wash${level}`, () => compose(rng, level));
  },

  verify(p, level) {
    const { mode, jobs, hide = 0, extra = 0, cars, of, spare = 0 } = planFor(level);
    const fail = why => { throw new Error(`wash: ${why}`); };
    const { steps, stations, muck, friends } = p;
    if (p.mode !== mode) fail('wrong kind of round');
    if (muck?.length !== 4 || new Set(muck).size !== 4 || muck.some(i => !SPOTS[i])) fail('wrong mud');
    if (friends?.length !== PALS.length || new Set(friends).size !== PALS.length || friends.some(f => !PALS.includes(f))) fail('wrong friends');
    if (mode === 'turns') {
      if (p.cars?.length !== cars || stations?.length !== of
        || p.cars.some(c => c.length !== jobs || new Set(c).size !== jobs || c.some(x => !stations.includes(x)) || !c.includes('wash'))) fail('wrong cars');
      if (p.turns !== plan(p.cars).turns + spare) fail('the turns are wrong');
      if (!spare && greedy(p.cars) <= p.turns) fail('nothing to plan');
      return true;
    }
    if (steps?.length !== jobs + 1 || steps[jobs] !== 'go' || new Set(steps).size !== steps.length
      || steps.slice(0, jobs).some(s => !ALL.includes(s))) fail('steps are wrong');
    if (stations?.length !== steps.length + extra || steps.some(s => !stations.includes(s))) fail('a station is missing');
    if (hide && (p.hide?.length !== hide || p.hide.some(i => !(i >= 0 && i < jobs)))) fail('wrong hidden cards');
    if (mode === 'clue') {
      const found = orders(steps.slice(0, jobs), p.clues ?? []);
      if (found.length !== 1 || String(found[0]) !== String(steps.slice(0, jobs))) fail('the clues do not give one order');
    }
    return true;
  },

  mount(ctx, puzzle) {
    if (puzzle.mode === 'turns') return turns(ctx, puzzle);
    const ride = cleanRide(ctx.ride);
    const { steps, stations, muck, friends, hide = [], clues } = forRide(puzzle, ride);
    const { scope, audio } = ctx;
    const single = ctx.level < 1;
    let at = 0, working = true;
    const cards = steps.map((s, i) => h('li', { class: 'card', 'aria-label': clues ? `Step ${i + 1}` : `Step: ${STEPS[s].word}` },
      clues ? h('span', { class: 'blank' }, String(i + 1)) : draw(stepArt(s)), i ? h('span', { class: 'then', 'aria-hidden': 'true' }) : null));
    const pip = draw(car(ride, steps.includes('wash') ? muck : null), 'car');
    const strip = side => h('div', { class: `strip ${side}` }, steps.map(s => h('div', { class: `bay ${s}` }, draw(box(BAYS[s][side])))));
    const back = strip('back'), front = strip('front');
    const lane = h('div', { class: 'lane', 'aria-hidden': 'true' }, back, pip, front);
    lane.style.setProperty('--n', String(steps.length));
    const buttons = stations.map(s => button(scope, { class: 'station', 'aria-label': cap(STEPS[s].word), 'data-step': s }, el => choose(s, el),
      draw(stepArt(s)), clues ? h('span', { class: 'word' }, STEPS[s].word) : null));
    const row = h('div', { class: 'stations' }, buttons);
    const list = clues ? h('ul', { class: 'clues' }, [...clues.map(c => h('li', {}, SAY[c.t](c))), h('li', {}, 'Go comes last.')]) : null;
    const pipHost = clues ? null : host(scope, el => replay(el));
    const root = h('div', { class: `g g-wash mode-${puzzle.mode} steps-${steps.length} pumps-${stations.length}` }, list, h('ol', { class: 'cards' }, cards), lane, row, pipHost);
    ctx.stage.append(root);
    // Pip in the bay answers a tap by showing the order again.
    scope.on(lane, 'click', () => replay(lane));
    nearTap(scope, root);
    ctx.guide(null);
    intro();

    // Only the card and station of the step in hand are on show for the youngest.
    function paint() {
      cards.forEach((c, i) => {
        c.classList.toggle('done', i < at);
        c.classList.toggle('now', i === at);
        c.classList.toggle('unseen', single && i > at);
      });
      buttons.forEach(b => b.classList.toggle('unseen', single && b.dataset.step !== steps[at]));
    }
    // Hidden cards turn over once the order has been shown.
    function cover(on) {
      hide.forEach(i => { if (i >= at) cards[i].classList.toggle('hidden', on); });
    }

    // The order is shown card by card; taps cannot hurry it.
    async function intro() {
      working = true;
      paint();
      if (clues) {
        ctx.tell('Read the clues. Tap the stations in order.');
      } else if (single) {
        ctx.tell(ASK[steps[0]]);
        nudge(scope, cards[at], 'hint', 1000);
      } else {
        cover(false);
        ctx.tell(steps.length > 4 ? 'Watch the cards. Remember their order.' : `${cap(steps.map(s => STEPS[s].word).join(', then '))}!`);
        for (let i = 0; i < cards.length; i++) {
          cards.forEach((c, j) => c.classList.toggle('now', i === j));
          audio.note(i, 0.3);
          await scope.wait(900);
        }
        if (hide.length) await scope.wait(1500);
        cover(true);
        paint();
        if (steps.length > 4) ctx.tell(hide.length ? 'Two cards hid. Tap all stations in order.' : 'Tap the stations in the card order.');
      }
      working = false;
      guide();
    }
    function replay(el) {
      if (working || clues || at >= steps.length) return busy(ctx, el);
      ctx.guide(null);
      unpoint([...buttons, row]);
      intro();
    }

    function guide() {
      ctx.guide(step => {
        const target = buttons.find(b => b.dataset.step === steps[at]);
        // With one station on show there is nothing to give away.
        if (single) { point(scope, step, target); return target; }
        if (step < 2) { point(scope, step, row); return row; }
        point(scope, step, target, buttons, () => nudge(scope, cards[at], 'hint', 1000));
        return { el: target, answer: true };
      });
    }

    async function choose(s, el) {
      if (working || el.classList.contains('unseen') || el.getAttribute('aria-disabled')) return busy(ctx, el);
      const want = steps[at];
      if (s !== want) {
        ctx.slip(el);
        ctx.tell(clues ? `Not yet. Check the ${STEPS[s].word} clues again.`
          : cards[at].classList.contains('hidden') ? 'Not that one. Tap Watch again to see.' : `Not yet. ${ASK[want]}`);
        nudge(scope, pip, 'cough', 600);
        return;
      }
      working = true;
      ctx.guide(null);
      unpoint([...buttons, row]);
      if (clues || cards[at].classList.contains('hidden')) {
        cards[at].classList.remove('hidden');
        cards[at].replaceChildren(draw(stepArt(s)));
      }
      lane.style.setProperty('--at', String(at));
      lane.classList.add('rolling');
      audio.roll(0.8, true);
      await scope.wait(at ? 900 : 300);
      lane.classList.remove('rolling');
      const bay = [back.children[at], front.children[at]];
      bay.forEach(x => x?.classList.add('working'));
      el.classList.add('working');
      if (s === 'go') lane.classList.add('away');
      audio[STEPS[s].sound](1);
      if (s === 'wash') root.classList.add('clean');
      ctx.tell(STEPS[s].done);
      ctx.good(el);
      await scope.wait(s === 'go' ? 900 : 1300);
      el.classList.remove('working');
      bay.forEach(x => x?.classList.replace('working', 'used'));
      el.classList.add('used');
      el.append(pic('check', 'tick'));
      el.setAttribute('aria-disabled', 'true');
      cards[at].append(pic('check', 'tick'));
      at++;
      if (at < steps.length) {
        paint();
        working = false;
        guide();
        return;
      }
      cards.forEach(c => { c.classList.add('done'); c.classList.remove('now'); });
      lane.replaceChildren(draw(tower(friends, ride), 'tower'));
      root.classList.add('won');
      pipHost?.remove();
      scope.after(1200, () => ctx.win(lane));
    }
  },

  art: () => frame(`${at2(STEPS.wash.art, 0, 20, 0.7)}${at2(pipArt(), 44, 20, 0.7)}`, 160, 110),
  scene: () => sceneArt('Friends stacked in a silly tower on Pip', at2(tower(), 130, 6, 0.8) + at2(STEPS.basket.art, 280, 150, 0.8)),
};
