// The workshop: a car on a lift, fixed the way a mechanic does it, one real step after another.
import { h, button, draw } from '../engine/dom.js';
import { art as frame } from '../pals.js';
import {
  LEVELS, SYSTEMS, MIN, MAX, starOrder, makeJob, checkJob, stepsFor, startState, act, pour, turnTorque, check,
} from '../road3d/workshop-jobs.js';
import { createShop } from '../road3d/workshop-view.js';
import { createFlat } from '../road3d/workshop-flat.js';

const POUR_RATE = 0.14;   // of the tank each second
const POUR_TAP = 0.12;    // the least one press pours

const svg = inner => `<svg class="art" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${inner}</svg>`;
const UP = '<path d="M24 5 41 24H31v19H17V24H7z" class="f-leaf"/>';
const DOWN = '<path d="M24 43 7 24h10V5h14v19h10z" class="f-sea"/>';
const WHEEL = '<circle cx="24" cy="24" r="20" class="f-ink"/><circle cx="24" cy="24" r="10" class="f-foam"/><circle cx="24" cy="24" r="3" class="f-ink"/>';
const CALIPER = '<circle cx="21" cy="24" r="18" class="f-stone"/><rect x="26" y="9" width="17" height="30" rx="6" class="f-red"/>';
const PADS = '<rect x="12" y="8" width="9" height="32" rx="2" class="f-plum"/><rect x="27" y="8" width="9" height="32" rx="2" class="f-plum"/>';
const BONNET = '<path d="M5 32h38v8H5z" class="f-sea"/><path d="M6 30 34 8l4 5-22 19z" class="f-sea"/>';
const CAP = '<rect x="8" y="17" width="32" height="20" rx="5" class="f-sun"/><rect x="10" y="22" width="28" height="6" class="f-ink"/>';
const DIP = '<circle cx="24" cy="10" r="7" class="f-sun"/><rect x="22" y="14" width="4" height="30" class="f-ink"/>';
const COOL = '<path d="M22 4h4v40h-4zM4 22h40v4H4zM9 12l3-3 27 27-3 3zM36 9l3 3-27 27-3-3z" class="f-sea"/>';
const BATTERY = '<rect x="5" y="14" width="38" height="28" rx="4" class="f-leaf"/><rect x="10" y="8" width="8" height="7" class="f-ink"/><rect x="30" y="8" width="8" height="7" class="f-ink"/>';
const CHOCK = '<path d="M6 40h36L6 14z" class="f-amber"/>';
const DROP = '<path d="M24 5c8 11 13 18 13 25a13 13 0 0 1-26 0c0-7 5-14 13-25z" class="f-amber"/>';
const ICON = {
  chock: CHOCK, up: UP, down: DOWN, touch: DOWN, 'wheel-off': WHEEL, 'wheel-on': WHEEL, 'caliper-off': CALIPER, 'caliper-on': CALIPER,
  'pads-out': PADS, 'pads-in': PADS, 'bonnet-open': BONNET, 'bonnet-close': BONNET, cool: COOL, dip: DIP, 'cap-off': CAP, 'cap-on': CAP,
  'battery-out': BATTERY, 'battery-in': BATTERY, pour: DROP, tyre: WHEEL, battery: BATTERY, coolant: COOL, oil: DROP,
  washer: '<path d="M6 36C14 14 34 14 42 36" class="f-sky"/><path d="M22 40 38 14l4 3-16 25z" class="f-ink"/>', brakes: CALIPER,
};
const WORD = {
  chock: 'Chock', up: 'Lift', down: 'Lower', touch: 'Lower', 'wheel-off': 'Wheel off', 'wheel-on': 'Wheel on', 'caliper-off': 'Caliper off',
  'caliper-on': 'Caliper on', 'pads-out': 'Old pads out', 'pads-in': 'New pads in', 'bonnet-open': 'Open bonnet', 'bonnet-close': 'Close bonnet',
  cool: 'Let it cool', dip: 'Dipstick', 'cap-off': 'Cap off', 'cap-on': 'Cap on', 'battery-out': 'Old battery out', 'battery-in': 'New battery in',
};
const BOTTLE = {
  oil: ['Engine oil', '<path d="M13 14h16V8h6v10l2 4v20H13z" class="f-sun"/>'],
  coolant: ['Coolant', '<path d="M19 4h10v8l7 8v24H12V20l7-8z" class="f-pink"/>'],
  washer: ['Washer water', '<path d="M8 16h26v28H8zM16 8h10v8H16zM34 20l8-14 3 2-6 18z" class="f-sea"/>'],
};
const SPOT = {
  loosen: 'Loosen nut', off: 'Undo nut', on: 'Fit nut', tight: 'Tighten nut', 'bolt-off': 'Take out bolt', 'bolt-on': 'Fit bolt',
  'clamp-off': { neg: 'Take off the black minus clamp', pos: 'Take off the red plus clamp' },
  'clamp-on': { neg: 'Fit the black minus clamp', pos: 'Fit the red plus clamp' },
};

