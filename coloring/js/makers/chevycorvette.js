// Chevy Corvette: the mid-engine one. Cabin far forward over the front wheel, a beak of a nose,
// a long low deck over the engine, a squared tail and a tall scoop in the side.
// The page is launch day on a coast road: the rocket climbs on its flame as the car races by.
import { layer, line, fill, flat, sides, form,
  sun, orange, red, blue, teal, pale, grass, green, forest, brown, sand, cream, snow, grey, coal, navy,
  paint, maker, alloy, arches, glass, doorline, mirror } from '../makers-kit.js';

// Back wheel, then front wheel: the same places the page gives for driving off.
// The front tyre is a little smaller than the back one, as on the real car.
const WHEELS = [[326, 652, 72], [890, 656, 68]];

// One round bulge of smoke from where the pen is to (x, y), `k` high.
const puff = (p, ax, ay, x, y, k) => p.bezierCurveTo(ax - 8, ay - k, x + 8, y - k, x, y);

// The rocket, already off the ground, and the flame that lights the page.
function rocket(g, x, big, fine, nose) {
  form(orange, g, p => { p.moveTo(x - 32, 316); p.quadraticCurveTo(x - 78, 410, x, 492); p.quadraticCurveTo(x + 78, 410, x + 32, 316); });
  if (!big) form(sun, g, p => { p.moveTo(x - 20, 318); p.quadraticCurveTo(x - 42, 386, x, 440); p.quadraticCurveTo(x + 42, 386, x + 20, 318); });
  if (!big) flat(coal, g, x - 34, 292, 68, 30, 6);
  // fins first, then the body over them
  sides(nose, g, x - 40, 196, x - 108, 308, x - 40, 280);
  sides(nose, g, x + 40, 196, x + 108, 308, x + 40, 280);
  form(snow, g, p => { p.moveTo(x - 42, 298); p.lineTo(x - 42, 132); p.quadraticCurveTo(x - 40, 78, x, 42); p.quadraticCurveTo(x + 40, 78, x + 42, 132); p.lineTo(x + 42, 298); });
  form(nose, g, p => { p.moveTo(x - 42, 138); p.quadraticCurveTo(x - 40, 78, x, 42); p.quadraticCurveTo(x + 40, 78, x + 42, 138); });
  fill(pale, g, x, 188, big ? 29 : 27);
  if (fine) flat(nose, g, x - 42, 244, 84, 28, 4);
}

// A bird with its wings up, flying away.
const bird = (g, x, y, s) => form(navy, g, p => {
  p.moveTo(x - 58 * s, y - 2 * s); p.quadraticCurveTo(x - 30 * s, y - 40 * s, x - 2 * s, y - 8 * s);
  p.quadraticCurveTo(x + 24 * s, y - 46 * s, x + 60 * s, y - 24 * s);
  p.quadraticCurveTo(x + 28 * s, y - 14 * s, x + 18 * s, y + 16 * s); p.lineTo(x - 8 * s, y + 16 * s);
  p.quadraticCurveTo(x - 22 * s, y - 8 * s, x - 58 * s, y - 2 * s);
});

// One broad palm leaf from the crown out to its tip, arching by `lift`.
function frond(g, colour, bx, by, tx, ty, wide, lift) {
  const mx = (bx + tx) / 2, my = (by + ty) / 2 - lift, d = Math.hypot(tx - bx, ty - by), nx = (ty - by) / d * wide, ny = -(tx - bx) / d * wide;
  form(colour, g, p => { p.moveTo(bx, by); p.quadraticCurveTo(mx - nx, my - ny, tx, ty); p.quadraticCurveTo(mx + nx, my + ny, bx, by); });
}

// A tuft of beach grass on the bottom edge.
const tuft = (g, x, colour) => sides(colour, g, x - 52, 876, x - 64, 826, x - 26, 848, x, 812, x + 26, 848, x + 62, 824, x + 52, 876);

