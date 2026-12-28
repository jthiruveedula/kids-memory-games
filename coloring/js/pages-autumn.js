// Autumn: harvest, leaves, and the festivals that fall in it.
import { int } from '../../js/engine/random.js';
import { H, W, at, dot, line, round, shape } from './pen.js';
import { page, poly, fill, flat, sides, form, smile, star, petal, bloom, leaf, ground, cloud, sunny, oak, acorn, hedgehog, mushroom, redLantern } from './season.js';

const sun = '#ffd646', amber = '#ffb52e', orange = '#ff9a2e', red = '#ee5a50', deep = '#c93a46';
const pink = '#ff94bb', rose = '#f26088', blush = '#ffb3c0', lilac = '#c4a1ee', violet = '#9668d2';
const blue = '#5c97e8', navy = '#5a78c8', pale = '#c5e9ff', teal = '#46b7a6', aqua = '#a8ece6';
const lime = '#b5e05a', grass = '#a6da78', green = '#5fbc68', forest = '#3f9a58';
const brown = '#b57c4e', wood = '#d69d62', sand = '#f4dba0', cream = '#fdf0d5', snow = '#fdfdf8', grey = '#cfd8e8';
const coal = '#6d6f86', sky = '#d9efff', dusk = '#9a93cf';
const LEAVES = [red, orange, amber, sun];

// ---- shared shapes ----
const eyes = (g, x, y, gap, r) => { for (const d of [-1, 1]) dot(g, x + d * gap, y, r); };
const leaves = (g, rng, spots, s) => spots.forEach(([x, y], i) => oak(LEAVES[(i + int(rng, 0, 1)) % 4], g, x, y, s, (rng() - 0.5) * 2.4));
const trunk = (g, x, top, foot, w) => form(brown, g, p => { p.moveTo(x - w * 1.5, foot); p.quadraticCurveTo(x - w * 0.7, foot - w, x - w * 0.8, top); p.lineTo(x + w * 0.8, top); p.quadraticCurveTo(x + w * 0.7, foot - w, x + w * 1.5, foot); });
function apple(g, x, y, r, colour = red) {
  form(colour, g, p => { p.moveTo(x, y - r * 0.7); p.bezierCurveTo(x + r * 1.45, y - r * 1.35, x + r * 1.15, y + r * 1.3, x, y + r * 0.85); p.bezierCurveTo(x - r * 1.15, y + r * 1.3, x - r * 1.45, y - r * 1.35, x, y - r * 0.7); });
  line(g, p => { p.moveTo(x, y - r * 0.7); p.quadraticCurveTo(x, y - r * 1.1, x + r * 0.2, y - r * 1.3); });
}
function pumpkin(g, x, y, s, colour = orange, face = false) {
  flat(forest, g, x - s * 0.1, y - s * 1.02, s * 0.22, s * 0.4, s * 0.08);
  for (const d of [-1, 1]) fill(colour, g, x + d * s * 0.5, y, s * 0.56, s * 0.7);
  fill(colour, g, x, y, s * 0.55, s * 0.76);
  if (face) { eyes(g, x, y - s * 0.16, s * 0.24, s * 0.09); line(g, p => p.arc(x, y + s * 0.04, s * 0.3, 0.3, Math.PI - 0.3)); }
}
function basket(g, x, y, w, h, fine) {
  form(wood, g, p => { p.moveTo(x - w, y); p.lineTo(x + w, y); p.quadraticCurveTo(x + w * 0.9, y + h, x + w * 0.65, y + h); p.lineTo(x - w * 0.65, y + h); p.quadraticCurveTo(x - w * 0.9, y + h, x - w, y); });
  for (const k of fine ? [0.3, 0.55, 0.78] : [0.55]) line(g, p => { p.moveTo(x - w * (1 - k * 0.22), y + h * k); p.lineTo(x + w * (1 - k * 0.22), y + h * k); });
  if (fine) for (let i = -3; i <= 3; i++) line(g, p => { p.moveTo(x + i * w * 0.26, y + h * 0.1); p.lineTo(x + i * w * 0.19, y + h); });
  flat(brown, g, x - w * 1.08, y - h * 0.1, w * 2.16, h * 0.2, h * 0.09);
}
function fence(g, y, h, from, to, step) {
  for (const k of [0.25, 0.62]) flat(sand, g, from, y - h + h * k, to - from, h * 0.15, 6);
  for (let x = from + 10; x < to - 30; x += step) form(wood, g, p => { p.moveTo(x, y); p.lineTo(x, y - h + 14); p.lineTo(x + 20, y - h - 8); p.lineTo(x + 40, y - h + 14); p.lineTo(x + 40, y); });
}
function cornStalk(g, x, foot, s) {
  flat(green, g, x - s * 0.08, foot - s * 2.6, s * 0.16, s * 2.6, 6);
  for (const [dy, d] of [[0.5, -1], [1.1, 1], [1.8, -1]]) petal(grass, g, x, foot - s * dy, s * 1.1, s * 0.25, d * 0.9);
  petal(grass, g, x, foot - s * 2.45, s * 0.7, s * 0.2, 0);
  petal(sun, g, x + s * 0.05, foot - s * 1.25, s * 0.85, s * 0.27, 0.35);
  petal(green, g, x + s * 0.05, foot - s * 1.2, s * 0.55, s * 0.2, 0.75);
}