const LIFTING = ['up', 'down', 'touch'];
const verbOf = id => id.split(':')[0];
function nameOf(id) {
  const [verb, arg] = id.split(':');
  if (verb === 'clamp-off' || verb === 'clamp-on') return SPOT[verb][arg];
  if (SPOT[verb]) return `${SPOT[verb]} ${Number(arg) + 1}`;
  if (verb === 'pour') return `Pour the ${SYSTEMS[arg].name.toLowerCase()}`;
  if (verb === 'cap-off' || verb === 'cap-on') return `${SYSTEMS[arg].name} ${WORD[verb].toLowerCase()}`;
  return WORD[verb];
}

function mount(ctx, job) {
  const { scope, audio } = ctx;
  const L = LEVELS[job.level], steps = stepsFor(job);
  const wordless = job.level === 0;
  const calm = document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let state = startState(job), view = null, busy = true, keys = false, won = false, pourFrame = 0, shown = -1, early = null;
  const spots = new Map();
  let targets = new Map(); // action id (or 'set', 'less', 'more') to its bench button

  const canvas = h('canvas', { class: 'ws-canvas', role: 'img', 'aria-label': 'A car on the workshop lift' });
  const flatBox = h('div', { class: 'ws-flat' });
  const layer = h('div', { class: 'ws-spots' });
  const card = h('div', { class: 'ws-card', hidden: true });
  const fill = h('span', { class: 'ws-fill' });
  const gauge = h('div', { class: 'ws-gauge', role: 'meter', 'aria-label': 'Level', 'aria-valuemin': 0, 'aria-valuemax': 100, hidden: true },
    h('span', { class: 'ws-band' }), fill, h('span', { class: 'ws-max' }, 'MAX'), h('span', { class: 'ws-min' }, 'MIN'));
  const status = h('p', { class: 'sr-only', 'aria-live': 'polite' });
  const sceneBox = h('div', { class: 'ws-scene' }, canvas, flatBox, gauge, layer, status);
  const bench = h('div', { class: 'ws-bench' });
  const root = h('div', { class: `g g-workshop${ctx.baby ? ' baby' : ''}${L.find ? ' has-find' : ''}` }, card, sceneBox, bench);
  ctx.stage.append(root);

  const step = () => steps[state.step] ?? null;
  const left = () => step()?.ids.filter(id => !state.done.includes(id)) ?? [];
  const next = () => left()[0];
  const viewOf = () => (step()?.kind === 'find' ? 'car' : step()?.view ?? 'car');
  const seen = () => ({ ...state, wrench: step()?.kind === 'torque' || (L.torque && step()?.ids[0].startsWith('tight')) });

  function useFlat() {
    canvas.hidden = true;
    root.classList.add('flat');
    view = createFlat(flatBox, job);
  }
  function start3d() {
    let lost = null;
    try {
      view = createShop(canvas, scope, job, {
        calm, tap: ctx.baby ? 72 : 56,
        onLost: () => { lost = scope.child(); lost.after(4000, () => { useFlat(); present(); }); },
        onBack: () => { lost?.dispose(); present(); },
      });
    } catch { view = null; }
    if (view) view.onResize = () => { if (!busy) place(); };
    if (view) { flatBox.hidden = true; return; }
    useFlat();
  }

  function place() {
    const W = layer.clientWidth, H = layer.clientHeight;
    for (const [id, el] of spots) {
      const p = view.spot(id);
      if (!p) continue;
      const half = el.offsetWidth / 2 || 36;
      el.style.setProperty('--x', `${Math.round(Math.max(half, Math.min(W - half, p.x)))}px`);
      el.style.setProperty('--y', `${Math.round(Math.max(half, Math.min(H - half, p.y)))}px`);
      el.classList.add('placed');
    }
  }
  const ro = new ResizeObserver(() => { if (!busy) place(); });
  ro.observe(sceneBox);
  scope.add(() => ro.disconnect());

  // Show the job as it stands; `then` runs when everything has stopped moving.
  function present(then) {
    view.show(seen(), viewOf(), then ?? (() => { if (!busy) place(); }));
  }

  function addSpot(id) {
    const s = step();
    const el = button(scope, { class: `ws-spot ws-${verbOf(id)}`, 'aria-label': nameOf(id) }, (b, e) => { keys = e.detail === 0; tap(id, b); });
    // Numbers on the wheel show the order to tighten in, while that is still being learnt.
    if (verbOf(id) === 'tight' && L.numbers) el.append(h('span', { class: 'ws-num', 'aria-hidden': 'true' }, String(s.ids.indexOf(id) + 1)));
    if (verbOf(id) === 'clamp-off' || verbOf(id) === 'clamp-on') el.append(h('span', { class: 'ws-num', 'aria-hidden': 'true' }, id.endsWith('pos') ? '+' : '−'));
    spots.set(id, el);
    layer.append(el);
  }

  function benchButton(id, props, fn, icon, word) {
    const el = button(scope, { ...props, 'aria-label': props['aria-label'] ?? word }, (b, e) => { keys = e.detail === 0; fn(b); },
      icon ? draw(svg(icon), 'ws-icon') : null, word && !wordless ? h('span', { class: 'ws-word' }, word) : null);
    targets.set(id, el);
    return el;
  }

  function buildBench() {
    targets = new Map();
    const s = step();
    bench.replaceChildren();
    bench.dataset.kind = s.kind;
    if (s.kind === 'press') {
      const verb = verbOf(s.ids[0]);
      bench.append(benchButton(s.ids[0], { class: 'btn ws-act' }, b => tap(s.ids[0], b), ICON[verb], WORD[verb]));
    } else if (s.kind === 'spot') {
      const hint = { loosen: 'Tap each nut', off: 'Tap each nut', on: 'Tap each nut', tight: 'Tap across, like a star', 'bolt-off': 'Tap both bolts', 'bolt-on': 'Tap both bolts', 'clamp-off': 'Tap the clamps', 'clamp-on': 'Tap the clamps' };
      if (!wordless) bench.append(h('p', { class: 'ws-hint' }, hint[verbOf(s.ids[0])]));
    } else if (s.kind === 'find') {
      for (const f of job.options) {
        const id = `find:${f}`;
        const el = benchButton(id, { class: 'btn ws-option' }, b => choose(f, b), ICON[f], SYSTEMS[f].name);
        if (state.done.includes(id)) { el.setAttribute('aria-pressed', 'true'); el.classList.add('found'); }
        bench.append(el);
      }
    } else if (s.kind === 'bottle') {
      for (const f of job.bottles) {
        bench.append(benchButton(`bottle:${f}`, { class: 'btn ws-option' }, b => {
          if (f === s.fluid) tap(`bottle:${f}`, b);
          else { ctx.slip(b); say('Not that one. Read the names.'); }
        }, BOTTLE[f][1], BOTTLE[f][0]));
      }
    } else if (s.kind === 'pour') {
      bench.append(pourButton(s));
    } else if (s.kind === 'torque') {
      const out = h('output', { class: 'ws-value', 'aria-live': 'polite' }, String(state.torque));
      const turn = by => () => { state = turnTorque(state, by); out.textContent = String(state.torque); audio.tap(); };
      bench.append(
        benchButton('less', { class: 'btn ws-turn', 'aria-label': 'Less torque' }, turn(-10), null, '−'),
        out,
        benchButton('more', { class: 'btn ws-turn', 'aria-label': 'More torque' }, turn(10), null, '+'),
        benchButton('set', { class: 'btn ws-act' }, b => {
          if (state.torque === job.torque) tap('torque:set', b);
          else { ctx.slip(b); say('Read the handbook card.'); }
        }, null, 'Set'),
      );
    }
  }

  function pourButton(s) {
    let held = 0, last = 0, from = 0;
    const f = s.fluid;
    const el = button(scope, { class: 'btn ws-act ws-pour', 'aria-label': 'Hold to pour' }, (b, e) => {
      if (e.detail === 0 && !held) { keys = true; pourBy(POUR_TAP * 1.5); stop(); }
    }, draw(svg(ICON.pour), 'ws-icon'), h('span', { class: 'ws-word' }, 'Hold to pour'));
    targets.set(s.ids[0], el);
    const pourBy = amount => {
      state = pour(state, f, amount);
      showGauge();
      if (state.level[f] >= MAX - 1e-9) stop();
    };
    const tick = now => {
      pourFrame = 0;
      if (!held || busy) return;
      pourBy(POUR_RATE * Math.min(100, now - last) / 1000);
      last = now;
      if (held) pourFrame = requestAnimationFrame(tick);
    };
    const begin = () => {
      if (held || busy) return;
      held = 1;
      from = state.level[f];
      last = performance.now();
      view.pouring(true);
      audio.splash();
      pourFrame = requestAnimationFrame(tick);
    };
    function stop() {
      const was = held;
      held = 0;
      cancelAnimationFrame(pourFrame);
      view.pouring(false);
      if (busy || step() !== s) return;
      if (was && state.level[f] < from + POUR_TAP) state = pour(state, f, from + POUR_TAP - state.level[f]);
      showGauge();
      if (state.level[f] >= MIN) tap(s.ids[0], el);
      else say('A bit more.');
    }
    scope.on(el, 'pointerdown', e => { e.preventDefault(); el.setPointerCapture?.(e.pointerId); el.focus(); keys = false; begin(); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) scope.on(el, type, () => { if (held) stop(); });
    scope.on(el, 'keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); keys = true; begin(); } });
    scope.on(el, 'keyup', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (held) stop(); } });
    scope.on(el, 'contextmenu', e => e.preventDefault());
    return el;
  }
  scope.add(() => cancelAnimationFrame(pourFrame));

  function say(text) {
    status.textContent = text;
    ctx.tell(text, { say: text });
  }

  function showGauge() {
    const s = step();
    const f = s && ['dip', 'bottle', 'pour', 'cap-off', 'cap-on'].includes(verbOf(s.ids[0])) ? s.fluid ?? s.ids[0].split(':')[1] ?? 'oil' : null;
    gauge.hidden = !f;
    if (!f) return;
    const level = state.level[f];
    gauge.style.setProperty('--fill', level.toFixed(3));
    gauge.setAttribute('aria-valuenow', Math.round(level * 100));
    gauge.setAttribute('aria-valuetext', level < MIN ? 'Below MIN' : 'Between MIN and MAX');
    gauge.setAttribute('aria-label', `${SYSTEMS[f].name} level`);
  }

  function showCard() {
    const s = step();
    card.replaceChildren();
    if (s.kind === 'find') {
      const clues = job.faults.map(f => SYSTEMS[f].clue);
      card.append(h('h2', { class: 'ws-title' }, 'You see and hear'), ...clues.map(c => h('p', {}, c)));
      if (L.readings) card.append(h('p', { class: 'ws-reading' }, 'Tap once to test, again to choose.'));
    } else if (s.kind === 'torque' || (job.torque && s.ids[0].startsWith('tight'))) {
      card.append(h('h2', { class: 'ws-title' }, 'Handbook'), h('p', {}, `Wheel nuts: ${job.torque} Nm`));
    }
    card.hidden = !card.firstChild;
  }

  function choose(f, el) {
    if (busy) return ctx.busy(el);
    const id = `find:${f}`;
    if (state.done.includes(id)) return;
    if (L.readings && !state.checked.includes(f)) {
      state = check(state, f);
      const reading = `${SYSTEMS[f].name}: ${job.faults.includes(f) ? SYSTEMS[f].bad : SYSTEMS[f].good}`;
      card.querySelector('.ws-reading').textContent = reading;
      status.textContent = reading;
      el.classList.add('tested');
      audio.tap();
      return;
    }
    if (!job.faults.includes(f)) { ctx.slip(el); say('That one is fine.'); return; }
    el.classList.add('found');
    el.setAttribute('aria-pressed', 'true');
    tap(id, el);
  }

  function sound(verb) {
    if (verb === 'up' || verb === 'down' || verb === 'touch') audio.roll(0.7, verb === 'up');
    else if (verb === 'wheel-on' || verb === 'wheel-off' || verb === 'battery-in' || verb === 'bonnet-close') audio.thud();
    else if (verb !== 'pour') audio.tap();
  }

  function tap(id, el) {
    if (busy) {
      // The one button can be pressed while the view is still easing over to it: keep that press and answer it on arrival.
      if (shown === state.step && step().kind === 'press') early = () => tap(id, el);
      else ctx.busy(el);
      return;
    }
    const result = act(job, state, id, steps);
    if (!result.ok) {
      if (state.done.includes(id)) return;
      ctx.slip(el);
      const verb = verbOf(id);
      say(verb === 'tight' ? 'Go across, like a star.' : verb === 'clamp-off' ? 'Black comes off first.' : verb === 'clamp-on' ? 'Red goes on first.' : 'Not yet.');
      return;
    }
    state = result.state;
    sound(verbOf(id));
    if (!result.ended) {
      spots.get(id)?.remove();
      spots.delete(id);
      showGauge();
      present();
      if (keys && step().kind === 'spot') spots.get(next())?.focus();
      return;
    }
    busy = true;
    ctx.good(el);
    layer.replaceChildren();
    spots.clear();
    for (const b of bench.querySelectorAll('button')) b.setAttribute('aria-disabled', 'true');
    if (state.step >= steps.length) finish();
    else {
      // Let the part arrive before the view changes.
      view.show(seen(), steps[state.step - 1].view, () => scope.after(calm ? 200 : 250, begin));
    }
  }

  function begin() {
    const s = step();
    busy = true;
    early = null;
    layer.replaceChildren();
    spots.clear();
    if (shown !== state.step) {
      shown = state.step;
      buildBench();
      showCard();
      showGauge();
      status.textContent = s.say;
      ctx.tell(s.say, { say: s.say });
    }
    present(() => {
      busy = false;
      // The lift is worked from its button: a ring on the car would look like something to touch there.
      if (s.kind === 'spot' || (s.kind === 'press' && !LIFTING.includes(verbOf(s.ids[0])))) for (const id of left()) addSpot(id);
      place();
      // Where the keyboard lands must never pick out the answer, so a choice starts at its first button.
      if (keys) (s.kind === 'spot' ? spots.get(next()) : bench.querySelector('button:not(.found)'))?.focus();
      early?.();
    });
  }

  function finish() {
    if (won) return;
    won = true;
    bench.replaceChildren();
    card.hidden = true;
    gauge.hidden = true;
    view.show(state, 'car', () => {
      audio.horn();
      say('The car is fixed.');
      scope.after(view.leave(), () => ctx.win(sceneBox));
    });
  }

  ctx.guide(() => {
    const s = step();
    if (!s || busy) return null;
    const id = next();
    if (s.kind === 'spot') return spots.get(id);
    if (s.kind === 'press') return targets.get(id);
    if (s.kind === 'pour') return targets.get(s.ids[0]);
    if (s.kind === 'torque') return targets.get(state.torque > job.torque ? 'less' : state.torque < job.torque ? 'more' : 'set');
    return { el: targets.get(id), answer: true };
  });

  start3d();
  begin();
}

