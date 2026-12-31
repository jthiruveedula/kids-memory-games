// Parking School: creep the car into a bay. The lines on the ground show where its wheels will go.
import { h, draw, button } from '../engine/dom.js';
import { art as frame, palArt, sceneArt, point, unpoint } from '../pals.js';
import { makeRound, checkRound, createDrive, createCoach, parked, startsBehind } from '../road3d/parking-lot.js';
import { createParkingView } from '../road3d/parking-view.js';
import { createMap } from '../road3d/parking-map.js';

const GLYPH = {
  left: '<path d="M20 21v-9a6 6 0 0 0-6-6h-3V2L3 8.5 11 15v-4h3a1 1 0 0 1 1 1v9z"/>',
  right: '<path d="M4 21v-9a6 6 0 0 1 6-6h3V2l8 6.5-8 6.5v-4h-3a1 1 0 0 0-1 1v9z"/>',
  go: '<path d="M12 3 3 13h5v8h8v-8h5z"/>',
  back: '<path d="M12 21 3 11h5V3h8v8h5z"/>',
  above: '<path d="M9 2h6a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3zm-1 5v4h8V7zm0 9v2.5h8V16zM2.5 5H5v4H2.5zM19 5h2.5v4H19zM2.5 15H5v4H2.5zM19 15h2.5v4H19z"/>',
  behind: '<path d="M8 6h8l3 6v7h-3v-2H8v2H5v-7zm1.2 2-2 4h9.600l-2-4z"/>',
  // A start flag: not the round arrow that says the words again.
  again: '<path d="M4 2h2.500v20H4zm4 1h13v11H8zm2 2v3.500h4.500V5zm4.500 3.500V12H19V8.500z"/>',
  way: '<path d="M4 19h4v3H4zm0-6h3v4H4zm2-6 4-1 1 3-4 1zm7-3h4v3h-4zm2 6 6-1-2 9h-3z"/>',
};
const icon = inner => draw(`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${inner}</svg>`, 'park-icon');

// Short: a phone on its side has only a narrow column for the words.
const SAY = {
  forward: 'Park in the bay.',
  reverse: 'Back into the bay.',
  angle: 'Park in the slanted space.',
  'angle-back': 'Back into the slanted space.',
  parallel: 'Park along the kerb.',
};
const BUMP = { cone: 'A cone. Go the other way.', kerb: 'The kerb. Go the other way.', car: 'So close. Go the other way.' };
const wheelWords = (n, max) => (!n ? 'Straight' : `${Math.abs(n) < max ? 'Half ' : ''}${n < 0 ? (Math.abs(n) < max ? 'left' : 'Left') : (Math.abs(n) < max ? 'right' : 'Right')}`);

