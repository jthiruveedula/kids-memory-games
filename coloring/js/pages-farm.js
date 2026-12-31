// Pets and farm animals: one large friendly animal to a page.
import { int } from '../../js/engine/random.js';
import { TAU, dot, glint, layer, line } from './pen.js';
import { page, fill, flat, sides, form, star, bloom, leaf, ground, cloud, sunny, ladybird } from './season.js';

const sun = '#ffd646', amber = '#ffb52e', orange = '#ff9a2e', ginger = '#f2a65a', red = '#ee5a50';
const pink = '#ff94bb', blush = '#ffb3c0', rose = '#f26088', lilac = '#c4a1ee', violet = '#9668d2';
const blue = '#5c97e8', pale = '#c5e9ff', teal = '#46b7a6';
const lime = '#b5e05a', grass = '#a6da78', green = '#5fbc68';
const brown = '#b57c4e', dark = '#8a5a3c', wood = '#d69d62', sand = '#f4dba0', cream = '#fdf0d5', snow = '#fdfdf8';
const grey = '#cfd8e8', slate = '#a3a9bd', coal = '#6d6f86', sky = '#d9efff', wall = '#fdeccf';

// A smooth closed curve through the points; a third number of 1 keeps that point sharp.
function blob(colour, g, pts) {
  const n = pts.length, p = i => pts[(i + n) % n];
  form(colour, g, c => {
    c.moveTo(p(0)[0], p(0)[1]);
    for (let i = 0; i < n; i++) {
      const a = p(i - 1), b = p(i), d = p(i + 1), e = p(i + 2);
      const k = b[2] ? 0 : 1 / 6, m = d[2] ? 0 : 1 / 6;
      c.bezierCurveTo(b[0] + (d[0] - a[0]) * k, b[1] + (d[1] - a[1]) * k, d[0] - (e[0] - b[0]) * m, d[1] - (e[1] - b[1]) * m, d[0], d[1]);
    }
  });
}
// The same, mirrored about x = cx when d is -1.
const flip = (cx, d, pts) => pts.map(([x, y, k]) => [cx + (x - cx) * d, y, k]);
// A bent leg, neck or tail: a band along the joints, as wide as `w` says at each, with round ends.
function limb(colour, g, pts, w) {
  const left = [], right = [], last = pts.length - 1;
  const dir = i => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(last, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  pts.forEach(([x, y], i) => { const [dx, dy] = dir(i), r = w[i] / 2; left.push([x - dy * r, y + dx * r]); right.push([x + dy * r, y - dx * r]); });
  const cap = (i, s) => { const [dx, dy] = dir(i), r = w[i] * 0.42 * s; return [pts[i][0] + dx * r, pts[i][1] + dy * r]; };
  blob(colour, g, [...left, cap(last, 1), ...right.reverse(), cap(0, -1)]);
}
const curve = (g, x, y, cx, cy, ex, ey) => line(g, p => { p.moveTo(x, y); p.quadraticCurveTo(cx, cy, ex, ey); });
// A big shining eye.
function eye(g, x, y, r) {
  dot(g, x, y, r);
  glint(g, x - r * 0.3, y - r * 0.34, r * 0.34);
}
const eyes = (g, x, y, gap, r) => { eye(g, x - gap, y, r); eye(g, x + gap, y, r); };
// A nose with a smile under it, about `s` wide.
function muzzle(g, x, y, s, colour = coal) {
  blob(colour, g, [[x - s * 0.5, y - s * 0.2], [x, y - s * 0.34], [x + s * 0.5, y - s * 0.2], [x, y + s * 0.3]]);
  line(g, p => { p.moveTo(x, y + s * 0.3); p.lineTo(x, y + s * 0.62); });
  curve(g, x - s * 0.7, y + s * 0.5, x - s * 0.32, y + s, x, y + s * 0.62);
  curve(g, x + s * 0.7, y + s * 0.5, x + s * 0.32, y + s, x, y + s * 0.62);
}
const whiskers = (g, x, y, gap, long) => { for (const d of [-1, 1]) for (const k of [-1, 0, 1]) curve(g, x + d * gap, y + k * 14, x + d * (gap + long * 0.5), y + k * 22 - 10, x + d * (gap + long), y + k * 32); };
const tuft = (g, x, y, s) => blob(green, g, [[x - s, y, 1], [x - s * 1.1, y - s, 1], [x - s * 0.35, y - s * 0.6, 1], [x, y - s * 1.5, 1], [x + s * 0.35, y - s * 0.6, 1], [x + s * 1.1, y - s, 1], [x + s, y, 1]]);
const flowers = (g, rng, spots, r = 34) => { const c = int(rng, 0, 3); spots.forEach(([x, y], i) => bloom(g, x, y, r, [pink, sun, lilac, orange][(i + c) % 4], i % 2 === c % 2 ? amber : snow, 5, rng() * 2)); };
const fence = (g, from, to, y, step) => {
  for (const k of [30, 90]) flat(wood, g, from, y + k, to - from, 30, 8);
  for (let x = from + 16; x + 58 <= to; x += step) sides(wood, g, x, y + 160, x, y + 18, x + 29, y - 16, x + 58, y + 18, x + 58, y + 160);
};
const butterfly = (g, x, y, s, a, b) => {
  for (const d of [-1, 1]) { fill(a, g, x + d * s * 0.66, y - s * 0.3, s * 0.66, s * 0.72, d * 0.6); fill(b, g, x + d * s * 0.5, y + s * 0.6, s * 0.46, s * 0.48, -d * 0.5); }
  fill(brown, g, x, y + s * 0.05, s * 0.2, s);
  for (const d of [-1, 1]) curve(g, x, y - s * 0.9, x + d * s * 0.1, y - s * 1.4, x + d * s * 0.45, y - s * 1.5);
};
// A sky with a sun and a cloud or two.
const day = (g, rng, big, sx = 1045, cx = 200) => {
  sunny(g, sx, big ? 145 : 115, big ? 82 : 60);
  if (!big) cloud(g, cx + int(rng, -30, 30), 140 + int(rng, -20, 20), 95);
};

// ---- puppy by the kennel ----
function puppy(g, rng, big, fine) {
  day(g, rng, big, 150, 450);
  ground(grass, g, 650, 22);
  sides(wood, g, 780, 760, 780, 420, 1130, 420, 1130, 760);
  if (!big) for (const y of [500, 590, 680]) line(g, p => { p.moveTo(780, y); p.lineTo(1130, y); });
  sides(red, g, 735, 440, 955, 215, 1175, 440);
  form(coal, g, p => { p.moveTo(890, 760); p.lineTo(890, 570); p.arc(975, 570, 85, Math.PI, 0); p.lineTo(1060, 760); });
  const x = 500;
  layer(g, 'body');
  limb(ginger, g, [[x + 130, 700], [x + 250, 660], [x + 265, 560]], [70, 58, 36]);
  blob(ginger, g, [[x - 110, 430], [x + 110, 430], [x + 190, 640], [x + 185, 790], [x, 815], [x - 185, 790], [x - 190, 640]]);
  blob(cream, g, [[x, 450], [x + 85, 560], [x, 690], [x - 85, 560]]);
  for (const d of [-1, 1]) {
    fill(ginger, g, x + d * 165, 735, 75, 80, d * 0.3);
    limb(ginger, g, [[x + d * 62, 600], [x + d * 66, 785]], [88, 82]);
    fill(cream, g, x + d * 72, 805, 62, 36);
    if (!big) for (const k of [-20, 18]) curve(g, x + d * 72 + k, 812, x + d * 72 + k + 3, 826, x + d * 72 + k, 838);
  }
  if (!big) { flat(red, g, x - 105, 478, 210, 40, 20); fill(sun, g, x, 540, 34); }
  blob(ginger, g, [[x, 130], [x + 150, 170], [x + 200, 320], [x + 145, 455], [x, 498], [x - 145, 455], [x - 200, 320], [x - 150, 170]]);
  fill(brown, g, x + 82, 285, 72, 82, 0.3);
  blob(cream, g, [[x, 325], [x + 110, 385], [x + 80, 470], [x, 488], [x - 80, 470], [x - 110, 385]]);
  for (const d of [-1, 1]) blob(brown, g, flip(x, d, [[x + 125, 165], [x + 215, 190], [x + 285, 330], [x + 270, 440], [x + 205, 445], [x + 185, 320]]));
  eyes(g, x, 300, 80, 28);
  blob(rose, g, [[x - 30, 445], [x + 30, 445], [x + 26, 500], [x, 515], [x - 26, 500]]);
  muzzle(g, x, 385, 82);
  layer(g);
  // ball and bone
  fill(blue, g, 160, 760, 85);
  if (!big) { curve(g, 80, 735, 160, 790, 240, 735); star(sun, g, 160, 722, 30); }
  if (!big) {
    for (const [dx, dy] of [[0, 0], [0, 34], [110, 0], [110, 34]]) fill(snow, g, 850 + dx, 815 + dy, 26);
    flat(snow, g, 858, 818, 94, 28, 8);
    tuft(g, 1140, 850, 36); tuft(g, 310, 860, 34);
    cloud(g, 800, 100, 70);
  }
  if (fine) {
    flat(snow, g, 915, 340, 80, 62, 30);
    line(g, p => p.arc(955, 371, 16, 0, TAU));
    flowers(g, rng, [[300, 690], [75, 660], [730, 835], [1120, 790]], 34);
    butterfly(g, 190, 380, 42, orange, sun); butterfly(g, 780, 180, 34, violet, lilac);
    layer(g, 'body');
    for (const d of [-1, 1]) for (const k of [0, 1, 2]) dot(g, x + d * (38 + k * 18), 412 + (k % 2) * 16, 5);
    layer(g);
  }
}

// ---- kitten on a cushion ----
function kitten(g, rng, big, fine) {
  form(wall, g, p => p.rect(24, 24, 1152, 852));
  if (!big) {
    flat(snow, g, 800, 70, 330, 330, 20);
    for (const [a, b] of [[825, 95], [975, 95], [825, 245], [975, 245]]) flat(sky, g, a, b, 130, 130, 8);
    fill(sun, g, 890, 160, 36); cloud(g, 1040, 310, 45); }
  flat(wood, g, 24, 660, 1152, 216, 8);
  if (!big) for (const y of [730, 805]) line(g, p => { p.moveTo(24, y); p.lineTo(1176, y); });
  const x = 470;
  blob(violet, g, [[x - 340, 720], [x - 180, 690], [x + 180, 690], [x + 340, 720], [x + 370, 800], [x + 320, 850], [x, 862], [x - 320, 850], [x - 370, 800]]);
  if (!big) curve(g, x - 366, 800, x, 850, x + 366, 800);
  layer(g, 'body');
  blob(grey, g, [[x - 100, 420], [x + 100, 420], [x + 180, 590], [x + 190, 740], [x, 775], [x - 190, 740], [x - 180, 590]]);
  blob(snow, g, [[x, 440], [x + 75, 540], [x, 660], [x - 75, 540]]);
  for (const d of [-1, 1]) {
    fill(grey, g, x + d * 150, 700, 78, 72, d * 0.3);
    limb(grey, g, [[x + d * 56, 590], [x + d * 58, 745]], [80, 74]);
    fill(snow, g, x + d * 60, 755, 54, 32);
    if (!big) for (const k of [-16, 16]) line(g, p => { p.moveTo(x + d * 60 + k, 764); p.lineTo(x + d * 60 + k, 785); });
  }
  limb(grey, g, [[x + 160, 730], [x + 285, 700], [x + 300, 590], [x + 250, 520]], [76, 72, 64, 52]);
  for (const d of [-1, 1]) {
    blob(grey, g, flip(x, d, [[x + 60, 180, 1], [x + 195, 80, 1], [x + 205, 270, 1]]));
    blob(blush, g, flip(x, d, [[x + 100, 180, 1], [x + 172, 130, 1], [x + 176, 225, 1]]));
  }
  blob(grey, g, [[x, 150], [x + 140, 185], [x + 210, 315], [x + 160, 430], [x, 470], [x - 160, 430], [x - 210, 315], [x - 140, 185]]);
  blob(snow, g, [[x, 345], [x + 100, 390], [x + 60, 450], [x, 462], [x - 60, 450], [x - 100, 390]]);
  if (!big) for (const k of [-1, 0, 1]) blob(slate, g, [[x + k * 62 - 20, 160, 1], [x + k * 62 + 20, 160, 1], [x + k * 50, 240, 1]]);
  eyes(g, x, 310, 85, 32);
  muzzle(g, x, 385, 58, pink);
  whiskers(g, x, 395, 105, 140);
  layer(g);
  // ball of wool
  curve(g, 910, 730, 700, 900, 640, 790);
  fill(rose, g, 990, 730, 105);
  for (const k of [-50, 0, 50]) curve(g, 900, 730 + k, 990, 690 + k * 1.6, 1080, 730 + k * 0.6);
  if (!big) {
    flat(brown, g, 55, 90, 200, 180, 14); flat(cream, g, 75, 110, 160, 140, 6);
    fill(blue, g, 140, 180, 48, 32); sides(blue, g, 178, 180, 222, 145, 222, 215); dot(g, 118, 174, 8);
    flat(wood, g, 770, 400, 390, 34, 8);
    fill(teal, g, 80, 640, 50, 30);
  }
  if (fine) {
    for (const k of [-1, 1]) curve(g, 990 + k * 45, 640, 990 + k * 5, 730, 990 + k * 45, 822);
    layer(g, 'body');
    for (const d of [-1, 1]) for (const k of [0, 1]) blob(slate, g, flip(x, d, [[x + 205, 310 + k * 48, 1], [x + 130, 335 + k * 46, 1], [x + 190, 350 + k * 48, 1]]));
    layer(g);
    for (const [dx, dy] of [[-250, 0], [-130, 40], [130, 40], [250, 0]]) star(sun, g, x + dx, 790 + dy * 0.6, 28);
    flat(orange, g, 1050, 355, 80, 48, 8); leaf(green, g, 1075, 355, 80, -0.4); leaf(green, g, 1100, 355, 90, 0.2); leaf(green, g, 1105, 355, 70, 0.8);
    for (const [hx, hy] of [[560, 90], [700, 240], [130, 420], [230, 520]]) bloom(g, hx, hy, 34, pink, sun, 5, rng() * 2);
  }
}

// ---- hamster in a wheel ----
function hamster(g, rng, big, fine) {
  form(wall, g, p => p.rect(24, 24, 1152, 852));
  ground(sand, g, 740, 14);
  const x = 500, y = 420;
  for (const d of [-1, 1]) limb(teal, g, [[x, y], [x + d * 230, 815]], [46, 58]);
  flat(teal, g, x - 290, 795, 580, 52, 24);
  fill(blue, g, x, y, 355);
  fill(pale, g, x, y, 295);
  if (!big) for (let k = 0; k < (fine ? 16 : 8); k++) { const a = k / (fine ? 16 : 8) * TAU + 0.2; line(g, p => { p.moveTo(x, y); p.lineTo(x + Math.cos(a) * 295, y + Math.sin(a) * 295); }); }
  // hamster running along the bottom of the wheel
  const hy = 540;
  layer(g, 'body');
  for (const [a, b, c] of [[-120, -185, -215], [110, 175, 215]]) limb(blush, g, [[x + a, hy + 60], [x + b, hy + 115], [x + c, hy + 100]], [62, 46, 40]);
  blob(amber, g, [[x - 200, hy + 20], [x - 150, hy - 120], [x + 10, hy - 140], [x + 170, hy - 90], [x + 215, hy + 40], [x + 130, hy + 130], [x - 60, hy + 135], [x - 170, hy + 100]]);
  fill(amber, g, x - 205, hy + 30, 34);
  for (const [a, b] of [[-60, -40], [60, 95]]) limb(blush, g, [[x + a, hy + 90], [x + b, hy + 155]], [62, 50]);
  for (const k of [-1, 1]) { fill(amber, g, x + 80 + k * 110, hy - 175, 55); fill(blush, g, x + 80 + k * 110, hy - 175, 30); }
  blob(amber, g, [[x + 80, hy - 195], [x + 200, hy - 140], [x + 250, hy - 20], [x + 190, hy + 60], [x + 80, hy + 75], [x - 30, hy + 60], [x - 90, hy - 20], [x - 40, hy - 140]]);
  blob(cream, g, [[x + 80, hy - 80], [x + 130, hy - 20], [x + 225, hy + 5], [x + 180, hy + 55], [x + 80, hy + 70], [x - 20, hy + 55], [x - 65, hy + 5], [x + 30, hy - 20]]);
  eyes(g, x + 80, hy - 85, 72, 27);
  muzzle(g, x + 80, hy - 24, 48, pink);
  whiskers(g, x + 80, hy - 5, 80, 90);
  layer(g);
  // food bowl and seeds
  fill(cream, g, 1010, 745, 120, 30);
  if (!big) for (let i = 0; i < 7; i++) fill(i % 2 ? brown : wood, g, 935 + i * 25, 728 - (i % 3) * 14 + int(rng, -4, 4), 24, 17, rng() * 3);
  blob(red, g, [[885, 750, 1], [1135, 750, 1], [1100, 840], [1010, 850], [920, 840]]);
  if (!big) {
    flat(snow, g, 1010, 250, 110, 300, 34); flat(pale, g, 1028, 300, 74, 232, 24);
    flat(red, g, 1025, 225, 80, 40, 12); limb(slate, g, [[1065, 545], [1055, 590], [1010, 610]], [30, 26, 22]);
    for (const [sx, sy] of [[90, 790], [170, 845], [870, 620]]) fill(brown, g, sx, sy, 30, 18, rng() * 3);
  }
  if (fine) {
    fill(snow, g, x, y - 200, 34);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; fill(sun, g, x + Math.cos(a) * 325, y + Math.sin(a) * 325, 18); }
    for (const [sx, sy] of [[1000, 110], [110, 120], [920, 420]]) star(lilac, g, sx, sy, 46, 5, 0.5, rng());
    for (let i = 0; i < 14; i++) curve(g, 70 + i * 80, 865, 100 + i * 80 + int(rng, -20, 20), 835, 130 + i * 80, 860);
  }
}

