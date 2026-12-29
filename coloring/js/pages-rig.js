// A car or bike the child has put together: a body, a set of wheels and one extra, drawn as a page.
// The choices are letters inside the page's kind, so a built page is remembered like any other.
import { TAU, at, layer, line } from './pen.js';
import { fill, flat, sides, form, star, cloud } from './season.js';
import { guard, lamp, pedals, road, saddle, tube, weather } from './pages-bikes.js';

export const PARTS = {
  car: { body: ['Racer', 'Pickup', 'Van', 'Beetle'], wheels: ['Round', 'Spokes', 'Stars'], extra: ['Nothing', 'Flag', 'Big star', 'Bags on top'] },
  bike: { body: ['Bicycle', 'Scooter', 'Motorbike', 'Dirt bike'], wheels: ['Round', 'Spokes', 'Stars'], extra: ['Nothing', 'Flag', 'Big star', 'Basket'] },
};
const ABC = 'abcd';

export const rigName = (kind, { body, wheels, extra }) => `rig${kind === 'bike' ? 'b' : 'c'}${ABC[body]}${ABC[wheels]}${ABC[extra]}`;

const sun = '#ffd646', amber = '#ffb52e', orange = '#ff9a2e', red = '#ee5a50', blue = '#5c97e8', teal = '#46b7a6', violet = '#9668d2';
const green = '#5fbc68', wood = '#d69d62', cream = '#fdf0d5', snow = '#fdfdf8', grey = '#cfd8e8', coal = '#6d6f86', pale = '#c5e9ff';

const WHEELS_AT = {
  car: [[[310, 655, 100], [890, 655, 100]]],
  bike: [[[300, 610, 140], [900, 610, 140]], [[320, 655, 95], [890, 655, 95]], [[310, 625, 130], [890, 625, 130]], [[305, 620, 135], [900, 620, 135]]],
};
const spots = (kind, body) => WHEELS_AT[kind][kind === 'car' ? 0 : body];

function wheel(g, [x, y, r], style, big, fine, knobs) {
  layer(g, 'wheel');
  if (knobs) for (let i = 0; i < 14; i++) at(g, x, y, 1, i / 14 * TAU, () => flat(coal, g, -r * 0.09, -r * 1.07, r * 0.18, r * 0.16, 5));
  fill(coal, g, x, y, r);
  fill(style === 1 ? snow : grey, g, x, y, r * 0.7);
  if (style === 1) for (let i = 0, n = big ? 6 : fine ? 12 : 8; i < n; i++) { const a = i / n * TAU; line(g, p => { p.moveTo(x, y); p.lineTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); }); }
  if (style === 2) star(sun, g, x, y, r * 0.64);
  else {
    if (style === 0 && !big) fill(snow, g, x, y, r * 0.46);
    fill(sun, g, x, y, r * (big ? 0.26 : 0.18));
  }
  layer(g);
}

const glass = (g, ...pts) => sides(pale, g, ...pts);
// Each car body answers with where a roof load, a side star and a flag pole go.
const CARS = [
  function racer(g, big, loaded) {
    const wing = !big && !loaded;   // luggage takes the spoiler's place
    if (wing) flat(coal, g, 190, 450, 40, 130, 8);   // drawn first, so the body holds the spoiler up
    fill(sun, g, 610, 450, 78); flat(pale, g, 612, 420, 88, 46, 20);
    form(red, g, p => { p.moveTo(150, 660); p.lineTo(170, 535); p.quadraticCurveTo(330, 540, 440, 470); p.lineTo(530, 455); p.lineTo(575, 510); p.lineTo(700, 505); p.quadraticCurveTo(960, 520, 1110, 620); p.quadraticCurveTo(1130, 665, 1090, 680); p.lineTo(170, 690); p.closePath(); });
    flat(sun, g, 430, 600, 320, 40, 18);
    if (wing) flat(red, g, 130, 420, 160, 52, 14);
    if (!big) lamp(g, 1055, 620, 24);
    return { roof: [330, 532], side: [590, 560, 70], rear: [350, 520] };
  },
  function pickup(g, big) {
    form(teal, g, p => { p.moveTo(560, 660); p.lineTo(560, 340); p.quadraticCurveTo(560, 320, 590, 320); p.lineTo(800, 320); p.lineTo(900, 480); p.lineTo(1050, 500); p.quadraticCurveTo(1100, 510, 1100, 560); p.lineTo(1100, 660); p.closePath(); });
    glass(g, 605, 360, 780, 360, 862, 480, 605, 480);
    flat(teal, g, 110, 500, 450, 160, 16);
    if (!big) { line(g, p => { p.moveTo(110, 550); p.lineTo(560, 550); }); flat(grey, g, 620, 520, 70, 22, 10); flat(grey, g, 1085, 610, 60, 40, 12); }
    lamp(g, 1055, 545, 28);
    return { roof: [690, 320], side: [668, 590, 50], rear: [140, 500] };
  },
  function van(g, big) {
    form(amber, g, p => { p.moveTo(120, 660); p.lineTo(120, 340); p.quadraticCurveTo(120, 270, 200, 270); p.lineTo(870, 270); p.quadraticCurveTo(960, 280, 1010, 400); p.lineTo(1080, 500); p.quadraticCurveTo(1100, 530, 1100, 580); p.lineTo(1100, 660); p.closePath(); });
    for (const x of big ? [180, 500] : [170, 370, 570]) flat(pale, g, x, 325, big ? 270 : 165, 140, 26);
    glass(g, 790, 325, 890, 325, 990, 465, 790, 465);
    line(g, p => { p.moveTo(120, 520); p.lineTo(1088, 520); });
    lamp(g, 1055, 575, 28);
    return { roof: [520, 270], side: [580, 600, 62], rear: [640, 272] };
  },
  function beetle(g, big) {
    form(violet, g, p => { p.moveTo(130, 660); p.quadraticCurveTo(140, 520, 300, 480); p.quadraticCurveTo(390, 280, 610, 280); p.quadraticCurveTo(820, 290, 880, 470); p.quadraticCurveTo(1100, 500, 1100, 660); p.closePath(); });
    form(pale, g, p => { p.moveTo(390, 475); p.quadraticCurveTo(440, 330, 590, 325); p.lineTo(590, 475); p.closePath(); });
    form(pale, g, p => { p.moveTo(625, 475); p.lineTo(625, 325); p.quadraticCurveTo(770, 335, 810, 475); p.closePath(); });
    if (!big) { line(g, p => { p.moveTo(608, 290); p.lineTo(608, 650); }); flat(grey, g, 640, 520, 60, 20, 10); flat(grey, g, 100, 610, 60, 40, 12); }
    lamp(g, 1045, 560, 32);
    return { roof: [610, 285], side: [560, 592, 52], rear: [200, 520] };
  },
];

