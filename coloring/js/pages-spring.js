// Spring: blossom, rain, gardens and a couple of special days.
import { int } from '../../js/engine/random.js';
import { TAU, at, dot, line } from './pen.js';
import { page, fill, flat, sides, form, smile, star, petal, bloom as petals, leaf, ground, cloud, sunny, bee, mushroom, ladybird } from './season.js';

const sun = '#ffd646', amber = '#ffb52e', orange = '#ff9a2e', red = '#ee5a50', deep = '#c93a46';
const pink = '#ff94bb', rose = '#f26088', blush = '#ffb3c0', lilac = '#c4a1ee', violet = '#9668d2';
const blue = '#5c97e8', navy = '#5a78c8', pale = '#c5e9ff', teal = '#46b7a6', aqua = '#a8ece6';
const lime = '#b5e05a', grass = '#a6da78', green = '#5fbc68', forest = '#3f9a58';
const brown = '#b57c4e', wood = '#d69d62', sand = '#f4dba0', cream = '#fdf0d5', snow = '#fdfdf8', grey = '#cfd8e8';
const coal = '#6d6f86', sky = '#d9efff';
const RAINBOW = [red, orange, sun, green, blue, violet];

// Small petals are too thin to colour one by one, so a little flower is a single scalloped place.
function bloom(g, x, y, r, colour, centre = sun, n = 5, turn = 0) {
  if (r >= 75) return petals(g, x, y, r, colour, centre, n, turn);
  fleece(g, x, y, r * 1.15, r * 1.15, 6, colour);
  fill(centre, g, x, y, r * 0.45);
}
const nudge = (rng, n = 20) => int(rng, -n, n);
const turned = (list, k) => list.map((_, i) => list[(i + k) % list.length]);

// ---- small shared things ----
const drop = (g, x, y, s, colour = pale) => form(colour, g, p => { p.moveTo(x, y - s * 1.5); p.bezierCurveTo(x + s * 0.3, y - s * 0.8, x + s, y - s * 0.4, x + s, y + s * 0.1); p.arc(x, y + s * 0.1, s, 0, Math.PI); p.bezierCurveTo(x - s, y - s * 0.4, x - s * 0.3, y - s * 0.8, x, y - s * 1.5); });
const pool = (g, x, y, rx, ry, rings) => { fill(pale, g, x, y, rx, ry); if (rings) fill(aqua, g, x, y, rx * 0.6, ry * 0.52); };
const tuft = (g, x, y, s) => form(green, g, p => { p.moveTo(x - s, y); p.quadraticCurveTo(x - s * 0.9, y - s * 0.7, x - s * 1.05, y - s); p.quadraticCurveTo(x - s * 0.45, y - s * 0.85, x - s * 0.32, y - s * 0.55); p.quadraticCurveTo(x - s * 0.2, y - s * 1.2, x, y - s * 1.5); p.quadraticCurveTo(x + s * 0.2, y - s * 1.2, x + s * 0.32, y - s * 0.55); p.quadraticCurveTo(x + s * 0.45, y - s * 0.85, x + s * 1.05, y - s); p.quadraticCurveTo(x + s * 0.9, y - s * 0.7, x + s, y); });
const eye = (g, x, y, r) => { fill(snow, g, x, y, r); dot(g, x, y + r * 0.1, r * 0.52); };
function flower(g, x, y, r, foot, colour, rng) {
  line(g, p => { p.moveTo(x, y); p.lineTo(x, foot); });
  leaf(green, g, x, foot, r * 1.4, -0.8); leaf(green, g, x, foot, r * 1.4, 0.8);
  bloom(g, x, y, r, colour, sun, 5, rng() * 2);
}
function flutter(g, x, y, s, a, b) {
  for (const d of [-1, 1]) { fill(a, g, x + d * s * 0.62, y - s * 0.35, s * 0.62, s * 0.72, d * 0.6); fill(b, g, x + d * s * 0.48, y + s * 0.55, s * 0.45, s * 0.48, -d * 0.5); fill(sun, g, x + d * s * 0.66, y - s * 0.4, s * 0.22); }
  fill(brown, g, x, y + s * 0.05, s * 0.18, s * 0.95);
  for (const d of [-1, 1]) line(g, p => { p.moveTo(x, y - s * 0.85); p.quadraticCurveTo(x + d * s * 0.1, y - s * 1.3, x + d * s * 0.42, y - s * 1.4); });
}
function duck(g, x, y, s, body, d = 1) {
  form(body, g, p => { p.moveTo(x - d * s * 1.05, y - s * 0.45); p.quadraticCurveTo(x - d * s * 0.6, y - s * 0.05, x, y - s * 0.25); p.bezierCurveTo(x + d * s * 1.15, y - s * 0.4, x + d * s * 1.1, y + s * 0.6, x, y + s * 0.6); p.bezierCurveTo(x - d * s * 0.9, y + s * 0.6, x - d * s * 1.1, y + s * 0.1, x - d * s * 1.05, y - s * 0.45); });
  fill(amber, g, x - d * s * 0.18, y + s * 0.12, s * 0.5, s * 0.28, d * 0.2);
  fill(body, g, x + d * s * 0.55, y - s * 0.55, s * 0.48);
  sides(orange, g, x + d * s * 0.96, y - s * 0.68, x + d * s * 1.45, y - s * 0.46, x + d * s * 0.96, y - s * 0.34);
  dot(g, x + d * s * 0.66, y - s * 0.68, s * 0.08);
}

// ---- rainy day ----
function brolly(g, x, y, r, n, colours) {
  const edge = i => x - r + i * 2 * r / n;
  for (let i = 0; i < n; i++) form(colours[i % colours.length], g, p => {
    const a = edge(i), b = edge(i + 1), bend = k => x + (k - x) * 0.9;
    p.moveTo(x, y - r * 0.78); p.quadraticCurveTo(bend(a), y - r * 0.66, a, y);
    p.quadraticCurveTo((a + b) / 2, y - r * 0.2, b, y); p.quadraticCurveTo(bend(b), y - r * 0.66, x, y - r * 0.78);
  });
  fill(sun, g, x, y - r * 0.82, r * 0.07);
}
function puddles(g, rng, big, fine) {
  const colours = turned(big ? [red, sun, blue] : [red, sun, blue, teal, violet], int(rng, 0, 2));
  ground(grass, g, 700, 20);
  pool(g, big ? 610 : 620, 800, big ? 400 : 330, 62, !big);
  const x = 560, s = big ? 205 : 165, y = big ? 590 : 615;
  flat(wood, g, x + s * 0.86, y - s * 1.45, 26, s * 1.7, 10);
  brolly(g, x + s * 0.92, y - s * 1.2, big ? 330 : 290, big ? 3 : fine ? 7 : 5, colours);
  for (const d of [-0.4, 0.3]) form(red, g, p => { const l = x + d * s - s * 0.2; p.moveTo(l, y + s * 0.45); p.lineTo(l + s * 0.34, y + s * 0.45); p.lineTo(l + s * 0.34, y + s * 0.82); p.quadraticCurveTo(l + s * 0.66, y + s * 0.82, l + s * 0.66, y + s); p.lineTo(l, y + s); });
  duck(g, x, y, s, sun);
  fill(amber, g, x + s * 0.93, y + s * 0.05, s * 0.2, s * 0.16);
  if (big) { cloud(g, 160, 150, 120); for (const [dx, dy] of [[130, 340], [1090, 430]]) drop(g, dx + nudge(rng), dy, 56); return; }
  cloud(g, 150, 110, 95); cloud(g, 1050, 120, 100);
  for (const [dx, dy] of [[90, 260], [220, 330], [1100, 260], [1010, 420], [130, 480], [1090, 570], ...(fine ? [[310, 230], [180, 190], [970, 250], [260, 440], [1110, 420], [70, 370], [330, 90], [860, 70]] : [])]) drop(g, dx + nudge(rng), dy + nudge(rng), fine ? 26 : 30);
  mushroom(g, 1060, 730, 75); tuft(g, 140, 780, 55); tuft(g, 250, 740, 40);
  if (fine) { duck(g, 190, 640, 62, snow); flower(g, 960, 680, 34, 770, pink, rng); flower(g, 70, 650, 30, 740, lilac, rng); pool(g, 190, 848, 100, 22, false); pool(g, 1050, 835, 90, 24, false); for (const [dx, dy] of [[350, 780], [890, 780]]) drop(g, dx, dy, 18); }
}

