// Chevy Camaro: a low muscle coupe with slot windows, fat hips and a raised bonnet, in a canyon at sunset.
import { maker, int, fill, flat, sides, form, line, ground, layer, paint, glass, doorline, handle, mirror,
  sun, amber, orange, red, deep, blue, navy, teal, violet, green, forest, wood, sand, cream, snow, grey, coal, blush, night } from '../makers-kit.js';

// One wide band of evening sky, from a wavy top edge down to the horizon.
const band = (colour, g, y) => form(colour, g, p => {
  p.moveTo(24, y + 8); p.bezierCurveTo(300, y - 26, 520, y + 26, 780, y); p.bezierCurveTo(950, y - 18, 1060, y + 18, 1176, y - 6);
  p.lineTo(1176, 490); p.lineTo(24, 490);
});

// A tall cactus at the right edge of the page, with one arm held out over the sand.
function cactus(g, flower) {
  form(green, g, p => {
    p.moveTo(1130, 452); p.lineTo(1066, 452); p.quadraticCurveTo(1022, 452, 1022, 408); p.lineTo(1022, 352);
    p.quadraticCurveTo(1044, 314, 1066, 352); p.lineTo(1066, 408); p.lineTo(1130, 408);
  });
  form(forest, g, p => { p.moveTo(1116, 700); p.lineTo(1116, 310); p.quadraticCurveTo(1146, 250, 1176, 310); p.lineTo(1176, 700); });
  if (flower) fill(flower, g, 1044, 326, 22);
}

// A puff of dust lying on the road.
const puff = (g, x, y, w, h) => form(cream, g, p => {
  p.moveTo(x - w / 2, y); p.bezierCurveTo(x - w * 0.62, y - h * 0.7, x - w * 0.22, y - h * 0.95, x - w * 0.14, y - h * 0.6);
  p.bezierCurveTo(x - w * 0.06, y - h * 1.3, x + w * 0.3, y - h * 1.2, x + w * 0.27, y - h * 0.55);
  p.bezierCurveTo(x + w * 0.52, y - h * 0.75, x + w * 0.62, y, x + w / 2, y);
});

// A big rim on a thin tyre.
function wheel(g, x, y, r, big, fine, hub) {
  layer(g, 'wheel');
  fill(coal, g, x, y, r);
  fill(grey, g, x, y, r * (big ? 0.7 : 0.8));
  if (!big) {
    if (fine) fill(grey, g, x, y, r * 0.7);
    for (let i = 0; i < 5; i++) {
      const a = (i + 0.5) / 5 * Math.PI * 2 - Math.PI / 2, wide = 0.43, thin = 0.23;
      form(coal, g, p => { p.arc(x, y, r * 0.63, a - wide, a + wide); p.arc(x, y, r * 0.3, a + thin, a - thin, true); });
    }
  }
  fill(hub, g, x, y, r * (big ? 0.28 : 0.2));
  layer(g);
}

const AXLES = [320, 905], AY = 652, R = 76;

