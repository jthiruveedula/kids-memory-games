// Bikes: pedal bikes, scooters and motorbikes, seen from the side and facing right.
// Each drivable page says where its wheels are, so that they can turn.
import { int } from '../../js/engine/random.js';
import { TAU, W, at, dot, layer, line } from './pen.js';
import { page, fill, flat, sides, form, smile, star, leaf, ground, cloud, sunny, pine } from './season.js';

const sun = '#ffd646', amber = '#ffb52e', orange = '#ff9a2e', red = '#ee5a50', deep = '#c93a46';
const blue = '#5c97e8', navy = '#5a78c8', pale = '#c5e9ff', teal = '#46b7a6', violet = '#9668d2';
const grass = '#a6da78', green = '#5fbc68', forest = '#3f9a58';
const brown = '#b57c4e', wood = '#d69d62', sand = '#f4dba0', cream = '#fdf0d5', snow = '#fdfdf8', grey = '#cfd8e8';
const coal = '#6d6f86', sky = '#d9efff';
const PAINT = [red, blue, green, orange, violet, teal];
const paint = rng => PAINT[int(rng, 0, PAINT.length - 1)];

// ---- shared shapes ----
// A rounded bar from one point to another: a frame tube, a fork, an exhaust.
export function tube(colour, g, x1, y1, x2, y2, w) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  form(colour, g, p => { p.arc(x1, y1, w / 2, a + TAU / 4, a - TAU / 4); p.arc(x2, y2, w / 2, a - TAU / 4, a + TAU / 4); });
}
// A tyre, a rim, spokes and a hub. Dirt tyres have knobs all round.
function wheel(g, x, y, r, big, fine, hub = sun, knobs = false) {
  layer(g, 'wheel');
  if (knobs) for (let i = 0, n = big ? 12 : 16; i < n; i++) at(g, x, y, 1, i / n * TAU, () => flat(coal, g, -r * 0.1, -r * 1.08, r * 0.2, r * 0.18, 5));
  fill(coal, g, x, y, r);
  const inner = r * (knobs ? 0.66 : big ? 0.68 : 0.72);
  if (!big) fill(grey, g, x, y, r * (knobs ? 0.76 : 0.85));
  fill(snow, g, x, y, inner);
  if (!big) for (let i = 0, n = fine ? 12 : 8; i < n; i++) { const a = i / n * TAU + 0.2; line(g, p => { p.moveTo(x, y); p.lineTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner); }); }
  fill(hub, g, x, y, r * (big ? 0.26 : 0.17));
  if (fine) fill(grey, g, x, y, r * 0.07);
  layer(g);
}
export const guard = (colour, g, x, y, r, from, to, w = 0.14) => form(colour, g, p => { p.arc(x, y, r * (1.08 + w), from * TAU, to * TAU); p.arc(x, y, r * 1.08, to * TAU, from * TAU, true); });
export function lamp(g, x, y, r) { fill(grey, g, x, y, r); fill(sun, g, x + r * 0.3, y, r * 0.55, r * 0.72); }
export function saddle(colour, g, x, y, s) {
  form(colour, g, p => { p.moveTo(x - s, y - s * 0.2); p.quadraticCurveTo(x - s * 0.9, y - s * 0.55, x - s * 0.2, y - s * 0.3); p.lineTo(x + s, y - s * 0.12); p.quadraticCurveTo(x + s * 1.1, y + s * 0.18, x + s * 0.6, y + s * 0.14); p.quadraticCurveTo(x, y + s * 0.42, x - s * 0.8, y + s * 0.28); });
}
export function pedals(g, x, y, big, fine) {
  fill(grey, g, x, y, 68); fill(snow, g, x, y, 42);
  if (!big) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; tube(grey, g, x, y, x + Math.cos(a) * 46, y + Math.sin(a) * 46, 13); }
  tube(coal, g, x, y, x + 36, y + 80, 22); flat(amber, g, x + 6, y + 76, 76, 26, 9);
  fill(sun, g, x, y, 18);
}
export function road(g, y, big) {
  ground(grey, g, y, 6);
  if (!big) for (let x = 60; x < 1100; x += 230) flat(snow, g, x, Math.min(y + 66, 842), 130, 24, 8);
}
export function weather(g, rng, big, fine, x = 1060) {
  sunny(g, x, 115, big ? 68 : 55);
  if (!big) cloud(g, x > 600 ? 180 + int(rng, 0, 80) : 940 - int(rng, 0, 80), 120, 80);
  if (fine) cloud(g, x > 600 ? 620 + int(rng, -60, 60) : 540, 85, 60);
}
function bunting(g, y, n) {
  const dip = x => y + Math.sin((x - 60) / 1080 * Math.PI) * 50;
  line(g, p => { p.moveTo(60, y); p.quadraticCurveTo(W / 2, y + 100, 1140, y); });
  for (let i = 0; i < n; i++) { const x = 60 + (i + 0.5) * 1080 / n; sides(PAINT[i % 6], g, x - 32, dip(x - 32), x + 32, dip(x + 32), x, dip(x) + 68); }
}
function hills(g, big) {
  form(grass, g, p => { p.moveTo(24, 640); p.quadraticCurveTo(260, big ? 420 : 390, 560, 560); p.quadraticCurveTo(880, big ? 400 : 360, 1176, 560); p.lineTo(1176, 700); p.lineTo(24, 700); });
}
function houses(g, fine) {
  [[50, 230, cream, red], [310, 300, sand, teal], [850, 260, pale, violet]].forEach(([x, h, wall, roof]) => {
    flat(wall, g, x, 700 - h, 200, h, 6);
    sides(roof, g, x - 20, 700 - h, x + 100, 700 - h - 80, x + 220, 700 - h);
    for (const k of fine ? [26, 114] : [60]) flat(pale, g, x + k, 700 - h + 34, 60, 66, 6);
    if (fine) flat(brown, g, x + 70, 620, 62, 80, 10);
  });
}