// ---- frog pond ----
function pad(g, x, y, rx, turn = 0.5) {
  form(green, g, p => { p.moveTo(x, y); p.ellipse(x, y, rx, rx * 0.3, 0, turn + 0.3, turn + TAU - 0.3); });
}
function frog(g, x, y, s, spots, plain) {
  for (const d of [-1, 1]) { fill(green, g, x + d * s * 0.82, y + s * 0.42, s * 0.48, s * 0.62, -d * 0.45); fill(lime, g, x + d * s * 1.02, y + s * 0.98, s * 0.46, s * 0.17); }
  fill(lime, g, x, y + s * 0.3, s * 0.8, s * 0.76);
  fill(cream, g, x, y + s * 0.52, s * 0.5, s * 0.46);
  if (!plain) for (const d of [-1, 1]) { fill(lime, g, x + d * s * 0.34, y + s * 0.78, s * 0.15, s * 0.36, d * 0.2); fill(lime, g, x + d * s * 0.4, y + s * 1.08, s * 0.27, s * 0.13); }
  form(lime, g, p => { p.moveTo(x - s * 0.95, y - s * 0.38); p.bezierCurveTo(x - s * 0.95, y - s * 1.05, x - s * 0.4, y - s, x, y - s * 0.92); p.bezierCurveTo(x + s * 0.4, y - s, x + s * 0.95, y - s * 1.05, x + s * 0.95, y - s * 0.38); p.bezierCurveTo(x + s * 0.8, y + s * 0.3, x - s * 0.8, y + s * 0.3, x - s * 0.95, y - s * 0.38); });
  for (const d of [-1, 1]) { fill(lime, g, x + d * s * 0.46, y - s * 0.98, s * 0.34); eye(g, x + d * s * 0.46, y - s * 0.98, s * 0.23); if (!plain) fill(blush, g, x + d * s * 0.66, y - s * 0.32, s * 0.15, s * 0.1); }
  line(g, p => p.arc(x, y - s * 0.62, s * 0.52, 0.5, Math.PI - 0.5));
  if (spots) for (const [dx, dy, r] of [[-0.8, 0.3, 0.13], [0.8, 0.3, 0.13], [-0.9, 0.62, 0.09], [0.9, 0.62, 0.09]]) fill(green, g, x + dx * s, y + dy * s, r * s);
}
function reed(g, x, y, h) {
  flat(forest, g, x - 8, y - h, 16, h, 6);
  flat(brown, g, x - 22, y - h + 24, 44, 115, 22);
  leaf(green, g, x, y, h * 0.62, -0.42);
}
function lily(g, x, y, r) {
  for (const t of [-1.25, 1.25, -0.62, 0.62, 0]) petal(t ? pink : blush, g, x, y, r * (t ? 0.9 : 1.05), r * 0.36, t);
}
function frogpond(g, rng, big, fine) {
  sunny(g, big ? 1040 : 1070, big ? 150 : 115, big ? 90 : 62);
  ground(grass, g, 430, 24);
  fill(aqua, g, 600, 680, 570, 190);
  if (!big) cloud(g, 330, 120, 90);
  if (!big) { reed(g, 140, 620, 370); reed(g, 250, 560, 290); reed(g, 1100, 600, 330); }
  pad(g, 600, 720, big ? 360 : 300, 1.1);
  frog(g, 600, big ? 490 : 530, big ? 235 : 165, !big, big);
  if (big) return;
  pad(g, 170, 790, 125, 4); lily(g, 1010, 750, 95);
  pad(g, 1010, 762, 110, 0.2); lily(g, 1010, 750, 90); lily(g, 170, 780, 66);
  flutter(g, 860 + nudge(rng), 260 + nudge(rng), 62, orange, amber);
  if (fine) {
    for (const [x, y] of [[330, 830], [880, 610]]) fill(pale, g, x, y, 60, 16);
    cloud(g, 700, 90, 70); frog(g, 240, 640, 58, false); pad(g, 240, 702, 100, 2);
    duck(g, 960, 540, 56, sun, -1); flutter(g, 410, 245, 42, violet, lilac);
    for (const [x, c] of [[260, rose], [760, violet], [930, sun], [420, pink]]) flower(g, x, 405 + nudge(rng, 12), 30, 470, c, rng);
    for (const [x, y, r] of [[890, 840, 17], [930, 810, 12], [270, 560, 15]]) fill(pale, g, x, y, r);
  }
}

// ---- bird's nest ----
function hatchling(g, x, y, s, colour) {
  fill(colour, g, x, y + s * 0.6, s * 0.85, s * 0.9);
  fill(colour, g, x, y - s * 0.2, s * 0.72);
  petal(amber, g, x, y - s * 0.8, s * 0.42, s * 0.18, 0);
  for (const d of [-1, 1]) dot(g, x + d * s * 0.28, y - s * 0.34, s * 0.09);
  sides(orange, g, x - s * 0.26, y - s * 0.1, x, y - s * 0.3, x + s * 0.26, y - s * 0.1, x, y + s * 0.28);
  line(g, p => { p.moveTo(x - s * 0.26, y - s * 0.1); p.lineTo(x + s * 0.26, y - s * 0.1); });
}
function nest(g, rng, big, fine) {
  if (!big) cloud(g, 200, 130, 100);
  form(brown, g, p => { p.moveTo(24, 690); p.quadraticCurveTo(500, 760, 1176, 660); p.lineTo(1176, 750); p.quadraticCurveTo(600, 850, 24, 810); });
  const s = big ? 125 : 105, y = big ? 450 : 470;
  for (const [dx, c] of [[-1.5, sun], [1.5, amber], [0, sun]]) hatchling(g, 520 + dx * s, y - (dx ? 0 : 30), s, c);
  const top = y + s * 0.8;
  form(wood, g, p => { p.moveTo(520 - s * 2.9, top); p.lineTo(520 + s * 2.9, top); p.bezierCurveTo(520 + s * 2.5, top + s * 2.5, 520 - s * 2.5, top + s * 2.5, 520 - s * 2.9, top); });
  flat(sand, g, 520 - s * 3.05, top - 24, s * 6.1, 50, 25);
  for (const [k, a, b] of big ? [[0.75, -1, 1]] : [[0.5, -0.8, 0.9], [1.05, 1, -0.7], ...(fine ? [[0.8, -0.2, 0.4], [1.3, -0.6, 0.6], [0.3, 0.3, -0.3]] : [])]) line(g, p => { const w = s * (2.6 - k * 0.6); p.moveTo(520 - w, top + k * s + a * 22); p.quadraticCurveTo(520, top + k * s + 34, 520 + w, top + k * s + b * 22); });
  // the parent bird, coming home
  const bx = big ? 990 : 975, by = big ? 230 : 260, r = big ? 120 : 98;
  for (const [dx, t] of [[1.1, 1.15], [1.05, 1.75]]) petal(navy, g, bx + dx * r * 0.7, by + r * 0.1, r * 1.1, r * 0.3, t);
  fill(blue, g, bx, by, r, r * 0.8); fill(cream, g, bx - r * 0.2, by + r * 0.3, r * 0.6, r * 0.42);
  petal(navy, g, bx + r * 0.1, by + r * 0.05, r * 1.15, r * 0.4, 0.55);
  fill(blue, g, bx - r * 0.8, by - r * 0.45, r * 0.55);
  sides(orange, g, bx - r * 1.25, by - r * 0.62, bx - r * 1.85, by - r * 0.3, bx - r * 1.22, by - r * 0.22);
  dot(g, bx - r * 0.95, by - r * 0.58, r * 0.09);
  for (const [x, ly, t] of [[big ? 150 : 90, 730, -0.5], [1060, 690, 0.5], ...(big ? [] : [[240, 750, 0.2], [930, 700, -0.3]])]) leaf(green, g, x, ly, big ? 190 : 140, t);
  if (big) return;
  for (const [x, yy, c] of [[120, 640, pink], [1110, 610, pink], [880, 735, blush]]) bloom(g, x, yy, 52, c, sun, 5, rng());
  leaf(forest, g, 120, 790, 110, 2.5); leaf(forest, g, 1060, 740, 120, 2.6);
  if (fine) {
    cloud(g, 640, 110, 75);
    for (const [x, yy, c] of [[330, 790, pink], [760, 800, blush], [70, 560, blush], [1140, 520, pink]]) bloom(g, x, yy, 36, c, sun, 5, rng());
    for (const [x, yy, t] of [[220, 640, -0.9], [850, 710, 0.7], [430, 800, 2.8], [660, 815, -2.8], [1010, 730, 1.2]]) leaf(lime, g, x, yy, 80, t);
    flutter(g, 130, 370, 46, orange, amber); sunny(g, 420, 115, 46);
  }
}

