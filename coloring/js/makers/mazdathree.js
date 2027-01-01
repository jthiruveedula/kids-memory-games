// Mazda3 hatchback: shark nose, a blade of side glass, a thick plain rear pillar and a round tail lamp.
// The last car out after the rain, under a giant moon and one street lamp.
import { int, TAU, fill, flat, form, sides, line, layer, star, ground, paint, maker, alloy, arches, glass, doorline, handle,
  sun, amber, red, deep, violet, cream, snow, grey, coal, night } from '../makers-kit.js';

// 2725 mm between the axles is 594 here, so the 651 mm tyre is 71 across its radius.
const WHEELS = [293, 887], AXLE = 649, TYRE = 71;
const indigo = '#5257b0', dusk = '#3f3d85', far = '#8a8fd0', beam = '#ffe9a6', pave = '#aaa6dc', wet = '#474b8f', kerb = '#8b86c8', mist = '#d3cff4', rubber = '#4a4b60';

// How far down a window may reach at x before the car would cut it in two.
const clear = x => x < 105 || x > 1095 ? 590 : x < 165 ? 480 : x < 262 ? 425 : x < 690 ? 395 : x < 800 ? 430 : 490;

// A tower with rows of windows. `from` is where its windows may start, when something stands in front of its left side.
function tower(g, rng, x, w, top, colour, big, fine, from = x) {
  flat(colour, g, x, top, w, 622 - top, 8);
  const s = big ? 66 : fine ? 44 : 50, tall = s * 1.15, gap = big ? 30 : 18, room = x + w - from;
  const cols = Math.max(1, Math.floor((room - gap) / (s + gap))), left = from + (room - cols * s - (cols - 1) * gap) / 2;
  for (let y = top + gap + 6; y + tall < 590; y += tall + gap + 4) for (let c = 0; c < cols; c++) {
    const a = left + c * (s + gap), lit = int(rng, 0, 3) > 0;
    if (y + tall < Math.min(clear(a), clear(a + s)) - 10) flat(lit ? amber : colour, g, a, y, s, tall, 8);
  }
}

// A dark wheel with ten thin spokes. The spokes are loose lines, so the rim stays one place.
function wheel(g, x, big) {
  if (big) return alloy(g, x, AXLE, TYRE, true, false, { rim: coal, hub: grey, tyre: rubber });
  layer(g, 'wheel');
  fill(rubber, g, x, AXLE, TYRE);
  fill(coal, g, x, AXLE, TYRE * 0.72);
  const w = g.lineWidth;
  g.lineWidth = w * 0.6;
  line(g, p => {
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * TAU, c = Math.cos(a), s = Math.sin(a);
      p.moveTo(x + c * TYRE * 0.3, AXLE + s * TYRE * 0.3); p.lineTo(x + c * TYRE * 0.6, AXLE + s * TYRE * 0.6);
    }
  });
  g.lineWidth = w;
  fill(grey, g, x, AXLE, TYRE * 0.19);
  layer(g);
}

function scene(g, rng, big, fine) {
  // one giant low moon
  fill(cream, g, 430, 272, 170);
  if (fine) { fill('#f2ddb0', g, 416, 166, 30); fill('#f2ddb0', g, 492, 184, 27); }
  // a long thin cloud drifting across it
  if (!big) flat(mist, g, 368, 224, 190, 36, 18);
  const stars = big ? [[760, 120]] : [[255, 110], [690, 128], [850, 226]];
  for (const [x, y] of stars) star(sun, g, x, y + int(rng, -8, 8), big ? 46 : fine ? 30 : 34);
  if (big) {
    tower(g, rng, 40, 290, 215, violet, big, fine);
    tower(g, rng, 540, 250, 240, indigo, big, fine);
  } else {
    // far away: small plain roofs in one piece
    sides(far, g, 24, 622, 24, 336, 350, 336, 350, 352, 410, 352, 410, 322, 480, 322, 480, 346, 700, 346, 700, 352, 905, 352, 905, 326, 1176, 326, 1176, 622);
    // the middle of town
    tower(g, rng, 700, 162, 310, violet, big, fine, 706);
    tower(g, rng, 150, 200, 200, violet, big, fine, 180);
    tower(g, rng, 540, 160, 215, indigo, big, fine);
    // close by, the corner shop runs up off the page
    flat(dusk, g, 24, 24, 146, 598, 8);
    flat(amber, g, 50, fine ? 84 : 130, 94, fine ? 104 : 130, 10);
    if (fine) flat(dusk, g, 50, 216, 94, 104, 10);
    sides(violet, g, 30, 358, 170, 358, 224, 410, 30, 410);
  }
  // the only light: a street lamp leaning in, and its wide beam
  form(beam, g, p => { p.moveTo(1010, 160); p.lineTo(1072, 160); p.lineTo(1176, 338); p.lineTo(1176, 622); p.lineTo(878, 622); });
  sides(coal, g, 1176, 44, 1176, 80, 1068, 142, 1052, 114);
  flat(coal, g, 984, 122, 112, 36, 16);
  fill(sun, g, 1040, 160, 34, 13);
  // pavement, then the wet road with the lights lying in it
  ground(pave, g, 614, 4);
  ground(wet, g, 706, 5);
  if (big) {
    fill(cream, g, 400, 806, 150, 30);
    fill(beam, g, 900, 806, 150, 30);
  } else {
    fill(amber, g, 215, 786, 112, 21);
    fill(cream, g, 468, 832, 122, 23);
    fill(amber, g, 690, 778, 110, 20);
    fill(beam, g, 985, 757, 104, 18);
    // the near kerb: the road swings away to the left
    form(kerb, g, p => { p.moveTo(1176, 792); p.quadraticCurveTo(900, 802, 624, 876); p.lineTo(1176, 876); });
  }
}

