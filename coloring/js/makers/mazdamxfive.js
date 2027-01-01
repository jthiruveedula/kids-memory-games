// Mazda MX-5 Miata: a tiny open two-seater with the roof down, racing a gull along the coast road at sunset.
import { maker, int, layer, line, dot, fill, flat, sides, form, paint, face, alloys, doorline, mirror,
  sun, amber, teal, brown, wood, cream, snow, grey, blush, coal } from '../makers-kit.js';

const XS = [327, 893], WY = 640, WR = 74;
// the evening colours: a warm sky, a deep sea, a dark headland and a bright red car
const CORAL = '#ff9273', GLOW = '#ffc061', SEA = '#1f8a99', ROCK = '#7f5068', TAR = '#7a8288', RED = '#e0312c';
// the low sun sits on the sea behind the tail
const SX = 250, SEALINE = 456;

// A sun hat on a head at x, y of size r: a round crown with a wide brim.
function sunhat(g, x, y, r, colour, band) {
  fill(colour, g, x - r * 0.05, y - r * 0.95, r * 0.78, r * 0.6);
  fill(band, g, x - r * 0.05, y - r * 0.62, r * 1.4, r * 0.24, -0.08);
}
// A small far lighthouse standing on x, y.
function lighthouse(g, x, y, s) {
  sides(snow, g, x - 25 * s, y, x - 17 * s, y - 76 * s, x + 17 * s, y - 76 * s, x + 25 * s, y);
  flat(sun, g, x - 14 * s, y - 98 * s, 28 * s, 22 * s, 4);
  sides(RED, g, x - 22 * s, y - 98 * s, x, y - 118 * s, x + 22 * s, y - 98 * s);
}
// A band of wind: a slice of a ring round cx, cy, fat in the middle and pointed at both ends.
function gust(g, cx, cy, r, from, to, thick) {
  const n = 14, at = (i, side) => {
    const a = (from + (to - from) * i / n) * Math.PI / 180, d = r + side * thick / 2 * Math.sin(Math.PI * i / n) ** 0.6;
    return [cx + d * Math.cos(a), cy + d * Math.sin(a)];
  };
  form(cream, g, p => {
    p.moveTo(...at(0, 1));
    for (let i = 1; i <= n; i++) p.lineTo(...at(i, 1));
    for (let i = n - 1; i >= 1; i--) p.lineTo(...at(i, -1));
  });
}
// A big gull gliding close by, its beak pointing the way the car goes.
function gull(g, x, y, s) {
  form(snow, g, p => {
    p.moveTo(x - 125 * s, y - 6 * s); p.quadraticCurveTo(x - 70 * s, y - 92 * s, x - 6 * s, y - 14 * s); p.quadraticCurveTo(x + 62 * s, y - 96 * s, x + 132 * s, y - 26 * s);
    p.quadraticCurveTo(x + 72 * s, y - 18 * s, x + 30 * s, y + 24 * s); p.lineTo(x - 34 * s, y + 24 * s); p.quadraticCurveTo(x - 70 * s, y - 14 * s, x - 125 * s, y - 6 * s);
  });
  fill(snow, g, x - 2 * s, y + 14 * s, 52 * s, 25 * s, -0.08);
  sides(sun, g, x + 60 * s, y - 8 * s, x + 90 * s, y + 2 * s, x + 60 * s, y + 8 * s);
  fill(snow, g, x + 46 * s, y, 18 * s);
  dot(g, x + 51 * s, y - 4 * s, 4 * s);
}
// Dune grass growing up from x, y.
function tuft(g, x, y, s) {
  form(teal, g, p => {
    p.moveTo(x - 44 * s, y); p.quadraticCurveTo(x - 62 * s, y - 40 * s, x - 84 * s, y - 74 * s); p.quadraticCurveTo(x - 34 * s, y - 56 * s, x - 14 * s, y - 28 * s);
    p.quadraticCurveTo(x - 12 * s, y - 70 * s, x + 6 * s, y - 106 * s); p.quadraticCurveTo(x + 20 * s, y - 62 * s, x + 18 * s, y - 28 * s);
    p.quadraticCurveTo(x + 46 * s, y - 58 * s, x + 84 * s, y - 68 * s); p.quadraticCurveTo(x + 58 * s, y - 32 * s, x + 44 * s, y);
  });
}

