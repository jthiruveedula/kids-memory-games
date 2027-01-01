// Nissan GT-R: a boxy, strong coupe with a falling roof, a sharp kink behind the glass, a round
// tail lamp and a low wing, racing along the bay at night with a huge moon rising right behind it.
import { TAU, int, layer, line, fill, flat, sides, form, smile, star, maker, alloy, arches, glass, doorline, mirror,
  orange, red, deep, teal, sun, cream, snow, grey, coal, paint } from '../makers-kit.js';

// A short palette: indigo for the night, magenta pink for the blossom, cream for every light.
const sky = '#5b5fb4', tower = '#44468f', tarmac = '#3d3e78', sea = '#5468c8', window = '#d3d5f8';
const pink = '#ff7fb6', magenta = '#e0489c';

// Five round petals and a cream middle.
function blossom(g, x, y, r, colour) {
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - TAU / 4; fill(colour, g, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.44); }
  fill(cream, g, x, y, r * 0.34);
}
// A wheel with thin spokes, so the openings between them stay roomy.
function wheel(g, x, y, r, spokes) {
  layer(g, 'wheel');
  fill(coal, g, x, y, r);
  fill(grey, g, x, y, r * 0.74);
  for (let i = 0; i < spokes; i++) {
    const a = (i + 0.5) / spokes * TAU - TAU / 4, wide = TAU / spokes * 0.41, thin = TAU / spokes * 0.3;
    form(coal, g, p => { p.arc(x, y, r * 0.63, a - wide, a + wide); p.arc(x, y, r * 0.25, a + thin, a - thin, true); });
  }
  fill(cream, g, x, y, r * 0.17);
  layer(g);
}
// Where the top of the car is at x, so that nothing behind it is left as a thin scrap.
const carTop = x => x < 792 ? 404 + (x - 640) * 86 / 152 : 490 + (x - 792) * 38 / 288;
// The bridge cable, from the tower top down to the blossom: its points, and its height at x.
const CABLE = [1120, 110, 520, 128, 24, 262];
function cableY(x) {
  const [a, b, c, d, e, f] = CABLE;
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) { const t = (lo + hi) / 2; (a * (1 - t) ** 2 + 2 * c * t * (1 - t) + e * t * t > x) ? lo = t : hi = t; }
  return b * (1 - lo) ** 2 + 2 * d * lo * (1 - lo) + f * lo * lo;
}
// A blown petal: round at one end, pointed at the other, turned by `a`.
function petal(g, colour, x, y, r, a) {
  const c = Math.cos(a) * r, s = Math.sin(a) * r, at = (u, v) => [x + u * c - v * s, y + u * s + v * c];
  form(colour, g, p => {
    p.moveTo(...at(-1, 0)); p.bezierCurveTo(...at(-0.35, -0.8), ...at(0.95, -0.75), ...at(1, 0));
    p.bezierCurveTo(...at(0.95, 0.75), ...at(-0.35, 0.8), ...at(-1, 0));
  });
}

