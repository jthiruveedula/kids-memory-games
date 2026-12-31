// Town Drive: the child drives their own car round a little 3D town to the places on the list.
import { h, draw, button } from '../engine/dom.js';
import { art as frame, sceneArt } from '../pals.js';
import { makeTown, sound, isStreet, PLACES, anyOrder } from '../road3d/town.js';
import { buildNet, route, point, allowed, turnKind, SPACING, MID, ZONE } from '../road3d/net.js';
import { createSim } from '../road3d/sim.js';
import { createView } from '../road3d/view.js';

const NAMES = { home: 'home', school: 'the school', bakery: 'the bakery', toys: 'the toy shop', park: 'the park', library: 'the library', fire: 'the fire station', icecream: 'the ice cream shop' };
const Name = kind => NAMES[kind].replace(/^./, c => c.toUpperCase());
const to = kind => (kind === 'home' ? 'home' : `to ${NAMES[kind]}`);

// Small flat pictures of the places, 24 by 24.
const ICON = {
  home: '<path d="M3 11 12 4l9 7v1h-2v8h-5v-5h-4v5H5v-8H3z"/>',
  school: '<path d="M11 2h7l-2 2.5L18 7h-5v2l8 4v8h-7v-5h-4v5H3v-8l8-4z"/>',
  bakery: '<path d="M4 11c0-4 4-6 8-6s8 2 8 6c0 1-1 2-2 2v6H6v-6c-1 0-2-1-2-2z"/>',
  toys: '<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 2c-2 4-2 10 0 14-5-.5-7-3.5-7-7s2-6.500 7-7z"/>',
  park: '<path d="M12 2c4 0 6 3 5 6 3 1 3 7-2 8h-2v6h-2v-6H9c-5-1-5-7-2-8-1-3 1-6 5-6z"/>',
  library: '<path d="M2 5c4-2 7-1 9 1v14c-2-2-5-2-9-1zm20 0c-4-2-7-1-9 1v14c2-2 5-2 9-1z"/>',
  fire: '<path d="M13 2c1 5 7 7 7 13a8 7 0 0 1-16 0c0-4 2-6 4-8 0 2 1 4 2 4 2-2 1-6 3-9z"/>',
  icecream: '<path d="M12 2a6 6 0 0 1 6 7H6a6 6 0 0 1 6-7zM7 10h10l-5 12z"/>',
};
const GLYPH = {
  left: '<path d="M14 4 4 12l10 8v-5h6V9h-6z"/>',
  right: '<path d="M10 4l10 8-10 8v-5H4V9h6z"/>',
  straight: '<path d="M12 3 4 13h5v8h6v-8h5z"/>',
  here: '<path d="M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/>',
  go: '<path d="M7 4l13 8-13 8z"/>',
  stop: '<path d="M6 6h12v12H6z"/>',
  back: '<path d="M10 4 3 10l7 6v-4h5a3 3 0 0 1 0 6h-4v3h4a6 6 0 0 0 0-13h-5z"/>',
  camera: '<path d="M8 5h8l2 3h3v12H3V8h3zm4 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/>',
};
const icon = (inner, cls = '') => draw(`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${inner}</svg>`, `town-icon ${cls}`);

const modeFor = (level, baby) => (baby || level === 0 ? 'auto' : level <= 4 ? 'guide' : 'free');