function mount(ctx, round) {
  const { scope, audio } = ctx;
  const auto = round.level === 0;
  const html = document.documentElement.classList;
  const calm = html.contains('calm') || Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const drive = createDrive(round, { auto });
  const coach = createCoach(round, drive);
  const settle = round.level <= 2; // the youngest are stopped for them once they are in

  ctx.tell(auto ? 'Hold GO to park.' : SAY[round.kind]);

  const canvas = h('canvas', { class: 'park-canvas', 'data-drag': '', role: 'img', 'aria-label': 'Your car in the car park' });
  const status = h('p', { class: 'sr-only', 'aria-live': 'polite' });
  const map = createMap(round, drive, ctx.ride?.colour);
  const plan = h('div', { class: 'park-map' }, map.el);

  let showWay = false, done = false, waiting = null, view = null, guide = null;

  // Holding a pedal: a pointer, a key, or one press from a switch or screen reader.
  const held = { go: new Set(), back: new Set() };
  const least = { go: 0, back: 0 };
  const buttons = {};
  let clock = 0;
  const press = (name, by, min = 0.1) => {
    if (done) return;
    if (!held[name].size) audio.tap?.();
    held[name].add(by);
    least[name] = clock + min;
    buttons[name]?.classList.add('down');
  };
  const lift = (name, by) => {
    held[name].delete(by);
    if (!held[name].size) buttons[name]?.classList.remove('down');
  };
  const liftAll = () => { for (const name in held) { held[name].clear(); least[name] = 0; buttons[name]?.classList.remove('down'); } };
  const on = name => held[name].size > 0 || clock < least[name];

  const pedal = (name, label, word) => {
    const b = h('button', { type: 'button', class: `park-key ${name}`, 'aria-label': label }, icon(GLYPH[name]), ctx.baby || auto ? null : h('span', { class: 'park-word' }, word));
    buttons[name] = b;
    scope.on(b, 'pointerdown', e => {
      e.preventDefault();
      b.setPointerCapture?.(e.pointerId);
      b.focus({ preventScroll: true });
      press(name, e.pointerId);
      guide?.();
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) scope.on(b, type, e => lift(name, e.pointerId));
    scope.on(b, 'keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (!e.repeat) press(name, 'key');
    });
    scope.on(b, 'keyup', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lift(name, 'key'); } });
    scope.on(b, 'blur', () => lift(name, 'key'));
    scope.on(b, 'click', e => { e.preventDefault(); if (e.detail === 0) { press(name, 'once', 0.8); lift(name, 'once'); guide?.(); } });
    scope.on(b, 'contextmenu', e => e.preventDefault());
    return b;
  };

  // The wheel stays where it is put, one notch a tap, so the lines can be studied before moving.
  const dial = h('div', { class: 'park-wheel', 'aria-hidden': 'true' },
    draw('<svg viewBox="-12 -12 24 24" focusable="false"><g class="park-rim"><circle r="9.5"/><path d="M-9 0h18M0 0v9"/><rect x="-1.5" y="-11.5" width="3" height="4"/></g></svg>', 'park-rim-art'),
    h('span', { class: 'park-wheel-word' }));
  const showWheel = () => {
    dial.querySelector('.park-rim').setAttribute('transform', `rotate(${drive.n / round.max * 90})`);
    dial.querySelector('.park-wheel-word').textContent = wheelWords(drive.n, round.max);
    for (const [name, side] of [['left', -1], ['right', 1]]) buttons[name]?.setAttribute('aria-disabled', String(drive.n === side * round.max));
  };
  const turn = by => {
    if (done) return;
    const before = drive.n;
    drive.turn(by);
    if (drive.n !== before) audio.tap?.();
    status.textContent = `Wheel: ${wheelWords(drive.n, round.max)}.`;
    showWheel();
    guide?.();
  };
  const steer = (name, label, by) => {
    const b = h('button', { type: 'button', class: `park-key ${name}`, 'aria-label': label }, icon(GLYPH[name]));
    buttons[name] = b;
    scope.on(b, 'pointerdown', e => { e.preventDefault(); b.focus({ preventScroll: true }); turn(by); });
    scope.on(b, 'click', e => { if (e.detail === 0) turn(by); });
    scope.on(b, 'contextmenu', e => e.preventDefault());
    return b;
  };

  const tool = (cls, label, glyph, fn) => {
    const b = button(scope, { class: `park-tool ${cls}`, 'aria-label': label }, () => fn(b), icon(glyph));
    return b;
  };
  const setMode = (b, mode) => {
    view?.setMode(mode);
    root.classList.toggle('behind', mode === 'behind');
    b.replaceChildren(icon(GLYPH[mode === 'top' ? 'behind' : 'above']));
    b.setAttribute('aria-label', mode === 'top' ? 'Look from behind the car' : 'Look from above');
  };
  const eye = tool('eye', 'Look from above', GLYPH.above, b => setMode(b, view?.mode === 'top' ? 'behind' : 'top'));
  const again = auto ? null : tool('again', 'Go back to the start', GLYPH.again, () => {
    if (done) return;
    liftAll();
    drive.reset();
    coach.reset();
    coach.helping = true;
    showWheel();
    ctx.tell('Back at the start.');
    guide?.();
  });
  const reveal = auto ? null : tool('reveal', 'Show the way in', GLYPH.way, b => {
    showWay = !showWay;
    b.setAttribute('aria-pressed', String(showWay));
    if (showWay) ctx.tell('Follow the dashed line.');
  });
  reveal?.setAttribute('aria-pressed', 'false');

  const tools = h('div', { class: 'park-tools' }, eye, again, reveal);
  const scene = h('div', { class: 'park-view' }, canvas, plan, tools, auto ? null : dial);
  const root = h('div', { class: `g g-parking${ctx.baby ? ' baby' : ''}${auto ? ' auto' : ''}` }, scene,
    auto ? null : h('div', { class: 'park-pad park-steer' }, steer('left', 'Turn the wheel left', -1), steer('right', 'Turn the wheel right', 1)),
    h('div', { class: 'park-pad park-feet' }, auto ? null : pedal('back', 'Back up', 'Back'), pedal('go', 'Go forward', 'GO')),
    status);
  ctx.stage.append(root);
  if (!auto) showWheel();

  // Without 3D the same round is played on the flat plan.
  const flat = () => {
    root.classList.add('flat');
    eye.hidden = true;
    ctx.tell('We will park on the map.');
  };
  try {
    view = createParkingView(canvas, scope, {
      round, drive, calm, colour: ctx.ride?.colour,
      inset: () => [tools.offsetWidth + 8, auto ? 0 : dial.offsetHeight + 8], body: ctx.ride?.kind === 'car' ? ctx.ride.body : undefined,
      onLost: () => { liftAll(); waiting = scope.child(); waiting.after(4000, () => { view = null; flat(); }); },
      onBack: () => waiting?.dispose(),
    });
  } catch (e) { console.warn(e); }
  if (!view) flat();
  else setMode(eye, startsBehind(round) ? 'behind' : 'top');
  Object.assign(root, { drive, view, round }); // for checks in the browser

  const KEYS = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'go', w: 'go', arrowdown: 'back', s: 'back' };
  scope.on(document, 'keydown', e => {
    let name = KEYS[e.key.toLowerCase()];
    if (!name || e.ctrlKey || e.metaKey || e.altKey) return;
    // The one pedal answers to any of the four arrows.
    if (auto) name = 'go';
    e.preventDefault();
    if (e.repeat) return;
    if (name === 'left') turn(-1);
    else if (name === 'right') turn(1);
    else { press(name, e.key.toLowerCase()); guide?.(); }
  });
  scope.on(document, 'keyup', e => {
    const name = KEYS[e.key.toLowerCase()];
    if (!name) return;
    if (auto) lift('go', e.key.toLowerCase());
    else if (held[name]) lift(name, e.key.toLowerCase());
  });
  scope.on(window, 'blur', liftAll);

  // The control that helps now; from the second hint the way in is drawn too.
  const unmark = () => unpoint([...Object.values(buttons), again].filter(Boolean));
  const show = (el, step) => {
    unmark();
    point(scope, step, el);
    return step > 2 ? { el, answer: true } : el;
  };
  const hint = step => {
    if (auto) return show(buttons.go, step);
    if (step > 1) { showWay = true; reveal.setAttribute('aria-pressed', 'true'); }
    coach.helping = true;
    const next = coach.next();
    if (next === 'stop') { unmark(); ctx.tell('Stop there.'); return null; }
    return show(next === 'again' ? again : buttons[next], step);
  };
  guide = () => { unmark(); ctx.guide(hint); };
  guide();

  const inBay = car => {
    const { bay } = round, dx = car.x - bay.x, dz = car.z - bay.z;
    return Math.abs(dx * Math.cos(bay.h) - dz * Math.sin(bay.h)) < bay.w / 2 && Math.abs(dx * Math.sin(bay.h) + dz * Math.cos(bay.h)) < bay.l / 2;
  };

  let still = 0, moved = false, bumped = -9, wasIn = false;
  const finish = () => {
    done = true;
    liftAll();
    ctx.guide(null);
    guide = null;
    unmark();
    root.classList.add('parked');
    for (const b of [...Object.values(buttons), again, reveal]) b?.setAttribute('aria-disabled', 'true');
    ctx.good?.(scene);
    audio.horn?.();
    ctx.tell('Parked! Neat and tidy.');
    // A driver appears by the parked car, and there is time to see the lights come on.
    scene.append(h('div', { class: 'park-driver', 'aria-hidden': 'true' }, draw(frame(`<g transform="translate(4 4)">${palArt('lion')}</g>`, 108, 128))));
    scope.after(calm ? 1500 : 2200, () => ctx.win(scene));
  };

  const update = dt => {
    const input = { go: on('go'), back: on('back') };
    for (const event of drive.step(dt, input)) {
      if (event.type !== 'bump') continue;
      ctx.thud?.();
      coach.bumped();
      guide?.();
      if (clock - bumped > 3) ctx.tell(BUMP[event.on]);
      bumped = clock;
    }
    const car = drive.car;
    if (!auto) {
      // Say so the moment it is in, and drop the ring that pointed at a pedal.
      const inNow = parked(car, round);
      if (inNow && !wasIn && (input.go || input.back)) { unmark(); ctx.tell('Stop there.'); }
      wasIn = inNow;
      // A child being shown the way has the car stopped at each change, however late they let go.
      if (!input.go && !input.back) coach.rest();
      else if (coach.halt(input.go ? 1 : -1)) { liftAll(); car.v = 0; input.go = input.back = false; guide?.(); }
    }
    if (Math.abs(car.v) > 0.3) moved = true;
    // The car that drives itself has arrived, even with GO still held.
    if (auto && drive.done && Math.abs(car.v) < 0.05 && parked(car, round)) return finish();
    if (settle && !auto && parked(car, round) && Math.hypot(car.x - round.bay.x, car.z - round.bay.z) < 0.25) { liftAll(); car.v = 0; input.go = input.back = false; }
    if (input.go || input.back || Math.abs(car.v) > 0.02) { still = 0; return; }
    still += dt;
    if (still < 0.45 || !moved) return;
    if (parked(car, round)) return finish();
    moved = false;
    if (!auto && inBay(car) && clock - bumped > 3) ctx.tell(Math.abs(Math.atan2(Math.sin(car.h - round.bay.h), Math.cos(car.h - round.bay.h))) > round.tol.ang ? 'Nearly! Make it straight.' : 'Nearly! A bit further.');
  };

  let last = 0, owed = 0, frameId = 0, wheels = 0;
  const STEP = 1 / 60;
  const tick = now => {
    frameId = requestAnimationFrame(tick);
    const ms = last ? now - last : 0;
    last = now;
    const dt = Math.min(0.1, ms / 1000);
    clock += dt;
    owed += dt;
    while (owed >= STEP) {
      owed -= STEP;
      if (!done) update(STEP);
    }
    // The front wheels swing over to where they were put.
    wheels += (drive.car.steer - wheels) * Math.min(1, dt * (calm ? 4 : 10));
    const state = { done: done || parked(drive.car, round), won: done, showWay, lines: !auto && !done, showLines: !auto && !done, wheels };
    map.update({ ...state, follow: view?.mode === 'behind' });
    view?.pace(ms);
    view?.draw(dt, state);
  };
  const run = () => {
    cancelAnimationFrame(frameId);
    last = 0;
    if (document.hidden) liftAll();
    else frameId = requestAnimationFrame(tick);
  };
  scope.on(document, 'visibilitychange', run);
  scope.add(() => cancelAnimationFrame(frameId));
  run();
}