function draw(g, rng, big, fine) {
  const scarf = paint(rng, [sun, snow, sun]), hat = paint(rng, [SEA, snow]), band = hat === SEA ? cream : SEA;

  // ---- far away: the sky, broad rays and the sun sinking into the sea ----
  sides(CORAL, g, 24, 24, 1176, 24, 1176, SEALINE, 24, SEALINE);
  const rays = big ? [[370, 24, 560, 24], [880, 24, 1110, 24]] : [[340, 24, 452, 24], [570, 24, 706, 24], [840, 24, 1004, 24], [1136, 24, 1176, 24, 1176, 116]];
  for (const ray of rays) sides(GLOW, g, SX, SEALINE, ...ray);
  fill(sun, g, SX, SEALINE, 150);
  sides(SEA, g, 24, SEALINE, 1176, SEALINE, 1176, 640, 24, 640);
  if (fine) {
    // far birds and little waves
    for (const [x, y] of [[520, 150], [556, 196], [770, 150]]) line(g, p => { p.moveTo(x - 24, y - 6); p.quadraticCurveTo(x - 11, y - 20, x, y); p.quadraticCurveTo(x + 11, y - 20, x + 24, y - 6); });
    for (const [x, y] of [[74, 506], [66, 556]]) line(g, p => { p.moveTo(x - 26, y); p.quadraticCurveTo(x - 13, y - 12, x, y); p.quadraticCurveTo(x + 13, y - 12, x + 26, y); });
  }
  sides(cream, g, 24, 596, 1176, 596, 1176, 876, 24, 876);

  // ---- the middle: a headland ahead, with the road winding up it to a lighthouse ----
  form(ROCK, g, p => { p.moveTo(880, 526); p.quadraticCurveTo(930, 430, 1010, 392); p.quadraticCurveTo(1070, 330, 1176, 344); p.lineTo(1176, 700); p.lineTo(880, 700); });
  form(TAR, g, p => {
    p.moveTo(1176, 476); p.bezierCurveTo(1100, 480, 992, 488, 996, 440); p.bezierCurveTo(1000, 404, 1052, 396, 1082, 352);
    p.lineTo(1098, 359); p.bezierCurveTo(1070, 408, 1030, 416, 1028, 440); p.bezierCurveTo(1027, 454, 1100, 440, 1176, 434);
  });
  lighthouse(g, 1134, 346, big ? 1.2 : 1);

  // ---- the road sweeps past and bends away to the right ----
  form(TAR, g, p => { p.moveTo(24, 656); p.lineTo(880, 656); p.quadraticCurveTo(1040, 650, 1176, 590); p.lineTo(1176, 672); p.quadraticCurveTo(1060, 764, 860, 764); p.lineTo(24, 764); });
  if (!big) for (const x of [290, 520, 750]) flat(cream, g, x, 724, 130, 24, 8);
  // dust kicked up behind the back wheel
  form(snow, g, p => {
    p.moveTo(96, 716); p.bezierCurveTo(60, 712, 70, 676, 104, 682); p.bezierCurveTo(112, 650, 162, 652, 170, 680);
    p.bezierCurveTo(206, 668, 226, 704, 204, 716);
  });

  // ---- close to us: rope posts and dune grass on the sand ----
  line(g, p => { p.moveTo(24, 800); p.lineTo(50, 790); p.moveTo(70, 790); p.quadraticCurveTo(170, 860, 270, 812); });
  flat(wood, g, 44, 744, big ? 48 : 42, 150, 10);
  if (!big) flat(wood, g, 250, 792, 38, 100, 10);
  tuft(g, big ? 960 : 1010, 880, big ? 1.3 : 1.15);
  if (!big) tuft(g, 400, 880, 1);
  if (fine) tuft(g, 680, 880, 0.92);

  // ---- the wind: a hat blown off, then gusts curling up to the gull ----
  if (!big) {
    fill(hat, g, 226, 360, 38, 34, -0.5);
    fill(band, g, 212, 384, 62, 17, -0.5);
    gust(g, 330, 215, 242, 148, 198, 28);
    gust(g, 330, 215, 196, 152, 197, 32);
    gust(g, 330, 215, 150, 148, 192, 38);
  }
  gull(g, big ? 182 : 175, big ? 104 : 98, big ? 1.1 : 1);

  car(g, scarf, big, fine);
}

