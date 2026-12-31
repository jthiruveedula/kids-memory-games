// Christmas and New Year.
import { TAU, at, dot, glint, layer, line } from './pen.js';
import { balloon, cloud, fill, flake, flat, form, ground, page, petal, present, sides, smile, star } from './season.js';

const sun = '#ffd646', amber = '#ffb52e', orange = '#ff9a2e', red = '#ee5a50', deep = '#c93a46';
const rose = '#f26088', blush = '#ffb3c0', violet = '#9668d2', lilac = '#c4a1ee';
const blue = '#5c97e8', pale = '#c5e9ff', teal = '#46b7a6', lime = '#b5e05a', green = '#5fbc68', forest = '#3f9a58';
const brown = '#b57c4e', wood = '#d69d62', sand = '#f4dba0', cream = '#fdf0d5', snow = '#fdfdf8', grey = '#cfd8e8', coal = '#6d6f86';
const skin = '#f6c9a0';

// ---- shared bits ----
// A smooth closed shape through the points. A third value of 1 makes a corner.
function blob(colour, g, pts) {
  const n = pts.length, p = i => pts[(i + n) % n];
  form(colour, g, c => {
    c.moveTo(p(0)[0], p(0)[1]);
    for (let i = 0; i < n; i++) {
      const a = p(i - 1), b = p(i), d = p(i + 1), e = p(i + 2), k = b[2] ? 0 : 1 / 6, m = d[2] ? 0 : 1 / 6;
      c.bezierCurveTo(b[0] + (d[0] - a[0]) * k, b[1] + (d[1] - a[1]) * k, d[0] - (e[0] - b[0]) * m, d[1] - (e[1] - b[1]) * m, d[0], d[1]);
    }
  });
}
// A band along the joints, as wide as `w`, with round ends: arms, legs, antlers, streamers.
function limb(colour, g, pts, w) {
  const left = [], right = [], last = pts.length - 1;
  const dir = i => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(last, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  pts.forEach(([x, y], i) => { const [dx, dy] = dir(i), r = w / 2; left.push([x - dy * r, y + dx * r]); right.push([x + dy * r, y - dx * r]); });
  const cap = (i, s) => { const [dx, dy] = dir(i); return [pts[i][0] + dx * w * 0.42 * s, pts[i][1] + dy * w * 0.42 * s]; };
  blob(colour, g, [...left, cap(last, 1), ...right.reverse(), cap(0, -1)]);
}
const curve = (g, x, y, cx, cy, ex, ey) => line(g, p => { p.moveTo(x, y); p.quadraticCurveTo(cx, cy, ex, ey); });
function eye(g, x, y, r) { dot(g, x, y, r); glint(g, x - r * 0.3, y - r * 0.34, r * 0.34); }
const eyes = (g, x, y, gap, r) => { eye(g, x - gap, y, r); eye(g, x + gap, y, r); };
const stars = (g, spots, r, colour = sun) => { for (const [x, y] of spots) star(colour, g, x, y, r); };
const flakes = (g, spots, r) => { for (const [x, y] of spots) flake(g, x, y, r); };
// A cone hat with a bobble, `s` half as wide as its brim.
function partyHat(g, x, y, s, colour, band, turn = 0) {
  at(g, x, y, s, turn, () => {
    sides(colour, g, -s, 0, s, 0, 0, -s * 2.2);
    form(band, g, p => { p.moveTo(-s * 0.66, -s * 0.75); p.lineTo(s * 0.66, -s * 0.75); p.lineTo(s * 0.4, -s * 1.32); p.lineTo(-s * 0.4, -s * 1.32); });
    fill(band, g, 0, -s * 2.3, s * 0.34);
  });
}
// A firework: fat petals round a star.
function burst(g, x, y, r, a, b, n = 7) {
  for (let i = 0; i < n; i++) { const t = i / n * TAU; petal(a, g, x + Math.sin(t) * r * 0.34, y - Math.cos(t) * r * 0.34, r * 0.66, r * 0.25, t); }
  star(b, g, x, y, r * 0.42, n, 0.62);
}
const confetti = (g, spots) => spots.forEach(([x, y], i) => flat([red, sun, teal, violet, lime, rose][i % 6], g, x - 33, y - 24, 66, 48, 16));

// ---- Santa ----
function santa(g, rng, big, fine) {
  ground(pale, g, 790, 14);
  const x = big ? 500 : 560;
  layer(g, 'body');
  // the sack stands behind
  blob(brown, g, [[900, 430], [1060, 500], [1140, 660], [1100, 820], [900, 850], [750, 780], [760, 600], [850, 490]]);
  form(brown, g, p => { p.moveTo(870, 448); p.lineTo(830, 330); p.quadraticCurveTo(905, 370, 990, 330); p.lineTo(940, 448); });
  flat(sun, g, 845, 420, 130, 42, 20);
  if (!big) { flat(teal, g, 990, 610, 100, 100, 16); star(sun, g, 930, 770, 46); }
  for (const d of [-1, 1]) { limb(deep, g, [[x + d * 85, 700], [x + d * 90, 790]], 110); blob(coal, g, [[x + d * 35, 772], [x + d * 145, 772], [x + d * 205, 830], [x + d * 180, 862, 1], [x + d * 35, 862, 1]]); }
  // one arm waves, the other holds the sack
  layer(g, 'part', [x - 150, 500, -0.14, 0]);
  limb(red, g, [[x - 140, 500], [x - 270, 470], [x - 325, 350]], 112);
  fill(green, g, x - 335, 285, 62, 70, -0.3); fill(green, g, x - 278, 300, 24, 40, 0.7);
  limb(snow, g, [[x - 368, 358], [x - 285, 372]], 62);
  layer(g);
  blob(red, g, [[x - 130, 420], [x + 130, 420], [x + 225, 590], [x + 210, 740], [x, 765], [x - 210, 740], [x - 225, 590]]);
  blob(snow, g, [[x - 38, 440], [x + 38, 440], [x + 34, 745], [x - 34, 745]]);
  blob(snow, g, [[x - 222, 690], [x, 718], [x + 222, 690], [x + 215, 750], [x, 778], [x - 215, 750]]);
  flat(coal, g, x - 222, 595, 444, 70, 18);
  flat(sun, g, x - 62, 583, 124, 94, 18); flat(snow, g, x - 30, 610, 60, 40, 8);
  limb(red, g, [[x + 140, 500], [x + 250, 580], [x + 318, 520]], 112);
  limb(snow, g, [[x + 280, 488], [x + 356, 546]], 58);
  fill(green, g, x + 345, 462, 62, 66, 0.3); fill(green, g, x + 286, 455, 24, 42, -0.7);
  // head
  for (const d of [-1, 1]) fill(skin, g, x + d * 140, 285, 40, 46);
  fill(skin, g, x, 285, 140, 135);
  blob(snow, g, [[x - 140, 300], [x - 80, 345], [x, 325], [x + 80, 345], [x + 140, 300], [x + 185, 390], [x + 130, 420], [x + 140, 490], [x + 62, 490], [x, 560], [x - 62, 490], [x - 140, 490], [x - 130, 420], [x - 185, 390]]);
  form(red, g, p => { p.moveTo(x - 150, 205); p.bezierCurveTo(x - 135, 40, x + 60, -5, x + 170, 80); p.quadraticCurveTo(x + 270, 130, x + 270, 250); p.lineTo(x + 205, 255); p.quadraticCurveTo(x + 190, 175, x + 150, 205); });
  fill(snow, g, x + 240, 275, 55);
  flat(snow, g, x - 172, 172, 344, 66, 33);
  eyes(g, x, 272, 56, 19);
  for (const d of [-1, 1]) curve(g, x + d * 32, 248, x + d * 58, 234, x + d * 86, 248);
  for (const d of [-1, 1]) fill(blush, g, x + d * 94, 320, 28, 22);
  form(rose, g, p => { p.moveTo(x - 48, 395); p.quadraticCurveTo(x, 470, x + 48, 395); });
  for (const d of [-1, 1]) blob(snow, g, [[x, 350], [x + d * 70, 335], [x + d * 135, 368], [x + d * 160, 345], [x + d * 140, 420], [x + d * 70, 410], [x + d * 10, 395]]);
  fill(rose, g, x, 333, 40, 34);
  layer(g);
  if (!big) {
    present(g, 150, 850, 170, 140, green, sun);
    flakes(g, [[110, 110], [1090, 120], [1080, 300], [120, 540]], 50);
    stars(g, [[250, 80], [900, 110]], 44);
  }
  if (fine) {
    present(g, 290, 872, 90, 84, violet, lime);
    flakes(g, [[860, 250], [300, 180], [330, 600], [1130, 440], [70, 240], [70, 380]], 34);
    stars(g, [[760, 70], [1000, 230], [80, 640]], 34);
  }
}

// ---- reindeer ----
function reindeer(g, rng, big, fine) {
  ground(pale, g, 770, 16);
  if (!big) for (const [x, y, s] of [[150, 780, 150], [1050, 780, 170]]) {
    flat(brown, g, x - 24, y - 40, 48, 90, 6);
    sides(forest, g, x - s * 0.8, y - 20, x, y - s * 1.6, x + s * 0.8, y - 20);
    sides(forest, g, x - s * 0.6, y - s, x, y - s * 2.3, x + s * 0.6, y - s);
    star(sun, g, x, y - s * 2.3, 36);
  }
  const x = 600;
  layer(g, 'body');
  for (const d of [-1, 1]) {
    limb(sand, g, [[x + d * 70, 240], [x + d * 160, 150], [x + d * 180, 55]], 54);
    limb(sand, g, [[x + d * 150, 165], [x + d * 270, 135], [x + d * 300, 70]], 48);
    if (!big) limb(sand, g, [[x + d * 115, 200], [x + d * 215, 228], [x + d * 300, 200]], 42);
  }
  for (const d of [-1, 1]) { petal(brown, g, x + d * 115, 325, 190, 66, d * 1.35); petal(blush, g, x + d * 160, 315, 115, 35, d * 1.35); }
  blob(brown, g, [[x - 110, 480], [x + 110, 480], [x + 180, 620], [x + 170, 760], [x, 795], [x - 170, 760], [x - 180, 620]]);
  blob(cream, g, [[x, 510], [x + 85, 620], [x, 750], [x - 85, 620]]);
  for (const d of [-1, 1]) {
    limb(brown, g, [[x + d * 140, 700], [x + d * 160, 820]], 90);
    flat(coal, g, x + d * 162 - 55, 800, 110, 62, 24);
    limb(brown, g, [[x + d * 60, 660], [x + d * 66, 810]], 80);
    flat(coal, g, x + d * 68 - 48, 795, 96, 72, 24);
  }
  blob(brown, g, [[x, 190], [x + 125, 225], [x + 165, 350], [x + 120, 470], [x, 520], [x - 120, 470], [x - 165, 350], [x - 125, 225]]);
  blob(cream, g, [[x, 385], [x + 105, 420], [x + 90, 495], [x, 528], [x - 90, 495], [x - 105, 420]]);
  blob(wood, g, [[x - 55, 205], [x, 130], [x + 55, 205], [x, 235]]);
  eyes(g, x, 315, 66, 26);
  for (const d of [-1, 1]) fill(blush, g, x + d * 112, 380, 30, 22);
  fill(coal, g, x, 420, 58, 40); glint(g, x - 22, 406, 12);
  smile(g, x, 455, 48);
  // scarf and bell
  blob(red, g, [[x - 130, 490], [x, 540], [x + 130, 490], [x + 150, 545], [x, 605], [x - 150, 545]]);
  blob(red, g, [[x + 70, 570], [x + 160, 545], [x + 215, 700, 1], [x + 125, 720, 1]]);
  if (!big) sides(snow, g, x + 108, 640, x + 190, 618, x + 204, 660, x + 118, 684);
  fill(sun, g, x - 20, 640, 50, 48); dot(g, x - 20, 658, 11); line(g, p => { p.moveTo(x - 68, 640); p.lineTo(x + 28, 640); });
  layer(g);
  if (!big) { flakes(g, [[120, 110], [1080, 120], [330, 420], [890, 420]], 50); cloud(g, 170, 270, 75); }
  if (fine) {
    flakes(g, [[80, 320], [1120, 320], [290, 640], [900, 610], [340, 90], [860, 90], [1010, 250]], 34);
    stars(g, [[240, 190], [960, 390]], 36);
    present(g, 350, 862, 120, 96, violet, sun); present(g, 860, 866, 130, 90, teal, rose);
  }
}

// ---- sleigh full of presents ----
function sleigh(g, rng, big, fine) {
  ground(pale, g, 780, 14);
  // runner and struts
  for (const x of [330, 700]) flat(wood, g, x, 650, 56, 150, 8);
  limb(sun, g, [[150, 800], [300, 815], [700, 815], [930, 800], [1050, 730], [1020, 655], [960, 675]], 44);
  // the load
  present(g, 360, 540, 200, 230, teal, sun);
  present(g, 600, 540, 230, 170, violet, lime);
  present(g, 810, 540, 150, 250, green, rose);
  if (!big) {
    present(g, 480, 320, 140, 120, rose, sun);
    fill(amber, g, 670, 330, 70); line(g, p => p.ellipse(670, 330, 30, 70, 0, 0, TAU));
    for (const d of [-1, 1]) fill(brown, g, 270 + d * 48, 300, 30); fill(brown, g, 270, 350, 70, 68); eyes(g, 270, 335, 26, 10); fill(cream, g, 270, 378, 32, 24); dot(g, 270, 370, 9);
  }
  // the body, curled at the front
  form(red, g, p => { p.moveTo(130, 420); p.quadraticCurveTo(200, 390, 235, 440); p.quadraticCurveTo(300, 540, 420, 520); p.lineTo(880, 520); p.quadraticCurveTo(900, 420, 1000, 400); p.quadraticCurveTo(1100, 395, 1090, 480); p.quadraticCurveTo(1080, 530, 1030, 515); p.quadraticCurveTo(1060, 450, 990, 470); p.quadraticCurveTo(980, 700, 800, 710); p.lineTo(300, 710); p.quadraticCurveTo(120, 690, 130, 420); });
  form(sun, g, p => { p.moveTo(250, 570); p.quadraticCurveTo(330, 615, 450, 600); p.lineTo(930, 600); p.lineTo(915, 640); p.lineTo(440, 640); p.quadraticCurveTo(300, 655, 240, 610); });
  if (!big) for (const x of [380, 540, 700, 850]) star(snow, g, x, 672, 30);
  else star(sun, g, 570, 665, 40);
  if (!big) { flakes(g, [[110, 130], [1090, 140], [1110, 320], [90, 300]], 50); cloud(g, 860, 120, 85); stars(g, [[250, 150], [720, 100]], 46); }
  if (fine) {
    flakes(g, [[400, 120], [560, 90], [1000, 250], [120, 620], [1125, 590], [200, 240]], 32);
    present(g, 100, 868, 90, 80, blue, sun); present(g, 1120, 872, 90, 90, orange, teal);
    stars(g, [[500, 160], [960, 90], [80, 480]], 32);
    for (const x of [420, 560, 700]) fill(lime, g, x, 872 - 34, 34, 30);
  }
}

// ---- stockings on the shelf ----
function stocking(g, x, y, s, colour, trim, kind) {
  const leg = p => { p.moveTo(x - s * 0.6, y); p.lineTo(x + s * 0.5, y); p.lineTo(x + s * 0.5, y + s * 1.55); p.bezierCurveTo(x + s * 0.55, y + s * 2.5, x - s * 0.2, y + s * 2.75, x - s * 0.85, y + s * 2.55); p.bezierCurveTo(x - s * 1.35, y + s * 2.35, x - s * 1.2, y + s * 1.75, x - s * 0.75, y + s * 1.75); p.quadraticCurveTo(x - s * 0.55, y + s * 1.7, x - s * 0.6, y + s * 1.4); };
  form(colour, g, leg);
  g.save(); g.beginPath(); leg(g); g.closePath(); g.clip();
  fill(trim, g, x - s * 1.05, y + s * 2.22, s * 0.5, s * 0.55);
  fill(trim, g, x + s * 0.55, y + s * 1.88, s * 0.42);
  if (kind === 1) for (const k of [0.65, 1.2]) flat(trim, g, x - s * 1.4, y + s * k, s * 2.8, s * 0.3, 2);
  g.restore(); g.beginPath(); leg(g); g.closePath(); g.stroke();
  if (kind === 0) star(trim, g, x - s * 0.05, y + s * 0.98, s * 0.45);
  if (kind === 2) for (const [dx, dy] of [[-0.25, 0.65], [0.16, 1.15], [-0.25, 1.6]]) fill(trim, g, x + dx * s, y + dy * s, s * 0.2);
  flat(snow, g, x - s * 0.72, y - s * 0.15, s * 1.34, s * 0.46, s * 0.2);
}
function candy(g, x, y, s, fine) {
  limb(snow, g, [[x, y + s], [x, y - s * 0.3], [x + s * 0.2, y - s * 0.8], [x + s * 0.7, y - s * 0.75], [x + s * 0.8, y - s * 0.25]], s * 0.42);
  if (fine) for (const k of [-0.15, 0.4]) flat(red, g, x - s * 0.21, y + s * k, s * 0.42, s * 0.26, 4);
}
function stockings(g, rng, big, fine) {
  const s = big ? 165 : 150, xs = [260, 640, 1010], y = big ? 270 : 330;
  // what peeps out
  candy(g, xs[0] - 30, y - s * 0.45, s * 0.6, fine);
  for (const d of [-1, 1]) fill(brown, g, xs[1] + d * 58, y - 164, 34);
  fill(brown, g, xs[1], y - 104, 84, 82); eyes(g, xs[1], y - 128, 30, 12); fill(cream, g, xs[1], y - 86, 40, 28); dot(g, xs[1], y - 96, 11);
  present(g, xs[2] - 10, y + 10, 100, 130, teal, sun);
  flat(wood, g, 40, y - 62, 1120, 60, 14);
  xs.forEach((x, i) => { line(g, p => { p.moveTo(x - 15, y - 4); p.lineTo(x - 15, y - 26); }); stocking(g, x, y, s, [red, green, blue][i], [sun, snow, lilac][i], i); });
  if (!big) {
    for (const x of [130, 450, 830]) { petal(forest, g, x, y - 62, 120, 40, -0.9); petal(forest, g, x, y - 62, 120, 40, 0.9); fill(red, g, x, y - 66, 28); }
    flat(snow, g, 850, 70, 70, 110, 10); form(orange, g, p => { p.moveTo(885, 24); p.quadraticCurveTo(935, 66, 885, 70); p.quadraticCurveTo(835, 66, 885, 24); });
    flat(snow, g, 320, 70, 70, 110, 10); form(orange, g, p => { p.moveTo(355, 24); p.quadraticCurveTo(405, 66, 355, 70); p.quadraticCurveTo(305, 66, 355, 24); });
    present(g, 450, 876, 170, 90, violet, sun); present(g, 830, 876, 150, 100, rose, lime);
  }
  if (fine) {
    stars(g, [[110, 100], [520, 90], [700, 120], [1100, 110]], 44);
    flakes(g, [[190, 180], [1020, 190], [620, 60]], 32);
    present(g, 120, 870, 120, 110, orange, teal); present(g, 1080, 870, 120, 120, teal, rose);
  }
}

// ---- a great big snowman ----
function bigsnowman(g, rng, big, fine) {
  ground(pale, g, 800, 14);
  const x = 600;
  if (!big) for (const [px, s] of [[160, 150], [1040, 170]]) {
    flat(brown, g, px - 22, 760, 44, 70, 6);
    sides(forest, g, px - s * 0.8, 780, px, 780 - s * 1.7, px + s * 0.8, 780);
    sides(forest, g, px - s * 0.58, 780 - s, px, 780 - s * 2.4, px + s * 0.58, 780 - s);
  }
  for (const d of [-1, 1]) {
    limb(wood, g, [[x + d * 150, 480], [x + d * 330, 390]], 44);
    limb(wood, g, [[x + d * 290, 410], [x + d * 300, 320]], 34);
  }
  fill(snow, g, x, 660, 235, 200);
  fill(snow, g, x, 455, 180, 150);
  fill(snow, g, x, 245, 135, 125);
  for (const y of big ? [480, 620] : [470, 560, 660]) fill(coal, g, x, y, 32);
  eyes(g, x, 222, 50, 20);
  sides(orange, g, x - 15, 248, x + 150, 290, x - 15, 298);
  for (const [dx, dy] of [[-66, 312], [-34, 334], [6, 340], [44, 328]]) dot(g, x + dx, dy, 9);
  blob(red, g, [[x - 130, 335], [x, 362], [x + 130, 335], [x + 145, 390], [x, 420], [x - 145, 390]]);
  blob(red, g, [[x - 125, 385], [x - 45, 400], [x - 70, 560, 1], [x - 160, 540, 1]]);
  flat(violet, g, x - 100, 40, 200, 115, 22);
  flat(sun, g, x - 100, 108, 200, 40, 6);
  flat(violet, g, x - 160, 140, 320, 46, 23);
  if (big) { flake(g, 150, 180, 90); flake(g, 1050, 190, 90); return; }
  flakes(g, [[120, 120], [1080, 120], [300, 210], [900, 200]], 52);
  // a robin friend
  fill(brown, g, 930, 334, 56, 46); fill(red, g, 915, 345, 34, 30); eye(g, 905, 320, 9); sides(amber, g, 878, 318, 840, 332, 880, 342);
  present(g, 320, 862, 130, 100, teal, sun); present(g, 880, 862, 130, 100, rose, lime);
  if (fine) {
    flakes(g, [[90, 270], [1110, 280], [260, 80], [930, 80], [300, 520], [920, 520], [400, 130]], 32);
    stars(g, [[220, 340], [990, 450]], 36);
    for (const [px, py] of [[130, 700], [190, 610], [1000, 690], [1070, 590], [160, 530], [1040, 500]]) fill([red, sun, blue][(px + py) % 3], g, px, py, 24);
  }
}

// ---- the toy workshop ----
function toyshop(g, rng, big, fine) {
  flat(cream, g, 24, 24, 1152, 852, 10);
  // two shelves of toys
  for (const y of [250, 470]) flat(wood, g, 60, y, 700, 36, 8);
  // teddy
  for (const d of [-1, 1]) fill(brown, g, 150 + d * 45, 96, 28);
  fill(brown, g, 150, 140, 62, 58); eyes(g, 150, 128, 22, 9); fill(cream, g, 150, 164, 30, 22); dot(g, 150, 156, 8);
  fill(brown, g, 150, 222, 62, 34);
  // drum
  flat(red, g, 265, 160, 130, 90, 8); fill(cream, g, 330, 160, 65, 22);
  sides(sun, g, 265, 176, 298, 240, 330, 190, 362, 240, 395, 176, 395, 200, 362, 250, 298, 250, 265, 200);
  // rocket
  sides(red, g, 455, 250, 440, 190, 480, 200); sides(red, g, 565, 250, 580, 190, 540, 200);
  form(blue, g, p => { p.moveTo(470, 250); p.quadraticCurveTo(440, 130, 510, 45); p.quadraticCurveTo(580, 130, 550, 250); });
  fill(snow, g, 510, 138, 28);
  // ball and blocks
  fill(teal, g, 660, 190, 62); star(sun, g, 660, 190, 36);
  flat(green, g, 90, 390, 80, 80, 8); flat(rose, g, 174, 390, 80, 80, 8); flat(sun, g, 130, 310, 80, 80, 8);
  fill(snow, g, 130, 430, 22); sides(snow, g, 214, 408, 236, 450, 192, 450); star(red, g, 170, 350, 28);
  // duck
  fill(sun, g, 370, 430, 78, 42); fill(sun, g, 420, 368, 44); sides(orange, g, 455, 358, 505, 372, 455, 390); eye(g, 430, 358, 8); petal(amber, g, 390, 425, 80, 26, -1.45);
  // spinning top
  flat(brown, g, 596, 312, 24, 50, 8);
  form(violet, g, p => { p.moveTo(540, 380); p.quadraticCurveTo(608, 345, 676, 380); p.lineTo(608, 470); });
  flat(lime, g, 536, 374, 144, 30, 12);
  // the window
  flat(wood, g, 820, 60, 320, 300, 18);
  for (const [a, b] of [[842, 82], [988, 82], [842, 218], [988, 218]]) flat(blue, g, a, b, 130, 120, 6);
  flake(g, 905, 140, 40); flake(g, 1052, 278, 40); star(sun, g, 1052, 142, 40);
  // the bench, a train and a rocking horse
  flat(brown, g, 40, 660, 700, 44, 10);
  for (const x of [80, 660]) flat(brown, g, x, 704, 40, 165, 6);
  flat(red, g, 90, 560, 150, 70, 10); flat(blue, g, 170, 505, 80, 125, 8); flat(sun, g, 190, 525, 42, 40, 6); flat(coal, g, 108, 515, 36, 48, 6);
  flat(green, g, 265, 570, 130, 60, 10); flat(violet, g, 420, 570, 130, 60, 10);
  for (const [x, c] of [[125, sun], [205, sun], [295, amber], [365, amber], [450, rose], [520, rose]]) { fill(c, g, x, 632, 28); dot(g, x, 632, 7); }
  for (const [x, c] of [[300, orange], [355, lime], [455, sun], [515, teal]]) fill(c, g, x, 548, 26);
  // paint pots
  for (const [x, c] of [[580, rose], [655, teal]]) { flat(grey, g, x, 596, 58, 64, 6); fill(c, g, x + 29, 596, 29, 12); }
  limb(wood, g, [[612, 585], [590, 525]], 22); fill(coal, g, 586, 512, 18, 26, -0.35);
  form(red, g, p => { p.moveTo(785, 780); p.quadraticCurveTo(960, 900, 1140, 780); p.quadraticCurveTo(960, 835, 785, 780); });
  for (const x of [860, 1040]) limb(cream, g, [[x, 690], [x + (x < 900 ? -20 : 20), 800]], 40);
  petal(brown, g, 850, 650, 110, 34, -2.0);
  fill(cream, g, 950, 660, 135, 70);
  blob(cream, g, [[1000, 630], [1030, 500], [1085, 470], [1150, 540], [1140, 580], [1085, 570], [1070, 660]]);
  petal(brown, g, 1062, 492, 70, 28, 0.2); eye(g, 1088, 520, 10);
  limb(brown, g, [[1035, 488], [1005, 545], [995, 615]], 40);
  flat(red, g, 900, 592, 90, 50, 18);
  if (!big) { for (const x of [440, 540, 640, 740]) sides([red, green, sun, blue][x % 4], g, x, 30, x + 70, 30, x + 35, 90); line(g, p => { p.moveTo(420, 30); p.lineTo(800, 30); }); }
  if (fine) {
    for (const x of [850, 930, 1010, 1090]) fill([red, sun, teal, violet][(x - 850) / 80], g, x, 405, 30, 36);
    flat(wood, g, 815, 362, 330, 14, 6);
    stars(g, [[790, 130], [785, 270], [760, 560], [60, 120], [650, 90]], 30);
    for (const x of [200, 330, 460]) flat([teal, rose, sun][x % 3], g, x, 760, 90, 90, 10);
  }
}

// ---- midnight ----
// Fat rounded numbers on a box 100 wide and 160 high: an outline, then the holes.
const move = (...a) => p => p.moveTo(...a), to = (...a) => p => p.lineTo(...a), bend = (...a) => p => p.bezierCurveTo(...a);
const run = steps => p => steps.forEach(s => s(p));
const oval = (x, y, rx, ry) => p => p.ellipse(x, y, rx, ry, 0, 0, TAU);
const SIX = [run([move(78, 0), bend(30, 14, 0, 62, 0, 106), bend(0, 180, 104, 180, 104, 108), bend(104, 66, 72, 50, 42, 60), bend(52, 44, 68, 36, 92, 32), to(78, 0)]), oval(52, 110, 20, 20)];
const GLYPH = [
  [run([move(50, 0), bend(-16, 0, -16, 160, 50, 160), bend(116, 160, 116, 0, 50, 0)]), oval(50, 80, 19, 44)],
  [run([move(16, 26), to(52, 0), to(76, 0), to(76, 126), to(100, 126), to(100, 160), to(14, 160), to(14, 126), to(40, 126), to(40, 44), to(16, 60)])],
  [run([move(0, 48), bend(0, -16, 100, -16, 100, 46), bend(100, 78, 76, 94, 48, 126), to(100, 126), to(100, 160), to(0, 160), to(0, 130), bend(44, 90, 66, 68, 66, 48), bend(66, 24, 34, 24, 34, 50)])],
  [run([move(4, 30), bend(24, -10, 100, -10, 98, 44), bend(98, 62, 88, 74, 76, 78), bend(92, 84, 102, 98, 102, 112), bend(102, 172, 22, 174, 0, 128), to(30, 112), bend(42, 134, 68, 132, 68, 110), bend(68, 94, 52, 92, 34, 94), to(34, 64), bend(52, 66, 66, 60, 66, 46), bend(66, 28, 40, 24, 30, 46)])],
  [run([move(56, 0), to(92, 0), to(92, 96), to(108, 96), to(108, 128), to(92, 128), to(92, 160), to(56, 160), to(56, 128), to(0, 128), to(0, 100)]), run([move(56, 52), to(56, 96), to(28, 96)])],
  [run([move(10, 0), to(94, 0), to(94, 32), to(42, 32), to(40, 58), bend(72, 46, 102, 68, 102, 108), bend(102, 170, 24, 176, 0, 134), to(28, 114), bend(40, 136, 68, 134, 68, 108), bend(68, 86, 40, 82, 26, 96), to(4, 88)])],
  SIX,
  [run([move(0, 0), to(102, 0), to(102, 30), to(60, 160), to(22, 160), to(64, 34), to(0, 34)])],
  [run([move(50, 0), bend(102, 0, 114, 58, 78, 78), bend(118, 94, 110, 162, 50, 162), bend(-10, 162, -18, 94, 22, 78), bend(-14, 58, -2, 0, 50, 0)]), oval(50, 43, 16, 17), oval(50, 118, 19, 19)],
  SIX,
];
/** A number with its top left corner at x, y, `s` times the box. 9 is a 6 turned over. */
function digit(g, n, x, y, s, colour, hole) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth /= s;
  if (n === 9) { g.translate(104, 162); g.rotate(Math.PI); }
  GLYPH[n].forEach((path, i) => form(i ? hole : colour, g, path));
  g.restore();
}
function midnight(g, rng, big, fine) {
  const x = 600, y = 480, R = 340;
  for (const d of [-1, 1]) limb(sun, g, [[x + d * 200, 740], [x + d * 270, 840]], 70);
  flat(sun, g, x - 30, 70, 60, 90, 20); fill(amber, g, x, 75, 45, 34);
  for (const d of [-1, 1]) at(g, x + d * 250, 200, 1, d * 0.7, () => { form(amber, g, p => { p.moveTo(-115, 30); p.bezierCurveTo(-115, -130, 115, -130, 115, 30); }); fill(sun, g, 0, -92, 22); });
  fill(red, g, x, y, R);
  fill(cream, g, x, y, R - 52);
  const n = (v, cx, cy, c) => { const s = big ? 0.62 : 0.52; digit(g, v, cx - 52 * s, cy - 80 * s, s, c, snow); };
  if (big) { n(1, x - 34, y - 214, blue); n(2, x + 40, y - 214, blue); }
  else { n(1, x - 30, y - 232, blue); n(2, x + 34, y - 232, blue); }
  n(3, x + 226, y, green); n(6, x, y + 224, violet); n(9, x - 226, y, orange);
  if (!big) for (let i = 1; i < 12; i++) if (i % 3) fill([rose, teal][i % 2], g, x + Math.sin(i / 12 * TAU) * 235, y - Math.cos(i / 12 * TAU) * 235, 25);
  // both hands point straight up
  sides(coal, g, x - 20, y, x - 20, y - 116, x - 36, y - 116, x, y - 154, x + 36, y - 116, x + 20, y - 116, x + 20, y);
  limb(teal, g, [[x, y], [x + 4, y - 84]], 66);
  eyes(g, x, y + 62, 72, 20);
  smile(g, x, y + 100, 60);
  for (const d of [-1, 1]) fill(blush, g, x + d * 132, y + 108, 36, 26);
  fill(sun, g, x, y, 42);
  if (big) { stars(g, [[110, 140], [1090, 140]], 80); return; }
  burst(g, 130, 160, 100, rose, sun); burst(g, 1070, 160, 100, teal, amber);
  partyHat(g, 130, 850, 80, violet, sun, -0.15); partyHat(g, 1070, 850, 80, green, rose, 0.15);
  stars(g, [[330, 80], [870, 80], [120, 450], [1080, 450]], 48);
  if (fine) {
    burst(g, 120, 620, 72, violet, lime, 6); burst(g, 1080, 620, 72, orange, sun, 6);
    confetti(g, [[250, 330], [950, 330], [230, 560], [970, 560], [80, 320], [1120, 320], [330, 850], [870, 850], [480, 860], [720, 860]]);
  }
}

