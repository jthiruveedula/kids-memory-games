// BMW Isetta: the little egg-shaped bubble car of the 1950s. Its whole front swings open as the door.
import { int, fill, flat, sides, form, ground, face, layer, line, dot, maker, alloy, glass, headlamp,
  sun, red, blue, teal, orange, brown, pale, cream, grey, coal, wood, sand, sky, grass, forest } from '../makers-kit.js';

const FRONT = 862, REAR = 300, AXLE = 648, R = 92;
const FLAVOURS = ['#ffb3c0', cream, '#8fd6a4', brown, '#b48be0', sun];
const terra = '#d9704c', clay = '#efb58e';

// An ice cream: a cone with its point at x, y and scoops on top.
function cornet(g, x, y, s, scoops) {
  sides(wood, g, x - 45 * s, y - 100 * s, x + 45 * s, y - 100 * s, x, y);
  fill(scoops[0], g, x, y - 122 * s, 48 * s);
  if (scoops[1]) fill(scoops[1], g, x, y - 190 * s, 46 * s);
}

// A pigeon in the air, one place to colour.
function flying(g, x, y, s) {
  form(grey, g, p => {
    p.moveTo(x - 52 * s, y + 8 * s); p.quadraticCurveTo(x - 30 * s, y - 8 * s, x - 14 * s, y - 12 * s);
    p.lineTo(x - 30 * s, y - 64 * s); p.quadraticCurveTo(x + 12 * s, y - 44 * s, x + 18 * s, y - 12 * s);
    p.quadraticCurveTo(x + 36 * s, y - 24 * s, x + 48 * s, y - 12 * s); p.lineTo(x + 64 * s, y - 4 * s); p.lineTo(x + 46 * s, y + 4 * s);
    p.quadraticCurveTo(x + 20 * s, y + 28 * s, x - 22 * s, y + 16 * s);
  });
  dot(g, x + 42 * s, y - 9 * s, 3.5);
}

// A pigeon pecking at the ground, looking left.
function pecking(g, x, y) {
  line(g, p => { p.moveTo(x + 6, y + 20); p.lineTo(x + 2, y + 44); p.moveTo(x + 28, y + 20); p.lineTo(x + 30, y + 44); });
  form(grey, g, p => {
    p.moveTo(x + 84, y - 22); p.quadraticCurveTo(x + 30, y - 52, x - 14, y - 26); p.quadraticCurveTo(x - 40, y - 12, x - 48, y + 18);
    p.lineTo(x - 66, y + 34); p.lineTo(x - 40, y + 36); p.quadraticCurveTo(x - 22, y + 34, x - 14, y + 14);
    p.quadraticCurveTo(x + 20, y + 40, x + 60, y + 14); p.lineTo(x + 92, y - 6);
  });
  dot(g, x - 40, y + 14, 3.5);
}

// The outline of the egg, drawn in pieces so the two paints share the same edge.
const tail = p => { p.moveTo(128, 560); p.quadraticCurveTo(136, 512, 152, 452); };
const top = p => {
  p.bezierCurveTo(178, 352, 350, 240, 540, 236); p.quadraticCurveTo(660, 233, 760, 238);
  p.bezierCurveTo(870, 243, 984, 340, 990, 452);
};