// ---- lambs ----
function fleece(g, x, y, rx, ry, n, colour = snow) {
  form(colour, g, p => {
    const pt = (a, k = 1) => [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k];
    p.moveTo(...pt(0));
    for (let i = 0; i < n; i++) p.quadraticCurveTo(...pt((i + 0.5) / n * TAU, 1.3), ...pt((i + 1) / n * TAU));
  });
}
// A sheep or lamb facing d, standing with its feet at y + 1.2s.
function sheep(g, x, y, s, d, curls) {
  for (const k of [-0.6, -0.24, 0.24, 0.6]) flat(coal, g, x + k * s - s * 0.15, y + s * 0.3, s * 0.3, s * 0.9, s * 0.12);
  fill(snow, g, x - d * s * 1.08, y - s * 0.2, s * 0.24);
  fleece(g, x, y, s, s * 0.7, 11);
  if (curls) for (const [dx, dy] of [[-0.45, -0.1], [0.05, -0.25], [-0.15, 0.25], [0.45, 0.22]]) line(g, p => p.arc(x + d * dx * s, y + dy * s, s * 0.14, 0.2, 3.6));
  const hx = x + d * s * 0.95, hy = y - s * 0.55;
  for (const e of [-1, 1]) fill(blush, g, hx + e * s * 0.48, hy - s * 0.04, s * 0.3, s * 0.14, e * 0.4);
  fill(sand, g, hx, hy + s * 0.1, s * 0.38, s * 0.52);
  fleece(g, hx, hy - s * 0.34, s * 0.34, s * 0.2, 7);
  for (const e of [-1, 1]) dot(g, hx + e * s * 0.15, hy, s * 0.065);
  line(g, p => { p.moveTo(hx - s * 0.1, hy + s * 0.3); p.quadraticCurveTo(hx, hy + s * 0.4, hx + s * 0.1, hy + s * 0.3); });
}
function fence(g, from, to, y, step) {
  for (const k of [28, 82]) flat(wood, g, from, y + k, to - from, 26, 6);
  for (let x = from + 14; x + 40 <= to; x += step) sides(wood, g, x, y + 140, x, y + 14, x + 20, y - 8, x + 40, y + 14, x + 40, y + 140);
}
function lambs(g, rng, big, fine) {
  sunny(g, big ? 160 : 130, big ? 150 : 115, big ? 90 : 62);
  cloud(g, big ? 900 : 930, 150, big ? 140 : 95);
  if (!big) ground(lime, g, 470, 60);
  if (!big) { fence(g, 40, 460, 390, 105); fence(g, 780, 1160, 400, 105); cloud(g, 500, 110, 80); }
  ground(grass, g, big ? 600 : 650, 30);
  if (big) { sheep(g, 390, 500, 225, 1, false); sheep(g, 930, 640, 135, -1, false); return; }
  sheep(g, 390, 530, 185, 1, true); sheep(g, 900 + nudge(rng), 650, 115, -1, true);
  for (const [x, c] of [[90, rose], [650, violet], [1120, pink]]) flower(g, x, 750 + nudge(rng), 36, 835, c, rng);
  tuft(g, 220, 850, 45); tuft(g, 740, 850, 42); tuft(g, 1030, 830, 45);
  if (fine) {
    flutter(g, 500, 250, 34, sun, amber);
    for (const [x, y, c] of [[330, 840, pink], [520, 850, amber], [860, 845, lilac]]) bloom(g, x, y, 30, c, sun, 5, rng() * 2);
    flutter(g, 700, 230, 46, orange, amber); flutter(g, 290, 260, 34, violet, lilac);
  }
}

// ---- blossom and a bridge ----
function blossom(g, rng, big, fine) {
  if (!big) cloud(g, 800, 120, 95);
  sunny(g, big ? 1030 : 1060, big ? 150 : 115, big ? 90 : 62);
  ground(grass, g, 560, 20);
  form(aqua, g, p => { p.moveTo(24, 640); p.quadraticCurveTo(600, 610, 1176, 640); p.lineTo(1176, 830); p.quadraticCurveTo(600, 800, 24, 830); });
  // the arched bridge
  const deck = x => 650 - Math.sin((x - 330) / 800 * Math.PI) * 190;
  const posts = big ? 2 : fine ? 9 : 6;
  for (let i = 0; i < posts; i++) { const x = 380 + i * 700 / (posts - 1); flat(red, g, x - 17, deck(x) - 115, 34, 130, 8); }
  form(deep, g, p => { p.moveTo(330, deck(330) - 100); for (let x = 370; x <= 1130; x += 40) p.lineTo(x, deck(x) - 100); for (let x = 1130; x >= 330; x -= 40) p.lineTo(x, deck(x) - 134); });
  form(red, g, p => { p.moveTo(330, 650); for (let x = 370; x <= 1130; x += 40) p.lineTo(x, deck(x)); p.lineTo(1130, 720); p.lineTo(1040, 720); p.bezierCurveTo(970, 500, 490, 500, 420, 720); p.lineTo(330, 720); });
  // the cherry tree
  form(brown, g, p => { p.moveTo(110, 760); p.quadraticCurveTo(230, 560, 170, 290); p.lineTo(290, 290); p.quadraticCurveTo(270, 420, 420, 320); p.lineTo(440, 370); p.quadraticCurveTo(250, 520, 330, 760); });
  fill(grass, g, 220, 762, 180, 36);
  if (big) { for (const [x, y, r] of [[120, 270, 90], [430, 270, 100], [270, 160, 135]]) fleece(g, x, y, r, r * 0.85, 8, pink); duck(g, 730, 735, 95, snow, -1); return; }
  for (const [x, y, r] of [[125, 260, 90], [440, 265, 95], [200, 150, 105], [350, 140, 110], [290, 280, 90]]) fleece(g, x, y, r, r * 0.85, 9, pink);
  for (const [x, y] of [[130, 240], [260, 120], [390, 130], [460, 270], [290, 290], ...(fine ? [[200, 200], [330, 220], [120, 320], [420, 200]] : [])]) bloom(g, x + nudge(rng, 12), y + nudge(rng, 12), 34, blush, sun, 5, rng());
  for (const [x, y] of [[560, 230], [720, 215], [880, 290], [1020, 370], ...(fine ? [[1040, 280], [800, 190], [620, 130], [960, 210], [80, 500], [430, 490]] : [])]) petal(pink, g, x + nudge(rng), y + nudge(rng), 46, 24, rng() * TAU);
  duck(g, 640, 750, 65, snow); duck(g, 880, 760, 50, sun, -1);
  for (const x of [130, 1080]) pad(g, x, 790, 70, 1);
  if (fine) { for (const [x, c] of [[60, rose], [430, violet], [1150, amber], [500, sun]]) bloom(g, x, 862, 26, c); lily(g, 1080, 782, 50); for (const [x, y] of [[470, 700], [1090, 690]]) fill(pale, g, x, y, 56, 14); }
}

// ---- rainbow after rain ----
function cottage(g, x, y, s, fine) {
  flat(red, g, x + s * 0.3, y - s * 1.5, s * 0.22, s * 0.5, 3);
  flat(cream, g, x - s * 0.7, y - s * 0.9, s * 1.4, s * 0.9, 4);
  sides(red, g, x - s * 0.9, y - s * 0.85, x, y - s * 1.65, x + s * 0.9, y - s * 0.85);
  form(brown, g, p => { p.moveTo(x - s * 0.2, y); p.lineTo(x - s * 0.2, y - s * 0.38); p.arc(x, y - s * 0.38, s * 0.2, Math.PI, 0); p.lineTo(x + s * 0.2, y); });
  if (fine) for (const d of [-1, 1]) { flat(pale, g, x + d * s * 0.46 - s * 0.14, y - s * 0.66, s * 0.28, s * 0.28, 4); line(g, p => { p.moveTo(x + d * s * 0.46, y - s * 0.66); p.lineTo(x + d * s * 0.46, y - s * 0.38); }); }
}
function rainbow(g, rng, big, fine) {
  const bands = big ? [red, sun, blue] : fine ? RAINBOW : [red, orange, sun, green, violet], out = 530, wide = big ? 75 : fine ? 45 : 54;
  sunny(g, 600, big ? 520 : 470, big ? 100 : 66);
  bands.forEach((c, i) => form(c, g, p => { const a = out - i * wide, b = a - wide; p.arc(600, 640, a, Math.PI, 0); p.arc(600, 640, b, 0, Math.PI, true); }));
  ground(grass, g, 660, 34);
  if (fine) { fence(g, 40, 360, 680, 80); fence(g, 840, 1160, 680, 80); }
  cloud(g, 180, 610, big ? 150 : 125); cloud(g, 1020, 610, big ? 150 : 125);
  if (big) { pool(g, 600, 790, 230, 55, false); for (const [x, c] of [[190, rose], [1010, violet]]) flower(g, x, 730, 58, 850, c, rng); return; }
  cottage(g, 600, 740, 100, fine);
  for (const [x, c] of [[100, rose], [260, amber], [930, violet], [1100, pink]]) flower(g, x, 750 + nudge(rng), 38, 840, c, rng);
  pool(g, 400, 810, 110, 34, true); pool(g, 800, 815, 100, 30, true);
  for (const [x, y] of [[80, 130], [1120, 130], [180, 250], [1020, 250]]) drop(g, x + nudge(rng), y + nudge(rng), 26);
  if (fine) { for (const [x, y] of [[70, 370], [1130, 370], [190, 90], [1010, 90]]) drop(g, x, y, 20); flutter(g, 130, 455, 36, orange, amber); flutter(g, 1070, 455, 36, teal, aqua); duck(g, 410, 780, 44, sun); mushroom(g, 210, 840, 40); mushroom(g, 990, 840, 40); for (const x of [530, 670]) bloom(g, x, 835, 28, lilac); }
}