function draw(g, rng, big, fine) {
  const body = paint(rng, [sun, red, sun, red, blue, teal]), tail = body === red ? deep : red;
  const flower = [blush, snow, red][int(rng, 0, 2)];
  // evening sky: the top band is the paper itself
  if (!big) band(blush, g, 196);
  band(orange, g, big ? 250 : 296);
  // the sun going down, right behind the car, with its glow round it
  if (!big) fill(amber, g, 470, 484, 206);
  fill(sun, g, 470, 484, 150);
  if (!big) {
    // a butte in the middle distance, and small spires far away
    if (fine) sides(violet, g, 894, 486, 902, 432, 920, 410, 932, 440, 944, 422, 958, 430, 964, 486);
    sides(night, g, 640, 486, 665, 330, 690, 262, 720, 250, 850, 250, 872, 290, 900, 486);
    if (fine) sides(deep, g, 665, 330, 690, 262, 720, 250, 850, 250, 872, 290, 878, 330);
  }
  ground(sand, g, 482, 2);
  if (!big) {
    // a rise on the right, and the road ahead winding over it
    form(wood, g, p => { p.moveTo(860, 490); p.quadraticCurveTo(1000, 440, 1176, 424); p.lineTo(1176, 700); p.lineTo(860, 700); });
    form(grey, g, p => {
      p.moveTo(960, 460); p.quadraticCurveTo(1050, 492, 955, 566); p.lineTo(1060, 566); p.bezierCurveTo(1100, 530, 1100, 478, 986, 457);
    });
  }
  // a great rock close by, leaning over the top of the page
  form(violet, g, p => {
    p.moveTo(24, 24); p.lineTo(540, 24); p.lineTo(550, 72); p.quadraticCurveTo(546, 120, 500, 126);
    p.bezierCurveTo(420, 132, 330, 150, 290, 222); p.quadraticCurveTo(262, 300, 268, 380); p.lineTo(250, 432); p.lineTo(284, 488);
    p.lineTo(300, 600); p.lineTo(120, 594); p.lineTo(70, 584); p.lineTo(24, 598);
  });
  if (fine) form(deep, g, p => {
    p.moveTo(24, 24); p.lineTo(540, 24); p.lineTo(550, 72); p.quadraticCurveTo(546, 120, 500, 126);
    p.bezierCurveTo(420, 132, 330, 150, 290, 222); p.lineTo(150, 190); p.lineTo(24, 214);
  });
  cactus(g, big ? null : flower);
  ground(night, g, 684, 6);
  if (!big) for (let x = 60; x < 1100; x += 230) flat(cream, g, x, 786, 130, 24, 8);
  if (fine) { fill(wood, g, 62, 640, 28); line(g, p => p.arc(62, 640, 14, 0.4, 3.6)); }

  layer(g, 'body');
  // spoiler flick, short deck, low roof, long bonnet and a nose whose top lip leads
  form(body, g, p => {
    p.moveTo(150, 694); p.quadraticCurveTo(114, 694, 110, 662); p.lineTo(103, 532); p.lineTo(97, 502); p.lineTo(130, 511);
    p.quadraticCurveTo(180, 507, 228, 510); p.bezierCurveTo(300, 470, 420, 446, 560, 446); p.quadraticCurveTo(625, 446, 660, 456);
    p.lineTo(785, 530); p.quadraticCurveTo(960, 526, 1088, 546); p.quadraticCurveTo(1099, 548, 1099, 558);
    p.lineTo(1089, 640); p.quadraticCurveTo(1086, 694, 1050, 694);
  });
  // the raised bulge on the bonnet
  const deep2 = big ? 550 : 541;
  form(coal, g, p => {
    p.moveTo(792, 534); p.quadraticCurveTo(810, 516, 850, 516); p.lineTo(940, 517); p.quadraticCurveTo(990, 520, 1014, deep2 - 1);
    p.quadraticCurveTo(900, deep2 - 3, 792, deep2);
  });
  // slot windows: a straight top edge, running back to a point over the hip
  glass(g, p => {
    p.moveTo(752, 527); p.lineTo(650, 476); p.quadraticCurveTo(500, 474, 350, 504); p.quadraticCurveTo(342, 510, 352, 515);
    p.quadraticCurveTo(430, 524, 500, 527);
  }, big ? [] : [[493, 483, 490, 527]]);
  // the crease over the rear wheel that makes the hip
  if (!big) line(g, p => { p.moveTo(486, 562); p.quadraticCurveTo(330, 506, 196, 530); });
  // lamps: a slit under the bonnet lip and a flat one round the tail corner
  if (big) { sides(snow, g, 1012, 560, 1098, 560, 1095, 592, 1028, 592); flat(tail, g, 102, 526, 64, 36, 10); }
  else { sides(snow, g, 1032, 560, 1098, 560, 1096, 579, 1044, 579); flat(tail, g, 102, 528, 54, 24, 8); }
  if (!big) {
    // grille mouth and sill
    sides(coal, g, 1044, 591, 1095, 591, 1090, 636, 1082, 650, 1044, 650);
    flat(coal, g, 418, 664, 390, 30, 8);
    doorline(g, 490, 527, 664, -6); doorline(g, 752, 527, 664, 24, 6);
    mirror(g, 728, 528, body, 0.7);
  }
  if (fine) { handle(g, 512, 542, 0.9); flat(grey, g, 118, 654, 60, 30, 12); }
  for (const x of AXLES) form(coal, g, p => p.arc(x, AY, R * 1.18, Math.PI, 0));
  for (const x of AXLES) wheel(g, x, AY, R, big, fine, body === sun ? red : sun);
  layer(g);

  // dust kicked up behind the tail
  if (!big) puff(g, 170, 750, 124, 40);
  if (fine) puff(g, 62, 742, 66, 34);
}

export default maker('chevycamaro', 'Chevy Camaro', 'A Chevy Camaro rumbles through the canyon at sunset!', navy, draw, () => AXLES.map(x => [x, AY, R]));