export default {
  id: 'parking',
  title: 'Parking School',
  family: 'cars',
  place: 'The Car Park',
  skill: 'Judges space and turning. Starts by driving into a wide bay, then backs in, slants and parks by a kerb.',
  tip: 'Line up toy cars in boxes made of books, and talk about which way the back end swings when a car reverses.',
  free: false,
  top: 10,
  voice: 'cars',
  paper: 'cars',
  close: 'All parked. Well steered!',
  ask: 'Was it easier going in forwards or backwards?',
  make: (level, rng) => makeRound(level, rng),
  verify: (round, level) => checkRound(round, level),
  mount,
  art: () => frame('<rect width="160" height="112" class="f-stone"/><path d="M46 8v88h68V8" class="s-foam" fill="none" stroke-width="5"/>'
    + '<rect x="60" y="24" width="40" height="66" rx="13" class="f-red"/><path d="M66 46h28l-4 13H70z" class="f-sky"/>'
    + '<path d="M16 96l10-30 10 30z" class="f-amber"/><path d="M124 96l10-30 10 30z" class="f-amber"/>', 160, 112),
  scene: () => sceneArt('A car parked neatly in its bay', '<rect y="96" width="400" height="118" class="f-stone"/>'
    + '<path d="M120 96v110M280 96v110" class="s-foam" fill="none" stroke-width="6"/>'
    + '<rect x="156" y="132" width="88" height="44" rx="18" class="f-red"/><path d="M172 134c6-28 50-28 56 0z" class="f-red"/>'
    + '<path d="M183 130c4-14 30-14 34 0z" class="f-sky"/><circle cx="174" cy="178" r="13" class="f-ink"/><circle cx="226" cy="178" r="13" class="f-ink"/>'
    + '<path d="M62 190l16-48 16 48z" class="f-amber"/><path d="M306 190l16-48 16 48z" class="f-amber"/>'),
};