// ---- guinea pig and a lettuce leaf ----
function guineapig(g, rng, big, fine) {
  day(g, rng, big, 1050, 170);
  ground(grass, g, 560, 30);
  if (!big) fence(g, 40, 1160, 450, 130);
  ground(lime, g, 730, 16);
  for (const [a, b] of [[360, 340], [800, 840]]) limb(blush, g, [[a, 690], [b, 815]], [90, 70]);
  // a long loaf of a body with no tail
  blob(snow, g, [[250, 520], [380, 330], [650, 290], [900, 340], [1040, 500], [1030, 660], [900, 750], [600, 770], [370, 740], [250, 650]]);
  blob(ginger, g, [[650, 291], [900, 340], [1040, 500], [1030, 660], [930, 735], [800, 640], [720, 470]]);
  if (!big) blob(dark, g, [[510, 303], [650, 291], [720, 470], [640, 560], [540, 470]]);
  for (const [a, b] of [[470, 430], [690, 710]]) { limb(blush, g, [[a, 710], [b, 790]], [96, 74]); if (!big) for (const k of [-16, 14]) curve(g, b + k, 790, b + k - 6, 808, b + k - 8, 822); }
  // head
  blob(snow, g, [[190, 430], [330, 345], [470, 400], [530, 520], [490, 660], [350, 720], [210, 690], [130, 590]]);
  blob(ginger, g, [[330, 345], [470, 400], [530, 520], [470, 590], [380, 500], [330, 400]]);
  blob(blush, g, [[430, 375], [545, 360], [580, 440], [520, 490], [465, 430]]);
  blob(blush, g, [[205, 420], [130, 385], [100, 440], [150, 490]]);
  if (!big) curve(g, 285, 352, 300, 390, 345, 400);
  eye(g, 240, 505, 30); eye(g, 390, 505, 34);
  muzzle(g, 215, 590, 54, pink);
  whiskers(g, 220, 610, 75, 80);
  // lettuce
  blob(green, g, [[40, 790], [80, 735, 1], [125, 758], [175, 722, 1], [205, 765], [270, 772, 1], [235, 835], [145, 862], [65, 842]]);
  curve(g, 80, 830, 145, 810, 205, 765);
  if (!big) {
    blob(orange, g, [[930, 775], [1000, 760], [1130, 825, 1], [990, 830], [930, 815]]);
    leaf(green, g, 930, 790, 90, -1.8); leaf(green, g, 930, 790, 90, -1.1);
    tuft(g, 560, 860, 36);
  }
  if (fine) {
    for (const k of [0, 1, 2]) curve(g, 860 + k * 45, 420 + k * 45, 910 + k * 35, 440 + k * 40, 920 + k * 30, 490 + k * 40);
    flowers(g, rng, [[400, 830], [740, 845], [1090, 700], [80, 620], [640, 855], [1120, 560], [1110, 830], [320, 850]], 32);
    for (const [a, b] of [[960, 570], [900, 650]]) fill(snow, g, a, b, 42, 32, -0.4);
    for (const [a, b] of [[80, 300], [600, 110]]) bloom(g, a, b, 34, lilac, sun, 5, rng() * 2);
    butterfly(g, 820, 180, 46, violet, lilac); butterfly(g, 420, 190, 36, orange, sun);
    for (const [a, b] of [[330, 850], [870, 860]]) ladybird(g, a, b, 24);
    for (const [a, b] of [[240, 860], [760, 870], [1010, 860]]) tuft(g, a, b, 34);
    curve(g, 70, 815, 100, 790, 120, 755); curve(g, 140, 815, 180, 815, 225, 800);
  }
}

