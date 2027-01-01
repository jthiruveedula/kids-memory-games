// BMW X5: a broad, tall family SUV with a raked tail and a kinked rear window, rolling onto the beach
// with surfboards on the roof while a big wave breaks behind it.
import { maker, int, TAU, layer, line, fill, flat, sides, form, star, sunny, paint, face,
  sun, amber, orange, red, deep, blue, violet, green, forest, brown, wood, sand, cream, snow, grey, blush, coal, sky, pale,
  alloy, glass, handle, mirror } from '../makers-kit.js';

// The car is drawn on a plan with the ground at y 742 and put on the page a little smaller and higher.
const S = 0.9, X = x => 580 + (x - 600) * S, Y = y => 700 + (y - 742) * S;
const AXLES = [X(330), X(910)], WY = 626, WR = 74;
const plan = p => ({
  M: (x, y) => p.moveTo(X(x), Y(y)), L: (x, y) => p.lineTo(X(x), Y(y)),
  Q: (a, b, x, y) => p.quadraticCurveTo(X(a), Y(b), X(x), Y(y)),
  C: (a, b, c, d, x, y) => p.bezierCurveTo(X(a), Y(b), X(c), Y(d), X(x), Y(y)),
});
// Colours of the sea and the hot sand.
const far = '#3d63b5', mid = '#35c3c6', wave = '#1f9fb8', shallow = '#a6ecdd', coral = '#ff8a70';

// A surfboard lying flat, tail at x0 and upturned nose at x1, t thick.
function board(g, x0, x1, y, t, colour, band) {
  const l = x1 - x0;
  form(colour, g, p => {
    p.moveTo(x0, y + t * 0.3); p.quadraticCurveTo(x0 - t * 0.45, y, x0, y - t * 0.3);
    p.bezierCurveTo(x0 + l * 0.3, y - t * 0.62, x0 + l * 0.75, y - t * 0.6, x1, y - t * 0.7);
    p.bezierCurveTo(x0 + l * 0.85, y + t * 0.5, x0 + l * 0.3, y + t * 0.55, x0, y + t * 0.3);
  });
  if (band) flat(band, g, x0 + l * 0.42, y - t * 0.5, l * 0.14, t * 0.9, 4);
}
// A beach ball in slices.
function beachball(g, x, y, r, n) {
  const c = [red, snow, blue, sun, green, snow];
  for (let i = 0; i < n; i++) form(c[i % 6], g, p => { p.moveTo(x, y); p.arc(x, y, r, i / n * TAU, (i + 1) / n * TAU); });
  fill(sun, g, x, y, r * 0.24);
}
function bucket(g, x, y, s) {
  line(g, p => p.arc(x, y - s * 1.1, s * 0.62, Math.PI, 0));
  sides(red, g, x - s * 0.7, y - s * 1.1, x + s * 0.7, y - s * 1.1, x + s * 0.5, y, x - s * 0.5, y);
  flat(sun, g, x - s * 0.8, y - s * 1.25, s * 1.6, s * 0.32, 8);
}
// A fat gull with its wings up.
function gull(g, x, y, w, h) {
  form(snow, g, p => {
    p.moveTo(x - w, y); p.quadraticCurveTo(x - w * 0.5, y - h * 1.2, x, y - h * 0.1);
    p.quadraticCurveTo(x + w * 0.5, y - h * 1.2, x + w, y);
    p.quadraticCurveTo(x + w * 0.5, y - h * 0.4, x, y + h * 0.7); p.quadraticCurveTo(x - w * 0.5, y - h * 0.4, x - w, y);
  });
}
// One palm frond from the crown to its tip, arched over two bends.
function frond(colour, g, cx, cy, ax, ay, bx, by, tx, ty) {
  form(colour, g, p => { p.moveTo(cx, cy); p.quadraticCurveTo(ax, ay, tx, ty); p.quadraticCurveTo(bx, by, cx, cy); });
}
// The big breaker: a wall of water whose lip curls over to the right, with a foam crest.
function breaker(g, ox, oy, fine) {
  form(wave, g, p => {
    p.moveTo(700, 470); p.bezierCurveTo(770 + ox, 420 + oy, 810 + ox, 352 + oy, 900 + ox, 342 + oy);
    p.bezierCurveTo(990 + ox, 328 + oy, 1078 + ox, 360 + oy, 1084 + ox, 430 + oy);
    p.bezierCurveTo(1052 + ox, 390 + oy, 988 + ox, 384 + oy, 964 + ox, 425 + oy);
    p.bezierCurveTo(948 + ox, 458 + oy, 990 + ox, 492 + oy, 1070 + ox, 500 + oy);
    p.lineTo(1176, 502 + oy); p.lineTo(1176, 600); p.lineTo(700, 600);
  });
  form(snow, g, p => {
    p.moveTo(872 + ox, 352 + oy); p.quadraticCurveTo(878 + ox, 320 + oy, 912 + ox, 326 + oy);
    p.quadraticCurveTo(930 + ox, 304 + oy, 968 + ox, 314 + oy); p.quadraticCurveTo(1004 + ox, 300 + oy, 1034 + ox, 324 + oy);
    p.quadraticCurveTo(1072 + ox, 326 + oy, 1081 + ox, 364 + oy); p.quadraticCurveTo(1106 + ox, 398 + oy, 1086 + ox, 434 + oy);
    p.bezierCurveTo(1078 + ox, 374 + oy, 1000 + ox, 342 + oy, 930 + ox, 354 + oy); p.quadraticCurveTo(900 + ox, 360 + oy, 872 + ox, 352 + oy);
  });
  if (fine) line(g, p => { p.moveTo(800 + ox, 430 + oy); p.quadraticCurveTo(850 + ox, 400 + oy, 905 + ox, 398 + oy); });
}
// A wheel arch, round but a little flat on top, open down to the sill.
function arch(g, x) {
  const a = WR * 1.19, h = WR * 1.14, y = Y(700);
  form(coal, g, p => {
    p.moveTo(x - a, y); p.lineTo(x - a, WY); p.bezierCurveTo(x - a, WY - h * 0.72, x - a * 0.6, WY - h, x, WY - h);
    p.bezierCurveTo(x + a * 0.6, WY - h, x + a, WY - h * 0.72, x + a, WY); p.lineTo(x + a, y);
  });
}

