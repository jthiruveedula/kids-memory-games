// Ferrari F40: a flat red wedge with a square hoop wing, coming down a mountain pass as the sun goes down.
import { maker, int, line, fill, flat, sides, form, layer, alloy, glass, doorline, mirror,
  red, deep, sun, snow, coal } from '../makers-kit.js';

// The back tyre is a little taller than the front one, and both stand on the road at y 730.
const REAR = 293, REAR_Y = 654, REAR_R = 76, FRONT = 844, FRONT_Y = 659, FRONT_R = 71;
// The engine cover runs in one straight line from the roof down to the foot of the wing.
const deck = x => 540 - (x - 205) * 0.197;
// The low sun, half hidden by the far ridge ahead of the nose.
const SX = 1010, SY = 470;
const CREAM = '#fff0c9', RIDGE = '#b9a0ea', PEAK = '#8a5fd0', SLOPE = '#6a55b4', TARMAC = '#f0e2d0',
  DUST = '#fff6e2', HAZE = '#f6c892', SHADE = '#cbb5d2', NEEDLE = '#2f7d5b', BOUGH = '#3f9a58', SMOKED = '#53639f', SCARLET = '#e5382f';

function draw(g, rng, big, fine) {
  const body = [SCARLET, red, SCARLET, deep][int(rng, 0, 3)], puff = int(rng, 0, 24);

  // ---- far away: sun rays, the sun and the ridges ----
  const ray = (ax, ay, bx, by) => sides(CREAM, g, SX, SY, ax, ay, bx, by);
  if (!big) ray(24, 60, 24, 200);
  ray(590, 24, 770, 24);
  ray(930, 24, 1060, 24);
  if (!big) ray(1176, 150, 1176, 300);
  fill(sun, g, SX, SY, 150);
  // birds heading home across the evening sky
  const bird = (x, y) => form(SLOPE, g, p => {
    p.moveTo(x - 78, y - 10); p.quadraticCurveTo(x - 40, y - 46, x, y - 6); p.quadraticCurveTo(x + 40, y - 46, x + 78, y - 10);
    p.quadraticCurveTo(x + 38, y - 14, x, y + 28); p.quadraticCurveTo(x - 38, y - 14, x - 78, y - 10);
  });
  if (!big) bird(500 + puff, 104);
  if (fine) bird(400, 186);
  form(RIDGE, g, p => {
    p.moveTo(300, 700); p.lineTo(300, 440); p.quadraticCurveTo(420, 445, 520, 540); p.lineTo(690, 540);
    p.quadraticCurveTo(760, 470, 880, 476); p.quadraticCurveTo(1000, 482, 1060, 462); p.quadraticCurveTo(1120, 440, 1176, 450); p.lineTo(1176, 700);
  });
  if (!big) form(SLOPE, g, p => { p.moveTo(880, 640); p.quadraticCurveTo(1020, 560, 1176, 530); p.lineTo(1176, 700); p.lineTo(880, 700); });
  // the mountain the road comes down
  form(PEAK, g, p => { p.moveTo(24, 700); p.lineTo(24, 200); p.quadraticCurveTo(200, 200, 330, 300); p.quadraticCurveTo(470, 360, 600, 540); p.lineTo(600, 700); });

  // ---- the road: from a far bend, round a hairpin, then wide under the car ----
  form(TARMAC, g, p => {
    if (big) p.moveTo(24, 640);
    else {
      p.moveTo(24, 452); p.quadraticCurveTo(250, 452, 396, 432); p.quadraticCurveTo(300, 400, 150, 376); p.lineTo(148, 362);
      p.quadraticCurveTo(310, 376, 425, 396); p.quadraticCurveTo(486, 410, 482, 446); p.quadraticCurveTo(478, 475, 440, 510); p.lineTo(440, 650);
    }
    p.lineTo(1176, 640); p.lineTo(1176, 876); p.lineTo(24, 876);
  });

  // ---- close by: a pine bough hanging into the corner ----
  if (big) sides(NEEDLE, g, 24, 24, 300, 24, 330, 110, 250, 100, 240, 190, 160, 150, 140, 250, 70, 200, 24, 280);
  else {
    if (fine) sides(NEEDLE, g, 24, 215, 150, 235, 215, 300, 160, 292, 150, 330, 100, 300, 70, 330, 24, 300);
    sides(BOUGH, g, 24, 110, 210, 135, 300, 215, 238, 205, 232, 250, 170, 215, 150, 262, 92, 222, 70, 262, 24, 232);
    sides(NEEDLE, g, 24, 24, 250, 24, 330, 100, 262, 92, 262, 140, 196, 108, 180, 160, 120, 120, 96, 165, 24, 130);
  }

  // ---- the long shadow the low sun throws, dust behind the back wheel, a stone post and the verge of the bend ----
  if (!big) {
    sides(SHADE, g, 240, 684, 1086, 684, 1086, 702, 1074, 736, 985, 780, 200, 780, 262, 734);
    form(DUST, g, p => {
      p.moveTo(262, 728); p.lineTo(236, 676); p.lineTo(120, 670); p.quadraticCurveTo(96, 606 - puff, 70, 630);
      p.quadraticCurveTo(52, 566 - puff, 24, 588); p.lineTo(24, 690); p.quadraticCurveTo(140, 716, 262, 729);
    });
    form(HAZE, g, p => { p.moveTo(262, 729); p.quadraticCurveTo(140, 716, 24, 690); p.lineTo(24, 752); p.quadraticCurveTo(150, 748, 262, 734); });
    flat(snow, g, 44, 786, 80, 90, 10);
    if (fine) flat(red, g, 44, 786, 80, 36, 10);
    const upper = t => [(1 - t) ** 2 * 1176 + 2 * t * (1 - t) * 940 + t * t * 770, (1 - t) ** 2 * 800 + 2 * t * (1 - t) * 814 + t * t * 862];
    const lower = t => [(1 - t) ** 2 * 1176 + 2 * t * (1 - t) * 950 + t * t * 800, (1 - t) ** 2 * 838 + 2 * t * (1 - t) * 850 + t * t * 876];
    if (fine) {
      // red and white kerb stones on the inside of the bend
      for (let i = 0; i < 4; i++) sides(i % 2 ? snow : red, g, ...upper(i / 4), ...upper((i + 1) / 4), ...lower((i + 1) / 4), ...lower(i / 4));
      form(SLOPE, g, p => { p.moveTo(1176, 838); p.quadraticCurveTo(950, 850, 800, 876); p.lineTo(1176, 876); });
    } else form(SLOPE, g, p => { p.moveTo(1176, 800); p.quadraticCurveTo(940, 814, 770, 876); p.lineTo(1176, 876); });
  }

  // ---- the car ----
  layer(g, 'body');
  // wing: a solid end plate, upright at the back and raked at the front, as high as the roof
  sides(body, g, 110, 560, 110, 477, 200, 477, 266, 540, 266, 560);
  if (!big) line(g, p => { p.moveTo(222, 499); p.lineTo(138, 499); });
  // body: upright tail, sloping engine cover, low roof, long flat bonnet and a blunt nose
  form(body, g, p => {
    p.moveTo(124, 698); p.lineTo(110, 668); p.lineTo(112, 548); p.lineTo(205, deck(205));
    p.lineTo(505, deck(505)); p.quadraticCurveTo(575, 470, 640, 480);
    p.lineTo(768, 546); p.quadraticCurveTo(905, 562, 1086, 606);
    p.quadraticCurveTo(1097, 610, 1095, 630); p.lineTo(1094, 668); p.lineTo(1100, 686); p.lineTo(1092, 698);
  });
  // side window
  glass(g, p => { p.moveTo(540, 545); p.lineTo(553, 496); p.quadraticCurveTo(595, 489, 632, 493); p.lineTo(738, 545); }, [], SMOKED);
  // slatted screen over the engine
  const slats = big ? 0 : fine ? 5 : 3, top = x => deck(x) + 10;
  glass(g, p => { p.moveTo(498, top(498)); p.lineTo(328, top(328)); p.lineTo(340, 558); p.lineTo(510, 546); }, [], SMOKED);
  for (let i = 1; i <= slats; i++) { const x = 498 - i * 170 / (slats + 1); line(g, p => { p.moveTo(x, top(x)); p.lineTo(x + 8, top(x) + 27); }); }
  if (!big) {
    // the dark line right round the middle, the door, and the air scoop in it
    line(g, p => { p.moveTo(110, 614); p.lineTo(1094, 614); });
    doorline(g, 538, 545, 698, 4, 6); doorline(g, 730, 545, 698, -6, -4);
    sides(coal, g, 560, 630, 560, 680, 708, 655);
    flat(snow, g, 986, 614, 104, 36, 6);
    line(g, p => { p.moveTo(1036, 614); p.lineTo(1036, 636); });
    mirror(g, 722, 586, body, 0.7);
  } else flat(snow, g, 958, 622, 126, 48, 8);
  if (fine) {
    // second scoop ahead of the back wheel, and the edge of the pop up lamp lid
    sides(coal, g, 392, 628, 392, 682, 514, 655);
    line(g, p => { p.moveTo(958, 584); p.lineTo(960, 598); p.lineTo(1034, 606); });
    // three slots behind the back wheel
    for (const x of [136, 156, 176]) line(g, p => { p.moveTo(x, 634); p.lineTo(x + 10, 676); });
  }
  for (const [x, y, r] of wheels()) {
    form(coal, g, p => p.arc(x, y, r * 1.12, Math.PI, 0));
    alloy(g, x, y, r, big, fine, { spokes: 5, hub: sun });
  }
  layer(g);
}

const wheels = () => [[REAR, REAR_Y, REAR_R], [FRONT, FRONT_Y, FRONT_R]];

export default maker('ferrariforty', 'Ferrari F40', 'Vroom! A low, fast racer with a great big wing!', '#f9934a', draw, wheels);
