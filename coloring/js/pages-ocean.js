// Sea animals: one big friendly hero to a page.
import { int } from '../../js/engine/random.js';
import { H, TAU, W, at, dot, glint, layer, line } from './pen.js';
import { page, fill, sides, form, star, ground, cloud, sunny } from './season.js';

const sun = '#ffd646', amber = '#ffb52e', orange = '#ff9a2e', red = '#ee5a50', deep = '#c93a46';
const pink = '#ff94bb', rose = '#f26088', blush = '#ffb3c0', lilac = '#c4a1ee', violet = '#9668d2';
const blue = '#5c97e8', navy = '#5a78c8', pale = '#c5e9ff', teal = '#46b7a6', aqua = '#a8ece6';
const lime = '#b5e05a', green = '#5fbc68', forest = '#3f9a58';
const brown = '#b57c4e', wood = '#d69d62', sand = '#f4dba0', cream = '#fdf0d5', snow = '#fdfdf8', grey = '#cfd8e8';
const coal = '#6d6f86', slate = '#9fb4cc';
const sky = '#d9efff', water = '#b4e2fb', night = '#6f76b5';
const MIX = [orange, rose, sun, violet, teal, lime];

// ---- shared shapes ----
// Like `at`, but really sized: the outline keeps its thickness.
const grow = (g, x, y, s, turn, fn) => at(g, x, y, 1, turn, () => { g.scale(s, s); g.lineWidth /= s; fn(); });
// A band of water or land with a wavy top, down to `foot`.
const swell = (colour, g, y, n = 5, rise = 34, foot = H - 24) => form(colour, g, p => {
  const step = (W - 48) / n;
  p.moveTo(24, y);
  for (let i = 0; i < n; i++) p.quadraticCurveTo(24 + (i + 0.5) * step, y - rise, 24 + (i + 1) * step, y);
  p.lineTo(W - 24, foot); p.lineTo(24, foot);
});
// A closed path from a list: [x, y] starts, then [x, y] lines, [cx, cy, x, y] and [ax, ay, bx, by, x, y] curve.
const trace = (colour, g, first, ...rest) => form(colour, g, p => {
  p.moveTo(...first);
  for (const s of rest) if (s.length === 2) p.lineTo(...s); else if (s.length === 4) p.quadraticCurveTo(...s); else p.bezierCurveTo(...s);
});
// An arm, leg or tail: a curve that thins from w0 to w1, with a round tip.
function tube(colour, g, [a, b, c, d], w0, w1) {
  const n = 28, left = [], right = [];
  let end = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    const xy = k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
    const dv = k => 3 * u * u * (b[k] - a[k]) + 6 * u * t * (c[k] - b[k]) + 3 * t * t * (d[k] - c[k]);
    const x = xy(0), y = xy(1), h = Math.atan2(dv(1), dv(0)), w = (w0 + (w1 - w0) * t) / 2;
    left.push([x - Math.sin(h) * w, y + Math.cos(h) * w]); right.push([x + Math.sin(h) * w, y - Math.cos(h) * w]);
    end = h;
  }
  form(colour, g, p => {
    for (const q of left) p.lineTo(...q);
    p.arc(d[0], d[1], w1 / 2, end + Math.PI / 2, end - Math.PI / 2, true);
    for (let i = right.length - 1; i >= 0; i--) p.lineTo(...right[i]);
  });
}
// A point part way along the same kind of curve, for suckers and rings.
const along = ([a, b, c, d], t) => [0, 1].map(k => (1 - t) ** 3 * a[k] + 3 * (1 - t) ** 2 * t * b[k] + 3 * (1 - t) * t * t * c[k] + t ** 3 * d[k]);
// A big friendly eye: white, with a pupil and a glint.
function eye(g, x, y, r, dx = 0, dy = 0) {
  fill(snow, g, x, y, r);
  dot(g, x + dx * r, y + dy * r, r * 0.58);
  glint(g, x + dx * r - r * 0.2, y + dy * r - r * 0.2, r * 0.19);
}
const grin = (g, x, y, r, from = 0.35, to = Math.PI - 0.35) => line(g, p => p.arc(x, y, r, from, to));
const bubbles = (g, list, k = 1) => { for (const [x, y, r] of list) fill(pale, g, x, y, r * k); };
function rock(colour, g, x, y, w, h) {
  trace(colour, g, [x - w, y], [x - w * 1.02, y - h * 0.7, x - w * 0.45, y - h * 0.8], [x - w * 0.2, y - h * 1.2, x + w * 0.3, y - h * 0.9], [x + w * 0.95, y - h * 0.8, x + w, y], [x, y + h * 0.18, x - w, y]);
}
// One broad wavy blade of seaweed.
function weed(colour, g, x, base, tall, w = 34, lean = 1) {
  const k = w * 0.9 * lean;
  trace(colour, g, [x - w, base], [x - w - k, base - tall * 0.3, x - w * 0.4 + k, base - tall * 0.65, x + k * 0.4, base - tall],
    [x + w * 1.4 + k, base - tall * 0.65, x + w - k, base - tall * 0.3, x + w, base]);
}
// A clump of fat coral fingers.
function coral(colour, g, at_x, base, s) {
  const x = Math.max(24 + s * 1.05, Math.min(W - 24 - s * 1.05, at_x));
  for (const [dx, tx, ty, bend] of [[-0.25, -0.85, -1.15, -0.8], [0.25, 0.85, -1.05, 0.8], [0, 0.05, -1.55, -0.1]]) tube(colour, g, [[x + dx * s, base], [x + bend * s * 0.5, base - s * 0.55], [x + tx * s, base - s * 0.5], [x + tx * s, base + ty * s]], s * 0.46, s * 0.34);
  trace(colour, g, [x - s * 0.62, base + 6], [x - s * 0.4, base - s * 0.55, x, base - s * 0.5], [x + s * 0.4, base - s * 0.55, x + s * 0.62, base + 6]);
}
// A small fish, nose to `d`.
function minnow(g, x, y, s, colour, d = 1) {
  at(g, x, y, 1, 0, () => {
    g.scale(d * 1.2, 1.2);
    g.lineWidth /= 1.2;
    sides(colour, g, -s * 0.7, 0, -s * 1.5, -s * 0.6, -s * 1.25, 0, -s * 1.5, s * 0.6);
    fill(colour, g, 0, 0, s, s * 0.66);
    dot(g, s * 0.5, -s * 0.12, s * 0.13);
  });
}
function shell(g, x, y, s, colour) {
  trace(colour, g, [x - s * 0.35, y + s * 0.3], [x - s * 1.25, y - s * 0.4, x - s * 0.55, y - s * 0.75], [x, y - s * 1.35, x + s * 0.55, y - s * 0.75], [x + s * 1.25, y - s * 0.4, x + s * 0.35, y + s * 0.3]);
  for (const d of [-0.55, 0, 0.55]) line(g, p => { p.moveTo(x + d * s * 0.3, y + s * 0.3); p.lineTo(x + d * s * 0.6, y - s * 0.15); });
}
// Open water in slow wavy layers, so it is several places to colour.
function depths(g, big, a = 250, b = 560) {
  if (!big) swell('#a6dcf8', g, a, 4, 60);
  swell('#8fcdf2', g, b, big ? 2 : 5, 50);
}

