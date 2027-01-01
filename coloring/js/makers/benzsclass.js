// Mercedes S-Class: a long, stately saloon arriving at a grand hotel by night, light pouring from the open door.
import {
  int, line, fill, flat, sides, form, star, layer, face, paint,
  sun, pale, sand, cream, snow, grey, coal,
  maker, alloys, glass, doorline,
} from '../makers-kit.js';

const AXLES = [330, 930], WY = 648, WR = 74;
// A night palette: navy sky, gold light, carpet red, cream stone.
const DUSK = '#3f4c94', CITY = '#2b3468', FAR = '#6877c0', STONE = '#a9b1dc', GLOW = '#ffe88c', CARPET = '#d8343f';
const ROYAL = '#3d5cb4', GRAPHITE = '#5d627e';

// An opening with a round top, standing on y.
const arched = (colour, g, x, y, w, h) => form(colour, g, p => {
  p.moveTo(x, y); p.lineTo(x, y - h + w / 2); p.arc(x + w / 2, y - h + w / 2, w / 2, Math.PI, 0); p.lineTo(x + w, y);
});
// A golden post for the velvet rope, low in the near ground.
function post(g, x) {
  flat(sun, g, x - 12, 788, 24, 62, 5);
  flat(sun, g, x - 28, 846, 56, 20, 8);
  fill(sun, g, x, 772, 20);
}

// Far away: two searchlights over the roofs of the town, and the far side of the square.
function town(g, rng, fine) {
  const lean = int(rng, -12, 12);
  sides(GLOW, g, 225, 450, 90 + lean, 24, 190 + lean, 24);
  sides(GLOW, g, 255, 450, 320 + lean, 24, 420 + lean, 24);
  star(sun, g, 262 + lean, 112, 24);
  if (fine) { star(sun, g, 66, 236, 20); star(sun, g, 412, 268, 20); }
  const blocks = fine ? [[24, 100, 410], [100, 180, 365], [180, 310, 335], [310, 390, 390], [390, 470, 360]]
    : [[24, 180, 395], [180, 310, 335], [310, 470, 375]];
  for (const [a, b, top] of blocks) sides(CITY, g, a, top, b, top, b, 474, a, 474);
  sides(FAR, g, 24, 470, 476, 470, 476, 640, 24, 640);
}

// The hotel front fills the right of the picture and runs off the top.
function hotel(g, big, fine) {
  flat(cream, g, 470, 24, 706, 690, 4);
  if (fine) flat(sand, g, 456, 96, 350, 30, 8);
  // lit windows either side of the door
  arched(GLOW, g, 520, 400, 120, 150);
  arched(GLOW, g, 985, 420, 110, 170);
  if (fine) for (const x of [580, 1040]) line(g, p => { p.moveTo(x, 252); p.lineTo(x, x < 800 ? 400 : 420); });
  // the open door is the one light: a glow round it on the wall
  if (!big) arched(GLOW, g, 690, 700, 260, 445);
  arched(sun, g, 735, 700, 170, 400);
  if (!big) {
    // the doorman waits in the doorway, cap peak turned to the back door
    form(CARPET, g, p => {
      p.moveTo(778, 560); p.lineTo(778, 488); p.quadraticCurveTo(778, 466, 800, 466); p.lineTo(840, 466);
      p.quadraticCurveTo(862, 466, 862, 488); p.lineTo(862, 560);
    });
    if (fine) { fill(sun, g, 820, 486, 7); fill(sun, g, 820, 508, 7); }
    sides(coal, g, 776, 412, 800, 400, 800, 414);
    flat(CARPET, g, 792, 390, 56, 24, 8);
    face(g, 820, 438, 30);
  }
}

// Near: the entrance canopy hangs from the top corner on one column.
function canopy(g, rng, big, fine) {
  if (big) return sides(CARPET, g, 700, 24, 1176, 24, 1176, 210, 760, 152);
  flat(sand, g, 1132, 190, 44, 686, 4);
  if (fine) { flat(sand, g, 1116, 204, 60, 58, 6); flat(sand, g, 1112, 826, 64, 50, 6); }
  sides(CARPET, g, 700, 24, 1176, 24, 1176, 172, 752, 120);
  if (fine) for (const [a, b] of [[858, 893], [1017, 1034]]) line(g, p => { p.moveTo(a, 24); p.lineTo(b, 120 + (b - 752) * 52 / 424); });
  // the hanging edge, in scallops
  form(paint(rng, [sun, cream]), g, p => {
    p.moveTo(752, 120); p.lineTo(1176, 172); p.lineTo(1176, 208);
    for (let i = 1; i <= 5; i++) {
      const x = 1176 - 416 * i / 5, y = 208 - 52 * i / 5;
      p.quadraticCurveTo(x + 41.6, y + 5.2 + 22, x, y);
    }
  });
}