function draw(g, rng, big, fine) {
  const body = paint(rng, [deep, orange, sun, teal]), petals = int(rng, 0, 1) ? pink : magenta, turn = int(rng, 0, 2);

  // ---- far away: the moon, a long bridge and the town ----
  if (!big) {
    // the cable swings from the tower over the moon; the hangers drop behind the town
    line(g, p => { p.moveTo(CABLE[0], CABLE[1]); p.quadraticCurveTo(CABLE[2], CABLE[3], CABLE[4], CABLE[5]); });
    for (const x of [812, 919, 1024]) line(g, p => { p.moveTo(x, cableY(x)); p.lineTo(x, 480); });
    flat(magenta, g, 1120, 110, 56, 514, 0);
    flat(cream, g, 1100, 70, 76, 44, 8);
  }
  // the moon is the lamp of the whole page, and the car stands out against it
  fill(cream, g, 560, 385, 190);
  if (big) { smile(g, 560, 290, 78); star(cream, g, 960, 250, 62); }
  else {
    const spots = [[440, 78], [700, 78], [240, 362]];
    for (let i = 0; i < (fine ? 3 : 2); i++) { const [x, y] = spots[(i + turn) % 3]; star(cream, g, x, y, 42); }
    // towers step up to the middle one and down again, each with big lit windows
    for (const [x, w, top] of [[716, 78, 368], [794, 82, 326], [876, 86, 286], [962, 80, 346], [1042, 78, 416]]) {
      flat(tower, g, x, top, w, 560 - top, 0);
      const wx = x + (w - 54) / 2, low = carTop(wx) - 8;
      for (let k = 0, y = top + 14; k < (fine ? 3 : 1) && y + 50 < low; k++, y += 62) flat(cream, g, wx, y, 54, 50, 4);
    }
  }

  // ---- the wide road, its lane marks stretched by speed, and the water with the moon's path on it ----
  flat(tarmac, g, 24, 624, 1152, 166, 0);
  if (!big) for (const x of [56, 336, 616, 896]) sides(cream, g, x, 752, x + 210, 744, x + 210, 768, x, 760);
  flat(sea, g, 24, 790, 1152, 86, 0);
  sides(cream, g, 462, 790, 658, 790, 776, 876, 344, 876);

  // ---- near: cherry blossom from the top left corner, its petals blowing over the roof ----
  form(tower, g, p => { p.moveTo(24, 40); p.quadraticCurveTo(150, 60, 296, 180); p.lineTo(280, 210); p.quadraticCurveTo(140, 112, 24, 96); });
  if (big) blossom(g, 190, 150, 84, petals);
  else { blossom(g, 290, 200, 70, petals); blossom(g, 120, 140, 70, petals); }
  // one sweep of petals, small by the branch and large where they fly past us
  const blown = big ? [[400, 165, 44, 0.5], [790, 175, 56, -0.4]]
    : [[412, 282, 38, 0.6], [516, 334, 40, 0.25], [622, 322, 42, -0.2], [716, 258, 44, -0.6], [806, 196, 47, -0.6], [912, 140, 50, -0.3], [1036, 200, 53, 0.4], [1118, 300, 56, 0.9]];
  blown.forEach(([x, y, r, a], i) => { if (big || fine || i % 4 !== 1) petal(g, petals, x, y, r, a); });

  layer(g, 'body');
  // low rear wing: a flat blade on a short foot
  sides(coal, g, 108, 484, 120, 460, 214, 460, 226, 484);
  flat(body, g, 92, 430, 150, 32, 9);
  // the body: tall tail, arched roof with a kink, sloping bonnet, blunt nose
  form(body, g, p => {
    p.moveTo(112, 682); p.lineTo(90, 650); p.lineTo(86, 510); p.quadraticCurveTo(88, 480, 118, 480);
    p.lineTo(306, 480); p.lineTo(398, 429); p.quadraticCurveTo(520, 402, 640, 404); p.lineTo(792, 490);
    p.lineTo(1084, 528); p.quadraticCurveTo(1134, 530, 1138, 580); p.lineTo(1138, 654); p.quadraticCurveTo(1136, 682, 1106, 682);
  });
  // side glass: its lower edge climbs to the back, so it ends in a blade
  glass(g, p => { p.moveTo(758, 492); p.lineTo(652, 422); p.quadraticCurveTo(530, 416, 430, 438); p.lineTo(352, 474); }, big ? [] : [[518, 424, 510, 481]], window);
  // round tail lamp with a bright middle
  fill(red, g, 130, 540, big ? 38 : 32);
  if (!big) fill(cream, g, 130, 540, 15);
  // head lamp: a hook down the nose with a blade running back along the wing
  sides(snow, g, 962, 524, 1094, 536, 1128, 592, 1090, 580, 1064, 550);
  if (!big) {
    doorline(g, 510, 481, 682, -6); doorline(g, 744, 491, 682, -6);
    // one crease from the vent back through the door, rising to the rear haunch
    line(g, p => { p.moveTo(776, 560); p.lineTo(330, 520); });
    // air vent behind the front wheel, and the wide mouth in the bumper
    sides(coal, g, 776, 560, 812, 560, 804, 636, 768, 636);
    sides(coal, g, 1070, 606, 1114, 600, 1130, 616, 1130, 656, 1100, 668, 1064, 652);
    mirror(g, 722, 514, body, 0.75);
  }
  // a flush door flap and the tail pipe
  if (fine) { flat(grey, g, 536, 500, 58, 22, 3); fill(grey, g, 126, 656, 17); }
  arches(g, [300, 915], 640, 80);
  for (const x of [300, 915]) big ? alloy(g, x, 640, 80, true, false, { hub: cream }) : wheel(g, x, 640, 80, fine ? 7 : 5);
  layer(g);
}

export default maker('nissangtr', 'Nissan GT-R', 'Zoom! A strong, speedy car races along the bay under the big round moon!', sky, draw, () => [[300, 640, 80], [915, 640, 80]]);