// ---- party animals ----
function feet(g, x, y, s, colour) { for (const d of [-1, 1]) fill(colour, g, x + d * s * 0.55, y - s * 0.18, s * 0.42, s * 0.24); }
function friend(g, x, y, s, kind, coat, inner, hat, band, fine, simple) {
  const head = y - s * 1.75;
  if (kind === 'bunny') for (const d of [-1, 1]) { petal(coat, g, x + d * s * 0.5, head - s * 0.35, s * 1.25, s * 0.38, d * 0.42); petal(inner, g, x + d * s * 0.64, head - s * 0.65, s * 0.75, s * 0.18, d * 0.42); }
  if (kind === 'bear') for (const d of [-1, 1]) { fill(coat, g, x + d * s * 0.7, head - s * 0.56, s * 0.34); fill(inner, g, x + d * s * 0.73, head - s * 0.59, s * 0.17); }
  if (kind === 'cat') for (const d of [-1, 1]) { sides(coat, g, x + d * s * 0.9, head, x + d * s * 0.86, head - s * 1.05, x + d * s * 0.2, head - s * 0.68); sides(inner, g, x + d * s * 0.76, head - s * 0.4, x + d * s * 0.72, head - s * 0.8, x + d * s * 0.42, head - s * 0.6); }
  fill(coat, g, x, y - s * 0.72, s * 0.78, s * 0.72);
  fill(inner, g, x, y - s * 0.62, s * 0.44, s * 0.45);
  feet(g, x, y, s, coat);
  for (const d of [-1, 1]) limb(coat, g, [[x + d * s * 0.6, y - s], [x + d * s * 0.92, y - s * 0.62]], s * 0.34);
  fill(coat, g, x, head, s * 0.92, s * 0.8);
  fill(inner, g, x, head + s * 0.3, s * 0.45, s * 0.34);
  eyes(g, x, head - s * 0.08, s * 0.34, s * 0.12);
  fill(rose, g, x, head + s * 0.18, s * 0.13, s * 0.09);
  smile(g, x, head + s * 0.34, s * 0.3);
  if (!simple) for (const d of [-1, 1]) fill(blush, g, x + d * s * 0.62, head + s * 0.22, s * 0.16, s * 0.12);
  partyHat(g, x, head - s * 0.72, s * 0.4, hat, band);
  if (fine) flat(hat, g, x - s * 0.34, y - s * 1.1, s * 0.68, s * 0.2, s * 0.08);
}
function partyanimals(g, rng, big, fine) {
  ground(wood, g, 800, 14);
  layer(g, 'body');
  if (big) {
    friend(g, 370, 840, 235, 'bear', brown, cream, violet, sun, false, true);
    friend(g, 850, 840, 205, 'bunny', grey, blush, teal, rose, false, true);
  } else {
    friend(g, 250, 830, 165, 'bunny', grey, blush, teal, rose, fine);
    friend(g, 950, 830, 165, 'cat', orange, cream, green, sun, fine);
    friend(g, 600, 850, 200, 'bear', brown, cream, violet, sun, fine);
  }
  layer(g);
  if (big) { stars(g, [[110, 130], [1090, 130]], 75); return; }
  balloon(g, 90, 200, 70, red); balloon(g, 1110, 200, 70, blue); balloon(g, 420, 150, 62, sun); balloon(g, 780, 150, 62, lime);
  confetti(g, [[250, 90], [600, 90], [950, 90], [600, 210], [80, 390], [1120, 390]]);
  if (fine) {
    confetti(g, [[320, 250], [880, 250], [170, 370], [1030, 370], [420, 860], [800, 860]]);
    stars(g, [[500, 290], [700, 290], [80, 690], [1120, 690]], 34);
  }
}

