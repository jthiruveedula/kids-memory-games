// Park Pip!  Skill: remembering where something went, over a short wait.
// Core loop: Pip hosts; watch a friend roll into a garage, the covers close, tap the right door.
// Machine: a row of treehouse garages with sliding covers; each roof has its own colour and shape.
// Feedback: a wrong door opens on an empty garage ("Not here!"); the right one lights the treehouse.
// Ramp: 2 doors -> 3 -> two friends -> three friends, asked twice -> doors swap places -> five doors
// -> "just right of the owl" -> two-step clues after swaps -> fill every garage from written clues.
// (This file also holds the small helpers the car games share.)
import { h, draw, button, nearest, nudge, pic } from '../engine/dom.js';
import { one, shuffle, int } from '../engine/random.js';
import { art as frame, pipArt, palArt, wheelArt, crewArt, sceneArt, at2, point, unpoint, fresh, PALS } from '../pals.js';

const SIGNS = { circle: 'coral', triangle: 'blue', square: 'amber', star: 'purple', heart: 'leaf' };
const SIGN_ART = {
  circle: '<circle cx="50" cy="20" r="11" class="f-foam"/>',
  triangle: '<path d="M50 8 63 31H37Z" class="f-foam"/>',
  square: '<rect x="40" y="10" width="21" height="21" rx="3" class="f-foam"/>',
  star: '<path d="M50 6l4 9 10 1-7 7 2 11-9-5-9 5 2-11-7-7 10-1Z" class="f-foam"/>',
  heart: '<path d="M50 33C35 24 37 9 45 9q4 0 5 5 1-5 5-5c8 0 10 15-5 24Z" class="f-foam"/>',
};
const stretch = markup => markup.replace('<svg ', '<svg preserveAspectRatio="none" ');
const roof = sign => stretch(frame(`<path d="M1 39 50 2l49 37Z" class="f-${SIGNS[sign]}"/>`, 100, 40, 'roof'));
const badge = sign => frame(SIGN_ART[sign], 100, 40);
const rider = who => frame(`${palArt(who)}<rect x="6" y="112" width="88" height="10" rx="5" class="f-wood"/>${wheelArt(24, 124, 11)}${wheelArt(76, 124, 11, 'heart')}`, 100, 136);

// Every tap is answered, also while something is moving.
export function busy(ctx, el) {
  if (!el) return;
  if (ctx.busy) return ctx.busy(el);
  ctx.audio.tap();
  nudge(ctx.scope, el, 'wiggle', 400);
}
// A tap that lands within 24px of a button counts for it. Buttons marked data-far (All done) never take one.
export function nearTap(scope, root, miss) {
  scope.on(root, 'click', e => {
    if (e.target?.closest?.('button')) return;
    const best = nearest(root, e.clientX, e.clientY);
    e.preventDefault?.();
    if (best) best.click(); else miss?.();
  });
}
// Pip the host and a picture button; either one plays the watching part again.
export const host = (scope, again) => h('div', { class: 'host' },
  button(scope, { class: 'pip-host', 'aria-label': 'Pip' }, again, draw(frame(pipArt(), 160, 112))),
  button(scope, { class: 'btn quiet watch', 'aria-label': 'Watch again' }, again, pic('eye'), h('span', {}, 'Watch again')));
