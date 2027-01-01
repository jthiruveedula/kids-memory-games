// Mazda CX-90: a big family car with a very long bonnet and three rows of seats, on a high mountain road at sunrise.
import { maker, glass, doorline, handle, taillamp, mirror, layer, paint, fill, flat, sides, form, TAU,
  red, deep, teal, sun, forest, snow, grey, pale, coal, night, sky } from '../makers-kit.js';

// Wheel places: the back wheel and the front wheel, far apart. The road is at y 724.
const XS = [350, 950], Y = 650, R = 74, ROAD = 724;
// Scene paints: lit rock, rock in shade, sun rays, and the road.
const rose = '#f7a3b6', dusk = '#7358bd', gold = '#ffe7a0', tar = '#46569e';
const SUN = [812, 188];

// The rays fan up from the sun to the top of the page.
function rays(g) {
  for (const [a, b, c, d] of [[345, 124, 330, 66], [400, 24, 500, 24], [590, 24, 680, 24], [760, 24, 838, 24]])
    sides(gold, g, SUN[0], SUN[1], a, b, c, d);
}
// The mountain: one big slope whose top is off the page, with a pass at the left.
function mountain(g) {
  sides(rose, g, 24, ROAD, 24, 520, 150, 400, 270, 318, 360, 250, 420, 205, 452, 230, 486, 244, 530, 236, 620, 212, 700, 224, 760, 230,
    830, 168, 880, 100, 925, 24, 1176, 24, 1176, ROAD);
  // the side the sun does not reach
  sides(dusk, g, 1010, 24, 1176, 24, 1176, 455, 800, 428, 770, 392, 800, 358, 1030, 340, 1052, 314, 1030, 286, 1000, 210, 1046, 140, 992, 80);
}
// The same road, seen again higher up: it climbs in two bends to the pass.
function hairpin(g) {
  const q = Math.PI / 2;
  form(tar, g, p => {
    p.moveTo(1176, 482); p.lineTo(800, 451); p.arc(800, 394, 57, q, 3 * q); p.lineTo(1030, 323);
    p.arc(1030, 312, 11, q, -q, true); p.lineTo(486, 258); p.lineTo(492, 246); p.lineTo(1030, 271);
    p.arc(1030, 314, 43, -q, q); p.lineTo(800, 379); p.arc(800, 392, 13, -q, q, true); p.lineTo(1176, 428);
  });
}
// Snow thrown up behind the back wheel, in curled bands.
function spray(g, big) {
  form(big ? snow : pale, g, p => { p.moveTo(24, ROAD); p.lineTo(24, 570); p.quadraticCurveTo(40, 520, 84, 542); p.quadraticCurveTo(118, 506, 170, 548); p.lineTo(350, 640); p.lineTo(350, ROAD); });
  if (big) return;
  form(snow, g, p => { p.moveTo(24, ROAD); p.lineTo(24, 636); p.quadraticCurveTo(44, 590, 88, 610); p.quadraticCurveTo(120, 584, 180, 620); p.lineTo(350, 660); p.lineTo(350, ROAD); });
  form(grey, g, p => { p.moveTo(24, ROAD); p.lineTo(24, 690); p.quadraticCurveTo(60, 654, 110, 672); p.quadraticCurveTo(150, 650, 350, 668); p.lineTo(350, ROAD); });
}
// A lump of snow lying on the branch.
function lump(g, x, y, w, h, turn) {
  form(snow, g, p => {
    const c = Math.cos(turn), s = Math.sin(turn), at = (u, v) => [x + u * c - v * s, y + u * s + v * c];
    p.moveTo(...at(-w, 0)); p.bezierCurveTo(...at(-w, -h * 1.5), ...at(w, -h * 1.5), ...at(w, 0));
    for (const u of [0.33, -0.33, -1]) p.quadraticCurveTo(...at((u + 0.33) * w, h * 0.7), ...at(u * w, 0));
  });
}
// A pine bough hanging in at the top corner, close to us.
function bough(g, fine) {
  sides(forest, g, 24, 24, 310, 24, 338, 70, 356, 140, 326, 122, 318, 170, 290, 138, 276, 188, 250, 152, 232, 172,
    246, 200, 250, 246, 224, 226, 210, 268, 186, 232, 166, 262, 150, 222, 132, 236, 128, 262, 112, 300, 94, 276, 74, 306, 60, 270, 40, 290, 24, 262);
  lump(g, 262, 84, 62, 26, 0.75);
  lump(g, 150, 150, 60, 26, 0.5);
  if (fine) lump(g, 74, 214, 50, 27, 0.4);
}