// ---- balloons and streamers ----
function ribbon(g, x, y, len, sway, colour, w) {
  const pts = Array.from({ length: 9 }, (_, i) => [x + Math.sin(i * Math.PI / 2) * sway, y + i * len / 8]);
  limb(colour, g, pts, w);
}
function balloons(g, rng, big, fine) {
  if (big) {
    ribbon(g, 90, 80, 720, 36, teal, 56); ribbon(g, 1110, 80, 720, -36, rose, 56);
    balloon(g, 360, 350, 165, red); balloon(g, 840, 340, 165, blue); balloon(g, 600, 250, 165, sun);
    return;
  }
  ribbon(g, 70, 60, 700, 28, teal, 46); ribbon(g, 1130, 60, 700, -28, rose, 46);
  ribbon(g, 190, 420, 400, -24, sun, 40); ribbon(g, 1010, 420, 400, 24, lime, 40);
  const bunch = [[330, 390, red], [870, 390, blue], [480, 260, teal], [720, 260, violet], [600, 390, sun]];
  for (const [x, y] of bunch) line(g, p => { p.moveTo(x, y + 130); p.quadraticCurveTo(x + (x - 600) * 0.1, 640, 600, 760); });
  for (const [x, y, c] of bunch) balloon(g, x, y, 112, c);
  for (const d of [-1, 1]) sides(rose, g, 600, 760, 600 + d * 110, 715, 600 + d * 110, 815);
  fill(sun, g, 600, 760, 32);
  stars(g, [[240, 120], [960, 120]], 56);
  confetti(g, [[390, 90], [600, 80], [810, 90], [330, 700], [880, 700], [440, 840], [760, 840]]);
  if (fine) {
    for (const [x, y, c] of [[330, 390, sun], [870, 390, lime], [600, 390, orange]]) star(c, g, x, y - 10, 58);
    for (const [x, y] of [[480, 260], [720, 260]]) for (const k of [-36, 36]) fill(snow, g, x, y + k, 28);
    partyHat(g, 250, 865, 70, violet, sun); partyHat(g, 950, 865, 70, green, amber);
    confetti(g, [[130, 250], [1070, 250], [200, 340], [1000, 340], [600, 860]]);
  }
}