function car(g, scarf, big, fine) {
  layer(g, 'body');
  // the folded roof lies flat behind the seats
  if (!big) form(coal, g, p => { p.moveTo(310, 530); p.quadraticCurveTo(312, 486, 342, 486); p.lineTo(416, 486); p.quadraticCurveTo(440, 488, 442, 530); });
  // the far rider in a sun hat, then the driver
  const w = big ? 18 : 0;
  form(SEA, g, p => { p.moveTo(510, 540); p.quadraticCurveTo(512, 478, 556, 476); p.quadraticCurveTo(606, 478, 608, 540); });
  face(g, 556, 452, 34, blush);
  sunhat(g, 556, 452, 34, cream, SEA);
  form(cream, g, p => { p.moveTo(428 - w, 540); p.quadraticCurveTo(426 - w, 472, 482, 470); p.quadraticCurveTo(534, 472, 532, 540); });
  face(g, 482, 442, 37, wood);
  form(brown, g, p => { p.arc(482, 442, 40, Math.PI + 0.45, -0.45); });
  // the little corner window, then the raked screen pillar in front of it
  sides(snow, g, 614, big ? 392 : 406, big ? 606 : 612, 530, 704, 530);
  sides(coal, g, 690, 530, 606, 404, 629, 398, 722, 530);
  // a pop-up lamp on the nose: round at the back, flat at the front
  const k = big ? 1.32 : 1.1;
  form(RED, g, p => { p.moveTo(1046 - 70 * k, 544); p.quadraticCurveTo(1046 - 68 * k, 536 - 44 * k, 1046 - 34 * k, 536 - 46 * k); p.lineTo(1044, 536 - 44 * k); p.lineTo(1048, 548); });
  // the glass face is only marked, so the lamp stays one place to fill
  if (!big) line(g, p => { p.moveTo(1029, 503); p.lineTo(1031, 527); });
  // the body: short tail, one gentle waistline, low round nose
  form(RED, g, p => {
    p.moveTo(164, 668); p.quadraticCurveTo(118, 666, 116, 606); p.quadraticCurveTo(114, 532, 196, 516);
    p.quadraticCurveTo(330, 507, 470, 517); p.quadraticCurveTo(620, 523, 790, 520);
    p.quadraticCurveTo(900, 512, 1000, 530); p.quadraticCurveTo(1080, 544, 1092, 600); p.quadraticCurveTo(1098, 662, 1044, 668);
  });
  if (!big) {
    doorline(g, 470, 517, 668, 8, 6); doorline(g, 748, 521, 668, -4, -6);
    fill(grey, g, 512, 552, 20, 9);
    // one long oval lamp wraps the back corner, and the wide mouth sits low in the nose
    fill(amber, g, 162, 562, 45, 24);
    fill(coal, g, 1062, 630, 22, 12);
    fill(amber, g, 1068, 594, 12, 8);
  }
  mirror(g, 738, 526, RED, 0.72);
  if (fine) fill(snow, g, 252, 548, 15);
  // the scarf streams out behind
  form(scarf, g, p => {
    p.moveTo(448, 474); p.bezierCurveTo(414, 428, 378, 466, 316, 410); p.lineTo(296, 452);
    p.bezierCurveTo(356, 482, 402, 452, 442, 508);
  });
  alloys(g, XS, WY, WR, big, fine, { spokes: fine ? 7 : 5 });
  layer(g);
}

export default maker('mazdamxfive', 'Mazda MX-5 Miata', 'A little roadster races a gull along the sea road at sunset. Hold on to your hat!', CORAL, draw, () => XS.map(x => [x, WY, WR]));