export default {
  id: 'workshop',
  title: 'Car Workshop',
  family: 'cars',
  free: false,
  top: 10,
  place: 'Repair Bay',
  skill: 'Real jobs, in the right order',
  tip: 'Name each part aloud as you go: nut, wheel, dipstick, clamp.',
  voice: 'cars',
  paper: 'cars',
  close: 'The car is ready to drive home.',
  ask: 'Which part of a real car can we find together?',
  // A car up on a scissor lift, one wheel off and waiting on the floor.
  art: () => frame('<rect width="160" height="112" class="f-sky"/><rect y="90" width="160" height="22" class="f-stone"/>'
    + '<path d="M50 90h6l48-22h-6zM104 90h-6L50 68h6z" class="f-navy"/><path d="M46 89h68v5H46zM42 65h76v6H42z" class="f-sun"/>'
    + '<path d="M50 46c4-22 52-22 60 0z" class="f-red"/><rect x="32" y="42" width="96" height="24" rx="11" class="f-red"/><path d="M60 43c3-12 16-13 18-12v12zm24-12c8 0 16 4 18 12H84z" class="f-foam"/>'
    + '<circle cx="54" cy="66" r="11" class="f-ink"/><circle cx="54" cy="66" r="5" class="f-foam"/><circle cx="106" cy="66" r="6" class="f-stone"/>'
    + '<circle cx="108" cy="96" r="12" class="f-ink"/><circle cx="108" cy="96" r="5" class="f-foam"/>', 160, 112),
  make: (level, rng) => makeJob(level, rng),
  verify: (puzzle, level) => checkJob(puzzle, level),
  mount,
};
