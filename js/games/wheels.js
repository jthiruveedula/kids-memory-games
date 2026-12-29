// Count My Wheels!  Skill: counting, one number word for each thing.
// Core loop: tap a wheel, it pops onto the next empty hub and one dot fills.
// Machine: a jacked-up Pip (with a picnic trailer for three) waiting for wheels, then a horn.
// Feedback: a rising note and the spoken count; the spare wheel is politely sent home.
// Ramp: level 0 = one or two wheels; level 1 = two or three; level 2 = two or three and a spare to send back.
// From level 3, whole vehicles: 3 count them all, 4 make a total, 5 how many of one kind,
// 6 a total with a set number of vehicles, 7 wheels left over, 8 two totals at once,
// 9 and 10 the same with a picture rule between two kinds.
import { h, draw, button, nudge, pic } from '../engine/dom.js';
import { shuffle, int, one } from '../engine/random.js';
import { art as frame, pipArt, palArt, wheelArt, sceneArt, at2, point, unpoint, fresh, PALS } from '../pals.js';
import { busy, nearTap } from './park.js';

const WORDS = ['One', 'Two', 'Three'];
const HUBS = ['star', 'heart'];
const HORN = '<path d="M14 40h18l34-22v64L32 60H14Z" class="f-amber"/><path d="M76 32q14 18 0 36M86 22q22 28 0 56" class="s-ink" fill="none" stroke-width="6" stroke-linecap="round"/>';

// The car, its empty hubs, and two friends waiting out of sight.
function machine(hubs, friends, sun) {
  const n = hubs.length;
  const long = n > 2;
  const w = long ? 340 : 196;
  const px = long ? 165 : 18;
  // With only one wheel to find, the back one is already on.
  const xs = long ? [76, px + 40, px + 120] : n === 2 ? [px + 40, px + 120] : [px + 120];
  const already = n === 1 ? wheelArt(px + 40, 170, 20, hubs[0]) : '';
  const trailer = long
    ? '<path d="M140 150h40" class="s-wood" stroke-width="7"/><rect x="10" y="128" width="132" height="40" rx="10" class="f-wood"/>'
      + '<path d="M16 142h120" class="s-sand" stroke-width="4"/>'
    : '';
  const slots = xs.map((x, i) => `<circle cx="${x}" cy="170" r="19" class="f-foam s-ink slot" stroke-width="3" stroke-dasharray="7 6"/>`
    + `<g class="fitted">${wheelArt(x, 170, 20, hubs[i])}</g>`).join('');
  const party = `<g class="party">${at2(palArt(friends[0]), w / 2 - 88, 0, 0.75)}${at2(palArt(friends[1]), w / 2 + 14, 0, 0.75)}</g>`;
  const sky = `<circle cx="${[16, w / 2, w - 16][sun]}" cy="16" r="12" class="f-sun"/>`;
  return frame(sky + `<path d="M4 194h${w - 8}" class="s-moss" stroke-width="8" stroke-linecap="round"/>`
    + `<g class="rig">${party}${trailer}${at2(pipArt({ wheels: false }), px, 80)}${already}${slots}</g>`, w, 200);
}

// --- Levels 3 and up: whole vehicles, seen from above so every wheel can be counted ---
export const WHEELS = { bike: 2, trike: 3, car: 4, truck: 6 };
const PLURAL = { bike: 'bikes', trike: 'trikes', car: 'cars', truck: 'trucks' };
const at = (x, y) => wheelArt(x, y, 13, 'star');
const body = (x, y, w, hgt, cls) => `<rect x="${x}" y="${y}" width="${w}" height="${hgt}" rx="9" class="${cls} s-ink" stroke-width="4"/>`;
const SHAPE = {
  bike: '<path d="M28 40h64M80 40l10-18M38 30v20" fill="none" class="s-ink" stroke-width="6" stroke-linecap="round"/>' + at(22, 40) + at(98, 40),
  trike: '<path d="M30 18v44L92 40Z" class="f-leaf s-ink" stroke-width="4" stroke-linejoin="round"/>' + at(30, 16) + at(30, 64) + at(98, 40),
  car: body(20, 22, 80, 36, 'f-sea') + at(30, 16) + at(90, 16) + at(30, 64) + at(90, 64),
  truck: body(8, 22, 104, 36, 'f-amber') + [22, 58, 98].map(x => at(x, 16) + at(x, 64)).join(''),
};
const vehicle = kind => frame(SHAPE[kind], 120, 80);
const loose = n => frame(Array.from({ length: n }, (_, i) => at(16 + (i % 9) * 30, 16 + Math.floor(i / 9) * 30)).join(''), 272, Math.ceil(n / 9) * 30 + 2);