// ---- autumn ----
function squirrel(g, rng, big, fine) {
  ground(grass, g, 760);
  if (!big) { trunk(g, 130, 24, 800, 80); form(brown, g, p => { p.moveTo(160, 230); p.quadraticCurveTo(300, 210, 420, 150); p.lineTo(440, 185); p.quadraticCurveTo(320, 280, 165, 310); }); leaves(g, rng, [[330, 130], [440, 110], [250, 150]], 62); }
  // the bushy tail, then the body
  form(orange, g, p => { p.moveTo(690, 760); p.bezierCurveTo(1110, 800, 1150, 500, 1010, 410); p.bezierCurveTo(1160, 250, 960, 90, 820, 200); p.bezierCurveTo(690, 300, 830, 420, 800, 520); p.bezierCurveTo(780, 620, 700, 620, 660, 660); });
  if (!big) form(amber, g, p => { p.moveTo(800, 725); p.bezierCurveTo(1030, 710, 1050, 540, 930, 430); p.bezierCurveTo(1050, 290, 940, 200, 870, 250); p.bezierCurveTo(800, 320, 910, 400, 880, 520); p.bezierCurveTo(860, 640, 800, 640, 800, 725); });
  fill(orange, g, 600, 610, 170, 180);
  fill(cream, g, 560, 625, 95, 130);
  for (const [x, turn] of [[430, -0.3], [615, 0.3]]) petal(orange, g, x, 300, 150, 62, turn);
  fill(orange, g, 520, 370, 165, 150);
  fill(cream, g, 520, 430, 85, 62);
  eyes(g, 520, 345, 68, 19); fill(brown, g, 520, 408, 28, 24); line(g, p => { p.moveTo(520, 432); p.lineTo(520, 450); p.arc(500, 450, 20, 0, Math.PI - 0.4); p.moveTo(520, 450); p.arc(540, 450, 20, Math.PI, 0.4, true); });
  acorn(g, 520, 570, 85);
  for (const d of [-1, 1]) fill(orange, g, 520 + d * 85, 590, 56, 36, d * -0.5);
  for (const d of [-1, 1]) fill(orange, g, 580 + d * 140, 770, 90, 38);
  if (big) { acorn(g, 190, 720, 95); oak(red, g, 190, 270, 140, -0.5); return; }
  acorn(g, 320, 790, 45); acorn(g, 1060, 790, 40); mushroom(g, 220, 735, 70);
  leaves(g, rng, [[1090, 110], [700, 100]], 60);
  if (fine) { for (const [x, y] of [[400, 830], [940, 835]]) acorn(g, x, y, 36); leaves(g, rng, [[570, 110], [1110, 640], [880, 90], [120, 830], [1010, 850], [660, 840], [340, 420], [300, 560]], 42); mushroom(g, 315, 700, 42); }
}
function apples(g, rng, big, fine) {
  ground(grass, g, 740);
  if (big) {
    trunk(g, 470, 400, 800, 75);
    for (const [x, y, r] of [[250, 300, 200], [690, 300, 200], [470, 220, 210]]) fill(green, g, x, y, r, r * 0.9);
    for (const [x, y] of [[270, 290], [480, 170], [680, 320], [480, 390]]) apple(g, x, y, 72);
    apple(g, 885, 640, 80); apple(g, 1050, 640, 80); apple(g, 965, 600, 80, lime); basket(g, 965, 660, 170, 170, false);
    return;
  }
  sunny(g, 1070, 140, 68); cloud(g, 850, 120, 80);
  fence(g, 750, 130, 700, 1170, 90);
  trunk(g, 420, 400, 800, 60);
  for (const [x, y, r] of [[220, 330, 165], [620, 330, 165], [310, 200, 165], [530, 200, 165], [420, 330, 150]]) fill(green, g, x, y, r, r * 0.9);
  for (const [x, y] of [[200, 290], [330, 150], [520, 160], [640, 300], [330, 340], [500, 350], ...(fine ? [[420, 250], [230, 420], [610, 430], [420, 90], [130, 340], [730, 370]] : [])]) apple(g, x + int(rng, -10, 10), y, fine ? 36 : 46);
  // the ladder leans into the branches
  for (const x of [590, 720]) sides(wood, g, x, 820, x + 26, 820, x - 74, 400, x - 100, 400);
  for (let i = 0; i < (fine ? 6 : 4); i++) { const k = (i + 0.7) / (fine ? 6.4 : 4.6), x = 600 - 100 * k, y = 820 - 420 * k; flat(sand, g, x + 12, y, 110, 24, 6); }
  for (const [x, y] of [[880, 660], [960, 630], [1040, 660], ...(fine ? [[920, 625], [1000, 640]] : [])]) apple(g, x, y, 50, x % 80 === 0 ? red : lime);
  basket(g, 960, 680, 145, 150, fine);
  apple(g, 190, 800, 44);
  if (fine) { apple(g, 270, 830, 36, lime); for (const [x, y] of [[90, 740], [1120, 800], [780, 840]]) bloom(g, x, y, 34, snow, sun); leaves(g, rng, [[730, 120], [90, 130], [800, 300]], 44); }
}
function scarecrow(g, rng, big, fine) {
  if (!big) { sunny(g, 140, 130, 68); cloud(g, 1010, 120, 90); cloud(g, 350, 100, 70); }
  ground(wood, g, 740);
  if (big) for (const x of [200, 1000]) cornStalk(g, x, 830, 170);
  else for (const [x, f, s] of [[165, 800, 140], [290, 770, 125], [915, 770, 130], [1035, 800, 140], ...(fine ? [[420, 750, 120], [780, 750, 120]] : [])]) cornStalk(g, x, f, s);
  flat(brown, g, 578, 600, 44, 240, 8);
  // straw at the cuffs, the shirt, then the dungarees
  for (const d of [-1, 1]) for (const k of big ? [0] : [-0.5, 0, 0.5]) petal(sun, g, 600 + d * 255, 430, 100, big ? 45 : 24, d * (Math.PI / 2 + k));
  form(red, g, p => { p.moveTo(500, 350); p.lineTo(700, 350); p.lineTo(870, 395); p.lineTo(860, 475); p.lineTo(710, 455); p.lineTo(710, 540); p.lineTo(490, 540); p.lineTo(490, 455); p.lineTo(340, 475); p.lineTo(330, 395); });
  if (!big) for (const x of [520, 650]) for (const k of [-0.4, 0, 0.4]) petal(sun, g, x + 15, 650, 85, 22, Math.PI + k);
  form(blue, g, p => { p.moveTo(520, 420); p.lineTo(680, 420); p.lineTo(680, 510); p.lineTo(720, 510); p.lineTo(720, 680); p.lineTo(625, 680); p.lineTo(600, 590); p.lineTo(575, 680); p.lineTo(480, 680); p.lineTo(480, 510); p.lineTo(520, 510); });
  for (const d of [-1, 1]) { flat(blue, g, 600 + d * 75 - 16, 350, 32, 80, 5); fill(sun, g, 600 + d * 60, 450, 25); }
  if (!big) { flat(amber, g, 505, 560, 70, 60, 8); flat(teal, g, 630, 600, 66, 56, 6); flat(sun, g, 555, 480, 90, 56, 8); }
  if (!big) for (const k of [-0.7, -0.25, 0.25, 0.7]) petal(sun, g, 600 + k * 60, 340, 80, 24, Math.PI + k * 0.6);
  fill(sand, g, 600, 260, 108, 104);
  eyes(g, 600, 248, 40, 14); sides(orange, g, 600, 262, 624, 292, 576, 292); line(g, p => p.arc(600, 285, 52, 0.55, Math.PI - 0.55));
  form(amber, g, p => { p.moveTo(515, 185); p.quadraticCurveTo(520, 50, 600, 50); p.quadraticCurveTo(680, 50, 685, 185); });
  flat(violet, g, 517, 140, 166, 36, 6); fill(amber, g, 600, 188, 175, 30);
  if (big) return;
  pumpkin(g, 380, 790, 68); pumpkin(g, 830, 795, 60, amber);
  if (fine) { pumpkin(g, 270, 830, 40, amber); pumpkin(g, 960, 830, 40); leaves(g, rng, [[500, 830], [710, 835], [780, 140], [430, 210], [830, 290]], 42); for (const [x, y] of [[870, 350], [200, 290]]) { fill(coal, g, x, y, 46, 34); fill(coal, g, x + 34, y - 28, 27); dot(g, x + 42, y - 32, 6); sides(orange, g, x + 58, y - 38, x + 94, y - 24, x + 58, y - 14); petal(navy, g, x + 8, y - 4, 70, 24, -1.9); } }
}
function leafpile(g, rng, big, fine) {
  ground(grass, g, 720);
  if (!big) { sunny(g, 1070, 130, 62); trunk(g, 140, 300, 790, 55); for (const [x, y, r, c] of [[110, 230, 105, orange], [270, 220, 110, red], [180, 130, 100, amber]]) fill(c, g, x, y, r); fence(g, 730, 130, 860, 1170, 90); }
  // a heap of big leaves with someone peeping out
  form(wood, g, p => { p.moveTo(130, 830); p.bezierCurveTo(230, 480, 420, 390, 600, 390); p.bezierCurveTo(790, 390, 970, 490, 1070, 830); });
  const heap = big ? [[260, 720, -0.9], [430, 500, -0.3], [770, 500, 0.4], [950, 720, 1]] : [[240, 730, -0.9], [320, 590, -0.6], [460, 480, -0.3], [600, 440, 0.1], [750, 480, 0.4], [880, 590, 0.7], [960, 730, 1], ...(fine ? [[390, 690, -0.4], [820, 700, 0.5], [530, 560, -0.1], [690, 565, 0.2]] : [])];
  heap.forEach(([x, y, turn], i) => oak(LEAVES[i % 4], g, x, y, big ? 130 : fine ? 78 : 95, turn + (rng() - 0.5) * 0.3));
  hedgehog(g, 540, 640, big ? 185 : 165, fine);
  for (const [x, y, turn] of big ? [[360, 790, -1.2], [820, 790, 1.2]] : [[330, 800, -1.3], [490, 820, 1.7], [690, 815, -1.6], [850, 800, 1.2]]) oak(LEAVES[x % 3], g, x, y, big ? 105 : 72, turn);
  if (big) { oak(red, g, 220, 210, 130, -0.6); oak(amber, g, 960, 220, 140, 0.7); return; }
  leaves(g, rng, [[480, 140], [660, 250], [860, 150], [960, 330]], 55);
  mushroom(g, 1080, 760, 70);
  if (fine) { leaves(g, rng, [[390, 300], [570, 90], [770, 90], [820, 320], [100, 600]], 40); for (const [x, y] of [[90, 830], [140, 780], [1100, 850]]) acorn(g, x, y, 34); mushroom(g, 965, 830, 44); }
}
function owl(g, x, y, s, fine) {
  for (const d of [-1, 1]) sides(brown, g, x + d * s * 0.25, y - s * 0.95, x + d * s * 0.9, y - s * 1.45, x + d * s * 0.95, y - s * 0.5);
  fill(brown, g, x, y, s, s * 1.2);
  fill(sand, g, x, y + s * 0.45, s * 0.62, s * 0.68);
  for (const d of [-1, 1]) petal(wood, g, x + d * s * 0.82, y - s * 0.05, s, s * 0.38, d * 2.85);
  for (const d of [-1, 1]) { fill(snow, g, x + d * s * 0.42, y - s * 0.42, s * 0.44); if (s > 100) fill(sun, g, x + d * s * 0.4, y - s * 0.42, s * 0.26); dot(g, x + d * s * 0.38, y - s * 0.42, s * 0.13); }
  sides(orange, g, x - s * 0.18, y - s * 0.15, x + s * 0.18, y - s * 0.15, x, y + s * 0.18);
  for (const [dx, dy] of fine ? [[-0.25, 0.3], [0.25, 0.3], [0, 0.52], [-0.28, 0.74], [0.28, 0.74], [0, 0.96]] : [[-0.22, 0.45], [0.22, 0.45], [0, 0.75]]) line(g, p => p.arc(x + dx * s, y + dy * s, s * 0.13, 0.2, Math.PI - 0.2));
}
function owltree(g, rng, big, fine) {
  if (!big) for (const [x, y, r] of [[90, 100, 34], [1100, 420, 30]]) star(sun, g, x, y, r);
  form(sun, g, p => { p.arc(1050, 150, big ? 110 : 90, 0, Math.PI * 2); });
  for (const [x, y, r, c] of big ? [[250, 250, 210, orange], [640, 220, 180, orange]] : [[195, 290, 160, orange], [340, 180, 140, red], [560, 180, 140, orange], [770, 220, 135, orange]]) fill(c, g, x, y, r);
  ground(green, g, 790, 12);
  trunk(g, 260, 200, 850, 90);
  form(brown, g, p => { p.moveTo(280, 610); p.quadraticCurveTo(700, 640, 1110, 560); p.lineTo(1130, 610); p.quadraticCurveTo(720, 740, 280, 715); });
  fill(coal, g, 260, 450, 55, 78);
  owl(g, 680, big ? 390 : 420, big ? 190 : 160, fine);
  for (const d of [-1, 1]) for (const k of [-0.5, 0.5]) fill(orange, g, 680 + d * 70 + k * 32, big ? 632 : 635, 21, 30);
  if (big) return;
  owl(g, 990, 492, 85, false);
  leaves(g, rng, [[180, 250], [360, 160], [560, 120], [770, 190], [1010, 720]], fine ? 52 : 62);
  mushroom(g, 470, 790, 60);
  if (fine) { leaves(g, rng, [[420, 320], [100, 370], [880, 330], [420, 70], [700, 70], [900, 790], [620, 820]], 42); for (const [x, y] of [[880, 90], [1130, 290]]) star(sun, g, x, y, 28); mushroom(g, 100, 790, 52); acorn(g, 750, 810, 36); }
}
function welly(g, x, y, s, colour, band) {
  form(colour, g, p => { p.moveTo(x - s * 0.45, y - s * 1.6); p.lineTo(x + s * 0.35, y - s * 1.6); p.lineTo(x + s * 0.35, y - s * 0.55); p.bezierCurveTo(x + s * 1.15, y - s * 0.55, x + s * 1.1, y, x + s * 0.85, y); p.lineTo(x - s * 0.45, y); });
  flat(band, g, x - s * 0.52, y - s * 1.75, s * 0.94, s * 0.28, 8);
  flat(band, g, x - s * 0.5, y - s * 0.14, s * 1.5, s * 0.22, 8);
}
function drop(g, x, y, s) { form(pale, g, p => { p.moveTo(x, y - s * 1.5); p.bezierCurveTo(x + s * 0.4, y - s * 0.8, x + s, y - s * 0.3, x + s, y + s * 0.15); p.bezierCurveTo(x + s, y + s * 1.25, x - s, y + s * 1.25, x - s, y + s * 0.15); p.bezierCurveTo(x - s, y - s * 0.3, x - s * 0.4, y - s * 0.8, x, y - s * 1.5); }); }
function umbrella(g, x, y, r, fine) {
  flat(brown, g, x - 14, y, 28, r * 1.35, 10);
  form(wood, g, p => { p.moveTo(x + 14, y + r * 1.3); p.arc(x - 36, y + r * 1.3, 50, 0, Math.PI); p.lineTo(x - 58, y + r * 1.3); p.arc(x - 36, y + r * 1.3, 22, Math.PI, 0, true); });
  const n = fine ? 8 : 4, seg = r * 2 / n;
  for (let i = 0; i < n; i++) form([violet, sun, teal, rose][i % 4], g, p => {
    const a = x - r + seg * i, b = a + seg, top = y - r * 0.82;
    p.moveTo(x, top); p.quadraticCurveTo(a + (x - a) * 0.1, y - r * 0.7, a, y); p.quadraticCurveTo((a + b) / 2, y - seg * 0.35, b, y); p.quadraticCurveTo(b + (x - b) * 0.1, y - r * 0.7, x, top);
  });
  fill(red, g, x, y - r * 0.86, 24);
}
function wellies(g, rng, big, fine) {
  ground(grey, g, 720, 16);
  if (big) { umbrella(g, 390, 380, 320, false); fill(pale, g, 830, 800, 330, 62); welly(g, 760, 790, 160, red, sun); welly(g, 970, 800, 160, red, sun); drop(g, 830, 190, 55); drop(g, 1050, 330, 55); return; }
  cloud(g, 160, 130, 110); cloud(g, 930, 140, 140);
  umbrella(g, 380, 390, 300, fine);
  for (const [x, y, rx] of [[850, 800, 270], [220, 830, 150]]) { fill(pale, g, x, y, rx, rx * 0.19); fill(aqua, g, x, y, rx * 0.66, rx * 0.11); }
  welly(g, 770, 790, 145, red, sun); welly(g, 970, 805, 145, red, sun);
  for (const [x, y] of [[420, 90], [620, 130], [760, 330], [920, 320], [1090, 330], [720, 500], [1100, 520], [90, 480], ...(fine ? [[640, 280], [840, 450], [1000, 470], [700, 90], [1120, 90], [90, 300], [580, 470], [130, 640], [640, 610]] : [])]) drop(g, x + int(rng, -18, 18), y, fine ? 24 : 32);
  if (fine) { cloud(g, 540, 190, 75); for (const x of [770, 970]) { flat(sun, g, x - 65, 660, 109, 34, 6); flat(teal, g, x - 65, 610, 109, 34, 6); } for (const [x, y] of [[770, 655], [970, 670]]) bloom(g, x - 8, y, 34, snow, sun, 6); mushroom(g, 90, 760, 50); mushroom(g, 590, 760, 46); leaves(g, rng, [[520, 800], [1110, 750], [420, 740], [300, 750], [110, 650], [640, 720]], 40); for (const [x, y] of [[620, 840], [1090, 840]]) { line(g, p => p.arc(x, y, 30, Math.PI * 1.1, Math.PI * 1.9)); } }
}
function harvest(g, rng, big, fine) {
  flat(wood, g, 40, 730, 1120, 130, 18);
  if (!big) { for (const y of [775, 820]) line(g, p => { p.moveTo(70, y); p.lineTo(1130, y); }); form(cream, g, p => { p.moveTo(130, 730); p.lineTo(1070, 730); p.lineTo(1000, 800); p.lineTo(200, 800); }); }
  line(g, p => p.arc(600, 470, 320, Math.PI, 0)); if (!big) { line(g, p => p.arc(600, 470, 285, Math.PI, 0)); }
  if (big) { apple(g, 390, 420, 105); pumpkin(g, 620, 380, 150); apple(g, 850, 420, 105, lime); basket(g, 600, 470, 340, 290, false); return; }
  for (const d of [-1, 1]) petal(sun, g, 600 + d * 210, 500, 330, 55, d * 0.55);
  for (const d of [-1, 1]) petal(green, g, 600 + d * 240, 500, 230, 55, d * 0.95);
  pumpkin(g, 600, 350, 130);
  apple(g, 420, 410, 75); apple(g, 790, 410, 75, lime);
  for (const [x, y] of [[760, 300], [830, 300], [795, 345]]) fill(violet, g, x, y, 38);
  for (const [x, y] of [[320, 450], [500, 460], [690, 455], [870, 450]]) fill(x % 2 || x === 500 ? amber : red, g, x, y, 56, 52);
  basket(g, 600, 470, 330, 280, fine);
  pumpkin(g, 140, 680, 80, amber); apple(g, 1010, 700, 60); apple(g, 1105, 710, 52, sun);
  if (fine) {
    for (const [x, y] of [[850, 340], [760, 370], [830, 385]]) fill(violet, g, x, y, 31);
    mushroom(g, 250, 740, 54); acorn(g, 920, 780, 34); acorn(g, 280, 800, 34);
    leaves(g, rng, [[120, 150], [260, 300], [960, 250], [1100, 130], [420, 90], [800, 90], [110, 450], [1100, 430]], 55);
  } else leaves(g, rng, [[140, 180], [1060, 180], [130, 420], [1070, 420]], 70);
}
function fir(g, x, foot, s) {
  flat(brown, g, x - s * 0.12, foot - s * 0.4, s * 0.24, s * 0.4, 4);
  for (const [dy, w] of [[0.25, 1], [1, 0.8], [1.7, 0.6]]) form(forest, g, p => { p.moveTo(x, foot - s * (dy + 1.25)); p.lineTo(x + s * w, foot - s * dy); p.quadraticCurveTo(x, foot - s * (dy - 0.2), x - s * w, foot - s * dy); });
}
function fox(g, rng, big, fine) {
  if (!big) for (const [x, f, s] of [[170, 690, 140], [1050, 690, 120], ...(fine ? [[320, 660, 95], [900, 660, 90]] : [[310, 660, 95]])]) fir(g, x, f, s);
  else for (const [x, c] of [[190, orange], [1030, amber]]) { flat(brown, g, x - 25, 450, 50, 270, 8); fill(c, g, x, 340, 140, 190); }
  ground(grass, g, 690);
  // tail curled round, then haunches, chest and head
  form(orange, g, p => { p.moveTo(650, 780); p.bezierCurveTo(900, 830, 1070, 700, 1040, 420); p.bezierCurveTo(900, 480, 830, 620, 700, 640); });
  form(snow, g, p => { p.moveTo(1040, 420); p.bezierCurveTo(930, 465, 900, 520, 872, 565); p.lineTo(935, 545); p.lineTo(950, 605); p.lineTo(1000, 560); p.lineTo(1040, 590); p.quadraticCurveTo(1055, 500, 1040, 420); });
  form(orange, g, p => { p.moveTo(470, 440); p.bezierCurveTo(380, 560, 360, 700, 400, 790); p.lineTo(760, 790); p.bezierCurveTo(800, 620, 700, 480, 610, 440); });
  form(snow, g, p => { p.moveTo(470, 450); p.quadraticCurveTo(430, 600, 540, 700); p.quadraticCurveTo(650, 600, 610, 450); });
  for (const x of [470, 610]) { flat(orange, g, x - 38, 640, 76, 150, 30); flat(brown, g, x - 48, 752, 96, 48, 22); }
  for (const d of [-1, 1]) { sides(orange, g, 540 + d * 60, 210, 540 + d * 190, 80, 540 + d * 185, 310); sides(brown, g, 540 + d * 112, 205, 540 + d * 165, 145, 540 + d * 163, 260); }
  form(orange, g, p => { p.moveTo(350, 330); p.bezierCurveTo(370, 140, 710, 140, 730, 330); p.quadraticCurveTo(650, 440, 540, 490); p.quadraticCurveTo(430, 440, 350, 330); });
  form(snow, g, p => { p.moveTo(350, 330); p.quadraticCurveTo(470, 310, 540, 390); p.quadraticCurveTo(610, 310, 730, 330); p.quadraticCurveTo(650, 440, 540, 490); p.quadraticCurveTo(430, 440, 350, 330); });
  eyes(g, 540, 300, 78, 19); fill(coal, g, 540, 420, 34, 26); line(g, p => { p.moveTo(540, 446); p.lineTo(540, 456); p.moveTo(505, 452); p.quadraticCurveTo(540, 478, 575, 452); });
  if (big) { oak(red, g, 190, 800, 85, -1.2); return; }
  sunny(g, 880, 140, 62); cloud(g, 250, 120, 80);
  mushroom(g, 240, 750, 80); mushroom(g, 340, 800, 48);
  leaves(g, rng, [[120, 830], [860, 830], [1070, 790], [760, 180], [330, 340]], 50);
  if (fine) { mushroom(g, 970, 820, 46); for (const [x, y] of [[760, 835], [220, 850]]) acorn(g, x, y, 34); leaves(g, rng, [[120, 120], [560, 90], [730, 80], [980, 90], [860, 320], [290, 500], [800, 450]], 36); }
}
function wheel(g, x, y, r, fine, big) {
  fill(coal, g, x, y, r);
  if (fine) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; line(g, p => { p.moveTo(x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74); p.lineTo(x + Math.cos(a + 0.2) * r, y + Math.sin(a + 0.2) * r); }); }
  fill(sun, g, x, y, r * 0.56); if (!big) fill(grey, g, x, y, r * 0.22);
}
function bale(g, x, y, w, h, fine) {
  flat(sun, g, x, y - h, w, h, 30);
  for (const k of [0.3, 0.7]) flat(amber, g, x + w * k - 9, y - h, 18, h, 3);
  if (fine) for (let i = 0; i < 7; i++) line(g, p => { const a = x + 24 + (i * 47) % (w - 60), b = y - h + 22 + (i * 31) % (h - 44); p.moveTo(a, b); p.lineTo(a + 26, b - 5); });
}
function tractor(g, rng, big, fine) {
  if (!big) { sunny(g, 1070, 130, 62); cloud(g, 180, 140, 95); if (fine) cloud(g, 740, 110, 80); form(grass, g, p => { p.moveTo(24, 640); p.quadraticCurveTo(300, 430, 620, 600); p.quadraticCurveTo(900, 450, 1176, 600); p.lineTo(1176, 800); p.lineTo(24, 800); }); }
  ground(wood, g, 760, 14);
  if (!big) for (const y of [800, 845]) line(g, p => { p.moveTo(40, y); p.quadraticCurveTo(600, y - 20, 1160, y); });
  const bx = big ? 0 : 1;
  // trailer of hay, behind the tractor
  if (bx) { bale(g, 70, 570, 190, 120, fine); bale(g, 270, 570, 160, 120, fine); bale(g, 160, 450, 190, 120, fine); flat(teal, g, 40, 570, 430, 90, 16); flat(coal, g, 460, 620, 90, 26, 6); wheel(g, 180, 690, 90, fine); wheel(g, 350, 690, 90, fine); }
  at(g, big ? -100 : 30, big ? -40 : 30, 1, 0, () => {
    flat(brown, g, 965, 260, 40, 190, 8); flat(coal, g, 952, 240, 66, 40, 8);
    flat(red, g, 800, 430, 310, 190, 40);
    flat(red, g, 520, 240, 280, 360, 30); flat(pale, g, 550, 270, 220, 180, 18); flat(deep, g, 490, 200, 340, 56, 24);
    fill(blush, g, 660, 370, 58, 62); form(blue, g, p => { p.moveTo(595, 450); p.quadraticCurveTo(660, 390, 725, 450); });
    eyes(g, 660, 362, 20, 8); line(g, p => p.arc(660, 376, 22, 0.4, Math.PI - 0.4)); form(sun, g, p => { p.moveTo(596, 335); p.quadraticCurveTo(660, 250, 724, 335); });
    fill(sun, g, 1108, 490, 24, 34);
    if (!big) for (const x of [850, 895, 940]) flat(deep, g, x, 470, 28, 100, 10);
    form(deep, g, p => { p.arc(620, 630, 185, Math.PI, 0); p.lineTo(755, 630); p.arc(620, 630, 135, 0, Math.PI, true); });
    wheel(g, 620, 640, 160, fine, big); wheel(g, 1020, 690, 100, fine, big);
  });
  if (big) { bale(g, 40, 820, 300, 190, false); return; }
  if (fine) { for (const x of [60, 640, 1150]) for (const k of [-0.5, 0, 0.5]) petal(sun, g, x, 830, 60, 16, k); leaves(g, rng, [[420, 110], [560, 140], [900, 260]], 40); for (const [x, y] of [[520, 830], [970, 845]]) pumpkin(g, x, y, 34); }
}