// ---- kite day ----
function kite(g, x, y, s, turn, colours, fine) {
  at(g, x, y, 1, turn, () => {
    const pts = [[0, -s], [s * 0.72, -s * 0.22], [0, s * 0.95], [-s * 0.72, -s * 0.22]];
    pts.forEach((a, i) => { const b = pts[(i + 1) % 4]; sides(colours[i % colours.length], g, 0, -s * 0.22, ...a, ...b); });
    if (fine) pts.forEach((a, i) => { const b = pts[(i + 1) % 4]; sides(colours[(i + 2) % colours.length], g, a[0] * 0.48, -s * 0.22 + (a[1] + s * 0.22) * 0.48, b[0] * 0.48, -s * 0.22 + (b[1] + s * 0.22) * 0.48, 0, -s * 0.22); });
  });
}
function tail(g, x, y, dx, dy, n, size, colours) {
  const spot = t => [x + dx * t + Math.sin(t * Math.PI * 2) * 60, y + dy * t];
  line(g, p => { for (let t = 0; t <= 1.001; t += 0.05) p.lineTo(...spot(t)); });
  for (let i = 1; i <= n; i++) {
    const [px, py] = spot((i - 0.25) / n), c = colours[i % colours.length];
    for (const d of [-1, 1]) sides(c, g, px, py, px + d * size, py - size * 0.62, px + d * size, py + size * 0.62);
    fill(sun, g, px, py, size * 0.24);
  }
}
function kiteday(g, rng, big, fine) {
  const colours = turned([red, sun, blue, green], int(rng, 0, 3));
  ground(grass, g, 740, 50);
  if (big) {
    kite(g, 520, 320, 290, 0.18, colours, false); tail(g, 470, 594, 390, 180, 2, 68, [rose, violet]);
    cloud(g, 970, 200, 140); flower(g, 140, 670, 66, 820, rose, rng); return;
  }
  cloud(g, 160, 150, 95); cloud(g, 690, 110, 80);
  sunny(g, 1085, 95, 48);
  kite(g, 430, 300, 250, 0.2, colours, fine); tail(g, 383, 536, 320, 190, 3, 42, [rose, violet, teal]);
  kite(g, 950, 330, 140, -0.3, [violet, amber, teal, rose], fine); tail(g, 988, 462, -70, 250, 3, 30, [sun, blue]);
  cottage(g, 150, 750, 90, fine);
  for (const [x, r] of [[1030, 62], [1130, 46]]) { flat(brown, g, x - 12, 700, 24, 80, 4); fill(green, g, x, 690, r, r * 1.2); }
  for (const [x, c] of [[320, rose], [470, violet], [850, amber]]) flower(g, x, 790 + nudge(rng, 12), 28, 850, c, rng);
  if (fine) {
    kite(g, 830, 150, 80, 0.4, [pink, lime, sun, aqua], false); tail(g, 798, 224, -70, 120, 2, 20, [orange, red]);
    flutter(g, 120, 400, 40, orange, amber); cloud(g, 700, 560, 70);
    for (const [x, y, c] of [[600, 820, pink], [720, 850, lilac], [1030, 830, rose], [240, 830, sun]]) bloom(g, x, y, 28, c, sun, 5, rng());
  }
}

// ---- beehive ----
function hive(g, x, y, s, rows) {
  const h = s * 2 / rows;
  for (let i = 0; i < rows; i++) { const t = (i + 0.5) / rows, w = s * (0.5 + 0.55 * Math.sin((0.28 + t * 0.72) * Math.PI * 0.62)) * (i ? 1 : 0.8); flat(i % 2 ? amber : sun, g, x - w, y - s * 2 + i * h, w * 2, h + 6, h * 0.48); }
  form(brown, g, p => { p.moveTo(x - s * 0.28, y); p.lineTo(x - s * 0.28, y - s * 0.34); p.arc(x, y - s * 0.34, s * 0.28, Math.PI, 0); p.lineTo(x + s * 0.28, y); });
}
function beehive(g, rng, big, fine) {
  if (!big) { cloud(g, 180, 130, 100); sunny(g, 1070, 120, 60); }
  ground(grass, g, 680, 24);
  const s = big ? 245 : 215;
  if (!big) {
    for (const d of [-1, 1]) flat(wood, g, 600 + d * s * 0.9 - 24, 660, 48, 150, 8);
    flat(wood, g, 600 - s * 1.3, 650, s * 2.6, 52, 14);
  }
  hive(g, 600, big ? 770 : 652, s, big ? 4 : fine ? 7 : 6);
  if (big) { bee(g, 190, 280, 125); flower(g, 1040, 590, 100, 830, violet, rng); return; }
  for (const [x, y, r, c] of [[120, 560, 66, rose], [280, 690, 48, violet], [930, 680, 50, amber], [1080, 540, 66, pink]]) flower(g, x, y + nudge(rng), r, 830, c, rng);
  for (const [x, y, r] of [[240, 330, 70], [960, 290, 70], [390, 130, 52], ...(fine ? [[800, 110, 50], [110, 410, 44], [1090, 390, 44], [930, 470, 40], [270, 500, 40]] : [])]) {
    bee(g, x + nudge(rng), y + nudge(rng), r);
    if (fine) for (const k of [1.35, 1.75]) dot(g, x + r * k + 20, y + r * (k - 1), 5);
  }
  tuft(g, 440, 830, 45); tuft(g, 780, 840, 45);
  if (fine) { for (const [x, y, c] of [[190, 820, sun], [600, 800, pink], [690, 850, lilac], [1010, 830, rose]]) bloom(g, x, y, 32, c, sun, 5, rng()); ladybird(g, 530, 852, 24); cloud(g, 610, 80, 55); }
}

// ---- snail and mushrooms ----
function snail(g, x, y, s, rings, fine) {
  form(sand, g, p => { p.moveTo(x - s * 1.55, y + s); p.quadraticCurveTo(x - s * 0.7, y + s * 0.55, x + s * 0.5, y + s * 0.6); p.bezierCurveTo(x + s * 0.9, y + s * 0.55, x + s * 0.75, y - s * 0.45, x + s * 1.25, y - s * 0.45); p.bezierCurveTo(x + s * 1.8, y - s * 0.45, x + s * 1.75, y + s * 0.5, x + s * 1.55, y + s * 0.82); p.quadraticCurveTo(x + s * 1.4, y + s, x + s * 1.1, y + s); });
  for (const d of [-1, 1]) { const tx = x + s * 1.28 + d * s * 0.3; line(g, p => { p.moveTo(x + s * 1.28 + d * s * 0.16, y - s * 0.4); p.lineTo(tx, y - s * 0.86); }); eye(g, tx, y - s * 0.98, s * 0.17); }
  smile(g, x + s * 1.33, y - s * 0.04, s * 0.32);
  const tones = [violet, lilac, rose, pink, violet, lilac];
  for (let i = 0; i < rings; i++) { const r = s * (1 - i * 0.82 / rings); fill(tones[i], g, x - s * 0.25 + i * s * 0.05, y - s * 0.18 + i * s * 0.07, r); }
  if (fine) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; fill(sun, g, x - s * 0.25 + Math.cos(a) * s * 0.9, y - s * 0.18 + Math.sin(a) * s * 0.9, s * 0.065); }
}
function snailpage(g, rng, big, fine) {
  if (!big) cloud(g, 250, 140, 100);
  ground(grass, g, 700, 20);
  mushroom(g, 1030, big ? 620 : 630, big ? 170 : 150);
  if (!big) mushroom(g, 115, 670, 100);
  snail(g, 420, 510, big ? 250 : 220, big ? 3 : fine ? 6 : 4, fine);
  if (big) { leaf(green, g, 190, 850, 190, -0.7); sunny(g, 800, 130, 80); return; }
  sunny(g, 760, 130, 60);
  leaf(green, g, 190, 850, 150, -1); leaf(forest, g, 960, 850, 150, 1.1); leaf(green, g, 930, 845, 120, -0.4);
  tuft(g, 370, 848, 48); tuft(g, 780, 846, 44);
  ladybird(g, 560, 830, 34);
  if (fine) {
    mushroom(g, 870, 700, 52); mushroom(g, 250, 735, 46);
    flutter(g, 520, 110, 46, orange, amber);
    for (const [x, c] of [[90, rose], [470, sun], [690, violet], [1130, pink]]) bloom(g, x, 845 + nudge(rng, 8), 28, c, sun, 5, rng());
    for (const [x, y] of [[70, 280], [900, 250], [1110, 150]]) drop(g, x, y, 20);
  }
}