// ---- goldfish in a bowl ----
function goldfish(g, rng, big, fine) {
  form(wall, g, p => p.rect(24, 24, 1152, 852));
  flat(wood, g, 24, 750, 1152, 126, 8);
  const x = 600;
  // glass, then water, then what is in it
  form(snow, g, p => { p.arc(x, 455, 360, -Math.PI / 2 + 0.72, -Math.PI / 2 - 0.72 + TAU); });
  form(pale, g, p => { p.arc(x, 455, 325, -0.5, Math.PI + 0.5); p.quadraticCurveTo(x - 140, 265, x, 298); p.quadraticCurveTo(x + 140, 332, x + 285, 299); });
  flat(blue, g, x - 252, 146, 504, 52, 24);
  for (const [px, py, c] of [[-190, 715, slate], [-95, 740, sand], [10, 748, rose], [115, 738, grey], [205, 712, sand]]) fill(c, g, x + px, py, 62, 40, rng() - 0.5);
  if (!big) for (const [px, py, c] of [[-140, 700, lilac], [-35, 710, teal], [65, 712, sand], [160, 695, violet]]) fill(c, g, x + px, py, 40, 28, rng() - 0.5);
  for (const [px, k] of [[-230, 1], [235, -1]]) limb(green, g, [[x + px, 690], [x + px - 30 * k, 600], [x + px + 20 * k, 510], [x + px - 10 * k, 420]], [50, 48, 36, 16]);
  // fish
  const y = 490 + int(rng, -20, 20);
  layer(g, 'body');
  layer(g, 'part', [x + 110, y, 0.14, 3]);
  blob(orange, g, [[x + 100, y], [x + 250, y - 140], [x + 215, y], [x + 250, y + 140]]);
  layer(g);
  blob(amber, g, [[x - 100, y - 100], [x + 20, y - 185], [x + 90, y - 80]]);
  blob(orange, g, [[x - 215, y], [x - 150, y - 100], [x, y - 120], [x + 100, y - 60], [x + 140, y], [x + 100, y + 60], [x, y + 120], [x - 150, y + 100]]);
  curve(g, x - 55, y - 108, x + 5, y, x - 55, y + 108);
  blob(amber, g, [[x - 30, y + 30], [x + 70, y + 45], [x + 60, y + 115], [x - 10, y + 85]]);
  fill(snow, g, x - 125, y - 28, 46); eye(g, x - 132, y - 26, 27);
  curve(g, x - 214, y + 14, x - 170, y + 52, x - 130, y + 30);
  layer(g);
  for (const [bx, by, r] of [[-245, 400, 24], [-205, 345, 32], [100, 365, 20]]) fill(snow, g, x + bx, by, r);
  if (!big) {
    layer(g, 'body');
    for (const [sx, sy] of [[0, -45], [45, -5], [0, 35]]) line(g, p => p.arc(x + sx, y + sy, 30, -1.1, 1.1));
    layer(g);
    curve(g, x - 270, 280, x - 330, 380, x - 320, 500);
    flat(red, g, 970, 600, 140, 165, 24); flat(cream, g, 965, 565, 150, 50, 16); fill(orange, g, 1040, 690, 36, 24); sides(orange, g, 1070, 690, 1100, 668, 1100, 712);
    fill(teal, g, 190, 775, 130, 34); for (const k of [130, 190, 250]) fill(sand, g, k, 768, 24, 16);
  }
  if (fine) {
    flat(snow, g, 75, 130, 240, 240, 16); flat(sky, g, 100, 155, 190, 190, 8); sunny(g, 195, 250, 50);
    layer(g, 'body');
    for (const k of [-1, 0, 1]) { curve(g, x + 230, y + k * 50, x + 170, y + k * 25, x + 135, y + k * 12); }
    layer(g);
    for (const [sx, sy] of [[990, 160], [1090, 300], [960, 420]]) star(sun, g, sx, sy, 48, 5, 0.5, rng());
    for (const [px, py] of [[-150, 230], [160, 250]]) star(rose, g, x + px, y + py - 40, 30);
    for (let i = 0; i < 9; i++) sides(i % 2 ? rose : lilac, g, 60 + i * 125, 815, 105 + i * 125, 790, 150 + i * 125, 815, 105 + i * 125, 840);
  }
}