export const PLANS = {
  3: { mode: 'sum' },
  4: { mode: 'build', sets: [['bike', 'trike', 'car'], ['bike', 'trike'], ['bike', 'car'], ['trike', 'car']], total: [6, 16] },
  5: { mode: 'groups' },
  6: { mode: 'build', sets: [['bike', 'trike', 'car'], ['bike', 'car', 'truck'], ['trike', 'car', 'truck']], k: [3, 4] },
  7: { mode: 'spare' },
  8: { mode: 'build', sets: [['bike', 'car'], ['trike', 'car'], ['bike', 'truck']], k: [5, 8] },
  9: { mode: 'build', sets: [['bike', 'trike', 'car']], k: [6, 8], rels: [['more', 'bike', 'car'], ['more', 'trike', 'car'], ['more', 'car', 'bike']] },
  10: { mode: 'build', sets: [['bike', 'trike', 'car', 'truck']], k: [7, 9], rels: [['twice', 'bike', 'truck'], ['twice', 'car', 'bike'], ['twice', 'trike', 'car']] },
};
const wheelsIn = list => list.reduce((n, v) => n + WHEELS[v], 0);
const many = (list, kind) => list.filter(v => v === kind).length;
const ruled = (list, rel) => {
  if (!rel) return true;
  const [type, a, b] = rel, x = many(list, a), y = many(list, b);
  return y > 0 && (type === 'more' ? x > y : x === 2 * y);
};
export const solved = (p, list) => wheelsIn(list) === p.target && (!p.k || list.length === p.k) && ruled(list, p.rel);
// Every way to fill the yard, as lists of vehicles.
export function solutions(p) {
  const out = [];
  const grow = (i, list) => {
    if (i === p.kinds.length) {
      if (solved(p, list)) out.push(list);
      return;
    }
    const kind = p.kinds[i];
    for (let next = list; wheelsIn(next) <= p.target && (!p.k || next.length <= p.k); next = [...next, kind]) grow(i + 1, next);
  };
  grow(0, []);
  return out;
}
export const answerOf = p => p.mode === 'sum' ? wheelsIn(p.shown)
  : p.mode === 'groups' ? p.target / WHEELS[p.kind] : p.target % WHEELS[p.kind];
function choicesFor(rng, p) {
  const right = answerOf(p);
  const near = [right - 2, right - 1, right + 1, right + 2, right + 3].filter(x => x >= 0);
  return [right, ...shuffle(rng, near).slice(0, 2)].sort((a, b) => a - b);
}
function compose(rng, level) {
  const plan = PLANS[level], { mode } = plan;
  if (mode === 'build') {
    const kinds = one(rng, plan.sets);
    const rel = plan.rels ? one(rng, plan.rels) : null;
    const k = plan.k ? int(rng, ...plan.k) : 0;
    // Build a real answer first, so there is always one.
    for (let i = 0; i < 400; i++) {
      const list = Array.from({ length: k || int(rng, 2, 5) }, () => one(rng, kinds));
      const p = { mode, kinds, k, rel, target: wheelsIn(list) };
      // Never all of one kind, and never more than a child can see at once.
      if (new Set(list).size < 2 || !ruled(list, rel)) continue;
      if (plan.total && (p.target < plan.total[0] || p.target > plan.total[1])) continue;
      return p;
    }
    throw new Error('wheels: no yard');
  }
  const p = mode === 'sum' ? { mode, shown: Array.from({ length: int(rng, 2, 3) }, () => one(rng, ['bike', 'trike', 'car'])) }
    : mode === 'groups' ? (kind => ({ mode, kind, target: WHEELS[kind] * int(rng, 3, 6) }))(one(rng, Object.keys(WHEELS)))
      : (kind => ({ mode, kind, target: WHEELS[kind] * int(rng, 2, 4) + int(rng, 1, WHEELS[kind] - 1) }))(one(rng, ['trike', 'car', 'truck']));
  return { ...p, choices: choicesFor(rng, p) };
}
function check(p, level) {
  const plan = PLANS[level];
  const fail = why => { throw new Error(`wheels: ${why}`); };
  if (p.mode !== plan.mode) fail('wrong yard');
  if (p.mode === 'build') {
    if (!plan.sets.some(x => x.join() === p.kinds?.join())) fail('wrong vehicles');
    if (plan.k ? !(p.k >= plan.k[0] && p.k <= plan.k[1]) : p.k) fail('wrong number');
    if (plan.rels ? !plan.rels.some(r => r.join() === p.rel?.join()) : p.rel) fail('wrong rule');
    if (!solutions(p).length) fail('no answer');
  } else {
    if (p.mode === 'sum' ? !p.shown?.every(v => WHEELS[v]) : !WHEELS[p.kind] || !(p.target > 0)) fail('bad picture');
    const right = answerOf(p);
    if (!Number.isInteger(right) || p.choices?.length !== 3 || new Set(p.choices).size !== 3 || !p.choices.includes(right)) fail('no answer');
  }
  return true;
}

