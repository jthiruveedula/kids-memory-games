// My ride: a child builds a car or a bike by tapping pictures. Every tap is saved at once.
import { button, draw, h, pic } from '../engine/dom.js';
import { BODIES, COLOURS, FLAGS, WHEELS, rideArt, rideSvg } from '../vehicle.js';

const COLOUR_NAMES = { red: 'red', sea: 'blue', sun: 'yellow', leaf: 'green', plum: 'purple', pink: 'pink' };
const WHEEL_NAMES = { plain: 'plain wheels', spokes: 'spoked wheels', star: 'star wheels' };
const FLAG_NAMES = { none: 'no flag', pennant: 'pennant flag', star: 'star flag', whale: 'whale flag' };
const cap = s => s[0].toUpperCase() + s.slice(1);

const art = (box, inner) => `<svg class="art" viewBox="${box}" aria-hidden="true" focusable="false">${inner}</svg>`;
// Where the back wheel sits in the side view, so the wheel choices can show it close up.
const wheelBox = r => {
  if (r.kind === 'car') return '12 36 26 26';
  const [x, size] = [[22, 16], [24, 10], [20, 14], [20, 15]][r.body];
  return `${x - size - 2} ${58 - 2 * size} ${2 * size + 4} ${2 * size + 4}`;
};
const swatch = colour => art('0 0 40 40', `<circle cx="20" cy="20" r="17" class="f-${colour} s-ink" stroke-width="2.5"/>`);
// The same for the flag: a square about the foot of its pole.
const flagBox = r => {
  const [x, y] = (r.kind === 'car' ? [[15, 24], [12, 30], [14, 12], [22, 28]] : [[31, 18], [14, 30], [12, 27], [12, 21]])[r.body];
  return `${x - 26} ${y - 30} 40 40`;
};
// The first row is a car above a bike; the others show what is chosen now.
const BOTH = r => art('-6 -14 108 150', `${rideArt({ ...r, kind: 'car', body: 0, flag: 0 })}<g transform="translate(0 74)">${rideArt({ ...r, kind: 'bike', body: 0, flag: 0 })}</g>`);
const tabPicture = (part, r) => {
  if (part.key === 'kind') return BOTH(r);
  if (part.key === 'flag') return part.picture(r, r.flag || 1);
  return part.picture(r, r[part.key]);
};

// What each row of the garage offers: its choices, their names and their pictures.
const PARTS = [
  { key: 'kind', title: 'Car or bike', values: () => ['car', 'bike'], name: v => cap(v),
    picture: (r, v) => rideSvg({ ...r, kind: v, flag: 0 }) },
  { key: 'body', title: 'Shape', values: r => BODIES[r.kind].map((_, i) => i), name: (v, r) => cap(BODIES[r.kind][v]),
    picture: (r, v) => rideSvg({ ...r, body: v, flag: 0 }) },
  { key: 'colour', title: 'Colour', values: () => COLOURS.map((_, i) => i), name: v => cap(COLOUR_NAMES[COLOURS[v]]),
    picture: (r, v) => swatch(COLOURS[v]) },
  { key: 'wheels', title: 'Wheels', values: () => WHEELS.map((_, i) => i), name: v => cap(WHEEL_NAMES[WHEELS[v]]),
    picture: (r, v) => art(wheelBox(r), rideArt({ ...r, wheels: v, flag: 0 })) },
  { key: 'flag', title: 'Flag', values: () => FLAGS.map((_, i) => i), name: v => cap(FLAG_NAMES[FLAGS[v]]),
    picture: (r, v) => (v ? art(flagBox(r), rideArt({ ...r, flag: v }))
      : art('0 0 40 40', '<circle cx="20" cy="20" r="13" class="s-stone" fill="none" stroke-width="4"/><path d="M11 29 29 11" class="s-stone" stroke-width="4" stroke-linecap="round"/>')) },
];

const scenery = (box, inner) => `<svg class="art" viewBox="${box}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${inner}</svg>`;
const HILLS = scenery('0 0 400 90', '<circle cx="322" cy="26" r="18" class="f-sun"/><path d="M0 90V62q60-40 130-8t140-12q70-30 130 14v34Z" class="f-leaf"/>'
  + '<path d="M0 90V74q90-26 190 0t210-6v22Z" class="f-moss"/>');