const BIKES = [
  function bicycle(g, big, fine, w) {
    const [[ax, ay], [bx, by]] = [[300, 610], [900, 610]], wide = big ? 44 : 34;
    wheel(g, [ax, ay, 140], w, big, fine); wheel(g, [bx, by, 140], w, big, fine);
    tube(red, g, ax, ay, 570, 625, wide * 0.8); tube(red, g, ax, ay, 492, 400, wide * 0.7);
    tube(red, g, 500, 410, 795, 390, wide); tube(red, g, 570, 625, 802, 420, wide * 1.15);
    tube(red, g, 570, 625, 488, 360, wide);
    tube(grey, g, 818, 455, bx, by, wide * 0.7); tube(red, g, 778, 345, 824, 465, wide * 1.1);
    pedals(g, 570, 625, big, fine);
    saddle(coal, g, 476, 338, 92);
    tube(coal, g, 780, 348, 850, 305, 30); tube(coal, g, 850, 305, 905, 330, 34);
    return { roof: [860, 330], side: [560, 420, 50], plate: true, rear: [330, 470] };
  },
  function scooter(g, big, fine, w) {
    tube(grey, g, 890, 655, 810, 270, 40);
    flat(teal, g, 300, 605, 560, 52, 24);
    guard(teal, g, 320, 655, 95, 0.55, 0.95, 0.22);
    wheel(g, [320, 655, 95], w, big, fine); wheel(g, [890, 655, 95], w, big, fine);
    tube(coal, g, 730, 265, 900, 265, 40);
    if (!big) { fill(red, g, 915, 265, 24); flat(coal, g, 420, 590, 300, 24, 10); lamp(g, 850, 390, 30); }
    return { roof: [885, 440], side: [845, 488, 44], plate: true, rear: [300, 580] };
  },
  function motorbike(g, big, fine, w) {
    wheel(g, [310, 625, 130], w, big, fine); wheel(g, [890, 625, 130], w, big, fine);
    guard(red, g, 310, 625, 130, 0.56, 0.86); guard(red, g, 890, 625, 130, 0.62, 0.9);
    tube(grey, g, 890, 625, 775, 350, 40);
    flat(grey, g, 450, 510, 290, 150, 36);
    if (!big) { fill(snow, g, 590, 585, 55); fill(coal, g, 590, 585, 22); }
    tube(grey, g, 480, 660, 180, 718, big ? 54 : 40);   // the pipe runs under the hub cap, not across it
    tube(coal, g, 310, 625, 520, 570, 34);
    form(red, g, p => { p.moveTo(520, 510); p.quadraticCurveTo(540, 380, 700, 390); p.quadraticCurveTo(800, 400, 790, 510); p.closePath(); });
    saddle(coal, g, 410, 470, 140);
    tube(coal, g, 780, 370, 720, 300, 30); tube(coal, g, 720, 300, 660, 305, 42);
    lamp(g, 830, 400, 42);
    for (const x of [310, 890]) fill(sun, g, x, 625, 30);   // a clean cap over the tube ends
    return { roof: [875, 370], side: [650, 455, 42], rear: [250, 500] };
  },
  function dirtbike(g, big, fine, w) {
    wheel(g, [305, 620, 135], w, big, fine, true); wheel(g, [900, 620, 135], w, big, fine, true);
    tube(blue, g, 900, 620, 780, 330, 44);
    flat(grey, g, 470, 500, 250, 140, 34);
    if (!big) { fill(snow, g, 595, 570, 52); fill(coal, g, 595, 570, 20); }
    tube(coal, g, 305, 620, 530, 570, 34);
    form(green, g, p => { p.moveTo(170, 385); p.lineTo(300, 385); p.lineTo(500, 375); p.lineTo(700, 370); p.lineTo(790, 410); p.lineTo(690, 530); p.lineTo(520, 520); p.lineTo(420, 460); p.closePath(); });
    form(green, g, p => { p.moveTo(790, 400); p.quadraticCurveTo(940, 380, 1070, 450); p.quadraticCurveTo(930, 440, 800, 460); p.closePath(); });
    form(coal, g, p => { p.moveTo(300, 385); p.quadraticCurveTo(470, 340, 690, 340); p.lineTo(680, 385); p.quadraticCurveTo(480, 420, 300, 385); });
    tube(grey, g, 480, 600, 200, 480, big ? 52 : 40);
    tube(coal, g, 775, 345, 750, 265, 30); tube(coal, g, 750, 265, 690, 260, 42);
    if (!big) flat(snow, g, 795, 350, 60, 80, 18);
    for (const x of [305, 900]) fill(sun, g, x, 620, 30);
    return { roof: [850, 340], side: [640, 440, 46], rear: [240, 420] };
  },
];