function draw(g, rng, big, fine) {
  const body = paint(rng, [ROYAL, GRAPHITE, ROYAL, grey]);
  if (!big) town(g, rng, fine);
  hotel(g, big, fine);
  // the pavement, then the light from the door fanning out over it
  sides(STONE, g, 24, 610, 478, 610, 478, 690, 1176, 690, 1176, 876, 24, 876);
  const from = [750, 800, 850, 930], to = [670, 807, 943, 1080];
  if (big) sides(sun, g, from[0], 690, from[3], 690, to[3], 876, to[0], 876);
  else for (let i = 0; i < 3; i++) sides(i === 1 ? GLOW : sun, g, from[i], 690, from[i + 1], 690, to[i + 1], 876, to[i], 876);
  // the red carpet sweeps in from the near corner to the back door
  form(CARPET, g, p => {
    p.moveTo(24, 876); p.lineTo(24, 790); p.quadraticCurveTo(250, 722, 380, 686); p.lineTo(540, 686);
    p.quadraticCurveTo(470, 800, 330, 876);
  });
  star(sun, g, 172, 826, big ? 46 : 44);
  if (fine) star(sun, g, 338, 772, 22);
  if (!big) {
    line(g, p => { p.moveTo(543, 778); p.quadraticCurveTo(577, 812, 612, 778); });
    post(g, 525); post(g, 630);
  }
  canopy(g, rng, big, fine);

  layer(g, 'body');
  // one long shape: drooping boot, arched roof, level bonnet and an upright nose
  form(body, g, p => {
    p.moveTo(126, 692); p.quadraticCurveTo(100, 692, 98, 664); p.lineTo(98, 576); p.quadraticCurveTo(98, 550, 124, 547);
    p.quadraticCurveTo(178, 534, 226, 528); p.bezierCurveTo(262, 500, 318, 430, 440, 426);
    p.bezierCurveTo(520, 422, 584, 424, 632, 432); p.bezierCurveTo(700, 448, 752, 488, 802, 524);
    p.quadraticCurveTo(950, 526, 1068, 543); p.quadraticCurveTo(1084, 546, 1088, 560); p.lineTo(1099, 596);
    p.lineTo(1101, 662); p.quadraticCurveTo(1102, 692, 1074, 692);
  });
  // six side windows: straight sill, steep rear edge, slim pillars
  const pillars = [[570, 446, 570, 528]];
  if (fine) pillars.push([360, 460, 360, 528]);
  glass(g, p => {
    p.moveTo(286, 528); p.lineTo(320, 486); p.quadraticCurveTo(327, 474, 344, 468);
    p.bezierCurveTo(380, 452, 410, 449, 450, 448); p.bezierCurveTo(520, 445, 580, 447, 622, 455);
    p.bezierCurveTo(676, 466, 722, 494, 770, 528);
  }, pillars);
  if (!big) {
    // the long back door curls round the wheel
    line(g, p => { p.moveTo(360, 528); p.quadraticCurveTo(358, 580, 404, 612); });
    doorline(g, 570, 528, 692, 0, 6);
    doorline(g, 770, 528, 692, 14, 4);
    // one shoulder crease, broken at each door edge so every door stays one place
    if (fine) for (const [a, b] of [[384, 548], [592, 748], [796, 880]]) line(g, p => { p.moveTo(a, 552 + a / 200); p.lineTo(b, 552 + b / 200); });
    for (const x of [392, 602]) flat(snow, g, x, 566, 44, 12, 6);
    flat(body, g, 740, 518, 46, 22, 10);
  }
  // slim lamps: a wedge at the front, a long blade at the back
  if (big) {
    form(snow, g, p => { p.moveTo(994, 562); p.lineTo(1078, 550); p.lineTo(1094, 598); p.quadraticCurveTo(1046, 616, 994, 562); });
    form(CARPET, g, p => { p.moveTo(98, 556); p.lineTo(246, 562); p.quadraticCurveTo(176, 612, 98, 604); });
  } else {
    form(snow, g, p => { p.moveTo(1018, 565); p.lineTo(1080, 554); p.lineTo(1091, 580); p.quadraticCurveTo(1046, 588, 1018, 565); });
    form(CARPET, g, p => { p.moveTo(98, 558); p.lineTo(228, 562); p.quadraticCurveTo(165, 604, 98, 596); });
  }
  if (fine) { flat(coal, g, 1038, 644, 50, 22, 8); flat(snow, g, 440, 674, 380, 18, 8); }
  alloys(g, AXLES, WY, WR, big, fine, { spokes: fine ? 10 : 7, hub: grey });
  layer(g);
}

export default maker('benzsclass', 'Mercedes S-Class', 'A grand car glides up to the red carpet!', DUSK, draw,
  () => AXLES.map(x => [x, WY, WR]));