// ---- back to school ----
function child(g, x, y, r, skin, hair) {
  fill(hair, g, x, y - r * 0.12, r * 1.12);
  fill(skin, g, x, y + r * 0.08, r * 0.92, r * 0.9);
  eyes(g, x, y, r * 0.34, r * 0.12); line(g, p => p.arc(x, y + r * 0.18, r * 0.36, 0.4, Math.PI - 0.4));
}
function schoolbus(g, rng, big, fine) {
  if (!big) { sunny(g, 1080, 110, 52); cloud(g, 300, 100, 80); trunk(g, 100, 180, 720, 24); fill(orange, g, 110, 180, 80, 100); if (fine) { cloud(g, 700, 90, 70); trunk(g, 1120, 320, 720, 20); fill(red, g, 1105, 290, 66, 88); fence(g, 720, 110, 30, 300, 66); } }
  ground(grey, g, 700, 8);
  if (!big) for (let x = 70; x < 1100; x += 230) flat(snow, g, x, 800, 140, 28, 8);
  flat(amber, g, 170, 210, 860, 460, 70);
  form(amber, g, p => { p.moveTo(1000, 440); p.quadraticCurveTo(1150, 440, 1150, 560); p.lineTo(1150, 670); p.lineTo(1000, 670); });
  const n = big ? 2 : 4, step = 660 / n;
  for (let i = 0; i < n; i++) {
    const x = 210 + step * i;
    flat(pale, g, x, 270, step - 34, 180, 24);
    if (!big) child(g, x + (step - 34) / 2, 385, fine ? 52 : 55, [blush, wood, sand, brown][(i + int(rng, 0, 0)) % 4], [brown, coal, orange, violet][(i + int(rng, 0, 3)) % 4]);
    else { fill(blush, g, x + 148, 370, 72); eyes(g, x + 148, 357, 25, 11); line(g, p => p.arc(x + 148, 380, 26, 0.4, Math.PI - 0.4)); }
  }
  flat(pale, g, 885, 270, 110, 360, 18); if (!big) line(g, p => { p.moveTo(940, 270); p.lineTo(940, 630); });
  flat(coal, g, 150, 500, 715, big ? 46 : 36, 8);
  if (fine) { flat(sun, g, 150, 560, 715, 30, 8); flat(red, g, 170, 580, 40, 60, 8); flat(red, g, 450, 180, 50, 34, 10); flat(red, g, 700, 180, 50, 34, 10); }
  flat(coal, g, 1090, 630, 76, 48, 12); fill(sun, g, 1118, 570, 25, 34);
  for (const x of [370, 900]) { fill(amber, g, x, 675, 130); wheel(g, x, 690, 100, false, big); }
}
function satchel(g, rng, big, fine) {
  flat(wood, g, 40, 760, 1120, 100, 18);
  // the strap and the bag
  line(g, p => p.arc(460, 280, 150, Math.PI, 0)); form(deep, g, p => { p.arc(460, 280, 165, Math.PI, 0); p.lineTo(575, 280); p.arc(460, 280, 115, 0, Math.PI, true); });
  if (!big) { for (const [x, c, tip] of [[215, sun, amber], [285, teal, blue]]) { flat(c, g, x, 160, 52, 200, 6); sides(sand, g, x, 162, x + 52, 162, x + 26, 92); sides(tip, g, x + 14, 124, x + 38, 124, x + 26, 92); } }
  flat(red, g, 170, 270, 580, 510, 130);
  form(rose, g, p => { p.moveTo(170, 400); p.quadraticCurveTo(180, 270, 300, 270); p.lineTo(620, 270); p.quadraticCurveTo(740, 270, 750, 400); p.quadraticCurveTo(460, 560, 170, 400); });
  flat(sun, g, 430, 440, 60, 90, 14);
  flat(teal, g, 280, 560, 360, 190, 40); if (!big) { flat(aqua, g, 280, 600, 360, 34, 6); fill(sun, g, 460, 690, 42); star(amber, g, 460, 690, 30); }
  if (fine) { for (const x of [190, 690]) flat(violet, g, x, 560, 46, 170, 18); for (const [x, y] of [[300, 340], [620, 340]]) bloom(g, x, y, 42, snow, sun, 6); for (let x = 240; x <= 680; x += 55) dot(g, x, 765, 6); }
  // books and an apple beside it
  const books = big ? [[blue, 0], [green, 1]] : [[blue, 0], [green, 1], [violet, 2]];
  books.forEach(([c, i]) => { const h = big ? 100 : 74, y = 760 - h * (i + 1), x = 810 + (i % 2) * 26; flat(c, g, x, y, 310 - i * 20, h, 12); flat(snow, g, x + 30, y + h * 0.24, 280 - i * 20, h * 0.52, 6); if (fine) line(g, p => { p.moveTo(x + 40, y + h * 0.5); p.lineTo(x + 290 - i * 20, y + h * 0.5); }); });
  apple(g, 955, big ? 465 : 445, big ? 92 : 78);
  if (!big) { petal(green, g, 965, 355, 70, 28, 1.1); leaves(g, rng, [[100, 120], [760, 150], [1090, 130], [860, 270]], fine ? 48 : 62); if (fine) { leaves(g, rng, [[640, 100], [100, 500], [1100, 340], [900, 90]], 40); flat(amber, g, 800, 790, 200, 44, 8); for (let x = 830; x < 990; x += 28) line(g, p => { p.moveTo(x, 790); p.lineTo(x, 808); }); acorn(g, 100, 800, 34); } }
}

