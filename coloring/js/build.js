// Build a car or bike: pick a body, the wheels and one extra, then colour what you made.
import { button, h } from '../../js/engine/dom.js';
import { cleanRide } from '../../js/vehicle.js';
import { drawnId, sketch } from './draw.js';
import { colourSketch } from './example.js';
import { PARTS, rigName } from './pages-rig.js';
import { house } from './parts.js';

const ROWS = [['body', 'Body'], ['wheels', 'Wheels'], ['extra', 'Extras']];
const AREA = { w: 1200, h: 900 };   // the whole page, as it will be coloured

function show(canvas, id, paint) {
  const g = canvas.getContext('2d'), k = canvas.width / AREA.w;
  g.setTransform(1, 0, 0, 1, 0, 0);
  paint(g, id, k);
}

export function build(app, scope, id) {
  const kind = id === 'bike' ? 'bike' : 'car';
  const youngest = app.prefs.band === 'A';
  // It starts as the child's own ride, where that is the same sort of vehicle.
  const own = cleanRide(app.store.profile?.ride);
  const pick = { body: own.kind === kind ? own.body : 0, wheels: own.kind === kind ? own.wheels : 0, extra: 0 };
  const made = choice => drawnId(rigName(kind, { ...pick, ...choice }), app.seed, youngest);
  const canvas = width => h('canvas', { width, height: Math.round(width * AREA.h / AREA.w), 'aria-hidden': 'true' });

  const big = canvas(720), choices = [];
  const paintAll = () => {
    show(big, made(), sketch);
    for (const c of choices) {
      show(c.art, made({ [c.part]: c.n }), colourSketch);
      c.el.setAttribute('aria-pressed', String(pick[c.part] === c.n));
    }
  };
  const row = ([part, word]) => h('section', {}, h('h2', {}, word), h('div', { class: 'parts' }, PARTS[kind][part].map((name, n) => {
    const art = canvas(216);
    const el = button(scope, { class: 'part-choice', 'aria-label': name }, () => {
      pick[part] = n; app.audio.tap(); app.say(name); paintAll();
    }, art, h('span', { class: 'card-name', 'aria-hidden': 'true' }, name));
    choices.push({ part, n, art, el });
    return el;
  })));

  const title = `Build a ${kind}`;
  const el = h('main', { class: 'screen build' },
    h('header', { class: 'top' }, house(`#pick/${kind}s`, 'Back'), h('h1', { tabindex: '-1' }, title)),
    h('div', { class: 'bench' },
      h('div', { class: 'made' }, big,
        button(scope, { class: 'btn made-go' }, () => { app.audio.good(); app.go(`page/${made()}`); }, 'Colour it')),
      h('div', { class: 'choosing' }, ROWS.map(row))));
  return { el, title, ready() { paintAll(); } };
}