const lamps = bays => bays.map((s, i) => {
  const x = 170 + (i - (bays.length - 1) / 2) * 38;
  return `<circle cx="${x}" cy="84" r="15" class="f-sand"/><g class="lamp"><circle cx="${x}" cy="84" r="15" class="f-sun"/></g>`
    + `<path d="M${x - 15} 84h30M${x} 69v30" class="s-wood" stroke-width="3"/>`;
}).join('');
// A tree with a hut in it: crown, trunk, roof, windows that light up and a ladder.
const tree = bays => frame('<rect x="150" y="100" width="40" height="40" class="f-wood"/>'
  + '<circle cx="112" cy="62" r="46" class="f-moss"/><circle cx="228" cy="62" r="46" class="f-moss"/><circle cx="170" cy="46" r="46" class="f-leaf"/>'
  + '<rect x="108" y="60" width="124" height="50" rx="8" class="f-wood"/><path d="M96 64 170 22l74 42Z" class="f-coral"/>'
  + lamps(bays) + '<path d="M218 110v30M236 110v30M218 118h18M218 130h18" class="s-wood" fill="none" stroke-width="4"/>'
  + '<path d="M20 138h300" class="s-moss" stroke-width="6" stroke-linecap="round"/>'
  + `<g class="party">${at2(palArt('lion'), 24, 62, 0.62)}${at2(pipArt(), 250, 92, 0.42)}${at2(palArt('turtle'), 76, 72, 0.54)}</g>`, 340, 142, 'tree');

// One garage: a room behind a sliding door, under a roof with its own colour and shape.
function garage(scope, s, content, tap, sheer) {
  return button(scope, { class: `bay${sheer ? ' sheer' : ''}`, 'aria-label': `${SIGNS[s]} ${s} garage`, 'aria-disabled': 'true' }, tap,
    h('span', { class: 'room' }, content, h('span', { class: 'shutter' }, h('span', { class: 'door' }, draw(badge(s), 'sign')))),
    h('span', { class: 'top' }, draw(roof(s), 'peak'), draw(badge(s), 'badge')));
}

// The clue rounds: every garage stands open and empty; tap a friend, then the garage.
function clues(ctx, puzzle) {
  const { scope, audio } = ctx;
  const { bays, riders, spots } = puzzle;
  const placed = new Set();
  let held = null, done = false;
  const slots = bays.map(() => h('span', { class: 'slot' }));
  const doors = bays.map((s, i) => garage(scope, s, slots[i], el => put(i, el), false));
  doors.forEach(d => d.removeAttribute('aria-disabled'));
  const row = h('div', { class: 'bays' }, doors);
  const list = h('ul', { class: 'clues' }, puzzle.clues.map(c => h('li', {}, SAY[c.t](c))));
  const friends = riders.map((who, i) => button(scope, { class: 'friend', 'aria-label': cap(who), 'aria-pressed': 'false' }, el => take(i, el),
    draw(rider(who), 'rider'), h('span', {}, cap(who))));
  const tray = h('div', { class: 'friends' }, friends);
  const ends = h('div', { class: 'ends', 'aria-hidden': 'true' }, h('span', {}, '◀ Left'), h('span', {}, 'Right ▶'));
  const root = h('div', { class: `g g-park clue-round doors-${bays.length}` }, list, h('div', { class: 'street' }, ends, row), tray);
  ctx.stage.append(root);
  nearTap(scope, root);
  ctx.guide(null);
  ctx.tell('Look at the clues. Tap a friend, then a garage.');
  guide();

  function guide() {
    ctx.guide(step => {
      const i = held ?? riders.findIndex((_, k) => !placed.has(k));
      const el = held === null ? friends[i] : doors[spots[i]];
      if (step < 2) { const zone = held === null ? tray : row; point(scope, step, zone); return zone; }
      point(scope, step, el, held === null ? friends : doors);
      return { el, answer: true };
    });
  }
  function take(i, el) {
    if (done || placed.has(i)) return busy(ctx, el);
    ctx.guide(null);
    unpoint([...friends, ...doors, tray, row]);
    held = i;
    friends.forEach((f, k) => f.setAttribute('aria-pressed', String(k === i)));
    audio.tap();
    ctx.tell(`Now tap the garage for the ${riders[i]}.`);
    guide();
  }
  function put(i, el) {
    if (done) return busy(ctx, el);
    if (held === null) { busy(ctx, tray); return ctx.tell('First tap a friend below.'); }
    if (spots[held] !== i) {
      ctx.slip(el);
      ctx.tell(`Not there. Read the ${riders[held]} clues again.`);
      return;
    }
    unpoint([...friends, ...doors, tray, row]);
    slots[i].replaceChildren(draw(rider(riders[held]), 'car rider'));
    el.setAttribute('aria-label', `${el.getAttribute('aria-label')}, ${riders[held]}`);
    friends[held].setAttribute('aria-disabled', 'true');
    friends[held].setAttribute('aria-pressed', 'false');
    placed.add(held);
    held = null;
    ctx.good(el);
    if (placed.size < riders.length) { ctx.tell('Yes! Tap the next friend.'); return guide(); }
    done = true;
    ctx.guide(null);
    root.classList.add('won');
    audio.horn();
    ctx.tell('Every clue fits. Everybody is home!');
    row.setAttribute('data-praise', 'Everybody is home!');
    scope.after(1400, () => ctx.win(row));
  }
}

