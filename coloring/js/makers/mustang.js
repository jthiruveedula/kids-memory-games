// Ford Mustang: the 1967 fastback with its long bonnet, short kicked-up tail and side scoop,
// racing wild horses across the open prairie toward a low sun.
import { int, line, dot, fill, flat, form, sides, ground, scaled, face, maker,
  glass, doorline, handle, headlamp, layer,
  sun, amber, red, deep, navy, green, forest, brown, wood, sand, cream, snow, grey, coal, sky } from '../makers-kit.js';

const WY = 656, WR = 72, WX = [332, 915];
const SILL = 686, HORIZON = 470;
const ochre = '#dcae52';
// Coat and mane colours that go together.
const COATS = [[brown, coal], [wood, brown], [cream, wood], [grey, coal]];

// A horse at full gallop, facing right, with its feet on the line y. About 430 wide and 310 tall at k = 1.
// A small far horse leaves out the two tucked legs, so that every place stays big enough.
function horse(g, x, y, k, coat, hair, tucked = true) {
  scaled(g, x, y, k, () => {
    // tail streaming out behind
    form(hair, g, p => { p.moveTo(-92, -198); p.bezierCurveTo(-160, -232, -215, -192, -224, -112); p.quadraticCurveTo(-176, -160, -98, -148); });
    if (tucked) {
      // far legs folded up under the belly
      form(coat, g, p => { p.moveTo(-44, -124); p.lineTo(0, -124); p.lineTo(16, -92); p.lineTo(-22, -62); p.lineTo(-44, -82); p.lineTo(-24, -100); });
      form(coat, g, p => { p.moveTo(10, -124); p.lineTo(54, -124); p.lineTo(74, -96); p.lineTo(100, -74); p.lineTo(82, -56); p.lineTo(34, -90); });
    }
    // near legs stretched out front and back
    form(coat, g, p => { p.moveTo(-100, -158); p.lineTo(-50, -128); p.lineTo(-104, -78); p.lineTo(-150, -22); p.lineTo(-184, -40); p.lineTo(-146, -92); });
    form(coat, g, p => { p.moveTo(44, -130); p.lineTo(92, -158); p.lineTo(150, -96); p.lineTo(176, -34); p.lineTo(140, -22); p.lineTo(114, -76); });
    // neck, ear and head in one piece
    form(coat, g, p => {
      p.moveTo(24, -200); p.quadraticCurveTo(70, -250, 104, -288); p.lineTo(114, -330); p.lineTo(138, -290);
      p.quadraticCurveTo(184, -264, 202, -232); p.quadraticCurveTo(210, -202, 178, -198);
      p.quadraticCurveTo(156, -208, 146, -218); p.quadraticCurveTo(130, -168, 96, -130);
    });
    fill(coat, g, 0, -165, 110, 62);
    // mane flying back from the neck
    form(hair, g, p => { p.moveTo(108, -294); p.bezierCurveTo(64, -312, 14, -280, 2, -214); p.lineTo(36, -204); p.quadraticCurveTo(68, -248, 108, -294); });
    dot(g, 152, -254, 7);
    line(g, p => p.arc(180, -224, 16, 0.5, 1.9));
  });
}

// One broad ray of light from the point x, y: narrow by the sun, wide at its far end.
function ray(g, x, y, turn, from, to, thin, wide) {
  const c = Math.cos(turn), s = Math.sin(turn);
  sides(cream, g, x + c * from + s * thin, y + s * from - c * thin, x + c * to + s * wide, y + s * to - c * wide,
    x + c * to - s * wide, y + s * to + c * wide, x + c * from - s * thin, y + s * from + c * thin);
}

// An old tyre with a tall side wall, a small bright rim and five openings.
function wheel(g, x, big) {
  layer(g, 'wheel');
  fill(coal, g, x, WY, WR);
  fill(grey, g, x, WY, WR * (big ? 0.6 : 0.64));
  if (!big) for (let i = 0; i < 5; i++) {
    const a = (i + 0.5) / 5 * Math.PI * 2 - Math.PI / 2, wide = 0.46, thin = 0.26;
    form(coal, g, p => { p.arc(x, WY, WR * 0.57, a - wide, a + wide); p.arc(x, WY, WR * 0.28, a + thin, a - thin, true); });
  }
  fill(sun, g, x, WY, big ? 20 : 14.5);
  layer(g);
}