function pennant(g, [x, y]) {
  // The flag stays under the clouds.
  const px = Math.max(x, 250), up = Math.max(160, Math.min(280, y - 200)), k = up / 280, top = y - up;
  tube(wood, g, px, y, px - 40 * k, top, 18);
  sides(orange, g, px - 40 * k, top - 2, px - 220 * k, top + 48 * k, px - 27 * k, top + 100 * k);
}
function load(g, kind, [x, y]) {
  if (kind === 'car') {
    flat(grey, g, x - 190, y - 26, 380, 26, 10);
    flat(wood, g, x - 165, y - 126, 170, 100, 18); flat(red, g, x + 25, y - 101, 140, 75, 18);
    line(g, p => { p.moveTo(x - 110, y - 126); p.lineTo(x - 110, y - 26); p.moveTo(x - 50, y - 126); p.lineTo(x - 50, y - 26); });
  } else {
    fill(red, g, x + 100, y - 40, 36); fill(orange, g, x + 40, y - 46, 40);
    sides(wood, g, x, y - 25, x + 170, y - 25, x + 145, y + 90, x + 25, y + 90);
    line(g, p => { p.moveTo(x + 10, y + 15); p.lineTo(x + 160, y + 15); p.moveTo(x + 18, y + 52); p.lineTo(x + 152, y + 52); });
  }
}

function draw(kind, pick, g, rng, big, fine) {
  weather(g, rng, big, fine, 1060);
  if (fine) cloud(g, 800, 95, 55);
  road(g, 752, big);
  layer(g, 'body');
  const places = kind === 'bike' ? BIKES[pick.body](g, big, fine, pick.wheels) : CARS[pick.body](g, big, pick.extra === 3);
  if (pick.extra === 1) pennant(g, places.rear);
  if (pick.extra === 2) {
    const [x, y, r] = places.side;
    if (places.plate) form(teal, g, p => p.arc(x, y, r * 1.45, 0, TAU));   // nothing to stick it on, so it gets a plate
    star(snow, g, x, y, r);
  }
  if (pick.extra === 3) load(g, kind, places.roof);
  if (kind === 'car') for (const spot of spots('car')) {
    const [x, y, r] = spot;
    form(coal, g, p => p.arc(x, y, r + 24, TAU / 2, TAU));
    wheel(g, spot, pick.wheels, big, fine);
  }
  layer(g);
}

const made = new Map();
/** The kind of page behind a built name, or nothing if the name is not one. */
export function rigged(name) {
  const m = /^rig([cb])([a-d])([a-c])([a-d])$/.exec(name);
  if (!m) return null;
  if (!made.has(name)) {
    const kind = m[1] === 'b' ? 'bike' : 'car';
    const pick = { body: ABC.indexOf(m[2]), wheels: ABC.indexOf(m[3]), extra: ABC.indexOf(m[4]) };
    made.set(name, {
      id: name, title: `My ${kind}`, say: `The ${kind} you built. Colour it in!`,
      themes: [kind === 'bike' ? 'bikes' : 'cars', 'vehicles'], set: 'vehicles',
      draw: (g, rng, big, fine) => draw(kind, pick, g, rng, big, fine),
      wheels: () => spots(kind, pick.body),
    });
  }
  return made.get(name);
}
