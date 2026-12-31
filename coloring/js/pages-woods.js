// Woodland and wild animals: one big friendly hero to a page.
import { int } from '../../js/engine/random.js';
import { TAU, dot, layer, line } from './pen.js';
import { page, fill, flat, sides, form, star, leaf, ground, cloud, sunny, mushroom, acorn, palm } from './season.js';

const sun = '#ffd646', amber = '#ffb52e', orange = '#ff9a2e', red = '#ee5a50', rose = '#f26088', pink = '#ffb3c0', violet = '#9668d2';
const blue = '#5c97e8', pale = '#c5e9ff', teal = '#46b7a6', aqua = '#a8ece6', sky = '#d9efff';
const lime = '#b5e05a', grass = '#a6da78', green = '#5fbc68', forest = '#3f9a58';
const brown = '#b57c4e', wood = '#d69d62', tan = '#e8b980', sand = '#f4dba0', cream = '#fdf0d5', snow = '#fdfdf8', grey = '#cfd8e8', slate = '#9aa3bd', coal = '#6d6f86';

// Points along a smooth curve through [x, y, r] stops.
function spline(stops, closed) {
  const n = stops.length, out = [];
  const stop = i => stops[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < 12; k++) {
    const t = k / 12, [a, b, c, d] = [stop(i - 1), stop(i), stop(i + 1), stop(i + 2)];
    out.push(b.map((v, j) => 0.5 * (2 * v + (c[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * t * t + (3 * v - a[j] - 3 * c[j] + d[j]) * t * t * t)));
  }
  if (!closed) out.push(stops[n - 1]);
  return out;
}
const trace = pts => p => { for (const [x, y] of pts) p.lineTo(x, y); };
// A soft closed shape through the points.
const soft = (colour, g, ...xy) => form(colour, g, trace(spline(xy, true)));
// A limb, tail or body along a spine of [x, y, half width]; from and to cut out one band of it.
function tube(colour, g, stops, from = 0, to = 1) {
  const all = spline(stops), last = all.length - 1, i0 = Math.round(from * last), i1 = Math.round(to * last);
  const way = i => { const a = all[Math.max(0, i - 1)], b = all[Math.min(last, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  const side = (i, turn) => { const [x, y, r] = all[i], a = way(i) + turn; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; };
  const cap = (i, start) => Array.from({ length: 11 }, (_, k) => side(i, start - (k + 1) * Math.PI / 12));
  const pts = [];
  for (let i = i0; i <= i1; i++) pts.push(side(i, Math.PI / 2));
  if (to >= 1) pts.push(...cap(i1, Math.PI / 2));
  for (let i = i1; i >= i0; i--) pts.push(side(i, -Math.PI / 2));
  if (from <= 0) pts.push(...cap(i0, -Math.PI / 2));
  form(colour, g, trace(pts));
}
const eyes = (g, x, y, gap, r) => { for (const d of [-1, 1]) dot(g, x + d * gap, y, r); };
const grin = (g, x, y, w) => line(g, p => { p.moveTo(x - w, y); p.quadraticCurveTo(x, y + w * 0.8, x + w, y); });
const snout = (g, x, y, rx) => { fill(coal, g, x, y, rx, rx * 0.7); line(g, p => { p.moveTo(x, y + rx * 0.7); p.lineTo(x, y + rx * 1.25); }); grin(g, x, y + rx * 1.25, rx); };
const happyShut = (g, x, y, r) => line(g, p => p.arc(x, y + r * 0.5, r, Math.PI + 0.3, TAU - 0.3));
const curve = (g, x0, y0, cx, cy, x1, y1) => line(g, p => { p.moveTo(x0, y0); p.quadraticCurveTo(cx, cy, x1, y1); });
// Grass, flowers and stars stay broad: small slivers come out bare in the coloured example.
const tuft = (g, x, y, size) => { const s = Math.max(size, 58); sides(green, g, x - s, y, x - s * 0.9, y - s, x - s * 0.34, y - s * 0.62, x, y - s * 1.3, x + s * 0.34, y - s * 0.62, x + s * 0.9, y - s, x + s, y); };
const posy = (g, x, y, size, colour, turn = 0) => {
  const r = Math.max(size, 48), a = i => turn + i * TAU / 5, px = (i, d) => x + Math.cos(a(i)) * r * d, py = (i, d) => y + Math.sin(a(i)) * r * d;
  form(colour, g, p => { p.moveTo(px(0, 0.8), py(0, 0.8)); for (let i = 0; i < 5; i++) p.quadraticCurveTo(px(i + 0.5, 1.5), py(i + 0.5, 1.5), px(i + 1, 0.8), py(i + 1, 0.8)); });
  fill(sun, g, x, y, Math.max(16, r * 0.32));
};
const flowers = (g, rng, spots, r) => spots.forEach(([x, y], i) => posy(g, x + int(rng, -6, 6), Math.min(y, 870 - Math.max(r, 48) * 1.2), r, [rose, violet, amber, red][(i + int(rng, 0, 3)) % 4], int(rng, 0, 9) / 5));
const stars = (g, rng, spots, r) => spots.forEach(([x, y]) => star(sun, g, x + int(rng, -6, 6), y + int(rng, -6, 6), r * 1.3, 5, 0.6));
const moon = (g, x, y, r) => form(sun, g, p => { p.arc(x, y, r, -1.2, 2.3); p.bezierCurveTo(x - r * 0.1, y + r * 0.2, x - r * 0.1, y - r * 0.4, x + Math.cos(-1.2) * r, y + Math.sin(-1.2) * r); });
const fir = (g, x, foot, s) => {
  flat(brown, g, x - s * 0.13, foot - s * 0.45, s * 0.26, s * 0.45, 4);
  for (const [dy, w] of [[0.3, 0.75], [0.8, 0.62], [1.3, 0.48]]) { const y = foot - dy * s; form(forest, g, p => { p.moveTo(x, y - s * 0.85); p.lineTo(x + w * s, y); p.quadraticCurveTo(x, y + s * 0.12, x - w * s, y); p.lineTo(x, y - s * 0.85); }); }
};
const pond = (g, y) => { ground(pale, g, y, 14); };
const ripple = (g, x, y, w) => curve(g, x - w, y, x, y + w * 0.22, x + w, y);
const lily = (g, x, y, s, flower) => { form(green, g, p => { p.ellipse(x, y, s, s * 0.34, 0, -1.2, TAU - 1.9); p.lineTo(x, y); }); if (flower) posy(g, x - s * 0.2, y - s * 0.18, 56, pink); };

function bear(g, rng, big, fine) {
  if (big) { cloud(g, 180, 170, 100); cloud(g, 1020, 170, 100); }
  else { sunny(g, 150, 150, 60); cloud(g, 1010, 140, 90); for (const [x, s] of [[180, 190], [1020, 200], ...(fine ? [[255, 130], [955, 130]] : [])]) fir(g, x, 710, s); }
  ground(grass, g, 700);
  layer(g, 'body');
  for (const d of [-1, 1]) { fill(brown, g, 600 + d * 185, 200, 85); fill(tan, g, 600 + d * 185, 200, 44); }
  soft(brown, g, [600, 400], [780, 500], [850, 700], [780, 830], [600, 845], [420, 830], [350, 700], [420, 500]);
  if (!big) fill(tan, g, 600, 620, 150, 170);
  soft(brown, g, [600, 140], [800, 210], [850, 360], [760, 480], [600, 520], [440, 480], [350, 360], [400, 210]);
  fill(tan, g, 600, 415, 125, 90); eyes(g, 600, 300, 95, 23); snout(g, 600, 385, 45);
  // feet with pads, then the pot, then the arms hugging it
  for (const d of [-1, 1]) {
    const x = 600 + d * 235; fill(brown, g, x, 775, 105, 92); fill(tan, g, x, 795, 58, 48);
    if (!big) for (const [a, b] of [[-52, 727], [0, 709], [52, 727]]) fill(tan, g, x + a, b, 21);
  }
  soft(orange, g, [520, 600], [680, 600], [735, 690], [690, 800], [600, 815], [510, 800], [465, 690]);
  flat(red, g, 495, 560, 210, 52, 18);
  form(amber, g, p => { p.moveTo(505, 612); p.lineTo(695, 612); p.bezierCurveTo(700, 660, 660, 640, 650, 690); p.bezierCurveTo(645, 720, 610, 715, 612, 680); p.bezierCurveTo(610, 640, 560, 700, 540, 660); p.quadraticCurveTo(500, 660, 505, 612); });
  for (const d of [-1, 1]) tube(brown, g, [[600 + d * 215, 540, 55], [600 + d * 215, 660, 55], [600 + d * 130, 700, 52]]);
  layer(g);
  if (big) return;
  for (const [x, y] of [[300, 300], [905, 290], ...(fine ? [[330, 130], [830, 120]] : [])]) {
    const by = y + int(rng, -30, 30);
    for (const d of [-1, 1]) fill(sky, g, x + d * 20, by - 40, 20, 30, d * 0.5);
    fill(sun, g, x, by, 46, 33); line(g, p => { p.moveTo(x - 4, by - 33); p.lineTo(x - 4, by + 33); p.moveTo(x + 20, by - 29); p.lineTo(x + 20, by + 29); }); dot(g, x - 26, by - 5, 6);
  }
  flowers(g, rng, [[120, 790], [1080, 790], ...(fine ? [[230, 850], [970, 850], [210, 750], [990, 750]] : [])], fine ? 34 : 42);
}

function panda(g, rng, big, fine) {
  const stalk = (x, top, w, lean) => {
    const n = big ? 3 : fine ? 6 : 4, h = (860 - top) / n;
    for (let i = 0; i < n; i++) flat(lime, g, x + lean * i - w / 2, 860 - h * (i + 1), w, h, 12);
    for (let i = 1; i < (big ? 1 : n); i++) { const d = (i + (x > 600)) % 2 ? 1 : -1, y = 860 - h * i; leaf(green, g, x + lean * (i - 0.5) + d * w / 2, y, big ? 130 : 90, d * (1.1 + int(rng, 0, 4) / 10)); }
  };
  if (!big) sunny(g, 250, 90, 40);
  stalk(110, 90, 58, 6); stalk(1090, 110, 58, -6);
  if (!big) { stalk(235, 260, 46, -3); stalk(965, 230, 46, 3); }
  ground(grass, g, 750);
  layer(g, 'body');
  for (const d of [-1, 1]) { fill(coal, g, 600 + d * 205, 175, 92); if (fine) fill(slate, g, 600 + d * 210, 170, 45); }
  soft(snow, g, [600, 420], [800, 520], [850, 700], [760, 830], [600, 845], [440, 830], [350, 700], [400, 520]);
  soft(snow, g, [600, 140], [810, 215], [865, 380], [760, 505], [600, 540], [440, 505], [335, 380], [390, 215]);
  for (const d of [-1, 1]) {
    fill(coal, g, 600 + d * 118, 335, 68, 90, d * 0.7);
    fill(snow, g, 600 + d * 108, 322, 33); dot(g, 600 + d * 105, 325, 19);
  }
  snout(g, 600, 420, 42);
  for (const d of [-1, 1]) {
    fill(coal, g, 600 + d * 220, 775, 110, 90); fill(snow, g, 600 + d * 225, 798, 52, 44);
    if (!big) for (const [a, b] of [[-55, 730], [0, 712], [55, 730]]) fill(snow, g, 600 + d * 220 + a, b, 20);
  }
  // one bamboo shoot held across the chest, in both paws
  tube(lime, g, [[360, 690, 22], [800, 520, 22]]);
  for (const [x, y, t] of [[790, 525, 0.5], ...(big ? [] : [[800, 520, 1.5], [760, 537, -0.3]])]) leaf(green, g, x, y, 120, t);
  tube(coal, g, [[415, 540, 56], [385, 630, 56], [430, 672, 54], [515, 645, 52]]);
  tube(coal, g, [[785, 540, 56], [815, 610, 56], [765, 640, 54], [690, 585, 52]]);
  layer(g);
  if (big) return;
  for (const x of [200, 1000, ...(fine ? [80, 1112] : [])]) tuft(g, x, 866, 58);
  if (fine) { cloud(g, 850, 110, 75); flowers(g, rng, [[180, 800], [1020, 800]], 30); }
}

function redpanda(g, rng, big, fine) {
  cloud(g, 180, 150, 90); if (!big) { sunny(g, 780, 130, 60); cloud(g, 330, 790, 90); cloud(g, 640, 840, 70); }
  flat(brown, g, 960, 24, 130, 852, 20);
  tube(wood, g, [[75, 560, 42], [400, 600, 48], [700, 590, 50], [990, 560, 55]]);
  const tail = [[760, 470, 62], [890, 520, 70], [880, 660, 74], [800, 770, 60], [700, 810, 40]];
  tube(orange, g, tail);
  const n = big ? 3 : fine ? 7 : 5;
  for (let i = 1; i < n; i += 2) tube(cream, g, tail, i / n, (i + 1) / n);
  soft(orange, g, [380, 390], [600, 330], [800, 380], [850, 500], [760, 570], [500, 580], [360, 520]);
  // short legs, paws planted on the branch
  for (const [x, y] of [[465, 585], [565, 600], [690, 595], [790, 575]]) {
    tube(brown, g, [[x, 500, 40], [x + 4, y - 30, 34]]); fill(brown, g, x + 4, y - 8, 46, 32);
    if (!big) for (const d of [-1, 1]) curve(g, x + 4 + d * 14, y + 4, x + 4 + d * 16, y + 12, x + 4 + d * 14, y + 22);
  }
  for (const d of [-1, 1]) {
    const x = 400 + d * 140;
    sides(orange, g, x - d * 80, 210, x + d * 75, 130, x + d * 55, 320);
    sides(snow, g, x - d * 30, 215, x + d * 50, 170, x + d * 38, 270);
  }
  soft(orange, g, [400, 190], [560, 250], [620, 390], [520, 500], [400, 525], [280, 500], [180, 390], [240, 250]);
  for (const d of [-1, 1]) {
    soft(snow, g, [400 + d * 95, 365], [400 + d * 185, 345], [400 + d * 205, 420], [400 + d * 130, 455], [400 + d * 80, 430]);
    fill(snow, g, 400 + d * 85, 295, 42, 27, d * 0.3);
  }
  soft(snow, g, [400, 372], [475, 410], [470, 470], [400, 500], [330, 470], [325, 410]);
  eyes(g, 400, 352, 82, 22); snout(g, 400, 420, 33);
  const leaves = [[120, 590, -0.5], [960, 200, -0.7], ...(big ? [] : [[180, 540, 0.4], [920, 300, -1.1], [1100, 420, 1.0], [260, 615, 2.6], [930, 760, -1.9], [1090, 700, 1.4]]), ...(fine ? [[120, 540, -1], [620, 640, 3], [900, 400, -1.8], [1100, 280, 0.6], [940, 90, -0.9], [880, 110, 0.2], [900, 160, -1.4], [885, 100, 1.6]] : [])];
  if (fine) tube(wood, g, [[970, 260, 24], [920, 200, 14], [880, 100, 9]]);
  for (const [x, y, t] of leaves) leaf(green, g, x, y, big ? 130 : 95, t + int(rng, -2, 2) / 10);
}

function koala(g, rng, big, fine) {
  if (!big) { sunny(g, 170, 150, 62); cloud(g, 170, 640, 85); }
  ground(sand, g, 790);
  layer(g, 'body');
  tube(wood, g, [[800, 785, 85], [780, 480, 75], [800, 60, 62]]);
  tube(wood, g, [[800, 300, 34], [930, 240, 26], [1090, 130, 16]]);
  tube(wood, g, [[800, 180, 30], [690, 118, 20], [600, 108, 13]]);
  const sprig = (x, y, t) => leaf(teal, g, x, y, big ? 165 : 120, t + int(rng, -2, 2) / 10);
  for (const [x, y, t] of [[605, 112, -1.6], [660, 135, 3.0], [1060, 165, 2.4], [960, 220, 3.3], ...(big ? [] : [[1000, 190, 0.9], [640, 120, 0.1], [720, 135, 2.3], [890, 265, 2.6]]), ...(fine ? [[610, 120, 3.7], [760, 125, -0.3], [1085, 190, 1.3], [1040, 170, 3.6], [850, 125, 1.0], [930, 235, 0.1]] : [])]) sprig(x, y, t);
  soft(grey, g, [560, 440], [720, 470], [790, 600], [740, 720], [600, 750], [450, 700], [420, 560]);
  if (!big) soft(snow, g, [520, 500], [600, 490], [650, 590], [600, 690], [520, 680], [480, 590]);
  for (const d of [-1, 1]) {
    const x = 530 + d * 200;
    fill(grey, g, x, 245, 118, 112);
    if (big) fill(snow, g, x, 250, 66, 62); else soft(snow, g, [x, 180], [x + 62, 215], [x + 42, 245], [x + 68, 285], [x, 318], [x - 68, 285], [x - 42, 245], [x - 62, 215]);
  }
  soft(grey, g, [530, 185], [690, 240], [745, 370], [665, 470], [530, 505], [395, 470], [315, 370], [370, 240]);
  eyes(g, 530, 325, 105, 22);
  fill(coal, g, 530, 380, 55, 76); grin(g, 530, 468, 30);
  // one arm and one leg wrap the trunk
  tube(grey, g, [[660, 520, 56], [760, 500, 48], [850, 535, 40]]);
  tube(grey, g, [[620, 700, 68], [750, 690, 55], [860, 725, 42]]);
  for (const [x, y] of [[862, 538], [872, 728]]) for (const d of [-1, 0, 1]) curve(g, x + 8, y + d * 20, x + 30, y + d * 24, x + 42, y + d * 22 + 12);
  tube(grey, g, [[470, 520, 52], [500, 610, 46], [720, 610, 36]]);
  layer(g);
  if (big) return;
  for (const x of [140, 330, 1010, ...(fine ? [230, 1110, 500, 610] : [])]) tuft(g, x, 850 + int(rng, -8, 8), 48);
  if (fine) { flowers(g, rng, [[420, 840], [950, 840], [1080, 780]], 30); cloud(g, 1030, 420, 75); }
}

function kangaroo(g, rng, big, fine) {
  sunny(g, 1040, 150, 68); cloud(g, 200, 160, 95);
  if (!big) { form(orange, g, p => { p.moveTo(30, 720); p.bezierCurveTo(60, 500, 380, 500, 430, 720); }); form(amber, g, p => { p.moveTo(820, 720); p.bezierCurveTo(880, 560, 1120, 560, 1170, 720); }); }
  ground(sand, g, 700);
  // tail, far leg, body, joey in the pouch, near thigh and long foot
  layer(g, 'body');
  tube(wood, g, [[470, 610, 75], [330, 750, 52], [120, 800, 22]]);
  tube(wood, g, [[600, 640, 50], [690, 730, 34], [620, 820, 26], [770, 830, 25]]);
  soft(tan, g, [650, 260], [745, 330], [780, 480], [720, 640], [580, 720], [450, 660], [450, 530], [560, 390]);
  soft(cream, g, [700, 350], [760, 480], [720, 600], [650, 640], [640, 470]);
  // head
  for (const [dx, t] of [[-45, -0.45], [55, 0.2]]) { fill(tan, g, 700 + dx, 105, 36, 90, t); fill(pink, g, 700 + dx, 105, 16, 58, t); }
  soft(tan, g, [640, 190], [720, 150], [790, 200], [890, 255], [895, 305], [820, 330], [700, 320], [630, 270]);
  dot(g, 735, 225, 19); fill(coal, g, 878, 265, 24, 19); grin(g, 830, 300, 28);
  // joey peeping over the pouch
  for (const d of [-1, 1]) { fill(wood, g, 775 + d * 42, 402, 19, 50, d * 0.35); }
  soft(wood, g, [775, 425], [835, 465], [842, 515], [800, 548], [740, 540], [712, 495], [722, 450]);
  eyes(g, 780, 478, 27, 10); fill(coal, g, 790, 510, 13, 10);
  form(tan, g, p => { p.moveTo(660, 535); p.quadraticCurveTo(770, 570, 865, 520); p.bezierCurveTo(875, 640, 780, 690, 680, 650); p.quadraticCurveTo(645, 600, 660, 535); });
  tube(wood, g, [[640, 400, 32], [720, 450, 25], [800, 430, 20]]);
  soft(wood, g, [430, 560], [540, 510], [650, 590], [660, 700], [580, 750], [470, 710]);
  tube(wood, g, [[550, 700, 45], [450, 800, 28], [700, 838, 27]]);
  layer(g);
  if (big) return;
  for (const x of [190, 330, 900, 1080, ...(fine ? [100, 980, 820, 390] : [])]) tuft(g, x, 800 + int(rng, 0, 60), 45);
  if (fine) { flowers(g, rng, [[180, 740], [960, 760], [1100, 850], [880, 860]], 32); cloud(g, 420, 300, 70); tube(brown, g, [[1000, 700, 20], [995, 480, 14]]); for (const [x, y] of [[995, 440], [940, 500], [1055, 505]]) fill(green, g, x, y, 70, 48); }
}

function sloth(g, rng, big, fine) {
  if (!big) { sunny(g, 140, 760, 55); cloud(g, 940, 760, 100); cloud(g, 420, 800, 80); }
  const hang = (x, y, t, s) => leaf(green, g, x, y, s, t + int(rng, -2, 2) / 10);
  for (const [x, y, t] of [[150, 190, 3.4], [1060, 190, 2.9], [1000, 185, 3.3], ...(big ? [] : [[180, 190, 2.6], [320, 185, -0.5], [900, 185, 0.4], [120, 170, -0.8], [1030, 165, 0.7]]), ...(fine ? [[250, 180, 3.3], [560, 170, 0.2], [700, 170, -0.3], [430, 180, -0.2], [820, 180, 0.5]] : [])]) hang(x, y, t, big ? 200 : 140);
  const hung = big ? [] : [[160, 420], [1050, 450], ...(fine ? [[130, 580], [1080, 300], [130, 300]] : [])];
  // strings first and outside the sloth, so they tie on behind the branch
  for (const [x, y] of hung) curve(g, x, 195, x - 25, y / 2 + 90, x, y - 40);
  // far limbs behind the branch
  layer(g, 'body');
  tube(brown, g, [[480, 520, 50], [330, 380, 40], [350, 180, 34]]);
  tube(brown, g, [[720, 520, 50], [870, 380, 40], [850, 180, 34]]);
  // the branch comes away too: the sloth keeps hold of it
  tube(wood, g, [[65, 180, 34], [600, 200, 40], [1135, 170, 32]]);
  soft(wood, g, [430, 480], [600, 430], [780, 480], [830, 600], [740, 710], [600, 735], [450, 700], [370, 590]);
  // near limbs reach up and hook over the branch
  for (const [x, ex, sx] of [[280, 260, 450], [920, 940, 750]]) {
    tube(tan, g, [[sx, 560, 52], [ex, 400, 40], [x, 205, 36]]);
    for (const d of [-1, 0, 1]) form(cream, g, p => { const cx = x + d * 30; p.moveTo(cx - 12, 215); p.bezierCurveTo(cx - 24, 120, cx + 36, 120, cx + 24, 190); p.quadraticCurveTo(cx + 12, 160, cx + 10, 215); });
  }
  soft(tan, g, [600, 365], [745, 420], [790, 540], [720, 650], [600, 680], [480, 650], [410, 540], [455, 420]);
  soft(cream, g, [600, 420], [710, 450], [745, 545], [690, 620], [600, 640], [510, 620], [455, 545], [490, 450]);
  for (const d of [-1, 1]) { soft(brown, g, [600 + d * 35, 500], [600 + d * 70, 470], [600 + d * 155, 530], [600 + d * 140, 575], [600 + d * 60, 545]); fill(snow, g, 600 + d * 70, 510, 23); dot(g, 600 + d * 68, 512, 14); }
  fill(coal, g, 600, 555, 34, 25); grin(g, 600, 592, 48);
  layer(g);
  if (big) return;
  for (const [x, y] of hung) posy(g, x, y, 52, [rose, violet, amber][int(rng, 0, 2)]);
  if (fine) { for (const x of [110, 260, 720, 1090, 560]) leaf(forest, g, x, 875, 130, int(rng, -5, 5) / 10); }
}

function hedgehog(g, rng, big, fine) {
  cloud(g, 200, 150, 95); if (!big) { sunny(g, 1040, 140, 62); cloud(g, 640, 120, 75); }
  ground(grass, g, 700);
  const coat = (cx, cy, rx, ry, n, deep, colour, from, to) => form(colour, g, p => {
    p.moveTo(cx + Math.cos(from) * rx, cy + Math.sin(from) * ry);
    for (let i = 1; i <= n; i++) {
      const a = from + (to - from) * (i - 0.6) / n, b = from + (to - from) * i / n;
      p.lineTo(cx + Math.cos(a) * rx * deep, cy + Math.sin(a) * ry * deep); p.lineTo(cx + Math.cos(b) * rx, cy + Math.sin(b) * ry);
    }
  });
  layer(g, 'body');
  for (const x of [330, 470, 650, 760]) fill(tan, g, x, 730, 55, 42);
  coat(520, 610, 350, 310, big ? 13 : 21, 1.17, brown, Math.PI - 0.3, TAU + 0.3);
  if (!big) coat(520, 640, 250, 215, 11, 1.2, wood, Math.PI - 0.15, TAU + 0.15);
  if (fine) coat(520, 670, 150, 125, 7, 1.25, brown, Math.PI, TAU);
  // face: round cheek, pointed snout
  soft(cream, g, [720, 450], [850, 480], [940, 590], [1070, 650], [1060, 700], [920, 740], [760, 760], [670, 640]);
  fill(wood, g, 752, 488, 40, 46, -0.4); fill(pink, g, 752, 492, 19, 23, -0.4);
  dot(g, 855, 590, 27); fill(coal, g, 1062, 668, 36, 34); grin(g, 940, 690, 42);
  fill(pink, g, 820, 670, 36, 26);
  fill(red, g, 470, 270, 75, 70); tube(brown, g, [[470, 215, 9], [485, 165, 8]]); leaf(green, g, 488, 185, 85, 1.3);
  layer(g);
  mushroom(g, 130, 730, big ? 95 : 75);
  if (big) return;
  mushroom(g, 1090, 790, 62); mushroom(g, 215, 800, 42);
  for (const [x, y] of [[930, 830], [110, 850], ...(fine ? [[300, 840], [1020, 850]] : [])]) leaf([orange, red, amber][int(rng, 0, 2)], g, x, y, 90, 1.2 + int(rng, -4, 4) / 10);
  if (fine) { for (const [x, y] of [[560, 840], [640, 850], [840, 820]]) acorn(g, x, y, 34); for (const [x, y] of [[980, 370], [170, 380], [860, 270], [280, 260]]) leaf([orange, red, amber, sun][int(rng, 0, 3)], g, x, y, 85, int(rng, -15, 15) / 10); }
}

function deer(g, rng, big, fine) {
  if (big) cloud(g, 200, 180, 110);
  else { sunny(g, 120, 130, 56); cloud(g, 320, 250, 80); for (const [x, s] of [[165, 170], [300, 120], ...(fine ? [[1050, 160], [960, 110]] : [[1070, 150]])]) fir(g, x, 710, s); }
  ground(grass, g, 700);
  const legged = (x, c, hoof) => { tube(c, g, [[x, 560, 34], [x + hoof, 700, 22], [x + hoof - 4, 810, 19]]); flat(coal, g, x + hoof - 28, 800, 50, 40, 10); };
  layer(g, 'body');
  legged(400, wood, -20); legged(650, wood, 25);
  soft(tan, g, [300, 450], [450, 420], [650, 430], [760, 400], [800, 520], [700, 630], [450, 640], [310, 590]);
  soft(cream, g, [300, 450], [250, 420], [240, 500], [310, 540]);
  legged(350, tan, -45); legged(700, tan, 10);
  tube(tan, g, [[710, 520, 80], [790, 400, 52], [810, 330, 46]]);
  for (const d of [-1, 1]) {
    tube(sand, g, [[815 + d * 35, 240, 21], [815 + d * 90, 165, 18], [815 + d * 160, 130, 19], [815 + d * 185, 58, 17]]);
    tube(sand, g, [[815 + d * 80, 172, 19], [815 + d * 55, 68, 17]]);
    if (!big) tube(sand, g, [[815 + d * 158, 132, 20], [815 + d * 245, 108, 18]]);
    fill(tan, g, 815 + d * 130, 270, 85, 40, d * -0.4); fill(pink, g, 815 + d * 137, 268, 50, 19, d * -0.4);
  }
  soft(tan, g, [815, 220], [905, 265], [900, 360], [860, 460], [815, 480], [770, 460], [730, 360], [725, 265]);
  soft(cream, g, [815, 385], [865, 420], [850, 470], [815, 482], [780, 470], [765, 420]);
  eyes(g, 815, 330, 55, 19); fill(coal, g, 815, 420, 30, 23); grin(g, 815, 455, 26);
  layer(g);
  if (big) { for (const x of [130, 1060]) { tuft(g, x, 830, 75); } return; }
  layer(g, 'body');
  for (const [x, y] of [[420, 490], [520, 475], [610, 500], [470, 555], [570, 565], ...(fine ? [[380, 540], [660, 560], [360, 470]] : [])]) fill(snow, g, x + int(rng, -10, 10), y, 24, 20);
  layer(g);
  flowers(g, rng, [[120, 790], [530, 805], [960, 778], [1100, 836], ...(fine ? [[62, 855], [790, 852], [600, 725], [1045, 700]] : [])], fine ? 32 : 58);
  for (const x of [240, 890]) tuft(g, x, 866, 58);
}

function moose(g, rng, big, fine) {
  if (!big) { sunny(g, 600, 75, 34); for (const [x, s] of [[165, 180], [1030, 190], ...(fine ? [[230, 130], [975, 120], [320, 90]] : [[240, 120]])]) fir(g, x, 690, s); }
  else { fir(g, 180, 700, 200); fir(g, 1020, 700, 200); }
  pond(g, 690);
  soft(brown, g, [600, 440], [800, 520], [880, 720], [800, 790], [400, 790], [320, 720], [400, 520]);
  for (const d of [-1, 1]) {
    const X = x => 600 + d * x;
    layer(g, 'part', [X(70), 470, d * -0.1, 3]);
    soft(sand, g, [X(70), 260], [X(150), 250], [X(190), 80], [X(245), 155], [X(310), 55], [X(350), 150], [X(440), 75], [X(440), 190], [X(520), 180], [X(440), 300], [X(270), 345], [X(150), 300], [X(70), 300]);
    if (!big) curve(g, X(120), 280, X(260), 300, X(400), 200);
    fill(brown, g, X(185), 370, 90, 42, d * -0.3); fill(pink, g, X(192), 368, 52, 20, d * -0.3);
    layer(g);
  }
  soft(wood, g, [600, 220], [720, 260], [740, 400], [700, 520], [760, 620], [720, 720], [600, 740], [480, 720], [440, 620], [500, 520], [460, 400], [480, 260]);
  soft(tan, g, [600, 525], [730, 570], [755, 650], [710, 725], [600, 742], [490, 725], [445, 650], [470, 570]);
  eyes(g, 600, 375, 80, 22);
  for (const d of [-1, 1]) fill(coal, g, 600 + d * 75, 625, 25, 34, d * -0.4);
  grin(g, 600, 690, 62);
  for (const [x, w] of [[600, 260], [190, 90], [1010, 90]]) ripple(g, x, 800, w);
  lily(g, 180, 760, 85, true); lily(g, 1020, 830, 95, true);
  if (big) return;
  lily(g, 360, 845, 70); lily(g, 890, 750, 60); for (const x of [495, 705]) cloud(g, x, 150, 55);
  if (fine) { lily(g, 600, 840, 80, true); for (const x of [70, 120, 1100, 1140]) { curve(g, x, 800, x, 700, x + int(rng, -10, 10), 600); fill(brown, g, x, 620 + (x % 60), 15, 44); } }
}

function raccoon(g, rng, big, fine) {
  moon(g, 160, 170, 90);
  stars(g, rng, [[130, 360], [1050, 130], ...(big ? [] : [[900, 270], [860, 80], [110, 510], [1100, 420]]), ...(fine ? [[470, 70], [730, 80], [290, 320], [980, 370], [320, 540]] : [])], big ? 48 : 30);
  ground(green, g, 720);
  layer(g, 'body');
  const tail = [[720, 660, 62], [870, 650, 75], [950, 530, 72], [920, 380, 60], [850, 320, 30]];
  tube(slate, g, tail);
  const n = big ? 3 : fine ? 11 : 7;
  for (let i = 1; i < n; i += 2) tube(coal, g, tail, i / n, (i + 1) / n);
  soft(slate, g, [560, 400], [710, 470], [770, 620], [720, 730], [560, 750], [410, 730], [350, 620], [420, 470]);
  if (!big) soft(grey, g, [560, 500], [650, 560], [640, 690], [560, 710], [480, 690], [470, 560]);
  for (const d of [-1, 1]) { sides(slate, g, 560 + d * 80, 190, 560 + d * 230, 100, 560 + d * 220, 300); if (!big) sides(grey, g, 560 + d * 125, 190, 560 + d * 200, 145, 560 + d * 195, 250); }
  soft(grey, g, [560, 155], [720, 210], [790, 330], [850, 400], [720, 420], [650, 480], [560, 500], [470, 480], [400, 420], [270, 400], [330, 330], [400, 210]);
  for (const d of [-1, 1]) {
    soft(coal, g, [560 + d * 30, 335], [560 + d * 100, 275], [560 + d * 190, 310], [560 + d * 215, 375], [560 + d * 130, 395], [560 + d * 55, 390]);
    fill(snow, g, 560 + d * 105, 332, 32); dot(g, 560 + d * 103, 334, 19);
  }
  soft(snow, g, [560, 370], [630, 420], [625, 460], [560, 485], [495, 460], [490, 420]);
  snout(g, 560, 418, 29);
  layer(g);
  // on a log, holding an apple in both hands
  flat(wood, g, 200, 730, 780, 120, 55); fill(sand, g, 915, 790, 55, 58); fill(wood, g, 915, 790, 26, 28);
  layer(g, 'body');
  for (const d of [-1, 1]) { fill(coal, g, 560 + d * 120, 740, 75, 38); }
  layer(g);
  layer(g, 'body');
  fill(red, g, 560, 600, 68, 65); leaf(green, g, 566, 540, 70, 0.9);
  for (const d of [-1, 1]) { tube(slate, g, [[560 + d * 160, 530, 40], [560 + d * 145, 630, 34], [560 + d * 85, 615, 28]]); fill(coal, g, 560 + d * 68, 612, 34, 40); }
  layer(g);
  if (big) return;
  for (const x of [100, 1096]) tuft(g, x, 866, 60);
  for (const [x, y] of [[320, 790], [470, 800], [720, 780]]) curve(g, x, y, x + 60, y + 8, x + 110, y);
  mushroom(g, 130, 730, 60); if (fine) { mushroom(g, 1090, 730, 56); mushroom(g, 70, 760, 38); }
}

function beaver(g, rng, big, fine) {
  sunny(g, 120, 140, 60); if (!big) { cloud(g, 620, 130, 85); for (const [x, s] of [[1060, 150], [960, 110], ...(fine ? [[870, 85]] : [])]) fir(g, x, 530, s); }
  ground(grass, g, 500, 30);
  form(wood, g, p => { p.moveTo(830, 620); p.bezierCurveTo(850, 350, 1110, 350, 1140, 620); });
  if (!big) for (const [x, y, a, b] of [[870, 520, 1000, 450], [990, 440, 1100, 540], [900, 600, 990, 520], [1010, 540, 1110, 600]]) tube(brown, g, [[x, y, 15], [a, b, 15]]);
  pond(g, 610);
  // the flat scaly tail lies out on the bank behind
  soft(coal, g, [470, 640], [360, 610], [190, 600], [90, 660], [130, 730], [260, 745], [380, 720], [480, 700]);
  if (!big) { for (const x of fine ? [170, 240, 310, 380] : [200, 310]) { curve(g, x, 625, x + 40, 670, x, 730); curve(g, x + 40, 625, x, 670, x + 40, 725); } }
  soft(brown, g, [600, 350], [730, 440], [780, 600], [700, 730], [540, 750], [420, 690], [430, 530]);
  soft(tan, g, [640, 480], [720, 560], [710, 670], [630, 710], [560, 640], [570, 540]);
  for (const d of [-1, 1]) { fill(brown, g, 640 + d * 125, 185, 48); fill(tan, g, 640 + d * 125, 185, 22); }
  soft(brown, g, [640, 160], [770, 210], [820, 330], [760, 440], [640, 465], [520, 440], [460, 330], [510, 210]);
  soft(tan, g, [640, 335], [725, 345], [745, 410], [690, 440], [640, 430], [590, 440], [535, 410], [555, 345]);
  eyes(g, 640, 280, 80, 21); fill(coal, g, 640, 355, 42, 28); grin(g, 640, 400, 50);
  for (const d of [-1, 1]) flat(snow, g, 640 + (d < 0 ? -38 : 0), 422, 38, 58, 8);
  // gnawed stick in both paws
  tube(wood, g, [[380, 560, 34], [900, 540, 34]]); fill(sand, g, 905, 540, 20, 33); leaf(green, g, 430, 530, 90, -0.7);
  for (const x of [540, 750]) { tube(brown, g, [[x + (x < 640 ? -20 : 20), 500, 38], [x, 560, 36]]); for (const d of [-1, 0, 1]) fill(brown, g, x + d * 27, 578, 15, 27); }
  for (const x of [520, 690]) fill(coal, g, x, 745, 85, 34);
  // the dam of logs it sits on
  const logs = [[300, 760, 420], [730, 765, 380], [170, 815, 330], [510, 820, 400]];
  for (const [x, y, w] of logs.slice(0, big ? 2 : 4)) { flat(wood, g, x, y, w, 58, 29); fill(sand, g, x + w - 24, y + 29, 22, 27); if (fine) { fill(wood, g, x + w - 24, y + 29, 9, 12); curve(g, x + 40, y + 30, x + w / 2, y + 36, x + w - 80, y + 28); } }
  for (const [x, y] of big ? [] : [[110, 780], [1040, 720], [1080, 830], [950, 670]]) ripple(g, x, y + int(rng, -12, 12), 65);
  if (!big) { lily(g, 1060, 775, 70, true); for (const x of [70, 120, ...(fine ? [960, 1010] : [])]) { curve(g, x, 640, x, 560, x, 480); fill(brown, g, x, 500 + (x % 50), 15, 42); } }
  if (fine) { cloud(g, 300, 250, 70); for (const x of [200, 330, 830]) tuft(g, x, 570, 38); }
}

function badger(g, rng, big, fine) {
  cloud(g, 170, 150, 95); if (!big) { sunny(g, 1050, 130, 60); cloud(g, 880, 250, 60); }
  form(grass, g, p => { p.moveTo(24, 640); p.bezierCurveTo(200, 620, 260, 110, 600, 110); p.bezierCurveTo(940, 110, 1000, 620, 1176, 640); p.lineTo(1176, 876); p.lineTo(24, 876); });
  if (!big) for (const x of [145, 1055]) fir(g, x, 620, 150);
  form(coal, g, p => { p.moveTo(280, 720); p.bezierCurveTo(260, 200, 940, 200, 920, 720); });
  ground(sand, g, 710);
  soft(slate, g, [600, 420], [790, 500], [850, 660], [760, 750], [440, 750], [350, 660], [410, 500]);
  for (const d of [-1, 1]) { fill(coal, g, 600 + d * 185, 300, 62); fill(snow, g, 600 + d * 185, 300, 30); }
  const head = [[600, 270], [730, 300], [800, 420], [760, 540], [670, 650], [600, 685], [530, 650], [440, 540], [400, 420], [470, 300]];
  soft(snow, g, ...head);
  for (const d of [-1, 1]) {
    soft(coal, g, [600 + d * 55, 282], [600 + d * 150, 300], [600 + d * 195, 440], [600 + d * 135, 570], [600 + d * 60, 625], [600 + d * 55, 480]);
    fill(snow, g, 600 + d * 108, 420, 32); dot(g, 600 + d * 105, 424, 19);
  }
  fill(coal, g, 600, 600, 48, 35); grin(g, 600, 650, 30);
  for (const d of [-1, 1]) {
    const x = 600 + d * 210; fill(coal, g, x, 745, 92, 60);
    for (const t of [-1, 0, 1]) form(cream, g, p => { p.moveTo(x + t * 45 - 15, 782); p.lineTo(x + t * 45 + 15, 782); p.quadraticCurveTo(x + t * 45 + 8, 820, x + t * 45 - 6, 832); });
  }
  flowers(g, rng, [[150, 780], [1050, 780], ...(big ? [] : [[240, 560], [980, 560], [600, 815]])], big ? 58 : fine ? 40 : 58);
  if (big) return;
  mushroom(g, 180, 690, 55); for (const x of [80, 498, 702, 1112]) tuft(g, x, 868, 56);
  if (fine) { flowers(g, rng, [[330, 300], [870, 290], [450, 180], [750, 180], [170, 660], [1090, 680]], 28); mushroom(g, 1020, 690, 45); for (const [x, y] of [[252, 828], [948, 828]]) acorn(g, x, y, 30); }
}

function wolf(g, rng, big, fine) {
  fill(sun, g, 980, 230, 140); if (fine) for (const [x, y, r] of [[940, 180, 30], [1040, 260, 40], [950, 300, 22]]) fill(sun, g, x, y, r);
  stars(g, rng, [[110, 110], [290, 100], [860, 430], ...(big ? [] : [[180, 330], [630, 90], [1115, 80]]), ...(fine ? [[80, 470], [300, 230], [840, 570], [1110, 420], [460, 60]] : [])], big ? 46 : 30);
  form(grey, g, p => { p.moveTo(24, 700); p.quadraticCurveTo(250, 480, 520, 700); });
  form(grey, g, p => { p.moveTo(560, 710); p.quadraticCurveTo(900, 470, 1176, 690); p.lineTo(1176, 720); });
  if (!big) for (const [x, s] of [[1045, 170], [930, 120], ...(fine ? [[830, 90], [110, 130]] : [[120, 140]])]) fir(g, x, 710, s);
  ground(snow, g, 690);
  // sitting side on, nose to the sky
  tube(slate, g, [[380, 740, 55], [250, 780, 62], [150, 740, 50], [110, 660, 22]]);
  tube(slate, g, [[560, 540, 40], [610, 800, 27]]); fill(slate, g, 630, 815, 46, 28);
  // far ear, then back, head thrown back with its mouth open, and chest all in one outline
  sides(slate, g, 530, 260, 535, 75, 625, 220);
  form(grey, g, p => {
    p.moveTo(350, 720); p.bezierCurveTo(340, 560, 470, 470, 480, 340); p.bezierCurveTo(485, 250, 540, 215, 605, 215);
    p.quadraticCurveTo(665, 180, 745, 80); p.lineTo(805, 135); p.quadraticCurveTo(740, 215, 650, 285); p.lineTo(795, 230);
    p.quadraticCurveTo(765, 320, 660, 355); p.bezierCurveTo(710, 460, 695, 590, 620, 680); p.quadraticCurveTo(580, 750, 480, 790); p.lineTo(350, 720);
  });
  sides(grey, g, 484, 310, 420, 115, 590, 224); sides(pink, g, 493, 265, 450, 162, 549, 225);
  soft(snow, g, [622, 372], [684, 442], [676, 478], [648, 454], [624, 480], [604, 448], [580, 462], [592, 405]);
  fill(coal, g, 778, 97, 37, 29, 0.75); happyShut(g, 582, 290, 34);
  tube(grey, g, [[610, 520, 45], [680, 660, 30], [690, 800, 27]]); fill(grey, g, 715, 815, 52, 30);
  // haunch and hind paw
  soft(slate, g, [330, 660], [430, 600], [530, 680], [510, 780], [390, 800], [320, 750]);
  tube(slate, g, [[420, 790, 30], [560, 815, 26]]);
  if (big) return;
  for (const x of [200, 830, 1010, ...(fine ? [90, 930, 1120, 760] : [])]) tuft(g, x, 830 + int(rng, -20, 30), 36);
  cloud(g, 200, 220, 80); if (fine) cloud(g, 1050, 360, 75);
}

function otter(g, rng, big, fine) {
  if (!big) { sunny(g, 1060, 130, 58); cloud(g, 640, 110, 85); } else cloud(g, 800, 140, 110);
  form(grass, g, p => { p.moveTo(24, 330); p.quadraticCurveTo(200, 240, 420, 360); p.quadraticCurveTo(700, 270, 900, 350); p.quadraticCurveTo(1050, 300, 1176, 330); p.lineTo(1176, 420); p.lineTo(24, 420); });
  ground(pale, g, 390, 16);
  // floating on its back: tail, body, head, then what it holds
  layer(g, 'body');
  tube(brown, g, [[800, 640, 75], [960, 660, 52], [1110, 590, 18]]);
  for (const [x, t] of [[840, -0.5], [930, 0.35]]) { tube(brown, g, [[x - 40, 610, 40], [x, 500, 30]]); fill(tan, g, x + 6, 460, 45, 66, t); if (!big) for (const d of [-1, 1]) curve(g, x + 6 + d * 16, 405 + d * 5, x + 6 + d * 20, 430, x + 6 + d * 16, 450); }
  soft(brown, g, [350, 520], [600, 510], [850, 560], [890, 660], [760, 730], [500, 740], [300, 700]);
  soft(tan, g, [430, 545], [630, 540], [800, 580], [810, 630], [650, 665], [450, 660]);
  for (const d of [-1, 1]) { fill(brown, g, 290 + d * 165, 350, 52); fill(tan, g, 290 + d * 146, 370, 28); }
  soft(brown, g, [290, 290], [420, 330], [480, 450], [430, 580], [290, 620], [150, 580], [100, 450], [160, 330]);
  soft(cream, g, [290, 430], [360, 420], [440, 500], [400, 580], [290, 600], [180, 580], [140, 500], [220, 420]);
  happyShut(g, 210, 410, 34); happyShut(g, 370, 410, 34); fill(coal, g, 290, 468, 42, 30); grin(g, 290, 520, 45);
  for (const d of [-1, 1]) for (const t of [0, 1]) curve(g, 290 + d * 70, 500 + t * 30, 290 + d * 140, 485 + t * 45, 290 + d * 200, 500 + t * 55);
  form(pink, g, p => { p.moveTo(620, 590); p.bezierCurveTo(480, 500, 520, 400, 620, 405); p.bezierCurveTo(720, 400, 760, 500, 620, 590); });
  for (const x of [560, 620, 680]) curve(g, 620, 585, x, 510, x, 420 + Math.abs(x - 620) * 0.4);
  for (const d of [-1, 1]) { tube(brown, g, [[620 + d * 150, 620, 40], [620 + d * 105, 560, 32], [620 + d * 68, 545, 26]]); fill(tan, g, 620 + d * 62, 545, 30, 38); }
  layer(g);
  // water lapping over the body
  form(aqua, g, p => { p.moveTo(24, 700); for (let x = 24; x < 1176; x += 192) p.quadraticCurveTo(x + 96, 640, x + 192, 700); p.lineTo(1176, 876); p.lineTo(24, 876); });
  const fish = (x, y, d, c) => { sides(c, g, x - d * 55, y, x - d * 110, y - 40, x - d * 110, y + 40); fill(c, g, x, y, 72, 42); dot(g, x + d * 35, y - 6, 9); };
  fish(180, 800, 1, orange); fish(980, 790, -1, amber);
  if (big) return;
  fish(590, 815, 1, int(rng, 0, 1) ? red : violet); lily(g, 1090, 520, 70, true); lily(g, 90, 650, 60);
  for (const x of [300, 440, 760, ...(fine ? [1100, 70, 890] : [])]) fill(sky, g, x, 728 + int(rng, -6, 10), 19);
  for (const [x, s] of [[110, 130], [520, 100], ...(fine ? [[190, 90], [800, 110], [890, 75]] : [])]) fir(g, x, 350, s);
  if (fine) { fish(380, 840, -1, rose); fish(780, 840, -1, sun); cloud(g, 310, 140, 70); ripple(g, 1010, 470, 70); ripple(g, 110, 750, 50); }
}

function bat(g, rng, big, fine) {
  moon(g, 1075, 115, 76);
  stars(g, rng, [[140, 130], [300, 80], [870, 70], [1090, 690], [80, 660], ...(big ? [] : [[600, 70], [350, 710], [820, 730]]), ...(fine ? [[330, 850], [1120, 560], [180, 250], [600, 160], [470, 760], [700, 760]] : [])], big ? 45 : 30);
  if (!big) { cloud(g, 190, 760, 100); cloud(g, 950, 820, 80); } if (fine) { cloud(g, 640, 840, 70); }
  layer(g, 'body');
  // wings: arm along the top, finger bones fanning to the scalloped edge
  for (const d of [-1, 1]) {
    const X = x => 600 + d * x;
    form(violet, g, p => { p.moveTo(X(80), 420); p.quadraticCurveTo(X(220), 190, X(350), 250); p.quadraticCurveTo(X(500), 230, X(560), 330);
      p.quadraticCurveTo(X(470), 380, X(470), 500); p.quadraticCurveTo(X(370), 450, X(330), 580); p.quadraticCurveTo(X(240), 500, X(170), 620); p.quadraticCurveTo(X(150), 540, X(60), 560); });
    for (const [x, y] of big ? [[470, 500], [330, 580]] : [[560, 330], [470, 500], [330, 580], [170, 620]]) curve(g, X(350), 255, X((350 + x) / 2 + 20), (255 + y) / 2 - 40, X(x), y);
    curve(g, X(90), 410, X(220), 225, X(350), 255);
    sides(violet, g, X(345), 253, X(372), 190, X(390), 262);
    for (const f of [-1, 1]) fill(coal, g, X(45) + f * 14, 672, 12, 26);
    sides(coal, g, X(30), 300, X(175), 110, X(165), 360); sides(pink, g, X(70), 270, X(148), 173, X(142), 300);
  }
  soft(coal, g, [600, 430], [700, 490], [710, 590], [660, 655], [600, 665], [540, 655], [490, 590], [500, 490]);
  if (!big) soft(slate, g, [600, 530], [660, 560], [650, 620], [600, 640], [550, 620], [540, 560]);
  soft(slate, g, [600, 230], [720, 270], [775, 380], [720, 480], [600, 515], [480, 480], [425, 380], [480, 270]);
  for (const d of [-1, 1]) { fill(snow, g, 600 + d * 75, 352, 46); dot(g, 600 + d * 70, 356, 27); fill(pink, g, 600 + d * 118, 425, 30, 20); }
  fill(coal, g, 600, 410, 24, 17); grin(g, 600, 448, 42);
  for (const d of [-1, 1]) sides(snow, g, 600 + d * 30, 461, 600 + d * 8, 468, 600 + d * 19, 488);
  layer(g);
}

function chameleon(g, rng, big, fine) {
  sunny(g, 120, 130, 62); cloud(g, big ? 1000 : 560, 130, 90);
  const bough = [[75, 760, 42], [500, 720, 46], [850, 740, 38], [1135, 695, 28]];
  tube(wood, g, bough);
  // tail winding into a coil
  layer(g, 'body');
  const coil = [[430, 560, 62]];
  for (let i = 0; i <= 12; i++) { const a = -1.9 - i * 0.62, r = 165 - i * 10.5; coil.push([280 + Math.cos(a) * r, 560 + Math.sin(a) * r, 46 - i * 2.8]); }
  tube(green, g, coil);
  const leg = (x, kx, c) => { tube(c, g, [[x, 560, 42], [kx, 640, 32], [x + (kx < x ? 10 : -10), 712, 24]]); for (const d of [-1, 1]) fill(c, g, x + d * 27, 730, 26, 36, d * -0.4); };
  leg(560, 500, forest); leg(830, 905, forest);
  soft(green, g, [380, 540], [480, 370], [640, 300], [800, 340], [860, 480], [760, 590], [560, 620], [420, 610]);
  // head with a tall casque and a turret eye
  soft(green, g, [760, 340], [800, 190], [880, 160], [950, 290], [1090, 420], [1080, 470], [970, 510], [830, 500]);
  fill(lime, g, 900, 340, 78); fill(snow, g, 900, 340, 48); dot(g, 912, 344, 28);
  curve(g, 1085, 458, 990, 478, 930, 440); dot(g, 1062, 408, 7);
  soft(lime, g, [500, 570], [650, 560], [790, 520], [740, 575], [600, 600], [520, 605]);
  const spots = big ? [[500, 470], [630, 420], [750, 440]] : [[475, 480], [560, 420], [650, 370], [750, 390], [600, 510], [700, 480], [790, 470], ...(fine ? [[450, 560], [540, 520], [720, 325], [660, 440], [840, 220]] : [])];
  for (const [x, y] of spots) fill([sun, orange, teal, aqua][int(rng, 0, 3)], g, x, y, big ? 48 : 26, big ? 40 : 23);
  leg(500, 410, green); leg(760, 850, green);
  layer(g);
  for (const [x, y, t] of [[1100, 700, 0.6], ...(big ? [] : [[140, 750, -0.6], [160, 710, 3.3], [520, 710, 3.0], [960, 730, 2.6]])]) leaf(forest, g, x, y, big ? 150 : 140, t + int(rng, -2, 2) / 10);
  if (big) return;
  // a little fly to look at
  for (const d of [-1, 1]) fill(aqua, g, 1085 + d * 38, 190, 34, 52, d * 0.6);
  fill(slate, g, 1085, 248, 48, 38); dot(g, 1070, 240, 8);
  if (fine) { for (const [x, y, t] of [[150, 290, 1], [220, 270, -0.8], [430, 190, 0.6], [350, 210, -1.2], [1140, 560, -0.6]]) leaf(lime, g, x, y, 110, t); cloud(g, 800, 90, 60); }
}

function tortoise(g, rng, big, fine) {
  sunny(g, 150, 140, 65); cloud(g, 560, 150, 100); if (!big) { cloud(g, 960, 110, 70); form(lime, g, p => { p.moveTo(30, 700); p.quadraticCurveTo(260, 470, 560, 700); }); form(lime, g, p => { p.moveTo(640, 700); p.quadraticCurveTo(900, 450, 1170, 700); }); }
  ground(grass, g, 690);
  sides(tan, g, 170, 640, 90, 690, 200, 700);
  const leg = (x, c) => { tube(c, g, [[x, 620, 62], [x + 5, 765, 56]]); for (const d of [-1, 0, 1]) fill(cream, g, x + 5 + d * 36, 808, 17, 14); };
  leg(350, wood); leg(720, wood);
  tube(tan, g, [[720, 620, 75], [870, 540, 62], [940, 430, 58]]);
  soft(tan, g, [960, 300], [1070, 320], [1125, 410], [1070, 490], [950, 500], [870, 440], [880, 340]);
  dot(g, 1010, 370, 22); grin(g, 1062, 440, 34); fill(pink, g, 975, 440, 28, 20); dot(g, 1100, 392, 6);
  leg(250, tan); leg(630, tan);
  form(green, g, p => { p.moveTo(140, 640); p.bezierCurveTo(160, 150, 820, 150, 840, 640); p.quadraticCurveTo(490, 700, 140, 640); });
  const plate = (...xy) => sides(lime, g, ...xy);
  if (big) { plate(400, 340, 580, 340, 660, 470, 580, 590, 400, 590, 320, 470); }
  else {
    plate(420, 320, 560, 320, 625, 420, 560, 520, 420, 520, 355, 420);
    plate(270, 420, 355, 420, 420, 520, 370, 610, 220, 590, 200, 500); plate(625, 420, 710, 420, 780, 500, 760, 590, 610, 610, 560, 520);
    plate(420, 520, 560, 520, 610, 610, 560, 655, 420, 655, 370, 610);
    plate(420, 320, 560, 320, 540, 270, 440, 270); plate(355, 420, 420, 320, 340, 300, 280, 360); plate(560, 320, 625, 420, 700, 360, 640, 300);
    if (fine) for (const [x, y, r] of [[490, 420, 52], [295, 510, 42], [690, 510, 42], [490, 588, 38]]) { fill(sun, g, x, y, r, r * 0.8); fill(amber, g, x, y, r * 0.45, r * 0.36); }
  }
  form(wood, g, p => { p.moveTo(140, 640); p.quadraticCurveTo(490, 700, 840, 640); p.quadraticCurveTo(870, 690, 830, 700); p.quadraticCurveTo(490, 765, 150, 700); p.quadraticCurveTo(110, 690, 140, 640); });
  if (!big) for (const x of [260, 380, 490, 600, 720]) curve(g, x, 660 + 12 * (x > 300 && x < 700), x + 4, 690, x, 718 + 14 * (x > 300 && x < 700));
  flowers(g, rng, [[990, 790], [120, 800], ...(big ? [] : [[1105, 720], [500, 838], [860, 840]]), ...(fine ? [[215, 850], [70, 715]] : [])], fine ? 36 : 58);
  if (!big) for (const x of [350, 680, 1100]) tuft(g, x, 868, 56);
}

function snake(g, rng, big, fine) {
  sunny(g, 140, 140, 65); if (!big) cloud(g, 290, 300, 75); cloud(g, 1020, 150, 95);
  if (!big) palm(g, 1000, 700, 150);
  ground(sand, g, 650);
  const stripes = (spine, n) => { for (let i = 1; i < n; i += 2) tube([orange, amber, teal][i % 3], g, spine, i / n, (i + 0.8) / n); };
  // a stack of three coils, biggest at the bottom
  const coils = [[600, 755, 320, 72], [600, 645, 255, 66], [600, 545, 195, 60]];
  tube(green, g, [[880, 780, 55], [1040, 800, 36], [1130, 730, 12]]);
  for (const [x, y, rx, r] of coils) {
    const spine = [[x - rx, y - 25, r], [x - rx * 0.6, y + 20, r], [x, y + 35, r], [x + rx * 0.6, y + 20, r], [x + rx, y - 25, r]];
    fill(green, g, x, y - 25, rx + r * 0.6, r);
    tube(green, g, spine); stripes(spine, big ? 3 : fine ? 13 : 9);
  }
  const neck = [[640, 540, 62], [760, 430, 55], [640, 330, 50], [580, 270, 52]];
  tube(green, g, neck); if (!big) stripes(neck, 7);
  soft(green, g, [560, 110], [690, 140], [720, 230], [660, 300], [540, 320], [450, 270], [450, 180]);
  for (const x of [520, 630]) { fill(snow, g, x, 180, 44); dot(g, x - 6, 186, 25); }
  form(red, g, p => { p.moveTo(528, 270); p.lineTo(562, 270); p.lineTo(560, 360); p.lineTo(585, 410); p.lineTo(545, 385); p.lineTo(505, 410); p.lineTo(530, 360); p.lineTo(528, 270); });
  grin(g, 545, 258, 62); dot(g, 530, 232, 6); dot(g, 570, 232, 6); fill(pink, g, 660, 250, 28, 20);
  if (big) return;
  for (const x of [88, 200, ...(fine ? [1108] : [])]) tuft(g, x, 725, 56);
  flowers(g, rng, [[140, 802], ...(fine ? [[1085, 852], [250, 855]] : [])], 40);
  for (const [x, y] of [[55, 860], [995, 690], ...(fine ? [[965, 862]] : [])]) fill(grey, g, x + 10, y - 10, 42, 26);
  if (fine) { leaf(green, g, 130, 440, 170, 0.7); leaf(forest, g, 135, 500, 190, 1.4); }
}

function ladybird(g, rng, big, fine) {
  sunny(g, 1060, 140, 62); cloud(g, 180, 150, 95);
  if (!big) { cloud(g, 620, 90, 60); for (const [x, y, s] of [[92, 440, 52], [1108, 420, 55], ...(fine ? [[80, 280, 38], [1120, 262, 38]] : [])]) { flat(forest, g, x - 11, y, 22, 860 - y, 4); posy(g, x, y, s, [rose, violet, amber][int(rng, 0, 2)]); } }
  // a big leaf for it to walk on
  soft(grass, g, [60, 790], [250, 640], [600, 590], [950, 640], [1150, 740], [920, 840], [600, 870], [280, 855]);
  curve(g, 90, 790, 600, 770, 1100, 750);
  if (!big) for (const [x, ex] of [[300, 230], [480, 430], [700, 760], [880, 960]]) { curve(g, x, 778, (x + ex) / 2, 720, ex, 680); curve(g, x, 775, (x + ex) / 2, 815, ex, 835); }
  layer(g, 'body');
  // six jointed legs
  for (const d of [-1, 1]) for (const [sx, sy, kx, ky, fx, fy] of [[220, 420, 345, 380, 380, 320], [250, 530, 390, 540, 425, 620], [170, 620, 280, 690, 340, 745]]) {
    tube(coal, g, [[600 + d * sx, sy, 28], [600 + d * kx, ky, 26], [600 + d * fx, fy, 24]]); fill(coal, g, 600 + d * fx, fy, 44, 34);
  }
  form(red, g, p => p.ellipse(600, 480, 285, 260, 0, 0, TAU));
  for (const d of [-1, 1]) {
    const spots = big ? [[150, 440], [130, 620]] : [[125, 420], [205, 520], [105, 620], ...(fine ? [[215, 390], [185, 640], [70, 510]] : [])];
    spots.forEach(([x, y], i) => fill(coal, g, 600 + d * x + d * int(rng, -8, 8), y + int(rng, -8, 8), big ? 62 : i < 3 ? 42 : 24));
  }
  line(g, p => { p.moveTo(600, 350); p.lineTo(600, 740); });
  for (const d of [-1, 1]) { tube(coal, g, [[600 + d * 65, 175, 19], [600 + d * 120, 95, 18], [600 + d * 175, 84, 17]]); fill(coal, g, 600 + d * 188, 84, 36); }
  soft(coal, g, [600, 135], [725, 170], [785, 280], [760, 360], [600, 340], [440, 360], [415, 280], [475, 170]);
  soft(cream, g, [600, 180], [690, 210], [710, 290], [660, 335], [600, 345], [540, 335], [490, 290], [510, 210]);
  eyes(g, 600, 250, 48, 21); grin(g, 600, 298, 34);
  for (const d of [-1, 1]) fill(pink, g, 600 + d * 78, 296, 20, 14);
  layer(g);
  if (fine) flowers(g, rng, [[260, 320], [950, 260], [350, 130], [860, 110]], 28);
}

function dragonfly(g, rng, big, fine) {
  if (!big) { sunny(g, 110, 110, 46); cloud(g, 330, 100, 65); cloud(g, 890, 100, 65); }
  pond(g, 640);
  for (const [x, top] of [[82, 300], [1118, 285], ...(big ? [] : [[205, 570], [995, 570]])]) {
    const lean = int(rng, -15, 15);
    leaf(green, g, x + (x < 600 ? 80 : -80), 840, Math.min(330, Math.max(190, 700 - top)), x < 600 ? -0.1 : 0.1);
    flat(forest, g, x - 9, top, 18, 800 - top, 4); fill(brown, g, x + lean / 3, top + 70, 30, 82);
  }
  layer(g, 'body');
  // four long wings, then the body in segments
  for (const d of [-1, 1]) for (const [y, t, len] of [[285, -0.16, 235], [410, 0.2, 215]]) {
    const cx = 600 + d * (len + 35), cy = y + d * 0 + t * len;
    fill(y < 300 ? aqua : pink, g, cx, cy, len, big ? 70 : 62, d * t);
    if (!big) { curve(g, 600 + d * 45, y, cx, cy - 25, cx + d * len * 0.85, cy + t * len * 0.8); }
    if (fine) { for (const k of [-0.35, 0.2, 0.65]) fill(sky, g, cx + d * len * k, cy + t * len * k + 22, 34, 20, d * t); }
    fill(violet, g, cx + d * len * 0.68, cy + t * len * 0.68 - 15, 36, 18, d * t);
  }
  const n = big ? 4 : 7, len = 420 / n;
  for (let i = n - 1; i >= 0; i--) fill(i % 2 ? teal : blue, g, 600, 440 + len * (i + 0.5), 46 - i * (big ? 4 : 2.6), len * 0.68);
  fill(teal, g, 600, 360, 82, 110);
  for (const d of [-1, 1]) for (const k of [0, 1]) curve(g, 600 + d * 70, 355 + k * 60, 600 + d * 140, 370 + k * 80, 600 + d * 125, 430 + k * 80);
  for (const d of [-1, 1]) curve(g, 600 + d * 45, 150, 600 + d * 80, 70, 600 + d * 140, 60);
  fill(blue, g, 600, 215, 110, 85);
  for (const d of [-1, 1]) { fill(lime, g, 600 + d * 92, 195, 70); fill(snow, g, 600 + d * 92, 195, 40); dot(g, 600 + d * 88, 200, 24); }
  grin(g, 600, 250, 42);
  layer(g);
  lily(g, 320, 760, 110, true); lily(g, 900, 790, 120, true);
  for (const [x, y] of [[480, 850], [760, 700], [180, 850], [1050, 700]]) ripple(g, x, y, 60);
  if (big) return;
  lily(g, 430, 690, 70); lily(g, 780, 860, 80); if (fine) { lily(g, 130, 700, 55); lily(g, 1080, 850, 65, true); flowers(g, rng, [[330, 590], [870, 580]], 30); }
}

function caterpillar(g, rng, big, fine) {
  sunny(g, 130, 140, 62); cloud(g, 420, 170, 95); if (!big) cloud(g, 640, 90, 60);
  ground(grass, g, 720);
  // an apple tree branch overhead and flowers below
  tube(wood, g, [[1130, 95, 36], [950, 130, 24], [760, 110, 12]]);
  for (const [x, y, t] of [[800, 110, -1.7], [930, 130, 2.8], [1060, 110, 0.4], ...(big ? [] : [[860, 115, 0.3], [990, 120, -0.4], [1070, 105, 2.6]])]) leaf(green, g, x, y, 120, t);
  const many = big ? 4 : fine ? 7 : 6, path = spline([[180, 660], [330, 545], [480, 640], [620, 650], [760, 545]]);
  for (let i = 0; i < many; i++) {
    const [x, y] = path[Math.round(i / (many - 1) * (path.length - 1))], r = big ? 115 : 95;
    if (y > 590) for (const d of [-1, 1]) { tube(coal, g, [[x + d * 30, y + r * 0.6, 16], [x + d * 36, y + r + 20, 14]]); fill(coal, g, x + d * 44, y + r + 24, 24, 15); }
    fill(i % 2 ? lime : green, g, x, y, r);
    if (!big) fill(sun, g, x, y - r * 0.45, r * 0.26);
    if (fine) { fill(orange, g, x, y + r * 0.2, r * 0.3); for (const d of [-1, 1]) curve(g, x + d * 8, y - r, x + d * 20, y - r - 25, x + d * 34, y - r - 32); }
  }
  for (const d of [-1, 1]) { tube(green, g, [[870 + d * 55, 340, 13], [870 + d * 90, 260, 11], [870 + d * 135, 250, 10]]); fill(red, g, 870 + d * 145, 248, 34); }
  fill(lime, g, 870, 480, 185, 175);
  for (const d of [-1, 1]) { fill(snow, g, 870 + d * 68, 435, 48); dot(g, 870 + d * 60, 442, 28); fill(pink, g, 870 + d * 120, 525, 32, 23); }
  grin(g, 870, 540, 68);
  fill(red, g, 1090, 730, 72, 68); tube(brown, g, [[1090, 675, 8], [1102, 635, 7]]); leaf(green, g, 1105, 655, 70, 1.3);
  flowers(g, rng, [[95, 835], [450, 835], [800, 835], ...(big ? [] : [[1095, 840]]), ...(fine ? [[1110, 612], [62, 540]] : [])], fine ? 38 : 58);
  if (!big) { for (const x of [272, 625, 950]) tuft(g, x, 868, 58); fill(red, g, 1102, 192, 46, 44); if (fine) fill(red, g, 840, 190, 44, 42); }
}

const wild = ['animals', 'nature'];
export const WOODS = [
  page('bear', 'Honey Bear', 'A bear with a pot of honey.', wild, sky, bear, { moves: 'sway' }),
  page('panda', 'Panda and Bamboo', 'A panda munching bamboo.', wild, sky, panda, { moves: 'sway' }),
  page('redpanda', 'Red Panda', 'A red panda resting on a branch.', wild, sky, redpanda),
  page('koala', 'Koala in a Gum Tree', 'A koala hugs its tree.', wild, sky, koala, { moves: 'sway' }),
  page('kangaroo', 'Kangaroo and Joey', 'A joey peeps out of the pouch!', wild, sky, kangaroo, { moves: 'hop' }),
  page('sloth', 'Sleepy Sloth', 'A sloth hangs from a branch.', wild, sky, sloth, { moves: 'sway' }),
  page('hedgehog', 'Hedgehog', 'A prickly hedgehog with an apple.', wild, sky, hedgehog, { moves: 'hop' }),
  page('deer', 'Deer in the Meadow', 'A deer in a flowery meadow.', wild, sky, deer, { moves: 'sway' }),
  page('moose', 'Moose in the Lake', 'A moose with great big antlers.', wild, sky, moose),
  page('raccoon', 'Raccoon at Night', 'A raccoon found an apple.', wild, sky, raccoon, { moves: 'hop' }),
  page('beaver', 'Busy Beaver', 'A beaver is building a dam.', wild, sky, beaver),
  page('badger', 'Badger at Home', 'A badger peeps out of its burrow.', wild, sky, badger),
  page('wolf', 'Singing Wolf', 'A wolf sings to the moon.', wild, sky, wolf),
  page('otter', 'Floating Otter', 'An otter floats on its back.', wild, sky, otter, { moves: 'float' }),
  page('bat', 'Little Bat', 'A little bat flies by moonlight.', wild, sky, bat, { moves: 'fly' }),
  page('chameleon', 'Chameleon', 'A chameleon can change its colours.', wild, sky, chameleon, { moves: 'sway' }),
  page('gardentortoise', 'Garden Tortoise', 'A tortoise goes for a slow walk.', wild, sky, tortoise),
  page('snake', 'Stripy Snake', 'A stripy snake says hello.', wild, sky, snake),
  page('ladybird', 'Ladybird', 'A ladybird on a big leaf.', wild, sky, ladybird, { moves: 'fly' }),
  page('dragonfly', 'Dragonfly Pond', 'A dragonfly zooms over the pond.', wild, sky, dragonfly, { moves: 'fly' }),
  page('caterpillar', 'Caterpillar', 'A caterpillar wiggles along.', wild, sky, caterpillar),
];
