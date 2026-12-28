// Animals, birds, cars and vehicles put together from circles, squares, triangles
// and half circles: a child can name each piece while colouring it.
import { TAU, dot, line } from './pen.js';
import { page, fill, flat, sides, form } from './season.js';
import { sun, amber, orange, red, deep, blue, navy, pale, teal, violet, grass, green, forest, brown, wood, sand, cream, snow, grey, blush, coal, sky, PAINT, paint } from './pages-cars.js';

const PLAIN = [red, amber, teal, blue, violet, green];

// ---- the pieces ----
// A triangle standing on its base: x is its middle, y its foot. A height below nought points down.
const tri = (colour, g, x, y, w, h) => sides(colour, g, x - w / 2, y, x, y - h, x + w / 2, y);
const gem = (colour, g, x, y, w, h = w) => sides(colour, g, x, y - h / 2, x + w / 2, y, x, y + h / 2, x - w / 2, y);
const sq = (colour, g, x, y, w, h = w) => flat(colour, g, x - w / 2, y - h / 2, w, h, 8);
// Half a circle, flat side down until it is turned.
const half = (colour, g, x, y, r, turn = 0) => form(colour, g, p => p.arc(x, y, r, Math.PI + turn, TAU + turn));
function eye(g, x, y, r, ring = snow) { fill(ring, g, x, y, r); dot(g, x, y, r * 0.5); }
const grin = (g, x, y, r) => line(g, p => p.arc(x, y, r, 0.35, Math.PI - 0.35));
function tyre(g, x, y, r, fine) { fill(coal, g, x, y, r); fill(grey, g, x, y, r * 0.55); if (fine) sq(sun, g, x, y, r * 0.42); }

// ---- what goes round them ----
// Loose shapes in the corners, clear of the picture in the middle.
function bits(g, rng, big, fine) {
  const spots = big ? [[130, 130], [1070, 130]] : [[130, 130], [1070, 130], [130, 770], [1070, 770]];
  const make = [(c, x, y, s) => fill(c, g, x, y, s), (c, x, y, s) => sq(c, g, x, y, s * 1.8), (c, x, y, s) => tri(c, g, x, y + s, s * 2.1, s * 2), (c, x, y, s) => gem(c, g, x, y, s * 2.2)];
  const from = Math.floor(rng() * 4);
  spots.forEach(([x, y], i) => {
    const s = big ? 76 : 64, n = (from + i) % 4;
    make[n](PLAIN[(from + i) % 6], x, y, s);
    if (fine) make[(n + 1) % 4](PLAIN[(from + i + 2) % 6], x, y + (n === 2 ? s * 0.4 : 0), s * 0.36);
  });
  if (fine) for (const y of [330, 450, 570]) for (const x of [90, 1110]) make[(y / 30 + x) % 4 | 0](PLAIN[(y / 30 | 0) % 6], x, y, 30);
}
// A square-edged land with a round sun, triangle trees and a house of a square and a triangle.
function land(g, big, fine, y, colour = grass) {
  fill(sun, g, 1050, 150, big ? 95 : 80);
  if (!big) {
    for (const [x, h] of fine ? [[90, 230], [215, 170], [1120, 210]] : [[110, 230]]) { sq(wood, g, x, y - 25, 34, 60); tri(forest, g, x, y - 50, 140, h); if (fine) tri(green, g, x, y - 50 - h * 0.45, 100, h * 0.75); }
  }
  flat(colour, g, 24, y, 1152, 876 - y, 6);
}
function puff(g, x, y, s) { half(snow, g, x, y, s); }