// One big leaf growing from x, y.
function blade(g, x, y, long, turn) {
  const c = Math.cos(turn) * long, s = Math.sin(turn) * long;
  form(forest, g, p => {
    p.moveTo(x, y); p.quadraticCurveTo(x + c * 0.45 + s * 0.42, y + s * 0.45 - c * 0.42, x + c, y + s);
    p.quadraticCurveTo(x + c * 0.45 - s * 0.42, y + s * 0.45 + c * 0.42, x, y);
  });
}

// Split rails across the near edge of the page. They run a little downhill and stay below the wheels.
function fence(g, posts, rails) {
  const top = x => 756 + (x - 24) / 72;
  for (const drop of rails) sides(wood, g, 24, top(24) + drop, 1176, top(1176) + drop, 1176, top(1176) + drop + 24, 24, top(24) + drop + 24);
  for (const x of posts) flat(brown, g, x, top(x) - 16, 48, 876 - top(x) + 16, 6);
}

function draw(g, rng, big, fine) {
  const body = [forest, navy, deep][int(rng, 0, 2)];
  const first = int(rng, 0, 3), [coat, hair] = COATS[first], [coat2, hair2] = COATS[(first + 1 + int(rng, 0, 2)) % 4];

  // the low sun ahead of the car, with its rays fanning up into the sky
  const SX = 1114, SY = 436;
  ray(g, SX, SY, -2.03, 122, 330, 11, 36);
  ray(g, SX, SY, -1.72, 122, 318, 11, 36);
  if (!big) ray(g, SX, SY, -1.42, 122, 232, 11, 26);
  fill(sun, g, SX, SY, 84);
  if (fine) fill(amber, g, SX, SY, 52);

  // a towering cloud far away
  form(cream, g, p => {
    p.moveTo(290, 480); p.bezierCurveTo(255, 470, 262, 412, 300, 405); p.bezierCurveTo(275, 350, 330, 318, 368, 338);
    p.bezierCurveTo(350, 270, 400, 225, 445, 248); p.bezierCurveTo(440, 170, 520, 120, 560, 170);
    p.bezierCurveTo(610, 150, 660, 215, 622, 262); p.bezierCurveTo(662, 275, 656, 345, 618, 356);
    p.bezierCurveTo(650, 372, 648, 436, 618, 452); p.lineTo(618, 480);
  });
  if (fine) form(snow, g, p => {
    p.moveTo(330, 480); p.bezierCurveTo(300, 440, 330, 395, 380, 400); p.bezierCurveTo(395, 360, 470, 355, 490, 395);
    p.bezierCurveTo(540, 385, 570, 430, 545, 455); p.lineTo(545, 480);
  });
  // low far hills under the cloud
  if (!big) form(green, g, p => { p.moveTo(24, 480); p.lineTo(24, 421); p.quadraticCurveTo(130, 414, 240, 419); p.quadraticCurveTo(330, 424, 420, 480); });
  ground(ochre, g, HORIZON, 3);

  // the wild horses gallop the same way as the car: one far off, one close
  if (!big) horse(g, 140, 492, 0.45, coat2, hair2, false);
  if (fine) form(sand, g, p => {
    // dust kicked up by the near horse
    p.moveTo(640, 504); p.bezierCurveTo(650, 434, 700, 424, 716, 450); p.bezierCurveTo(740, 424, 790, 434, 776, 462);
    p.lineTo(764, 486);
  });
  horse(g, 880, 506, 0.75, coat, hair, !big);
  if (fine) form(forest, g, p => {
    // a tuft of grass ahead of the car
    p.moveTo(1112, 730); p.quadraticCurveTo(1112, 690, 1100, 664); p.quadraticCurveTo(1126, 680, 1132, 712);
    p.quadraticCurveTo(1138, 670, 1154, 646); p.quadraticCurveTo(1158, 690, 1154, 716); p.quadraticCurveTo(1164, 700, 1174, 692);
    p.lineTo(1174, 730);
  });
  ground(grey, g, 724, 6);
  // dust rolling up behind the car
  form(sand, g, p => {
    p.moveTo(24, 752); p.lineTo(24, 640); p.bezierCurveTo(24, 608, 44, 594, 62, 602); p.bezierCurveTo(82, 598, 88, 642, 74, 664);
    p.bezierCurveTo(98, 668, 112, 688, 104, 706); p.bezierCurveTo(128, 692, 172, 708, 164, 736); p.quadraticCurveTo(170, 752, 158, 752);
  });
  fence(g, big ? [24, 1128] : fine ? [300, 580, 860, 1128] : [470, 1128], big ? [8] : [0, 46]);
  if (!big) form(forest, g, p => {
    // tall grass in the near corner
    p.moveTo(24, 876); p.lineTo(24, 656); p.quadraticCurveTo(44, 700, 62, 748); p.quadraticCurveTo(74, 718, 100, 698);
    p.quadraticCurveTo(106, 728, 124, 750); p.quadraticCurveTo(132, 730, 152, 714); p.quadraticCurveTo(156, 736, 172, 752);
    p.quadraticCurveTo(178, 740, 194, 730); p.quadraticCurveTo(200, 810, 226, 876);
  });

  if (!big) {
    // a leafy branch hangs into the near top corner
    form(brown, g, p => { p.moveTo(24, 40); p.quadraticCurveTo(170, 58, 286, 132); p.lineTo(276, 146); p.quadraticCurveTo(160, 92, 24, 86); });
    for (const [x, y, long, turn] of fine ? [[70, 84, 120, 1.25], [150, 96, 112, 0.95], [226, 122, 104, 1.3], [282, 138, 96, 0.5]] : [[90, 86, 128, 1.2], [200, 112, 120, 0.9]]) blade(g, x, y, long, turn);
    // two leaves blow away on the wind
    if (fine) { blade(g, 224, 264, 72, 0.4); blade(g, 108, 250, 64, 0.15); }
  }

  layer(g, 'body');
  // tail with its kicked-up lip, the long fastback roof, the long bonnet and the pointed nose that leans forward
  form(body, g, p => {
    p.moveTo(176, SILL); p.quadraticCurveTo(138, 674, 128, 640); p.lineTo(122, 606); p.quadraticCurveTo(116, 560, 100, 516);
    p.lineTo(104, 501); p.quadraticCurveTo(132, 512, 168, 510); p.bezierCurveTo(280, 478, 440, 446, 560, 444);
    p.quadraticCurveTo(620, 444, 646, 456); p.lineTo(722, 524); p.quadraticCurveTo(920, 524, 1088, 544);
    p.lineTo(1098, 548); p.lineTo(1088, 600); p.lineTo(1068, 646); p.quadraticCurveTo(1050, 682, 1010, SILL);
  });
  // door window and the pointed window behind it
  glass(g, p => {
    p.moveTo(706, 522); p.lineTo(644, 468); p.quadraticCurveTo(600, 460, 540, 460);
    p.quadraticCurveTo(460, 462, 404, 494); p.quadraticCurveTo(388, 506, 400, 522);
  }, big ? [] : [[516, 460, 510, 522]]);
  if (!big) {
    face(g, 612, 495, 23);
    doorline(g, 506, 522, SILL, 0, 0); doorline(g, 712, 522, SILL, -6, 6);
    handle(g, 528, 538);
    // a stripe low along the side, between the wheels
    flat(snow, g, 428, 662, 392, 24, 4);
  }
  // the side scoop in front of the back wheel, and the crease that runs forward from it
  form(coal, g, p => { p.moveTo(506, 572); p.lineTo(478, 572); p.bezierCurveTo(440, 572, 440, 618, 478, 618); p.lineTo(506, 618); });
  line(g, p => { p.moveTo(506, 572); p.lineTo(830, 572); });
  line(g, p => { p.moveTo(506, 618); p.lineTo(566, 618); });
  // round lamp set back under the point of the wing, tail lamp standing a little proud
  headlamp(g, 1060, 573, 22, 22);
  form(red, g, p => { p.moveTo(114, 584); p.quadraticCurveTo(108, 552, 98, 524); p.lineTo(130, 524); p.lineTo(140, 584); });
  // thin bright bumpers
  flat(grey, g, 1030, 603, 74, 14, 7);
  flat(grey, g, 92, 599, 88, 14, 7);
  for (const x of WX) {
    // the wheel arch reaches down to the sill
    form(coal, g, p => p.arc(x, WY, WR * 1.18, Math.PI - 0.36, 0.36));
    wheel(g, x, big);
  }
  layer(g);
}

export default maker('mustang', 'Ford Mustang', 'A Mustang racing the wild horses!', sky, draw, () => WX.map(x => [x, WY, WR]));
