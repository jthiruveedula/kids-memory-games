// Bugatti Chiron: low and wide, a thin C-shaped band round the door, and paint in two tones.
import { int, line, fill, flat, sides, form, layer,
  sun, amber, orange, red, deep, blue, navy, pale, teal, brown, wood, sand, cream, snow, grey, coal,
  maker, alloy, handle, mirror } from '../makers-kit.js';

const PI = Math.PI;
// Front paint and rear paint, chosen together.
const TONES = [[blue, navy], [pale, navy], [snow, blue], [pale, blue], [blue, navy], [snow, navy]];
const PEACH = '#ffd3ad', RUST = '#cf6d43', DUSK = '#e58a5c', GLOW = '#ffe9a6';
// Rear wheel is a little larger than the front one, as on the real car.
const WHEELS = [[330, 639, 77], [915, 643, 73]];
const SILL = 690;
// The round of the C band: middle and outer and inner size.
const CX = 562, CY = 574, OUT = 116, IN = 94;

// A huge balloon that hangs into the page from the top corner.
function airballoon(g, colour, trim, big) {
  form(colour, g, p => { p.moveTo(24, 24); p.lineTo(449, 24); p.ellipse(215, -70, 250, 270, 0, 0.356, 2.44); });
  form(trim, g, p => { p.moveTo(313, 24); p.ellipse(215, -70, 105, 270, 0, 0.356, PI - 0.356); });
  // ropes and basket, larger on the big page
  if (big) { sides(trim, g, 150, 196, 280, 196, 264, 262, 166, 262); flat(brown, g, 156, 262, 118, 78, 12); }
  else { sides(trim, g, 168, 196, 262, 196, 248, 250, 182, 250); flat(brown, g, 173, 250, 84, 52, 10); }
}

// One band of dust between two sweeping edges.
function ribbon(colour, g, a, b) {
  form(colour, g, p => {
    if (a === DUST[0]) { p.moveTo(24, 446); p.quadraticCurveTo(66, 412, 86, 470); p.quadraticCurveTo(128, 462, 138, 522); p.quadraticCurveTo(180, 535, 210, 570); }
    else { p.moveTo(24, a[0]); p.quadraticCurveTo(a[1], a[2], a[3], a[4]); }
    p.lineTo(b[3], b[4]); p.quadraticCurveTo(b[1], b[2], 24, b[0]);
  });
}
// The top band billows. Dust edges: height at the page edge, bend point, end behind the car.
const DUST = [[430, 110, 525, 210, 570], [535, 120, 585, 230, 610], [640, 140, 642, 260, 655], [745, 150, 722, 330, 716]];

// Roof peak over the door, then the screen down to the front wing.
const roof = p => { p.bezierCurveTo(600, 452, 660, 450, 705, 473); p.quadraticCurveTo(760, 502, 800, 530); };
// The same line one band lower, walked from front to back.
const under = p => { p.quadraticCurveTo(745, 521, 695, 493); p.bezierCurveTo(655, 474, 600, 474, CX, CY - IN); };
// Front wing stays level to the wheel, then drops into a short blunt nose.
const nose = p => {
  p.quadraticCurveTo(870, 527, 930, 537); p.bezierCurveTo(1000, 547, 1070, 562, 1102, 590);
  p.bezierCurveTo(1122, 610, 1130, 650, 1126, 672); p.lineTo(1116, SILL);
};
// The dark round a wheel sits in, cut off at the sill.
function arch(g, x, y, r) {
  const a = Math.asin((SILL - y) / r);
  form(coal, g, p => p.arc(x, y, r, PI - a, 2 * PI + a));
}

