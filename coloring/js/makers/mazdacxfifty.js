// Mazda CX-50: a long, low crossover with a flat roof, a slim band of glass, square black wheel
// arches and a blunt nose. Seen at night from inside a tent: the two flaps frame the camp,
// a full moon hangs over the roof and the campfire smokes by the front bumper.
import { maker, alloy, glass, doorline, handle, mirror, layer, fill, flat, sides, form, star, ground, paint,
  sun, amber, orange, red, deep, blue, navy, pale, teal, violet, forest, brown, wood, sand, cream, snow, grey, coal } from '../makers-kit.js';

// 958 long on the page: wheelbase 573, tyres 74, roof 330 above the ground at y 740.
const BACK = 317, FRONT = 890, AXLE = 666, R = 74;
const MOON = [640, 140];

// A halo round the moon, cut flat where it meets the top of the page.
function halo(g, colour, r) {
  const a = Math.asin((MOON[1] - 24) / r);
  form(colour, g, p => p.arc(MOON[0], MOON[1], r, -a, Math.PI + a));
}
// One pine as a single place: stacked tiers from the tip down to behind the car.
function fir(g, x, top, wide, step) {
  const right = [];
  for (let i = 0, y = top; y < 560; i++) {
    const w = Math.min(wide, wide * (0.5 + 0.25 * i));
    y += step;
    right.push([w, y], [w * 0.5, y]);
  }
  right.pop();
  form(forest, g, p => {
    p.moveTo(x, top);
    for (const [w, y] of right) p.lineTo(x + w, y);
    for (const [w, y] of right.reverse()) p.lineTo(x - w, y);
  });
}
// The far ridge, with the moon's glow behind its peaks.
function ridge(g) {
  sides(violet, g, 24, 380, 120, 330, 190, 290, 270, 325, 410, 305, 520, 322, 600, 308, 690, 312, 770, 300, 850, 318, 930, 268,
    1000, 300, 1070, 280, 1176, 330, 1176, 640, 24, 640);
}
// The tent flaps, drawn back to each side, and the band that ties each one.
function flaps(g, colour, ties) {
  form(colour, g, p => { p.moveTo(24, 24); p.lineTo(330, 24); p.quadraticCurveTo(140, 250, 96, 408); p.lineTo(96, 440); p.quadraticCurveTo(80, 520, 24, 560); });
  form(colour, g, p => { p.moveTo(1176, 24); p.lineTo(900, 24); p.quadraticCurveTo(1070, 230, 1106, 380); p.lineTo(1106, 412); p.quadraticCurveTo(1125, 480, 1176, 520); });
  if (!ties) return;
  flat(sun, g, 24, 404, 86, 40, 10);
  flat(sun, g, 1090, 376, 86, 40, 10);
}
// Smoke from the fire: one wide band that climbs the right side and leans in to the moon.
function smoke(g) {
  form(grey, g, p => {
    p.moveTo(1176, 704); p.lineTo(1176, 450); p.bezierCurveTo(1176, 380, 1090, 372, 1030, 350); p.bezierCurveTo(985, 334, 962, 300, 955, 255);
    p.bezierCurveTo(950, 215, 895, 200, 882, 240); p.bezierCurveTo(872, 290, 900, 345, 950, 385); p.bezierCurveTo(1000, 425, 1030, 505, 1036, 548); p.lineTo(1066, 694); p.quadraticCurveTo(1120, 740, 1176, 704);
  });
}
function campfire(g, x, y, s, inner) {
  sides(brown, g, x - 62 * s, y - 4 * s, x - 52 * s, y - 24 * s, x + 62 * s, y + 2 * s, x + 52 * s, y + 22 * s);
  sides(brown, g, x + 62 * s, y - 4 * s, x + 52 * s, y - 24 * s, x - 62 * s, y + 2 * s, x - 52 * s, y + 22 * s);
  form(orange, g, p => { p.moveTo(x - 36 * s, y - 8 * s); p.quadraticCurveTo(x - 50 * s, y - 52 * s, x - 14 * s, y - 70 * s); p.quadraticCurveTo(x - 6 * s, y - 96 * s, x + 8 * s, y - 108 * s); p.quadraticCurveTo(x + 48 * s, y - 56 * s, x + 36 * s, y - 8 * s); });
  if (inner) form(sun, g, p => { p.moveTo(x - 18 * s, y - 8 * s); p.quadraticCurveTo(x - 28 * s, y - 38 * s, x + 2 * s, y - 62 * s); p.quadraticCurveTo(x + 26 * s, y - 36 * s, x + 18 * s, y - 8 * s); });
}