// ---- animals ----
function cat(g, rng, big, fine) {
  const c = paint(rng, [orange, amber, grey]);
  bits(g, rng, big, fine);
  for (const s of [-1, 1]) { tri(c, g, 600 + s * 190, 330, 210, 260); tri(blush, g, 600 + s * 190, 310, 105, 140); }
  fill(c, g, 600, 480, 330);
  if (fine) for (const x of [-90, 0, 90]) tri(brown, g, 600 + x, 180 + Math.abs(x) * 0.16, 62, -120);
  for (const s of [-1, 1]) { eye(g, 600 + s * 135, 420, 66, grass); if (!big) fill(blush, g, 600 + s * 215, 570, 48); }
  tri(red, g, 600, 520, 100, -76);
  grin(g, 555, 590, 48); grin(g, 645, 590, 48);
  for (const s of [-1, 1]) for (const d of big ? [0] : [-30, 30]) line(g, p => { p.moveTo(600 + s * 285, 530 + d * 0.5); p.lineTo(600 + s * 420, 520 + d * 1.6); });
}
function dog(g, rng, big, fine) {
  const c = paint(rng, [wood, sand, grey]);
  bits(g, rng, big, fine);
  sq(c, g, 600, 440, 520, 540);
  for (const s of [-1, 1]) form(brown, g, p => p.ellipse(600 + s * 300, 400, 85, 210, 0, 0, TAU));
  if (!big) fill(brown, g, 735, 340, 105);
  for (const s of [-1, 1]) eye(g, 600 + s * 135, 340, 58);
  fill(cream, g, 600, 560, 175, 140);
  tri(coal, g, 600, 480, 130, -90);
  half(red, g, 600, 610, 62, Math.PI);
  if (fine) { flat(blue, g, 340, 725, 520, 62, 8); for (const x of [410, 505, 695, 790]) gem(sun, g, x, 756, 44); fill(amber, g, 600, 780, 52); }
}
function rabbit(g, rng, big, fine) {
  bits(g, rng, big, fine);
  for (const s of [-1, 1]) { flat(snow, g, 600 + s * 125 - 70, 50, 140, 380, 68); flat(blush, g, 600 + s * 125 - 34, 100, 68, 260, 32); }
  fill(snow, g, 600, 570, 300, 280);
  for (const s of [-1, 1]) { eye(g, 600 + s * 125, 510, 52, pale); if (!big) fill(blush, g, 600 + s * 195, 640, 52); }
  tri(red, g, 600, 570, 90, -66);
  for (const s of [-1, 1]) sq(cream, g, 600 + s * 33, 716, 62, 92);
  half(cream, g, 600, 672, 92, Math.PI);
  if (fine) for (const x of [250, 950]) { tri(orange, g, x, 640, 90, -220); tri(green, g, x, 640, 80, 90); }
}
function elephant(g, rng, big, fine) {
  const c = paint(rng, [grey, blue, pale]);
  land(g, big, fine, 760);
  half(c, g, 520, 620, 330);
  for (const x of big ? [300, 660] : [250, 390, 560, 700]) sq(c, g, x, 700, big ? 150 : 110, 170);
  if (fine) for (const x of [250, 390, 560, 700]) for (const d of [-28, 28]) half(cream, g, x + d, 784, 24);
  flat(c, g, 895, 400, 100, 370, 46);
  fill(c, g, 850, 390, 200);
  fill(blush, g, 720, 390, 120, 160);
  eye(g, 900, 340, 38);
  tri(snow, g, 850, 560, 60, -120);
  if (!big) { flat(red, g, 350, 292, 270, 190, 10); for (const x of [395, 485, 575]) tri(sun, g, x, 480, 84, -70); }
  if (fine) for (const x of [410, 485, 560]) gem(teal, g, x, 352, 56);
}
function lion(g, rng, big, fine) {
  bits(g, rng, big, fine);
  const n = big ? 10 : 14;
  for (let i = 0; i < n; i++) { const a = i * TAU / n, b = Math.PI / n * 0.98; sides(i % 2 ? orange : brown, g, 600 + Math.cos(a - b) * 280, 450 + Math.sin(a - b) * 280, 600 + Math.cos(a) * 415, 450 + Math.sin(a) * 415, 600 + Math.cos(a + b) * 280, 450 + Math.sin(a + b) * 280); }
  fill(amber, g, 600, 450, 285);
  for (const s of [-1, 1]) { eye(g, 600 + s * 110, 390, 54); if (!big) fill(blush, g, 600 + s * 185, 510, 42); }
  if (fine) for (const s of [-1, 1]) half(sand, g, 600 + s * 110, 312, 46);
  fill(cream, g, 600, 555, 140, 110);
  tri(brown, g, 600, 480, 110, -80);
  grin(g, 562, 575, 38); grin(g, 638, 575, 38);
}
function fish(g, rng, big, fine) {
  const c = paint(rng, [orange, amber, red]), t = paint(rng, [violet, teal, blue]);
  for (const [x, y, r] of big ? [[1050, 200, 62]] : [[1070, 160, 46], [1000, 270, 32], [1100, 330, 26]]) fill(snow, g, x, y, r);
  sides(t, g, 330, 430, 90, 210, 90, 650);
  tri(t, g, 560, 230, 260, 150); tri(t, g, 560, 640, 220, -130);
  fill(c, g, 600, 430, 350, 250);
  if (!big) for (const [x, n] of fine ? [[330, 2], [420, 3], [510, 3], [600, 3]] : [[390, 2], [510, 3]]) for (let i = 0; i < n; i++) half(PLAIN[(i + x / 30 | 0) % 6], g, x, 430 + (i - (n - 1) / 2) * 104, 46, -TAU / 4);
  eye(g, 790, 370, 58);
  tri(red, g, 945, 505, 80, 72);
  flat(sand, g, 24, 790, 1152, 86, 6);
  for (const x of big ? [180, 1020] : [120, 230, 980, 1090]) tri(green, g, x, 790, 84, x % 4 ? 130 : 180);
  if (fine) for (const x of [420, 600, 780]) half(blush, g, x, 790, 46);
}
function turtle(g, rng, big, fine) {
  const c = paint(rng, [green, teal, forest]);
  land(g, big, fine, 720, sand);
  for (const x of [350, 700]) flat(grass, g, x - 65, 590, 130, 170, 24);
  tri(grass, g, 190, 640, 120, 80);
  flat(grass, g, 800, 480, 130, 150, 24); fill(grass, g, 930, 450, 125);
  eye(g, 965, 415, 34); grin(g, 965, 470, 44);
  half(c, g, 530, 630, 340);
  if (big) { sq(sun, g, 530, 490, 170); }
  else {
    sq(sun, g, 530, 460, 150);
    tri(orange, g, 380, 540, 120, 150); tri(orange, g, 680, 540, 120, 150);
    if (fine) { gem(red, g, 530, 460, 92); for (const x of [280, 405, 530, 655, 780]) half(amber, g, x, 620, 42); }
  }
}

