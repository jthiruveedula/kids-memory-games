// Mercedes-AMG GT at the finish line at sunset: a very long bonnet, the cabin far back and one
// unbroken sweep from the roof down to a short tail lip. Seen from low down, so it stands against the sky.
import { W, H, int, line, layer, fill, flat, sides, form,
  sun, amber, orange, red, deep, blue, teal, green, violet, cream, snow, grey, coal, night,
  maker, alloy, glass, doorline, handle, mirror } from '../makers-kit.js';

const XS = [322, 900], WY = 614, WR = 76, SILL = 665, HZ = 565, SX = 250, EDGE = 24;
const DUSK = '#a58be0';

// A band of light from the sun out to the edge of the paper, between two angles in degrees.
function ray(colour, g, a, b) {
  const end = d => {
    const r = d * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    const t = Math.min(c > 0 ? (W - EDGE - SX) / c : c < 0 ? (EDGE - SX) / c : 1e9, s > 0 ? (HZ - EDGE) / s : 1e9);
    return [SX + c * t, HZ - s * t];
  };
  const pts = [SX, HZ, ...end(a)];
  for (const [cx, cy] of [[W - EDGE, EDGE], [EDGE, EDGE]]) {
    const d = Math.atan2(HZ - cy, cx - SX) * 180 / Math.PI;
    if (d > a && d < b) pts.push(cx, cy);
  }
  sides(colour, g, ...pts, ...end(b));
}

// The chequered flag flies in the top right corner; its pole runs down the edge of the paper.
function flag(g, cols, rows, w, h, wave, foot) {
  const right = W - EDGE, wide = cols * w, dip = x => Math.sin((right - x) / wide * 4.2) * wave * Math.min(1, (right - x) / w);
  line(g, p => { p.moveTo(right, EDGE); p.lineTo(right, foot); });
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const a = right - wide + i * w, y = 58 + j * h, pts = [];
    for (let k = 0; k <= 4; k++) pts.push(a + w * k / 4, y + dip(a + w * k / 4));
    for (let k = 4; k >= 0; k--) pts.push(a + w * k / 4, y + h + dip(a + w * k / 4));
    sides((i + j) % 2 ? snow : coal, g, ...pts);
  }
}

// A curve that sweeps from the bottom left corner up to `mid` and down to the bottom right.
const sweep = (ends, mid) => t => [EDGE + (W - 2 * EDGE) * t, Math.min(H - EDGE, ends + (mid - ends) * 4 * t * (1 - t))];
// The place between two sweeps, from t = a to t = b.
function band(colour, g, over, under, a, b, steps = 8) {
  const pts = [];
  for (let i = 0; i <= steps; i++) pts.push(...over(a + (b - a) * i / steps));
  for (let i = steps; i >= 0; i--) pts.push(...under(a + (b - a) * i / steps));
  sides(colour, g, ...pts);
}

const bird = (g, x, y, s) => form(coal, g, p => {
  p.moveTo(x - s, y - s * 0.25); p.quadraticCurveTo(x - s * 0.45, y - s * 0.8, x, y - s * 0.1);
  p.quadraticCurveTo(x + s * 0.45, y - s * 0.8, x + s, y - s * 0.25);
  p.quadraticCurveTo(x + s * 0.4, y - s * 0.3, x, y + s * 0.5); p.quadraticCurveTo(x - s * 0.4, y - s * 0.3, x - s, y - s * 0.25);
});

function scene(g, rng, big, fine) {
  // far: the low sun behind the tail, with its light in wide bands
  const rays = big ? [[15, 42], [62, 84], [108, 134]] : [[0, 12], [22, 41], [53, 68], [81, 99], [114, 136]];
  rays.forEach(([a, b], i) => ray(i % 2 ? amber : orange, g, a, b));
  fill(sun, g, SX, HZ, 210);
  if (fine) {
    const up = int(rng, -20, 20);
    bird(g, 560, 175 + up, 58); bird(g, 700, 95 - up, 50); bird(g, 780, 250 + up, 50);
  }
  if (big) flag(g, 2, 2, 125, 105, 16, HZ);
  else {
    // a grandstand far down the straight
    if (fine) { sides(cream, g, 950, 462, 1176, 416, 1176, 506, 950, 544); sides(violet, g, 950, 544, 1176, 506, 1176, HZ, 950, HZ); }
    else sides(cream, g, 950, 462, 1176, 416, 1176, HZ, 950, HZ);
    sides(deep, g, 925, 452, 1176, 388, 1176, 424, 925, 474);
    if (fine) flag(g, 4, 2, 64, 60, 12, 388); else flag(g, 3, 2, 84, 72, 14, 388);
  }
  // the track, from the horizon to the kerb
  form(night, g, p => { p.moveTo(EDGE, HZ); p.lineTo(W - EDGE, HZ); p.lineTo(W - EDGE, H - EDGE); p.lineTo(EDGE, H - EDGE); });
  // the far edge of the track bends away ahead of the nose
  if (!big) form(green, g, p => { p.moveTo(1050, HZ); p.quadraticCurveTo(1150, 570, W - EDGE, 672); p.lineTo(W - EDGE, HZ); });
  // tyre smoke trails away behind the tail
  if (fine) fill(grey, g, 72, 598, 46, 42);
  if (!big) { fill(cream, g, 118, 655, 80, 52); fill(snow, g, 215, 682, 60, 34); }
  // near: the white line, the kerb blocks and the grass inside the bend
  const edge = sweep(826, 724), top = sweep(850, 748), low = sweep(960, 815), n = big ? 4 : 6;
  if (!big) band(snow, g, edge, top, 0, 1, 24);
  for (let i = 0; i < n; i++) band(i % 2 ? snow : red, g, big ? edge : top, low, i / n, (i + 1) / n);
  form(green, g, p => { for (let i = 0; i <= 24; i++) p.lineTo(...low(0.08 + 0.84 * i / 24)); });
}