// ---- the animals ----
function whale(g, rng, big, fine) {
  const spin = int(rng, 0, 2);
  sunny(g, 1060, 140, big ? 76 : 62);
  if (!big) { cloud(g, 220, 130, 100); if (fine) cloud(g, 800, 290, 66); }
  swell(water, g, 560, big ? 3 : 6, 40);
  layer(g, 'body');
  // tail flukes, far end
  layer(g, 'part', [975, 585, 0.1, 2]);
  trace(navy, g, [900, 620], [960, 520, 985, 400], [900, 420, 840, 310, 870, 270], [960, 265, 1010, 320, 1030, 370], [1060, 290, 1110, 260, 1175, 270], [1185, 370, 1120, 420, 1060, 420], [1075, 470, 1095, 520, 1080, 560], [960, 600]);
  layer(g);
  // humpback body, head to the left and lifted out of the water
  trace(navy, g, [130, 450], [150, 260, 420, 210, 640, 300], [820, 370, 950, 450, 1080, 560], [960, 720, 420, 760, 250, 640], [150, 580, 130, 520, 130, 450]);
  trace(snow, g, [134, 490], [300, 520, 480, 500], [660, 500, 880, 590], [760, 680, 420, 730, 250, 640], [170, 590, 140, 550, 134, 490]);
  if (!big) for (const k of fine ? [0.3, 0.52, 0.74] : [0.4, 0.68]) line(g, p => { p.moveTo(150 + k * 50, 500 + k * 100); p.quadraticCurveTo(430, 505 + k * 190, 800 - k * 130, 575 + k * 90); });
  trace(navy, g, [520, 520], [640, 540, 790, 640, 800, 770], [770, 800, 730, 770], [700, 770, 680, 730], [640, 730, 620, 690], [520, 650, 470, 560, 520, 520]);
  eye(g, 330, 430, 44, -0.15, 0.05);
  line(g, p => { p.moveTo(134, 484); p.quadraticCurveTo(260, 530, 390, 500); });
  layer(g);
  // spout
  for (const d of [-1, 1]) trace(pale, g, [430, 225], [430 + d * 20, 70, 430 + d * 140, 60, 430 + d * 150, 160], [430 + d * 80, 120, 430 + d * 40, 150, 430, 225]);
  if (!big) for (const [x, y, r] of [[625, 110, 20], [690, 205, 17], [430, 65, 17]]) fill(pale, g, x, y, r);
  swell(blue, g, 700, big ? 4 : 8, 56);
  swell(teal, g, 800, big ? 3 : 6, 40);
  if (big) return;
  for (const [x, d] of [[200, 1], [640, -1], [1010, 1]]) minnow(g, x, 830, 30, MIX[(spin + (x > 500) + (x > 900)) % 6], d);
  if (fine) { for (const x of [380, 830]) star(orange, g, x, 840, 34, 5, 0.5, spin); bubbles(g, [[90, 760, 16], [520, 770, 18], [1120, 770, 16], [300, 750, 14]]); }
}
function orca(g, rng, big, fine) {
  const spin = int(rng, 0, 2);
  // an icy shore behind
  trace(grey, g, [24, 640], [200, 360], [300, 470], [420, 300], [640, 640]);
  trace(grey, g, [660, 640], [900, 340], [1010, 470], [1080, 420], [1176, 640]);
  if (!big) { sides(snow, g, 363, 389, 420, 300, 512, 440, 455, 420, 420, 450, 390, 405); sides(snow, g, 828, 430, 900, 340, 975, 428, 930, 415, 900, 445, 865, 410); cloud(g, 180, 130, 90); cloud(g, 1010, 140, 80); }
  swell(water, g, 620, big ? 3 : 6, 30);
  layer(g, 'body');
  at(g, 600, 375, 1, -0.2, () => {
    // nose to the right
    layer(g, 'part', [-300, 0, 0.11, 2]);
    trace(coal, g, [-290, 0], [-370, 0, -420, -40], [-430, -140, -540, -130], [-540, -40, -470, 20], [-540, 70, -530, 170], [-420, 150, -400, 70], [-350, 80, -270, 60]);
    layer(g);
    trace(coal, g, [-90, -110], [-80, -250, -150, -330], [30, -300, 90, -135]);
    trace(coal, g, [-330, 20], [-200, -110, 50, -175, 250, -135], [370, -105, 420, -40, 418, 10], [405, 80, 290, 130, 150, 140], [-60, 160, -250, 90, -330, 20]);
    trace(snow, g, [414, 30], [300, 45, 180, 30], [80, 35, 0, 70], [-60, 40, -160, 30], [-210, 50, -280, 45], [-200, 100, -40, 150, 150, 140], [300, 128, 400, 85, 414, 30]);
    fill(snow, g, 190, -70, 82, 42, 0.12);
    eye(g, 285, -30, 32, 0.15, 0);
    line(g, p => { p.moveTo(416, 16); p.quadraticCurveTo(360, 40, 290, 34); });
    trace(coal, g, [90, 80], [150, 150, 110, 270], [20, 280, -10, 200], [-30, 120, 0, 70]);
    if (!big) trace(grey, g, [-105, -108], [-200, -90, -255, -55], [-190, -45, -130, -55], [-80, -75, -105, -108]);
  });
  layer(g);
  swell(blue, g, 690, big ? 4 : 7, 54);
  swell(navy, g, 800, big ? 3 : 5, 36);
  if (big) return;
  bubbles(g, [[100, 240, 19], [145, 200, 13], [1100, 290, 20], [1070, 235, 14]]);
  if (fine) { for (const [x, d] of [[120, 1], [430, -1], [700, 1], [1080, -1]]) minnow(g, x, 842, 30, MIX[(spin + Math.round(x / 300)) % 6], d); bubbles(g, [[280, 835, 14], [570, 840, 17], [890, 835, 14]]); }
}
function shark(g, rng, big, fine) {
  const spin = int(rng, 0, 2);
  depths(g, big);
  ground(sand, g, 790, 26);
  coral(rose, g, 120, 800, big ? 130 : 110);
  weed(green, g, 1080, 810, 260); if (!big) weed(forest, g, 1140, 830, 180, 28, -1);
  layer(g, 'body');
  // nose to the left
  const skin = slate;
  layer(g, 'part', [885, 430, 0.11, 2]);
  trace(skin, g, [850, 400], [960, 330, 990, 200, 1100, 130], [1110, 260, 1070, 360, 1010, 430], [1070, 480, 1080, 560, 1060, 600], [970, 560, 940, 480, 850, 455]);
  layer(g);
  trace(skin, g, [430, 300], [500, 230, 560, 100, 640, 90], [620, 180, 650, 260, 700, 320]);
  trace(skin, g, [80, 430], [200, 290, 420, 250, 600, 290], [760, 325, 860, 390, 910, 425], [800, 500, 620, 600, 400, 590], [220, 585, 90, 500, 80, 430]);
  trace(snow, g, [84, 450], [250, 470, 430, 480], [640, 480, 860, 455], [760, 530, 610, 600, 400, 590], [220, 585, 100, 510, 84, 450]);
  // a wide, friendly grin with blunt little teeth
  trace(deep, g, [130, 462], [240, 478, 350, 452], [330, 550, 230, 550], [160, 545, 130, 462]);
  for (let i = 0; i < 4; i++) sides(snow, g, 158 + i * 46, 466, 196 + i * 46, 465, 178 + i * 46, 500);
  fill(blush, g, 232, 527, 50, 17);
  eye(g, 240, 375, 46, -0.15, 0.05);
  line(g, p => { p.moveTo(190, 310); p.quadraticCurveTo(240, 288, 292, 312); });
  if (!big) for (const k of [0, 1, 2]) line(g, p => { p.moveTo(400 + k * 40, 380); p.quadraticCurveTo(378 + k * 40, 425, 400 + k * 40, 465); });
  trace(skin, g, [500, 470], [560, 560, 690, 650, 760, 660], [720, 570, 680, 500, 620, 450], [560, 440, 500, 470]);
  layer(g);
  if (big) return;
  for (const [x, y, d] of [[870, 180, -1], [960, 690, -1], [180, 170, 1]]) minnow(g, x, y, 34, MIX[(spin + Math.round(y / 200)) % 6], d);
  bubbles(g, [[90, 300, 22], [130, 245, 16], [95, 200, 13]]);
  star(orange, g, 420, 830, 48, 5, 0.5, spin); shell(g, 700, 850, 40, blush);
  if (fine) {
    for (const [x, y] of [[850, 260], [940, 250], [100, 640]]) minnow(g, x, y, 24, MIX[(spin + x) % 6 | 0], x < 500 ? 1 : -1);
    coral(violet, g, 930, 830, 70); rock(grey, g, 560, 850, 80, 60); shell(g, 290, 850, 32, sun); weed(lime, g, 230, 800, 130, 22, -1);
    layer(g, 'body');
    for (const [x, y] of [[520, 330], [590, 345], [660, 370]]) fill(skin, g, x, y, 17);
    layer(g);
  }
}
function octopus(g, rng, big, fine) {
  const spin = int(rng, 0, 2), skin = [rose, orange, violet][spin];
  rock(grey, g, 130, 800, 110, 210); rock(grey, g, 1080, 800, 100, 260);
  ground(sand, g, 770, 26);
  if (!big) { weed(green, g, 90, 660, 330, 30); weed(green, g, 1125, 610, 320, 30, -1); }
  // eight arms, four to a side, the back pair first
  const arms = [
    [[500, 420], [330, 300], [130, 420], [220, 230]], [[490, 470], [280, 470], [260, 660], [90, 540]],
    [[520, 500], [420, 640], [240, 640], [170, 780]], [[570, 520], [590, 720], [360, 700], [400, 830]],
  ];
  const mirror = a => a.map(([x, y]) => [W - x, y]);
  layer(g, 'body');
  for (const a of arms) for (const arm of [a, mirror(a)]) {
    tube(skin, g, arm, 112, 34);
    if (!big) for (const t of fine ? [0.45, 0.58, 0.71, 0.84] : [0.55, 0.78]) { const [x, y] = along(arm, t); fill(blush, g, x, y, fine ? 24 - t * 16 : 30 - t * 20); }
  }
  trace(skin, g, [450, 520], [350, 430, 340, 100, 600, 100], [860, 100, 850, 430, 750, 520], [600, 590, 450, 520]);
  for (const d of [-1, 1]) { eye(g, 600 + d * 85, 330, 68, -d * 0.1, 0.1); fill(blush, g, 600 + d * 160, 430, 42, 28); }
  grin(g, 600, 410, 62, 0.45, Math.PI - 0.45);
  if (!big) for (const [x, y, r] of fine ? [[520, 180, 30], [610, 150, 22], [690, 200, 34], [600, 225, 18], [460, 250, 20], [750, 285, 19]] : [[520, 190, 34], [690, 205, 28]]) fill(blush, g, x, y, r);
  layer(g);
  shell(g, 600, 855, big ? 60 : 46, sun);
  if (big) return;
  bubbles(g, [[330, 130, 24], [280, 80, 16], [890, 140, 20], [930, 90, 14]]);
  minnow(g, 160, 120, 40, lime); minnow(g, 1040, 180, 40, sun, -1);
  if (fine) { minnow(g, 325, 235, 26, teal, -1); minnow(g, 875, 235, 26, orange); star(orange, g, 110, 835, 40); shell(g, 860, 855, 34, lilac); coral(teal, g, 1090, 840, 62); }
}
function squid(g, rng, big, fine) {
  const spin = int(rng, 0, 2), skin = [blush, lilac, orange][spin];
  depths(g, big);
  grow(g, 665, 420, 0.9, -0.45, () => {
    // fins at the pointed end, arms trailing to the left
    // two long tentacles with club ends
    for (const d of [-1, 1]) {
      tube(skin, g, [[-60, d * 40], [-260, d * 40], [-270, d * 280], [-500, d * 215]], 34, 30);
      at(g, -525, d * 208, 1, -d * 0.3, () => fill(skin, g, 0, 0, 62, 36));
    }
    // eight shorter arms
    for (const k of [-1, 1, -0.72, 0.72, -0.44, 0.44, -0.15, 0.15]) tube(skin, g, [[-40, k * 70], [-160, k * 80], [-200, k * 215 + 20], [-330 - (1 - Math.abs(k)) * 70, k * 185 + Math.sign(k) * 12]], 46, 22);
    trace(skin, g, [250, -90], [420, -235], [480, -110, 550, 0], [480, 110, 420, 235], [250, 90]);
    trace(skin, g, [30, -105], [200, -150, 390, -90, 545, 0], [390, 90, 200, 150, 30, 105]);
    fill(skin, g, 10, 0, 112, 122);
    for (const d of [-1, 1]) eye(g, 30, d * 58, 52, 0.05, -d * 0.05);
    at(g, -60, 0, 1, Math.PI / 2, () => grin(g, 0, 0, 30, 0.5, Math.PI - 0.5));
    if (!big) for (const [x, y, r] of fine ? [[190, -60, 24], [250, 30, 30], [330, -35, 20], [380, 30, 16], [170, 55, 18]] : [[230, -30, 34], [340, 30, 24]]) fill(cream, g, x, y, r);
  });
  ground(sand, g, 835, 14);
  if (big) return;
  bubbles(g, [[1080, 540, 24], [1125, 480, 16], [190, 140, 22], [250, 90, 14]]);
  minnow(g, 960, 640, 44, teal, -1); minnow(g, 1070, 720, 34, sun, -1);
  weed(green, g, 1140, 855, 190, 26); rock(grey, g, 800, 865, 100, 70);
  if (fine) { minnow(g, 850, 700, 28, lime, -1); minnow(g, 330, 180, 32, rose); star(orange, g, 110, 835, 38); shell(g, 380, 862, 32, blush); coral(rose, g, 640, 858, 54); }
}
function seaturtle(g, rng, big, fine) {
  const spin = int(rng, 0, 2);
  depths(g, big);
  ground(sand, g, 800, 24);
  coral(rose, g, 1060, 815, big ? 120 : 100);
  layer(g, 'body');
  at(g, 565, 420, 1, -0.28, () => {
    const skin = '#a6da78';
    // back flippers, then front, head last
    for (const d of [-1, 1]) {
      trace(skin, g, [-190, d * 110], [-300, d * 140, -390, d * 230], [-330, d * 290, -230, d * 250], [-160, d * 210, -120, d * 150]);
      trace(skin, g, [60, d * 160], [150, d * 310, 60, d * 390, -110, d * 410], [-60, d * 330, -60, d * 250, -80, d * 160]);
      if (!big) for (const [x, y, r] of fine ? [[50, 250, 28], [35, 315, 24], [-10, 360, 19], [-300, 230, 24]] : [[35, 270, 30], [-295, 225, 26]]) fill(lime, g, x, d * y, r);
    }
    sides(skin, g, -235, -68, -405, 0, -235, 68);
    trace(skin, g, [210, -70], [290, -60, 300, -105, 370, -105], [480, -100, 490, 100, 370, 105], [300, 105, 290, 60, 210, 70]);
    for (const d of [-1, 1]) eye(g, 395, d * 52, 34, 0.2, 0);
    grin(g, 415, 0, 36, -0.8, 0.8);
    fill(forest, g, 0, 0, 275, 205);
    fill(green, g, 0, 0, 230, 165);
    const hex = (x, y, r, colour) => form(colour, g, p => { for (let i = 0; i < 6; i++) p.lineTo(x + Math.cos(i / 6 * TAU) * r, y + Math.sin(i / 6 * TAU) * r); });
    for (const x of [-138, 0, 138]) hex(x, 0, 68, wood);
    if (!big) for (const d of [-1, 1]) for (const x of [-70, 70]) hex(x, d * 108, 50, amber);
    if (fine) { for (const x of [-138, 0, 138]) hex(x, 0, 32, sun); for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; line(g, p => { p.moveTo(Math.cos(a) * 230, Math.sin(a) * 165); p.lineTo(Math.cos(a) * 275, Math.sin(a) * 205); }); } }
  });
  layer(g);
  weed(green, g, 110, 810, 250); weed(forest, g, 180, 830, 170, 26, -1);
  if (big) return;
  bubbles(g, [[1070, 130, 26], [1010, 90, 16], [1100, 210, 14], [80, 90, 18]]);
  minnow(g, 160, 170, 40, orange); minnow(g, 1040, 520, 40, sun, -1); minnow(g, 110, 500, 32, rose);
  star(orange, g, 400, 840, 44, 5, 0.5, spin); shell(g, 780, 850, 40, blush);
  if (fine) { minnow(g, 280, 130, 28, teal); minnow(g, 940, 640, 28, violet, -1); coral(violet, g, 620, 850, 56); shell(g, 290, 855, 30, sun); rock(grey, g, 900, 865, 70, 50); }
}
function seahorse(g, rng, big, fine) {
  const spin = int(rng, 0, 2), skin = [sun, orange, pink][spin];
  depths(g, big);
  ground(sand, g, 800, 24);
  // the weed its tail holds
  trace(green, g, [455, 830], [380, 700, 520, 620, 440, 480], [390, 370, 450, 300, 420, 220], [520, 280, 480, 390, 525, 470], [610, 620, 470, 700, 545, 830]);
  coral(rose, g, 130, 820, big ? 140 : 120); coral(violet, g, 1060, 825, big ? 130 : 100);
  layer(g, 'body');
  // back fin
  trace(amber, g, [690, 400], [800, 330, 870, 390], [830, 420, 885, 460], [830, 480, 850, 540], [780, 540, 700, 520]);
  if (!big) for (const [x, y] of [[850, 400], [862, 466], [830, 525]]) line(g, p => { p.moveTo(710, 460); p.lineTo(x - 15, y); });
  // curled tail
  const tail = [[660, 560], [720, 800], [430, 850], [420, 710]], curl = [[420, 710], [415, 620], [540, 620], [525, 690]];
  tube(skin, g, curl, 58, 30);
  tube(skin, g, tail, 140, 58);
  // head and snout
  trace(skin, g, [540, 190], [440, 210, 330, 270], [285, 290], [270, 330, 300, 350], [320, 355], [420, 320, 500, 330], [600, 340, 640, 250]);
  for (const [x, y, t] of [[560, 118, -0.5], [620, 105, 0], [678, 122, 0.5]]) fill(skin, g, x, y, 26, 44, t);
  // chest and belly
  trace(skin, g, [560, 310], [640, 300, 640, 280], [760, 330, 750, 480], [740, 590, 690, 650], [600, 640], [540, 590, 490, 510], [480, 390, 560, 310]);
  trace(cream, g, [560, 312], [480, 390, 490, 510], [540, 590, 610, 640], [570, 560, 565, 470], [560, 380, 620, 305]);
  for (const k of big ? [430, 530] : [370, 420, 470, 520, 575]) line(g, p => { p.moveTo(488 + Math.abs(k - 450) * 0.18, k); p.quadraticCurveTo(530, k + 22, 568, k + 6); });
  fill(skin, g, 600, 225, 118, 112);
  eye(g, 580, 205, 48, -0.15, 0.05);
  grin(g, 530, 262, 38, 0.5, 2.3);
  fill(blush, g, 645, 265, 28, 19);
  layer(g);
  if (big) return;
  layer(g, 'body');
  for (const [x, y, r] of fine ? [[690, 360, 17], [710, 420, 22], [700, 500, 19], [660, 560, 15], [630, 355, 14]] : [[690, 390, 22], [690, 500, 22]]) fill(amber, g, x, y, r);
  layer(g);
  layer(g, 'body');
  for (const t of fine ? [0.3, 0.45, 0.6, 0.75] : [0.4, 0.65]) { const a = along(tail, t - 0.02), b = along(tail, t + 0.02), h = Math.atan2(b[1] - a[1], b[0] - a[0]), [x, y] = along(tail, t), w = 70 - 41 * t; line(g, p => { p.moveTo(x - Math.sin(h) * w, y + Math.cos(h) * w); p.lineTo(x + Math.sin(h) * w, y - Math.cos(h) * w); }); }
  layer(g);
  bubbles(g, [[240, 250, 22], [200, 180, 15], [240, 120, 11], [960, 180, 20]]);
  minnow(g, 190, 420, 42, teal); minnow(g, 990, 320, 42, lime, -1);
  star(orange, g, 790, 845, 46, 5, 0.5, spin); shell(g, 300, 850, 38, lilac);
  if (fine) { minnow(g, 1080, 520, 28, rose, -1); minnow(g, 130, 140, 28, orange); minnow(g, 940, 560, 30, sun, -1); weed(forest, g, 260, 820, 180, 24, -1); weed(lime, g, 940, 830, 180, 24); rock(grey, g, 650, 865, 70, 46); }
}
function crabpage(g, rng, big, fine) {
  const spin = int(rng, 0, 2), skin = [red, orange, rose][spin];
  sunny(g, 1060, 130, big ? 75 : 62);
  if (!big) { swell(blue, g, 340, 7, 30); cloud(g, 180, 130, 90); cloud(g, 600, 110, 60); }
  swell(sand, g, 520, 2, 50);
  // four walking legs a side
  for (const d of [-1, 1]) {
    const X = x => 600 + d * x;
    for (const [sx, sy, kx, ky, tx, ty] of [[190, 500, 420, 430, 500, 560], [200, 545, 440, 525, 505, 670], [185, 590, 405, 615, 455, 760], [150, 620, 320, 700, 340, 820]]) {
      tube(skin, g, [[X(sx), sy], [X((sx + kx) / 2), (sy + ky) / 2 - 15], [X(kx - 15), ky], [X(kx), ky]], 56, 46);
      tube(skin, g, [[X(kx), ky], [X((kx + tx) / 2 + 20), (ky + ty) / 2 - 20], [X(tx), ty - 20], [X(tx), ty]], 48, 32);
    }
    // arm and claw
    tube(skin, g, [[X(170), 480], [X(310), 450], [X(370), 390], [X(345), 300]], 70, 62);
    trace(skin, g, [X(345), 340], [X(230), 320, X(230), 150, X(330), 100], [X(345), 180, X(370), 215], [X(380), 150, X(420), 130], [X(500), 250, X(440), 340, X(345), 340]);
  }
  for (const d of [-1, 1]) tube(skin, g, [[600 + d * 70, 450], [600 + d * 75, 380], [600 + d * 85, 340], [600 + d * 90, 295]], 66, 60);
  trace(skin, g, [360, 530], [370, 380, 600, 390], [830, 380, 840, 530], [820, 680, 600, 690], [380, 680, 360, 530]);
  for (const d of [-1, 1]) { eye(g, 600 + d * 92, 270, 56, -d * 0.1, 0.12); fill(blush, g, 600 + d * 140, 560, 38, 24); }
  trace(deep, g, [525, 540], [600, 570, 675, 540], [660, 625, 600, 625], [540, 625, 525, 540]);
  if (!big) for (const [x, y, r] of fine ? [[470, 480, 24], [520, 445, 17], [730, 480, 24], [680, 445, 17], [600, 455, 20], [440, 545, 16], [760, 545, 16]] : [[480, 475, 26], [720, 475, 26]]) fill(amber, g, x, y, r);
  star(amber, g, 130, 800, big ? 70 : 52, 5, 0.5, spin);
  if (big) { shell(g, 1090, 830, 64, lilac); return; }
  shell(g, 1090, 830, 48, lilac); shell(g, 600, 835, 42, blush);
  for (const [x, y, r] of [[240, 850, 17], [960, 850, 20], [70, 665, 22]]) fill(grey, g, x, y, r);
  if (fine) { shell(g, 1110, 620, 34, sun); shell(g, 470, 860, 26, sun); star(rose, g, 760, 835, 32); for (const [x, y] of [[80, 730], [1140, 730], [870, 860], [330, 865]]) fill(wood, g, x, y, 17, 13); weed(green, g, 40 + 50, 520, 90, 18); weed(green, g, 1120, 520, 90, 18, -1); }
}
function hermitcrab(g, rng, big, fine) {
  const spin = int(rng, 0, 2), house = [wood, lilac, amber][spin], skin = [orange, red, orange][spin];
  sunny(g, 120, 125, big ? 70 : 58);
  swell(teal, g, 450, big ? 3 : 6, 30);
  swell(sand, g, 590, 2, 40);
  // the shell, then the crab coming out of it
  // spiral shell: whorls up to a point
  for (const [x, y, rx, ry, t] of [[1015, 240, 46, 38, -0.6], [960, 300, 92, 70, -0.6], [885, 385, 150, 118, -0.55]]) fill(house, g, x, y, rx, ry, t);
  fill(house, g, 760, 530, 265, 215, -0.45);
  fill(cream, g, 620, 610, 135, 165, 0.5);
  if (!big) {
    for (const [x, y, r] of [[790, 520, 150], [900, 400, 80]]) line(g, p => p.arc(x, y, r, -1.3, 1.9));
    for (const [x, y, r] of fine ? [[730, 390, 30], [850, 480, 26], [800, 640, 32], [905, 580, 22], [885, 335, 20], [955, 285, 15], [690, 345, 18]] : [[740, 395, 34], [820, 620, 36]]) fill(snow, g, x, y, r);
  }
  // two legs and two eye stalks, the body over their tops
  tube(skin, g, [[540, 640], [530, 700], [510, 760], [495, 815]], 70, 40);
  tube(skin, g, [[600, 640], [670, 650], [740, 720], [750, 800]], 70, 40);
  for (const [x, y, ex, ey] of [[440, 560, 415, 345], [540, 560, 565, 325]]) {
    tube(skin, g, [[x, y], [x, y - 80], [ex, ey + 100], [ex, ey]], 56, 50);
    eye(g, ex, ey, 55, -0.2, 0.05);
  }
  fill(skin, g, 495, 585, 150, 112);
  for (const x of [405, 585]) fill(blush, g, x, 590, 28, 19);
  grin(g, 495, 585, 42, 0.5, Math.PI - 0.5);
  // the two claws, one big and one small
  const claw = (x, y, s, turn) => grow(g, x, y, s, turn, () => trace(skin, g, [90, -10], [50, -95, -80, -100, -150, -30], [-80, -20, -55, -5], [-90, 10, -140, 30], [-70, 110, 60, 90, 90, -10]));
  claw(295, 640, 1.15, -0.1);
  claw(385, 752, 0.85, -0.1);
  if (big) { shell(g, 1050, 840, 70, blush); return; }
  cloud(g, 700, 120, 90);
  shell(g, 1060, 850, 46, blush); star(red, g, 130, 830, 48, 5, 0.5, spin);
  for (const [x, y, r] of [[890, 835, 20], [570, 855, 16], [1100, 660, 22]]) fill(grey, g, x, y, r);
  if (fine) { cloud(g, 360, 210, 60); shell(g, 80, 660, 32, sun); shell(g, 790, 860, 30, lilac); weed(green, g, 1140, 620, 120, 22, -1); weed(forest, g, 1085, 625, 90, 18); for (const [x, y] of [[230, 750], [990, 760], [180, 580]]) fill(wood, g, x, y, 17, 13); minnow(g, 900, 180, 22, coal, -1); }
}
function lobster(g, rng, big, fine) {
  const spin = int(rng, 0, 2), skin = [red, deep, red][spin];
  if (!big) { depths(g, big); rock(grey, g, 140, 870, 110, 250); rock(grey, g, 1060, 870, 115, 300); }
  // feelers
  for (const d of [-1, 1]) tube(skin, g, [[600 + d * 50, 290], [600 + d * 80, 40], [600 + d * 320, 30], [600 + d * 540, 90]], 26, 16);
  // four walking legs a side
  for (const d of [-1, 1]) for (const [y, ex, ey] of [[475, 340, 490], [530, 320, 605], [580, 270, 705]]) tube(skin, g, [[600 + d * 80, y], [600 + d * 200, y - 40], [600 + d * (ex - 40), ey - 70], [600 + d * ex, ey]], 48, 30);
  // tail fan and rings
  for (const t of [-0.95, 0.95, 0]) at(g, 600, 735, 1, t, () => fill(skin, g, 0, 66, 52, 74));
  for (const [y, w] of [[725, 78], [665, 94], [600, 108]]) trace(skin, g, [600 - w, y - 45], [600, y - 75, 600 + w, y - 45], [600 + w * 0.95, y + 30], [600, y + 65, 600 - w * 0.95, y + 30]);
  // arms and great claws
  for (const d of [-1, 1]) {
    const X = x => 600 + d * x;
    tube(skin, g, [[X(90), 390], [X(220), 410], [X(290), 360], [X(280), 290]], 62, 54);
    trace(skin, g, [X(275), 325], [X(160), 300, X(170), 130, X(270), 55], [X(280), 150, X(300), 190], [X(300), 100, X(370), 75], [X(480), 190, X(400), 330, X(275), 325]);
  }
  trace(skin, g, [485, 560], [450, 420, 500, 280], [540, 215, 600, 210], [660, 215, 700, 280], [750, 420, 715, 560], [600, 600, 485, 560]);
  for (const d of [-1, 1]) { eye(g, 600 + d * 68, 275, 50, -d * 0.1, 0.1); fill(blush, g, 600 + d * 82, 375, 28, 19); }
  grin(g, 600, 355, 48, 0.55, Math.PI - 0.55);
  line(g, p => { p.moveTo(485, 450); p.quadraticCurveTo(600, 500, 715, 450); });
  if (!big) for (const [x, y, r] of fine ? [[600, 520, 24], [540, 505, 17], [660, 505, 17], [600, 665, 20], [600, 730, 16], [545, 610, 15], [655, 610, 15]] : [[600, 525, 30], [600, 670, 22]]) fill(orange, g, x, y, r);
  if (big) { star(amber, g, 140, 790, 80, 5, 0.5, spin); shell(g, 1060, 830, 70, lilac); return; }
  star(amber, g, 140, 790, 52, 5, 0.5, spin); shell(g, 1060, 810, 50, lilac);
  weed(green, g, 70, 620, 260, 26); weed(green, g, 1135, 580, 260, 26, -1);
  bubbles(g, [[130, 250, 24], [100, 180, 15], [1080, 270, 20], [1110, 200, 13]]);
  minnow(g, 160, 420, 36, sun); minnow(g, 1040, 430, 36, teal, -1);
  if (fine) { coral(rose, g, 310, 860, 70); coral(violet, g, 900, 865, 70); minnow(g, 210, 320, 24, lime); minnow(g, 990, 340, 24, orange, -1); shell(g, 420, 860, 30, sun); shell(g, 780, 862, 30, blush); }
}
function jellyfish(g, rng, big, fine) {
  const spin = int(rng, 0, 2), skin = [pink, lilac, aqua][spin], trim = [lilac, pink, lilac][spin];
  if (!big) depths(g, big);
  const jelly = (x, y, s, colour, edge, main) => grow(g, x, y, s, main ? 0 : 0.2, () => {
    if (main) layer(g, 'body');
    for (const [dx, sway] of (main ? [[-190, -1], [190, 1], [-105, 1], [105, -1]] : [[-190, -1], [190, 1]])) tube(edge, g, [[dx, 0], [dx + sway * (main ? 110 : 40), 140], [dx - sway * (main ? 100 : 30), 280], [dx + sway * 30, main ? 440 : 420]], main ? 34 : 76, main ? 22 : 62);
    for (const [dx, sway] of [[-45, -1], [45, 1]]) {
      const arm = [[dx, -10], [dx + sway * 140, 110], [dx - sway * 80, 230], [dx + sway * 50, main ? 370 : 240]];
      tube(colour, g, arm, main ? 84 : 100, main ? 28 : 66);
      if (main && !big) line(g, p => { p.moveTo(...arm[0]); p.bezierCurveTo(...arm[1], ...arm[2], ...arm[3]); });
    }
    form(colour, g, p => {
      p.moveTo(-250, 0); p.bezierCurveTo(-250, -350, 250, -350, 250, 0);
      for (let i = 0; i < 6; i++) p.quadraticCurveTo(250 - (i + 0.5) * 500 / 6, 62, 250 - (i + 1) * 500 / 6, 0);
    });
    for (const d of [-1, 1]) { eye(g, d * 75, -105, 50, -d * 0.1, 0.1); fill(blush, g, d * 150, -55, 34, 21); }
    grin(g, 0, -62, 38, 0.45, Math.PI - 0.45);
    if (!big) for (const [dx, dy, r] of fine && main ? [[-140, -175, 26], [-60, -215, 20], [30, -200, 30], [125, -180, 23], [190, -100, 17], [-195, -95, 17]] : [[-100, -190, 30], [70, -200, 34]]) fill(main ? edge : orange, g, dx, dy, r);
    if (main) layer(g);
  });
  if (big) jelly(600, 340, 1.1, skin, trim, true);
  else { jelly(470, 340, 1.05, skin, trim, true); jelly(985, 250, 0.45, sun, sun, false); if (fine) jelly(140, 560, 0.36, aqua, aqua, false); }
  ground(sand, g, 835, 14);
  rock(grey, g, 1060, 868, 100, big ? 110 : 90); weed(green, g, 140, 855, big ? 230 : 150, 30);
  if (big) return;
  bubbles(g, [[130, 140, 28], [180, 80, 16], [820, 80, 20], [1110, 500, 24], [1070, 570, 15]]);
  minnow(g, 940, 640, 46, orange, -1); minnow(g, 130, 330, 38, teal);
  star(orange, g, 850, 835, 50); shell(g, 340, 845, 46, blush);
  if (fine) { minnow(g, 1080, 730, 28, lime, -1); minnow(g, 860, 520, 24, violet, -1); coral(rose, g, 230, 865, 60); coral(teal, g, 960, 865, 48); rock(grey, g, 640, 870, 60, 38); }
}
function starfish(g, rng, big, fine) {
  const spin = int(rng, 0, 2), skin = [orange, rose, amber][spin];
  // a rock pool seen from above: sand, a ring of stones, clear water
  trace(water, g, [160, 450], [150, 120, 600, 130], [1060, 110, 1045, 450], [1060, 790, 600, 775], [150, 790, 160, 450]);
  if (!big) trace(aqua, g, [240, 450], [230, 190, 600, 200], [980, 180, 965, 450], [980, 720, 600, 705], [230, 720, 240, 450]);
  const stones = big ? 9 : fine ? 17 : 13;
  for (let i = 0; i < stones; i++) {
    const a = (i + spin * 0.3) / stones * TAU, x = 600 + Math.cos(a) * 480, y = 450 + Math.sin(a) * 355;
    fill([grey, slate, wood][(i + spin) % 3], g, x, y, (big ? 112 : fine ? 68 : 86) + (i % 2) * 8, big ? 66 : (fine ? 52 : 58) + (i % 3) * 5, a + Math.PI / 2);
  }
  const R = big ? 300 : 270, turn = (spin - 1) * 0.16;
  const arm = i => turn + i / 5 * TAU - Math.PI / 2;
  form(skin, g, p => {
    for (let i = 0; i < 5; i++) {
      const a = arm(i), pt = (d, off) => [600 + Math.cos(a + off) * d, 455 + Math.sin(a + off) * d];
      if (!i) p.moveTo(...pt(R * 0.45, -TAU / 10));
      p.quadraticCurveTo(...pt(R * 0.62, -0.28), ...pt(R * 0.93, -0.16));
      p.quadraticCurveTo(...pt(R * 1.12, 0), ...pt(R * 0.93, 0.16));
      p.quadraticCurveTo(...pt(R * 0.62, 0.28), ...pt(R * 0.45, TAU / 10));
    }
  });
  if (!big) for (let i = 0; i < 5; i++) for (const k of fine ? [0.55, 0.72, 0.88] : [0.65, 0.86]) fill(sun, g, 600 + Math.cos(arm(i)) * R * k, 455 + Math.sin(arm(i)) * R * k, 27 - k * 13);
  for (const d of [-1, 1]) { eye(g, 600 + d * 52, 420, 40, -d * 0.1, 0.1); fill(blush, g, 600 + d * 94, 482, 24, 16); }
  grin(g, 600, 472, 40, 0.4, Math.PI - 0.4);
  shell(g, 310, 650, big ? 72 : 52, lilac);
  if (big) { coral(rose, g, 890, 690, 90); return; }
  // an anemone and a little visitor
  for (const t of [-1.2, -0.6, 0, 0.6, 1.2]) tube(rose, g, [[890, 670], [890 + t * 30, 610], [890 + t * 70, 570], [890 + t * 95, 520 + Math.abs(t) * 40]], 34, 26);
  fill(deep, g, 890, 665, 62, 38);
  weed(green, g, 280, 350, 130, 24); weed(forest, g, 330, 330, 90, 20, -1);
  minnow(g, 880, 260, 40, sun, -1);
  for (const [x, y, r] of [[360, 210, 18], [410, 180, 12], [950, 470, 15]]) fill(pale, g, x, y, r);
  for (const [x, y, c] of [[70, 80, blush], [1130, 820, sun]]) shell(g, x, y, 34, c);
  if (fine) { minnow(g, 300, 500, 26, orange); shell(g, 600, 695, 30, sun); shell(g, 1125, 90, 30, lilac); star(rose, g, 80, 830, 40); for (const [x, y] of [[190, 70], [1010, 60], [180, 850], [1000, 855], [55, 450], [1150, 450]]) fill(wood, g, x, y, 17, 13); weed(green, g, 500, 735, 80, 18); }
}
function seal(g, rng, big, fine) {
  const spin = int(rng, 0, 2), coat = [slate, grey, wood][spin];
  sunny(g, 1060, 130, big ? 74 : 60);
  swell(blue, g, 500, big ? 4 : 7, 30);
  // a lighthouse on the far point
  if (!big) {
    at(g, -62, 0, 1, 0, () => {
      rock(wood, g, 172, 530, 84, 90);
      sides(snow, g, 112, 470, 135, 230, 200, 230, 225, 470);
      sides(red, g, 124, 360, 130, 300, 206, 300, 213, 360);
      sides(sun, g, 137, 230, 137, 180, 198, 180, 198, 230);
      sides(red, g, 122, 180, 167, 130, 213, 180);
    });
    cloud(g, 420, 120, 90); if (fine) cloud(g, 780, 220, 65);
  }
  rock(grey, g, 600, 800, 560, 230);
  // hind flippers, body, head up
  trace(coat, g, [920, 600], [1000, 540, 1100, 450], [1150, 460, 1135, 510], [1165, 535, 1130, 570], [1150, 620, 1100, 630], [1030, 620, 960, 690]);
  trace(coat, g, [360, 270], [520, 280, 600, 440], [760, 470, 970, 600], [1000, 690, 850, 710], [600, 760, 380, 700], [250, 640, 270, 440]);
  trace(cream, g, [300, 450], [430, 520, 520, 620], [620, 700, 760, 725], [520, 750, 380, 700], [270, 640, 300, 450]);
  trace(coat, g, [520, 590], [640, 610, 720, 700, 720, 780], [680, 790, 650, 765], [610, 780, 590, 745], [550, 750, 540, 715], [480, 670, 520, 590]);
  fill(coat, g, 370, 345, 155, 145);
  for (const d of [-1, 1]) eye(g, 340 + d * 68, 305, 46, -d * 0.1 - 0.1, 0.05);
  fill(cream, g, 280, 405, 58, 46); fill(cream, g, 375, 405, 58, 46);
  fill(coal, g, 327, 370, 34, 24);
  grin(g, 327, 430, 30, 0.3, Math.PI - 0.3);
  for (const d of [-1, 1]) for (const k of [-1, 0, 1]) line(g, p => { p.moveTo(327 + d * 75, 405 + k * 16); p.quadraticCurveTo(327 + d * 115, 397 + k * 24, 327 + d * 145, 408 + k * 34); });
  if (!big) for (const [x, y, rx, ry] of fine ? [[600, 530, 36, 24], [700, 550, 24, 17], [780, 610, 40, 26], [870, 620, 20, 15], [680, 620, 18, 14], [520, 440, 22, 17]] : [[650, 540, 44, 28], [810, 610, 36, 24]]) fill(coat, g, x, y, rx, ry, 0.4);
  swell(teal, g, 790, big ? 3 : 7, 36);
  if (big) return;
  minnow(g, 200, 835, 36, orange); minnow(g, 900, 840, 36, sun, -1);
  star(orange, g, 990, 740, 52, 5, 0.5, spin); shell(g, 170, 735, 34, blush);
  if (fine) { minnow(g, 500, 840, 30, lilac); bubbles(g, [[330, 830, 16], [690, 835, 19], [1090, 830, 14]]); weed(green, g, 90, 760, 110, 20); weed(forest, g, 1110, 750, 120, 22, -1); minnow(g, 750, 130, 22, coal, -1); }
}
function walrus(g, rng, big, fine) {
  const spin = int(rng, 0, 2), coat = [wood, brown, wood][spin];
  trace(grey, g, [24, 620], [190, 300], [290, 430], [360, 380], [500, 620]);
  trace(grey, g, [720, 620], [930, 250], [1060, 450], [1120, 400], [1176, 620]);
  if (!big) { sides(snow, g, 133, 405, 190, 300, 270, 405, 225, 390, 190, 425, 165, 395); sides(snow, g, 847, 385, 930, 250, 1017, 382, 970, 360, 930, 405, 895, 368); }
  swell(blue, g, 590, big ? 4 : 7, 26);
  trace(snow, g, [70, 700], [200, 660], [1000, 650], [1140, 700], [1090, 800], [120, 810]);
  if (!big) line(g, p => { p.moveTo(70, 700); p.lineTo(220, 740); p.lineTo(980, 735); p.lineTo(1140, 700); });
  // body and flippers
  trace(coat, g, [400, 250], [330, 400, 250, 560], [210, 720, 420, 750], [600, 780, 780, 750], [990, 720, 950, 560], [870, 400, 800, 250]);
  for (const d of [-1, 1]) {
    const X = x => 600 + d * x;
    trace(coat, g, [X(230), 520], [X(350), 590, X(440), 730], [X(420), 780, X(370), 760], [X(340), 790, X(300), 765], [X(260), 780, X(230), 740], [X(180), 650, X(190), 570]);
  }
  fill(coat, g, 600, 290, 220, 195);
  for (const d of [-1, 1]) { eye(g, 600 + d * 100, 210, 46, -d * 0.1, 0.1); line(g, p => { p.moveTo(600 + d * 55, 160); p.quadraticCurveTo(600 + d * 105, 128, 600 + d * 150, 158); }); }
  // long tusks under a great bushy muzzle
  for (const d of [-1, 1]) tube(snow, g, [[600 + d * 60, 400], [600 + d * 75, 480], [600 + d * 90, 560], [600 + d * 70, 650]], 58, 14);
  fill(cream, g, 510, 360, 105, 80); fill(cream, g, 690, 360, 105, 80);
  trace(coal, g, [545, 285], [600, 260, 655, 285], [640, 340, 600, 340], [560, 340, 545, 285]);
  for (const d of [-1, 1]) for (const [dx, dy] of big ? [[90, 0], [55, 40]] : [[55, -10], [105, -5], [150, 5], [70, 30], [120, 35], [90, 62]]) dot(g, 600 + d * dx, 355 + dy, 7);
  if (!big) for (const k of [0, 1]) line(g, p => { p.moveTo(440 - k * 45, 540 + k * 80); p.quadraticCurveTo(600, 610 + k * 85, 760 + k * 45, 540 + k * 80); });
  swell(teal, g, 800, big ? 3 : 7, 30);
  if (big) return;
  cloud(g, 180, 120, 85); cloud(g, 640, 62, 50);
  minnow(g, 220, 840, 34, orange); minnow(g, 960, 840, 34, sun, -1);
  if (fine) { minnow(g, 520, 845, 28, lilac); minnow(g, 750, 840, 28, rose, -1); for (const [x, y] of [[1090, 130], [320, 200], [840, 130], [1000, 80], [90, 260]]) star(snow, g, x, y, 26, 5, 0.5); bubbles(g, [[90, 850, 14], [370, 850, 17], [1110, 850, 14]]); }
}
function mantaray(g, rng, big, fine) {
  const spin = int(rng, 0, 2);
  depths(g, big);
  ground(sand, g, 805, 24);
  coral(rose, g, 150, 815, big ? 130 : 105); coral(violet, g, 1050, 815, big ? 130 : 105);
  // seen from below: wide wings, two head fins, a thin tail
  layer(g, 'body');
  at(g, 600, 400, 1, (spin - 1) * 0.1, () => {
    tube(coal, g, [[0, 150], [20, 280], [130, 300], [230, 420]], 46, 16);
    trace(coal, g, [-105, -185], [-260, -175, -390, -60, -560, -130], [-500, 40, -330, 80], [-200, 110, -90, 210], [0, 240, 90, 210], [200, 110, 330, 80], [500, 40, 560, -130], [390, -60, 260, -175, 105, -185]);
    for (const d of [-1, 1]) trace(coal, g, [d * 105, -185], [d * 150, -250, d * 130, -315], [d * 90, -335, d * 75, -300], [d * 50, -250, d * 45, -185]);
    trace(snow, g, [-105, -185], [0, -165, 105, -185], [170, -110, 340, -50], [190, 30, 80, 180], [0, 205, -80, 180], [-190, 30, -340, -50], [-170, -110, -105, -185]);
    for (const d of [-1, 1]) eye(g, d * 112, -175, 34, 0, -0.1);
    trace(deep, g, [-72, -135], [0, -112, 72, -135], [60, -62, 0, -62], [-60, -62, -72, -135]);
    for (const d of [-1, 1]) for (const k of big ? [0, 1] : [0, 1, 2, 3, 4]) line(g, p => { p.moveTo(d * 45, -25 + k * (big ? 70 : 30)); p.quadraticCurveTo(d * 90, -12 + k * (big ? 70 : 30), d * (135 - k * 9), -34 + k * (big ? 70 : 30)); });
    if (!big) for (const d of [-1, 1]) trace(grey, g, [d * 210, -105], [d * 360, -135, d * 470, -85], [d * 350, -55, d * 210, -105]);
    if (fine) for (const d of [-1, 1]) trace(grey, g, [d * 195, -35], [d * 300, -55, d * 385, -10], [d * 280, 25, d * 195, -35]);
  });
  layer(g);
  if (big) { star(orange, g, 430, 840, 46); shell(g, 620, 852, 46, blush); return; }
  minnow(g, 170, 130, 40, sun); minnow(g, 270, 95, 28, orange); minnow(g, 960, 130, 40, lime, -1);
  minnow(g, 200, 590, 38, teal); minnow(g, 1000, 600, 38, rose, -1);
  star(orange, g, 380, 845, 42, 5, 0.5, spin); shell(g, 510, 855, 36, blush); weed(green, g, 290, 815, 170, 24); weed(green, g, 930, 820, 170, 24, -1);
  if (fine) { minnow(g, 1100, 505, 26, violet, -1); minnow(g, 95, 505, 26, orange); bubbles(g, [[420, 55, 18], [860, 80, 14], [1130, 195, 20], [70, 150, 16]]); rock(grey, g, 620, 862, 90, 60); shell(g, 740, 862, 28, lilac); }
}
function clownfish(g, rng, big, fine) {
  const spin = int(rng, 0, 2), bloomer = [pink, lilac, lime][spin], foot = [violet, rose, teal][spin];
  depths(g, big);
  ground(sand, g, 805, 24);
  // anemone arms behind the fish
  const arm = (x, y, tx, ty, w, sway) => tube(bloomer, g, [[x, y], [x + sway, y - (y - ty) * 0.35], [tx - sway, ty + (y - ty) * 0.35], [tx, ty]], w, w * 0.82);
  const back = big ? [[330, 190, 390], [470, 330, 500], [720, 880, 510], [860, 1030, 370]] : [[310, 120, 420], [370, 230, 270], [480, 340, 520], [560, 540, 570], [660, 700, 560], [740, 870, 500], [830, 980, 260], [890, 1090, 410]];
  back.forEach(([x, tx, ty], i) => arm(x, 760, tx, ty, big ? 96 : 68, i % 2 ? 70 : -70));
  // the clownfish, nose to the right
  const skin = orange;
  layer(g, 'body');
  layer(g, 'part', [375, 355, 0.14, 3]);
  trace(skin, g, [380, 330], [300, 310, 220, 220], [130, 260, 150, 350], [130, 450, 220, 480], [300, 390, 380, 380]);
  layer(g);
  trace(skin, g, [480, 220], [520, 100, 650, 130], [670, 140, 660, 170], [740, 120, 800, 200], [790, 240, 770, 250]);
  const body = [[360, 350], [420, 170, 640, 170], [860, 180, 930, 340], [920, 480, 700, 530], [480, 540, 360, 350]];
  trace(skin, g, ...body);
  // three white bands, each kept inside the body
  g.save(); g.beginPath(); g.moveTo(...body[0]); for (const s of body.slice(1)) g.quadraticCurveTo(...s); g.clip();
  trace(snow, g, [760, 150], [820, 330, 740, 540], [660, 540], [730, 330, 680, 150]);
  trace(snow, g, [560, 150], [650, 330, 560, 560], [470, 560], [540, 330, 470, 150]);
  trace(snow, g, [400, 200], [440, 350, 400, 500], [340, 500], [340, 200]);
  g.restore();
  line(g, p => { p.moveTo(...body[0]); for (const s of body.slice(1)) p.quadraticCurveTo(...s); });
  eye(g, 830, 300, 52, 0.2, 0);
  grin(g, 870, 368, 42, 0.4, 2.2);
  trace(skin, g, [600, 390], [500, 380, 470, 470], [530, 560, 650, 450], [650, 400, 600, 390]);
  if (!big) for (const d of [-40, 0, 40]) line(g, p => { p.moveTo(610, 420); p.quadraticCurveTo(560, 425 + d * 0.5, 510, 465 + d * 0.6); });
  layer(g);
  // shorter arms in front, then the foot
  const front = big ? [[360, 230, 560], [580, 610, 600], [820, 970, 560]] : [[330, 170, 590], [430, 330, 640], [520, 470, 600], [610, 620, 620], [710, 760, 590], [800, 900, 640], [860, 1030, 580]];
  front.forEach(([x, tx, ty], i) => arm(x, 780, tx, ty, big ? 104 : 72, i % 2 ? -55 : 55));
  trace(foot, g, [260, 840], [270, 700, 420, 710], [600, 670, 780, 710], [930, 700, 940, 840], [600, 880, 260, 840]);
  if (fine) for (const x of [380, 490, 600, 710, 820]) line(g, p => { p.moveTo(x, 735); p.quadraticCurveTo(x + (x - 600) * 0.12, 790, x + (x - 600) * 0.2, 845); });
  if (big) return;
  bubbles(g, [[950, 185, 21], [990, 130, 15], [225, 110, 18], [150, 150, 20]]);
  minnow(g, 340, 110, 34, sun); minnow(g, 1050, 110, 34, teal, -1);
  star(orange, g, 120, 830, 46, 5, 0.5, spin); shell(g, 1080, 845, 40, blush);
  if (fine) { coral(rose, g, 85, 760, 55); coral(teal, g, 1120, 760, 55); minnow(g, 1100, 440, 24, violet, -1); minnow(g, 100, 540, 26, lime); shell(g, 200, 865, 28, sun); shell(g, 1000, 865, 28, lilac); }
}
function pufferfish(g, rng, big, fine) {
  const spin = int(rng, 0, 2), skin = [sun, lime, amber][spin];
  if (!big) depths(g, big);
  ground(sand, g, 805, 24);
  weed(green, g, 120, 820, big ? 420 : 380, big ? 50 : 40); weed(forest, g, 1090, 830, big ? 380 : 340, big ? 50 : 40, -1);
  const R = 270, cx = 600, cy = 420;
  layer(g, 'body');
  // tail and side fins
  trace(orange, g, [820, 380], [920, 300, 990, 320], [960, 420, 1000, 530], [920, 540, 820, 460]);
  // spikes all round
  const n = big ? 10 : 14;
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * TAU, p = (d, off) => [cx + Math.cos(a + off) * d, cy + Math.sin(a + off) * d], w = big ? 0.27 : 0.2;
    trace(skin, g, p(R - 20, -w), p(R + 72, -0.05), p(R + 96, 0), p(R + 72, 0.05), p(R - 20, w));
  }
  fill(skin, g, cx, cy, R);
  trace(cream, g, [352, 520], [450, 470, 600, 480], [750, 470, 848, 520], [770, 690, 600, 690], [430, 690, 352, 520]);
  for (const d of [-1, 1]) {
    eye(g, cx + d * 105, 330, 82, -d * 0.12, 0.05);
    line(g, p => { p.moveTo(cx + d * 60, 228); p.quadraticCurveTo(cx + d * 115, 195, cx + d * 170, 232); });
    trace(orange, g, [cx + d * 215, 440], [cx + d * 320, 390, cx + d * 340, 440], [cx + d * 310, 475, cx + d * 345, 510], [cx + d * 300, 560, cx + d * 215, 505]);
    fill(blush, g, cx + d * 165, 450, 42, 28);
  }
  fill(rose, g, cx, 465, 58, 44); fill(deep, g, cx, 465, 28, 20);
  if (!big) for (const [x, y, r] of fine ? [[600, 220, 22], [530, 195, 15], [670, 195, 15], [395, 330, 19], [805, 330, 19], [520, 575, 24], [680, 575, 24], [600, 635, 20], [440, 560, 16], [760, 560, 16]] : [[600, 215, 26], [520, 580, 28], [680, 580, 28]]) fill(orange, g, x, y, r);
  layer(g);
  if (big) return;
  bubbles(g, [[230, 180, 28], [200, 110, 17], [960, 130, 22], [1010, 80, 13]]);
  minnow(g, 190, 320, 40, teal); minnow(g, 1060, 230, 36, violet, -1);
  coral(rose, g, 280, 830, 80); coral(violet, g, 930, 835, 80);
  star(orange, g, 480, 835, 54, 5, 0.5, spin); shell(g, 730, 855, 36, blush);
  if (fine) { minnow(g, 140, 500, 28, rose); minnow(g, 1070, 640, 28, sun, -1); minnow(g, 400, 100, 24, orange); rock(grey, g, 600, 868, 62, 40); shell(g, 100, 860, 28, lilac); shell(g, 1110, 862, 28, sun); }
}
function narwhal(g, rng, big, fine) {
  const spin = int(rng, 0, 2), coat = [slate, '#a9b8d8', grey][spin];
  // a quiet polar evening
  fill(cream, g, 180, 160, big ? 82 : 70);
  if (!big) for (const [x, y, r] of [[380, 90, 30], [560, 190, 24], [90, 340, 26], [660, 80, 22], ...(fine ? [[320, 260, 22], [480, 130, 18], [1140, 250, 22], [760, 180, 18]] : [])]) star(sun, g, x, y, r, 5, 0.48, spin);
  trace(grey, g, [24, 560], [150, 370], [240, 450], [330, 330], [500, 560]);
  trace(grey, g, [820, 560], [1000, 360], [1090, 470], [1176, 420], [1176, 560]);
  swell(water, g, 540, big ? 3 : 6, 30);
  layer(g, 'body');
  // tail up at the left, head and tusk to the right
  layer(g, 'part', [300, 525, 0.1, 2]);
  trace(coat, g, [250, 580], [210, 480, 180, 400], [80, 420, 50, 330, 60, 280], [130, 270, 190, 310, 210, 350], [220, 280, 280, 230, 340, 240], [350, 320, 300, 390, 250, 395], [290, 450, 370, 500]);
  layer(g);
  trace(coat, g, [240, 560], [340, 440, 500, 360, 650, 350], [830, 340, 900, 450, 890, 540], [870, 690, 620, 730, 450, 690], [330, 660, 260, 620, 240, 560]);
  trace(snow, g, [262, 604], [420, 600, 560, 590], [740, 570, 888, 545], [860, 690, 620, 730, 450, 690], [340, 665, 290, 640, 262, 604]);
  // the long twisted tusk: fat bands, each big enough to colour
  const n = big ? 3 : 4, at0 = [878, 500], at1 = [1120, 190];
  const edge = (i, side) => { const k = i / n, w = 38 - 20 * k; return [at0[0] + (at1[0] - at0[0]) * k + 0.79 * w * side, at0[1] + (at1[1] - at0[1]) * k + 0.62 * w * side]; };
  fill(cream, g, ...at1, 18, 18);
  for (let i = n - 1; i >= 0; i--) sides(i % 2 ? sun : cream, g, ...edge(i, -1), ...edge(i + 1, -1), ...edge(i + 1, 1), ...edge(i, 1));
  eye(g, 760, 470, 46, 0.15, -0.05);
  grin(g, 835, 520, 45, 0.6, 2.4);
  fill(blush, g, 750, 548, 32, 20);
  trace(coat, g, [560, 600], [620, 660, 600, 760, 500, 780], [460, 740, 470, 670], [480, 620, 560, 600]);
  if (!big) for (const [x, y, rx] of fine ? [[470, 470, 26], [560, 420, 34], [650, 450, 20], [390, 540, 22], [530, 520, 18], [640, 395, 16]] : [[500, 450, 34], [610, 420, 24]]) fill(navy, g, x, y, rx, rx * 0.72, -0.4);
  layer(g);
  swell(blue, g, 720, big ? 4 : 7, 44);
  swell(teal, g, 820, big ? 3 : 6, 30);
  if (big) return;
  for (const [x, w] of [[1040, 100], [160, 90]]) trace(snow, g, [x - w, 690], [x - w * 0.6, 625], [x + w * 0.5, 618], [x + w, 690], [x, 712, x - w, 690]);
  bubbles(g, [[950, 620, 16], [330, 720, 14]]);
  minnow(g, 250, 790, 32, orange); minnow(g, 900, 790, 32, sun, -1);
  if (fine) { minnow(g, 620, 790, 26, lilac); bubbles(g, [[90, 860, 14], [440, 855, 17], [760, 860, 14], [1100, 850, 16]]); cloud(g, 900, 110, 60); }
}