// ---- birds ----
function owl(g, rng, big, fine) {
  const c = paint(rng, [brown, violet, teal]);
  bits(g, rng, big, fine);
  for (const s of [-1, 1]) tri(c, g, 600 + s * 165, 250, 150, 170);
  flat(c, g, 350, 170, 500, 610, 190);
  half(sand, g, 600, 600, 175, Math.PI); if (!big) sq(sand, g, 600, 562, 350, 80);
  for (const s of [-1, 1]) { sides(wood, g, 600 + s * 230, 400, 600 + s * 370, 660, 600 + s * 215, 700); fill(cream, g, 600 + s * 118, 350, 118); eye(g, 600 + s * 118, 350, 66, sun); }
  tri(orange, g, 600, 405, 84, -100);
  if (!big) for (const [y, xs] of [[590, [-100, 0, 100]], [680, [-50, 50]]]) for (const x of xs) half(amber, g, 600 + x, y, fine ? 38 : 44, Math.PI);
  flat(wood, g, 230, 790, 740, 66, 20);
  for (const s of [-1, 1]) for (const d of big ? [0] : [-34, 34]) half(orange, g, 600 + s * 110 + d, 795, 32);
}
function chick(g, rng, big, fine) {
  land(g, big, fine, 770);
  for (const s of [-1, 1]) { flat(orange, g, 600 + s * 90 - 16, 690, 32, 110, 6); tri(orange, g, 600 + s * 90, 845, 120, 60); }
  for (const x of [-60, 0, 60]) tri(orange, g, 600 + x, 160 + Math.abs(x) * 0.3, 60, 100);
  fill(amber, g, 600, 440, 300);
  for (const s of [-1, 1]) { half(sun, g, 600 + s * 285, 480, 115, s * TAU / 4); eye(g, 600 + s * 110, 360, 50); if (!big) fill(blush, g, 600 + s * 170, 470, 42); }
  gem(orange, g, 600, 450, 130, 100);
  if (!big) { tri(red, g, 540, 620, 100, 90); tri(red, g, 660, 620, 100, 90); fill(red, g, 600, 575, 32); }
  if (fine) { for (const x of [250, 950]) { half(cream, g, x, 845, 78); for (const d of [-36, 0, 36]) tri(PLAIN[(d + 36) / 36], g, x + d, 838, 32, 34); } }
}
function penguin(g, rng, big, fine) {
  const scarf = paint(rng, [red, violet, orange]);
  bits(g, rng, big, fine);
  for (const s of [-1, 1]) sides(navy, g, 600 + s * 215, 330, 600 + s * 360, 600, 600 + s * 200, 610);
  flat(navy, g, 360, 90, 480, 710, 225);
  fill(snow, g, 600, 580, 180, 200);
  for (const s of [-1, 1]) { fill(snow, g, 600 + s * 88, 285, 92); eye(g, 600 + s * 84, 275, 42, pale); }
  tri(orange, g, 600, 320, 110, -86);
  if (!big) { flat(scarf, g, 370, 415, 460, 72, 10); sq(scarf, g, 720, 540, 82, 130); }
  if (fine) { for (const x of [420, 500, 580, 660]) tri(sun, g, x, 482, 54, 52); for (const y of [540, 620, 700]) gem(teal, g, 590, y, 46); }
  for (const s of [-1, 1]) half(orange, g, 600 + s * 115, 850, 98);
}
function parrot(g, rng, big, fine) {
  const c = paint(rng, [red, green, blue]), w = paint(rng, [amber, violet, teal]);
  bits(g, rng, big, fine);
  const tail = big ? [0] : [-62, 0, 62];
  tail.forEach((x, i) => tri([w, sun, teal][i], g, 560 + x, 655, big ? 270 : 86, -215));
  flat(wood, g, 200, 660, 800, 60, 20);
  flat(c, g, 420, 230, 300, 450, 140);
  fill(c, g, 600, 250, 185);
  form(orange, g, p => { p.moveTo(745, 170); p.arc(745, 270, 100, -TAU / 4, TAU / 4); });
  fill(snow, g, 655, 235, 80); eye(g, 665, 235, 40, sun);
  for (const [x, y] of big ? [[540, 105]] : [[470, 135], [545, 95], [625, 85]]) tri(w, g, x, y + 20, 72, 78);
  half(w, g, 480, 480, 145, -TAU / 4);
  if (!big) half(sun, g, 480, 480, 88, -TAU / 4);
  if (fine) { half(red, g, 480, 480, 42, -TAU / 4); for (const y of [420, 500, 580]) tri(sun, g, 655, y, 62, -50); }
  for (const x of [540, 640]) half(amber, g, x, 672, 38);
}
function duck(g, rng, big, fine) {
  const c = paint(rng, [sun, snow, amber]);
  land(g, big, fine, 650, blue);
  tri(c, g, 270, 560, 190, 200);
  half(c, g, 530, 430, 300, Math.PI);
  flat(c, g, 660, 290, 150, 230, 20);
  fill(c, g, 740, 260, 165);
  sides(orange, g, 890, 200, 1050, 270, 890, 340);
  eye(g, 790, 220, 42);
  half(orange, g, 510, 480, 145, Math.PI);
  if (fine) for (const x of [440, 510, 580]) tri(red, g, x, 490, 56, -56);
  if (!big) for (const x of [160, 420, 680, 940]) half(pale, g, x + 60, 800, 80);
  if (fine) for (const x of [350, 610, 870]) half(sky, g, x, 720, 42);
}