// The town from above, north up.
function mapSvg(net, town) {
  const P = (a, b, along, across = 0) => point(net, a, b, along, across).map(v => +v.toFixed(1));
  let lines = '', arrows = '';
  for (const e of net.edges) {
    const [x1, y1] = P(e.a, e.b, 0), [x2, y2] = P(e.a, e.b, SPACING);
    lines += `<path class="map-road" d="M${x1} ${y1}L${x2} ${y2}"/>`;
    if (!e.dir) continue;
    const [a, b] = allowed(net, e.a, e.b) ? [e.a, e.b] : [e.b, e.a];
    const [mx, my] = P(a, b, MID);
    const d = [Math.sign(net.nodes[b].x - net.nodes[a].x), Math.sign(net.nodes[b].z - net.nodes[a].z)];
    arrows += `<path class="map-way" transform="translate(${mx} ${my}) rotate(${Math.atan2(d[1], d[0]) * 180 / Math.PI})" d="M-7-6 8 0-7 6z"/>`;
  }
  const places = town.stops.map((s, i) => {
    const [x, y] = P(s.a, s.b, MID);
    return `<g class="map-place" data-i="${i}" transform="translate(${x} ${y})"><circle r="9"/><svg x="-7" y="-7" width="14" height="14" viewBox="0 0 24 24">${ICON[s.kind]}</svg></g>`;
  }).join('');
  const w = (net.cols - 1) * SPACING, d = (net.rows - 1) * SPACING;
  return `<svg viewBox="-12 -12 ${w + 24} ${d + 24}" aria-hidden="true" focusable="false">${lines}${arrows}`
    + `<path class="map-route" d=""/>${places}<path class="map-car" d="M0-10 7 8 0 4-7 8z"/></svg>`;
}

