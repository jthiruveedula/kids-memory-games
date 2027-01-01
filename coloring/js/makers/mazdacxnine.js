// Mazda CX-9: a long three-row family car, up on a grassy rise by the lake for an evening picnic.
import { int, at, layer, line, fill, flat, sides, form, paint, face,
  sun, amber, red, deep, navy, teal, violet, forest, brown, wood, sand, cream, snow, grey, coal, blush, blue,
  maker, alloys, glass, doorline, handle, mirror } from '../makers-kit.js';

// The car is drawn on its own ruler: x runs from the tail (0) to the nose (950), h is height above the ground.
const S = 0.92, OX = 138, GY = 715;
const X = x => OX + x * S, Y = h => GY - h * S;
const R = 72 * S, WY = GY - R, XS = [X(215), X(763)];
const evening = '#ffc596', glow = '#ff9f6b';
// A pen that takes car-ruler numbers.
const on = p => ({
  moveTo: (x, h) => p.moveTo(X(x), Y(h)), lineTo: (x, h) => p.lineTo(X(x), Y(h)),
  quadraticCurveTo: (a, b, x, h) => p.quadraticCurveTo(X(a), Y(b), X(x), Y(h)),
  bezierCurveTo: (a, b, c, d, x, h) => p.bezierCurveTo(X(a), Y(b), X(c), Y(d), X(x), Y(h)),
});

// A child with one arm up, holding the kite string. Feet at y; the hand is at x + 28 s, y - 236 s.
function kid(g, x, y, s, shirt) {
  flat(navy, g, x - 26 * s, y - 72 * s, 22 * s, 72 * s, 8); flat(navy, g, x + 4 * s, y - 72 * s, 22 * s, 72 * s, 8);
  flat(wood, g, x - 48 * s, y - 146 * s, 20 * s, 64 * s, 10);
  at(g, x + 28 * s, y - 140 * s, s, 0, () => flat(wood, g, -11 * s, -96 * s, 22 * s, 100 * s, 10));
  flat(shirt, g, x - 32 * s, y - 154 * s, 64 * s, 92 * s, 18);
  face(g, x - 4 * s, y - 184 * s, 34 * s);
}
function basket(g, x, y, w, h, fine) {
  line(g, p => p.arc(x + w / 2, y - h, w * 0.28, Math.PI, 0));
  flat(wood, g, x, y - h, w, h, 14);
  if (fine) for (const k of [1 / 3, 2 / 3]) line(g, p => { p.moveTo(x + w * k, y - h); p.lineTo(x + w * k, y); });
  flat(brown, g, x - 8, y - h - 14, w + 16, 28, 10);
}
// A long flat-bottomed evening cloud.
function band(g, x, y, w, h, colour) {
  form(colour, g, p => {
    p.moveTo(x + h / 2, y + h); p.quadraticCurveTo(x - h * 0.4, y + h * 0.55, x + w * 0.12, y + h * 0.42);
    p.bezierCurveTo(x + w * 0.2, y - h * 0.15, x + w * 0.42, y - h * 0.15, x + w * 0.5, y + h * 0.3);
    p.bezierCurveTo(x + w * 0.6, y - h * 0.02, x + w * 0.8, y - h * 0.02, x + w * 0.86, y + h * 0.48);
    p.quadraticCurveTo(x + w + h * 0.4, y + h * 0.55, x + w - h / 2, y + h);
  });
}
// One ribbon bow on the kite tail.
function bow(g, x, y, w, h, turn, colour) {
  at(g, x, y, 1, turn, () => form(colour, g, p => {
    p.moveTo(-w / 2, -h / 2); p.lineTo(-5, -6); p.lineTo(5, -6); p.lineTo(w / 2, -h / 2);
    p.lineTo(w / 2, h / 2); p.lineTo(5, 6); p.lineTo(-5, 6); p.lineTo(-w / 2, h / 2);
  }));
}
function kite(g, big, fine) {
  const bows = big ? [[1004, 296, 96, 58, 0.5]] : [[1004, 282, 80, 50, 0.4], [926, 322, 80, 50, -0.4], [998, 374, 80, 50, 0.3]];
  // the tail first, so that the bows sit on it
  line(g, p => {
    p.moveTo(966, 238);
    if (big) p.quadraticCurveTo(960, 280, 1004, 296);
    else { p.quadraticCurveTo(962, 270, 1004, 282); p.quadraticCurveTo(960, 286, 926, 322); p.quadraticCurveTo(950, 356, 998, 374); }
  });
  bows.forEach(([x, y, w, h, turn], i) => bow(g, x, y, w, h, turn, [red, sun, teal][i]));
  const top = [1010, 40], right = [1084, 128], foot = [966, 238], left = [900, 96], mid = [986, 114];
  if (big) {
    sides(teal, g, ...top, ...right, ...foot); sides(sun, g, ...top, ...foot, ...left);
  } else {
    sides(teal, g, ...top, ...right, ...mid); sides(sun, g, ...right, ...foot, ...mid);
    sides(teal, g, ...foot, ...left, ...mid); sides(sun, g, ...left, ...top, ...mid);
  }
}

