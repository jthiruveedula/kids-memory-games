// Mazda CX-5: a family SUV with a long level bonnet, a falling roof and dark trim round its wheels,
// on the school run down an autumn street, late in the day.
import { maker, TAU, int, fill, flat, sides, form, line, layer, leaf, face, paint,
  alloy, glass, doorline, handle, mirror,
  sun, deep, pale, teal, cream, sand, snow, blush, wood } from '../makers-kit.js';

// Wheel places, from the real car: the wheelbase is 59% of the length and the tyre 16% of it.
const REAR = 344, FRONT = 910, AXLE = 668, R = 76, ARCH = 100;
// The low sun, and everything its rays fan out from.
const SX = 1075, SY = 462;

// Autumn colours: amber light, rust and gold leaves, a teal-grey road.
const dusk = '#ffe7b8', ray = '#ffbf3f', glow = '#ff8a3c', far = '#b9683f', field = '#ecc45c', verge = '#d79f3e',
  tar = '#7d9ea3', bark = '#7b4b33', rust = '#c9482f', pumpkin = '#f0912b', gold = '#f3bd35', tile = '#b5452f',
  wine = '#a83246', ink = '#3d63ad', trim = '#5b5e72', rubber = '#3f4150', shade = '#587a80';

// A broad band of light from the sun, `a` to `b` degrees up from the left. With no length it runs to the paper's edge.
function beam(g, a, b, long) {
  const rad = d => Math.PI + d * Math.PI / 180;
  const end = d => {
    const c = Math.cos(rad(d)), s = Math.sin(rad(d));
    let t = (30 - SY) / s;
    if (SX + c * t > 1170) t = (1170 - SX) / c;
    return [SX + c * t, SY + s * t];
  };
  form(ray, g, p => {
    p.moveTo(SX, SY);
    if (long) return p.arc(SX, SY, long, rad(a), rad(b));
    const [ax, ay] = end(a), [bx, by] = end(b);
    p.lineTo(ax, ay);
    if (ay < 31 && by > 31) p.lineTo(1170, 30);
    p.lineTo(bx, by);
  });
}

// A clump of leaves on the tree: a ring of round bumps.
function clump(colour, g, x, y, rx, ry, n = 8) {
  form(colour, g, p => {
    p.moveTo(x + rx, y);
    for (let i = 1; i <= n; i++) {
      const m = (i - 0.5) / n * TAU, a = i / n * TAU;
      p.quadraticCurveTo(x + Math.cos(m) * rx * 1.3, y + Math.sin(m) * ry * 1.3, x + Math.cos(a) * rx, y + Math.sin(a) * ry);
    }
  });
}