function draw(g, rng, big, fine) {
  const body = paint(rng, [red, deep]);
  scene(g, rng, big, fine);

  layer(g, 'body');
  // bulging tail, steep hatch under a little roof lip, long roof, long bonnet, nose leaning forward
  form(body, g, p => {
    p.moveTo(150, 684); p.quadraticCurveTo(120, 678, 117, 632); p.quadraticCurveTo(104, 590, 114, 556); p.quadraticCurveTo(124, 518, 160, 500);
    p.quadraticCurveTo(214, 468, 256, 437); p.lineTo(245, 429); p.quadraticCurveTo(254, 420, 276, 417);
    p.quadraticCurveTo(400, 403, 520, 407); p.quadraticCurveTo(606, 410, 660, 432); p.quadraticCurveTo(738, 462, 800, 500);
    p.quadraticCurveTo(960, 508, 1062, 536); p.quadraticCurveTo(1086, 542, 1091, 550);
    p.quadraticCurveTo(1092, 566, 1084, 590); p.quadraticCurveTo(1078, 640, 1068, 674); p.quadraticCurveTo(1064, 684, 1050, 684);
  });
  // side glass: a blade that narrows to a sharp tip, with plain metal behind it
  glass(g, p => {
    p.moveTo(776, 500); p.quadraticCurveTo(724, 462, 668, 439); p.quadraticCurveTo(628, 425, 560, 425); p.quadraticCurveTo(478, 428, 412, 471);
  }, big ? [] : [[595, 425, 595, 486]]);
  if (!big) {
    flat(coal, g, 372, 656, 436, 28, 10);
    doorline(g, 772, 500, 656, 10);
    doorline(g, 595, 486, 656, -4, 6);
    line(g, p => { p.moveTo(438, 474); p.quadraticCurveTo(448, 572, 388, 656); });
    // door mirror, in the body colour
    fill(body, g, 738, 516, 27, 15, -0.12);
    // one deep grille under the lamp
    form(coal, g, p => { p.moveTo(1038, 582); p.lineTo(1082, 580); p.quadraticCurveTo(1078, 624, 1072, 646); p.lineTo(1050, 646); p.quadraticCurveTo(1036, 620, 1038, 582); });
  }
  // slim head lamp, widest at the nose
  const lamp = big ? 1.3 : 1;
  form(snow, g, p => { p.moveTo(1086 - 96 * lamp, 560); p.quadraticCurveTo(1040, 548 - 6 * lamp, 1088, 552); p.lineTo(1084, 556 + 22 * lamp); p.quadraticCurveTo(1030, 560 + 18 * lamp, 1086 - 96 * lamp, 560); });
  // round tail lamp at the corner, with a thin blade running forward
  const rear = body === red ? deep : red;
  if (!big) form(rear, g, p => { p.moveTo(160, 527); p.lineTo(236, 534); p.lineTo(160, 551); });
  fill(rear, g, 153, 540, big ? 30 : 26);
  if (fine) {
    fill(sun, g, 153, 540, 12);
    handle(g, 462, 512, 0.95); handle(g, 632, 520, 0.95);
  }
  arches(g, WHEELS, AXLE, TYRE);
  for (const x of WHEELS) wheel(g, x, big);
  layer(g);
}

export default maker('mazdathree', 'Mazda3', 'The rain has stopped. Off we go!', night, draw, () => WHEELS.map(x => [x, AXLE, TYRE]));