// Doors, friends, swaps, how many questions, and the kinds of question or clue.
const PLAN = [
  { n: 2, m: 1 },
  { n: 3, m: 1 },
  { n: 3, m: 2 },
  { n: 4, m: 3, asks: 2 },
  { n: 4, m: 2, swaps: 2 },
  { n: 5, m: 3, swaps: 3, asks: 2 },
  { n: 5, m: 3, asks: 2, types: ['right', 'left'] },
  { n: 5, m: 4, swaps: 2, asks: 2, types: ['right2', 'left2', 'between'] },
  { n: 4, m: 4, logic: ['sign', 'just', 'next', 'end'] },
  { n: 5, m: 5, logic: ['just', 'next', 'left', 'end'] },
  { n: 5, m: 5, logic: ['next', 'left', 'apart', 'between', 'inner'], need: ['apart', 'between'] },
];
const planFor = level => PLAN[Math.min(level, 10)];

const orders = n => (n ? orders(n - 1).flatMap(p => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])) : [[]]);
// at: friend -> garage number. Each clue is true or false of one full parking.
const HOLDS = {
  sign: (c, at, p) => p.bays[at[c.a]] === c.s,
  end: (c, at, p) => at[c.a] === 0 || at[c.a] === p.bays.length - 1,
  inner: (c, at, p) => !HOLDS.end(c, at, p),
  just: (c, at) => at[c.b] - at[c.a] === 1,
  left: (c, at) => at[c.a] < at[c.b],
  next: (c, at) => Math.abs(at[c.a] - at[c.b]) === 1,
  apart: (c, at) => Math.abs(at[c.a] - at[c.b]) > 1,
  between: (c, at) => (at[c.a] - at[c.b]) * (at[c.a] - at[c.d]) < 0,
};
// Every parking that fits all the clues, as garage numbers in rider order.
export function solve(p) {
  return orders(p.bays.length).filter(o => {
    const at = Object.fromEntries(p.riders.map((who, i) => [who, o[i]]));
    return p.clues.every(c => HOLDS[c.t](c, at, p));
  });
}
const cap = s => s[0].toUpperCase() + s.slice(1);
const SAY = {
  sign: c => `${cap(c.a)} is in the ${c.s} garage.`,
  end: c => `${cap(c.a)} is at one end.`,
  inner: c => `${cap(c.a)} is not at an end.`,
  just: c => `${cap(c.a)} is just left of ${cap(c.b)}.`,
  left: c => `${cap(c.a)} is somewhere left of ${cap(c.b)}.`,
  next: c => `${cap(c.a)} is next to ${cap(c.b)}.`,
  apart: c => `${cap(c.a)} is not next to ${cap(c.b)}.`,
  between: c => `${cap(c.a)} is between ${cap(c.b)} and ${cap(c.d)}.`,
};
// True clues are added until one parking is left, then every clue that is not needed goes.
function clueSet(rng, p, types) {
  const at = Object.fromEntries(p.riders.map((who, i) => [who, p.spots[i]]));
  const all = [];
  for (const t of types) {
    for (const a of p.riders) {
      if (t === 'sign') all.push({ t, a, s: p.bays[at[a]] });
      else if (t === 'end' || t === 'inner') all.push({ t, a });
      else for (const b of p.riders) {
        if (a === b) continue;
        if (t !== 'between') all.push({ t, a, b });
        else for (const d of p.riders) if (d !== a && d > b) all.push({ t, a, b, d });
      }
    }
  }
  let clues = [];
  for (const c of shuffle(rng, all.filter(c => HOLDS[c.t](c, at, p)))) {
    if (c.t === 'sign' && clues.some(x => x.t === 'sign')) continue;
    const before = solve({ ...p, clues }).length;
    if (before === 1) break;
    if (solve({ ...p, clues: [...clues, c] }).length < before) clues.push(c);
  }
  for (const c of [...clues]) {
    const rest = clues.filter(x => x !== c);
    if (solve({ ...p, clues: rest }).length === 1) clues = rest;
  }
  return clues;
}

