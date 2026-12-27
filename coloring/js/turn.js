// Turn a friend round and paint it. One finger does both: a push turns it, a tap paints.
import { button, draw, h, nudge } from '../../js/engine/dom.js';
import { mix } from '../../js/today.js';
import { icon } from './icons.js';
import { BOXES } from './mix.js';
import { bare, BOX, MODELS, picture, reach, SEEN, share, view, VIEWS } from './models.js';
import { look, tray } from './palette.js';
import { house } from './parts.js';
import { Noticer } from './voice.js';
import { whoFirst } from './hello.js';

const STEP = 70;       // a push this long, in pixels, goes to the next side
const TAP = { far: 10, long: 300 };
const HOME = 3000;     // the youngest are brought back to the best side after this rest
const DEPTH = 60;
const still = () => document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;

export const isTap = (far, ms) => far < TAP.far && ms < TAP.long;
export const nextView = (at, by) => (((at + by) % VIEWS.length) + VIEWS.length) % VIEWS.length;
/** The short way round to the best side: -1, 0 or 1. */
export function homeward(at) {
  const gap = nextView(VIEWS.indexOf('hero'), -at);
  return gap === 0 ? 0 : gap <= VIEWS.length / 2 ? 1 : -1;
}

/** Only colours on parts this friend has. Anything else in storage is ignored. */
export function clean(model, saved) {
  const good = {};
  for (const id of Object.keys(model.parts)) if (/^#[0-9a-f]{6}$/i.test(saved?.[id] ?? '')) good[id] = saved[id];
  return good;
}
const slot = (who, model) => `coloring:turn:${who}:${model.id}`;
function load(app, model) {
  try { return clean(model, JSON.parse(app.disk.getItem(slot(app.who, model)))); } catch { return {}; }
}
const portrait = (app, model) => draw(picture(model, 'hero', load(app, model)), 'thumb');

/** The way in from the page picker, wearing whatever it was last painted. */
export const turnCard = (app, scope, model) => button(scope, { class: 'card turning', 'aria-label': `Turn and paint ${model.name}` }, () => {
  app.audio.tap();
  app.go(`turn/${model.id}`);
}, portrait(app, model), h('span', { class: 'card-name', 'aria-hidden': 'true' }, model.name));

export function turn(app, scope, model) {
  const { audio } = app, { kit: band } = app.prefs, little = band === 'A';
  const say = text => app.say(text), noticer = new Noticer(say);
  let coat = load(app, model), at = VIEWS.indexOf('hero'), box = mix(app.seed, 7) % BOXES.length, held = null;
  const past = [];

  const stage = h('div', { class: 'stage', role: 'group' });
  const room = h('div', { class: 'room' }, stage);
  const label = id => share(model, id, little).say;

  function show(way = 0) {
    const had = stage.contains(document.activeElement) ? document.activeElement.dataset.part : null;
    stage.innerHTML = picture(model, VIEWS[at], coat, label);
    stage.setAttribute('aria-label', `${model.name}, ${SEEN[VIEWS[at]]}`);
    if (had) (stage.querySelector(`[data-part="${had}"]`) ?? stage.querySelector('[data-part]')).focus();
    if (way && !still()) nudge(scope, stage, way > 0 ? 'came-left' : 'came-right', 260);
  }
  function go(by) {
    at = nextView(at, by);
    audio.tone(300 + at * 30, .08, { gain: .06 });
    show(by);
  }

  // Colours
  const chips = h('div', { class: little ? 'chips' : 'chips many', role: 'group', 'aria-label': 'Colours' });
  function fillTray() {
    const paints = tray({ band, box }).family;
    held = paints.find(p => p.name === held?.name) ?? paints[0];
    const all = paints.map(p => button(scope, { class: 'chip', style: { '--paint': look(p) }, 'aria-label': p.name, 'aria-pressed': String(p === held) }, b => {
      held = p;
      audio.tap(); say(p.name); noticer.chose(p.name);
      for (const other of all) other.setAttribute('aria-pressed', String(other === b));
    }));
    chips.replaceChildren(...(little ? all : [h('div', { class: 'paints' }, all)]));
    noticer.chose(held.name);
  }

  // Painting
  function wear(next) {
    coat = next;
    for (const g of stage.querySelectorAll('[data-part]')) g.setAttribute('fill', coat[g.dataset.part] ?? bare(g.dataset.part));
    try { app.disk.setItem(slot(app.who, model), JSON.stringify(coat)); } catch { /* It still shows, it just is not kept. */ }
    back.classList.toggle('asleep', !past.length);
    back.setAttribute('aria-disabled', String(!past.length));
  }
  function keep() { past.push(coat); if (past.length > DEPTH) past.shift(); }
  function dab(id) {
    const { paints } = share(model, id, little);
    if (paints.some(p => coat[p] !== held.hex)) {
      keep();
      wear({ ...coat, ...Object.fromEntries(paints.map(p => [p, held.hex])) });
      noticer.did('fill');
    }
    audio.soft();
    if (still()) return;
    for (const g of stage.querySelectorAll('[data-part]')) if (paints.includes(g.dataset.part)) nudge(scope, g, 'boop', 220);
  }

  // One finger: a push turns, a tap paints. A push never leaves paint behind.
  let touch = null;
  function under(e) {
    const direct = e.target.closest?.('[data-part]')?.dataset.part ?? null;
    const m = stage.firstElementChild.getScreenCTM();
    if (!m) return direct;
    const spot = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const seen = view(model, VIEWS[at]);
    // A small part that was hit squarely wins. Little fingers also get the space around it.
    if (seen.pads.some(([id]) => id === direct) || (direct && !little)) return direct;
    return reach(seen, spot.x, spot.y) ?? direct;
  }
  scope.on(room, 'pointerdown', e => {
    if (touch || !e.isPrimary || e.button > 0) return;
    touch = { id: e.pointerId, part: under(e), x: e.clientX, y: e.clientY, from: e.clientX, far: 0, t: e.timeStamp };
    room.setPointerCapture?.(e.pointerId);
  });
  scope.on(room, 'pointermove', e => {
    if (e.pointerId !== touch?.id) return;
    touch.far = Math.max(touch.far, Math.hypot(e.clientX - touch.x, e.clientY - touch.y));
    const by = e.clientX - touch.from;
    if (Math.abs(by) < STEP) return;
    touch.from = e.clientX;
    go(Math.sign(by));
  });
  scope.on(room, 'pointerup', e => {
    if (e.pointerId !== touch?.id) return;
    const { part, far, t } = touch;
    touch = null;
    if (part && isTap(far, e.timeStamp - t)) dab(part);
  });
  scope.on(room, 'pointercancel', () => { touch = null; });
  scope.on(stage, 'keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); go(e.key === 'ArrowRight' ? 1 : -1); return; }
    const id = e.target.dataset?.part;
    if (!id || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    if (!e.repeat) dab(id);
  });

  // Buttons
  const back = button(scope, { class: 'big', 'aria-label': 'Undo' }, () => {
    if (!past.length) return;
    audio.tap(); wear(past.pop()); noticer.undid();
  }, icon('back'));
  const anew = button(scope, { class: 'big', 'aria-label': `A fresh ${model.name}` }, () => {
    audio.good(); say(`A fresh ${model.name}!`);
    if (Object.keys(coat).length) keep();
    box = (box + 1) % BOXES.length;
    fillTray(); wear({});
  }, icon('again'));
  const friend = Object.values(MODELS).find(m => m !== model);
  const other = button(scope, { class: 'big other', 'aria-label': `Paint ${friend.name}` }, () => { audio.tap(); app.go(`turn/${friend.id}`); }, portrait(app, friend));
  const arrow = (by, words, name) => button(scope, { class: 'big', 'aria-label': words }, () => go(by), icon(name));
  const turns = h('div', { class: 'turns', role: 'group', 'aria-label': 'Turn' }, arrow(-1, 'Turn left', 'left'),
    little ? null : button(scope, { class: 'big', 'aria-label': 'Back to the first side' }, () => { const way = homeward(at); if (way) { at = VIEWS.indexOf('hero'); audio.tap(); show(way); } }, icon('star')),
    arrow(1, 'Turn right', 'right'));

  const el = h('main', { class: 'screen painting turner' },
    h('h1', { class: 'sr-only', tabindex: '-1' }, `Turn and paint ${model.name}`),
    h('div', { class: 'bar' }, house('#pick', 'Back'), other, anew, back),
    room, turns, h('div', { class: 'dock' }, chips));

  // The youngest are brought back to the best side when they rest. Any touch stops it.
  if (little) {
    let rest = () => {};
    const homeStep = () => {
      // A tapped part keeps focus, so only a keyboard's visible focus counts as still working.
      if (still() || touch || stage.querySelector(':focus-visible')) return;
      const way = homeward(at);
      if (!way) return;
      go(way);
      rest = scope.after(260, homeStep);
    };
    const wait = () => { rest?.(); rest = scope.after(HOME, homeStep); };
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) scope.on(el, type, wait);
  }

  fillTray(); show(); wear(coat);
  return { el, title: model.name, ready() { say(model.hello); whoFirst(app, scope, el); } };
}
