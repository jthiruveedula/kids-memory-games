// Chevy Tahoe: a big square long family car with a flat bonnet, an upright nose, one long band
// of dark glass and a thick pillar at the tail. It tows a little boat to a mountain lake at dawn.
import { int, line, layer, fill, flat, sides, form,
  sun, orange, red, deep, blue, navy, pale, teal, violet, night, green, forest, brown, wood, sand, cream, snow, grey, coal,
  maker, alloy, doorline, handle, mirror } from '../makers-kit.js';

const WY = 622, WR = 70, FRONT = 1009, REAR = 539;   // car wheels, standing on y 692
const TX = 158, TY = 648, TR = 44;                   // trailer wheel
const SX = 990, SY = 258;                            // the sun, low between two peaks
const rad = a => a * Math.PI / 180;

// A wide ray from the sun up to the top or the right edge of the picture.
function ray(g, a, half) {
  const end = d => {
    const c = Math.cos(rad(d)), s = Math.sin(rad(d));
    const t = Math.min((24 - SY) / s, c > 0 ? (1176 - SX) / c : c < 0 ? (24 - SX) / c : 9999);
    return [SX + c * t, SY + s * t];
  };
  sides(sun, g, SX, SY, ...end(a - half), ...end(a + half));
}

// A heavy pine bough from (x0, y0) on the trunk out to its tip, with `n` hanging teeth that get shorter.
function bough(colour, g, x0, y0, x1, y1, thick, drop, n) {
  const at = (t, d) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + d];
  form(colour, g, p => {
    p.moveTo(x0, y0 - thick); p.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - thick * 1.8, x1, y1);
    for (let i = n; i >= 1; i--) {
      const a = (i - 0.45) / n, b = (i - 1) / n;
      p.lineTo(...at(a, drop * (1.1 - 0.55 * a)));
      p.lineTo(...at(b, i > 1 ? drop * (1.1 - 0.55 * b) * 0.3 : thick));
    }
  });
}

const bird = (g, x, y, s) => line(g, p => { p.moveTo(x - s, y); p.quadraticCurveTo(x - s * 0.5, y - s * 0.8, x, y); p.quadraticCurveTo(x + s * 0.5, y - s * 0.8, x + s, y); });

const tuft = (g, x, y, k = 1) => sides(green, g, x - 44 * k, y, x - 34 * k, y - 58 * k, x - 14 * k, y - 18 * k, x, y - 78 * k, x + 16 * k, y - 18 * k, x + 38 * k, y - 54 * k, x + 44 * k, y);

// The little boat on its trailer, nose towards the car.
function boat(g, big, fine, hull, trim) {
  // trailer beam, reaching under the tail of the car
  flat(grey, g, 150, 606, 222, 26, 8);
  form(hull, g, p => { p.moveTo(56, 508); p.lineTo(322, 508); p.quadraticCurveTo(308, 606, 232, 606); p.lineTo(82, 606); p.quadraticCurveTo(58, 580, 56, 508); });
  if (!big) form(trim, g, p => { p.moveTo(56, 508); p.lineTo(322, 508); p.quadraticCurveTo(320, 530, 314, 546); p.lineTo(61, 546); p.quadraticCurveTo(57, 530, 56, 508); });
  // wind screen and seat
  sides(pale, g, 176, 508, 206, 452, 236, 452, 252, 508);
  if (!big) flat(wood, g, 96, 472, 62, 36, 10);
  // outboard motor, and a life ring hung on the side
  if (fine) { flat(coal, g, 34, 480, 26, 84, 8); fill(orange, g, 268, 566, 30); fill(snow, g, 268, 566, 13); }
  // mud guard and wheel
  form(coal, g, p => p.arc(TX, TY, TR * 1.2, Math.PI, 0));
  alloy(g, TX, TY, TR, big, fine, { spokes: 4, hub: snow });
}

// A square wheel arch: flat top and slanted corners.
const arch = (g, x) => sides(coal, g, x - 88, 656, x - 88, 574, x - 52, 538, x + 52, 538, x + 88, 574, x + 88, 656);