// ---- clover patch ----
function clover(g, x, y, s, turn = 0) {
  line(g, p => { p.moveTo(x, y); p.quadraticCurveTo(x + s * 0.1, y + s * 0.8, x + s * 0.45, y + s * 1.35); });
  at(g, x, y, 1, turn, () => { for (let i = 0; i < 3; i++) at(g, 0, 0, 1, i * TAU / 3, () => form(i ? green : lime, g, p => { p.moveTo(0, 0); p.bezierCurveTo(-s * 1.05, -s * 0.35, -s * 0.6, -s * 1.35, 0, -s * 0.85); p.bezierCurveTo(s * 0.6, -s * 1.35, s * 1.05, -s * 0.35, 0, 0); })); fill(forest, g, 0, 0, s * 0.14); });
}
function cloverpatch(g, rng, big, fine) {
  const bands = big ? [red, sun, blue] : RAINBOW.slice(0, fine ? 6 : 5), wide = big ? 72 : fine ? 40 : 46;
  bands.forEach((c, i) => form(c, g, p => { const a = 500 - i * wide, b = a - wide; p.arc(600, 620, a, Math.PI, 0); p.arc(600, 620, b, 0, Math.PI, true); }));
  ground(grass, g, 640, 30);
  cloud(g, 150, 600, big ? 130 : 110); cloud(g, 1050, 600, big ? 130 : 110);
  if (big) {
    clover(g, 600, 610, 190, 0); clover(g, 210, 760, 100, -0.3); clover(g, 990, 760, 100, 0.3);
    ladybird(g, 600, 470, 62, 0.2); return;
  }
  clover(g, 190, 750, 82, -0.3 + rng() * 0.2); clover(g, 1000, 745, 86, 0.3);
  clover(g, 600, 620, 165, rng() * 0.2 - 0.1); ladybird(g, 600, 505, 52, 0.2);
  clover(g, 390, 790, 62, 0.3); clover(g, 810, 795, 60, -0.3);
  sunny(g, 1085, 120, 55); cloud(g, 130, 130, 70);
  flutter(g, 600, 345, 46, orange, amber);
  if (fine) {
    clover(g, 70, 660, 40, 0.3); clover(g, 1140, 670, 40, -0.3); clover(g, 300, 660, 42, -0.2); clover(g, 900, 660, 42, 0.2);
    ladybird(g, 190, 690, 30, -0.4); bee(g, 330, 140, 40); bee(g, 880, 140, 40);
    for (const [x, y, c] of [[70, 830, pink], [290, 850, violet], [710, 850, sun], [910, 850, rose], [1135, 830, amber], [500, 855, pink]]) bloom(g, x, y, 28, c, sun, 5, rng());
  }
}

// ---- splash day ----
function splat(g, x, y, r, colour, turn) {
  form(colour, g, p => {
    const pt = (a, k) => [x + Math.cos(turn + a) * r * k, y + Math.sin(turn + a) * r * k];
    p.moveTo(...pt(0, 0.68));
    for (let i = 0; i < 8; i++) p.quadraticCurveTo(...pt((i + 0.5) / 8 * TAU, i % 2 ? 1.1 : 1.6), ...pt((i + 1) / 8 * TAU, 0.68));
  });
}
function squirter(g, x, y, s, turn, fine) {
  at(g, x, y, 1, turn, () => {
    flat(sun, g, -s * 1.42, -s * 0.36, s * 0.24, s * 0.72, 10); flat(blue, g, -s * 1.22, -s * 0.1, s * 0.5, s * 0.2, 4);
    flat(teal, g, -s * 0.75, -s * 0.3, s * 1.35, s * 0.6, 16);
    for (const k of fine ? [-0.55, -0.1, 0.32] : [-0.5, 0.28]) flat(rose, g, s * k, -s * 0.34, s * 0.18, s * 0.68, 4);
    sides(sun, g, s * 0.6, -s * 0.22, s * 1.02, -s * 0.09, s * 1.02, s * 0.09, s * 0.6, s * 0.22);
  });
}
function paintpot(g, x, y, s, colour, lean) {
  at(g, x + s * 0.25, y - s * 0.7, 1, lean, () => { flat(wood, g, -s * 0.13, -s * 1.7, s * 0.26, s * 1.7, 8); flat(grey, g, -s * 0.18, -s * 0.45, s * 0.36, s * 0.45, 4); });
  form(snow, g, p => { p.moveTo(x - s, y - s * 0.7); p.lineTo(x + s, y - s * 0.7); p.lineTo(x + s * 0.8, y + s * 0.8); p.quadraticCurveTo(x, y + s, x - s * 0.8, y + s * 0.8); });
  form(colour, g, p => { p.moveTo(x - s * 1.08, y - s * 0.72); p.quadraticCurveTo(x, y - s * 1.15, x + s * 1.08, y - s * 0.72); p.lineTo(x + s, y - s * 0.4); p.quadraticCurveTo(x + s * 0.65, y - s * 0.5, x + s * 0.5, y); p.quadraticCurveTo(x + s * 0.25, y - s * 0.55, x - s * 0.1, y - s * 0.3); p.quadraticCurveTo(x - s * 0.4, y + s * 0.35, x - s * 0.65, y - s * 0.35); p.lineTo(x - s, y - s * 0.45); });
}
function splashday(g, rng, big, fine) {
  const tones = turned([rose, lime, violet, orange, blue], int(rng, 0, 4));
  ground(sand, g, 690, 20);
  if (big) splat(g, 190, 170, 100, tones[0], rng()), splat(g, 1010, 170, 100, tones[1], rng());
  else [[130, 130, 80], [1070, 120, 80], [380, 90, 55], [830, 100, 62]].forEach(([x, y, r], i) => splat(g, x, y, r, tones[i], rng()));
  // the bucket
  line(g, p => p.arc(600, 500, 235, Math.PI, 0));
  fill(tones[2], g, 600, 505, 240, 62);
  for (const [x, y, r, c] of [[505, 475, 74, tones[3]], [700, 478, 70, tones[4]], [602, 445, 86, tones[0]]]) { sides(c, g, x, y - r + 6, x - 17, y - r - 20, x + 17, y - r - 20); fill(c, g, x, y, r); }
  form(blue, g, p => { p.moveTo(360, 505); p.quadraticCurveTo(600, 640, 840, 505); p.lineTo(775, 810); p.quadraticCurveTo(600, 860, 425, 810); });
  for (const k of fine ? [640, 700, 760] : big ? [] : [665, 750]) line(g, p => { const w = 240 - (k - 505) * 0.21; p.moveTo(600 - w, k - 30); p.quadraticCurveTo(600, k + 50, 600 + w, k - 30); });
  if (!big) bloom(g, 600, 712, 44, sun, orange, 6);
  if (big) { squirter(g, 190, 640, 120, -0.6, false); for (const [x, y, c] of [[960, 700, tones[3]], [1070, 750, tones[4]]]) fill(c, g, x, y, 75, 88); for (const [x, y] of [[470, 200], [720, 180]]) drop(g, x, y, 50, tones[2]); return; }
  squirter(g, 200, 440, 135, -0.35, fine); squirter(g, 1010, 420, 120, Math.PI + 0.4, fine);
  for (const [x, y] of [[420, 290], [800, 280], [470, 190], [730, 200], [360, 360], [860, 350]]) drop(g, x + nudge(rng, 12), y, 22, tones[2]);
  paintpot(g, 140, 740, 75, tones[3], -0.35); paintpot(g, 300, 780, 60, tones[4], 0.3);
  for (const [x, y, c] of [[920, 740, rose], [1060, 720, sun], [995, 800, lime]]) { fill(c, g, x, y, 60, 68); sides(c, g, x, y - 66, x - 15, y - 88, x + 15, y - 88); }
  if (fine) {
    splat(g, 600, 120, 45, tones[4], rng()); splat(g, 260, 260, 34, tones[3], rng()); splat(g, 960, 260, 34, tones[2], rng()); splat(g, 70, 270, 30, tones[1], rng());
    pool(g, 330, 838, 90, 26, true); pool(g, 810, 848, 85, 22, false);
    for (const [x, y, c] of [[80, 830, rose], [190, 845, violet], [1130, 840, teal]]) splat(g, x, y, 24, c, rng());
    for (const [x, y] of [[420, 420], [790, 430], [1130, 560], [70, 560]]) fill(pale, g, x, y, 22);
  }
}