// ---- cars ----
function road(g, big, fine, y) { land(g, big, fine, y, grey); if (!big) for (let x = 130; x < 1100; x += 220) flat(snow, g, x, (y + 876) / 2 + 30, 120, 26, 6); }
function motor(g, rng, big, fine) {
  const c = paint(rng, PAINT);
  road(g, big, fine, 690);
  half(c, g, 580, 440, 260);
  if (big) half(pale, g, 580, 425, 185);
  else for (const s of [-1, 1]) form(pale, g, p => { p.moveTo(580 + s * 18, 425); p.lineTo(580 + s * 18, 240); p.arc(580, 425, 186, s < 0 ? -Math.PI / 2 - 0.1 : -Math.PI / 2 + 0.1, s < 0 ? -Math.PI : 0, s < 0); });
  flat(c, g, 190, 430, 820, 210, 30);
  fill(sun, g, 940, 510, 46); sq(red, g, 235, 510, 58, 80);
  if (!big) { sq(c, g, 610, 540, 190, 170); flat(snow, g, 545, 490, 60, 22, 6); }
  if (fine) for (const x of [420, 500, 710, 790]) gem(sun, g, x, 495, 56);
  for (const x of [380, 820]) tyre(g, x, 650, 112, fine);
}
function racer(g, rng, big, fine) {
  const c = paint(rng, PAINT);
  road(g, big, fine, 690);
  sq(c, g, 200, 420, 50, 150); flat(red, g, 110, 320, 230, 62, 10);
  sides(c, g, 160, 640, 160, 470, 640, 420, 1110, 600, 1110, 640);
  half(coal, g, 560, 445, 112); fill(sun, g, 560, 360, 82); half(pale, g, 575, 370, 50, TAU / 4);
  fill(snow, g, 430, 545, big ? 66 : 60);
  if (!big) tri(red, g, 430, 575, 58, 62);
  flat(red, g, 1010, 610, 160, 46, 8);
  if (fine) for (let i = 0; i < 5; i++) tri(sun, g, 575 + i * 62, 610, 54, 70 - i * 5);
  for (const x of [300, 880]) tyre(g, x, 645, 120, fine);
  if (!big) for (const y of [150, 220]) flat(snow, g, 180 + y, y, 260, 26, 8);
}
function police(g, rng, big, fine) {
  road(g, big, fine, 690);
  half(red, g, 540, 235, 52); half(blue, g, 645, 235, 52);
  sides(snow, g, 330, 440, 420, 235, 770, 235, 890, 440);
  sides(pale, g, 395, 430, 455, 275, 580, 275, 580, 430); sides(pale, g, 620, 430, 620, 275, 745, 275, 825, 430);
  flat(blue, g, 170, 430, 860, 210, 24);
  sq(snow, g, 600, 535, 250, 206);
  if (big) fill(sun, g, 600, 535, 70); else { gem(sun, g, 600, 530, 130); if (fine) fill(red, g, 600, 530, 28); }
  fill(sun, g, 965, 505, 42); sq(red, g, 212, 505, 50, 76);
  if (fine) for (let i = 0; i < 4; i++) { sq(i % 2 ? snow : navy, g, 285 + i * 48, 470, 46); sq(i % 2 ? snow : navy, g, 750 + i * 48, 470, 46); }
  for (const x of [355, 845]) tyre(g, x, 650, 108, fine);
}
function monster(g, rng, big, fine) {
  const c = paint(rng, PAINT);
  road(g, big, fine, 760);
  sq(coal, g, 600, 520, 560, 50);
  flat(c, g, 540, 150, 300, 200, 18); sq(pale, g, big ? 690 : 755, 245, big ? 210 : 110, 130); if (!big) sq(pale, g, 620, 245, 110, 130);
  flat(c, g, 210, 330, 800, 160, 18);
  fill(sun, g, 945, 395, 42);
  const n = big ? 3 : 5;
  for (let i = 0; i < n; i++) tri(i % 2 ? amber : red, g, 280 + i * (big ? 150 : 100), 480, big ? 140 : 94, 110);
  if (fine) for (const x of [580, 690, 800]) { fill(sun, g, x, 128, 28); }
  for (const x of [330, 870]) {
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; if (!big) sides(navy, g, x + Math.cos(a - 0.2) * 170, 640 + Math.sin(a - 0.2) * 170, x + Math.cos(a) * 208, 640 + Math.sin(a) * 208, x + Math.cos(a + 0.2) * 170, 640 + Math.sin(a + 0.2) * 170); }
    tyre(g, x, 640, 178, fine);
  }
}