function draw(g, rng, big, fine) {
  const body = [red, teal, green, blue][int(rng, 0, 3)];
  scene(g, rng, big, fine);

  layer(g, 'body');
  // one long shape: round tail with a small lip, fastback roof, short screen, very long bonnet, blunt nose
  form(body, g, p => {
    p.moveTo(180, SILL); p.quadraticCurveTo(140, 662, 124, 630); p.quadraticCurveTo(94, 585, 98, 535);
    p.quadraticCurveTo(99, 510, 104, 496); p.quadraticCurveTo(126, 506, 152, 498); p.bezierCurveTo(215, 450, 340, 405, 470, 405);
    p.bezierCurveTo(525, 405, 575, 436, 628, 484); p.bezierCurveTo(760, 477, 900, 484, 1005, 506);
    p.quadraticCurveTo(1050, 510, 1078, 532); p.quadraticCurveTo(1098, 548, 1100, 570);
    p.quadraticCurveTo(1108, 610, 1100, 642); p.quadraticCurveTo(1096, SILL, 1066, SILL);
  });
  // side glass: one low teardrop that ends in a point over the rear wheel
  glass(g, p => { p.moveTo(345, 458); p.bezierCurveTo(400, 432, 445, 427, 492, 427); p.bezierCurveTo(530, 427, 570, 452, 606, 489); p.quadraticCurveTo(470, 486, 345, 458); },
    fine ? [[446, 428, 436, 476]] : []);
  // head lamp: a teardrop along the top of the wing, with its point to the rear
  form(snow, g, p => {
    p.moveTo(968, 524); p.quadraticCurveTo(985, 508, 1005, 506); p.quadraticCurveTo(1050, 510, 1078, 532);
    p.quadraticCurveTo(1092, 562, 1058, 564); p.quadraticCurveTo(1005, 558, 968, 524);
  });
  // tail lamp: one slim bar
  if (big) flat(body === red ? amber : red, g, 112, 516, 116, 36, 14);
  else flat(body === red ? amber : red, g, 112, 516, 98, 27, 11);
  if (!big) {
    // the tall air intake in the nose
    form(coal, g, p => { p.moveTo(1040, 588); p.lineTo(1090, 580); p.quadraticCurveTo(1097, 612, 1088, 640); p.lineTo(1046, 648); p.quadraticCurveTo(1034, 618, 1040, 588); });
    // the vent behind the front wheel; the arch covers its front end
    sides(coal, g, 768, 536, 858, 536, 815, 606, 752, 606);
    if (fine) line(g, p => { p.moveTo(760, 572); p.lineTo(826, 572); });
    // the side skirt between the wheels
    sides(coal, g, 405, 643, 817, 643, 817, SILL + 2, 405, SILL + 2);
    doorline(g, 436, 475, 643, 6);
    doorline(g, 606, 489, 643, 18);
    mirror(g, 578, 500, body, 0.7);
    handle(g, 458, 506, 0.9);
  }
  if (fine) {
    // the bonnet edge runs from the door to the point of the lamp
    line(g, p => { p.moveTo(606, 522); p.quadraticCurveTo(800, 515, 968, 524); });
    flat(grey, g, 140, 622, 78, 28, 10);
  }
  for (const x of XS) {
    form(coal, g, p => { p.moveTo(x - WR * 1.17, SILL + 2); p.lineTo(x - WR * 1.17, WY); p.arc(x, WY, WR * 1.17, Math.PI, 0); p.lineTo(x + WR * 1.17, SILL + 2); });
    alloy(g, x, WY, WR, big, fine, { spokes: 5, hub: sun });
  }
  layer(g);
}

export default maker('benzamggt', 'Mercedes-AMG GT', 'Long bonnet, fast car! First past the flag at sunset!', DUSK, draw,
  () => XS.map(x => [x, WY, WR]));