// ---- lop rabbit in a hutch ----
function hutch(g, rng, big, fine) {
  day(g, rng, big, 150, 1030);
  ground(grass, g, 660, 20);
  for (const a of [150, 890]) flat(dark, g, a, 680, 55, 150, 8);
  flat(wood, g, 110, 220, 880, 500, 12);
  sides(red, g, 60, 250, 190, 90, 910, 90, 1040, 250);
  if (!big) for (const k of [1, 2]) line(g, p => { p.moveTo(60 + k * 43, 250 - k * 53); p.lineTo(1040 - k * 43, 250 - k * 53); });
  flat(cream, g, 160, 285, 780, 385, 10);
  blob(sun, g, [[165, 668, 1], [170, 600], [260, 625, 1], [300, 575], [380, 620, 1], [700, 610, 1], [800, 570], [850, 620, 1], [935, 590], [938, 668, 1]]);
  const x = 480;
  layer(g, 'body');
  blob(brown, g, [[x - 40, 480], [x + 180, 450], [x + 320, 540], [x + 310, 650], [x + 100, 675], [x - 120, 660]]);
  fill(snow, g, x + 325, 560, 55);
  blob(brown, g, [[x + 160, 570], [x + 270, 590], [x + 260, 660], [x + 130, 665]]);
  blob(snow, g, [[x - 80, 500], [x + 50, 500], [x + 70, 600], [x - 20, 660], [x - 110, 600]]);
  for (const d of [-1, 1]) fill(snow, g, x - 15 + d * 75, 655, 55, 30);
  blob(brown, g, [[x - 15, 320], [x + 110, 350], [x + 140, 455], [x + 70, 545], [x - 15, 560], [x - 100, 545], [x - 170, 455], [x - 140, 350]]);
  blob(snow, g, [[x - 15, 440], [x + 55, 495], [x + 20, 550], [x - 50, 550], [x - 85, 495]]);
  // ears that hang
  for (const d of [-1, 1]) blob(brown, g, flip(x - 15, d, [[x + 40, 325], [x + 150, 345], [x + 215, 470], [x + 205, 580], [x + 145, 590], [x + 115, 470]]));
  for (const d of [-1, 1]) blob(blush, g, flip(x - 15, d, [[x + 130, 390], [x + 180, 470], [x + 180, 550], [x + 150, 530]]));
  eyes(g, x - 15, 430, 65, 27);
  muzzle(g, x - 15, 488, 46, pink);
  whiskers(g, x - 15, 505, 80, 85);
  layer(g);
  // the open door, swung to the right
  sides(dark, g, 940, 285, 1120, 320, 1120, 700, 940, 670);
  sides(snow, g, 965, 325, 1095, 350, 1095, 660, 965, 638);
  if (!big) { for (const k of [1, 2]) line(g, p => { p.moveTo(965 + k * 43, 325 + k * 8); p.lineTo(965 + k * 43, 638 + k * 7); }); for (const k of [1, 2, 3]) line(g, p => { p.moveTo(965, 325 + k * 78); p.lineTo(1095, 350 + k * 77); }); }
  blob(orange, g, [[690, 790], [760, 760], [930, 830, 1], [750, 835], [690, 825]]);
  leaf(green, g, 692, 800, 100, -1.9); leaf(green, g, 692, 800, 100, -1.1);
  if (!big) {
    blob(blue, g, [[260, 760, 1], [480, 760, 1], [450, 840], [370, 848], [290, 840]]); fill(pale, g, 370, 762, 108, 20);
    tuft(g, 80, 830, 40); tuft(g, 560, 850, 34); tuft(g, 1100, 800, 38);
  }
  if (fine) {
    for (const a of [250, 850]) { flat(snow, g, a - 45, 130, 90, 75, 14); line(g, p => { p.moveTo(a, 130); p.lineTo(a, 205); }); }
    flowers(g, rng, [[70, 720], [1000, 770], [1110, 860], [210, 850], [600, 790]], 32);
    for (let i = 0; i < 8; i++) curve(g, 200 + i * 90, 660, 220 + i * 90 + int(rng, -15, 15), 620, 250 + i * 90, 650);
    butterfly(g, 340, 55, 24, violet, lilac);
    leaf(green, g, 800, 640, 90, -0.5); leaf(green, g, 800, 640, 90, 0.5); leaf(lime, g, 800, 640, 100, 0);
    for (const k of [0, 1, 2]) line(g, p => { p.moveTo(110, 330 + k * 110); p.lineTo(160, 330 + k * 110); });
  }
}

// ---- pony in the paddock ----
function pony(g, rng, big, fine) {
  day(g, rng, big, 1070, 820);
  ground(lime, g, 540, 40);
  if (!big) { fence(g, 40, 560, 440, 120); fence(g, 700, 1160, 450, 120); }
  ground(grass, g, 740, 20);
  const leg = (pts, c) => { limb(c, g, pts, [100, 62, 56]); const [hx, hy] = pts[2]; sides(coal, g, hx - 34, hy, hx + 30, hy, hx + 40, hy + 52, hx - 46, hy + 52); };
  layer(g, 'body');
  leg([[500, 560], [470, 670], [480, 750]], brown); leg([[760, 550], [810, 660], [775, 750]], brown);
  limb(dark, g, [[880, 470], [990, 500], [1030, 620], [1000, 730]], [60, 120, 130, 60]);
  blob(wood, g, [[370, 500], [440, 400], [600, 440], [780, 405], [900, 450], [930, 570], [850, 650], [620, 660], [430, 640]]);
  leg([[440, 570], [420, 690], [400, 790]], wood); leg([[860, 560], [910, 690], [880, 790]], wood);
  if (!big) for (const [hx, hy] of [[400, 790], [880, 790]]) curve(g, hx - 36, hy + 12, hx, hy + 22, hx + 34, hy + 12);
  // neck, mane and head
  limb(wood, g, [[470, 520], [380, 400], [345, 280]], [230, 170, 130]);
  blob(dark, g, [[330, 140], [420, 165], [470, 250], [450, 270], [520, 340], [490, 365], [560, 450], [470, 470], [420, 370], [380, 250]]);
  blob(wood, g, [[350, 165, 1], [385, 65, 1], [420, 185, 1]]);
  blob(wood, g, [[250, 170], [360, 165], [405, 265], [350, 350], [250, 420], [170, 460], [110, 410], [140, 330], [200, 250]]);
  blob(sand, g, [[180, 340], [250, 380], [260, 420], [170, 462], [112, 420], [125, 360]]);
  blob(wood, g, [[255, 185, 1], [255, 80, 1], [320, 170, 1]]);
  blob(dark, g, [[250, 165], [330, 150], [385, 190], [360, 245], [335, 210], [300, 265], [285, 215], [240, 235]]);
  eye(g, 270, 280, 31);
  curve(g, 235, 245, 270, 225, 305, 245);
  dot(g, 150, 390, 11);
  curve(g, 135, 430, 165, 445, 200, 420);
  layer(g);
  if (!big) {
    for (const [a, b] of [[80, 850], [700, 860], [1110, 830], [250, 865]]) tuft(g, a, b, 38);
    layer(g, 'body');
    for (const k of [0, 1]) curve(g, 960 + k * 40, 520, 1040 + k * 30, 620, 990 + k * 30, 690);
    layer(g);
    fill(red, g, 140, 690, 40); fill(green, g, 165, 645, 25, 14, -0.6); blob(wood, g, [[60, 700, 1], [220, 700, 1], [195, 800], [85, 800]]);
  }
  if (fine) {
    layer(g, 'body');
    for (const [sx, sy] of [[640, 520], [710, 560], [790, 500], [620, 590], [820, 580]]) fill(cream, g, sx + int(rng, -10, 10), sy, 30, 24, rng());
    layer(g);
    layer(g, 'body');
    line(g, p => { p.moveTo(190, 300); p.quadraticCurveTo(240, 340, 215, 420); }); line(g, p => { p.moveTo(205, 340); p.quadraticCurveTo(300, 360, 370, 250); });
    layer(g);
    flowers(g, rng, [[560, 830], [780, 815], [990, 850], [330, 835], [1120, 720]], 33);
    butterfly(g, 640, 210, 48, violet, lilac); butterfly(g, 900, 330, 36, orange, sun);
  }
}

// ---- horse looking out of the stable ----
function horse(g, rng, big, fine) {
  form(red, g, p => p.rect(24, 24, 1152, 852));
  if (!big) for (let x = 130; x < 1170; x += 110) line(g, p => { p.moveTo(x, 24); p.lineTo(x, 876); });
  flat(snow, g, 260, 70, 680, 806, 14);
  flat(coal, g, 300, 110, 600, 766, 8);
  const x = 600;
  limb(brown, g, [[x, 660], [x, 450], [x, 300]], [380, 300, 260]);
  blob(dark, g, [[x - 110, 250], [x - 210, 360], [x - 190, 430], [x - 240, 520], [x - 180, 640], [x - 110, 600]]);
  for (const d of [-1, 1]) {
    blob(brown, g, flip(x, d, [[x + 50, 215, 1], [x + 150, 75, 1], [x + 165, 260, 1]]));
    blob(blush, g, flip(x, d, [[x + 85, 205, 1], [x + 138, 130, 1], [x + 140, 225, 1]]));
  }
  blob(brown, g, [[x, 175], [x + 130, 210], [x + 165, 330], [x + 105, 450], [x + 120, 560], [x, 610], [x - 120, 560], [x - 105, 450], [x - 165, 330], [x - 130, 210]]);
  blob(snow, g, [[x, 215], [x + 45, 300], [x + 28, 440], [x + 60, 500], [x - 60, 500], [x - 28, 440], [x - 45, 300]]);
  blob(sand, g, [[x, 465], [x + 115, 505], [x + 110, 585], [x, 625], [x - 110, 585], [x - 115, 505]]);
  blob(dark, g, [[x - 120, 205], [x - 20, 150], [x + 110, 185], [x + 130, 250], [x + 70, 230], [x + 40, 295], [x - 5, 225], [x - 60, 290], [x - 75, 225]]);
  eyes(g, x, 350, 100, 31);
  for (const d of [-1, 1]) { fill(coal, g, x + d * 55, 530, 17, 24, d * 0.5); curve(g, x + d * 60, 302, x + d * 105, 285, x + d * 140, 312); }
  curve(g, x - 55, 578, x, 605, x + 55, 578);
  // half door
  flat(wood, g, 288, 640, 624, 236, 10);
  if (!big) for (const k of [395, 500, 600, 700, 805]) line(g, p => { p.moveTo(k, 640); p.lineTo(k, 876); });
  flat(dark, g, 272, 626, 656, 42, 14);
  // horseshoe
  form(slate, g, p => { p.arc(x, 750, 70, Math.PI * 0.75, Math.PI * 2.25); p.lineTo(x + 26, 776); p.arc(x, 750, 37, Math.PI * 0.25, Math.PI * 0.75, true); });
  blob(sun, g, [[50, 876, 1], [60, 720], [120, 760, 1], [150, 690], [210, 750, 1], [260, 730], [270, 876, 1]]);
  if (!big) {
    flat(sand, g, 960, 740, 200, 136, 24); for (const k of [1010, 1110]) flat(red, g, k - 12, 740, 24, 136, 4);
    fill(sun, g, 130, 180, 55); fill(snow, g, 130, 180, 28);
    fill(blue, g, 1055, 300, 75, 30); blob(blue, g, [[990, 310, 1], [1120, 310, 1], [1095, 420], [1015, 420]]); curve(g, 990, 305, 1055, 210, 1120, 305);
    curve(g, x - 220, 420, x - 190, 520, x - 140, 560);
  }
  if (fine) {
    for (const [a, b] of [[130, 340], [130, 470], [1055, 130], [1055, 560]]) star(sun, g, a, b, 52, 5, 0.5, rng());
    for (let i = 0; i < 7; i++) curve(g, 60 + i * 26, 866, 80 + i * 26 + int(rng, -30, 30), 800, 90 + i * 26, 760);
    for (const [a, b] of [[320, 90], [880, 90], [320, 600], [880, 600]]) fill(slate, g, a, b, 16);
    flat(violet, g, x - 140, 485, 280, 24, 10); for (const d of [-1, 1]) { limb(violet, g, [[x + d * 130, 495], [x + d * 150, 400], [x + d * 140, 250]], [24, 22, 20]); fill(sun, g, x + d * 138, 497, 26); }
    flowers(g, rng, [[220, 640], [990, 650], [1100, 690]], 36);
  }
}

