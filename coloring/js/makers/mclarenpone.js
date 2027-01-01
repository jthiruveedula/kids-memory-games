// McLaren P1: a low teardrop cabin, a deep scooped door and a pointed nose, racing a whale through a glass tunnel under the sea.
import { int, layer, line, dot, fill, flat, form, ground, maker, alloy, arches, glass,
  sun, amber, orange, red, blue, coal, grey } from '../makers-kit.js';

const sea = '#2fa7b6', beam = '#b4ece4', rib = '#3b4f9c', belly = '#e3f4ff', floor = '#8795b8', pool = '#dff7f0', tangerine = '#ff7b3d', lamp = '#fff3b8', kerb = '#5f6c96';
// true to the car: the back tyres are a little bigger than the front ones
const BACK = [302, 651, 73], FRONT = [860, 656, 68];

// A slanted band of light from the surface, its top left corner at x. It ends behind the car.
const shaft = (g, x) => form(beam, g, p => { p.moveTo(x, 24); p.lineTo(x + 110, 24); p.lineTo(x - 67, 676); p.lineTo(x - 177, 676); });

// One small fish of the far shoal, nose to the left, all one place.
function fish(g, x, y, s) {
  form(sun, g, p => {
    p.moveTo(x - 36 * s, y); p.quadraticCurveTo(x - 10 * s, y - 28 * s, x + 26 * s, y - 4 * s); p.lineTo(x + 48 * s, y - 20 * s);
    p.lineTo(x + 48 * s, y + 20 * s); p.lineTo(x + 26 * s, y + 4 * s); p.quadraticCurveTo(x - 10 * s, y + 28 * s, x - 36 * s, y);
  });
  dot(g, x - 18 * s, y - 3 * s, 3.5 * s);
}

// The great whale gliding over the tunnel, nose to the right.
function whale(g, big) {
  const back = p => { p.moveTo(836, 300); p.bezierCurveTo(826, 210, 680, 158, 540, 160); p.bezierCurveTo(420, 162, 310, 222, 232, 258); p.lineTo(236, 284); };
  // tail: the lower tip slips behind the near rib
  form(blue, g, p => {
    p.moveTo(244, 262); p.bezierCurveTo(200, 250, 160, 218, 124, 196); p.quadraticCurveTo(148, 250, 180, 274);
    p.quadraticCurveTo(120, 300, 50, 372); p.bezierCurveTo(130, 356, 200, 320, 246, 284);
  });
  form(belly, g, p => { back(p); p.bezierCurveTo(330, 340, 450, 392, 590, 390); p.bezierCurveTo(710, 388, 826, 366, 836, 300); });
  form(blue, g, p => { back(p); p.bezierCurveTo(400, 350, 680, 350, 836, 300); });
  dot(g, 768, 282, 8);
  if (!big) form(blue, g, p => { p.moveTo(756, 334); p.quadraticCurveTo(716, 416, 628, 438); p.quadraticCurveTo(664, 386, 700, 346); });
}