// ---- Mid-Autumn ----
function rabbit(g, x, y, s) {
  fill(snow, g, x, y + s * 0.95, s * 0.95, s * 0.85);
  for (const d of [-1, 1]) { fill(snow, g, x + d * s * 0.32, y - s * 0.95, s * 0.24, s * 0.72, d * 0.18); fill(blush, g, x + d * s * 0.32, y - s * 0.95, s * 0.11, s * 0.5, d * 0.18); }
  fill(snow, g, x, y, s * 0.78, s * 0.66);
  eyes(g, x, y - s * 0.1, s * 0.3, s * 0.09); fill(rose, g, x, y + s * 0.12, s * 0.12, s * 0.09);
  line(g, p => { p.moveTo(x - s * 0.22, y + s * 0.3); p.quadraticCurveTo(x, y + s * 0.42, x, y + s * 0.2); p.quadraticCurveTo(x, y + s * 0.42, x + s * 0.22, y + s * 0.3); });
  for (const d of [-1, 1]) fill(snow, g, x + d * s * 0.55, y + s * 1.68, s * 0.46, s * 0.2);
}
function mooncake(g, x, y, r, fine) {
  form(wood, g, p => { p.moveTo(x - r, y); p.lineTo(x - r, y + r * 0.4); p.quadraticCurveTo(x, y + r * 1.15, x + r, y + r * 0.4); p.lineTo(x + r, y); });
  form(amber, g, p => { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, b = (i + 1) / 10 * Math.PI * 2, m = (a + b) / 2; if (!i) p.moveTo(x + r, y); p.quadraticCurveTo(x + Math.cos(m) * r * 1.2, y + Math.sin(m) * r * 0.66, x + Math.cos(b) * r, y + Math.sin(b) * r * 0.55); } });
  fill(sand, g, x, y, r * 0.6, r * 0.33);
  if (fine) for (let k = 0; k < 4; k++) petal(amber, g, x, y, r * 0.3, r * 0.16, k * Math.PI / 2 + Math.PI / 4);
}
function moonrabbit(g, rng, big, fine) {
  fill(sun, g, 600, 380, big ? 350 : 330);
  if (!big) for (const [x, y, r] of [[470, 190, 55], [780, 280, 40], [430, 390, 34], ...(fine ? [[710, 130, 30], [830, 430, 46]] : [])]) fill(cream, g, x, y, r);
  ground(forest, g, 740, 34);
  rabbit(g, 600, 500, big ? 180 : 160);
  if (big) { cloud(g, 180, 560, 130); cloud(g, 1030, 220, 130); return; }
  cloud(g, 180, 200, 110); cloud(g, 1010, 540, 110);
  mooncake(g, 270, 750, 100, fine); mooncake(g, 930, 750, 100, fine);
  for (const [x, y, r] of [[120, 80, 42], [1090, 110, 48], [120, 400, 34], [1100, 360, 30]]) star(sun, g, x + int(rng, -15, 15), y, r);
  if (fine) { for (const [x, y] of [[90, 750], [1110, 750], [420, 830], [790, 830]]) bloom(g, x, y, 38, amber, sun, 6); for (const [x, y] of [[290, 100], [920, 70], [250, 330], [960, 290]]) star(sun, g, x, y, 28); mooncake(g, 600, 835, 40, false); cloud(g, 180, 620, 80); }
}
function lanternfest(g, rng, big, fine) {
  if (!big) { fill(sun, g, 600, 190, 140); cloud(g, 500, 260, 80); }
  else fill(sun, g, 600, 220, 160);
  redLantern(g, 170, big ? 90 : 80, big ? 140 : 110, fine); redLantern(g, 1030, big ? 90 : 80, big ? 140 : 110, fine);
  if (!big) { redLantern(g, 370, 200, 80, fine); redLantern(g, 830, 200, 80, fine); }
  flat(wood, g, 50, 750, 1100, 110, 20);
  if (big) { fill(aqua, g, 600, 700, 430, 90); for (const x of [380, 820]) mooncake(g, x, 650, 170, false); return; }
  fill(aqua, g, 420, 720, 330, 80);
  mooncake(g, 280, 670, 105, fine); mooncake(g, 540, 670, 105, fine); mooncake(g, 410, 610, 105, fine);
  // a teapot and two cups
  line(g, p => p.arc(975, 640, 80, -1.4, 1.4)); line(g, p => p.arc(975, 640, 55, -1.4, 1.4));
  sides(teal, g, 790, 680, 710, 560, 740, 545, 830, 620);
  fill(teal, g, 880, 660, 125, 100); flat(aqua, g, 820, 540, 120, 36, 16); fill(rose, g, 880, 528, 24);
  bloom(g, 880, 665, 52, snow, sun, 5);
  for (const x of [700, 1085]) { form(teal, g, p => { p.moveTo(x - 48, 750); p.lineTo(x + 48, 750); p.quadraticCurveTo(x + 40, 820, x, 820); p.quadraticCurveTo(x - 40, 820, x - 48, 750); }); fill(sand, g, x, 752, 48, 13); }
  if (fine) { for (let x = 100; x <= 620; x += 104) bloom(g, x, 822, 28, amber, sun, 6); for (const [x, y] of [[330, 80], [870, 80], [110, 520], [1100, 520]]) star(sun, g, x, y, 30); for (const [x, y] of [[560, 450], [650, 500], [230, 480], [990, 440]]) bloom(g, x, y, 34, pink, sun, 5, rng()); }
}