// ---- cow and calf ----
// A head seen from the front, muzzle and all; `s` is half its width.
function cowhead(g, x, y, s, coat, patch) {
  for (const d of [-1, 1]) {
    if (s > 100) limb(sand, g, [[x + d * s * 0.5, y - s * 0.8], [x + d * s * 0.82, y - s * 1.08], [x + d * s * 0.76, y - s * 1.45]], [s * 0.46, s * 0.38, s * 0.14]);
    blob(coat, g, flip(x, d, [[x + s * 0.65, y - s * 0.55], [x + s * 1.35, y - s * 0.75], [x + s * 1.6, y - s * 0.45], [x + s * 1.2, y - s * 0.12], [x + s * 0.7, y - s * 0.2]]));
    if (s > 100) fill(blush, g, x + d * s * 1.18, y - s * 0.43, s * 0.28, s * 0.14, -d * 0.25);
  }
  blob(coat, g, [[x, y - s], [x + s * 0.8, y - s * 0.75], [x + s * 0.85, y], [x + s * 0.65, y + s * 0.7], [x, y + s * 0.95], [x - s * 0.65, y + s * 0.7], [x - s * 0.85, y], [x - s * 0.8, y - s * 0.75]]);
  if (patch) blob(patch, g, [[x + s * 0.12, y - s * 0.98], [x + s * 0.8, y - s * 0.75], [x + s * 0.83, y - s * 0.05], [x + s * 0.45, y + s * 0.15], [x + s * 0.14, y - s * 0.35]]);
  blob(blush, g, [[x, y + s * 0.25], [x + s * 0.72, y + s * 0.45], [x + s * 0.68, y + s * 0.95], [x, y + s * 1.12], [x - s * 0.68, y + s * 0.95], [x - s * 0.72, y + s * 0.45]]);
  for (const d of [-1, 1]) fill(rose, g, x + d * s * 0.3, y + s * 0.62, s * 0.11, s * 0.15, d * 0.4);
  curve(g, x - s * 0.3, y + s * 0.9, x, y + s * 1.04, x + s * 0.3, y + s * 0.9);
  eyes(g, x, y - s * 0.18, s * 0.45, s * 0.15);
}
function cow(g, rng, big, fine) {
  day(g, rng, big, 1045, 640);
  ground(lime, g, 520, 50);
  if (!big) { form(red, g, p => { p.moveTo(830, 520); p.lineTo(830, 370); p.lineTo(870, 310); p.lineTo(960, 270); p.lineTo(1050, 310); p.lineTo(1090, 370); p.lineTo(1090, 520); }); flat(snow, g, 915, 410, 90, 108, 8); line(g, p => { p.moveTo(915, 410); p.lineTo(1005, 518); p.moveTo(1005, 410); p.lineTo(915, 518); }); }
  ground(grass, g, 700, 20);
  const leg = (a, b, y0, y1, w, c) => { limb(c, g, [[a, y0], [(a + b) / 2, (y0 + y1) / 2], [b, y1]], [w * 1.3, w, w * 0.9]); const wide = Math.max(w * 1.15, 68); flat(coal, g, b - wide / 2, y1 - 5, wide, Math.max(w * 0.7, 46), 12); };
  // mother
  layer(g, 'body');
  limb(snow, g, [[760, 330], [830, 420], [815, 560]], [46, 40, 36]); blob(coal, g, [[815, 540], [850, 610], [815, 660], [785, 600]]);
  leg(420, 434, 480, 700, 64, grey); leg(680, 674, 480, 700, 64, grey);
  blob(pink, g, [[520, 540], [710, 540], [705, 640], [612, 672], [525, 630]]);
  for (const k of [562, 664]) limb(pink, g, [[k, 632], [k, 690]], [54, 48]);
  blob(snow, g, [[270, 330], [450, 270], [640, 290], [760, 320], [780, 450], [720, 560], [500, 580], [320, 540]]);
  blob(coal, g, [[520, 280], [640, 290], [670, 370], [600, 440], [510, 390]]);
  if (!big) { blob(coal, g, [[760, 390], [778, 450], [730, 545], [665, 500], [690, 420]]); blob(coal, g, [[430, 450], [520, 470], [500, 545], [420, 520]]); }
  leg(350, 340, 480, 750, 74, snow); leg(740, 760, 480, 750, 74, snow);
  cowhead(g, 290, 340, 130, snow, coal);
  // calf
  const c = 930;
  limb(snow, g, [[c + 100, 590], [c + 155, 640], [c + 150, 710]], [46, 40, 36]); fill(brown, g, c + 150, 728, 28, 38);
  leg(c - 30, c - 15, 660, 800, 44, snow); leg(c + 105, c + 155, 660, 800, 44, snow);
  blob(snow, g, [[c - 90, 610], [c, 570], [c + 110, 590], [c + 135, 670], [c + 80, 720], [c - 50, 715]]);
  blob(brown, g, [[c + 25, 576], [c + 110, 590], [c + 125, 650], [c + 70, 680], [c + 20, 640]]);
  leg(c - 75, c - 85, 660, 820, 48, snow); leg(c + 55, c + 58, 670, 820, 48, snow);
  cowhead(g, c - 100, 570, 80, snow, brown);
  layer(g);
  if (!big) for (const [a, b] of [[90, 830], [200, 855], [620, 840], [1130, 850]]) tuft(g, a, b, 36);
  if (fine) {
    flowers(g, rng, [[120, 740], [500, 820], [720, 855], [1000, 860], [200, 640], [80, 560]], 32);
    fence(g, 40, 190, 400, 75);
    butterfly(g, 850, 150, 40, violet, lilac);
    layer(g, 'body');
    fill(sun, g, 290, 510, 34); flat(red, g, 230, 458, 120, 24, 10);
    layer(g);
  }
}

