// A full-size crew cab pickup bringing the pumpkin harvest home, seen from low down against a big sky.
import { int, dot, layer, line, fill, flat, sides, form, leaf, paint, maker, alloy, glass, doorline, handle, mirror,
  sun, amber, orange, red, deep, blue, teal, green, forest, brown, wood, sand, cream, snow, grey, coal } from '../makers-kit.js';

const XS = [303, 950], WY = 666, WR = 74;
const gold = '#f3c443', straw = '#f8dc7c', rust = '#c4552f', glow = '#ffeaa0';
// Where the sun hides, behind the tall cloud.
const SX = 300, SY = 215;

// A pumpkin with its stalk; the ribbed ones have a middle slice.
function pumpkin(g, x, y, rx, ry, ribs) {
  flat(green, g, x - rx * 0.16, y - ry - rx * 0.26, rx * 0.32, rx * 0.44, 6);
  fill(orange, g, x, y, rx, ry);
  if (ribs) fill(amber, g, x, y, rx * 0.42, ry);
}
// The farm dog, sitting up: chest, floppy ears and a happy face.
function dog(g, x, y, r, big, fine) {
  fill(wood, g, x, y + r * 1.75, r * 1.15, r * 1.3);
  if (fine) flat(red, g, x - r * 0.75, y + r * 0.86, r * 1.5, r * 0.36, 8);
  for (const d of [-1, 1]) fill(brown, g, x + d * r * 0.98, y + r * 0.05, r * 0.42, r * 0.8, d * -0.25);
  fill(wood, g, x, y, r);
  fill(snow, g, x, y + r * 0.38, r * 0.52, r * 0.4);
  dot(g, x, y + r * 0.2, r * 0.15);
  dot(g, x - r * 0.38, y - r * 0.26, r * 0.11); dot(g, x + r * 0.38, y - r * 0.26, r * 0.11);
  if (!big) line(g, p => p.arc(x, y + r * 0.36, r * 0.26, 0.5, Math.PI - 0.5));
}
// A beam of light, a wide wedge from the hidden sun down to the land.
function ray(g, from, to) {
  const end = a => { const t = (600 - SY) / Math.sin(a); return [SX + Math.cos(a) * t, 600]; };
  sides(glow, g, SX, SY, ...end(from * Math.PI / 180), ...end(to * Math.PI / 180));
}
// A tall heaped cloud with a flat base at y.
function tower(g, x, y, s, colour = cream, tall = 1) {
  const h = s * tall;
  form(colour, g, p => {
    p.moveTo(x - s * 1.2, y);
    p.bezierCurveTo(x - s * 1.6, y - h * 0.05, x - s * 1.5, y - h * 0.62, x - s, y - h * 0.55);
    p.bezierCurveTo(x - s * 1.15, y - h * 1.05, x - s * 0.55, y - h * 1.2, x - s * 0.35, y - h * 0.95);
    p.bezierCurveTo(x - s * 0.3, y - h * 1.6, x + s * 0.5, y - h * 1.6, x + s * 0.45, y - h);
    p.bezierCurveTo(x + s * 0.95, y - h * 1.15, x + s * 1.2, y - h * 0.7, x + s * 0.9, y - h * 0.5);
    p.bezierCurveTo(x + s * 1.5, y - h * 0.55, x + s * 1.6, y - h * 0.02, x + s * 1.2, y);
  });
}
const bird = (g, x, y, s) => line(g, p => {
  p.moveTo(x - s, y - s * 0.25); p.quadraticCurveTo(x - s * 0.45, y - s * 0.85, x, y); p.quadraticCurveTo(x + s * 0.45, y - s * 0.85, x + s, y - s * 0.25);
});
// The little barn, far off on the hill ahead.
function barn(g, big, fine) {
  flat(rust, g, 1024, 340, 120, 80, 4);
  sides(coal, g, 1012, 346, 1036, 308, 1084, 288, 1132, 308, 1156, 346);
  if (!big) flat(cream, g, 1058, 358, 52, 62, 6);
  if (fine) line(g, p => { p.moveTo(1084, 358); p.lineTo(1084, 420); });
}
// A wind pump between the truck and the barn.
function pump(g, fine) {
  sides(grey, g, 913, 462, 929, 322, 941, 322, 957, 452);
  if (fine) sides(rust, g, 900, 306, 862, 288, 862, 324);
  fill(snow, g, 935, 306, 38);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + 0.2;
    line(g, p => { p.moveTo(935 + Math.cos(a) * 13, 306 + Math.sin(a) * 13); p.lineTo(935 + Math.cos(a) * 28, 306 + Math.sin(a) * 28); });
  }
  dot(g, 935, 306, 7);
}
// The crow on the fence rail, watching the truck go by.
function crow(g, x, y, fine) {
  sides(coal, g, x - 34, y, x - 80, y + 20, x - 36, y + 20);
  sides(amber, g, x + 54, y - 32, x + 80, y - 22, x + 54, y - 14);
  fill(coal, g, x + 40, y - 24, 19);
  fill(coal, g, x, y, 44, 27, -0.25);
  dot(g, x + 46, y - 28, 4);
  if (fine) line(g, p => { p.moveTo(x - 26, y - 2); p.quadraticCurveTo(x, y + 16, x + 24, y - 6); });
}
// A giant sunflower, so near that the corner of the page cuts it off.
function sunflower(g, big) {
  const cx = 1120, cy = 850, turns = [130, 168, 200, 232, 264, 296, 334].map(a => a * Math.PI / 180);
  const spot = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  g.save(); g.beginPath(); g.rect(0, 0, 1176, 876); g.clip();
  if (!big) leaf(forest, g, 1020, 900, 130, -1);
  form(sun, g, p => {
    p.moveTo(...spot(turns[0], 118));
    for (let i = 1; i < turns.length; i++) p.quadraticCurveTo(...spot((turns[i - 1] + turns[i]) / 2, 190), ...spot(turns[i], 118));
  });
  if (!big) for (const a of turns.slice(1, -1)) line(g, p => { p.moveTo(...spot(a, 62)); p.lineTo(...spot(a, 118)); });
  fill(brown, g, cx, cy, 68);
  g.restore();
  // the edge of the page closes what was cut
  line(g, p => { p.moveTo(1176, 690); p.lineTo(1176, 876); p.lineTo(880, 876); });
}

