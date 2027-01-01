// Lamborghini Countach: one wedge line from nose to roof, a scissor door up, angular rear arches.
// The page is a night street: a giant moon behind the roof, towers running away to one far point.
import { maker, int, at, layer, line, fill, flat, sides, form, smile, star, face, glass,
  sun, amber, red, pale, cream, snow, grey } from '../makers-kit.js';

// Fat tyre at the back, smaller one at the front; both stand on y = 690.
const REAR = [325, 616, 74], FRONT = [897, 624, 66];
// The door turns about the foot of the screen pillar, and stands nearly upright.
const HX = 790, HY = 526, UP = 1.75;
// The far point of the street, past the nose and just off the page.
const VX = 1240, VY = 475;

const INDIGO = '#4a4a9e', WALL = ['#3b3f8e', '#6a55c4', '#34508f'], MAGENTA = '#ff4fa3', CYAN = '#4fe3f2';
const MOON = '#fff0c2', BEAM = '#8d8fe6', TAR = '#565a8a', PAVING = '#8a8fc0', CARPET = '#c2183f';
const WATER = '#59c6e6', IRON = '#33365f', TYRE = '#4a4c63', STEAM = '#dfe3ff';
const HOT = ['#f03a2c', '#ff8a1c', '#ffd21f'];

// Where a roof line that starts at (x0, y0) is by x, and where the foot of the walls is.
const roofAt = (x0, y0, x) => VY + (y0 - VY) * (VX - x) / (VX - x0);
const footAt = x => VY + 189 * (VX - x) / (VX - 24);

// One tower face, its roof and foot both aimed at the far point.
function tower(g, colour, x0, x1, y0) {
  sides(colour, g, x0, y0, x1, roofAt(x0, y0, x1), x1, footAt(x1), x0, footAt(x0));
}
// A lit window on that face, from a to b across and u0 to u1 of the way down.
function lit(g, colour, x0, y0, a, b, u0, u1) {
  const y = (x, u) => { const t = roofAt(x0, y0, x); return t + u * (footAt(x) - t); };
  sides(colour, g, a, y(a, u0), b, y(b, u0), b, y(b, u1), a, y(a, u1));
}
// A searchlight: a broad band from behind a roof up to the top of the sky.
const beam = (g, a, ay, b, by, c, d) => sides(BEAM, g, a, ay, c, 28, d, 28, b, by);

// A wheel with five round holes, like an old telephone dial.
function dial(g, x, y, r, big, rim, hub) {
  layer(g, 'wheel');
  fill(TYRE, g, x, y, r);
  fill(grey, g, x, y, r * rim);
  if (!big) for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 - Math.PI / 2;
    fill(TYRE, g, x + Math.cos(a) * r * rim * 0.6, y + Math.sin(a) * r * rim * 0.6, r * rim * 0.22);
  }
  fill(hub, g, x, y, r * (big ? 0.27 : 0.13));
  layer(g);
}

// The door skin with its split glass and the point of the flank duct, drawn about the hinge.
function door(g, body, big) {
  sides(body, g, -254, -72, -186, -72, 0, 0, 12, 70, -20, 116, -254, 116);
  glass(g, p => { p.moveTo(-244, -63); p.lineTo(-180, -63); p.lineTo(-18, 0); p.lineTo(-24, 20); p.lineTo(-244, 20); }, [[-244, -8, -39, -8]]);
  if (!big) sides(TYRE, g, -254, 38, -122, 64, -254, 86);
}