export const OCEAN = [
  page('whale', 'Humpback Whale', 'A whale blowing a big splash!', ['animals', 'nature'], sky, whale, { moves: 'swim' }),
  page('orca', 'Orca', 'The orca leaps high!', ['animals', 'nature'], sky, orca, { moves: 'swim' }),
  page('shark', 'Friendly Shark', 'A shark with a great big grin!', ['animals'], water, shark, { moves: 'swim' }),
  page('octopus', 'Octopus', 'Eight wiggly arms!', ['animals'], water, octopus, { moves: 'float' }),
  page('squid', 'Squid', 'Whoosh goes the squid!', ['animals'], night, squid),
  page('seaturtle', 'Sea Turtle', 'The turtle swims along!', ['animals', 'nature'], water, seaturtle, { moves: 'swim' }),
  page('seahorse', 'Seahorse', 'A seahorse holding on with its tail!', ['animals'], water, seahorse, { moves: 'float' }),
  page('crab', 'Crab', 'Snip snap, says the crab!', ['animals'], sky, crabpage),
  page('hermitcrab', 'Hermit Crab', 'A crab with a house on its back!', ['animals', 'nature'], sky, hermitcrab),
  page('lobster', 'Lobster', 'Look at those big claws!', ['animals'], water, lobster),
  page('jellyfish', 'Jellyfish', 'The jellyfish floats and sways!', ['animals'], night, jellyfish, { moves: 'float' }),
  page('starfish', 'Starfish', 'A starfish in a rock pool!', ['animals', 'nature'], sand, starfish),
  page('seal', 'Seal', 'A seal resting on a rock!', ['animals', 'nature'], sky, seal),
  page('walrus', 'Walrus', 'A walrus with long tusks!', ['animals', 'nature'], sky, walrus),
  page('mantaray', 'Manta Ray', 'The manta ray glides by!', ['animals'], water, mantaray, { moves: 'swim' }),
  page('clownfish', 'Clownfish', 'Peekaboo in the anemone!', ['animals'], water, clownfish, { moves: 'swim' }),
  page('pufferfish', 'Pufferfish', 'Puff! As round as a ball!', ['animals'], water, pufferfish, { moves: 'float' }),
  page('narwhal', 'Narwhal', 'A narwhal with a twisty tusk!', ['animals', 'nature'], night, narwhal, { moves: 'swim' }),
];