// ---- a windy day, geese and toadstools ----
function kite(g, x, y, w, h, turn, big, fine) {
  at(g, x, y, 1, turn, () => {
    const rings = big ? [1, 0.55] : fine ? [1, 0.76, 0.52, 0.28] : [1, 0.66, 0.34];
    rings.forEach((k, i) => sides([red, sun, teal, violet][i], g, 0, -h * k, w * k, 0, 0, h * k, -w * k, 0));
  });
}
function windy(g, rng, big, fine) {
  sunny(g, 110, 110, big ? 66 : 52);
  if (!big) { cloud(g, 390, 130, 85); cloud(g, 1050, 500, 80); }
  ground(grass, g, 690, 34);
  line(g, p => { p.moveTo(780, 470); p.bezierCurveTo(700, 640, 520, 560, 470, 780); });
  flat(wood, g, 452, 752, 36, 76, 10);
  if (!big) for (const [i, [x, y]] of [[742, 535], [650, 590], [520, 618], [405, 690]].entries()) for (const d of [-1, 1]) sides([rose, amber, teal, violet][i], g, x, y, x + d * 52, y - 30 + d * 6, x + d * 52, y + 30 + d * 6);
  kite(g, 790, 270, 190, 240, 0.22, big, fine);
  pumpkin(g, 190, 730, big ? 135 : 100);
  if (big) { leaves(g, rng, [[420, 420], [900, 730]], 105); return; }
  pumpkin(g, 330, 790, 55, amber);
  for (const x of [720, 880, 1040]) mushroom(g, x, 790, x === 880 ? 70 : 52);
  leaves(g, rng, [[170, 370], [380, 320], [500, 480], [1090, 180], [1080, 360], [560, 120]], 52);
  if (fine) leaves(g, rng, [[260, 500], [100, 560], [920, 600], [590, 800], [460, 850], [1110, 730], [300, 220], [590, 280]], 38);
}
function goose(g, x, y, s, flying, fine) {
  sides(coal, g, x - s * 0.8, y - s * 0.15, x - s * 1.55, y - s * 0.45, x - s * 0.85, y + s * 0.3);
  if (flying) petal(wood, g, x - s * 0.1, y - s * 0.2, s * 1.5, s * 0.36, -0.7);
  form(coal, g, p => { p.moveTo(x + s * 0.35, y - s * 0.3); p.quadraticCurveTo(x + s * 0.95, y - s * 0.55, x + s * 0.95, y - s * 1.2); p.lineTo(x + s * 1.35, y - s * 1.2); p.quadraticCurveTo(x + s * 1.45, y - s * 0.2, x + s * 0.75, y + s * 0.3); });
  sides(orange, g, x + s * 1.4, y - s * 1.45, x + s * 1.95, y - s * 1.22, x + s * 1.4, y - s * 1.08);
  fill(coal, g, x + s * 1.2, y - s * 1.28, s * 0.36, s * 0.3);
  fill(snow, g, x + s * 1.16, y - s * 1.2, s * 0.17, s * 0.17);
  dot(g, x + s * 1.3, y - s * 1.36, s * 0.07);
  fill(sand, g, x, y, s, s * 0.58);
  form(wood, g, p => { p.moveTo(x + s * 0.45, y - s * 0.2); p.quadraticCurveTo(x - s * 0.1, y + s * 0.6, x - s * 1.1, y - s * 0.15); p.quadraticCurveTo(x - s * 0.3, y - s * 0.45, x + s * 0.45, y - s * 0.2); });
  if (fine) for (const k of [-0.45, -0.1]) line(g, p => p.arc(x + s * k, y - s * 0.05, s * 0.22, 0.2, 2.2));
}
function geese(g, rng, big, fine) {
  sunny(g, 1070, 110, big ? 70 : 55);
  if (!big) cloud(g, 130, 120, 80);
  ground(grass, g, 560, 40);
  fill(aqua, g, 600, 730, 540, 135);
  if (big) { goose(g, 380, 270, 125, true, false); goose(g, 610, 690, 150, false, false); return; }
  goose(g, 280, 300, 90, true, fine); goose(g, 560, 180, 80, true, fine); goose(g, 800, 350, 72, true, fine);
  for (const [x, y, r] of [[320, 770, 130], [760, 800, 160]]) line(g, p => p.ellipse(x, y, r, r * 0.18, 0, 0, Math.PI));
  goose(g, 400, 700, 105, false, fine); goose(g, 790, 720, 85, false, fine);
  for (const x of fine ? [70, 130, 1060, 1130] : [90, 1100]) { flat(green, g, x - 9, 560, 18, 250, 6); flat(brown, g, x - 24, 540, 48, 120, 24); petal(forest, g, x, 810, 190, 32, x < 600 ? 0.5 : -0.5); }
  leaves(g, rng, [[420, 450], [960, 190], [1090, 420]], 46);
  if (fine) { leaves(g, rng, [[110, 390], [640, 470], [900, 520], [360, 90], [850, 90], [600, 840]], 38); for (const x of [240, 960]) { fill(lime, g, x, 830, 70, 24); bloom(g, x, 818, 30, pink, sun, 6); } }
}
function cap(g, x, y, w, foot, colour, big, fine) {
  form(cream, g, p => { p.moveTo(x - w * 0.34, y); p.quadraticCurveTo(x - w * 0.56, foot, x - w * 0.34, foot); p.lineTo(x + w * 0.34, foot); p.quadraticCurveTo(x + w * 0.56, foot, x + w * 0.34, y); });
  form(colour, g, p => { p.moveTo(x - w, y); p.bezierCurveTo(x - w * 0.85, y - w * 1.15, x + w * 0.85, y - w * 1.15, x + w, y); p.quadraticCurveTo(x, y + w * 0.22, x - w, y); });
  const spots = fine ? [[-0.6, -0.22], [-0.25, -0.6], [0.3, -0.62], [0.62, -0.24], [0, -0.28], [-0.3, -0.12], [0.32, -0.13]] : [[-0.52, -0.24], [0, -0.55], [0.52, -0.24]];
  for (const [dx, dy] of spots) fill(snow, g, x + dx * w, y + dy * w, w * (fine ? 0.09 : 0.14));
}
function toadstools(g, rng, big, fine) {
  if (!big) { sunny(g, 1080, 110, 52); cloud(g, 150, 120, 75); }
  ground(grass, g, 700, 24);
  cap(g, 430, 420, 300, 770, red, big, fine);
  cap(g, 900, 560, 190, 780, orange, big, fine);
  if (!big) { // a little door and window in the big one
    form(wood, g, p => { p.moveTo(375, 770); p.lineTo(375, 640); p.arc(430, 640, 55, Math.PI, 0); p.lineTo(485, 770); }); dot(g, 462, 690, 10);
    fill(sun, g, 430, 510, 42);
  }
  // a snail
  form(sand, g, p => { p.moveTo(600, 850); p.quadraticCurveTo(640, 790, 700, 800); p.lineTo(860, 800); p.quadraticCurveTo(850, 720, 900, 725); p.quadraticCurveTo(940, 740, 920, 810); p.quadraticCurveTo(900, 850, 840, 850); });
  for (const [k, c] of [[105, violet], [68, lilac], [34, violet]]) fill(c, g, 750 + (105 - k) * 0.12, 745, k);
  line(g, p => { p.moveTo(890, 732); p.lineTo(880, 670); p.moveTo(910, 735); p.lineTo(935, 675); });
  for (const [x, y] of [[880, 665], [938, 670]]) fill(sand, g, x, y, 18);
  dot(g, 900, 765, 9);
  if (big) return;
  for (const [x, s] of [[110, 80], [200, 52], [1100, 66]]) mushroom(g, x, 800, s);
  leaves(g, rng, [[110, 330], [760, 200], [1080, 330], [330, 850], [1040, 850]], 48);
  if (fine) { leaves(g, rng, [[130, 500], [700, 380], [920, 280], [160, 860], [520, 860], [620, 100], [330, 90], [880, 90]], 36); for (const [x, y] of [[250, 620], [630, 640], [1100, 560]]) bloom(g, x, y, 32, pink, sun, 6); }
}