function draw(g, rng, big, fine) {
  const body = paint(rng, [deep, red, teal, deep]);
  // far away: rays, the low sun and a far range
  if (!big) rays(g);
  fill(sun, g, SUN[0], SUN[1], 52);
  if (!big) sides(night, g, 24, 540, 24, 430, 48, 392, 76, 414, 104, 350, 130, 386, 158, 364, 240, 430, 240, 540);
  // the mountain and its climbing road
  mountain(g);
  hairpin(g);
  // snow at the far edge of our road, and the snow the car throws up
  if (!big) form(snow, g, p => { p.moveTo(24, ROAD); p.lineTo(24, 600); p.bezierCurveTo(300, 590, 700, 640, 1176, 586); p.lineTo(1176, ROAD); });
  spray(g, big);
  if (!big) bough(g, fine);
  if (fine) for (const [x, y] of [[436, 168], [900, 170], [1112, 120], [330, 334], [640, 330], [1146, 560]]) fill(snow, g, x, y, 17);
  // our road, and a snow bank with a marker pole close to us
  sides(tar, g, 24, ROAD, 1176, ROAD, 1176, 876, 24, 876);
  if (fine) for (const x of [90, 340, 590]) flat(gold, g, x, 756, 130, 24, 8);
  if (!big) {
    flat(sun, g, 1130, 622, 34, 170, 10);
    form(snow, g, p => { p.moveTo(24, 876); p.lineTo(24, 842); p.bezierCurveTo(400, 850, 900, 812, 1176, 706); p.lineTo(1176, 876); });
  }
  car(g, body, big, fine);
}

// One wheel: five pairs of slim spokes on the fine page.
function wheel(g, x, big, fine) {
  layer(g, 'wheel');
  fill(coal, g, x, Y, R);
  fill(grey, g, x, Y, R * (big ? 0.62 : 0.72));
  if (!big) {
    if (fine) fill(grey, g, x, Y, R * 0.63);
    const part = TAU / 5, wide = part * (fine ? 0.27 : 0.34), thin = part * 0.16;
    for (let i = 0; i < 5; i++) {
      const a = (i + 0.5) * part - TAU / 4, b = i * part - TAU / 4;
      form(coal, g, p => { p.arc(x, Y, R * 0.57, a - wide, a + wide); p.arc(x, Y, R * 0.28, a + thin, a - thin, true); });
      if (fine) form(coal, g, p => { p.arc(x, Y, R * 0.57, b - 0.06, b + 0.06); p.arc(x, Y, R * 0.36, b + 0.05, b - 0.05, true); });
    }
  }
  fill(sun, g, x, Y, R * (big ? 0.27 : 0.18));
  layer(g);
}

function car(g, body, big, fine) {
  layer(g, 'body');
  // the body: upright tail with a roof lip, long flat roof, cabin set back, long level bonnet, upright nose
  form(body, g, p => {
    p.moveTo(146, 674); p.quadraticCurveTo(133, 672, 133, 645); p.lineTo(133, 545); p.quadraticCurveTo(133, 505, 143, 490);
    p.lineTo(198, 410); p.lineTo(180, 404); p.quadraticCurveTo(182, 395, 206, 394); p.quadraticCurveTo(470, 372, 642, 390);
    p.quadraticCurveTo(700, 412, 784, 494); p.quadraticCurveTo(950, 483, 1084, 500); p.quadraticCurveTo(1112, 502, 1115, 532);
    p.lineTo(1115, 610); p.quadraticCurveTo(1116, 674, 1084, 674);
  });
  // side windows: three long panes, the last one ending in a slim pillar
  glass(g, p => {
    p.moveTo(752, 490); p.lineTo(660, 406); p.quadraticCurveTo(470, 390, 238, 410); p.lineTo(204, 474);
    p.quadraticCurveTo(480, 490, 752, 490);
  }, big ? [[592, 398, 590, 489]] : [[592, 398, 590, 489], [430, 398, 426, 485]]);
  if (big) {
    flat(snow, g, 1000, 512, 108, 38, 14);
    taillamp(g, 142, 498, 106, 38);
  } else {
    // sill, doors and handles
    doorline(g, 752, 490, 652, 18, 4);
    doorline(g, 590, 489, 652, 0, 6);
    doorline(g, 426, 485, 604, -8, -6);
    flat(coal, g, 428, 652, 444, 22, 6);
    if (fine) flat(grey, g, 446, 636, 408, 16, 6);
    handle(g, 604, 508, 0.9); handle(g, 440, 506, 0.9);
    // dark lower nose and back bumper
    form(coal, g, p => { p.moveTo(1076, 562); p.lineTo(1115, 562); p.lineTo(1115, 640); p.quadraticCurveTo(1114, 652, 1100, 652); p.lineTo(1064, 652); p.quadraticCurveTo(1058, 600, 1076, 562); });
    flat(coal, g, 137, 636, 128, 38, 8);
    // slim lamps: an L at the corner of the nose, a bar at the tail
    form(snow, g, p => { p.moveTo(1018, 514); p.lineTo(1098, 515); p.quadraticCurveTo(1109, 516, 1110, 528); p.lineTo(1110, 556); p.lineTo(1095, 556); p.lineTo(1095, 533); p.lineTo(1018, 532); });
    if (fine) flat(grey, g, 1098, 556, 13, 62, 5);
    taillamp(g, 141, 500, 95, 21);
    // bright strip on the wing behind the front wheel
    flat(grey, g, 786, 520, 70, 17, 6);
    mirror(g, 742, 498, body, 0.9);
  }
  // wheel arches, cut level with the bottom of the body, and the wheels
  for (const x of XS) form(coal, g, p => p.arc(x, Y, 88, Math.PI - 0.276, TAU + 0.276));
  for (const x of XS) wheel(g, x, big, fine);
  layer(g);
}

export default maker('mazdacxninety', 'Mazda CX-90', 'A big car for the whole family, climbing the snowy mountain road at sunrise!', sky, draw,
  () => XS.map(x => [x, Y, R]));