function draw(g, rng, big, fine) {
  const body = [orange, tangerine, amber, orange][int(rng, 0, 3)];

  // far: light from the surface, and a shoal swimming up one band of it
  if (!big) {
    for (const x of fine ? [410, 590] : [590]) shaft(g, x);
    // the widest band pours in beside the second rib, its left edge tucked behind it
    form(beam, g, p => { p.moveTo(1017, 24); p.lineTo(1176, 24); p.lineTo(1176, 112); p.lineTo(1023, 676); p.lineTo(899, 676); p.quadraticCurveTo(899, 250, 1017, 24); });
    const shoal = [[1110, 150], [1066, 216], [1040, 286], [1026, 360], [1018, 434]];
    for (const [x, y] of fine ? shoal : [shoal[0], shoal[2], shoal[4]]) fish(g, x, y, fine ? 1 : 1.15);
  }
  // middle: the whale, then the tunnel ribs bending away to the right
  whale(g, big);
  if (!big) {
    form(rib, g, p => { p.moveTo(872, 724); p.quadraticCurveTo(872, 250, 990, 24); p.lineTo(1044, 24); p.quadraticCurveTo(926, 250, 926, 724); });
    form(rib, g, p => { p.moveTo(1124, 724); p.quadraticCurveTo(1124, 520, 1176, 390); p.lineTo(1176, 724); });
  }
  // the tunnel floor, with pools of light where the bands land
  ground(floor, g, 724, 6);
  if (!big) {
    for (const [x, w] of fine ? [[250, 70], [440, 84], [940, 84]] : [[440, 84], [940, 84]]) fill(pool, g, x, 784, w, 24);
    // the dark kerb nearest to us, sweeping along the bottom
    form(kerb, g, p => { p.moveTo(24, 850); p.quadraticCurveTo(640, 836, 1176, 822); p.lineTo(1176, 876); p.lineTo(24, 876); });
  }
  // near: one thick rib crops the corner
  form(rib, g, p => { p.moveTo(24, 24); p.lineTo(330, 24); p.quadraticCurveTo(84, 24, 84, 400); p.lineTo(84, 876); p.lineTo(24, 876); });

  layer(g, 'body');
  if (!big) {
    // the raised wing at the very tail, and the air scoop on the roof
    form(body, g, p => {
      p.moveTo(100, 504); p.quadraticCurveTo(180, 494, 250, 508); p.quadraticCurveTo(276, 516, 282, 548); p.lineTo(250, 548);
      p.quadraticCurveTo(250, 528, 232, 526); p.quadraticCurveTo(170, 516, 104, 526); p.quadraticCurveTo(92, 515, 100, 504);
    });
    form(coal, g, p => { p.moveTo(486, 500); p.quadraticCurveTo(540, 458, 612, 456); p.quadraticCurveTo(634, 458, 642, 482); });
  }
  // one smooth shape: low tail, roof falling in one line, screen down to the front wheel, pointed nose
  form(body, g, p => {
    p.moveTo(176, 698); p.quadraticCurveTo(140, 690, 134, 640); p.quadraticCurveTo(124, 590, 146, 556);
    p.bezierCurveTo(250, 540, 360, 528, 450, 506); p.bezierCurveTo(520, 488, 580, 476, 640, 476);
    p.bezierCurveTo(720, 476, 790, 512, 852, 548); p.bezierCurveTo(940, 548, 1020, 600, 1074, 646);
    p.quadraticCurveTo(1094, 662, 1086, 680); p.lineTo(1070, 698);
  });
  // teardrop window set well forward, split into door glass and a small back window
  glass(g, p => { p.moveTo(826, 548); p.bezierCurveTo(780, 514, 718, 490, 642, 490); p.bezierCurveTo(580, 490, 520, 500, 440, 524); p.quadraticCurveTo(640, 566, 826, 548); },
    big ? [] : [[590, 491, 545, 543]]);
  // the door scoop: shallow by the front wheel, deep in front of the back wheel
  form(coal, g, p => {
    p.moveTo(796, 610); p.bezierCurveTo(660, 596, 520, 566, 392, 554); p.quadraticCurveTo(372, 590, 380, 626);
    p.lineTo(380, 678); p.lineTo(470, 678); p.bezierCurveTo(570, 668, 680, 644, 794, 628);
  });
  // hooked lamp: round at the front, its tail curling up and back
  form(lamp, g, p => {
    p.moveTo(962, 592); p.bezierCurveTo(1000, 602, 1034, 624, 1060, 648); p.quadraticCurveTo(1070, 670, 1042, 670);
    p.quadraticCurveTo(1006, 668, 1004, 642); p.quadraticCurveTo(1000, 616, 962, 592);
  });
  if (!big) {
    // sill floor, thin front splitter and the slim lamp that follows the tail edge
    flat(coal, g, 378, 678, 412, 22, 3);
    flat(coal, g, 944, 684, 146, 18, 6);
    form(red, g, p => { p.moveTo(134, 640); p.quadraticCurveTo(124, 590, 146, 556); p.lineTo(174, 553); p.quadraticCurveTo(152, 594, 162, 640); });
  }
  if (fine) {
    // door edges, and the dark diffuser under the tail
    line(g, p => { p.moveTo(545, 543); p.lineTo(520, 571); });
    line(g, p => { p.moveTo(814, 550); p.quadraticCurveTo(800, 576, 802, 604); });
    form(coal, g, p => { p.moveTo(176, 698); p.quadraticCurveTo(140, 690, 134, 640); p.lineTo(162, 640); p.lineTo(218, 662); p.lineTo(218, 698); });
  }
  for (const [x, y, r] of [BACK, FRONT]) { arches(g, [x], y, r); alloy(g, x, y, r, big, fine, { spokes: 5, rim: grey, hub: sun }); }
  layer(g);
}

export default maker('mclarenpone', 'McLaren P1', 'Race the great whale through the tunnel under the sea!', sea, draw, () => [BACK, FRONT]);
