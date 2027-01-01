// Porsche 911, the classic one: a short upright screen, one long curve from roof to tail, a round
// lamp standing at the front of the wing and a side window shaped like a teardrop. It sweeps
// through a forest avenue in autumn, with a low sun behind the trunks and leaves lifting in its wake.
import { maker, int, TAU, W, form, fill, flat, sides, leaf, ground, layer, paint,
  sun, amber, orange, red, deep, blue, teal, violet, forest, brown, sand, cream, pale, snow, grey, coal,
  alloy, arches, glass, doorline, handle, mirror } from '../makers-kit.js';

const LEAVES = [orange, red, amber, sun];
const WX = [352, 892], WY = 640, WR = 80;
// the low sun, and the five trunks in front of it: [middle, width, lean]
const SX = 330, SY = 408;
const TRUNKS = [[170, 76, -10], [452, 58, 0], [640, 44, 8], [850, 62, -8], [1040, 48, 10]];

// A band of light from the sun, between two slopes, starting behind a trunk at x0 and running off the page.
function band(g, x0, low, high) {
  const end = a => { const t = Math.tan(a * TAU / 360), x = SX + (SY - 24) / t; return x <= W - 24 ? [x, 24] : [W - 24, SY - (W - 24 - SX) * t]; };
  const at = a => Math.max(24, SY - (x0 - SX) * Math.tan(a * TAU / 360));
  const a = end(high), b = end(low);
  form(sun, g, p => {
    p.moveTo(x0, at(low)); p.lineTo(x0, at(high)); p.lineTo(a[0], a[1]);
    if (a[1] === 24 && b[0] === W - 24) p.lineTo(W - 24, 24);
    p.lineTo(b[0], b[1]);
  });
}

// Leaves lifted by the car: one rising arc from behind the tail, up and over, growing as they come near.
function swirl(g, n, small, large, tone, sway) {
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), u = 1 - t, long = small + (large - small) * t;
    const x = 64 * u * u + 2 * 110 * t * u + 385 * t * t, y = 505 * u * u + 2 * 120 * t * u + 96 * t * t;
    const dx = 2 * u * (110 - 64) + 2 * t * (385 - 110), dy = 2 * u * (120 - 505) + 2 * t * (96 - 120);
    const turn = Math.atan2(dx, -dy) + (i % 2 ? 1.15 : -1) + sway * 0.01;
    leaf(tone(i), g, x - Math.sin(turn) * long / 2, y + Math.cos(turn) * long / 2, long, turn);
  }
}

// A wheel with five wide petal spokes and dark openings between them.
function petals(g, x, y, r) {
  layer(g, 'wheel');
  fill(coal, g, x, y, r);
  fill(grey, g, x, y, r * 0.74);
  for (let i = 0; i < 5; i++) {
    const a = (i + 0.5) / 5 * TAU - TAU / 4;
    form(coal, g, p => { p.arc(x, y, r * 0.66, a - 0.34, a + 0.34); p.arc(x, y, r * 0.28, a + 0.16, a - 0.16, true); });
  }
  fill(snow, g, x, y, r * 0.2);
  layer(g);
}