function draw(g, rng, big, fine) {
  const [one, two] = TONES[int(rng, 0, TONES.length - 1)];
  const lift = [[red, sun], [teal, snow], [orange, snow], [deep, amber]][int(rng, 0, 3)];

  // far: the rising sun with two cloud bars, and a flat table hill
  if (!big) {
    // two broad rays from the sun to the top of the page
    sides(GLOW, g, 940, 540, 520, 24, 680, 24);
    sides(GLOW, g, 940, 540, 880, 24, 1010, 24);
  }
  fill(sun, g, 940, 540, 170);
  if (!big) {
    form(snow, g, p => { p.moveTo(1176, 408); p.lineTo(866, 408); p.arc(866, 423, 15, -PI / 2, PI / 2, true); p.lineTo(1176, 438); });
    flat(snow, g, 700, 474, 340, 30, 15);
    sides(RUST, g, 24, 600, 24, 392, 236, 384, 256, 420, 396, 420, 432, 600);
  }
  // middle: the plain, the straight road and the dust the car leaves behind
  sides(sand, g, 24, 600, 1176, 600, 1176, 876, 24, 876);
  if (!big) {
    sides(wood, g, 24, 680, 1176, 680, 1176, 802, 24, 802);
    // three long dashes, longer the further back they are
    flat(snow, g, 800, 752, 130, 26, 8); flat(snow, g, 530, 752, 200, 26, 8); flat(snow, g, 140, 752, 310, 26, 8);
    ribbon(snow, g, DUST[0], DUST[1]); ribbon(cream, g, DUST[1], DUST[2]); ribbon(DUSK, g, DUST[2], DUST[3]);
    // a rock in the near corner
    form(RUST, g, p => { p.moveTo(1176, 876); p.lineTo(950, 876); p.lineTo(982, 818); p.lineTo(1052, 778); p.lineTo(1120, 770); p.lineTo(1176, 742); });
  } else ribbon(cream, g, DUST[0], DUST[3]);
  // near: the balloon in the top corner
  airballoon(g, lift[0], lift[1], big);
  // three birds far off
  if (fine) for (const [x, y, s] of [[470, 330, 26], [540, 372, 20], [412, 388, 16]])
    line(g, p => { p.moveTo(x - s, y - s * 0.3); p.quadraticCurveTo(x - s * 0.4, y - s * 0.7, x, y); p.quadraticCurveTo(x + s * 0.4, y - s * 0.7, x + s, y - s * 0.3); });

  layer(g, 'body');
  // the whole car in the rear colour: high cut-off tail with a small lip, one long falling roof line
  form(two, g, p => {
    p.moveTo(250, SILL); p.lineTo(205, SILL); p.quadraticCurveTo(166, 688, 158, 652); p.lineTo(152, 540);
    p.lineTo(138, 530); p.lineTo(142, 516); p.quadraticCurveTo(400, 462, CX, CY - OUT);
    roof(p); nose(p);
  });
  // the front colour: nose, door and everything inside the round of the C
  form(one, g, p => { p.moveTo(CX, CY - OUT); roof(p); nose(p); p.lineTo(CX, SILL); p.arc(CX, CY, OUT, PI / 2, PI * 1.5); });
  // side window, tucked under the band
  form(pale, g, p => { p.moveTo(772, 537); under(p); p.arc(CX, CY, IN, PI * 1.5, PI + 0.48, true); });
  if (fine) line(g, p => { p.moveTo(612, 476); p.lineTo(604, 533); });
  if (!big) {
    // door edge and the big air scoop inside the round of the C
    line(g, p => { p.moveTo(786, 536); p.quadraticCurveTo(778, 610, 792, SILL); });
    form(coal, g, p => { p.arc(CX, CY, IN, PI * 0.62, PI * 1.12); p.quadraticCurveTo(565, 590, CX + IN * Math.cos(PI * 0.62), CY + IN * Math.sin(PI * 0.62)); });
  }
  // the C: one thin band over the window, round behind the door, forward along the sill to a point
  form(grey, g, p => {
    p.moveTo(CX, CY - OUT); roof(p); p.lineTo(772, 537); under(p);
    p.arc(CX, CY, IN, PI * 1.5, PI / 2, true); p.lineTo(700, SILL - 22); p.lineTo(806, SILL);
    p.lineTo(CX, SILL); p.arc(CX, CY, OUT, PI / 2, PI * 1.5);
  });
  if (!big) {
    handle(g, 640, 566, 0.9);
    // slim lamp at the wing tip, low air scoop, thin tail lamp
    form(snow, g, p => { p.moveTo(1004, 568); p.lineTo(1088, 590); p.lineTo(1096, 612); p.lineTo(1008, 592); });
    flat(coal, g, 1040, 640, 66, 28, 10);
    flat(red, g, 156, 544, 20, 96, 8);
  }
  if (fine) {
    mirror(g, 742, 540, one, 0.6);
    for (let i = 1; i < 4; i++) line(g, p => { p.moveTo(1004 + i * 21, 568 + i * 5.5); p.lineTo(1008 + i * 22, 592 + i * 5); });
    flat(coal, g, 182, 640, 58, 28, 10);
  }
  for (const [x, y, r] of WHEELS) { arch(g, x, y, r + 10); alloy(g, x, y, r, big, fine); }
  layer(g);
}

export default maker('bugattichiron', 'Bugatti Chiron', 'Whoosh! Colour the record run at sunrise!', PEACH, draw, () => WHEELS);