// ---- spring table ----
function hyacinth(g, x, y, s, colour, fine) {
  for (const d of [-1, 1]) petal(green, g, x + d * s * 0.1, y, s * 1.7, s * 0.3, d * 0.42);
  flat(forest, g, x - s * 0.09, y - s * 1.4, s * 0.18, s * 1.5, 4);
  const rows = fine ? [[2.45, 0], [2.1, -1], [2.1, 1], [1.75, -1.3], [1.75, 0], [1.75, 1.3], [1.35, -1], [1.35, 1], [0.98, -1.2], [0.98, 0], [0.98, 1.2]] : [[2.2, 0], [1.75, -1], [1.75, 1], [1.2, -1], [1.2, 1]];
  for (const [h, k] of rows) bloom(g, x + k * s * 0.3, y - s * h, s * (fine ? 0.27 : 0.4), colour, sun, 5, h);
  form(orange, g, p => { p.moveTo(x - s * 0.75, y - s * 0.1); p.lineTo(x + s * 0.75, y - s * 0.1); p.lineTo(x + s * 0.5, y + s); p.lineTo(x - s * 0.5, y + s); });
  flat(amber, g, x - s * 0.85, y - s * 0.3, s * 1.7, s * 0.3, 8);
}
function goldfish(g, x, y, s, d) {
  sides(amber, g, x - d * s * 0.7, y, x - d * s * 1.5, y - s * 0.62, x - d * s * 1.25, y, x - d * s * 1.5, y + s * 0.62);
  fill(orange, g, x, y, s, s * 0.6); dot(g, x + d * s * 0.5, y - s * 0.12, s * 0.11);
  line(g, p => p.arc(x + d * s * 0.05, y, s * 0.42, d > 0 ? -1 : 2.14, d > 0 ? 1 : 4.14));
}
function fishbowl(g, x, y, r, two) {
  fill(pale, g, x, y, r);
  form(aqua, g, p => { p.moveTo(x - r * 0.93, y - r * 0.36); p.quadraticCurveTo(x - r * 0.45, y - r * 0.5, x, y - r * 0.36); p.quadraticCurveTo(x + r * 0.45, y - r * 0.22, x + r * 0.93, y - r * 0.36); p.arc(x, y, r, -0.37, Math.PI + 0.37); });
  goldfish(g, x + r * 0.1, y + (two ? -r * 0.02 : r * 0.2), r * (two ? 0.3 : 0.42), 1);
  if (two) goldfish(g, x - r * 0.08, y + r * 0.48, r * 0.24, -1);
  flat(grey, g, x - r * 0.62, y - r * 1.04, r * 1.24, r * 0.18, r * 0.08);
}
const apple = (g, x, y, r, colour = red) => { fill(colour, g, x, y, r, r * 0.94); leaf(green, g, x, y - r * 0.8, r * 0.85, 0.7); };
function fruitbowl(g, x, y, s, fine) {
  for (const d of [-1, 1]) apple(g, x + d * s * 0.55, y - s * 0.3, s * 0.36, d < 0 ? red : lime);
  apple(g, x, y - s * 0.52, s * 0.42, orange);
  if (fine) for (const d of [-1, 1]) fill(violet, g, x + d * s * 0.9, y - s * 0.12, s * 0.2);
  form(teal, g, p => { p.moveTo(x - s * 1.12, y - s * 0.1); p.lineTo(x + s * 1.12, y - s * 0.1); p.bezierCurveTo(x + s * 0.9, y + s * 0.65, x - s * 0.9, y + s * 0.65, x - s * 1.12, y - s * 0.1); });
  flat(aqua, g, x - s * 0.45, y + s * 0.42, s * 0.9, s * 0.2, 8);
}
function springtable(g, rng, big, fine) {
  flat(wood, g, 345, 45, 510, 300, 18); flat(pale, g, 375, 75, 450, 240, 8);
  sunny(g, 490, 165, big ? 62 : 50);
  if (!big) { cloud(g, 710, 190, 68); line(g, p => { p.moveTo(600, 75); p.lineTo(600, 315); }); }
  for (const d of [-1, 1]) form(rose, g, p => { p.moveTo(600 + d * 285, 35); p.lineTo(600 + d * 185, 35); p.quadraticCurveTo(600 + d * 215, 250, 600 + d * 320, 350); p.lineTo(600 + d * 345, 350); });
  flat(wood, g, 40, 660, 1120, 60, 14);
  form(snow, g, p => { p.moveTo(70, 715); p.lineTo(1130, 715); p.lineTo(1150, 830); const n = fine ? 12 : 8; for (let i = n - 1; i >= 0; i--) p.quadraticCurveTo(50 + (i + 0.5) * 1100 / n, 890, 50 + i * 1100 / n, 830); });
  if (!big) for (let x = 140; x <= 1070; x += fine ? 116 : 155) fill(x % 2 ? rose : teal, g, x, 772, 31);
  if (big) { hyacinth(g, 160, 580, 115, violet, false); fruitbowl(g, 505, 590, 165, false); fishbowl(g, 945, 500, 170, false); return; }
  hyacinth(g, 130, 580, 105, violet, fine); fruitbowl(g, 440, 595, 150, fine);
  fishbowl(g, 800, 525, 138, true); hyacinth(g, 1060, 590, 92, pink, fine);
  flutter(g, 170, 180, 48, orange, amber); flutter(g, 1030, 180, 48, violet, lilac);
  if (fine) {
    apple(g, 625, 650, 32, sun); flutter(g, 100, 330, 32, teal, aqua); flutter(g, 1100, 330, 32, rose, pink);
    for (const [x, y] of [[250, 80], [960, 80], [260, 320], [940, 320]]) bloom(g, x + nudge(rng), y, 30, pink, sun, 5, rng());
  }
}