function draw(g, rng, big, fine) {
  const body = paint(rng, [blue, sun, teal, violet]);
  const first = int(rng, 0, 3), sway = int(rng, -25, 25);
  const tone = i => LEAVES[(first + i) % 4];

  // far away: the sun going down, its light, a lake and a line of hills
  fill(orange, g, SX, SY, 56);
  if (!big) { band(g, 452, 34, 46); band(g, 452, 12, 22); }
  if (fine) band(g, 452, 58, 80);
  if (!big) form(pale, g, p => { p.moveTo(24, 450); p.lineTo(W - 24, 450); p.lineTo(W - 24, 545); p.lineTo(24, 545); });
  form(deep, g, p => {
    p.moveTo(24, 545); p.lineTo(24, 420); p.quadraticCurveTo(130, 380, 260, 420); p.quadraticCurveTo(400, 462, 560, 445);
    p.quadraticCurveTo(740, 426, 860, 404); p.quadraticCurveTo(980, 384, W - 24, 430);
    if (big) p.lineTo(W - 24, 545); else { p.lineTo(W - 24, 450); p.lineTo(850, 450); p.lineTo(850, 545); }
  });
  // the forest floor, and the trunks standing on it
  ground(sand, g, 540, 0);
  TRUNKS.forEach(([x, w, lean], i) => { if (!big || i < 2) sides(forest, g, x + lean - w / 2 + 4, 24, x + lean + w / 2 - 4, 24, x - lean + w / 2 + 4, 640, x - lean - w / 2 - 4, 640); });
  // the road, bending away into the trees on the left
  form(grey, g, p => {
    p.moveTo(W - 24, 656); p.lineTo(330, 656); p.bezierCurveTo(200, 656, 90, 630, 24, 596);
    if (big) p.lineTo(24, 876); else { p.lineTo(24, 700); p.bezierCurveTo(220, 730, 420, 800, 560, 876); }
    p.lineTo(W - 24, 876);
  });
  if (!big) {
    form(amber, g, p => { p.moveTo(24, 700); p.bezierCurveTo(220, 730, 420, 800, 560, 876); p.lineTo(24, 876); });
    leaf(tone(1), g, 660 + sway, 800, 96, 1.3);
    leaf(tone(3), g, 1010 - sway, 846, 88, -1.25);
  }
  // leaves swirling up in the wake
  if (big) swirl(g, 3, 110, 130, tone, sway); else swirl(g, fine ? 7 : 5, fine ? 58 : 70, 100, tone, sway);
  // close by: a bough reaching in from the top corner, with big leaves hanging from it
  const hang = big ? [[790, 50, 150, 0.25], [1030, 84, 150, -0.2]]
    : [[684, 46, 112, 0.3], [796, 50, 124, -0.25], [910, 62, 116, 0.22], [1026, 84, 128, -0.28], [1118, 116, 118, 0.12]];
  hang.forEach(([x, y, long, lean], i) => { if (fine || big || i !== 2) leaf(tone(i + 2), g, x, y, long, Math.PI + lean + sway * 0.004); });
  form(brown, g, p => {
    p.moveTo(W - 24, 24); p.lineTo(668, 24); p.bezierCurveTo(636, 30, 604, 46, 582, 74); p.quadraticCurveTo(572, 96, 594, 88);
    p.bezierCurveTo(650, 62, 720, 58, 800, 62); p.bezierCurveTo(940, 72, 1080, 100, W - 24, 168);
  });

  layer(g, 'body');
  // one smooth shell: tucked tail, long fastback, short upright screen, high wing to the lamp
  form(body, g, p => {
    p.moveTo(180, 668); p.quadraticCurveTo(122, 664, 110, 628); p.lineTo(104, 598); p.quadraticCurveTo(98, 572, 118, 554);
    p.quadraticCurveTo(152, 526, 200, 508); p.bezierCurveTo(370, 448, 530, 390, 652, 392);
    p.quadraticCurveTo(678, 392, 692, 402); p.quadraticCurveTo(746, 440, 790, 488);
    p.quadraticCurveTo(920, 486, 1030, 510); p.quadraticCurveTo(1082, 518, 1092, 550); p.quadraticCurveTo(1098, 580, 1094, 604);
    p.lineTo(1090, 630); p.quadraticCurveTo(1084, 666, 1046, 668);
  });
  // the teardrop window, curling up at the back
  glass(g, p => {
    p.moveTo(770, 494); p.quadraticCurveTo(732, 446, 694, 420); p.quadraticCurveTo(676, 414, 650, 414);
    p.bezierCurveTo(590, 414, 510, 434, 452, 458); p.quadraticCurveTo(428, 470, 438, 484); p.quadraticCurveTo(446, 494, 468, 494);
  }, big ? [] : [[531, 432, 527, 494]]);
  if (!big) {
    doorline(g, 527, 494, 660, -6, 6);
    doorline(g, 770, 494, 660, 8, -6);
    handle(g, 546, 512);
    // the dark sill between the wheels
    flat(coal, g, 452, 648, 340, 20, 8);
    // bumper blades, each with a small guard standing on it
    form(grey, g, p => {
      p.moveTo(1012, 602); p.lineTo(1068, 602); p.quadraticCurveTo(1070, 582, 1086, 582); p.quadraticCurveTo(1104, 582, 1104, 602);
      p.quadraticCurveTo(1112, 606, 1110, 618); p.quadraticCurveTo(1108, 630, 1094, 630); p.lineTo(1012, 630); p.quadraticCurveTo(1000, 616, 1012, 602);
    });
    form(grey, g, p => {
      p.moveTo(194, 602); p.lineTo(136, 602); p.quadraticCurveTo(134, 582, 118, 582); p.quadraticCurveTo(100, 582, 100, 602);
      p.quadraticCurveTo(90, 606, 92, 618); p.quadraticCurveTo(94, 630, 108, 630); p.lineTo(194, 630); p.quadraticCurveTo(206, 616, 194, 602);
    });
  }
  // lamps: a round one leaning back at the front of the wing, a red one round the tail
  if (big) fill(sun, g, 1058, 546, 31, 36, -0.18);
  else { fill(snow, g, 1058, 545, 28, 34, -0.18); fill(sun, g, 1058, 545, 17); }
  if (big) flat(red, g, 100, 544, 72, 48, 18); else flat(red, g, 104, 546, 60, 34, 14);
  if (fine) {
    mirror(g, 738, 500, body, 0.7);
    flat(orange, g, 1014, 580, 44, 20, 9);
  }
  arches(g, WX, WY, WR);
  for (const x of WX) if (fine) petals(g, x, WY, WR); else alloy(g, x, WY, WR, big, false, { hub: coal });
  layer(g);
}

export default maker('porscheclassic', 'Porsche 911', 'A little round sports car sweeps through the autumn forest!', cream, draw,
  () => WX.map(x => [x, WY, WR]));