function draw(g, rng, big, fine) {
  const body = paint(rng, [snow, deep, snow, red]);
  const toy = int(rng, 0, 1);
  // evening sky: long clouds, and the sun going down into the lake
  if (!big) {
    band(g, 60, 70, 350, 62, blush);
    band(g, 440, 296, 340, 58, blush);
    if (fine) band(g, 690, 150, 170, 50, cream);
  }
  // a wide glow round the low sun, cut off by the page edge
  if (!big) form(glow, g, p => { p.arc(1084, 600, 162, Math.PI, -0.966); p.lineTo(1176, 600); });
  fill(amber, g, 1084, 600, 90);
  if (!big) fill(sun, g, 1084, 600, 58);
  // far hill across the water, going down behind the car
  if (!big) form(violet, g, p => { p.moveTo(24, 610); p.lineTo(24, 372); p.bezierCurveTo(150, 318, 290, 330, 400, 470); p.lineTo(400, 610); });
  // the lake, and the sun lying on it in bands
  sides(navy, g, 24, 600, 1176, 600, 1176, 820, 24, 820);
  flat(sun, g, 1084 - 78, 616, 156, 28, 14);
  if (!big) { flat(sun, g, 1084 - 62, 652, 124, 28, 14); flat(sun, g, 1084 - 46, 688, 92, 26, 13); }
  // the kite string, one long sweep from the hand (or from off the page) up to the kite
  line(g, p => { if (big) p.moveTo(24, 452); else p.moveTo(100, 572); p.quadraticCurveTo(big ? 250 : 170, big ? 250 : 190, 986, 114); });
  kite(g, big, fine);
  // two birds heading home, plain strokes
  if (!big) for (const [x, y, w] of [[800, 436, 34], [872, 468, 26]]) line(g, p => {
    p.moveTo(x - w, y - w * 0.3); p.quadraticCurveTo(x - w * 0.5, y - w * 0.7, x, y); p.quadraticCurveTo(x + w * 0.5, y - w * 0.7, x + w, y - w * 0.3);
  });
  // the grassy rise the car stands on
  form(forest, g, p => {
    p.moveTo(24, 792); p.bezierCurveTo(70, 772, 120, 716, 220, 715); p.lineTo(930, 715);
    p.bezierCurveTo(1010, 716, 1100, 742, 1176, 776); p.lineTo(1176, 876); p.lineTo(24, 876);
  });
  // the track the car came up, winding down to the near edge
  if (!big) form(sand, g, p => {
    p.moveTo(770, 716); p.bezierCurveTo(750, 780, 850, 800, 790, 876); p.lineTo(1040, 876);
    p.bezierCurveTo(1100, 800, 960, 770, 926, 716);
  });

  carBody(g, body, big, fine);

  // the picnic, close to us in the corner
  if (big) {
    basket(g, 90, 866, 240, 80, false);
  } else {
    kid(g, 76, 770, 0.85, teal);
    sides(red, g, 24, 812, 300, 784, 610, 822, 480, 876, 24, 876);
    if (fine) sides(cream, g, 24, 840, 330, 806, 560, 834, 500, 860, 300, 832, 24, 866);
    basket(g, 150, 866, 200, 66, fine);
    if (toy) { fill(sun, g, 672, 822, 48); fill(red, g, 672, 822, 20); }
    else { form(teal, g, p => p.arc(672, 800, 74, 0, Math.PI)); form(red, g, p => p.arc(672, 800, 42, 0, Math.PI)); }
    if (fine) { flat(blue, g, 1046, 806, 116, 62, 10); flat(snow, g, 1038, 786, 132, 28, 10); }
  }
}