// ---- pig in mud ----
function pig(g, rng, big, fine) {
  day(g, rng, big, 1060, 160);
  ground(grass, g, 500, 30);
  if (!big) { fence(g, 40, 380, 390, 105); fence(g, 820, 1160, 390, 105); }
  blob(brown, g, [[60, 720], [200, 620], [420, 645], [800, 630], [1020, 610], [1150, 730], [1060, 840], [820, 820], [600, 865], [330, 830], [130, 845]]);
  const x = 600;
  layer(g, 'body');
  limb(pink, g, [[x + 240, 645], [x + 345, 678], [x + 428, 648], [x + 450, 585], [x + 405, 532], [x + 340, 538], [x + 312, 588], [x + 338, 628], [x + 385, 622]], [40, 38, 36, 34, 32, 30, 28, 24, 18]);
  blob(pink, g, [[x - 170, 420], [x + 170, 420], [x + 280, 580], [x + 250, 710], [x, 745], [x - 250, 710], [x - 280, 580]]);
  for (const d of [-1, 1]) {
    blob(pink, g, flip(x, d, [[x + 100, 205], [x + 180, 110], [x + 265, 90, 1], [x + 250, 210], [x + 210, 290]]));
    blob(rose, g, flip(x, d, [[x + 145, 205], [x + 200, 140], [x + 225, 135, 1], [x + 215, 215]]));
  }
  fill(pink, g, x, 360, 225, 210);
  fill(rose, g, x, 425, 112, 82);
  for (const d of [-1, 1]) fill(coal, g, x + d * 42, 425, 19, 29);
  eyes(g, x, 290, 98, 28);
  curve(g, x - 80, 518, x, 570, x + 80, 518);
  for (const d of [-1, 1]) { fill(blush, g, x + d * 160, 420, 35, 26); limb(pink, g, [[x + d * 190, 570], [x + d * 120, 680]], [100, 84]); sides(dark, g, x + d * 70, 690, x + d * 125, 650, x + d * 165, 700, x + d * 110, 730); line(g, p => { p.moveTo(x + d * 118, 690); p.lineTo(x + d * 98, 670); }); }
  layer(g);
  // mud in front, kept below the tummy so the pig lifts out whole
  blob(brown, g, [[x - 330, 785], [x - 200, 765], [x - 90, 790], [x + 50, 768], [x + 200, 785], [x + 330, 755], [x + 380, 805], [x, 845], [x - 360, 825]]);
  for (const [a, b, r] of [[130, 600, 42], [1135, 560, 38], [250, 580, 36], [1090, 700, 36]]) fill(brown, g, a + int(rng, -15, 15), b, r, r * 0.88);
  if (!big) {
    for (const [a, b] of [[190, 760], [870, 780], [1030, 750]]) { line(g, p => p.ellipse(a, b, 55, 17, 0, 0, TAU)); }
    layer(g, 'body');
    fill(brown, g, x + 10, 195, 55, 28, -0.15);
    layer(g);
    tuft(g, 70, 870, 34); tuft(g, 1130, 870, 34);
    cloud(g, 600, 75, 70);
  }
  if (fine) {
    for (const [a, b] of [[300, 780], [470, 830], [700, 835], [930, 770]]) fill(snow, g, a, b, 24);
    flowers(g, rng, [[80, 560], [190, 530], [1120, 560], [1030, 470]], 34);
    butterfly(g, 250, 290, 44, violet, lilac); butterfly(g, 930, 300, 40, orange, sun);
    layer(g, 'body');
    for (const [a, b] of [[x - 230, 610], [x + 215, 645], [x - 105, 232]]) fill(brown, g, a, b, 40, 32, rng() * 3);
    layer(g);
    layer(g, 'body');
    ladybird(g, x + 160, 140, 28);
    layer(g);
  }
}

// ---- goat on the rocks ----
function goat(g, rng, big, fine) {
  day(g, rng, big, 150, 930);
  sides(grey, g, 24, 600, 240, 330, 340, 420, 480, 250, 800, 690, 24, 690);
  if (!big) sides(snow, g, 408, 340, 480, 250, 558, 355, 515, 335, 480, 375, 445, 330);
  ground(grass, g, 560, 40);
  blob(slate, g, [[250, 870, 1], [280, 720], [430, 650], [640, 690], [840, 640], [1000, 700], [1060, 870, 1]]);
  if (!big) { curve(g, 430, 660, 470, 760, 420, 850); curve(g, 850, 650, 820, 730, 880, 850); }
  const leg = (pts, c) => { limb(c, g, pts, [76, 44, 38]); const [a, b] = pts[2]; sides(coal, g, a - 24, b, a + 22, b, a + 30, b + 40, a - 32, b + 40); };
  layer(g, 'body');
  leg([[540, 520], [520, 590], [530, 640]], grey); leg([[800, 510], [850, 580], [820, 640]], grey);
  blob(cream, g, [[860, 420], [920, 320, 1], [960, 350], [910, 460]]);
  blob(cream, g, [[420, 450], [520, 380], [700, 400], [870, 390], [910, 500], [820, 580], [600, 590], [460, 560]]);
  leg([[490, 530], [470, 610], [470, 670]], cream); leg([[840, 520], [900, 600], [870, 670]], cream);
  limb(cream, g, [[520, 500], [440, 400], [400, 320]], [180, 130, 110]);
  // horns, ears, head and beard
  for (const [a, b] of [[360, 40], [440, 50]]) limb(wood, g, [[a, 220], [a + 40, b + 80], [a + 130, b + 40], [a + 190, b + 90]], [48, 40, 30, 12]);
  blob(snow, g, [[245, 420], [320, 430], [300, 560, 1]]);
  blob(cream, g, [[330, 180], [450, 195], [490, 270], [430, 350], [350, 430], [250, 450], [200, 400], [240, 320], [280, 220]]);
  blob(cream, g, [[420, 225], [530, 240], [625, 315, 1], [515, 330], [430, 290]]);
  blob(blush, g, [[465, 255], [530, 265], [585, 305, 1], [515, 305]]);
  fill(snow, g, 355, 285, 40); eye(g, 350, 287, 25);
  curve(g, 310, 255, 355, 230, 400, 255);
  dot(g, 230, 390, 10);
  curve(g, 215, 425, 260, 432, 290, 405);
  layer(g);
  if (!big) {
    layer(g, 'body');
    flat(red, g, 385, 405, 110, 34, 14); fill(sun, g, 420, 462, 30);
    layer(g);
    for (const [a, b] of [[120, 790], [230, 850], [1120, 760]]) tuft(g, a, b, 40);
    for (const k of [0, 1, 2]) curve(g, 370 + k * 45, 120 - k * 12, 375 + k * 45, 140 - k * 10, 365 + k * 45, 160 - k * 10);
  }
  if (fine) {
    layer(g, 'body');
    for (const [a, b, r] of [[640, 440, 55], [780, 520, 40], [560, 540, 34]]) blob(brown, g, [[a - r, b], [a - r * 0.3, b - r * 0.7], [a + r, b - r * 0.3], [a + r * 0.5, b + r * 0.6], [a - r * 0.4, b + r * 0.5]]);
    layer(g);
    flowers(g, rng, [[160, 690], [310, 660], [1090, 660], [960, 610], [120, 860], [700, 780]], 34);
    butterfly(g, 760, 200, 46, violet, lilac); butterfly(g, 1010, 320, 36, orange, sun);
  }
}

// ---- donkey with flower baskets ----
function donkey(g, rng, big, fine) {
  day(g, rng, big, 1070, 830);
  ground(sand, g, 620, 40);
  if (!big) { flat(wall, g, 900, 400, 240, 230, 6); sides(red, g, 875, 415, 1020, 290, 1165, 415); flat(blue, g, 985, 510, 74, 120, 30); }
  ground(cream, g, 760, 16);
  const leg = (a, b, c) => { limb(c, g, [[a, 560], [(a + b) / 2, 680], [b, 760]], [90, 54, 50]); flat(coal, g, b - 34, 750, 68, 55, 14); };
  layer(g, 'body');
  leg(500, 500, slate); leg(820, 830, slate);
  limb(slate, g, [[870, 460], [950, 540], [945, 640]], [34, 24, 20]); blob(coal, g, [[945, 615], [985, 700], [945, 750], [910, 690]]);
  blob(slate, g, [[380, 460], [520, 410], [650, 440], [800, 400], [900, 460], [890, 580], [780, 640], [520, 650], [400, 600]]);
  leg(450, 420, slate); leg(860, 890, slate);
  blob(grey, g, [[500, 610], [660, 635], [790, 615], [700, 660], [560, 655]]);
  // blanket and basket
  if (!big) {
  blob(red, g, [[570, 430, 1], [800, 405, 1], [820, 580, 1], [560, 595, 1]]);
  if (!big) flat(sun, g, 590, 540, 210, 34, 8);
  for (const [a, b, c] of [[600, 410, pink], [780, 410, lilac], [690, 365, sun]]) { star(c, g, a, b, 68, 6, 0.62, rng()); fill(orange, g, a, b, 24); }
  blob(wood, g, [[580, 440, 1], [800, 440, 1], [765, 580], [615, 580]]);
  for (const k of [485, 530]) line(g, p => { p.moveTo(590, k); p.lineTo(790, k); });
  }
  // neck, long ears and head seen from the front
  limb(slate, g, [[470, 540], [390, 440], [330, 350]], [220, 170, 150]);
  blob(coal, g, [[385, 260], [440, 280, 1], [430, 320], [485, 350, 1], [470, 390], [520, 430, 1], [450, 440], [400, 330]]);
  for (const d of [-1, 1]) {
    blob(slate, g, flip(300, d, [[320, 230], [370, 90], [445, 40, 1], [450, 160], [390, 280]]));
    blob(blush, g, flip(300, d, [[355, 215], [390, 120], [425, 90, 1], [420, 170], [385, 240]]));
  }
  blob(slate, g, [[300, 195], [405, 235], [420, 340], [385, 460], [300, 490], [215, 460], [180, 340], [195, 235]]);
  blob(snow, g, [[300, 390], [400, 420], [415, 500], [300, 560], [185, 500], [200, 420]]);
  blob(coal, g, [[240, 205], [300, 140, 1], [320, 200], [365, 175, 1], [360, 235], [300, 260]]);
  eyes(g, 300, 325, 62, 27);
  for (const d of [-1, 1]) { fill(coal, g, 300 + d * 46, 465, 15, 22, d * 0.4); curve(g, 300 + d * 34, 285, 300 + d * 68, 268, 300 + d * 98, 292); }
  curve(g, 250, 515, 300, 545, 350, 515);
  layer(g);
  if (!big) {
    for (const [a, b] of [[80, 850], [640, 865], [1110, 830]]) tuft(g, a, b, 40);
    blob(orange, g, [[130, 640], [200, 620], [330, 690, 1], [190, 700], [130, 680]]); leaf(green, g, 132, 660, 70, -1.9); leaf(green, g, 132, 660, 70, -1.0);
  }
  if (fine) {
    flowers(g, rng, [[200, 830], [330, 855], [730, 820], [1000, 850], [1100, 700]], 32);
    butterfly(g, 680, 200, 48, violet, lilac); butterfly(g, 130, 300, 36, orange, sun);
    layer(g, 'body');
    for (let i = 0; i < 5; i++) sides(i % 2 ? sun : blue, g, 570 + i * 50, 593 - i * 3, 595 + i * 50, 640 - i * 3, 620 + i * 50, 590 - i * 3);
    layer(g);
    fill(snow, g, 1020, 372, 26);
  }
}