function mountYard(ctx, p) {
  const { scope, audio } = ctx;
  const root = h('div', { class: 'g g-wheels g-yard' });
  ctx.stage.append(root);
  let done = false;
  const cheer = async line => {
    done = true;
    ctx.guide(null);
    audio.horn();
    ctx.tell(line);
    await scope.wait(1300);
    ctx.win(root);
  };

  if (p.mode !== 'build') {
    const right = answerOf(p);
    const picture = p.mode === 'sum'
      ? h('div', { class: 'lot', role: 'img', 'aria-label': p.shown.join(', ') }, p.shown.map(v => h('span', { class: 'parked' }, draw(vehicle(v)))))
      : h('div', { class: 'lot', role: 'img', 'aria-label': `${p.target} loose wheels, and one ${p.kind}` },
        h('span', { class: 'parked sample' }, draw(vehicle(p.kind))), h('span', { class: 'pile' }, draw(loose(p.target))));
    const picks = p.choices.map(n => button(scope, { class: 'num', 'aria-label': String(n) }, () => say(n), h('span', {}, String(n))));
    root.append(picture, h('div', { class: 'bench' }, picks));
    ctx.tell({
      sum: 'Count all the wheels. Tap that number.',
      groups: `How many ${PLURAL[p.kind]} can these wheels make?`,
      spare: `Make as many ${PLURAL[p.kind]} as you can. Tap the number left over.`,
    }[p.mode]);
    const hint = step => {
      const next = picks[p.choices.indexOf(right)];
      if (step === 1) {
        for (const b of picks) point(scope, 1, b, picks);
        return picks[0];
      }
      for (const b of picks) if (b !== next) b.classList.add('faded');
      point(scope, step, next, picks);
      if (step > 2) ctx.tell(`Tap ${right}.`);
      return { el: next, answer: true };
    };
    ctx.guide(hint);
    function say(n) {
      const el = picks[p.choices.indexOf(n)];
      if (done) return busy(ctx, el);
      audio.tap();
      unpoint(picks);
      if (n === right) return cheer(`Yes, ${right}. Good counting!`);
      ctx.slip(el);
      ctx.tell(p.mode === 'sum' ? 'Count again. Touch each wheel once.'
        : p.mode === 'groups' ? `Give each ${p.kind} ${WHEELS[p.kind]} wheels. Count again.` : 'Fill whole ones first. Then count the rest.');
      ctx.guide(hint);
    }
    return;
  }

  const cap = p.k || 10;
  let list = [];
  const answers = solutions(p);
  const icon = v => h('span', { class: 'icon' }, draw(vehicle(v)));
  const rule = p.rel ? h('div', { class: 'rule', role: 'img', 'aria-label': p.rel[0] === 'more' ? `More ${PLURAL[p.rel[1]]} than ${PLURAL[p.rel[2]]}` : `Two ${PLURAL[p.rel[1]]} for each ${p.rel[2]}` },
    p.rel[0] === 'more' ? [icon(p.rel[1]), h('b', {}, '>'), icon(p.rel[2])] : [icon(p.rel[1]), icon(p.rel[1]), h('b', {}, '='), icon(p.rel[2])]) : null;
  const dots = h('div', { class: 'dots', 'aria-hidden': 'true' }, Array.from({ length: p.target }, () => h('span', { class: 'dot' })));
  const tally = h('p', { class: 'tally' });
  const garage = h('div', { class: 'lot' });
  const picks = p.kinds.map(v => button(scope, { class: 'wheel', 'aria-label': `${v}, ${WHEELS[v]} wheels` }, el => add(v, el), draw(vehicle(v))));
  root.append(...[dots, tally, rule, garage, h('div', { class: 'bench' }, picks)].filter(Boolean));
  const ask = `Make ${p.target} wheels with ${p.k ? `${p.k} vehicles` : 'these vehicles'}.`
    + (p.rel ? p.rel[0] === 'more' ? ` More ${PLURAL[p.rel[1]]} than ${PLURAL[p.rel[2]]}.` : ` Two ${PLURAL[p.rel[1]]} for each ${p.rel[2]}.` : '');
  ctx.tell(ask);

  let parked = [];
  const paint = () => {
    const n = wheelsIn(list);
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i < n));
    tally.textContent = `${n} of ${p.target} wheels` + (p.k ? `, ${list.length} of ${p.k} vehicles` : '');
    parked = list.map((v, i) => button(scope, { class: 'parked', 'aria-label': `Send back the ${v}` }, () => remove(i), draw(vehicle(v))));
    const gaps = Array.from({ length: Math.max(0, (p.k || 0) - list.length) }, () => h('span', { class: 'gap', 'aria-hidden': 'true' }));
    garage.replaceChildren(...parked, ...gaps);
  };
  // The next move towards the answer nearest to what is parked now.
  const step1 = () => {
    const extra = goal => {
      const left = [...goal];
      return list.flatMap((v, i) => {
        const j = left.indexOf(v);
        if (j < 0) return [i];
        left.splice(j, 1);
        return [];
      });
    };
    const goal = answers.reduce((a, b) => extra(b).length < extra(a).length ? b : a);
    const over = extra(goal);
    if (over.length) return parked[over[0]];
    const kind = p.kinds.find(v => many(goal, v) > many(list, v));
    return picks[p.kinds.indexOf(kind)];
  };
  const hint = step => {
    const next = step1();
    point(scope, step, next, [...picks, ...parked]);
    if (step > 2) ctx.tell('This one. Tap it.');
    return next;
  };

  function after() {
    paint();
    if (solved(p, list)) return cheer('All the wheels fit. Off we go!');
    const n = wheelsIn(list);
    if (n > p.target) ctx.tell('Too many wheels. Tap a vehicle to send it back.');
    else if (p.k && list.length === p.k) ctx.tell('Not yet. Swap one for more wheels.');
    else if (n === p.target && p.k) ctx.tell('Wheels fit. Now swap to change the number.');
    else if (n === p.target) ctx.tell('Check the picture rule. Swap a vehicle.');
    else ctx.tell(`${n} wheels so far. Add more.`);
    ctx.guide(hint);
  }
  function add(v, el) {
    if (done) return busy(ctx, el);
    if (list.length >= cap) {
      ctx.slip(el);
      ctx.tell('The garage is full. Send one back first.');
      return;
    }
    audio.note(list.length, 0.3);
    list = [...list, v];
    after();
  }
  function remove(i) {
    if (done) return;
    audio.roll(0.4);
    list = list.filter((_, j) => j !== i);
    after();
  }
  paint();
  ctx.guide(hint);
}