function draw(g, rng, big, fine) {
  const body = paint(rng, [red, teal, deep, snow]);
  const lift = int(rng, 0, 1) * 14;

  // sky: light breaking from behind the tall cloud
  if (big) { ray(g, 24, 37); ray(g, 47, 63); }
  else { ray(g, 24, 34); ray(g, 40, 50); ray(g, 58, 70); }
  tower(g, 292, 300, 105, cream, 1.4);
  if (!big) {
    tower(g, 800, 200 + lift, 58, snow, 1.2);
    const flock = fine ? [[706, 150, 22], [664, 118, 19], [656, 186, 19], [618, 92, 16], [604, 222, 16]] : [[706, 150, 24], [660, 116, 20], [652, 190, 20]];
    for (const [x, y, s] of flock) bird(g, x, y - lift, s);
  }

  // far land: flat to the left, a hill ahead with the barn on it
  form(straw, g, p => { p.moveTo(24, 560); p.lineTo(800, 560); p.quadraticCurveTo(960, 380, 1176, 400); p.lineTo(1176, 708); p.lineTo(24, 708); });
  barn(g, big, fine);
  if (!big) pump(g, fine);
  // the track under the wheels, bending up the hill to the barn door
  form(sand, g, p => {
    p.moveTo(24, 708); p.lineTo(990, 708); p.lineTo(1090, 520); p.quadraticCurveTo(1020, 470, 1062, 420); p.lineTo(1108, 420);
    p.quadraticCurveTo(1150, 500, 1176, 580); p.lineTo(1176, 764); p.lineTo(24, 764);
  });
  // ploughed rows in the near field, all running to one far point
  const rows = big
    ? [[24, 764, 447, 764, 120, 876, 24, 876], [447, 764, 780, 764, 620, 876, 120, 876], [780, 764, 1176, 764, 1176, 876, 620, 876]]
    : [[24, 764, 322, 764, 24, 850], [322, 764, 533, 764, 250, 876, 24, 876, 24, 850], [533, 764, 740, 764, 560, 876, 250, 876],
      [740, 764, 933, 764, 850, 876, 560, 876], [933, 764, 1176, 764, 1176, 876, 850, 876]];
  rows.forEach((row, i) => sides(i % 2 ? gold : amber, g, ...row));
  // dust rolling out behind the tail
  if (big) fill(cream, g, 96, 700, 56);
  else { fill(cream, g, 62, 698, 44); fill(cream, g, 124, 716, 36); if (fine) fill(cream, g, 182, 726, 30); }

  layer(g, 'body');
  // the load rides behind the bed wall
  if (big) { pumpkin(g, 162, 470, 58, 54, false); pumpkin(g, 280, 474, 52, 46, false); }
  else {
    if (fine) pumpkin(g, 215, 432, 44, 38, false);
    pumpkin(g, 160, 474, 52, 46, true); pumpkin(g, 272, 478, 50, 42, true);
  }
  dog(g, big ? 392 : 385, 448, big ? 46 : 42, big, fine);

  // short bed, long low cab, high flat bonnet and an upright nose; a step is cut in the rear corner
  form(body, g, p => {
    p.moveTo(140, 656); p.lineTo(140, 630); p.lineTo(100, 630); p.lineTo(100, 528); p.quadraticCurveTo(100, 512, 116, 512); p.lineTo(450, 512);
    p.lineTo(452, 432); p.quadraticCurveTo(453, 412, 476, 412); p.lineTo(742, 412); p.quadraticCurveTo(772, 413, 792, 438);
    p.lineTo(846, 496); p.quadraticCurveTo(850, 500, 866, 500); p.lineTo(1084, 500); p.quadraticCurveTo(1100, 500, 1100, 516); p.lineTo(1100, 656);
  });
  // the rear door glass kicks up at the back
  glass(g, p => {
    p.moveTo(478, 488); p.lineTo(478, 446); p.quadraticCurveTo(478, 432, 492, 432); p.lineTo(738, 432);
    p.quadraticCurveTo(762, 433, 778, 452); p.lineTo(822, 502); p.lineTo(560, 502);
  }, [[628, 432, 628, 502]]);
  if (!big) {
    line(g, p => { p.moveTo(450, 512); p.lineTo(450, 656); });
    doorline(g, 628, 502, 656, 0, 0); doorline(g, 832, 502, 656, 0, 6);
    handle(g, 466, 518, 0.9); handle(g, 644, 518, 0.9);
    // the shoulder crease, broken at each door edge
    for (const [a, b] of [[168, 424], [476, 602], [654, 806], [860, 980]]) line(g, p => { p.moveTo(a, 550); p.lineTo(b, 550); });
    flat(coal, g, 858, 512, 14, 30, 6);
    mirror(g, 812, 508, body, 0.85);
    flat(red, g, 100, 514, 42, 82, 8);
    sides(grey, g, 92, 598, 178, 598, 178, 656, 140, 656, 140, 630, 92, 630);
    flat(grey, g, 1046, 598, 62, 58, 10);
    // a thin lamp along the wing with a tall block under it
    form(snow, g, p => { p.moveTo(1004, 506); p.lineTo(1100, 506); p.lineTo(1100, 576); p.lineTo(1048, 576); p.lineTo(1048, 526); p.lineTo(1004, 526); });
  } else flat(snow, g, 1024, 506, 76, 70, 8);
  // square truck arches with a long flat top, then the wheels
  for (const x of XS) form(coal, g, p => {
    p.moveTo(x - 96, 657); p.lineTo(x - 80, 590); p.quadraticCurveTo(x - 76, 574, x - 60, 574);
    p.lineTo(x + 60, 574); p.quadraticCurveTo(x + 76, 574, x + 80, 590); p.lineTo(x + 96, 657);
  });
  if (!big) flat(grey, g, 408, 640, 436, 26, 10);
  for (const x of XS) alloy(g, x, WY, WR, big, fine, { spokes: 6 });
  layer(g);

  // near things, low in the corners
  if (!big) {
    flat(brown, g, 50, 836, 300, 40, 8);
    flat(wood, g, 24, 786, 44, 90, 8); flat(wood, g, 330, 786, 44, 90, 8);
    crow(g, 200, 810, fine);
  }
  sunflower(g, big);
}

export default maker('chevysilverado', 'Chevy Silverado', 'A big strong pickup truck! Its bed is full of pumpkins, and the farm dog rides along.', blue, draw,
  () => XS.map(x => [x, WY, WR]));