// ---- mouse and cheese ----
function mouse(g, rng, big, fine) {
  form(wall, g, p => p.rect(24, 24, 1152, 852));
  flat(wood, g, 24, 730, 1152, 146, 8);
  if (!big) { for (const y of [800]) line(g, p => { p.moveTo(24, y); p.lineTo(1176, y); }); }
  // a great wedge of cheese
  sides(amber, g, 600, 450, 1140, 560, 1140, 780, 600, 690);
  sides(sun, g, 600, 450, 900, 280, 1140, 560);
  for (const [a, b, r] of [[700, 570, 42], [850, 660, 55], [1030, 640, 38], [1070, 735, 22]]) fill(orange, g, a, b, r, r * 0.9);
  if (!big) for (const [a, b, r] of [[870, 420, 40], [970, 490, 24], [760, 450, 20]]) fill(amber, g, a, b, r, r * 0.65, 0.3);
  const x = 370;
  layer(g, 'body');
  limb(pink, g, [[x - 100, 720], [x - 270, 750], [x - 300, 640], [x - 220, 600]], [36, 30, 24, 18]);
  for (const d of [-1, 1]) { fill(slate, g, x + d * 190, 215, 125); fill(blush, g, x + d * 190, 215, 80); }
  blob(slate, g, [[x - 80, 440], [x + 80, 440], [x + 170, 600], [x + 160, 750], [x, 785], [x - 160, 750], [x - 170, 600]]);
  blob(snow, g, [[x, 500], [x + 85, 610], [x + 55, 730], [x, 750], [x - 55, 730], [x - 85, 610]]);
  for (const d of [-1, 1]) fill(pink, g, x + d * 115, 775, 80, 34, d * 0.1);
  blob(slate, g, [[x, 190], [x + 135, 230], [x + 185, 355], [x + 110, 465], [x, 520], [x - 110, 465], [x - 185, 355], [x - 135, 230]]);
  eyes(g, x, 335, 75, 32);
  fill(pink, g, x, 425, 34, 27);
  curve(g, x - 55, 462, x, 505, x + 55, 462);
  flat(snow, g, x - 24, 485, 24, 34, 6); flat(snow, g, x, 485, 24, 34, 6);
  whiskers(g, x, 430, 75, 160);
  // paws holding a crumb
  sides(sun, g, x - 60, 580, x + 70, 560, x + 55, 660, x - 55, 660);
  fill(orange, g, x + 5, 615, 18);
  for (const d of [-1, 1]) limb(pink, g, [[x + d * 130, 560], [x + d * 66, 620]], [60, 48]);
  layer(g);
  if (!big) {
    flat(dark, g, 780, 90, 330, 34, 10);
    flat(teal, g, 820, 40, 80, 50, 12); fill(red, g, 990, 62, 34, 30); leaf(green, g, 990, 34, 40, 0.6);
    for (const [a, b] of [[620, 820], [690, 790], [1000, 830]]) sides(sun, g, a - 24, b + 10, a + 5, b - 22, a + 30, b + 14);
  }
  if (fine) {
    flat(snow, g, 730, 150, 110, 140, 10); fill(rose, g, 785, 220, 32, 42);
    for (const [a, b] of [[90, 90], [90, 400], [1000, 190], [1100, 230], [1080, 380], [370, 80]]) bloom(g, a, b, 34, lilac, sun, 5, rng() * 2);
    for (const k of [0, 1, 2]) fill(amber, g, 1110 - k * 80, 690 - k * 40 + int(rng, -6, 6), 16, 14);
    for (let i = 0; i < 10; i++) sides(i % 2 ? rose : blue, g, 40 + i * 112, 846, 96 + i * 112, 820, 152 + i * 112, 846, 96 + i * 112, 870);
  }
}

// ---- sheepdog watching the sheep ----
function sheepdog(g, rng, big, fine) {
  day(g, rng, big, 1050, 700);
  ground(lime, g, 430, 70);
  if (!big) fence(g, 40, 420, 330, 100);
  const sheep = (x, y, s, d) => {
    for (const k of [-0.55, 0.15]) flat(sand, g, x + k * s, y + s * 0.3, s * 0.4, s * 0.95, s * 0.14);
    blob(snow, g, [[x - s, y], [x - s * 0.6, y - s * 0.6, 1], [x, y - s * 0.75], [x + s * 0.3, y - s * 0.6, 1], [x + s, y - s * 0.2], [x + s * 0.8, y + s * 0.45, 1], [x, y + s * 0.55], [x - s * 0.8, y + s * 0.45, 1]]);
    for (const e of [-1, 1]) fill(sand, g, x + d * s * 0.85 + e * s * 0.38, y - s * 0.5, s * 0.22, s * 0.11, e * 0.4);
    fill(sand, g, x + d * s * 0.85, y - s * 0.4, s * 0.32, s * 0.42);
    dot(g, x + d * s * 0.73, y - s * 0.45, s * 0.065); dot(g, x + d * s * 0.97, y - s * 0.45, s * 0.065);
  };
  sheep(940, 340, 125, -1);
  if (!big) sheep(650, 360, 100, 1);
  ground(grass, g, 600, 30);
  layer(g, 'body');
  // the dog lies with head up and front paws out
  limb(coal, g, [[820, 720], [990, 730], [1080, 660], [1070, 570]], [70, 84, 70, 40]);
  fill(snow, g, 1070, 575, 30, 40, -0.2);
  blob(coal, g, [[400, 560], [620, 500], [820, 540], [940, 660], [900, 790], [600, 810], [400, 780]]);
  blob(coal, g, [[720, 660], [850, 600], [930, 690], [880, 780], [760, 790]]);
  blob(snow, g, [[760, 750], [870, 760], [890, 810], [760, 825], [700, 800]]);
  blob(snow, g, [[310, 480], [520, 480], [560, 620], [470, 760], [340, 740], [280, 600]]);
  for (const a of [260, 460]) { limb(snow, g, [[a + 40, 680], [a, 800]], [110, 92]); fill(snow, g, a - 8, 815, 66, 36); if (!big) for (const k of [-26, 12]) curve(g, a + k, 820, a + k - 4, 836, a + k - 2, 848); }
  const x = 400;
  for (const d of [-1, 1]) blob(coal, g, flip(x, d, [[x + 90, 230], [x + 190, 130], [x + 270, 165], [x + 265, 260, 1], [x + 215, 230], [x + 170, 330]]));
  blob(coal, g, [[x, 190], [x + 140, 230], [x + 190, 370], [x + 120, 480], [x, 520], [x - 120, 480], [x - 190, 370], [x - 140, 230]]);
  blob(snow, g, [[x, 195], [x + 35, 250], [x + 40, 350], [x + 115, 440], [x + 80, 505], [x, 522], [x - 80, 505], [x - 115, 440], [x - 40, 350], [x - 35, 250]]);
  for (const d of [-1, 1]) fill(snow, g, x + d * 98, 330, 48);
  eyes(g, x, 332, 95, 28);
  blob(rose, g, [[x - 34, 470], [x + 34, 470], [x + 30, 545], [x, 565], [x - 30, 545]]);
  muzzle(g, x, 415, 84);
  layer(g);
  if (!big) {
    for (const [a, b] of [[100, 800], [170, 850], [1100, 830], [640, 860]]) tuft(g, a, b, 40);
    layer(g, 'body');
    flat(red, g, x - 110, 520, 220, 36, 18); fill(sun, g, x, 585, 30);
    layer(g);
  }
  if (fine) {
    sheep(180, 500, 75, 1);
    flowers(g, rng, [[90, 690], [170, 640], [980, 850], [1110, 760], [560, 845], [1030, 500]], 33);
    butterfly(g, 760, 170, 44, violet, lilac); butterfly(g, 180, 270, 36, orange, sun);
    layer(g, 'body');
    for (const d of [-1, 1]) for (const k of [0, 1, 2]) dot(g, x + d * (40 + k * 20), 442 + (k % 2) * 16, 5);
    layer(g);
  }
}