// A big rim in a low tyre, with six spokes. Fine pages split each spoke in two.
function wheel(g, x, y, r, big, fine) {
  layer(g, 'wheel');
  fill(coal, g, x, y, r);
  fill(grey, g, x, y, r - (big ? 20 : 16));
  if (!big) {
    for (let i = 0; i < 6; i++) {
      const a = (i + 0.5) / 6 * Math.PI * 2, wide = rad(17), thin = rad(10);
      form(coal, g, p => { p.arc(x, y, r * 0.64, a - wide, a + wide); p.arc(x, y, r * 0.25, a + thin, a - thin, true); });
      if (fine) { const b = i / 6 * Math.PI * 2; line(g, p => { p.moveTo(x + Math.cos(b) * r * 0.32, y + Math.sin(b) * r * 0.32); p.lineTo(x + Math.cos(b) * r * 0.66, y + Math.sin(b) * r * 0.66); }); }
    }
  }
  fill(snow, g, x, y, big ? 20 : 13);
  layer(g);
}

function draw(g, rng, big, fine) {
  const body = [red, forest, deep][int(rng, 0, 2)];
  const trim = body === forest ? red : teal;

  // ---- far: dawn sky, the sun in the gap between two peaks, its rays fanning out ----
  flat(cream, g, 24, 24, 1152, 852, 6);
  if (!big) for (const a of [-32, -68, -104, -140]) ray(g, a, 10);
  fill(orange, g, SX, SY, 76);
  if (!big) {
    sides(teal, g, 24, 320, 24, 285, 110, 240, 160, 255, 250, 165, 300, 215, 340, 200, 420, 320);
    sides(night, g, 330, 320, 380, 250, 420, 215, 470, 130, 530, 200, 560, 190, 630, 320);
    if (fine) sides(snow, g, 420, 215, 470, 130, 530, 200, 508, 192, 490, 228, 470, 196, 450, 232, 436, 206);
  }
  sides(violet, g, big ? 400 : 540, 320, 600, 240, 640, 225, 690, 165, 760, 92, 830, 160, 880, 195, 930, 240, 1010, 320);
  sides(snow, g, 690, 165, 760, 92, 830, 160, 806, 152, 784, 190, 760, 156, 736, 194, 712, 160);
  sides(night, g, 985, 320, 1050, 262, 1100, 210, 1140, 200, 1176, 170, 1176, 320);

  // ---- the lake, with the peaks and the sun mirrored in it ----
  sides(blue, g, 24, 320, 1176, 320, 1176, 600, 24, 600);
  if (!big) sides(navy, g, 24, 320, 1010, 320, 880, 445, 870, 470, 370, 470, 370, 425, 290, 442, 230, 398, 196, 410, 150, 392, 24, 400);
  sides(orange, g, 960, 320, 1020, 320, 1052, 500, 938, 500);
  // a short wooden jetty
  if (fine) sides(wood, g, 1070, 400, 1176, 400, 1176, 428, 1160, 428, 1160, 456, 1140, 456, 1140, 428, 1104, 428, 1104, 456, 1084, 456, 1084, 428, 1070, 428);

  // ---- near: pine trunks and heavy boughs at the left edge and the top corner ----
  if (fine) sides(wood, g, 70, 24, 146, 24, 138, 520, 70, 520);
  sides(brown, g, 24, 24, 90, 24, 82, 604, 24, 604);
  if (big) sides(forest, g, 88, 24, 520, 24, 440, 110, 380, 60, 290, 150, 220, 90, 130, 180, 86, 140);
  else {
    sides(forest, g, 88, 24, 540, 24, 500, 66, 468, 44, 420, 104, 384, 66, 330, 138, 292, 92, 232, 168, 196, 116, 140, 180, 86, 130);
    bough(green, g, 60, 270, 300, 318, 20, 64, 3);
    if (fine) bough(green, g, 124, 190, 360, 232, 16, 52, 3);
  }

  // ---- the road to the water, bending away, and the gravel beside it ----
  sides(sand, g, 24, 700, 1176, 700, 1176, 876, 24, 876);
  form(grey, g, p => { p.moveTo(24, 596); p.lineTo(1176, 596); p.lineTo(1176, 712); p.bezierCurveTo(950, 770, 500, 800, 24, 790); });
  // dust behind the trailer
  if (!big) form(cream, g, p => {
    const x = 76, y = 664, s = 40;
    p.moveTo(x - s, y + s * 0.45); p.quadraticCurveTo(x - s * 1.25, y - s * 0.1, x - s * 0.7, y - s * 0.3);
    p.quadraticCurveTo(x - s * 0.5, y - s * 0.9, x + s * 0.1, y - s * 0.55); p.quadraticCurveTo(x + s * 0.8, y - s * 0.8, x + s * 0.8, y - s * 0.1);
    p.quadraticCurveTo(x + s * 1.25, y + s * 0.1, x + s, y + s * 0.45);
  });
  // a boulder in the near corner, stones and grass
  sides(grey, g, 990, 876, 1024, 800, 1108, 768, 1176, 792, 1176, 876);
  if (!big) {
    fill(snow, g, 250, 836, 56, 30); tuft(g, 470, 868, 1.15); tuft(g, 860, 866, 0.95);
    if (fine) { fill(grey, g, 680, 838, 48, 26); tuft(g, 112, 868, 1.05); }
  }
  // birds crossing the sun
  if (!big) for (const [x, y] of [[915, 205], [948, 185], [950, 228], [982, 165], [986, 250]]) bird(g, x, y, 16);

  layer(g, 'body');
  boat(g, big, fine, snow, trim);

  // ---- the car: long flat roof with a lip at the back, leaning tail, flat bonnet, upright nose ----
  form(body, g, p => {
    p.moveTo(352, 654); p.lineTo(348, 604); p.lineTo(350, 560); p.lineTo(364, 410); p.lineTo(344, 406);
    p.quadraticCurveTo(342, 393, 358, 393); p.lineTo(796, 394); p.quadraticCurveTo(816, 394, 830, 408); p.lineTo(914, 488);
    p.lineTo(1140, 490); p.quadraticCurveTo(1158, 490, 1159, 508); p.lineTo(1161, 600); p.lineTo(1161, 640); p.quadraticCurveTo(1160, 654, 1144, 654);
  });
  // one band of dark glass, kicked up under the last pane
  form(navy, g, p => {
    p.moveTo(432, 467); p.lineTo(446, 424); p.quadraticCurveTo(448, 416, 458, 416); p.lineTo(800, 416); p.quadraticCurveTo(808, 416, 814, 422);
    p.lineTo(883, 485); p.lineTo(566, 485); p.lineTo(548, 467);
  });
  line(g, p => { p.moveTo(738, 416); p.lineTo(738, 485); });
  line(g, p => { p.moveTo(560, 416); p.lineTo(566, 485); });

  // tall tail lamp, the lamp wrapped round the nose and the bumper under it
  sides(red, g, 360, 440, 392, 440, 384, 570, 349, 570);
  sides(grey, g, 1062, 534, 1126, 534, 1126, 602, 1161, 602, 1161, 640, 1146, 656, 1090, 656);
  sides(snow, g, 1070, 508, 1159, 508, 1161, 602, 1126, 602, 1126, 534, 1070, 534);
  if (!big) {
    doorline(g, 738, 485, 646, 0, 0);
    line(g, p => { p.moveTo(566, 485); p.quadraticCurveTo(566, 522, 591, 538); });
    doorline(g, 883, 485, 646, 13, 0);
    // running board between the wheels, and the rear bumper
    flat(grey, g, 634, 638, 280, 26, 10);
    flat(grey, g, 344, 610, 110, 46, 12);
    handle(g, 578, 498, 0.85); handle(g, 750, 498, 0.85);
  }
  mirror(g, 886, 500, body, 0.62);
  if (fine) {
    // roof rails and the crease along the doors
    flat(grey, g, 440, 376, 360, 20, 8);
    line(g, p => { p.moveTo(591, 538); p.lineTo(890, 538); });
  }
  arch(g, REAR); arch(g, FRONT);
  wheel(g, REAR, WY, WR, big, fine); wheel(g, FRONT, WY, WR, big, fine);
  layer(g);
}

export default maker('chevytahoe', 'Chevy Tahoe', 'A big Chevy Tahoe tows a little boat to the lake at sunrise!', cream, draw,
  () => [[REAR, WY, WR], [FRONT, WY, WR], [TX, TY, TR]]);