function draw(g, rng, big, fine) {
  const body = [red, blue, teal, sun][int(rng, 0, 3)];
  const first = int(rng, 0, 5), scoops = [FLAVOURS[first], fine && FLAVOURS[(first + 2) % 6]];

  // ---- morning light down the street, in three bands ----
  if (!big) for (const x of [620, 800, 980]) sides(sun, g, x, 60, x + 80, 60, x - 316, 500, x - 396, 500);

  // ---- the far hill and a house on it ----
  if (!big) {
    flat(cream, g, 40, 296, 100, 124, 6);
    sides(terra, g, 26, 300, 90, 240, 154, 300);
  }
  form(grass, g, p => {
    p.moveTo(24, 410); p.quadraticCurveTo(130, 330, 250, 312); p.lineTo(925, 312); p.quadraticCurveTo(990, 330, 1046, 372);
    p.lineTo(1176, 372); p.lineTo(1176, 740); p.lineTo(24, 740);
  });

  // ---- the ice cream shop with its hatch ----
  flat(cream, g, 1046, 40, 130, 700, 4);
  flat(coal, g, 1066, big ? 280 : 292, 104, big ? 190 : 178, 8);
  if (big) cornet(g, 1118, 470, 0.95, scoops);
  else {
    // a child leans out with a cone for the driver
    form(body === sun ? orange : sun, g, p => {
      p.moveTo(1170, 470); p.lineTo(1170, 452); p.quadraticCurveTo(1166, 426, 1132, 424); p.lineTo(1092, 424);
      p.quadraticCurveTo(1060, 426, 1044, 440); p.lineTo(1044, 470);
    });
    face(g, 1124, 388, 37);
    form(brown, g, p => { p.ellipse(1124, 378, 41, 47, 0, Math.PI, 0); });
    cornet(g, 1036, 468, 0.7, scoops);
  }
  flat(terra, g, 1030, 470, 146, 36, 8);
  if (fine) flat(clay, g, 1070, 540, 96, 150, 8);

  // ---- the cobbled square ----
  ground(sand, g, 722, 6);
  // big worn cobbles in the near ground, as [left, top, width]
  const stones = big ? [[150, 778, 300], [660, 786, 300]]
    : fine ? [[150, 784, 120], [296, 772, 170], [492, 786, 130], [648, 774, 150], [824, 784, 160]]
      : [[150, 780, 190], [372, 772, 150], [554, 784, 200], [786, 774, 190]];
  stones.forEach(([x, y, w], i) => flat(i % 2 ? cream : clay, g, x, y, w, 70, 32));
  if (!big) {
    pecking(g, 1090, 806);
    // a bush in a clay pot, close to us
    fill(forest, g, 64, 566, 38, 54);
    sides(terra, g, 28, 616, 100, 616, 90, 760, 38, 760);
  }

  // ---- pigeons lifting off ----
  if (!big) { flying(g, 190, 262, 0.9); flying(g, 382, 186, 0.9); }
  if (fine) flying(g, 286, 226, 0.9);

  // ---- the awning we look out from under ----
  const n = big ? 5 : 7, w = 1152 / n;
  for (let i = 0; i < n; i++) {
    const x = 24 + i * w;
    form(i % 2 ? cream : terra, g, p => { p.moveTo(x, 24); p.lineTo(x + w, 24); p.lineTo(x + w, 90); p.quadraticCurveTo(x + w / 2, 158, x, 90); });
  }

  // ---- the bubble car ----
  layer(g, 'body');
  const rims = { spokes: 4, rim: '#fdfdf8', hub: grey };
  // the back wheels sit close together under the tail, so the body hides the top of this one
  alloy(g, REAR, AXLE, R, big, fine, rims);
  // the whole egg in the lower paint: round nose, long sloping back, tail tucked up over the back wheel
  form(body, g, p => {
    tail(p); top(p);
    p.bezierCurveTo(995, 545, 1006, 600, 992, 652); p.quadraticCurveTo(982, 692, 936, 692); p.lineTo(430, 692);
    p.bezierCurveTo(404, 640, 372, 592, 310, 588); p.lineTo(166, 588); p.quadraticCurveTo(128, 586, 128, 560);
  });
  // the pale top, down to the belt
  form(cream, g, p => { p.moveTo(152, 452); top(p); });
  // a fabric sunroof
  if (!big) form(coal, g, p => {
    p.moveTo(540, 262); p.lineTo(540, 242); p.quadraticCurveTo(542, 222, 568, 222); p.lineTo(722, 222);
    p.quadraticCurveTo(748, 222, 750, 242); p.lineTo(750, 262);
  });
  // one sweep of glass: a wrap-round back window and a big side window
  glass(g, p => {
    p.moveTo(214, 452); p.bezierCurveTo(238, 372, 350, 290, 520, 288); p.lineTo(800, 288); p.bezierCurveTo(850, 298, 905, 360, 934, 452);
  }, big ? [] : [[560, 288, 560, 452]]);
  // a smiling driver
  if (big) face(g, 730, 376, 58);
  else {
    form(blue === body ? orange : blue, g, p => { p.moveTo(660, 452); p.ellipse(740, 452, 80, 56, 0, Math.PI, 0); });
    face(g, 740, 376, 48);
    form(body === red ? teal : red, g, p => { p.arc(740, 358, 50, Math.PI, 0); });
  }
  // the edge of the front door, from the roof to the sill
  if (!big) line(g, p => { p.moveTo(800, 288); p.quadraticCurveTo(790, 258, 770, 238); });
  line(g, p => { p.moveTo(934, 452); p.quadraticCurveTo(946, 540, 942, 640); });
  if (!big) line(g, p => { p.moveTo(922, 530); p.lineTo(964, 530); });
  // the lamp sits in a pod on the side
  if (big) fill(sun, g, 858, 506, 36);
  else {
    form(body, g, p => { p.moveTo(716, 500); p.quadraticCurveTo(790, 462, 862, 466); p.lineTo(862, 534); p.quadraticCurveTo(790, 538, 716, 500); });
    headlamp(g, 864, 500, 34, 34);
  }
  flat(grey, g, 958, 626, 62, 28, 12);
  flat(grey, g, 102, 562, 62, 28, 12);
  if (!big) fill(red, g, 164, 512, 16, 24);
  // cooling slots for the little engine
  if (fine) for (const x of [410, 454, 498]) flat(coal, g, x, 552, 30, 58, 10);
  alloy(g, FRONT, AXLE, R, big, fine, rims);
  layer(g);
}

export default maker('bmwisetta', 'BMW Isetta', 'A little bubble car stops for ice cream. Its whole front opens like a door!', sky, draw,
  () => [[REAR, AXLE, R], [FRONT, AXLE, R]]);