// ---- bunny with a basket ----
function carrot(g, x, y, s, turn) {
  at(g, x, y, 1, turn, () => {
    for (const d of [-0.6, 0, 0.6]) petal(green, g, d * s * 0.16, -s * 0.85, s * 1.15, s * 0.55, d);
    form(orange, g, p => { p.moveTo(-s * 0.48, -s * 0.8); p.quadraticCurveTo(0, -s * 1.1, s * 0.48, -s * 0.8); p.quadraticCurveTo(s * 0.3, s * 0.5, 0, s * 1.25); p.quadraticCurveTo(-s * 0.3, s * 0.5, -s * 0.48, -s * 0.8); });
  });
}
function bunnybasket(g, rng, big, fine) {
  if (!big) cloud(g, 640, 130, 90);
  sunny(g, 1060, big ? 160 : 120, big ? 90 : 62);
  ground(grass, g, 720, 24);
  const x = big ? 340 : 320, y = 420, s = big ? 180 : 165;
  for (const d of [-1, 1]) { fill(snow, g, x + d * s * 0.42, y - s * 1.28, s * 0.27, s * 0.8, d * 0.2); fill(blush, g, x + d * s * 0.42, y - s * 1.28, s * 0.13, s * 0.56, d * 0.2); }
  fill(snow, g, x - s * 0.9, y + s * 1.5, s * 0.34);
  fill(snow, g, x, y + s * 1.25, s * 0.88, s);
  if (!big) fill(cream, g, x, y + s * 1.35, s * 0.52, s * 0.66);
  for (const d of [-1, 1]) fill(snow, g, x + d * s * 0.62, y + s * 2.12, s * 0.5, s * 0.25);
  fill(snow, g, x, y, s * 0.86, s * 0.74);
  for (const d of [-1, 1]) { eye(g, x + d * s * 0.32, y - s * 0.16, s * 0.15); fill(blush, g, x + d * s * 0.55, y + s * 0.16, s * 0.15, s * 0.1); }
  fill(rose, g, x, y + s * 0.1, s * 0.13, s * 0.1);
  for (const d of [-1, 1]) line(g, p => { p.moveTo(x, y + s * 0.2); p.quadraticCurveTo(x + d * s * 0.12, y + s * 0.42, x + d * s * 0.3, y + s * 0.28); });
  if (!big) for (const d of [-1, 1]) { sides(violet, g, x, y + s * 0.82, x + d * s * 0.52, y + s * 0.58, x + d * s * 0.52, y + s * 1.08); }
  if (!big) fill(sun, g, x, y + s * 0.82, s * 0.13);
  // the basket of flowers and carrots
  const bx = 850, top = 620, w = big ? 270 : 250;
  line(g, p => p.arc(bx, top, w * 0.95, Math.PI, 0)); line(g, p => p.arc(bx, top, w * 0.83, Math.PI, 0));
  for (const [k, turn] of big ? [[-0.42, -0.35], [0.42, 0.35]] : [[-0.55, -0.45], [-0.18, -0.12], [0.5, 0.4]]) carrot(g, bx + k * w, top - (big ? 105 : 95), big ? 85 : 68, turn);
  const posies = big ? [[0, -80, 92, rose], [-0.7, -25, 72, violet], [0.7, -25, 72, sun]] : [[0.16, -95, 62, rose], [-0.72, -25, 55, violet], [0.74, -28, 55, sun], [-0.28, -20, 52, pink]];
  for (const [k, dy, r, c] of posies) bloom(g, bx + k * w, top + dy, r, c, c === sun ? orange : sun, 6, rng());
  form(wood, g, p => { p.moveTo(bx - w, top); p.lineTo(bx + w, top); p.quadraticCurveTo(bx + w * 0.86, 840, bx + w * 0.58, 840); p.lineTo(bx - w * 0.58, 840); p.quadraticCurveTo(bx - w * 0.86, 840, bx - w, top); });
  flat(brown, g, bx - w - 20, top - 18, w * 2 + 40, 46, 22);
  for (const k of fine ? [690, 740, 790] : big ? [] : [715, 775]) line(g, p => { const a = w - (k - top) * 0.34; p.moveTo(bx - a, k); p.lineTo(bx + a, k); });
  if (fine) for (let k = -0.6; k <= 0.61; k += 0.3) line(g, p => { p.moveTo(bx + k * w, top + 28); p.lineTo(bx + k * w * 0.72, 840); });
  if (big) return;
  carrot(g, 78, 792, 46, 1.3); carrot(g, 560, 808, 46, -1.35);
  for (const [fx, c] of [[70, pink], [1140, violet]]) flower(g, fx, 610 + nudge(rng), 36, 720, c, rng);
  flutter(g, 850, 260, 52, orange, amber);
  if (fine) {
    cloud(g, 110, 100, 60); flutter(g, 680, 330, 34, violet, lilac);
    for (const [fx, fy, c] of [[190, 845, amber], [640, 850, lilac], [1140, 780, rose], [30 + 620, 640, pink]]) bloom(g, fx, fy, 28, c, sun, 5, rng());
    tuft(g, 1125, 860, 34); tuft(g, 590, 720, 34);
  }
}

// ---- birds in the wheat ----
function wheat(g, x, foot, h, lean, grains, long = 76) {
  const tx = x + lean, ty = foot - h;
  line(g, p => { p.moveTo(x, foot); p.quadraticCurveTo(x, foot - h * 0.6, tx, ty); });
  for (let i = grains - 1; i >= 0; i--) for (const d of [-1, 1]) petal(sun, g, tx, ty + i * long * 0.64, long, long * 0.45, d * 0.6);
  petal(amber, g, tx, ty, long * 1.05, long * 0.45, 0);
}
function songbird(g, x, y, s, body, d = 1) {
  sides(body, g, x - d * s * 0.6, y - s * 0.15, x - d * s * 1.55, y - s * 0.65, x - d * s * 1.5, y + s * 0.1, x - d * s * 0.7, y + s * 0.4);
  for (const k of [-0.22, 0.22]) line(g, p => { p.moveTo(x + k * s, y + s * 0.6); p.lineTo(x + k * s, y + s); });
  fill(body, g, x, y, s * 0.92, s * 0.7);
  fill(cream, g, x + d * s * 0.22, y + s * 0.2, s * 0.55, s * 0.42);
  fill(body, g, x + d * s * 0.55, y - s * 0.62, s * 0.52);
  sides(orange, g, x + d * s * 1.0, y - s * 0.78, x + d * s * 1.48, y - s * 0.55, x + d * s * 1.0, y - s * 0.4);
  eye(g, x + d * s * 0.68, y - s * 0.72, s * 0.14);
  fill(sun, g, x - d * s * 0.3, y - s * 0.04, s * 0.5, s * 0.32, d * 0.3);
}
function wheatfield(g, rng, big, fine) {
  sunny(g, 600, 135, big ? 90 : 72);
  if (!big) { cloud(g, 300, 150, 85); cloud(g, 900, 150, 85); }
  ground(lime, g, 430, 30);
  ground(sand, g, 730, 20);
  const stalks = big ? [[120, 0], [1080, 0]] : fine ? [[80, -20], [190, 0], [300, 20], [900, -20], [1010, 0], [1120, 20]] : [[100, -20], [220, 10], [980, -10], [1100, 20]];
  for (const [x, lean] of stalks) wheat(g, x, 780, (big ? 420 : fine ? 300 + (x % 90) : 340) + nudge(rng), lean, 3, big ? 100 : 76);
  // the fence rail they sit on
  const rail = 640;
  for (const x of [370, 830]) flat(brown, g, x - 26, rail - 20, 52, 190, 10);
  flat(wood, g, 260, rail, 680, 52, 18);
  if (big) { songbird(g, 590, rail - 150, 150, blue); return; }
  songbird(g, 455, rail - 100, 100, blue); songbird(g, 750, rail - 85, 85, rose, -1);
  flutter(g, 130, 140, 46, orange, amber); flutter(g, 1080, 150, 46, violet, lilac);
  for (const [x, c] of [[120, red], [330, violet], [600, red], [870, violet], [1080, red]]) bloom(g, x, 820, 40, c, sun, 6, rng());
  if (fine) {
    songbird(g, 420, 310, 44, sun); songbird(g, 800, 300, 44, teal, -1);
    for (const x of [225, 465, 735, 975]) bloom(g, x, 850, 28, pink, sun, 5, rng());
    for (const x of [600, 500, 700]) tuft(g, x, x === 600 ? 750 : 868, 32);
  }
}

// ---- Earth Day ----
function orchard(g, x, y, s, turn, fruit) {
  at(g, x, y, 1, turn, () => { flat(brown, g, -s * 0.22, -s * 0.8, s * 0.44, s * 0.9, 5); fleece(g, 0, -s * 1.2, s * 0.8, s * 0.75, 8, green); if (fruit) for (const [dx, dy] of [[-0.3, -1.4], [0.3, -1.15], [-0.1, -0.85]]) fill(red, g, dx * s, dy * s, s * 0.3); });
}
function earthday(g, rng, big, fine) {
  const x = 600, y = big ? 560 : 540, r = big ? 310 : 290;
  if (!big) for (const [sx, sy, sr] of [[90, 90, 42], [1100, 420, 46], [100, 470, 40], [1090, 800, 44], [120, 790, 34], ...(fine ? [[320, 70, 30], [880, 60, 32], [230, 640, 28], [990, 640, 30], [70, 280, 26]] : [])]) star(sun, g, sx + nudge(rng), sy, sr);
  const spot = a => [x + Math.sin(a) * r * 0.98, y - Math.cos(a) * r * 0.98];
  if (big) for (const a of [-0.55, 0.55]) orchard(g, ...spot(a), 100, a, false);
  else { for (const a of [-0.78, 0.8]) orchard(g, ...spot(a), 88, a, fine); orchard(g, ...spot(-0.26), 72, -0.26, false); at(g, ...spot(0.27), 1, 0.27, () => cottage(g, 0, -10, 70, fine)); }
  if (fine) for (const a of [-2.1, 2.1]) orchard(g, ...spot(a), 72, a, false);
  fill(blue, g, x, y, r);
  const land = (cx, cy, rx, ry) => fleece(g, x + cx * r, y + cy * r, rx * r, ry * r, 7, grass);
  land(-0.45, -0.45, 0.3, 0.24); land(0.42, -0.22, 0.28, 0.34); land(-0.28, 0.45, 0.34, 0.26);
  if (!big) land(0.45, 0.52, 0.17, 0.15);
  if (fine) { land(0.12, -0.72, 0.17, 0.13); land(-0.72, 0.05, 0.15, 0.19); land(0.74, 0.16, 0.14, 0.2); }
  smile(g, x, y + r * 0.02, r * 0.3);
  for (const d of [-1, 1]) fill(blush, g, x + d * r * 0.24, y + r * 0.08, r * 0.065, r * 0.045);
  if (big) { sunny(g, 140, 150, 80); cloud(g, 1010, 150, 130); return; }
  cloud(g, 150, 240, 80); cloud(g, 1050, 250, 80); sunny(g, 1040, 100, 55);
  if (fine) { flutter(g, 130, 640, 44, orange, amber); flutter(g, 1085, 620, 44, violet, lilac); for (const [fx, fy, c] of [[380, 520, pink], [820, 420, rose], [480, 720, lilac]]) bloom(g, fx, fy, 30, c, sun, 5, rng()); bee(g, 380, 150, 34); bee(g, 800, 110, 34); }
}