// ---- Thanksgiving ----
function pie(g, x, y, w, fine) {
  form(grey, g, p => { p.moveTo(x - w, y); p.lineTo(x + w, y); p.lineTo(x + w * 0.72, y + w * 0.34); p.lineTo(x - w * 0.72, y + w * 0.34); });
  form(wood, g, p => { p.moveTo(x - w * 1.04, y); p.bezierCurveTo(x - w * 0.8, y - w * 0.72, x + w * 0.8, y - w * 0.72, x + w * 1.04, y); });
  if (fine) for (const [a, b] of [[-0.55, -0.1], [-0.15, 0.3], [0.25, 0.7]]) for (const d of [-1, 1]) line(g, p => { p.moveTo(x + d * w * a, y - w * 0.04); p.quadraticCurveTo(x + d * w * (a + b) / 2, y - w * 0.5, x + d * w * b * 0.7, y - w * 0.46); });
  else for (const k of [-0.4, 0, 0.4]) petal(amber, g, x + k * w, y - w * 0.14, w * 0.3, w * 0.09, k * 0.8);
  for (let i = 0; i < 9; i++) fill(amber, g, x - w * 0.96 + i * w * 0.24, y, w * 0.14, w * 0.1);
}
function thanksfeast(g, rng, big, fine) {
  flat(wood, g, 40, 700, 1120, 70, 18); flat(brown, g, 90, 770, 70, 90, 8); flat(brown, g, 1040, 770, 70, 90, 8);
  // the horn of plenty, its mouth facing right
  form(amber, g, p => { p.moveTo(90, 250); p.bezierCurveTo(80, 520, 220, 700, 500, 700); p.lineTo(520, 330); p.bezierCurveTo(340, 340, 260, 430, 220, 400); p.bezierCurveTo(170, 370, 230, 260, 90, 250); });
  if (!big) for (const k of fine ? [0.15, 0.32, 0.5, 0.68, 0.84] : [0.3, 0.65]) line(g, p => { p.moveTo(130 + 340 * k, 350 + 130 * (1 - k) * (1 - k) - 20 * k); p.quadraticCurveTo(100 + 330 * k, 520, 110 + 390 * k, 540 + 160 * Math.sin(k * 1.5)); });
  fill(brown, g, 520, 515, 75, 195);
  if (big) { apple(g, 590, 420, 90); pumpkin(g, 600, 590, 105); pie(g, 910, 600, 190, false); return; }
  petal(green, g, 560, 420, 190, 55, 0.5); apple(g, 570, 400, 70); apple(g, 650, 480, 62, lime);
  for (const [x, y] of [[650, 380], [700, 410], [670, 440]]) fill(violet, g, x, y, 34);
  pumpkin(g, 560, 610, 90); apple(g, 680, 640, 55, sun);
  pie(g, 915, 610, 190, fine);
  if (fine) { for (const [x, y] of [[720, 460], [700, 500], [750, 430]]) fill(violet, g, x, y, 28); acorn(g, 420, 750, 34); acorn(g, 520, 760, 34); }
  for (const x of [850, 980]) line(g, p => { p.moveTo(x, 410); p.bezierCurveTo(x - 40, 360, x + 40, 330, x, 270); });
  leaves(g, rng, [[280, 140], [520, 180], [760, 130], [1040, 180]], 70);
  if (fine) leaves(g, rng, [[110, 110], [400, 90], [650, 90], [900, 90], [1120, 350], [220, 820], [800, 830], [960, 830]], 42);
}
function turkey(g, rng, big, fine) {
  if (!big) { sunny(g, 90, 100, 48); cloud(g, 1090, 100, 70); }
  ground(grass, g, 720);
  const n = big ? 5 : fine ? 11 : 9, spread = 1.75;
  for (let i = 0; i < n; i++) {
    const a = -spread + i * spread * 2 / (n - 1), c = [red, orange, amber, sun, teal, violet][(i + int(rng, 0, 0)) % 6];
    petal(c, g, 600, 560, 450, big ? 145 : fine ? 76 : 92, a);
    if (!big) petal([sun, amber, red][i % 3], g, 600 + Math.sin(a) * 200, 560 - Math.cos(a) * 200, 190, fine ? 40 : 48, a);
    if (fine) fill(snow, g, 600 + Math.sin(a) * 405, 560 - Math.cos(a) * 405, 18);
  }
  for (const d of [-1, 1]) { flat(amber, g, 600 + d * 70 - 14, 720, 28, 80, 8); for (const k of [-0.9, 0, 0.9]) petal(amber, g, 600 + d * 70, 788, 60, 18, Math.PI + k); }
  fill(brown, g, 600, 610, 200, 165);
  for (const d of [-1, 1]) { petal(wood, g, 600 + d * 130, 540, 210, 80, d * 2.7); if (fine) petal(brown, g, 600 + d * 138, 572, 130, 40, d * 2.7); }
  fill(brown, g, 600, 420, 105, 110);
  for (const d of [-1, 1]) { fill(snow, g, 600 + d * 40, 385, 30, 36); dot(g, 600 + d * 36, 390, 14); }
  form(red, g, p => { p.moveTo(625, 440); p.bezierCurveTo(690, 470, 670, 550, 640, 545); p.bezierCurveTo(605, 540, 625, 500, 600, 470); });
  sides(sun, g, 560, 430, 640, 430, 600, 490);
  if (big) return;
  pumpkin(g, 150, 760, 82); pumpkin(g, 1050, 760, 82, amber);
  if (fine) { pumpkin(g, 265, 800, 45, amber); for (const [x, y] of [[860, 800], [920, 830], [360, 830]]) acorn(g, x, y, 34); leaves(g, rng, [[90, 640], [1110, 640], [480, 840], [730, 840]], 40); }
}