function car(g, body, big, fine) {
  // roof rail, and a slim rack on it, with the body drawn over the rail's foot
  if (!big) flat(grey, g, 300, 368, 320, 40, 9);
  flat(coal, g, 240, big ? 386 : 394, 400, 40, 8);
  // painted body: upright tail, flat roof, raked screen, long flat bonnet, blunt nose
  form(body, g, p => {
    p.moveTo(140, 696); p.quadraticCurveTo(122, 696, 122, 676); p.lineTo(122, 560); p.quadraticCurveTo(122, 528, 140, 508); p.lineTo(198, 422);
    p.lineTo(186, 416); p.quadraticCurveTo(190, 408, 210, 408); p.lineTo(596, 410); p.quadraticCurveTo(620, 411, 636, 424); p.lineTo(756, 506);
    p.quadraticCurveTo(920, 506, 1040, 530); p.quadraticCurveTo(1064, 534, 1068, 556); p.lineTo(1080, 620); p.lineTo(1080, 676);
    p.quadraticCurveTo(1080, 696, 1060, 696);
  });
  // a shallow band of glass; the last pane sweeps up to a point before the thick rear pillar
  glass(g, p => { p.moveTo(740, 508); p.lineTo(644, 432); p.quadraticCurveTo(638, 428, 626, 428); p.lineTo(318, 428); p.quadraticCurveTo(292, 430, 282, 448); p.quadraticCurveTo(330, 503, 402, 508); },
    big ? [[575, 428, 575, 508]] : [[575, 428, 575, 508], [402, 428, 402, 508]]);
  // black trim, all one place: a thin sill, the bumpers and a square frame round each wheel
  form(coal, g, p => {
    p.moveTo(122, 630); p.lineTo(215, 630); p.lineTo(231, 580); p.lineTo(249, 562); p.lineTo(385, 562); p.lineTo(403, 580); p.lineTo(429, 662);
    p.lineTo(778, 662); p.lineTo(804, 580); p.lineTo(822, 562); p.lineTo(958, 562); p.lineTo(976, 580); p.lineTo(992, 630); p.lineTo(1080, 630);
    p.lineTo(1080, 676); p.quadraticCurveTo(1080, 696, 1060, 696); p.lineTo(140, 696); p.quadraticCurveTo(122, 696, 122, 676);
  });
  if (!big) {
    doorline(g, 742, 508, 662, 6, 6);
    doorline(g, 575, 508, 662, 0, 6);
    doorline(g, 402, 508, 580, 1, 3);
    handle(g, 596, 528);
    handle(g, 424, 528);
    mirror(g, 726, 514, body, 0.9);
    // the dark grille, seen edge on at the front of the nose
    sides(coal, g, 1034, 576, 1072, 576, 1078, 614, 1040, 614);
  }
  // slim lamps: a strip on the corner of the nose, and a strip at the tail just under the glass line
  if (big) { flat(snow, g, 962, 540, 102, 28, 8); sides(red, g, 131, 520, 232, 520, 226, 550, 123, 550); }
  else { flat(snow, g, 978, 543, 88, 22, 7); sides(red, g, 131, 520, 216, 520, 210, 542, 125, 542); }
  if (fine) fill(snow, g, 1040, 662, 17);
  for (const x of [BACK, FRONT]) alloy(g, x, AXLE, R, big, fine, { spokes: 5, hub: grey });
}

function draw(g, rng, big, fine) {
  const body = paint(rng, [sand, red, orange, snow]);
  const cloth = body === red ? teal : paint(rng, [teal, deep]);
  // far: the moon and its glow, stars, the ridge
  if (!big) halo(g, blue, 190);
  if (fine) halo(g, pale, 150);
  fill(cream, g, MOON[0], MOON[1], big ? 130 : 110);
  if (fine) for (const [x, y] of [[385, 68], [318, 165], [408, 240], [872, 66], [915, 140]]) star(sun, g, x, y, 28);
  if (!big) ridge(g);
  // middle: pines of uneven height, a small lit tent far off, the sand
  fir(g, 275, 215, 64, 70);
  if (!big) { fir(g, 372, 285, 64, 55); if (fine) fir(g, 480, 300, 56, 55); }
  fir(g, 860, big ? 300 : 345, 70, 65);
  if (fine) sides(amber, g, 24, 640, 24, 625, 72, 545, 135, 640);
  ground(sand, g, 600, 12);
  if (fine) form(amber, g, p => { p.moveTo(1176, 752); p.bezierCurveTo(1030, 745, 930, 780, 930, 830); p.lineTo(930, 870); p.lineTo(1176, 870); });
  // near: smoke and fire by the nose, the tent floor along the bottom, a flap in each top corner
  if (!big) smoke(g);
  campfire(g, 1085, 792, 1, fine);
  form(wood, g, p => { p.moveTo(24, 826); p.quadraticCurveTo(600, 852, 1176, 826); p.lineTo(1176, 876); p.lineTo(24, 876); });
  flaps(g, cloth, fine);

  layer(g, 'body');
  car(g, body, big, fine);
  layer(g);
}

export default maker('mazdacxfifty', 'Mazda CX-50', 'A Mazda CX-50 at the night camp. Peep out of the tent, the moon is up. Let us colour!', navy, draw,
  () => [[BACK, AXLE, R], [FRONT, AXLE, R]]);