// ---- Mother's Day ----
const heart = (g, x, y, s, colour) => form(colour, g, p => { p.moveTo(x, y + s); p.bezierCurveTo(x - s * 1.6, y - s * 0.1, x - s * 0.8, y - s * 1.3, x, y - s * 0.45); p.bezierCurveTo(x + s * 0.8, y - s * 1.3, x + s * 1.6, y - s * 0.1, x, y + s); });
function cuptulip(g, x, y, s, colour) {
  form(colour, g, p => { p.moveTo(x - s * 0.7, y - s * 0.8); p.lineTo(x - s * 0.32, y - s * 0.35); p.lineTo(x, y - s); p.lineTo(x + s * 0.32, y - s * 0.35); p.lineTo(x + s * 0.7, y - s * 0.8); p.bezierCurveTo(x + s, y + s * 0.9, x - s, y + s * 0.9, x - s * 0.7, y - s * 0.8); });
}
function mug(g, x, y, s) {
  line(g, p => p.arc(x + s * 0.8, y - s * 0.55, s * 0.42, -1.6, 1.6)); line(g, p => p.arc(x + s * 0.8, y - s * 0.55, s * 0.22, -1.6, 1.6));
  form(teal, g, p => { p.moveTo(x - s * 0.8, y - s * 1.15); p.lineTo(x + s * 0.8, y - s * 1.15); p.quadraticCurveTo(x + s * 0.85, y, x + s * 0.4, y); p.lineTo(x - s * 0.4, y); p.quadraticCurveTo(x - s * 0.85, y, x - s * 0.8, y - s * 1.15); });
  heart(g, x, y - s * 0.6, s * 0.3, rose);
  for (const d of [-0.35, 0.25]) line(g, p => { p.moveTo(x + d * s, y - s * 1.35); p.bezierCurveTo(x + (d - 0.3) * s, y - s * 1.65, x + (d + 0.3) * s, y - s * 1.8, x + d * s, y - s * 2.1); });
}
function bouquet(g, rng, big, fine) {
  const c = turned([rose, violet, sun, orange, pink], int(rng, 0, 4)), x = big ? 500 : 450;
  flat(wood, g, 40, 790, 1120, 80, 14);
  if (!big) for (const [lx, ly, t] of [[-190, 420, -1], [190, 420, 1], [-120, 290, -0.45], [120, 290, 0.45], [0, 260, 0]]) leaf(green, g, x + lx * 0.55, ly + 110, 210, t);
  else for (const d of [-1, 1]) leaf(green, g, x + d * 130, 450, 260, d * 1.05);
  if (big) for (const [dx, dy, i] of [[-175, 330, 0], [175, 330, 1], [0, 220, 2]]) bloom(g, x + dx, dy, 135, c[i], c[i] === sun ? orange : sun, 5, rng());
  else {
    cuptulip(g, x - 250, 300, 60, c[3]); cuptulip(g, x + 250, 300, 60, c[4]); cuptulip(g, x, 130, 66, c[1]);
    for (const [dx, dy, r, i, n] of [[-155, 210, 92, 0, 7], [155, 210, 92, 2, 7], [-135, 380, 86, 4, 5], [135, 380, 86, 1, 5], [0, 300, 112, 3, 8]]) bloom(g, x + dx, dy, r, c[i], c[i] === sun ? orange : sun, n, rng());
    if (fine) for (const [dx, dy] of [[-260, 420], [260, 420], [-75, 145], [85, 140], [-15, 440]]) bloom(g, x + dx, dy, 42, lilac, sun, 6, rng());
  }
  // the paper wrap and its bow
  form(cream, g, p => { p.moveTo(x - 260, 420); p.quadraticCurveTo(x - 100, 520, x, 450); p.quadraticCurveTo(x + 100, 520, x + 260, 420); p.lineTo(x + 80, 800); p.quadraticCurveTo(x, 830, x - 80, 800); });
  if (fine) for (const [dx, dy] of [[-120, 540], [0, 530], [120, 540], [-55, 740], [55, 740]]) heart(g, x + dx, dy, 24, blush);
  flat(red, g, x - 150, 625, 300, 50, 10);
  for (const d of [-1, 1]) { if (!big) petal(red, g, x, 650, 125, 34, d * 2.55); petal(red, g, x, 650, 130, 52, d * 1.25); }
  fill(rose, g, x, 650, 38);
  // a card and a warm cup
  if (big) { heart(g, 950, 660, 130, red); return; }
  mug(g, 1030, 790, 85);
  flat(snow, g, 690, 610, 220, 180, 12); heart(g, 800, 692, 55, red);
  for (const [hx, hy, s] of [[900, 180, 50], [1060, 300, 38], [960, 430, 30]]) heart(g, hx + nudge(rng), hy + nudge(rng), s, pink);
  if (fine) { for (const [hx, hy, s] of [[1070, 110, 30], [90, 100, 36], [820, 320, 24], [1100, 520, 26], [80, 640, 30]]) heart(g, hx, hy, s, rose); flat(amber, g, 702, 622, 196, 156, 8); heart(g, 800, 692, 55, red); for (const [fx, fy] of [[725, 645], [875, 645], [725, 755], [875, 755]]) bloom(g, fx, fy, 16, lilac); bloom(g, 150, 760, 42, pink); leaf(green, g, 190, 785, 80, 1.4); flutter(g, 110, 520, 36, orange, amber); }
}

export const SPRING = [
  page('puddles', 'Puddle Duck', 'Splish splash in the puddles!', ['seasons', 'birds'], sky, puddles, { when: ['spring'] }),
  page('frogpond', 'Frog Pond', 'A frog on a lily pad!', ['animals', 'nature', 'seasons'], sky, frogpond, { when: ['spring', 'summer'] }),
  page('nest', 'Baby Birds', 'Cheep cheep in the nest!', ['birds', 'nature', 'seasons'], sky, nest, { when: ['spring'] }),
  page('lambs', 'Spring Lambs', 'A sheep and a little lamb.', ['animals', 'seasons'], sky, lambs, { when: ['spring'] }),
  page('blossom', 'Blossom Bridge', 'Blossom by the bridge.', ['nature', 'seasons'], sky, blossom, { when: ['spring'] }),
  page('rainbow', 'Rainbow', 'A rainbow after the rain!', ['nature', 'seasons'], sky, rainbow, { when: ['spring'] }),
  page('kiteday', 'Kite Day', 'Fly the kite high!', ['seasons', 'nature'], sky, kiteday, { when: ['spring', 'summer'] }),
  page('beehive', 'Busy Bees', 'Buzz, buzz, busy bees.', ['animals', 'nature', 'seasons'], sky, beehive, { when: ['spring', 'summer'] }),
  page('snail', 'Little Snail', 'A snail and some mushrooms.', ['animals', 'nature', 'seasons'], sky, snailpage, { when: ['spring', 'autumn'] }),
  page('clover', 'Lucky Clover', 'A ladybird in the clover!', ['nature', 'seasons'], sky, cloverpatch, { when: ['spring'] }),
  page('splashday', 'Splash Day', 'Splash the water and paint!', ['seasons'], cream, splashday, { when: ['spring'] }),
  page('springtable', 'Spring Table', 'Flowers, fruit and a little fish.', ['seasons', 'nature'], cream, springtable, { when: ['spring'] }),
  page('bunny', 'Bunny Basket', 'A bunny with flowers and carrots.', ['animals', 'seasons'], sky, bunnybasket, { when: ['spring'] }),
  page('wheatfield', 'Wheat Field', 'Little birds in the wheat.', ['nature', 'birds', 'seasons'], sky, wheatfield, { when: ['spring'] }),
  page('earthday', 'Earth Day', 'Let us look after our Earth.', ['festivals', 'nature'], '#9a93cf', earthday, { when: ['earthday'] }),
  page('bouquet', "Mother's Day", 'Flowers for someone special.', ['festivals'], cream, bouquet, { when: ['mothers'] }),
];