// ---- the new year's number ----
/** The year being welcomed: the next one all December, this one the rest of the time. */
export const newYear = date => date.getFullYear() + (date.getMonth() === 11 ? 1 : 0);
function number(year) {
  return (g, rng, big, fine) => {
    const s = 2.4, w = 104 * s, gap = 36, left = (1200 - 4 * w - 3 * gap) / 2, top = big ? 270 : 300;
    const colours = [red, blue, green, violet];
    [...String(year)].forEach((c, i) => digit(g, +c, left + i * (w + gap), top, s, colours[i], sun));
    if (big) { stars(g, [[190, 140], [600, 140], [1010, 140]], 90); ground(teal, g, 770, 14); return; }
    ground(wood, g, 770, 14);
    partyHat(g, left + w / 2, top - 6, 62, teal, sun, -0.12); partyHat(g, left + 3 * (w + gap) + w / 2, top - 6, 62, rose, lime, 0.12);
    burst(g, 420, 150, 115, rose, sun); burst(g, 790, 140, 105, teal, amber);
    balloon(g, 80, 130, 56, amber); balloon(g, 1120, 130, 56, lime);
    present(g, 150, 872, 150, 90, violet, sun); present(g, 1050, 872, 150, 90, blue, rose);
    stars(g, [[360, 790], [600, 800], [840, 790]], 56);
    if (fine) {
      burst(g, 605, 228, 68, violet, lime, 6); burst(g, 220, 220, 70, orange, sun, 6); burst(g, 990, 220, 70, violet, lilac, 6);
      confetti(g, [[270, 80], [600, 70], [930, 70], [480, 740], [720, 740], [300, 858], [900, 858], [480, 862], [720, 862]]);
    }
  };
}
const LETTERS = 'abcdefghij';
const newyear = { when: ['newyear'] };
const christmas = { when: ['christmas'] };
// The year is spelt into the id, so a saved picture always reopens with the number it was coloured on.
export function yearPage(year) {
  const id = 'year' + [...String(year)].map(c => LETTERS[c]).join('');
  return page(id, `New Year ${year}`, `Happy New Year ${year}!`, ['festivals'], '#6f76b5', number(year), { ...newyear, steady: true });
}
export function yearKind(id) {
  const m = /^year([a-j]{4})$/.exec(id);
  return m && yearPage([...m[1]].map(c => LETTERS.indexOf(c)).join(''));
}
export const FESTIVE = [
  page('santa', 'Santa', 'Santa is waving hello!', ['festivals'], '#cfe0ff', santa, { ...christmas, moves: 'hop' }),
  page('reindeer', 'Reindeer', 'A reindeer with big antlers!', ['festivals', 'animals'], '#8e9ad1', reindeer, { ...christmas, moves: 'hop' }),
  page('sleigh', 'Sleigh of Presents', 'A sleigh full of presents!', ['festivals'], '#8e9ad1', sleigh, christmas),
  page('stockings', 'Christmas Stockings', 'Stockings hung up to fill!', ['festivals'], '#f7d9c4', stockings, christmas),
  page('bigsnowman', 'Big Snowman', 'What a big snowman!', ['festivals', 'seasons'], '#9fc4ee', bigsnowman, christmas),
  page('toyshop', 'Toy Workshop', 'So many toys to paint!', ['festivals'], '#cfe0ff', toyshop, { ...christmas, from: 'B' }),
  page('midnight', 'Midnight Clock', 'Tick tock, it is midnight!', ['festivals'], '#6f76b5', midnight, newyear),
  page('partyanimals', 'Party Animals', 'Party time!', ['festivals', 'animals'], cream, partyanimals, { ...newyear, moves: 'hop' }),
  page('streamers', 'Balloons and Streamers', 'Balloons for the party!', ['festivals'], '#cfe6ff', balloons, newyear),
];