function scene(g, big, fine) {
  // ---- far: moon and searchlights ----
  fill(MOON, g, 600, 290, 190);
  if (big) smile(g, 600, 235, 120);
  if (!big) beam(g, 350, 346, 378, 350, 330, 420);
  beam(g, 1010, 420, 1046, 430, 862, 962);
  if (!big) star(sun, g, 845, 178, 34);
  if (fine) { star(snow, g, 482, 70, 30); star(sun, g, 738, 78, 28); star(snow, g, 1024, 150, 26); }

  // ---- middle: the street wall, tall by us and small by the far point ----
  tower(g, WALL[0], 58, 200, 190);
  tower(g, WALL[1], 200, 330, 270);
  tower(g, WALL[2], 330, 500, 340);
  tower(g, WALL[1], 985, 1084, 395);
  tower(g, WALL[0], 1084, 1176, 432);
  if (!big) lit(g, CYAN, 985, 395, 1002, 1064, 0.2, 0.62);
  if (big) {
    lit(g, CYAN, 58, 190, 82, 180, 0.1, 0.34);
    lit(g, MAGENTA, 200, 270, 216, 314, 0.1, 0.34);
  } else {
    lit(g, CYAN, 58, 190, 76, 126, 0.07, 0.21); lit(g, MAGENTA, 58, 190, 140, 190, 0.07, 0.21);
    lit(g, MAGENTA, 58, 190, 76, 126, 0.27, 0.41); lit(g, CYAN, 58, 190, 140, 190, 0.27, 0.41);
    lit(g, CYAN, 58, 190, 76, 126, 0.47, 0.61);
    lit(g, MAGENTA, 200, 270, 214, 258, 0.09, 0.27); lit(g, CYAN, 200, 270, 272, 316, 0.09, 0.27);
    lit(g, CYAN, 330, 340, 350, 410, 0.1, 0.32); lit(g, MAGENTA, 330, 340, 430, 486, 0.1, 0.32);
  }

  // ---- ground: road, a kerb bending away, the pavement and its carpet ----
  sides(TAR, g, 24, footAt(24), 1176, footAt(1176), 1176, 876, 24, 876);
  form(PAVING, g, p => { p.moveTo(24, 800); p.quadraticCurveTo(620, 778, 1176, 712); p.lineTo(1176, 876); p.lineTo(24, 876); });
  form(CARPET, g, p => { p.moveTo(610, 767); p.quadraticCurveTo(714, 759, 816, 750); p.lineTo(1176, 800); p.lineTo(1176, 876); p.lineTo(930, 876); });
  // puddles that hold the moon
  fill(WATER, g, 320, 832, 190, 24);
  if (!big) fill(MOON, g, 320, 832, 62, 13);
  // a joint in the paving
  if (fine) line(g, p => { p.moveTo(562, 770); p.lineTo(528, 876); });
  if (!big) {
    fill(WATER, g, 610, 729, 150, 15);
    // a manhole, and its steam rising behind the tail
    fill(IRON, g, 108, 722, 44, 13);
    fill(STEAM, g, 110, 548, 40); fill(STEAM, g, 96, 612, 33); fill(STEAM, g, 118, 668, 28);
  }

  // ---- near: a street lamp in one corner, a bulb arrow in the other ----
  fill(MOON, g, 268, 166, 40, 26);
  sides(IRON, g, 232, 120, 304, 120, 318, 158, 218, 158);
  form(IRON, g, p => { p.moveTo(58, 84); p.quadraticCurveTo(190, 62, 300, 100); p.lineTo(296, 126); p.quadraticCurveTo(190, 92, 58, 114); });
  flat(IRON, g, 24, 50, 36, 826, 8);
  if (!big) {
    sides(MAGENTA, g, 1066, 40, 1176, 40, 1176, 290, 1121, 362, 1066, 290);
    for (const y of fine ? [78, 142, 206, 270] : [92, 162, 232]) fill(MOON, g, 1121, y, 28);
  }
}

function draw(g, rng, big, fine) {
  const body = HOT[int(rng, 0, 2)], trim = body === HOT[2] ? CYAN : sun;
  scene(g, big, fine);

  layer(g, 'body');
  // wing on one wide stand, over the tail
  sides(TYRE, g, 218, 502, 230, 460, 292, 455, 302, 490);
  sides(body, g, 150, 438, 330, 426, 334, 452, 156, 464);
  // the wedge: chopped tail, engine deck, short roof, then one line down screen and bonnet to a thin nose
  form(body, g, p => {
    p.moveTo(188, 658); p.lineTo(163, 590); p.lineTo(174, 505); p.lineTo(420, 470); p.lineTo(520, 442); p.lineTo(610, 440);
    p.lineTo(800, 515); p.quadraticCurveTo(930, 540, 1128, 626); p.quadraticCurveTo(1140, 642, 1122, 654); p.lineTo(1080, 658);
  });
  // air box on the shoulder
  sides(TYRE, g, 520, 442, 428, 467.8, 440, 520, 520, 506);
  // lamps at both ends: the tail cluster is three blocks
  sides(sun, g, 1014, 588, 1104, 624, 1110, 650, 1014, 628);
  if (big) sides(red, g, 172.5, 517, 224, 511, 230, 566, 166, 570);
  else {
    sides(red, g, 172.5, 517, 224, 511, 226, 529, 170, 535);
    sides(amber, g, 170, 535, 226, 529, 228, 547, 168, 553);
    sides(red, g, 168, 553, 228, 547, 230, 566, 166, 570);
  }
  if (big) {
    // door shut
    at(g, HX, HY, 1, 0, () => door(g, body, big));
    sides(TYRE, g, 452, 548, 668, 590, 452, 626);
  } else {
    // flank duct, then the open cabin with the seat and the driver
    sides(TYRE, g, 452, 548, 536, 564, 536, 612, 452, 626);
    sides(IRON, g, 536, 454, 604, 454, 790, 526, 802, 596, 770, 642, 536, 642);
    form(cream, g, p => { p.moveTo(536, 642); p.lineTo(536, 520); p.quadraticCurveTo(572, 490, 606, 516); p.lineTo(630, 642); });
    form(trim, g, p => { p.moveTo(630, 642); p.lineTo(632, 610); p.quadraticCurveTo(636, 580, 668, 580); p.quadraticCurveTo(700, 582, 712, 606); p.lineTo(756, 612); p.quadraticCurveTo(772, 626, 764, 642); });
    face(g, 668, 552, 32);
  }
  if (fine) line(g, p => { p.moveTo(986, 567); p.lineTo(1012, 658); });
  // wheel arches: sharp corners at the back, round at the front
  sides(TYRE, g, 216, 660, 228, 588, 268, 528, 382, 528, 424, 588, 436, 660);
  form(TYRE, g, p => p.arc(FRONT[0], FRONT[1], 73, Math.PI, 0));
  dial(g, ...REAR, big, 0.6, trim);
  dial(g, ...FRONT, big, 0.64, trim);
  // the scissor door, swung up and a little forward
  if (!big) at(g, HX, HY, 1, UP, () => door(g, body, big));
  layer(g);
}

export default maker('lambocountach', 'Lamborghini Countach', 'Whoosh! A low wedge car under a giant moon!', INDIGO, draw, () => [REAR, FRONT]);