// ---- Halloween ----
function cat(g, x, y, s, colour, fine) {
  form(colour, g, p => { p.moveTo(x + s * 0.7, y + s * 2.3); p.bezierCurveTo(x + s * 2.2, y + s * 2.4, x + s * 1.9, y + s * 0.6, x + s * 1.45, y + s * 0.7); p.bezierCurveTo(x + s * 1.2, y + s * 0.9, x + s * 1.9, y + s * 1.8, x + s * 0.7, y + s * 1.75); });
  fill(colour, g, x, y + s * 1.5, s, s * 1.05);
  for (const d of [-1, 1]) flat(colour, g, x + d * s * 0.36 - s * 0.24, y + s * 1.7, s * 0.48, s * 0.88, s * 0.22);
  for (const d of [-1, 1]) { sides(colour, g, x + d * s * 0.22, y - s * 0.68, x + d * s * 0.95, y - s * 1.22, x + d * s * 0.98, y - s * 0.1); sides(blush, g, x + d * s * 0.48, y - s * 0.68, x + d * s * 0.84, y - s * 0.94, x + d * s * 0.85, y - s * 0.42); }
  fill(colour, g, x, y, s, s * 0.85);
  for (const d of [-1, 1]) { fill(lime, g, x + d * s * 0.4, y - s * 0.12, s * 0.22, s * 0.25); dot(g, x + d * s * 0.4, y - s * 0.12, s * 0.12); }
  fill(cream, g, x, y + s * 0.38, s * 0.42, s * 0.3); fill(rose, g, x, y + s * 0.24, s * 0.14, s * 0.1);
  line(g, p => { p.moveTo(x - s * 0.2, y + s * 0.46); p.quadraticCurveTo(x, y + s * 0.6, x, y + s * 0.34); p.quadraticCurveTo(x, y + s * 0.6, x + s * 0.2, y + s * 0.46); });
  for (const d of [-1, 1]) for (const k of fine ? [0.18, 0.36] : [0.3]) line(g, p => { p.moveTo(x + d * s * 0.55, y + s * k); p.lineTo(x + d * s * 1.25, y + s * (k * 1.5 - 0.15)); });
}
function bat(g, x, y, s) {
  for (const d of [-1, 1]) form(violet, g, p => { p.moveTo(x, y - s * 0.2); p.quadraticCurveTo(x + d * s, y - s, x + d * s * 1.8, y - s * 0.4); p.quadraticCurveTo(x + d * s * 1.4, y - s * 0.2, x + d * s * 1.3, y + s * 0.3); p.quadraticCurveTo(x + d * s * 0.9, y, x + d * s * 0.7, y + s * 0.45); p.quadraticCurveTo(x + d * s * 0.4, y + s * 0.2, x, y + s * 0.4); });
  for (const d of [-1, 1]) sides(coal, g, x + d * s * 0.1, y - s * 0.4, x + d * s * 0.45, y - s * 0.95, x + d * s * 0.5, y - s * 0.2);
  fill(coal, g, x, y, s * 0.56); for (const d of [-1, 1]) fill(snow, g, x + d * s * 0.22, y - s * 0.08, s * 0.18); eyes(g, x, y - s * 0.08, s * 0.22, s * 0.09); line(g, p => p.arc(x, y + s * 0.1, s * 0.22, 0.4, Math.PI - 0.4));
}
function moggy(g, rng, big, fine) {
  fill(sun, g, 980, 190, big ? 140 : 120);
  if (!big) { fence(g, 700, 230, 30, 1170, fine ? 80 : 120); }
  ground(violet, g, 690, 16);
  cat(g, 540, 330, big ? 180 : 170, coal, fine);
  pumpkin(g, 210, 680, big ? 165 : 150, orange, true); pumpkin(g, 955, 700, big ? 140 : 125, amber, true);
  if (big) { bat(g, 185, 150, 75); return; }
  pumpkin(g, 370, 800, 66, sun); pumpkin(g, 790, 810, 62, orange);
  bat(g, 210, 180, 72); bat(g, 800, 370, 46);
  for (const [x, y, r] of [[380, 110, 40], [790, 100, 46], [110, 370, 34], [1110, 390, 34]]) star(sun, g, x + int(rng, -15, 15), y, r);
  if (fine) { bat(g, 1090, 80, 34); pumpkin(g, 90, 820, 40, amber); pumpkin(g, 1110, 830, 40); leaves(g, rng, [[500, 840], [640, 835], [900, 845], [250, 840]], 38); for (const [x, y] of [[90, 110], [610, 80], [290, 320], [860, 480]]) star(sun, g, x, y, 28); }
}
function sweet(g, x, y, s, turn, a, b) {
  at(g, x, y, 1, turn, () => { for (const d of [-1, 1]) sides(b, g, d * s * 0.7, 0, d * s * 1.7, -s * 0.65, d * s * 1.55, 0, d * s * 1.7, s * 0.65); fill(a, g, 0, 0, s, s * 0.75); line(g, p => { p.moveTo(-s * 0.3, -s * 0.7); p.quadraticCurveTo(s * 0.1, 0, -s * 0.3, s * 0.7); p.moveTo(s * 0.35, -s * 0.66); p.quadraticCurveTo(s * 0.75, 0, s * 0.35, s * 0.66); }); });
}
function lolly(g, x, y, r, turn, a, b) {
  at(g, x, y, 1, turn, () => { flat(sand, g, -r * 0.12, 0, r * 0.24, r * 3, 6); fill(a, g, 0, 0, r); fill(b, g, 0, 0, r * 0.66); fill(a, g, 0, 0, r * 0.32); });
}
function sweetbucket(g, rng, big, fine) {
  ground(violet, g, 760, 14);
  line(g, p => p.arc(600, 440, 300, Math.PI, 0)); if (!big) line(g, p => p.arc(600, 440, 266, Math.PI, 0));
  lolly(g, 420, 250, 90, -0.3, rose, snow); lolly(g, 780, 250, 90, 0.3, teal, sun);
  if (!big) { lolly(g, 600, 200, 80, 0, violet, pink); sweet(g, 330, 390, 58, -0.6, teal, aqua); sweet(g, 880, 390, 58, 0.6, red, rose); }
  if (big) { fill(red, g, 500, 420, 100, 80); fill(violet, g, 710, 420, 100, 80); } else { sweet(g, 500, 390, 68, -0.2, red, amber); sweet(g, 705, 385, 68, 0.3, violet, lilac); }
  form(orange, g, p => { p.moveTo(280, 440); p.lineTo(920, 440); p.bezierCurveTo(940, 650, 860, 820, 760, 820); p.lineTo(440, 820); p.bezierCurveTo(340, 820, 260, 650, 280, 440); });
  if (!big) for (const d of [-1, 1]) line(g, p => { p.moveTo(600 + d * 210, 470); p.quadraticCurveTo(600 + d * 290, 640, 600 + d * 180, 815); });
  flat(amber, g, 255, 420, 690, 54, 26);
  for (const d of [-1, 1]) sides(sun, g, 600 + d * 150, 530, 600 + d * 90, 620, 600 + d * 210, 620);
  form(sun, g, p => { p.moveTo(440, 670); p.quadraticCurveTo(600, 710, 760, 670); p.quadraticCurveTo(720, 790, 600, 790); p.quadraticCurveTo(480, 790, 440, 670); });
  if (big) return;
  sweet(g, 150, 780, 60, 0.4, rose, sun); sweet(g, 1050, 790, 60, -0.4, teal, lime); lolly(g, 110, 520, 66, -0.25, amber, red);
  pumpkin(g, 1060, 620, 85, amber, true);
  bat(g, 170, 180, 64); bat(g, 1030, 190, 64);
  if (fine) { sweet(g, 250, 845, 34, -0.3, violet, pink); sweet(g, 930, 850, 34, 0.2, amber, orange); for (const [x, y] of [[330, 100], [870, 100], [100, 330], [1100, 380], [600, 70], [170, 640]]) star(sun, g, x + int(rng, -10, 10), y, 32); sweet(g, 180, 420, 34, 0.8, lime, green); sweet(g, 1040, 420, 34, -0.8, blue, pale); }
}
function witchhouse(g, rng, big, fine) {
  fill(sun, g, big ? 1030 : 1040, 160, big ? 110 : 95);
  if (!big) { bat(g, 190, 170, 60); bat(g, 1080, 310, 45); for (const [x, y, r] of [[80, 330, 32], [330, 90, 40], [1110, 380, 30]]) star(sun, g, x, y, r); }
  ground(forest, g, 730, 26);
  flat(brown, g, 735, 190, 80, 190, 6);
  flat(lilac, g, 350, 420, 500, 340, 10);
  // the roof is a great soft hat, its tip flopping over
  form(violet, g, p => { p.moveTo(290, 450); p.quadraticCurveTo(470, 370, 510, 180); p.quadraticCurveTo(560, 40, 720, 90); p.quadraticCurveTo(810, 130, 800, 230); p.quadraticCurveTo(730, 150, 660, 180); p.quadraticCurveTo(730, 370, 910, 450); });
  form(orange, g, p => { p.moveTo(453, 325); p.quadraticCurveTo(590, 355, 738, 322); p.quadraticCurveTo(755, 350, 778, 372); p.quadraticCurveTo(590, 420, 420, 378); });
  if (!big) flat(sun, g, 560, 340, 70, 56, 8);
  fill(violet, g, 600, 450, 345, 36);
  form(wood, g, p => { p.moveTo(535, 760); p.lineTo(535, 610); p.arc(600, 610, 65, Math.PI, 0); p.lineTo(665, 760); });
  dot(g, 640, 660, 10);
  for (const x of [445, 755]) { fill(sun, g, x, 580, 62); if (!big) line(g, p => { p.moveTo(x - 62, 580); p.lineTo(x + 62, 580); p.moveTo(x, 518); p.lineTo(x, 642); }); }
  pumpkin(g, 210, 730, big ? 140 : 115, orange, true); pumpkin(g, 990, 735, big ? 130 : 105, amber, true);
  if (big) return;
  for (const [x, y, r] of [[800, 140, 36], [850, 70, 28]]) if (!fine) fill(grey, g, x, y, r);
  if (fine) for (const [x, y, r] of [[800, 150, 28], [842, 100, 36], [905, 60, 30]]) fill(grey, g, x, y, r, r * 0.8);
  sides(sand, g, 550, 760, 650, 760, 790, 870, 450, 870);
  pumpkin(g, 340, 800, 55, sun); cat(g, 860, 690, 50, coal, false);
  if (fine) { for (const d of [-1, 1]) line(g, p => { p.moveTo(600 + d * 30, 795); p.lineTo(600 + d * 90, 835); }); for (const [x, y] of [[100, 820], [1100, 830]]) mushroom(g, x, y, 46); pumpkin(g, 440, 835, 36); pumpkin(g, 750, 835, 36, amber); for (let x = 385; x <= 815; x += 86) star(sun, g, x, 494, 18); for (const [x, y] of [[190, 330], [290, 250], [940, 320], [180, 500], [1040, 520]]) star(sun, g, x, y, 28); }
}