// Where each door stands after the swaps: place -> the door that was built there.
export const standing = p => p.swaps.reduce((o, [i, j]) => { [o[i], o[j]] = [o[j], o[i]]; return o; }, p.bays.map((_, i) => i));
// The door (by the place it was built) that answers a question, or -1 when there is no single one.
export function target(p, ask) {
  const order = standing(p);
  const place = who => order.indexOf(p.spots[p.riders.indexOf(who)]);
  const a = place(ask.a);
  const step = { who: 0, right: 1, left: -1, right2: 2, left2: -2 }[ask.t];
  if (ask.t !== 'between') return order[a + step] ?? -1;
  const b = place(ask.b);
  return Math.abs(a - b) === 2 ? order[(a + b) / 2] : -1;
}
const QUESTION = {
  who: q => `Where did the ${q.a} go? Tap a door.`,
  right: q => `Tap the door just right of the ${q.a}.`,
  left: q => `Tap the door just left of the ${q.a}.`,
  right2: q => `Tap the door two doors right of the ${q.a}.`,
  left2: q => `Tap the door two doors left of the ${q.a}.`,
  between: q => `Tap the door between the ${q.a} and ${q.b}.`,
};

function compose(rng, level) {
  const { n, m, swaps = 0, asks = 1, types = ['who'], logic, need } = planFor(level);
  const signs = level < 3 ? Object.keys(SIGNS).slice(0, 3) : Object.keys(SIGNS);
  const p = {
    bays: shuffle(rng, signs).slice(0, n),
    riders: shuffle(rng, PALS).slice(0, m),
    spots: shuffle(rng, Array.from({ length: n }, (_, i) => i)).slice(0, m),
    wait: level >= 1 ? 2500 : 1500,
    sheer: level < 1,
    swaps: [],
    asks: [],
  };
  if (logic) {
    const clues = clueSet(rng, p, logic);
    // The last level always asks for one of its hardest kinds of clue.
    return need && !clues.some(c => need.includes(c.t)) ? compose(rng, level) : { ...p, clues };
  }
  for (let i = 0; i < swaps; i++) {
    let pair;
    do pair = shuffle(rng, p.bays.map((_, k) => k)).slice(0, 2).sort((a, b) => a - b);
    while (String(pair) === String(p.swaps.at(-1)));
    p.swaps.push(pair);
  }
  const pool = shuffle(rng, types.flatMap(t => p.riders.flatMap(a => (t === 'between'
    ? p.riders.filter(b => b > a).map(b => ({ t, a, b }))
    : [{ t, a }]))));
  const hit = new Set();
  for (const q of pool) {
    const door = target(p, q);
    if (p.asks.length === asks || door < 0 || hit.has(door)) continue;
    hit.add(door);
    p.asks.push(q);
  }
  return p.asks.length === asks ? p : compose(rng, level);
}