export default {
  id: 'wheels',
  title: 'Count My Wheels!',
  family: 'cars',
  place: "Pip's Workbench",
  skill: 'Puts one wheel in each space while hearing the count. Later counts whole vehicles, makes totals and shares out wheels.',
  tip: 'Count the wheels on a toy car together, touching each one once.',
  free: false,
  top: 10,
  css: ['cars', 'wheels'],
  voice: 'cars',
  paper: 'cars',
  close: 'All the wheels are on. Good rolling!',
  ask: 'What else at home has wheels?',

  make(level, rng) {
    if (level > 2) return fresh(`wheels${level}`, () => compose(rng, level));
    return fresh(`wheels${level}`, () => {
      const count = level < 1 ? int(rng, 1, 2) : int(rng, 2, 3);
      const spare = level >= 2 ? 1 : 0;
      return {
        count,
        tray: Array.from({ length: count + spare }, () => HUBS[int(rng, 0, 1)]),
        friends: shuffle(rng, PALS).slice(0, 2),
        sun: int(rng, 0, 2),
      };
    });
  },

  verify(p, level) {
    if (level > 2) return check(p, level);
    const { count, tray, friends, sun } = p;
    if (![0, 1, 2].includes(sun)) throw new Error('wheels: wrong sky');
    if (!(level < 1 ? [1, 2] : [2, 3]).includes(count)) throw new Error('wheels: wrong count');
    if (tray?.length !== count + (level >= 2 ? 1 : 0) || tray.some(x => !HUBS.includes(x))) throw new Error('wheels: wrong tray');
    if (friends?.length !== 2 || friends[0] === friends[1] || friends.some(f => !PALS.includes(f))) throw new Error('wheels: wrong friends');
    return true;
  },

  mount(ctx, p) {
    if (p.mode) return mountYard(ctx, p);
    const { count, tray, friends, sun } = p;
    const { scope, audio } = ctx;
    // Every wheel fits every hub, so no tap on the tray can be wrong.
    let on = 0, phase = 'fit';
    const scene = h('div', { class: 'scene' }, draw(machine(tray.slice(0, count), friends, sun)));
    const fitted = [...(scene.querySelectorAll?.('.fitted') ?? [])];
    const dots = h('div', { class: 'dots', 'aria-hidden': 'true' }, Array.from({ length: count }, () => h('span', { class: 'dot' })));
    const wheels = tray.map(hub => button(scope, { class: 'wheel', 'aria-label': 'Wheel' }, el => take(el), draw(frame(wheelArt(20, 20, 20, hub), 40, 40))));
    const bench = h('div', { class: 'bench' }, wheels);
    const root = h('div', { class: `g g-wheels hubs-${count}` }, scene, dots, bench);
    ctx.stage.append(root);
    nearTap(scope, root);
    // Tapping the car or the dots is answered too.
    scope.on(scene, 'click', () => busy(ctx, dots));
    ctx.tell('Pip needs wheels. Tap a wheel!');
    const left = () => wheels.filter(w => !w.classList.contains('used'));
    const guide = () => ctx.guide(step => {
      const next = left()[0];
      point(scope, step, next, left());
      return next;
    });
    guide();

    function take(el) {
      if (el.classList.contains('used') || phase === 'done') return busy(ctx, el);
      if (phase === 'spare') return sendBack(el);
      if (phase !== 'fit') return busy(ctx, el);
      el.classList.add('used');
      el.setAttribute('aria-disabled', 'true');
      unpoint(wheels);
      fitted[on]?.classList.add('on');
      dots.children[on].classList.add('on');
      if (audio.count) audio.count(on + 1); else audio.note(on, 0.4);
      ctx.tell(`${WORDS[on]}!`);
      on++;
      if (on < count) return guide();
      ctx.guide(null);
      if (left().length) {
        phase = 'spare';
        scope.after(900, () => {
          ctx.tell('All full! Tap the spare wheel home.');
          guide();
        });
        return;
      }
      scope.after(800, horn);
    }

    function sendBack(el) {
      phase = 'wait';
      ctx.guide(null);
      unpoint(wheels);
      el.classList.add('used', 'home');
      el.setAttribute('aria-disabled', 'true');
      audio.roll(0.7);
      ctx.tell('No thank you, wheel. Bye bye!');
      scope.after(900, horn);
    }

    function horn() {
      phase = 'horn';
      const b = button(scope, { class: 'horn', 'aria-label': 'Horn' }, go, draw(frame(HORN, 100, 100)));
      bench.replaceChildren(b);
      ctx.tell('Ready! Tap the horn.');
      ctx.guide(step => { point(scope, step, b); return b; });
      if (document.activeElement === ctx.stage) b.focus({ preventScroll: true });
    }

    function go(el) {
      if (phase !== 'horn') return busy(ctx, el);
      phase = 'done';
      ctx.guide(null);
      audio.horn();
      nudge(scope, el, 'hint', 1000);
      root.classList.add('won');
      ctx.tell('Beep beep! Off we go!');
      scope.after(1300, () => ctx.win(scene));
    }
  },

  art: () => frame(at2(pipArt(), 0, 0), 160, 112),
  scene: () => sceneArt('Pip rolling along with two friends', at2(palArt('giraffe'), 40, 96) + at2(pipArt(), 135, 114) + at2(palArt('turtle'), 300, 96)),
};