const ROAD = scenery('0 0 400 60', '<rect width="400" height="60" class="f-stone"/><rect width="400" height="7" class="f-moss"/>'
  + '<path d="M8 36h44M96 36h44M184 36h44M272 36h44M360 36h40" class="s-foam" fill="none" stroke-width="5" stroke-linecap="round"/>');

export function garage(view, scope, app) {
  let ride = { ...app.store.profile.ride };
  let open = 'kind';
  const car = h('span', { class: 'shop-ride', role: 'img' });
  const road = draw(ROAD, 'shop-road'), hills = draw(HILLS, 'shop-hills');
  const stage = h('div', { class: 'shop-stage' }, hills, road, car);

  const panels = PARTS.map(part => h('fieldset', { class: `shop-panel shop-${part.key}`, hidden: part.key !== open },
    h('legend', { class: 'shop-legend' }, part.title), h('div', { class: 'shop-choices' })));
  const tabs = PARTS.map((part, i) => button(scope, {
    class: 'shop-tab', 'aria-label': part.title, title: part.title, 'aria-pressed': String(part.key === open),
  }, () => show(i)));

  function show(i) {
    open = PARTS[i].key;
    app.audio.tap();
    panels.forEach((p, k) => { p.hidden = k !== i; });
    tabs.forEach((t, k) => t.setAttribute('aria-pressed', String(k === i)));
  }

  // The choices keep their inputs, so keyboard focus stays where it was; only the pictures change.
  function fill(part, panel) {
    const row = panel.lastElementChild;
    const values = part.values(ride);
    if (row.children.length !== values.length) {
      row.replaceChildren(...values.map(v => h('label', { class: 'shop-choice' },
        h('input', { type: 'radio', name: `ride-${part.key}`, value: String(v) }), h('span', { class: 'shop-face' }))));
    }
    values.forEach((v, k) => {
      const [input, face] = row.children[k].children;
      input.checked = ride[part.key] === v;
      input.setAttribute('aria-label', part.name(v, ride));
      face.replaceChildren(draw(part.picture(ride, v)));
    });
  }

  function paint(drive) {
    PARTS.forEach((part, i) => {
      fill(part, panels[i]);
      tabs[i].replaceChildren(draw(tabPicture(part, ride)));
    });
    car.replaceChildren(draw(rideSvg(ride)));
    car.setAttribute('aria-label', `Your ${COLOUR_NAMES[COLOURS[ride.colour]]} ${BODIES[ride.kind][ride.body]}, ${WHEEL_NAMES[WHEELS[ride.wheels]]}, ${FLAG_NAMES[FLAGS[ride.flag]]}`);
    if (!drive) return;
    car.classList.remove('arrive');
    void car.offsetWidth;
    car.classList.add('arrive');
  }

  panels.forEach((panel, i) => scope.on(panel, 'change', e => {
    const key = PARTS[i].key, value = key === 'kind' ? e.target.value : Number(e.target.value);
    if (ride[key] === value) return;
    // The other kind has its own shapes, so it starts on its first one.
    ride = { ...ride, [key]: value, ...(key === 'kind' ? { body: 0 } : {}) };
    app.store.setRide(ride);
    app.audio.tap();
    paint(true);
  }));

  const go = button(scope, { class: 'btn primary shop-go', 'aria-label': 'Go for a drive' }, () => {
    app.audio.tap();
    app.store.setRide(ride);
    app.go('#/play/drive');
  }, pic('right'));

  app.title('My ride');
  view.classList.add('ride-view');
  view.append(h('div', { class: 'ride-shop' },
    h('header', { class: 'shop-top' },
      app.iconButton(scope, 'back', 'Home', () => app.go('#/')),
      h('h1', { tabindex: '-1' }, 'My ride'),
      app.soundButton(scope)),
    stage,
    h('div', { class: 'shop-bench' },
      h('div', { class: 'shop-tabs', role: 'group', 'aria-label': 'Parts' }, tabs),
      h('div', { class: 'shop-panels' }, panels),
      go)));
  paint(true);
}