function carBody(g, body, big, fine) {
  layer(g, 'body');
  // long nose leaning forward, slim cabin, rounded tailgate with a small roof lip
  form(body, g, q => {
    const p = on(q);
    p.moveTo(40, 46); p.quadraticCurveTo(8, 48, 6, 90); p.lineTo(6, 172); p.lineTo(22, 212);
    p.bezierCurveTo(38, 254, 64, 294, 92, 310); p.lineTo(78, 315); p.quadraticCurveTo(78, 324, 104, 323);
    p.bezierCurveTo(250, 329, 420, 328, 548, 317); p.quadraticCurveTo(568, 314, 590, 298); p.lineTo(690, 216);
    p.bezierCurveTo(780, 214, 880, 202, 935, 186); p.quadraticCurveTo(952, 182, 950, 168); p.lineTo(940, 95);
    p.quadraticCurveTo(940, 50, 905, 46);
  });
  // bright strip under the windows, rising with them at the back
  if (fine) form(grey, g, q => {
    const p = on(q);
    p.moveTo(666, 212); p.lineTo(290, 212); p.quadraticCurveTo(200, 218, 122, 246); p.lineTo(106, 234);
    p.quadraticCurveTo(196, 204, 290, 198); p.lineTo(672, 198);
  });
  // one long slim band of glass; its lower edge is straight, then kicks up to a point at the back
  glass(g, q => {
    const p = on(q);
    p.moveTo(664, 212); p.lineTo(290, 212); p.quadraticCurveTo(200, 218, 122, 246);
    p.quadraticCurveTo(150, 284, 230, 290); p.bezierCurveTo(330, 296, 450, 296, 540, 288);
    p.quadraticCurveTo(556, 286, 568, 280);
  }, [[X(470), Y(292.4), X(470), Y(212)], [X(290), Y(293), X(290), Y(212)]]);
  const belt = fine ? 198 : 212;
  if (!big) {
    face(g, X(556), Y(246), 24);
    doorline(g, X(662), Y(belt), Y(68), -36, 5); doorline(g, X(470), Y(belt), Y(68), 0, 5); doorline(g, X(290), Y(belt), Y(120), -8, 3);
    flat(coal, g, X(292), Y(70), 394 * S, 26 * S, 6);
    handle(g, X(484), Y(184), 0.78); handle(g, X(304), Y(184), 0.78);
  }
  if (fine) line(g, q => { const p = on(q); p.moveTo(296, 112); p.quadraticCurveTo(480, 104, 676, 108); });
  // slim tail lamp wrapping the corner at belt height
  form(red, g, q => { const p = on(q); p.moveTo(6, 172); p.lineTo(100, 182); p.quadraticCurveTo(116, 196, 102, 210); p.lineTo(22, 212); });
  // blade head lamp in the top corner of the nose, tall dark panel under it
  form(snow, g, q => {
    const p = on(q);
    p.moveTo(big ? 800 : 818, 186); p.quadraticCurveTo(890, 190, 950, 170); p.lineTo(947, big ? 140 : 146);
    p.quadraticCurveTo(880, big ? 140 : 150, big ? 800 : 818, 186);
  });
  form(coal, g, q => { const p = on(q); const t = big ? 140 : 146; p.moveTo(896, t); p.lineTo(947, t); p.lineTo(940.2, 97); p.quadraticCurveTo(940, 72, 926, 68); p.lineTo(900, 74); });
  if (!big) mirror(g, X(650), Y(208), body, 0.72, 1);
  alloys(g, XS, WY, R, big, fine, { spokes: 5, hub: snow });
  layer(g);
}

export default maker('mazdacxnine', 'Mazda CX-9', 'Picnic by the lake, and the kite is up!', evening, draw, () => XS.map(x => [x, WY, R]));