// ---- vehicles ----
function bus(g, rng, big, fine) {
  const c = paint(rng, [red, amber, blue, green]);
  road(g, big, fine, 720);
  flat(c, g, 130, 200, 940, 470, 40);
  const n = big ? 2 : 4, w = big ? 260 : 140, step = big ? 330 : 172;
  for (let i = 0; i < n; i++) { const x = (big ? 320 : 245) + i * step; sq(pale, g, x, 335, w, 160); if (fine) { half(PLAIN[i], g, x, 414, 48); fill(sand, g, x, 340, 38); } }
  flat(snow, g, 890, 255, 130, 400, 10); if (!big) line(g, p => { p.moveTo(955, 255); p.lineTo(955, 655); });
  flat(sun, g, 150, 470, 720, 60, 8);
  if (fine) for (let x = 190; x < 860; x += 80) tri(red, g, x, 526, 60, 48);
  for (const x of [330, 760]) tyre(g, x, 675, 100, fine);
}
function lorry(g, rng, big, fine) {
  const c = paint(rng, PAINT);
  road(g, big, fine, 720);
  flat(cream, g, 90, 190, 660, 440, 16);
  const mid = [420, 410];
  if (big) fill(c, g, ...mid, 150);
  else { sq(sky, g, 240, 410, 210, 350); fill(red, g, 240, 330, 72); tri(green, g, 240, 565, 160, 130); sq(sun, g, 600, 320, 150); gem(violet, g, 600, 510, 150); fill(c, g, 420, 410, 62); }
  if (fine) { gem(sun, g, 240, 330, 60); fill(red, g, 600, 320, 42); fill(amber, g, 600, 510, 32); }
  sides(c, g, 770, 630, 770, 300, 940, 300, 1010, 460, 1110, 460, 1110, 630);
  sides(pale, g, 815, 460, 815, 340, 915, 340, 965, 460);
  flat(coal, g, 90, 625, 1020, 40, 8); fill(sun, g, 1070, 540, 32);
  for (const x of big ? [290, 940] : [230, 420, 940]) tyre(g, x, 680, 92, fine);
}
function plane(g, rng, big, fine) {
  const c = paint(rng, [red, blue, teal, orange]);
  fill(sun, g, 1040, 150, 90);
  puff(g, 220, 190, 100); if (!big) { puff(g, 330, 830, 90); puff(g, 960, 830, 110); }
  sides(c, g, 160, 400, 110, 210, 240, 210, 360, 400);
  sides(amber, g, 560, 400, 480, 200, 610, 200, 760, 400);
  flat(snow, g, 150, 370, 740, 200, 60);
  half(c, g, 880, 470, 100, TAU / 4);
  sides(amber, g, 460, 510, 760, 510, 560, 790, 410, 790);
  tri(c, g, 210, 520, 130, 90);
  half(pale, g, 830, 430, 46);
  for (const x of big ? [360, 560] : [310, 410, 510, 610, 710]) sq(pale, g, x, 435, big ? 100 : 62);
  if (fine) { for (const [x, y] of [[590, 570], [555, 650], [510, 730]]) fill(red, g, x, y, 30); for (const x of [540, 600]) tri(red, g, x + 20, 365, 58, 70); }
}
function boat(g, rng, big, fine) {
  const c = paint(rng, PAINT), a = paint(rng, [red, orange, violet]);
  land(g, true, false, 660, blue);
  if (!big) { puff(g, 200, 200, 95); }
  flat(wood, g, 575, 90, 34, 480, 6);
  sides(a, g, 560, 120, 560, 530, 250, 530); sides(snow, g, 625, 170, 625, 530, 900, 530);
  if (!big) { fill(sun, g, 470, 440, 54); tri(sun, g, 700, 500, 110, 110); }
  if (fine) { tri(blue, g, 470, 465, 52, 50); flat(red, g, 612, 64, 110, 60, 4); }
  sides(c, g, 210, 565, 990, 565, 850, 750, 350, 750);
  for (const x of big ? [600] : [450, 600, 750]) fill(pale, g, x, 655, big ? 56 : 42);
  for (const x of big ? [220, 600, 980] : [150, 330, 510, 690, 870, 1050]) half(pale, g, x, 850, big ? 110 : 78);
  if (fine) { sides(orange, g, 1070, 700, 1130, 660, 1130, 740); fill(orange, g, 1040, 700, 42, 28); }
}
function tractor(g, rng, big, fine) {
  const c = paint(rng, [green, red, blue]);
  land(g, big, fine, 740, wood);
  flat(coal, g, 850, 200, 44, 200, 6);
  if (!big) for (const [x, y, r] of [[880, 150, 34], [930, 90, 44]]) fill(grey, g, x, y, r);
  flat(c, g, 310, 150, 380, 46, 10); flat(c, g, 340, 190, 320, 260, 8); sq(pale, g, 500, 310, 240, 180);
  flat(c, g, 340, 400, 660, 230, 20);
  for (const y of big ? [500] : [450, 510, 570]) flat(sun, g, 780, y - 18, 170, 36, 8);
  if (fine) { for (const x of [600, 670, 740]) tri(sun, g, x - 0, 620, 60, 60); for (let x = 90; x < 1150; x += 130) half(green, g, x, 850, 36); }
  tyre(g, 400, 600, 205, fine); tyre(g, 890, 680, 115, fine);
  if (!big) for (let i = 0; i < 8; i++) { const t = i * TAU / 8; fill(amber, g, 400 + Math.cos(t) * 158, 600 + Math.sin(t) * 158, 22); }
}
function digger(g, rng, big, fine) {
  const c = paint(rng, [amber, orange, sun]);
  land(g, big, fine, 760, sand);
  sides(c, g, 560, 430, 730, 150, 800, 190, 640, 470);
  sides(c, g, 720, 160, 800, 150, 990, 470, 930, 500);
  half(coal, g, 930, 500, 125, Math.PI);
  if (!big) for (const x of [850, 930, 1010]) tri(grey, g, x, 505, 58, 56);
  for (const [x, y] of [[757, 172]]) fill(red, g, x, y, 42);
  flat(c, g, 170, 390, 470, 200, 16); flat(c, g, 330, 190, 250, 220, 12); sq(pale, g, 455, 300, 170, 150);
  if (fine) for (const x of [210, 262, 314]) flat(coal, g, x - 14, 430, 30, 110, 6);
  if (!big) sq(red, g, 480, 490, 180, 90);
  flat(coal, g, 140, 590, 560, 190, 90);
  for (const x of big ? [270, 570] : [240, 420, 600]) { fill(grey, g, x, 685, big ? 74 : 66); if (fine) gem(sun, g, x, 685, 60); }
  tri(brown, g, 1010, 800, 260, 170);
}