// ---- the bikes ----
function racingbike(g, rng, big, fine) {
  const body = paint(rng), trim = body === orange ? blue : sun, w = big ? 44 : 34;
  weather(g, rng, big, fine);
  if (!big) { hills(g, big); bunting(g, fine ? 215 : 200, fine ? 11 : 7); }
  road(g, 752, big);
  layer(g, 'body');
  wheel(g, 305, 590, 170, big, fine, trim); wheel(g, 895, 590, 170, big, fine, trim);
  tube(body, g, 305, 590, 565, 610, w * 0.8); tube(body, g, 305, 590, 492, 385, w * 0.7);
  tube(body, g, 500, 395, 792, 375, w); tube(body, g, 565, 610, 800, 405, w * 1.15);
  tube(body, g, 565, 610, 488, 345, w);
  tube(grey, g, 815, 440, 895, 590, w * 0.7);
  tube(trim, g, 780, 335, 820, 448, w * 1.15);
  pedals(g, 565, 610, big, fine);
  if (!big) { line(g, p => { p.moveTo(305, 562); p.lineTo(560, 544); p.moveTo(305, 618); p.lineTo(555, 678); }); fill(grey, g, 305, 590, 30); fill(coal, g, 305, 590, 11); }
  saddle(coal, g, 476, 322, 92);
  tube(coal, g, 784, 338, 846, 306, 26);
  form(coal, g, p => { p.moveTo(830, 292); p.bezierCurveTo(960, 270, 975, 430, 860, 420); p.lineTo(860, 390); p.bezierCurveTo(930, 392, 925, 310, 836, 324); });
  if (!big) at(g, 672, 516, 1, -0.72, () => { flat(pale, g, -42, -30, 94, 42, 16); flat(trim, g, 52, -22, 22, 26, 6); });
  if (fine) { at(g, 672, 516, 1, -0.72, () => flat(snow, g, -16, -30, 34, 42, 4)); star(snow, g, 690, 378, 20); }
  layer(g);
}
function scooter(g, rng, big, fine) {
  const body = paint(rng), trim = body === violet ? sun : cream;
  weather(g, rng, big, fine);
  if (!big) { houses(g, fine); for (const x of fine ? [590, 700, 790, 1120] : [640, 1120]) pine(g, x, 690, 90); }
  road(g, 752, big);
  layer(g, 'body');
  wheel(g, 320, 665, 96, big, fine, grey); wheel(g, 900, 665, 96, big, fine, grey);
  // foot board, front shield and mudguard
  flat(coal, g, 500, 630, 300, 54, 20);
  tube(grey, g, 858, 400, 900, 665, 30);
  form(body, g, p => { p.moveTo(720, 660); p.quadraticCurveTo(820, 610, 812, 360); p.quadraticCurveTo(850, 330, 892, 362); p.quadraticCurveTo(900, 560, 810, 668); });
  guard(body, g, 900, 665, 96, 0.55, 0.96, 0.3);
  // the round back
  form(body, g, p => { p.moveTo(540, 660); p.lineTo(510, 520); p.quadraticCurveTo(470, 470, 300, 478); p.quadraticCurveTo(160, 500, 170, 660); p.lineTo(206, 668); p.arc(320, 668, 118, Math.PI, 0); });
  if (!big) form(trim, g, p => { p.moveTo(205, 560); p.quadraticCurveTo(330, 505, 480, 548); p.quadraticCurveTo(380, 576, 210, 592); });
  if (fine) for (let i = 0; i < 4; i++) flat(coal, g, 458 + i * 4, 578 + i * 22, 48, 13, 6);
  form(coal, g, p => { p.moveTo(250, 478); p.quadraticCurveTo(260, 420, 340, 438); p.quadraticCurveTo(450, 452, 540, 434); p.quadraticCurveTo(570, 480, 505, 482); });
  flat(grey, g, 156, 500, 34, 62, 12); flat(red, g, 148, 512, 26, 36, 8);
  // handlebars, lamp and mirror
  tube(grey, g, 846, 366, 826, 290, 30);
  form(body, g, p => { p.moveTo(770, 300); p.quadraticCurveTo(780, 240, 850, 245); p.quadraticCurveTo(915, 250, 905, 310); p.quadraticCurveTo(840, 335, 770, 300); });
  lamp(g, 898, 280, 34);
  tube(coal, g, 790, 280, 720, 270, 30);
  if (!big) { tube(grey, g, 800, 262, 770, 190, 14); fill(pale, g, 766, 172, 34, 28); }
  if (!big) { flat(wood, g, 180, 390, 110, 82, 12); flat(brown, g, 180, 416, 110, 20, 4); }
  if (fine) { star(sun, g, 330, 634, 28); fill(snow, g, 852, 450, 22); }
  layer(g);
}
// A motorbike engine with its cooling fins.
function engine(g, x, y, big, fine) {
  form(grey, g, p => { p.moveTo(x - 120, y - 70); p.lineTo(x + 100, y - 70); p.lineTo(x + 70, y + 60); p.quadraticCurveTo(x - 30, y + 100, x - 100, y + 40); });
  fill(coal, g, x - 16, y + 8, 56); fill(grey, g, x - 16, y + 8, big ? 24 : 34);
  if (!big) for (let i = 0; i < (fine ? 4 : 3); i++) flat(snow, g, x + 6 + i * 3, y - 124 + i * (fine ? 17 : 22), 92, fine ? 17 : 22, 6);
  if (fine) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; dot(g, x - 16 + Math.cos(a) * 21, y + 8 + Math.sin(a) * 21, 5); }
}
function roadster(g, rng, big, fine, body) {
  const trim = body === orange || body === red ? sun : orange;
  wheel(g, 310, 625, 135, big, fine, trim); wheel(g, 890, 625, 135, big, fine, trim);
  tube(coal, g, 310, 625, 560, 600, 34); tube(coal, g, 700, 420, 640, 660, 34);
  guard(body, g, 310, 625, 135, 0.55, 0.82);
  engine(g, 570, 600, big, fine);
  // exhaust pipe
  tube(grey, g, 660, 640, 530, 706, 30);
  tube(grey, g, 540, 704, 200, 690, big ? 56 : 48); if (!big) flat(coal, g, 158, 668, 36, 46, 10);
  tube(grey, g, 782, 366, 890, 625, 36);
  guard(body, g, 890, 625, 135, 0.6, 0.86);
  form(body, g, p => { p.moveTo(430, 505); p.lineTo(220, 420); p.quadraticCurveTo(200, 470, 250, 488); p.lineTo(440, 545); });
  form(body, g, p => { p.moveTo(470, 500); p.quadraticCurveTo(500, 370, 640, 368); p.quadraticCurveTo(750, 365, 766, 440); p.quadraticCurveTo(640, 530, 470, 500); });
  if (!big) form(trim, g, p => { p.moveTo(512, 466); p.quadraticCurveTo(610, 410, 740, 430); p.quadraticCurveTo(640, 486, 512, 466); });
  form(coal, g, p => { p.moveTo(284, 420); p.quadraticCurveTo(380, 395, 500, 448); p.quadraticCurveTo(530, 500, 470, 505); p.quadraticCurveTo(350, 485, 284, 420); });
  flat(red, g, 196, 402, 44, 30, 9);
  tube(grey, g, 778, 372, 736, 300, 24); tube(coal, g, 736, 300, 668, 292, 32);
  form(body, g, p => { p.moveTo(770, 362); p.quadraticCurveTo(810, 290, 872, 340); p.quadraticCurveTo(866, 420, 786, 420); });
  for (const x of [310, 890]) fill(trim, g, x, 625, 30);   // a clean cap over the tube ends
  lamp(g, 866, 374, 38);
  if (!big) { tube(grey, g, 752, 318, 790, 240, 13); fill(pale, g, 800, 224, 34, 24, -0.4); }
  if (fine) { star(snow, g, 625, 405, 22); fill(sun, g, 330, 462, 20, 12, 0.35); }
}
function motorbike(g, rng, big, fine) {
  const body = paint(rng);
  weather(g, rng, big, fine);
  if (!big) { hills(g, big); for (const [x, s] of fine ? [[90, 110], [180, 80], [1010, 90], [1100, 120]] : [[110, 110], [1090, 120]]) pine(g, x, 640, s); }
  road(g, 752, big);
  layer(g, 'body'); roadster(g, rng, big, fine, body); layer(g);
}
function dirtbike(g, rng, big, fine) {
  const body = paint(rng), trim = body === blue ? sun : blue;
  weather(g, rng, big, fine, 150);
  if (!big) { form(wood, g, p => { p.moveTo(24, 700); p.quadraticCurveTo(160, 440, 330, 700); }); form(wood, g, p => { p.moveTo(820, 700); p.quadraticCurveTo(1010, 390, 1176, 640); p.lineTo(1176, 700); }); bunting(g, 190, fine ? 9 : 6); }
  ground(sand, g, 750, 8);
  if (!big) for (let x = 90; x < 1150; x += fine ? 140 : 260) fill(brown, g, x, 820 + (x % 3) * 8, 26, 16);
  layer(g, 'body');
  wheel(g, 305, 620, 132, big, fine, trim, true); wheel(g, 900, 620, 132, big, fine, trim, true);
  tube(coal, g, 305, 620, 560, 590, 36); tube(body, g, 735, 390, 620, 620, 38); tube(body, g, 420, 470, 560, 620, 30);
  engine(g, 560, 570, big, fine);
  tube(grey, g, 650, 600, 440, 560, 28); tube(grey, g, 440, 560, 220, 440, big ? 52 : 44);
  tube(grey, g, 770, 320, 900, 620, big ? 44 : 34);
  if (!big) tube(trim, g, 840, 481, 896, 610, 46);
  for (const x of [305, 900]) fill(trim, g, x, 620, 30);
  // high mudguards, tank, seat and number boards
  form(body, g, p => { p.moveTo(790, 420); p.quadraticCurveTo(900, 390, 1070, 450); p.quadraticCurveTo(920, 440, 815, 470); });
  form(body, g, p => { p.moveTo(470, 440); p.lineTo(150, 355); p.quadraticCurveTo(200, 440, 440, 505); });
  form(body, g, p => { p.moveTo(480, 450); p.lineTo(660, 350); p.quadraticCurveTo(745, 350, 770, 400); p.lineTo(690, 520); p.lineTo(600, 470); });
  if (!big) form(trim, g, p => { p.moveTo(595, 450); p.lineTo(690, 388); p.lineTo(740, 402); p.lineTo(690, 480); });
  form(coal, g, p => { p.moveTo(300, 394); p.quadraticCurveTo(480, 400, 655, 352); p.quadraticCurveTo(660, 400, 610, 420); p.quadraticCurveTo(440, 470, 300, 394); });
  form(snow, g, p => { p.moveTo(400, 478); p.lineTo(520, 462); p.lineTo(502, 560); p.lineTo(420, 548); });
  star(red, g, 462, 512, big ? 36 : 30);
  form(snow, g, p => { p.moveTo(760, 338); p.lineTo(836, 352); p.lineTo(818, 446); p.lineTo(770, 420); });
  tube(grey, g, 770, 330, 730, 270, 22); tube(coal, g, 730, 270, 660, 268, 30);
  if (fine) { fill(red, g, 794, 392, 18); fill(sun, g, 240, 392, 20, 12, 0.3); }
  layer(g);
}
function trailbike(g, rng, big, fine) {
  const body = paint(rng), trim = body === orange ? teal : orange, w = big ? 50 : 40;
  weather(g, rng, big, fine, 150);
  if (!big) for (const [x, s] of fine ? [[330, 150], [450, 110], [760, 130], [900, 180], [1030, 140], [1130, 100]] : [[360, 160], [900, 190], [1080, 130]]) pine(g, x, 690, s);
  else pine(g, 1040, 690, 210);
  ground(green, g, 752, 10);
  if (!big) { for (const [x, y, rx] of [[120, 790, 60], [610, 820, 46], [1100, 800, 64]]) fill(grey, g, x, y, rx, rx * 0.55); for (const x of fine ? [240, 440, 760, 940] : [440, 850]) { leaf(grass, g, x, 850, 62, -0.6); leaf(grass, g, x, 850, 74, 0); leaf(grass, g, x, 850, 62, 0.6); } }
  layer(g, 'body');
  wheel(g, 310, 596, 158, big, fine, trim, true); wheel(g, 895, 596, 158, big, fine, trim, true);
  tube(body, g, 310, 596, 560, 620, w * 0.75); tube(body, g, 310, 596, 480, 440, w * 0.65);
  tube(body, g, 478, 452, 780, 362, w); tube(body, g, 560, 620, 796, 408, w * 1.3);
  tube(body, g, 560, 620, 464, 390, w);
  tube(grey, g, 798, 405, 895, 596, w * 0.6); tube(trim, g, 795, 398, 844, 494, w * 1.05);
  tube(coal, g, 772, 328, 810, 420, w * 1.2);
  if (!big) { tube(grey, g, 505, 560, 590, 450, 24); fill(sun, g, 540, 512, 30, 30); tube(coal, g, 448, 350, 466, 400, 20); }
  pedals(g, 560, 620, big, fine);
  if (!big) line(g, p => { p.moveTo(310, 568); p.lineTo(556, 553); p.moveTo(310, 624); p.lineTo(550, 688); });
  saddle(coal, g, 446, 338, 90);
  tube(coal, g, 776, 332, 786, 286, 26); tube(coal, g, 786, 286, 716, 276, 32);
  if (!big) { lamp(g, 836, 330, 32); fill(red, g, 410, 372, 22, 18); }
  if (fine) { star(snow, g, 640, 414, 17); flat(snow, g, 640, 520, 80, 30, 8); }
  layer(g);
}
function sidecar(g, rng, big, fine) {
  const body = paint(rng), trim = body === orange || body === red ? sun : orange;
  weather(g, rng, big, fine, 150);
  if (!big) { hills(g, big); for (const x of fine ? [330, 430, 1000, 1100] : [360, 1080]) pine(g, x, 620, 90); }
  road(g, 752, big);
  layer(g, 'body');
  wheel(g, 250, 650, 112, big, fine, trim); wheel(g, 950, 650, 112, big, fine, trim);
  tube(coal, g, 250, 650, 520, 620, 34); guard(body, g, 250, 650, 112, 0.55, 0.82);
  engine(g, 500, 620, big, fine);
  tube(grey, g, 840, 380, 950, 650, 36); guard(body, g, 950, 650, 112, 0.6, 0.88);
  form(body, g, p => { p.moveTo(600, 480); p.quadraticCurveTo(640, 370, 800, 380); p.quadraticCurveTo(870, 420, 840, 500); p.lineTo(640, 520); });
  form(coal, g, p => { p.moveTo(250, 440); p.quadraticCurveTo(350, 415, 470, 450); p.lineTo(470, 490); p.quadraticCurveTo(340, 490, 250, 440); });
  form(body, g, p => { p.moveTo(400, 500); p.lineTo(190, 450); p.quadraticCurveTo(185, 500, 240, 510); p.lineTo(410, 545); });
  tube(grey, g, 842, 385, 790, 290, 24); tube(coal, g, 790, 290, 718, 284, 32);
  lamp(g, 868, 378, 40);
  // the sidecar and its passenger: a dog in goggles
  fill(wood, g, 610, 390, 86, 82);
  for (const d of [-1, 1]) fill(brown, g, 610 + d * 90, 372, 30, 66, d * -0.35);
  fill(cream, g, 650, 420, 52, 40); fill(coal, g, 686, 406, 22, 17);
  if (big) { dot(g, 594, 370, 12); dot(g, 648, 370, 12); }
  else { flat(coal, g, 540, 356, 160, 16, 6); for (const x of [592, 656]) { fill(grey, g, x, 364, 30); fill(pale, g, x, 364, 19); dot(g, x + 4, 366, 7); } }
  line(g, p => p.arc(656, 428, 24, 0.5, 2.4));
  if (!big) { flat(red, g, 560, 462, 120, 36, 14); sides(red, g, 572, 470, 480, 446, 486, 500); }
  form(body, g, p => { p.moveTo(420, 650); p.quadraticCurveTo(350, 520, 460, 480); p.lineTo(740, 480); p.quadraticCurveTo(940, 500, 950, 590); p.quadraticCurveTo(930, 690, 760, 692); p.lineTo(520, 692); });
  if (!big) form(trim, g, p => { p.moveTo(430, 586); p.quadraticCurveTo(700, 540, 944, 570); p.quadraticCurveTo(948, 592, 938, 618); p.quadraticCurveTo(700, 590, 430, 634); });
  flat(grey, g, 448, 462, 300, 30, 14);
  wheel(g, 680, 678, 82, big, fine, trim);
  guard(body, g, 680, 678, 82, 0.56, 0.94, 0.26);
  if (!big) { fill(snow, g, 830, 540, 40); star(body, g, 830, 540, 30); }
  layer(g);
}
function parcel(colour, g, x, y, w, h) {
  flat(colour, g, x, y, w, h, 8); flat(sand, g, x + w * 0.42, y, w * 0.16, h, 3);
}
function deliverybike(g, rng, big, fine) {
  const body = paint(rng), box = body === teal ? amber : teal, w = big ? 44 : 34;
  weather(g, rng, big, fine, 150);
  if (!big) { houses(g, fine); pine(g, 1120, 700, 110); if (fine) pine(g, 760, 690, 80); }
  road(g, 752, big);
  layer(g, 'body');
  wheel(g, 270, 610, 148, big, fine, sun); wheel(g, 990, 656, 102, big, fine, sun);
  tube(body, g, 270, 610, 470, 650, w * 0.8); tube(body, g, 270, 610, 430, 420, w * 0.7);
  tube(body, g, 470, 650, 405, 370, w); tube(body, g, 470, 650, 610, 420, w * 1.1);
  tube(body, g, 470, 660, 900, 672, w * 1.1); tube(grey, g, 900, 672, 990, 656, w * 0.8);
  tube(body, g, 620, 440, 580, 300, w);
  pedals(g, 470, 650, big, fine);
  if (!big) line(g, p => { p.moveTo(270, 582); p.lineTo(466, 583); p.moveTo(270, 638); p.lineTo(462, 718); });
  saddle(coal, g, 394, 340, 88);
  tube(coal, g, 582, 300, 520, 292, 32);
  // parcels, flowers and bread in the box
  parcel(wood, g, 660, 330, 130, 130); parcel(red, g, 780, 370, 100, 90);
  if (!big) {
    parcel(violet, g, 686, 268, 86, 62);
    tube(wood, g, 890, 450, 940, 300, 44); if (fine) for (const k of [0.45, 0.65, 0.85]) line(g, p => { p.moveTo(878 + k * 50, 450 - k * 150); p.lineTo(906 + k * 50, 446 - k * 150); });
    for (const [x, y, c] of fine ? [[830, 320, sun], [866, 372, violet], [800, 290, red]] : [[840, 330, sun]]) { tube(green, g, x, y + 20, x + 6, 450, 12); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; fill(c, g, x + Math.cos(a) * 24, y + Math.sin(a) * 24, 18); } fill(orange, g, x, y, 17); }
  }
  form(box, g, p => { p.moveTo(625, 450); p.lineTo(950, 450); p.lineTo(905, 640); p.lineTo(655, 640); });
  flat(snow, g, 608, 434, 362, 34, 14);
  if (!big) { fill(snow, g, 786, 556, 58); smile(g, 786, 556, 52); }
  if (fine) for (const x of [672, 900]) star(sun, g, x, 520, 22);
  layer(g);
}
function spanner(g, x, y, s, turn, colour = grey) {
  at(g, x, y, 1, turn, () => { tube(colour, g, 0, -s, 0, s, s * 0.34); fill(colour, g, 0, -s, s * 0.36); flat(snow, g, -s * 0.11, -s * 1.4, s * 0.22, s * 0.38, 3); fill(colour, g, 0, s, s * 0.3); fill(snow, g, 0, s, s * 0.13); });
}
function bikeworkshop(g, rng, big, fine) {
  const body = paint(rng), w = big ? 40 : 30;
  flat(sand, g, 60, 60, 1080, big ? 230 : 270, 18);
  if (big) { spanner(g, 220, 176, 74, 0.5); fill(coal, g, 930, 176, 92); fill(sand, g, 930, 176, 48); flat(red, g, 510, 100, 170, 76, 12); tube(wood, g, 595, 170, 595, 262, 44); }
  else {
    for (const [x, t, c] of fine ? [[140, 0.3, grey], [230, -0.2, blue], [320, 0.15, grey]] : [[170, 0.3, grey], [290, -0.2, blue]]) spanner(g, x, 190, 72, t, c);
    flat(red, g, 410, 106, 130, 62, 10); tube(wood, g, 475, 168, 475, 290, 34);
    for (const [x, c] of [[600, green], [660, orange]]) { tube(grey, g, x, 110, x, 210, 16); flat(c, g, x - 20, 205, 40, 84, 14); }
    wheel(g, 830, 190, 95, false, fine, orange);
    flat(wood, g, 960, 150, 160, 22, 5); flat(teal, g, 978, 90, 54, 60, 10); flat(violet, g, 1048, 104, 54, 46, 10);
    if (fine) { for (let x = 100; x < 1120; x += 110) dot(g, x, 80, 7); bunting(g, 300, 9); }
  }
  ground(grey, g, 760, 0);
  // the stand holds the bike up by its frame
  tube(coal, g, 590, 470, 610, 800, 34); flat(coal, g, 500, 786, 230, 40, 14);
  wheel(g, 340, 580, 132, big, fine, sun); wheel(g, 870, 580, 132, big, fine, sun);
  tube(body, g, 340, 580, 570, 600, w * 0.8); tube(body, g, 340, 580, 505, 420, w * 0.7);
  tube(body, g, 508, 430, 772, 415, w); tube(body, g, 570, 600, 778, 435, w * 1.15); tube(body, g, 570, 600, 496, 385, w);
  tube(grey, g, 782, 440, 870, 580, w * 0.7); tube(body, g, 765, 380, 795, 468, w * 1.1);
  pedals(g, 570, 600, big, fine);
  saddle(coal, g, 486, 366, 76); tube(coal, g, 768, 382, 824, 350, 24); tube(coal, g, 824, 350, 872, 376, 30);
  flat(red, g, 552, 396, 76, 56, 16);
  flat(red, g, 940, 690, 210, 130, 16); flat(grey, g, 940, 678, 210, 36, 10); line(g, p => { p.moveTo(1000, 678); p.quadraticCurveTo(1045, 620, 1090, 678); });
  fill(sun, g, 1045, 760, 28);
  form(teal, g, p => { p.moveTo(90, 800); p.lineTo(90, 700); p.quadraticCurveTo(150, 670, 200, 700); p.lineTo(200, 800); });
  tube(grey, g, 196, 712, 262, 660, 18); fill(amber, g, 278, 686, 12, 18);
  if (!big) { fill(coal, g, 390, 802, 72, 34); fill(grey, g, 390, 798, 34, 14); spanner(g, 780, 810, 52, 1.45); for (const [x, y] of fine ? [[470, 840], [860, 835], [900, 790]] : [[860, 830]]) { fill(grey, g, x, y, 22); fill(snow, g, x, y, 9); } }
}