function draw(g, rng, big, fine) {
  const body = paint(rng, [red, orange, violet, deep]), toy = int(rng, 0, 8) % 3;
  const under = sun, top = body === violet || body === deep ? orange : blush;

  // far layer: high sun, gulls and the sea stacked in bands up to a high horizon
  if (big) sunny(g, 132, 124, 62);
  else { star(amber, g, 130, 112, 76, 11, 0.74); fill(sun, g, 130, 112, 52); }
  if (big) gull(g, 500, 130, 88, 62);
  else { gull(g, 330, 104, 66, 48); gull(g, 498, 170, 64, 48); gull(g, 660, 96, 70, 50); }
  form(far, g, p => { p.moveTo(24, 240); p.quadraticCurveTo(600, 228, 1176, 240); p.lineTo(1176, 640); p.lineTo(24, 640); });
  form(mid, g, p => {
    p.moveTo(24, 350); p.bezierCurveTo(100, 338, 170, 354, 250, 325); p.lineTo(700, 318); p.lineTo(737, 298);
    p.quadraticCurveTo(800, 300, 838, 346); p.lineTo(1050, 372); p.lineTo(1176, 352); p.lineTo(1176, 640); p.lineTo(24, 640);
  });
  breaker(g, -20, 0, fine);
  if (!big) {
    // the sun's path on the water, in three steps
    flat(cream, g, 76, 258, 108, 32, 16); flat(cream, g, 44, 374, 102, 36, 18); flat(cream, g, 44, 490, 86, 46, 22);
    form(shallow, g, p => {
      p.moveTo(24, 462); p.quadraticCurveTo(100, 452, 190, 468); p.lineTo(1000, 556); p.lineTo(1030, 560);
      p.quadraticCurveTo(1100, 548, 1176, 556); p.lineTo(1176, 640); p.lineTo(24, 640);
    });
  }
  // the foam at the edge of the tide, then the sand with a scalloped edge
  if (!big) form(snow, g, p => { p.moveTo(24, 580); p.quadraticCurveTo(100, 570, 190, 584); p.lineTo(1000, 596); p.quadraticCurveTo(1100, 586, 1176, 594); p.lineTo(1176, 670); p.lineTo(24, 670); });
  form(sand, g, p => {
    p.moveTo(24, 614);
    for (let x = 24; x < 1176; x += 64) p.quadraticCurveTo(x + 32, 640, x + 64, 614);
    p.lineTo(1176, 876); p.lineTo(24, 876);
  });
  // tyre tracks winding up from the near corner
  if (big) form(wood, g, p => { p.moveTo(24, 876); p.bezierCurveTo(230, 850, 120, 770, 300, 716); p.lineTo(384, 716); p.bezierCurveTo(230, 790, 340, 850, 230, 876); });
  else {
    form(wood, g, p => { p.moveTo(24, 876); p.bezierCurveTo(210, 850, 110, 770, 292, 716); p.lineTo(338, 716); p.bezierCurveTo(190, 790, 300, 850, 150, 876); });
    form(wood, g, p => { p.moveTo(250, 876); p.bezierCurveTo(400, 850, 310, 780, 398, 720); p.lineTo(448, 720); p.bezierCurveTo(380, 790, 500, 850, 384, 876); });
  }
  // the car's shadow on the hot sand, and the sand it kicks up
  form(coral, g, p => {
    p.moveTo(280, 655); p.lineTo(985, 655); p.lineTo(1000, 668); p.quadraticCurveTo(1086, 672, 1086, 700);
    p.quadraticCurveTo(1086, 726, 1050, 726); p.lineTo(302, 726); p.quadraticCurveTo(280, 726, 280, 704);
  });
  if (!big) form(cream, g, p => {
    p.moveTo(300, 690); p.quadraticCurveTo(200, 716, 70, 704); p.quadraticCurveTo(38, 694, 58, 672);
    p.quadraticCurveTo(50, 648, 84, 650); p.quadraticCurveTo(100, 634, 128, 650); p.lineTo(200, 655); p.lineTo(300, 655);
  });

  layer(g, 'body');
  // the roof bars the boards sit on
  for (const x of [290, 585]) flat(coal, g, X(x), Y(334), 40 * S, 58 * S, 6);
  // the tall body: raked tail under a small roof lip, a roof that falls to the rear, long bonnet, blunt nose
  form(body, g, p => {
    const c = plan(p);
    c.M(150, 700); c.Q(118, 698, 116, 664); c.L(114, 604); c.Q(114, 560, 128, 520); c.L(176, 410); c.L(150, 402);
    c.Q(144, 392, 160, 391); c.C(300, 380, 500, 374, 625, 379); c.Q(652, 381, 668, 398); c.L(800, 518);
    c.Q(930, 520, 1040, 545); c.Q(1084, 554, 1088, 600); c.L(1088, 664); c.Q(1088, 698, 1058, 700);
  });
  // side glass: at the back the lower edge turns up and forward, leaving a broad pillar
  glass(g, p => {
    const c = plan(p);
    c.M(782, 522); c.L(672, 416); c.Q(660, 402, 636, 400); c.C(500, 394, 380, 396, 272, 404);
    c.L(226, 500); c.Q(220, 519, 240, 519);
  }, big ? [[X(594), Y(397), X(592), Y(521)]] : [[X(594), Y(397), X(592), Y(521)], [X(402), Y(397), X(404), Y(520)]]);
  if (!big) {
    // a child waves from the back seat
    form(wood, g, p => {
      const c = plan(p);
      c.M(448, 520); c.L(438, 470); c.Q(410, 452, 422, 428); c.Q(440, 400, 470, 420); c.Q(486, 440, 472, 462); c.L(486, 520);
    });
    face(g, X(536), Y(470), 31, wood);
    if (fine) face(g, X(668), Y(470), 29, wood);
    // the shoulder crease, rising from the front arch to the tail lamp, and the door edges
    line(g, p => { const c = plan(p); c.M(193, 536); c.C(400, 540, 640, 556, 846, 598); });
    line(g, p => { const c = plan(p); c.M(592, 521); c.Q(588, 610, 592, 700); });
    line(g, p => { const c = plan(p); c.M(408, 541); c.Q(404, 600, 424, 636); });
    if (fine) line(g, p => { const c = plan(p); c.M(790, 600); c.L(790, 650); c.L(778, 662); });
    flat(coal, g, X(424), Y(674), 390 * S, 26 * S, 6);
    mirror(g, X(786), Y(528), body, 0.8 * S, 1);
  }
  // lamps: an L that wraps onto the flank at the back, a slim swept one at the front, and the tall nose
  form(body === red || body === deep ? amber : red, g, p => {
    const c = plan(p);
    c.M(126, 516); c.L(196, 522); c.Q(202, 535, 195, 548); c.L(156, 550); c.L(152, 584); c.L(113, 586); c.Q(112, 550, 126, 516);
  });
  if (big) form(snow, g, p => { const c = plan(p); c.M(968, 574); c.L(1052, 560); c.Q(1062, 560, 1062, 572); c.L(1060, 604); c.L(1002, 606); });
  else {
    form(snow, g, p => { const c = plan(p); c.M(980, 572); c.L(1038, 562); c.Q(1046, 562, 1046, 570); c.L(1044, 598); c.L(1006, 600); });
    flat(coal, g, X(1060), Y(560), 30 * S, 84 * S, 8);
  }
  if (fine) { handle(g, X(612), Y(546), 1); handle(g, X(428), Y(533), 1); }
  for (const x of AXLES) arch(g, x);
  for (const x of AXLES) alloy(g, x, WY, WR, big, fine, { spokes: 5 });
  // the surfboards, fin up
  if (big) {
    sides(top, g, X(300), Y(296), X(284), Y(234), X(372), Y(298));
    board(g, X(205), X(785), Y(320), 58 * S, under);
  } else {
    board(g, X(215), X(775), Y(326), 44 * S, under, fine && snow);
    sides(top, g, X(310), Y(274), X(296), Y(228), X(366), Y(276));
    board(g, X(262), X(742), Y(290), 42 * S, top, fine && snow);
  }
  layer(g);

  // near layer: a palm leans in from the right edge and arches over the corner
  form(brown, g, p => { p.moveTo(1112, 876); p.quadraticCurveTo(1140, 560, 1096, 230); p.lineTo(1176, 200); p.lineTo(1176, 876); });
  if (fine) for (const y of [380, 540, 700]) line(g, p => { p.moveTo(1108, y + 8); p.quadraticCurveTo(1145, y + 14, 1176, y); });
  frond(green, g, 1130, 212, 1040, 34, 1062, 120, 900, 44);
  if (!big) form(forest, g, p => { p.moveTo(1128, 214); p.quadraticCurveTo(1146, 120, 1176, 104); p.lineTo(1176, 196); p.quadraticCurveTo(1156, 190, 1128, 214); });
  if (!big) frond(forest, g, 1130, 212, 960, 56, 990, 150, 790, 168);
  frond(green, g, 1130, 212, 960, 190, 1020, 262, 842, 282);

  // something to play with on the sand
  const s = big ? 1.2 : 1;
  if (toy === 0) beachball(g, 660, 812, 50 * s, big ? 4 : 6);
  else if (toy === 1) star(orange, g, 660, 812, 58 * s);
  else bucket(g, 660, 866, 62 * s);
  if (fine) star(blush, g, 900, 812, 44);
}

export default maker('bmwxfive', 'BMW X5', 'Surf is up! The big car is off to the beach!', sky, draw, () => AXLES.map(x => [x, WY, WR]));