const made = (id, title, say, also, behind, draw) => page(id, title, say, ['shapes', ...also], behind, draw);
const beast = ['animals'], motorcar = ['cars', 'vehicles'], ride = ['vehicles'];
const bird = ['birds'];
export const SHAPES = [
  made('shapecat', 'Shape Cat', 'A cat made of shapes!', beast, cream, cat),
  made('shapedog', 'Shape Dog', 'A square dog!', beast, sky, dog),
  made('shaperabbit', 'Shape Rabbit', 'Look at those long ears!', beast, grass, rabbit),
  made('shapeelephant', 'Shape Elephant', 'Half a circle makes an elephant!', beast, sky, elephant),
  made('shapelion', 'Shape Lion', 'A mane of triangles!', beast, sky, lion),
  made('shapefish', 'Shape Fish', 'A fish with a triangle tail!', beast, pale, fish),
  made('shapeturtle', 'Shape Turtle', 'A turtle with a round shell!', beast, sky, turtle),
  made('shapeowl', 'Shape Owl', 'Two big round eyes!', bird, pale, owl),
  made('shapechick', 'Shape Chick', 'A round little chick!', bird, sky, chick),
  made('shapepenguin', 'Shape Penguin', 'A penguin made of shapes!', bird, pale, penguin),
  made('shapeparrot', 'Shape Parrot', 'A parrot with a bright wing!', bird, cream, parrot),
  made('shapeduck', 'Shape Duck', 'Quack! A duck made of shapes!', bird, sky, duck),
  made('shapecar', 'Shape Car', 'A car made of shapes!', motorcar, sky, motor),
  made('shaperacer', 'Shape Racing Car', 'Zoom! A racing car!', motorcar, sky, racer),
  made('shapepolice', 'Shape Police Car', 'Nee-naw! A police car!', motorcar, sky, police),
  made('shapemonster', 'Shape Monster Truck', 'Two enormous wheels!', motorcar, sky, monster),
  made('shapebus', 'Shape Bus', 'Count the square windows!', ride, sky, bus),
  made('shapelorry', 'Shape Lorry', 'A lorry full of shapes!', ride, sky, lorry),
  made('shapeplane', 'Shape Plane', 'Up, up and away!', ride, sky, plane),
  made('shapeboat', 'Shape Boat', 'Two triangle sails!', ride, sky, boat),
  made('shapetractor', 'Shape Tractor', 'One big wheel, one small!', ride, sky, tractor),
  made('shapedigger', 'Shape Digger', 'Dig, dig, dig!', ride, sky, digger),
];