export const AUTUMN = [
  page('squirrel', 'Squirrel and Acorns', 'A squirrel found an acorn!', ['animals', 'seasons', 'nature'], sky, squirrel, { when: ['autumn'] }),
  page('apples', 'Apple Picking', 'Time to pick apples!', ['seasons', 'food', 'nature'], sky, apples, { when: ['autumn'] }),
  page('scarecrow', 'Scarecrow', 'A friendly scarecrow.', ['seasons', 'nature'], sky, scarecrow, { when: ['autumn'] }),
  page('leafpile', 'Leaf Pile', 'Who is in the leaves?', ['animals', 'seasons', 'nature'], sky, leafpile, { when: ['autumn'] }),
  page('owltree', 'Owl in a Tree', 'Twit twoo, says the owl.', ['birds', 'seasons', 'nature'], dusk, owltree, { when: ['autumn'] }),
  page('wellies', 'Wellies and Rain', 'Splish, splash, puddles!', ['seasons'], sky, wellies, { when: ['autumn'] }),
  page('harvest', 'Harvest Basket', 'A basket full of harvest.', ['seasons', 'food'], cream, harvest, { when: ['autumn'] }),
  page('fox', 'Fox in the Woods', 'A fox in the woods.', ['animals', 'seasons', 'nature'], sky, fox, { when: ['autumn'] }),
  page('tractor', 'Tractor and Hay', 'Chug chug goes the tractor.', ['vehicles', 'seasons'], sky, tractor, { when: ['autumn'] }),
  page('windykite', 'Windy Day', 'Up goes the kite!', ['seasons', 'nature'], sky, windy, { when: ['autumn'] }),
  page('geese', 'Geese on the Pond', 'Honk honk, say the geese.', ['birds', 'seasons', 'nature'], sky, geese, { when: ['autumn'] }),
  page('toadstools', 'Toadstools and Snail', 'A snail by the toadstools.', ['seasons', 'nature', 'animals'], sky, toadstools, { when: ['autumn'] }),
  page('schoolbus', 'School Bus', 'All aboard the school bus!', ['festivals', 'vehicles'], sky, schoolbus, { when: ['school'] }),
  page('satchel', 'School Bag', 'Ready for school!', ['festivals'], cream, satchel, { when: ['school'] }),
  page('moonrabbit', 'Moon Rabbit', 'A rabbit and a big round moon.', ['festivals', 'animals'], dusk, moonrabbit, { when: ['midautumn'] }),
  page('mooncakes', 'Mooncakes', 'Lanterns and mooncakes.', ['festivals', 'food'], dusk, lanternfest, { when: ['midautumn'] }),
  page('thanksfeast', 'Thanksgiving Pie', 'A pie and a horn of plenty.', ['festivals', 'food'], cream, thanksfeast, { when: ['thanksgiving'] }),
  page('turkey', 'Proud Turkey', 'Gobble gobble!', ['festivals', 'birds'], sky, turkey, { when: ['thanksgiving'] }),
  page('pumpkincat', 'Cat and Pumpkins', 'A kind cat and happy pumpkins.', ['festivals', 'animals'], dusk, moggy, { when: ['halloween'], spooky: true }),
  page('sweetbucket', 'Sweet Bucket', 'A bucket full of sweets!', ['festivals', 'food'], dusk, sweetbucket, { when: ['halloween'], spooky: true }),
  page('hathouse', 'Witch Hat House', 'A cosy little hat house.', ['festivals'], dusk, witchhouse, { when: ['halloween'], spooky: true }),
];