// ---- alpaca ----
function alpaca(g, rng, big, fine) {
  day(g, rng, big, 1060, 170);
  sides(slate, g, 30, 610, 260, 270, 520, 610); sides(grey, g, 620, 610, 900, 300, 1170, 610);
  if (!big) { sides(snow, g, 200, 358, 260, 270, 322, 356, 290, 340, 262, 372, 232, 340); sides(snow, g, 835, 372, 900, 300, 968, 372, 935, 358, 902, 390, 866, 355); }
  ground(grass, g, 590, 30);
  const wool = (x, y, rx, ry, n, c) => form(c, g, p => {
    const pt = (a, k = 1) => [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k];
    p.moveTo(...pt(0));
    for (let i = 0; i < n; i++) p.quadraticCurveTo(...pt((i + 0.5) / n * TAU, 1.22), ...pt((i + 1) / n * TAU));
  });
  layer(g, 'body');
  for (const a of [560, 640, 790, 870]) { flat(sand, g, a - 30, 640, 60, 170, 22); flat(dark, g, a - 34, 785, 68, 44, 14); }
  wool(905, 540, 55, 65, 8, cream);
  wool(720, 600, 210, 140, 14, cream);
  // the long woolly neck
  blob(cream, g, [[480, 300], [620, 300], [620, 420], [660, 520], [620, 650], [520, 660], [470, 560], [490, 440]]);
  if (!big) for (const [a, b] of [[520, 400], [570, 470], [525, 540]]) line(g, p => p.arc(a, b, 26, 0.3, 2.9));
  for (const d of [-1, 1]) {
    blob(sand, g, flip(540, d, [[570, 190], [640, 40, 1], [665, 130], [645, 220]]));
    blob(blush, g, flip(540, d, [[600, 180], [638, 90, 1], [640, 165]]));
  }
  wool(540, 275, 140, 130, 13, cream);
  blob(sand, g, [[540, 240], [620, 275], [635, 370], [540, 420], [445, 370], [460, 275]]);
  wool(540, 195, 88, 55, 9, snow);
  eyes(g, 540, 285, 56, 24);
  muzzle(g, 540, 345, 56);
  layer(g);
  if (!big) {
    layer(g, 'body');
    flat(red, g, 478, 455, 150, 40, 18); for (const k of [505, 553, 601]) { line(g, p => { p.moveTo(k, 495); p.lineTo(k, 515); }); fill([sun, blue, violet][(k - 505) / 48], g, k, 535, 22); }
    layer(g);
    for (const [a, b] of [[120, 780], [300, 850], [1080, 780]]) tuft(g, a, b, 42);
    layer(g, 'body');
    for (const [a, b] of [[660, 560], [760, 640], [820, 550]]) line(g, p => p.arc(a, b, 34, 0.3, 2.9));
    layer(g);
  }
  if (fine) {
    layer(g, 'body');
    for (const [a, c] of [[720, violet], [790, rose], [860, sun]]) flat(c, g, a - 35, 462 + (a - 720) * 0.12, 70, 130, 12);
    layer(g);
    layer(g, 'body');
    for (const a of [720, 790, 860]) star(snow, g, a, 528 + (a - 720) * 0.12, 24);
    layer(g);
    flowers(g, rng, [[90, 690], [230, 720], [380, 800], [1010, 690], [1130, 860], [970, 830]], 34);
    butterfly(g, 330, 180, 44, orange, sun); butterfly(g, 820, 170, 40, violet, lilac);
  }
}

// ---- highland cow ----
function highland(g, rng, big, fine) {
  if (!big) cloud(g, 600 + int(rng, -30, 30), 95, 75);
  if (!big) sides(lilac, g, 30, 640, 230, 390, 420, 560, 620, 420, 870, 640);
  if (!big) sides(violet, g, 660, 640, 960, 360, 1170, 560, 1170, 640);
  ground(grass, g, 610, 40);
  if (!big) { fence(g, 30, 270, 590, 120); fence(g, 930, 1170, 590, 120); }
  const x = 600;
  blob(ginger, g, [[x - 250, 560], [x + 250, 560], [x + 350, 640], [x + 420, 720, 1], [x + 370, 735, 1], [x + 440, 830, 1], [x + 380, 820, 1], [x + 390, 870, 1], [x - 390, 870, 1], [x - 380, 820, 1], [x - 440, 830, 1], [x - 370, 735, 1], [x - 420, 720, 1], [x - 350, 640]]);
  if (!big) for (const d of [-1, 1]) for (const k of [0, 1]) curve(g, x + d * (290 - k * 40), 700 + k * 40, x + d * (310 - k * 30), 780 + k * 30, x + d * (285 - k * 40), 840 + k * 20);
  // wide horns
  for (const d of [-1, 1]) limb(cream, g, [[x + d * 140, 250], [x + d * 320, 290], [x + d * 440, 230], [x + d * 455, 90]], [105, 82, 60, 14]);
  for (const d of [-1, 1]) {
    blob(ginger, g, flip(x, d, [[x + 190, 340], [x + 310, 355], [x + 385, 440, 1], [x + 300, 470], [x + 200, 450]]));
    blob(blush, g, flip(x, d, [[x + 230, 375], [x + 310, 385], [x + 345, 430, 1], [x + 250, 428]]));
  }
  blob(ginger, g, [[x, 190], [x + 180, 230], [x + 255, 380], [x + 230, 520, 1], [x + 235, 650, 1], [x + 160, 640, 1], [x + 120, 700], [x, 725], [x - 120, 700], [x - 160, 640, 1], [x - 235, 650, 1], [x - 230, 520, 1], [x - 255, 380], [x - 180, 230]]);
  blob(sand, g, [[x, 500], [x + 140, 530], [x + 150, 630], [x, 680], [x - 150, 630], [x - 140, 530]]);
  for (const d of [-1, 1]) fill(coal, g, x + d * 62, 575, 25, 34, d * 0.5);
  curve(g, x - 70, 638, x, 668, x + 70, 638);
  eyes(g, x, 440, 100, 31);
  // the shaggy fringe
  const k = int(rng, -15, 15);
  blob(amber, g, [[x - 170, 240], [x - 60, 160], [x + 80, 165], [x + 180, 250], [x + 210, 390, 1], [x + 130, 330], [x + 105, 415 + k, 1], [x + 45, 320], [x + 5, 430, 1], [x - 40, 330], [x - 100, 410 - k, 1], [x - 130, 330], [x - 210, 400, 1]]);
  if (!big) {
    for (const d of [-1, 0, 1]) curve(g, x + d * 30, 190, x + d * 95, 250, x + d * 100, 320);
    for (const [a, b] of [[110, 800], [200, 860], [1000, 830], [1100, 780]]) tuft(g, a, b, 42);
  }
  if (fine) {
    for (const d of [-1, 1]) for (const n of [0, 1]) curve(g, x + d * (200 - n * 25), 470 + n * 20, x + d * (215 - n * 25), 540, x + d * (185 - n * 20), 590);
    flowers(g, rng, [[90, 690], [190, 730], [1010, 700], [1120, 660], [100, 870], [1130, 860]], 36);
    butterfly(g, 130, 340, 44, violet, lilac); butterfly(g, 1080, 340, 40, orange, sun);
    for (const [a, b] of [[x - 45, 118], [x + 35, 100]]) bloom(g, a, b + 70, 34, pink, sun, 5, rng() * 2);
    for (const [a, b] of [[120, 130], [330, 80], [880, 90], [1070, 160]]) bloom(g, a, b, 40, lilac, sun, 5, rng() * 2);
    for (const [a, b] of [[300, 850], [900, 860]]) ladybird(g, a, b, 26);
    for (const [a, b] of [[60, 780], [250, 830], [950, 790], [1140, 750]]) tuft(g, a, b, 32);
  }
}

const a = ['animals'], n = ['animals', 'nature'];
export const FARM = [
  page('puppy', 'Puppy', 'A puppy by the kennel.', a, sky, puppy, { moves: 'hop' }),
  page('kitten', 'Kitten', 'A kitten on a cushion.', a, wall, kitten, { moves: 'hop' }),
  page('hamster', 'Hamster', 'Run, little hamster, run!', a, wall, hamster, { moves: 'hop' }),
  page('guineapig', 'Guinea Pig', 'A guinea pig and a lettuce leaf.', a, sky, guineapig),
  page('goldfish', 'Goldfish', 'A goldfish swims in its bowl.', a, wall, goldfish, { moves: 'swim' }),
  page('hutch', 'Rabbit Hutch', 'A floppy eared rabbit at home.', a, sky, hutch, { moves: 'hop' }),
  page('pony', 'Pony', 'A pony in the paddock.', a, sky, pony, { moves: 'sway' }),
  page('horse', 'Horse', 'Hello, horse in the stable!', a, sky, horse),
  page('cow', 'Cow and Calf', 'A cow and her little calf.', n, sky, cow, { moves: 'sway' }),
  page('pig', 'Muddy Pig', 'A happy pig in the mud.', n, sky, pig, { moves: 'sway' }),
  page('goat', 'Goat', 'A goat up on the rocks.', n, sky, goat, { moves: 'hop' }),
  page('donkey', 'Donkey', 'A donkey with a basket of flowers.', a, sky, donkey, { moves: 'sway' }),
  page('mouse', 'Mouse', 'A mouse with a big piece of cheese.', a, wall, mouse, { moves: 'hop' }),
  page('sheepdog', 'Sheepdog', 'A sheepdog watches the sheep.', n, sky, sheepdog, { moves: 'sway' }),
  page('alpaca', 'Alpaca', 'A woolly alpaca in the hills.', n, sky, alpaca, { moves: 'sway' }),
  page('highland', 'Highland Cow', 'A shaggy cow with long horns.', n, sky, highland),
];