function mount(ctx, town) {
  const { scope, audio } = ctx;
  const mode = modeFor(town.level, ctx.baby);
  const html = document.documentElement.classList;
  const calm = html.contains('calm') || Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const sim = createSim(town, { mode, calm });
  const reading = mode === 'free' && anyOrder(town.level);   // the oldest find their way on the map
  const mapped = mode === 'free';

  const first = town.stops[0].kind;
  const say = mode === 'auto' ? `Hold GO to drive ${to(first)}.`
    : town.order === 'any' ? `Visit all ${town.stops.length} places. Plan your way.`
      : mode === 'guide' ? `Drive ${to(first)}. Tap an arrow to turn.`
        : `Drive ${to(first)}. Keep to the right.`;
  ctx.tell(say);

  const canvas = h('canvas', { class: 'town-canvas', 'data-drag': '', role: 'img', 'aria-label': 'Your car in the town' });
  const next = h('div', { class: 'town-next', 'aria-hidden': 'true' });
  const status = h('p', { class: 'sr-only', 'aria-live': 'polite' });
  const list = h('ol', { class: 'town-list', 'aria-label': 'Places to visit' }, town.stops.map(s =>
    h('li', { class: 'town-stop', 'aria-label': Name(s.kind) }, icon(ICON[s.kind]))));
  // One place to reach is already shown beside the arrow.
  list.hidden = town.stops.length < 2;
  const map = button(scope, { class: 'town-map', 'aria-label': 'Map of the town. Make it bigger or smaller.', 'aria-pressed': 'false' }, () => {
    const big = map.classList.toggle('big');
    map.setAttribute('aria-pressed', String(big));
  }, draw(mapSvg(sim.net, town), 'town-map-art'));
  map.hidden = !mapped;
  const eye = button(scope, { class: 'town-eye', 'aria-label': 'Driver seat view', 'aria-pressed': 'false' }, () => {
    const now = view?.setCamera(view.camera === 'chase' ? 'driver' : 'chase');
    eye.setAttribute('aria-pressed', String(now === 'driver'));
  }, icon(GLYPH.camera));

  // Holding a control: a pointer, a key, or one press from a switch or screen reader.
  const held = { left: new Set(), right: new Set(), go: new Set(), stop: new Set(), back: new Set() };
  const least = { left: 0, right: 0, go: 0, stop: 0, back: 0 };
  const buttons = {};
  let clock = 0;
  const press = (name, by, min = 0.15) => {
    if (!held[name].size) audio.tap?.();
    held[name].add(by);
    least[name] = Math.max(least[name], clock + min);
    buttons[name]?.classList.add('down');
  };
  const lift = (name, by) => {
    held[name].delete(by);
    if (!held[name].size) buttons[name]?.classList.remove('down');
  };
  const liftAll = () => { for (const name in held) { held[name].clear(); least[name] = 0; buttons[name]?.classList.remove('down'); } };
  const on = name => held[name].size > 0 || clock < least[name];

  const control = (name, label, cls) => {
    const b = h('button', { type: 'button', class: `town-key ${cls}`, 'aria-label': label }, icon(GLYPH[name]));
    buttons[name] = b;
    scope.on(b, 'pointerdown', e => {
      e.preventDefault();
      b.setPointerCapture?.(e.pointerId);
      b.focus({ preventScroll: true });
      press(name, e.pointerId);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) scope.on(b, type, e => lift(name, e.pointerId));
    scope.on(b, 'keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (!e.repeat) press(name, 'key');
    });
    scope.on(b, 'keyup', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lift(name, 'key'); } });
    scope.on(b, 'blur', () => lift(name, 'key'));
    scope.on(b, 'click', e => { e.preventDefault(); if (e.detail === 0) press(name, 'once', name === 'go' ? 2 : 0.6), lift(name, 'once'); });
    scope.on(b, 'contextmenu', e => e.preventDefault());
    return b;
  };

  const pads = mode === 'auto'
    ? [h('div', { class: 'town-pad one' }, control('go', 'Go', 'go'))]
    : [h('div', { class: 'town-pad steer' }, control('left', mode === 'guide' ? 'Turn left' : 'Steer left', ''), control('right', mode === 'guide' ? 'Turn right' : 'Steer right', '')),
      h('div', { class: 'town-pad feet' }, mode === 'free' ? control('back', 'Back up', 'small') : null, control('stop', 'Stop', 'stop'), control('go', 'Go', 'go'))];

  const scene = h('div', { class: 'town-view' }, canvas, next, map, list, eye);
  const root = h('div', { class: `g g-town mode-${mode}${ctx.baby ? ' baby' : ''}` }, scene, h('div', { class: 'town-keys' }, pads), status);
  ctx.stage.append(root);

  // Without 3D the same drive is played on the map, so there is always a round to finish.
  const flat = () => {
    root.classList.add('flat');
    map.hidden = false;
    eye.hidden = true;
    ctx.tell('We will drive on the map this time.');
  };
  let waiting = null;
  let view = null;
  try {
    view = createView(canvas, scope, {
      sim, calm, colour: ctx.ride?.colour, body: ctx.ride?.kind === 'car' ? ctx.ride.body : undefined,
      onLost: () => { liftAll(); waiting = scope.child(); waiting.after(4000, () => { view = null; flat(); }); },
      onBack: () => waiting?.dispose(),
    });
  } catch (e) { console.warn(e); }
  if (!view) flat();
  Object.assign(root, { sim, view }); // for checks in the browser

  const KEYS = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'go', w: 'go', arrowdown: 'stop', s: 'stop' };
  scope.on(document, 'keydown', e => {
    const name = KEYS[e.key.toLowerCase()];
    if (!name || e.ctrlKey || e.metaKey || e.altKey) return;
    // The one pedal answers to any of the four arrows.
    const which = mode === 'auto' ? 'go' : name;
    e.preventDefault();
    if (!e.repeat) { press(which, e.key.toLowerCase()); guide?.(); }
  });
  scope.on(document, 'keyup', e => {
    const name = KEYS[e.key.toLowerCase()];
    if (name) lift(mode === 'auto' ? 'go' : name, e.key.toLowerCase());
  });
  scope.on(window, 'blur', liftAll);

  // What comes next on the way to the place.
  const ahead = () => {
    const path = sim.path();
    if (!path) return null;
    const goal = sim.goals.find(g => isStreet(path[path.length - 2], path[path.length - 1], g)) ?? sim.goals[0];
    const way = path.length > 2 ? turnKind(sim.net, path[0], path[1], path[2]) : sim.street.along < MID + ZONE ? 'here' : 'straight';
    return { path, goal, way };
  };
  let shown = '';
  const hud = () => {
    const a = ahead();
    const car = sim.car;
    const art = map.querySelector('svg');
    art?.querySelector('.map-car')?.setAttribute('transform', `translate(${car.x.toFixed(1)} ${car.z.toFixed(1)}) rotate(${(180 - car.h * 180 / Math.PI).toFixed(0)})`);
    const key = `${a?.way}:${a?.goal.kind}:${sim.left.length}:${sim.indicator}`;
    if (key === shown) return;
    shown = key;
    next.replaceChildren(...(a ? [reading ? '' : icon(GLYPH[a.way], 'way'), icon(ICON[a.goal.kind])] : []).filter(Boolean));
    if (a) status.textContent = reading ? `Places left: ${sim.goals.map(g => Name(g.kind)).join(', ')}.`
      : a.way === 'here' ? `${Name(a.goal.kind)} is just ahead.` : `Next: ${a.way === 'straight' ? 'go straight' : `turn ${a.way}`}.`;
    for (const way of ['left', 'right']) buttons[way]?.classList.toggle('asked', mode === 'guide' && sim.indicator === way);
    [...list.children].forEach((li, i) => {
      const done = !sim.left.some(s => s.i === i);
      li.classList.toggle('done', done);
      li.setAttribute('aria-label', `${Name(town.stops[i].kind)}${done ? ', visited' : ''}`);
      art?.querySelector(`.map-place[data-i="${i}"]`)?.classList.toggle('done', done);
    });
  };
  const showRoute = () => {
    const a = ahead();
    if (!a) return;
    const at = (p, q, along) => point(sim.net, p, q, along, 0).map(v => v.toFixed(1)).join(' ');
    const pts = [`${sim.car.x.toFixed(1)} ${sim.car.z.toFixed(1)}`, ...a.path.slice(1, -1).map((n, i) => at(a.path[i], n, SPACING)), at(a.path.at(-2), a.path.at(-1), MID)];
    map.querySelector('.map-route')?.setAttribute('d', `M${pts.join('L')}`);
  };

  // The control that helps now.
  const hint = step => {
    if (reading && step < 3) return map;
    if (reading) showRoute();
    if (reading) return { el: map, answer: true };
    if (mapped && step > 1) showRoute();
    const a = ahead();
    if (buttons[a?.way] && sim.indicator !== a.way && sim.street.along > SPACING / 3) return buttons[a.way];
    return buttons.go;
  };
  let guide = () => ctx.guide(hint);
  guide();

  const hear = event => {
    const { type } = event;
    if (type === 'red') ctx.tell('Red light. We wait for green.');
    else if (type === 'walker') ctx.tell('People are crossing. We wait.');
    else if (type === 'go') ctx.tell(event.was === 'red' ? 'Green light. Off we go!' : 'All across. Off we go!');
    else if (type === 'oneway') ctx.tell('One way only. Find another street.');
    else if (type === 'ask') ctx.tell(`Which way? Tap ${event.ways.join(' or ').replace('straight or ', '').replace(' or straight', '')}.`);
    else if (type === 'turn') { if (event.way) ctx.tell(`We will turn ${event.way}.`, { say: false }); }
    else if (type === 'bump') { ctx.thud(); if (event.on === 'car') ctx.tell('Another car. We wait.'); else if (event.on === 'kerb') ctx.tell('The kerb. Steer back to the road.'); }
    else if (type === 'arrived') {
      audio.horn?.();
      const i = event.stop;
      ctx.mark(town.stops[i].kind, true);
      map.querySelector('.map-route')?.setAttribute('d', '');
      if (event.left) ctx.tell(town.order === 'any' ? `${Name(event.kind)}! ${event.left} to go.` : `${Name(event.kind)}! Now drive ${to(sim.goals[0].kind)}.`);
      else ctx.tell(`${Name(event.kind)}. We made it!`);
    } else if (type === 'done') {
      ctx.guide(null);
      guide = null;
      liftAll();
      scope.after(700, () => ctx.win(scene));
    }
  };

  let last = 0, owed = 0, frame = 0, woke = 0;
  const STEP = 1 / 60;
  const tick = now => {
    frame = requestAnimationFrame(tick);
    const ms = last ? now - last : 0;
    last = now;
    const dt = Math.min(0.1, ms / 1000);
    clock += dt;
    owed += dt;
    const input = { steer: (on('right') ? 1 : 0) - (on('left') ? 1 : 0), go: on('go'), stop: on('stop'), back: on('back') };
    while (owed >= STEP) {
      owed -= STEP;
      for (const e of sim.step(STEP, input)) hear(e);
    }
    // Driving counts as playing: no hint while the car is being driven along.
    if (guide && input.go && Math.abs(sim.car.v) > 1 && clock - woke > 1) { woke = clock; guide(); }
    hud();
    view?.pace(ms);
    view?.draw(dt);
  };
  const run = () => {
    cancelAnimationFrame(frame);
    last = 0;
    if (document.hidden) liftAll();
    else frame = requestAnimationFrame(tick);
  };
  scope.on(document, 'visibilitychange', run);
  scope.add(() => cancelAnimationFrame(frame));
  hud();
  run();
}