function draw(g, rng, big, fine) {
  const body = paint(rng, [blue, red, red]), trim = sun, nose = body === red ? blue : red;

  // far layer: the sea to a low horizon and a strip of far shore
  form(teal, g, p => { p.moveTo(24, 566); p.lineTo(1176, 566); p.lineTo(1176, 730); p.lineTo(24, 730); });
  if (!big) form(grass, g, p => { p.moveTo(870, 566); p.bezierCurveTo(930, 512, 1060, 516, 1176, 536); p.lineTo(1176, 566); });
  // the beach, and the road that sweeps in from far away and runs on under the car
  form(sand, g, p => { p.moveTo(24, 684); p.lineTo(220, 730); p.lineTo(1176, 730); p.lineTo(1176, 876); p.lineTo(24, 876); });
  form(grey, g, p => {
    p.moveTo(110, 556); p.bezierCurveTo(88, 620, 40, 716, 130, 774); p.quadraticCurveTo(176, 798, 300, 798);
    p.lineTo(1176, 798); p.lineTo(1176, 676); p.lineTo(220, 676); p.lineTo(156, 556);
  });
  if (!big) for (const x of [250, 480, 710, 940]) flat(snow, g, x, 748, 130, 24, 8);

  // middle layer: the launch tower, the glow of the flame and the smoke rolling out both ways
  if (!big) {
    if (fine) { flat(snow, g, 80, 196, 48, 90, 4); flat(orange, g, 80, 282, 48, 90, 4); flat(snow, g, 80, 368, 48, 120, 4); }
    else flat(orange, g, 80, 196, 48, 290, 6);
    fill(cream, g, 300, 392, 128);
  }
  form(grey, g, p => { p.moveTo(24, 566); p.lineTo(24, 486); puff(p, 24, 486, 104, 456, 50); puff(p, 104, 456, 196, 474, 56); puff(p, 196, 474, 270, 566, 40); });
  form(grey, g, p => { p.moveTo(400, 566); p.lineTo(440, 470); puff(p, 440, 470, 556, 434, 56); puff(p, 556, 434, 676, 440, 48); puff(p, 676, 440, 776, 462, 40); p.bezierCurveTo(826, 450, 870, 520, 850, 566); });
  form(snow, g, p => { p.moveTo(150, 566); p.lineTo(176, 480); puff(p, 176, 480, 262, 444, 60); puff(p, 262, 444, 352, 436, 56); puff(p, 352, 436, 440, 476, 54); p.lineTo(474, 566); });
  rocket(g, 300, big, fine, nose);

  // birds scattering from the noise
  for (const [x, y, s] of big ? [[640, 170, 1.6], [790, 320, 1.5]] : [[620, 120, 1.15], [790, 210, 1.1], [560, 250, 1], [700, 340, 1.05]]) bird(g, x, y, s);

  // near layer: a palm in the corner, grass on the bottom edge and a puff of dust behind the car
  form(brown, g, p => { p.moveTo(1176, 130); p.lineTo(1176, 876); p.lineTo(1134, 876); p.quadraticCurveTo(1150, 500, 1140, 130); });
  if (fine) for (const y of [330, 500, 670]) line(g, p => { p.moveTo(1144, y + 6); p.quadraticCurveTo(1160, y - 6, 1176, y); });
  if (!big) frond(g, forest, 1160, 150, 1070, 290, 62, 20);
  frond(g, green, 1160, 150, 930, 286, 66, 50);
  frond(g, forest, 1160, 150, 850, 190, 66, 60);
  frond(g, green, 1160, 150, 900, 72, 64, 36);
  if (!big) frond(g, forest, 1160, 150, 1040, 40, 50, 10);
  if (!big) for (const [i, x] of [200, 620, 1030].entries()) tuft(g, x, i % 2 ? green : grass);
  // dust kicked up behind the back wheel, low on the road
  if (!big) form(cream, g, p => { p.moveTo(44, 730); puff(p, 44, 730, 86, 700, 34); puff(p, 86, 700, 150, 690, 40); p.lineTo(190, 730); });

  layer(g, 'body');
  // the whole car: squared tail with a lip, long low deck, roof, raked screen over the front wheel, beak
  form(body, g, p => {
    p.moveTo(170, 700); p.lineTo(140, 674); p.lineTo(138, 536); p.lineTo(124, 508); p.lineTo(200, 514);
    p.bezierCurveTo(330, 513, 440, 512, 500, 498);
    p.bezierCurveTo(560, 484, 610, 468, 680, 467);
    p.bezierCurveTo(740, 467, 800, 500, 872, 550);
    p.bezierCurveTo(950, 556, 1040, 604, 1098, 660);
    p.lineTo(1090, 676); p.lineTo(1050, 700);
  });
  // side window: tall at the screen, running back to a point
  glass(g, p => { p.moveTo(852, 548); p.quadraticCurveTo(800, 506, 722, 482); p.lineTo(640, 480); p.quadraticCurveTo(590, 486, 556, 518); });
  if (!big) {
    // the door, and the sharp crease that runs from the front wheel back into the scoop
    doorline(g, 846, 547, 624, -10, 4);
    line(g, p => { p.moveTo(838, 624); p.lineTo(580, 544); });
    line(g, p => { p.moveTo(557, 518); p.lineTo(572, 536); });
  }
  // the tall side scoop, leaning forward at the top, and the bright blade along its back edge
  form(coal, g, p => { p.moveTo(582, 544); p.lineTo(464, 612); p.lineTo(500, 700); p.lineTo(558, 700); p.quadraticCurveTo(524, 626, 582, 544); });
  form(trim, g, p => { p.moveTo(582, 544); p.lineTo(464, 612); p.lineTo(500, 700); p.lineTo(470, 700); p.lineTo(430, 604); p.lineTo(568, 530); });
  // head lamp: a thin corner shape lying back along the wing
  form(snow, g, p => { p.moveTo(956, 582); p.lineTo(1064, 636); p.lineTo(1082, 662); p.lineTo(1044, 664); p.lineTo(1036, 646); p.lineTo(962, 604); });

  if (!big) {
    // tail lamp, the low splitter under the beak, and the mirror
    sides(red, g, 150, 546, 222, 546, 206, 606, 150, 606);
    sides(coal, g, 1014, 676, 1090, 672, 1104, 692, 1090, 702, 1006, 702);
    mirror(g, 836, 549, body, 0.9);
  }
  if (fine) {
    // tail lip and sill
    sides(coal, g, 124, 508, 240, 514, 236, 534, 138, 536);
    flat(coal, g, 556, 682, 262, 18, 6);
  }
  arches(g, WHEELS.map(w => w[0]).slice(0, 1), WHEELS[0][1], WHEELS[0][2]);
  arches(g, WHEELS.map(w => w[0]).slice(1), WHEELS[1][1], WHEELS[1][2]);
  for (const [x, y, r] of WHEELS) alloy(g, x, y, r, big, fine, { hub: trim });
  layer(g);
}

export default maker('chevycorvette', 'Chevy Corvette', 'Three, two, one, zoom! The Corvette blasts off!', '#d9efff', draw,
  () => WHEELS.map(w => [...w]));