export const bike = (id, title, say, behind, draw, wheels) => page(id, title, say, ['bikes', 'vehicles'], behind, draw, wheels && { wheels: () => wheels });
export const BIKES = [
  bike('racingbike', 'Racing Bicycle', 'Pedal, pedal, down the road!', sky, racingbike, [[305, 590, 170], [895, 590, 170]]),
  bike('scooter', 'Scooter', 'Beep beep! Off to town.', sky, scooter, [[320, 665, 96], [900, 665, 96]]),
  bike('motorbike', 'Motorbike', 'Vroom! Along the hill road.', sky, motorbike, [[310, 625, 135], [890, 625, 135]]),
  bike('dirtbike', 'Dirt Bike', 'Bumpy, muddy, brilliant!', sky, dirtbike, [[305, 620, 143], [900, 620, 143]]),
  bike('trailbike', 'Trail Bike', 'Ride through the pine trees.', sky, trailbike, [[310, 596, 171], [895, 596, 171]]),
  bike('sidecar', 'Sidecar', 'A ride for you and a dog.', sky, sidecar, [[250, 650, 112], [680, 678, 82], [950, 650, 112]]),
  bike('deliverybike', 'Delivery Bike', 'Parcels for everyone!', sky, deliverybike, [[270, 610, 148], [990, 656, 102]]),
  bike('bikeworkshop', 'Bike Workshop', 'Time to mend the bike.', cream, bikeworkshop)
];