export default {
  id: 'park',
  title: 'Park Pip!',
  family: 'cars',
  place: 'Treehouse Garage',
  skill: 'Remembering where friends parked, even when doors swap places, then working it out from clues.',
  tip: 'Hide a toy car under one of two cups, wait a moment, and ask which cup it is under.',
  free: false,
  top: 10,
  css: ['cars', 'park'],
  voice: 'cars',
  paper: 'cars',
  close: 'Everybody is home. Good night, garage.',
  ask: 'Where does your favourite toy sleep?',

  make(level, rng) {
    return fresh(`park${level}`, () => compose(rng, level));
  },

  verify(p, level) {
    const { n, m, swaps = 0, asks = 1, logic, need } = planFor(level);
    const { bays, riders, spots, wait, sheer } = p;
    const fail = why => { throw new Error(`park: ${why}`); };
    if (bays?.length !== n || new Set(bays).size !== n || bays.some(b => !SIGNS[b])) fail('wrong garages');
    if (riders?.length !== m || new Set(riders).size !== m || riders.some(r => !PALS.includes(r))) fail('unknown rider');
    if (spots?.length !== m || new Set(spots).size !== m || spots.some(s => !Number.isInteger(s) || s < 0 || s >= n)) fail('no such door');
    if (wait !== (level >= 1 ? 2500 : 1500) || sheer !== level < 1) fail('wrong cover');
    if (logic) {
      const found = solve(p);
      if (found.length !== 1 || String(found[0]) !== String(spots)) fail('the clues do not give one parking');
      if (need && !p.clues.some(c => need.includes(c.t))) fail('too easy a clue set');
      return true;
    }
    if (p.swaps?.length !== swaps || p.swaps.some(([i, j]) => !(i >= 0 && j > i && j < n))) fail('wrong swaps');
    if (p.asks?.length !== asks || p.asks.some(q => !QUESTION[q.t] || !riders.includes(q.a) || target(p, q) < 0)) fail('a question has no single door');
    if (new Set(p.asks.map(q => target(p, q))).size !== asks) fail('two questions share a door');
    return true;
  },

  mount(ctx, puzzle) {
    if (puzzle.clues) return clues(ctx, puzzle);
    const { scope, audio } = ctx;
    const { bays, riders, spots, wait, sheer, swaps, asks } = puzzle;
    let phase = 'watch', now = 0;
    const found = new Set();
    // Watching is never cut short: taps only wiggle.
    const rest = ms => scope.wait(ms);
    const top = h('div', { class: 'house' }, draw(tree(bays)));
    const inside = bays.map((s, i) => {
      const r = spots.indexOf(i);
      return r < 0 ? h('span', { class: 'empty unseen' }, 'Empty') : draw(rider(riders[r]), 'car away rider');
    });
    const doors = bays.map((s, i) => garage(scope, s, inside[i], el => choose(i, el), sheer));
    const leaf = h('div', { class: 'drive', 'aria-hidden': 'true' });
    const row = h('div', { class: 'bays' }, doors);
    const pip = host(scope, el => replay(el));
    // What to do now, in a picture and two words: eyes while watching, a down arrow on your turn.
    const cue = h('div', { class: 'cue', 'aria-hidden': 'true' });
    const show = (icon, words) => cue.replaceChildren(pic(icon), h('span', {}, words));
    const root = h('div', { class: `g g-park doors-${bays.length}` }, top, cue, row, leaf, pip);
    ctx.stage.append(root);
    nearTap(scope, root, () => { if (phase !== 'find') busy(ctx, row); });
    const question = () => QUESTION[asks[now].t](asks[now]);
    const goal = () => target(puzzle, asks[now]);
    const watching = () => {
      phase = 'watch';
      root.classList.remove('turn');
      show('eye', 'Watch…');
    };
    const turn = () => {
      phase = 'find';
      root.classList.add('turn');
      show('down', 'Your turn!');
      ctx.tell(question());
      guide();
    };

    ctx.guide(null);
    play();

    function guide() {
      // The first hint shows only that doors can be tapped; later ones give the answer away.
      ctx.guide(step => {
        if (step < 2) { point(scope, step, row); return row; }
        const door = doors[goal()];
        point(scope, step, door, doors);
        return { el: door, answer: true };
      });
    }

    // Two doors trade places where the child can see it.
    async function swap(order, [i, j]) {
      const a = order[i], b = order[j];
      const dx = (b.offsetLeft - a.offsetLeft) || 0, dy = (b.offsetTop - a.offsetTop) || 0;
      for (const [el, way] of [[a, 1], [b, -1]]) {
        el.style.setProperty('--dx', `${dx * way}px`);
        el.style.setProperty('--dy', `${dy * way}px`);
        el.classList.add('swapping');
      }
      audio.roll(0.8, true);
      await rest(900);
      [order[i], order[j]] = [b, a];
      a.classList.remove('swapping');
      b.classList.remove('swapping');
      row.append(...order);
      await rest(300);
    }

    async function play() {
      watching();
      const order = [...doors];
      row.append(...order);
      ctx.tell(riders.length > 1 ? 'Watch where each friend parks.' : `Watch the ${riders[0]}…`);
      await rest(400);
      spots.forEach(i => { doors[i].classList.remove('shut'); inside[i].classList.remove('away'); });
      audio.vroom(0.8);
      // drive in, then stay in full view
      await rest(2400 + 500 * (riders.length - 1));
      doors.forEach((d, i) => d.classList.toggle('shut', !found.has(i)));
      audio.thud();
      ctx.tell(swaps.length ? 'Shh! Now watch the doors swap.' : 'Shh! The doors are closed.');
      await rest(swaps.length ? 900 : 0);
      for (const pair of swaps) await swap(order, pair);
      if (!sheer) leaf.classList.add('drift');
      await rest(wait);
      leaf.classList.remove('drift');
      doors.forEach((d, i) => { if (!found.has(i)) d.removeAttribute('aria-disabled'); });
      turn();
    }

    function replay(el) {
      if (phase !== 'find') return busy(ctx, el);
      ctx.guide(null);
      unpoint([...doors, row]);
      doors.forEach(d => d.setAttribute('aria-disabled', 'true'));
      play();
    }

    function choose(i, el) {
      if (phase !== 'find' || el.getAttribute('aria-disabled')) return busy(ctx, el);
      el.classList.remove('shut');
      if (i !== goal()) {
        el.setAttribute('aria-disabled', 'true');
        inside[i].classList.remove('unseen');
        ctx.slip(el);
        const who = riders[spots.indexOf(i)];
        ctx.tell(`${who ? `That is the ${who}.` : 'That one is empty.'} Try another door.`);
        scope.after(1800, () => {
          if (phase === 'done' || found.has(i)) return;
          el.classList.add('shut');
          el.removeAttribute('aria-disabled');
        });
        return;
      }
      found.add(i);
      inside[i].classList.remove('unseen');
      el.setAttribute('aria-disabled', 'true');
      ctx.guide(null);
      unpoint([...doors, row]);
      ctx.good(el);
      if (now + 1 < asks.length) {
        now++;
        ctx.tell(question());
        return guide();
      }
      phase = 'done';
      root.classList.add('won');
      root.classList.remove('turn');
      cue.replaceChildren();
      audio.horn();
      const who = riders[spots.indexOf(i)];
      ctx.tell(who && asks[now].t === 'who' ? `You found the ${who}! Lights on!` : 'That is the one! Lights on!');
      el.setAttribute('data-praise', who && asks[now].t === 'who' ? `You found the ${who}!` : 'You found the door!');
      scope.after(1400, () => ctx.win(el));
    }
  },
  art: () => frame(`<path d="M14 56 80 6l66 50Z" class="f-coral"/><rect x="28" y="56" width="104" height="64" rx="8" class="f-wood"/>${at2(pipArt(), 34, 62, 0.58)}`, 160, 120),
  scene: () => sceneArt('Pip and friends by the lit treehouse garage',
    `<rect x="90" y="30" width="220" height="100" rx="20" class="f-wood"/>${[130, 200, 270].map((x, i) => `<circle cx="${x}" cy="72" r="24" class="f-${['sun', 'amber', 'sun'][i]}"/>`).join('')}${at2(crewArt(['lion', 'elephant']), 20, 108, 1)}`),
};