export default {
  id: 'town',
  title: 'Town Drive',
  family: 'cars',
  place: 'Little Town',
  skill: 'Steers, stops at red lights and finds places. Later, reads a map, follows one-way streets and plans a route.',
  tip: 'On a walk, let your child lead the way home and say which way to turn at each corner.',
  free: false,
  top: 10,
  voice: 'cars',
  paper: 'cars',
  close: 'Safely there. Lovely driving!',
  ask: 'Which way did you go, and was there another way?',
  make: (level, rng) => makeTown(level, rng),
  // A round is sound when every place can be reached in turn, without breaking a rule of the road.
  verify(town, level) {
    const net = buildNet(town);
    if (town.level !== level) throw new Error('wrong level');
    if (!sound(net)) throw new Error('a street leads nowhere');
    if (!town.stops.length || new Set(town.stops.map(s => `${s.a},${s.b}`)).size !== town.stops.length) throw new Error('two places on one street');
    let at = [town.start.from, town.start.to];
    for (const stop of town.stops) {
      if (!PLACES.includes(stop.kind)) throw new Error('unknown place');
      const path = route(net, at[0], at[1], (a, b) => isStreet(a, b, stop));
      if (!path) throw new Error(`no way to the ${stop.kind}`);
      at = path.slice(-2);
    }
    if (town.lights.some(n => net.nodes[n].next.length < 3)) throw new Error('lights where nothing meets');
    return true;
  },
  mount,
  art: () => frame('<rect width="160" height="112" class="f-sky"/><path d="M62 40h36l34 72H28z" class="f-ink"/><path d="M80 46v12m0 12v16m0 12v14" class="s-foam" fill="none" stroke-width="4"/>'
    + '<path d="M8 44 26 30l18 14v30H8z" class="f-sand"/><path d="M116 36h34v38h-34z" class="f-pink"/><circle cx="103" cy="42" r="8" class="f-leaf"/>'
    + '<rect x="56" y="72" width="48" height="24" rx="10" class="f-red"/><rect x="64" y="64" width="32" height="16" rx="7" class="f-red"/><path d="M68 68h24v9H68z" class="f-foam"/>', 160, 112),
  scene: () => sceneArt('A car driving down a street between houses', '<rect y="150" width="400" height="64" class="f-stone"/>'
    + '<path d="M0 182H400" class="s-foam" fill="none" stroke-width="4" stroke-dasharray="20 16"/>'
    + '<path d="M30 110 66 82l36 28v40H30z" class="f-sand"/><path d="M290 92h70v58h-70z" class="f-pink"/><circle cx="250" cy="112" r="22" class="f-leaf"/>'
    + '<rect x="130" y="148" width="100" height="36" rx="16" class="f-red"/><path d="M150 148c6-26 50-26 60 0z" class="f-red"/>'
    + '<circle cx="156" cy="186" r="13" class="f-ink"/><circle cx="206" cy="186" r="13" class="f-ink"/>'),
};