function draw(g, rng, big, fine) {
  const body = paint(rng, [deep, deep, wine, ink]);
  const sway = int(rng, -2, 2) / 10;

  // ---- far away: the low sun, its rays, and the school on the hill ----
  if (!big) beam(g, 30, 42, 560);
  beam(g, 52, 64); beam(g, 74, 86);
  if (!big) beam(g, 96, 108);
  fill(glow, g, SX, SY, 85);
  form(far, g, p => {
    p.moveTo(850, 526); p.quadraticCurveTo(930, 470, 1010, 468); p.quadraticCurveTo(1100, 462, 1172, 484);
    p.lineTo(1172, 600); p.lineTo(850, 600);
  });
  if (!big) {
    line(g, p => { p.moveTo(932, 386); p.lineTo(932, 350); });
    sides(teal, g, 932, 350, 970, 361, 932, 372);                     // a plain flag
    flat(cream, g, 890, 428, 84, 54, 4);
    sides(tile, g, 878, 428, 932, 384, 986, 428);
  }
  // the big page has one field fewer: the hill runs down to the road there
  if (big) sides(far, g, 1000, 520, 1172, 520, 1172, 720, 1000, 720);
  sides(field, g, 28, 560, big ? 1000 : 1172, 560, big ? 1000 : 1172, 720, 28, 720);

  // ---- the middle: houses stepping away behind the tail ----
  if (!big) {
    if (fine) {
      flat(sand, g, 424, 346, 166, 214, 4);
      sides(teal, g, 406, 346, 507, 284, 608, 346);
    }
    flat(cream, g, 190, 322, 210, 238, 4);
    sides(tile, g, 170, 322, 295, 246, 420, 322);
  }

  // ---- the road sweeps in from the left and widens out of the picture, bottom right ----
  sides(verge, g, 28, 760, 700, 760, 700, 872, 28, 872);
  form(tar, g, p => {
    p.moveTo(28, 652); p.quadraticCurveTo(600, 650, 1172, 690);
    p.lineTo(1172, 872); p.lineTo(640, 872);
    p.quadraticCurveTo(420, 790, 28, 790);
  });
  if (!big) {
    fill(shade, g, 630, 726, 456, 44);                                // the car's shadow, under it
    if (fine) sides(snow, g, 560, 800, 700, 806, 704, 832, 560, 824);
    sides(snow, g, 850, 814, 1040, 826, 1046, 860, 852, 846);
  }

  // ---- close by: a big tree leaning in from the corner ----
  form(bark, g, p => {
    p.moveTo(28, 872); p.lineTo(28, 28); p.lineTo(122, 28);
    p.lineTo(120, 78);
    p.quadraticCurveTo(310, 30, 524, 112);                            // the bough arches over the street
    p.quadraticCurveTo(300, 112, 116, 236);
    p.quadraticCurveTo(100, 420, 100, 700);
    p.quadraticCurveTo(104, 820, 168, 872);                           // roots, below the wheels
  });
  if (big) clump(rust, g, 335, 98, 205, 52, 9);
  else {
    clump(rust, g, 215, 94, 150, 50, 9);
    if (fine) clump(gold, g, 318, 176, 92, 38, 7);
    clump(pumpkin, g, 446, 104, 100, 52, 8);
  }
  // leaves blowing right to left across the sky
  leaf(pumpkin, g, 640, 260, big ? 124 : 100, 0.9 + sway);
  leaf(gold, g, 850, 410, big ? 116 : 96, -0.7 - sway);
  if (!big) leaf(rust, g, 760, 150, 92, 2.2 + sway);
  if (fine) leaf(gold, g, 990, 250, 88, -1.0 + sway);
  // and two that have landed on the near verge, clear of both wheels
  if (fine) { leaf(rust, g, 186, 836, 84, 1.42); leaf(pumpkin, g, 338, 848, 70, 1.62); }

  // ---- the car, nose to the right ----
  layer(g, 'body');
  form(body, g, p => {
    p.moveTo(178, 700); p.lineTo(154, 676); p.lineTo(152, 610);
    p.quadraticCurveTo(150, 566, 156, 548);            // tail
    p.lineTo(176, 500);
    p.lineTo(246, 420);                                // raked back window
    p.lineTo(224, 412); p.lineTo(230, 404);            // small roof lip
    p.quadraticCurveTo(400, 388, 560, 390);            // roof, highest where the two doors meet
    p.quadraticCurveTo(636, 392, 682, 408);
    p.lineTo(792, 514);                                // windscreen
    p.quadraticCurveTo(940, 512, 1050, 530);           // long level bonnet
    p.quadraticCurveTo(1098, 536, 1110, 566);          // blunt nose, leaning forward
    p.lineTo(1106, 648); p.lineTo(1104, 676); p.lineTo(1080, 700);
  });
  // dark trim: along the sill, round both wheels and under both bumpers, all one place
  form(trim, g, p => {
    p.moveTo(178, 700); p.lineTo(154, 676); p.lineTo(153, 648); p.lineTo(246, 648);
    p.arc(REAR, AXLE, ARCH, Math.PI + 0.2, TAU);
    p.lineTo(450, 674); p.lineTo(804, 674);
    p.arc(FRONT, AXLE, ARCH, Math.PI, TAU - 0.2);
    p.lineTo(1106, 648); p.lineTo(1104, 676); p.lineTo(1080, 700);
  });

  // side windows: the lower edge climbs to the tail and the last pane ends in a point
  const panes = big ? [[548, 402, 544, 503]] : [[548, 402, 544, 503], [378, 409, 372, 491]];
  glass(g, p => {
    p.moveTo(770, 517); p.lineTo(672, 422);
    p.quadraticCurveTo(606, 404, 540, 404);
    p.quadraticCurveTo(420, 402, 340, 420);
    p.quadraticCurveTo(300, 430, 276, 452);
    p.quadraticCurveTo(296, 480, 340, 486);
  }, panes);

  // lamps: a thin pointed one along the bonnet edge, a slim red one round the tail corner
  form(snow, g, p => {
    if (big) {                                         // thicker lines need a fuller lamp
      p.moveTo(956, 534); p.quadraticCurveTo(1060, 528, 1106, 560);
      p.quadraticCurveTo(1094, 604, 1036, 590); p.quadraticCurveTo(986, 570, 956, 534);
    } else {
      p.moveTo(985, 538); p.quadraticCurveTo(1060, 536, 1104, 562);
      p.quadraticCurveTo(1092, 588, 1052, 576); p.quadraticCurveTo(1010, 562, 985, 538);
    }
  });
  form(tile, g, p => {
    p.moveTo(173, 508);
    if (big) { p.lineTo(296, 512); p.quadraticCurveTo(226, 576, 154, 562); }
    else { p.lineTo(278, 514); p.quadraticCurveTo(222, 554, 156, 550); }
  });

  if (!big) {
    // people on the way to school
    face(g, 652, 468, 32, wood); face(g, 456, 456, 30, blush);
    // doors
    doorline(g, 766, 516, 674, 26, 6);
    doorline(g, 544, 502, 674, 2, 5);
    line(g, p => { p.moveTo(372, 490); p.quadraticCurveTo(376, 560, 430, 618); });
    mirror(g, 734, 516, body);
    handle(g, 562, 528); handle(g, 390, 524);
    // one crease from the front wheel back to the rear door, left open at each door edge
    line(g, p => { p.moveTo(892, 552); p.lineTo(812, 555); });
    line(g, p => { p.moveTo(768, 557); p.lineTo(566, 566); });
    line(g, p => { p.moveTo(524, 568); p.lineTo(462, 572); });
    // grille at the nose
    sides(trim, g, 1062, 596, 1109, 586, 1106, 648, 1070, 648);
  }
  if (fine) fill(sun, g, 1066, 674, 13);               // fog lamp
  for (const x of [REAR, FRONT]) alloy(g, x, AXLE, R, big, fine, { spokes: 5, tyre: rubber });
  layer(g);
}

export default maker('mazdacxfive', 'Mazda CX-5', 'Seat belts on! The Mazda CX-5 is off to school.', dusk, draw,
  () => [[REAR, AXLE, R], [FRONT, AXLE, R]]);
