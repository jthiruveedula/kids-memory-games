// Wonders of the world: famous places people built, and famous places in nature.
import { int } from '../../js/engine/random.js';
import { TAU, W, at, dot, line } from './pen.js';
import { page, fill, flat, sides, form, smile, star, bloom, leaf, ground, cloud, sunny, slice, tulip, pine, palm, flake } from './season.js';

const sun = '#ffd646', amber = '#ffb52e', orange = '#ff9a2e', red = '#ee5a50', deep = '#c93a46';
const pink = '#ff94bb', rose = '#f26088', blush = '#ffb3c0', lilac = '#c4a1ee', violet = '#9668d2';
const blue = '#5c97e8', navy = '#5a78c8', pale = '#c5e9ff', teal = '#46b7a6', aqua = '#a8ece6';
const lime = '#b5e05a', grass = '#a6da78', green = '#5fbc68', forest = '#3f9a58';
const brown = '#b57c4e', wood = '#d69d62', sand = '#f4dba0', cream = '#fdf0d5', snow = '#fdfdf8', grey = '#cfd8e8';
const coal = '#6d6f86', stone = '#e3c9a0', rust = '#cf6a45';
const sky = '#d9efff', dusk = '#9a93cf', night = '#6f76b5';
const MIX = [rose, sun, teal, violet, orange, blue];

// ---- shared shapes ----
// Water or land with a wavy top, from y down to `foot`.
const swell = (colour, g, y, foot, n = 6, rise = 30) => form(colour, g, p => {
  const step = (W - 48) / n;
  p.moveTo(24, y);
  for (let i = 0; i < n; i++) p.quadraticCurveTo(24 + (i + 0.5) * step, y - rise, 24 + (i + 1) * step, y);
  p.lineTo(W - 24, foot); p.lineTo(24, foot);
});
// A doorway or window with a round top, standing on y.
const arch = (colour, g, x, y, w, h) => form(colour, g, p => {
  p.moveTo(x - w / 2, y); p.lineTo(x - w / 2, y - h + w / 2); p.arc(x, y - h + w / 2, w / 2, Math.PI, 0); p.lineTo(x + w / 2, y);
});
function bird(g, x, y, s, colour = coal) {
  form(colour, g, p => { p.moveTo(x, y); p.quadraticCurveTo(x - s * 0.9, y - s * 1.1, x - s * 2, y - s * 0.2); p.quadraticCurveTo(x - s, y - s * 0.3, x, y + s * 0.6);
    p.quadraticCurveTo(x + s, y - s * 0.3, x + s * 2, y - s * 0.2); p.quadraticCurveTo(x + s * 0.9, y - s * 1.1, x, y); });
}
// A rounded tree on a short trunk, standing on y.
function bush(g, x, y, r, colour = green) {
  flat(brown, g, x - r * 0.2, y - r, r * 0.4, r, 4);
  fill(colour, g, x, y - r * 1.6, r, r * 0.95);
}
function sailboat(g, x, y, s, sail) {
  flat(wood, g, x - s * 0.07, y - s * 1.5, s * 0.14, s * 1.5, 3);
  sides(sail, g, x + s * 0.12, y - s * 1.5, x + s * 0.95, y - s * 0.2, x + s * 0.12, y - s * 0.2);
  sides(snow, g, x - s * 0.12, y - s * 1.3, x - s * 0.8, y - s * 0.2, x - s * 0.12, y - s * 0.2);
  sides(red, g, x - s, y, x + s * 1.1, y, x + s * 0.7, y + s * 0.45, x - s * 0.65, y + s * 0.45);
}
function fishy(g, x, y, s, colour, d = 1, stripes = false) {
  sides(colour, g, x - d * s * 0.7, y, x - d * s * 1.55, y - s * 0.65, x - d * s * 1.55, y + s * 0.65);
  fill(colour, g, x, y, s, s * 0.65);
  if (stripes) form(snow, g, p => { p.moveTo(x - d * s * 0.3, y - s * 0.62); p.quadraticCurveTo(x + d * s * 0.1, y, x - d * s * 0.3, y + s * 0.62); p.lineTo(x + d * s * 0.05, y + s * 0.65); p.quadraticCurveTo(x + d * s * 0.45, y, x + d * s * 0.05, y - s * 0.65); });
  dot(g, x + d * s * 0.6, y - s * 0.12, s * 0.11);
}
// A row of little windows.
const panes = (colour, g, x, y, n, step, w, h, r = 6) => { for (let i = 0; i < n; i++) flat(colour, g, x + i * step, y, w, h, r); };

// ---- built wonders ----
function greatwall(g, rng, big, fine) {
  const peak = int(rng, -40, 40);
  if (!big) { sunny(g, 120, 120, 60); cloud(g, 520 + peak, 100, 80); }
  else sunny(g, 150, 150, 90);
  form(teal, g, p => { p.moveTo(24, 520); p.quadraticCurveTo(160, 250, 330 + peak, 380); p.quadraticCurveTo(470, 180, 640 + peak, 340); p.quadraticCurveTo(880, 120, W - 24, 300); p.lineTo(W - 24, 640); p.lineTo(24, 640); });
  form(green, g, p => { p.moveTo(24, 560); p.quadraticCurveTo(230, 400, 430, 540); p.quadraticCurveTo(620, 640, 760, 480); p.quadraticCurveTo(960, 250, W - 24, 430); p.lineTo(W - 24, 876); p.lineTo(24, 876); });
  // the wall runs from near (big) to far (small): x, top, height
  const run = [[30, 640, 190], [330, 560, 160], [590, 660, 135], [800, 480, 100], [990, 370, 68], [1170, 400, 46]];
  for (let i = 0; i < run.length - 1; i++) {
    const [x1, y1, h1] = run[i], [x2, y2, h2] = run[i + 1];
    const teeth = big ? 0 : fine ? 5 : 3;
    for (let k = 0; k < teeth; k++) {
      const t = (k + 0.25) / teeth, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t, h = h1 + (h2 - h1) * t;
      const dx = (x2 - x1) / teeth * 0.55, dy = (y2 - y1) / teeth * 0.55;
      sides(stone, g, x, y - h * 0.22, x + dx, y + dy - h * 0.22, x + dx, y + dy + 6, x, y + 6);
    }
    sides(stone, g, x1, y1, x2, y2, x2, y2 + h2, x1, y1 + h1);
    sides(sand, g, x1, y1, x2, y2, x2, y2 + h2 * 0.28, x1, y1 + h1 * 0.28);
    if (fine) for (const t of [0.3, 0.7]) { const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t, h = h1 + (h2 - h1) * t; arch(brown, g, x, y + h * 0.8, h * 0.18, h * 0.34); }
  }
  const tower = (x, y, s) => {
    for (let i = 0; i < 3; i++) flat(amber, g, x - s + i * s * 0.75, y - s * 2.35, s * 0.5, s * 0.45, 3);
    flat(amber, g, x - s, y - s * 2, s * 2, s * 2.3, 6);
    flat(sand, g, x - s * 1.1, y - s * 1.95, s * 2.2, s * 0.32, 4);
    if (!big) for (const d of [-1, 1]) arch(brown, g, x + d * s * 0.45, y - s * 0.7, s * 0.45, s * 0.75);
    else arch(brown, g, x, y - s * 0.4, s * 0.7, s * 1);
    arch(brown, g, x, y + s * 0.3, s * 0.55, s * 0.8);
    if (fine) { line(g, p => { p.moveTo(x, y - s * 2.35); p.lineTo(x, y - s * 3.2); }); sides(red, g, x, y - s * 3.2, x + s * 0.7, y - s * 2.95, x, y - s * 2.7); }
  };
  tower(990, 385, 50);
  tower(330, 600, big ? 130 : 108);
  if (!big) { tower(800, 505, 72); for (const [x, y, r] of [[640, 866, 42], [800, 850, 55], [1090, 860, 60]]) bush(g, x, y, r, lime); }
  if (fine) { for (const [x, y] of [[960, 700], [1080, 640], [520, 830]]) bloom(g, x, y, 30, pink); bird(g, 800, 110, 26); bird(g, 900, 170, 20); }
}
function colosseum(g, rng, big, fine) {
  if (!big) { sunny(g, 115, 115, 58); cloud(g, 430, 100, 80); cloud(g, 960, 130, 70); }
  else sunny(g, 140, 130, 80);
  ground(grass, g, 760, 20);
  const n = big ? 4 : fine ? 9 : 7, left = 120, right = 1080, step = (right - left) / n;
  const sag = x => 55 * (1 - ((x - 600) / 480) ** 2);
  const tiers = big ? [[360, 540], [540, 740]] : [[350, 485], [485, 620], [620, 755]];
  const broken = n - (big ? 1 : fine ? 4 : 3);
  const band = (colour, a, b, top, foot) => form(colour, g, p => {
    for (let i = 0; i <= 12; i++) { const x = a + (b - a) * i / 12; p.lineTo(x, top + sag(x)); }
    for (let i = 12; i >= 0; i--) { const x = a + (b - a) * i / 12; p.lineTo(x, foot + sag(x)); }
  });
  // the tall side on the left, stepping down where the wall has fallen
  const attic = big ? 250 : 240, edge = left + broken * step;
  band(stone, left, edge, attic, tiers[0][0]);
  sides(stone, g, edge, attic + sag(edge), edge + step * 0.5, attic + 55 + sag(edge), edge + step * 0.4, attic + 80 + sag(edge), edge + step, tiers[0][0] + sag(edge + step), edge, tiers[0][0] + sag(edge));
  if (!big) for (let i = 0; i < broken; i++) { const x = left + (i + 0.5) * step; flat(brown, g, x - step * 0.17, attic + sag(x) + 30, step * 0.34, 46, 5); }
  tiers.forEach(([top, foot], t) => {
    band(t % 2 ? sand : stone, left, right, top, foot);
    for (let i = 0; i < n; i++) { const x = left + (i + 0.5) * step; arch(t === tiers.length - 1 ? brown : rust, g, x, foot + sag(x) - 8, step * 0.6, foot - top - 26); }
    band(amber, left - 14, right + 14, top - 10, top + 14);
  });
  if (!big) {
    for (const [x, r] of [[98, 70], [1108, 62]]) bush(g, x, 860, r, forest);
    bird(g, 1020, 290, 28);
  }
  if (fine) { for (let i = 0; i < 7; i++) bloom(g, 220 + i * 130, 862 - (i % 2) * 14, 22, MIX[i % 6]); bird(g, 900, 230, 22); }
}
function eiffel(g, rng, big, fine) {
  const b = int(rng, 0, 2);
  if (!big) { sunny(g, 1070, 120, 60); cloud(g, 240, 160, 95); cloud(g, 900, 330, 75); }
  else { sunny(g, 1020, 170, 95); cloud(g, 210, 190, 110); }
  ground(grass, g, 790, 20);
  // top, middle, then the wide legs with their great arch
  form(rust, g, p => { p.moveTo(520, 390); p.quadraticCurveTo(570, 300, 578, 140); p.lineTo(622, 140); p.quadraticCurveTo(630, 300, 680, 390); });
  form(rust, g, p => { p.moveTo(440, 560); p.quadraticCurveTo(500, 490, 525, 390); p.lineTo(675, 390); p.quadraticCurveTo(700, 490, 760, 560); });
  form(rust, g, p => { p.moveTo(255, 815); p.quadraticCurveTo(400, 700, 440, 560); p.lineTo(760, 560); p.quadraticCurveTo(800, 700, 945, 815); p.lineTo(785, 815); p.bezierCurveTo(740, 590, 460, 590, 415, 815); });
  fill(amber, g, 600, 102, 24, 40);
  line(g, p => { p.moveTo(600, 62); p.lineTo(600, 32); });
  if (!big) {
    for (const [y1, y2, w1, w2] of fine ? [[175, 250, 14, 22], [265, 362, 24, 45]] : [[220, 362, 16, 45]]) sides(sand, g, 600 - w1, y1, 600 + w1, y1, 600 + w2, y2, 600, y2 - 34, 600 - w2, y2);
    const n = fine ? 4 : 2;
    for (let i = 0; i < n; i++) { const x = 525 + i * 150 / n + 75 / n; sides(sand, g, x, 415, x + 60 / n, 475, x, 535, x - 60 / n, 475); }
    for (const d of [-1, 1]) { sides(sand, g, 600 + d * 165, 610, 600 + d * 205, 690, 600 + d * 135, 650); if (fine) sides(sand, g, 600 + d * 225, 720, 600 + d * 285, 785, 600 + d * 205, 785); }
  }
  flat(amber, g, 405, 540, 390, 48, 8); flat(amber, g, 495, 372, 210, 38, 8); flat(amber, g, 560, 138, 80, 30, 6);
  if (fine) { panes(sun, g, 425, 551, 9, 40, 24, 26); panes(sun, g, 512, 379, 5, 39, 22, 22); }
  if (big) { bush(g, 130, 840, 100); bush(g, 1070, 840, 100); return; }
  for (const d of [-1, 1]) { bush(g, 600 + d * 500, 830, 75, [green, lime, forest][b]); bush(g, 600 + d * 390, 850, 52, [lime, forest, green][b]); }
  for (const [x, y, c] of [[140, 330, red], [215, 290, sun], [160, 420, violet]].slice(0, fine ? 3 : 2)) { line(g, p => { p.moveTo(x, y + 55); p.quadraticCurveTo(x + 30, y + 130, 190, 540); }); fill(c, g, x, y, 42, 55); }
  if (fine) { for (let i = 0; i < 5; i++) tulip(g, 480 + i * 62, 815, 26, MIX[(i + b) % 6]); bird(g, 930, 220, 24); bird(g, 1010, 270, 18); }
}
function operahouse(g, rng, big, fine) {
  if (!big) { sunny(g, 1080, 115, 58); cloud(g, 160, 150, 80); cloud(g, 840, 110, 70); }
  else sunny(g, 1040, 150, 85);
  if (!big) {
    // the harbour bridge behind
    form(grey, g, p => { p.moveTo(690, 620); p.quadraticCurveTo(930, 140, W - 30, 620); p.lineTo(1100, 620); p.quadraticCurveTo(930, 300, 770, 620); });
    if (fine) for (const [x, h] of [[815, 90], [875, 120], [945, 130], [1015, 110]]) flat(grey, g, x, 610 - h, 24, h, 4);
    flat(coal, g, 680, 590, 496, 34, 6);
  }
  // shells: foot left, tip, foot right
  const sail = (x1, x2, tx, ty, colour = snow) => {
    const base = 600;
    form(colour, g, p => { p.moveTo(x1, base); p.quadraticCurveTo(x1 + (tx - x1) * 0.25, ty + (base - ty) * 0.1, tx, ty); p.quadraticCurveTo(x2 + (tx - x2) * 0.05, ty + (base - ty) * 0.45, x2, base); });
    if (!big) form(cream, g, p => { const mx = (x1 + x2) / 2; p.moveTo(mx - (x2 - x1) * 0.1, base); p.quadraticCurveTo(mx + (tx - mx) * 0.3, base - (base - ty) * 0.5, tx, ty); p.quadraticCurveTo(x2 + (tx - x2) * 0.05, ty + (base - ty) * 0.45, x2, base); });
  };
  sail(110, 330, 75, 300);
  sail(250, 520, 520, 190);
  sail(420, 660, 720, 290);
  sail(590, 800, 500, 340);
  sail(720, 930, 940, 390);
  flat(stone, g, 80, 600, 900, 90, 10);
  if (!big) for (let i = 0; i < (fine ? 12 : 7); i++) arch(brown, g, 130 + i * (fine ? 71 : 130), 680, fine ? 40 : 54, 58);
  swell(blue, g, 690, 876, big ? 4 : 8, 26);
  if (!big) swell(navy, g, 800, 876, 6, 24);
  sailboat(g, big ? 900 : 1040, big ? 770 : 750, big ? 100 : 72, [red, sun, teal][int(rng, 0, 2)]);
  if (big) return;
  sailboat(g, 170, 790, 52, violet);
  bird(g, 620, 110, 30, grey);
  if (fine) { bird(g, 720, 160, 22, grey); for (const [x, d, c] of [[420, 1, orange], [560, -1, sun], [720, 1, pink]]) fishy(g, x, 840, 24, c, d); }
}
function clocktower(g, rng, big, fine) {
  if (!big) { cloud(g, 170, 140, 85); cloud(g, 1020, 110, 90); }
  else { sunny(g, 150, 160, 90); }
  if (!big) {
    for (let i = 0; i < 4; i++) sides(amber, g, 560 + i * 150, 455, 600 + i * 150, 345, 640 + i * 150, 455);
    flat(sand, g, 520, 450, 640, 260, 6);
    for (const y of fine ? [480, 565] : [490]) for (let i = 0; i < (fine ? 9 : 6); i++) arch(pale, g, 560 + i * (fine ? 70 : 108), y + (fine ? 70 : 100), fine ? 36 : 52, fine ? 66 : 96);
  }
  // the tall tower with its clock and pointed roof
  const x = big ? 600 : 360, r = big ? 135 : 112;
  flat(sand, g, x - r * 0.95, 390, r * 1.9, 320, 6);
  flat(amber, g, x - r * 1.2, 240, r * 2.4, r * 2.1, 10);
  fill(cream, g, x, 240 + r * 1.05, r * 0.92);
  fill(snow, g, x, 240 + r * 1.05, r * 0.68);
  for (let i = 0; i < 12; i++) dot(g, x + Math.cos(i / 12 * TAU) * r * 0.8, 240 + r * 1.05 + Math.sin(i / 12 * TAU) * r * 0.8, i % 3 ? 4 : 8);
  const hand = (a, l) => { line(g, p => { p.moveTo(x, 240 + r * 1.05); p.lineTo(x + Math.cos(a) * r * l, 240 + r * 1.05 + Math.sin(a) * r * l); }); };
  hand(int(rng, 0, 11) / 12 * TAU, 0.42); hand(-Math.PI / 2, 0.62); dot(g, x, 240 + r * 1.05, 12);
  sides(teal, g, x - r * 1.15, 240, x + r * 1.15, 240, x + r * 0.45, 140, x - r * 0.45, 140);
  sides(teal, g, x - r * 0.45, 140, x + r * 0.45, 140, x, 45);
  fill(sun, g, x, 42, 16);
  if (!big) {
    for (const d of [-1, 0, 1]) arch(brown, g, x + d * r * 0.55, 690, r * 0.36, fine ? 100 : 180);
    if (fine) for (const d of [-1, 0, 1]) arch(pale, g, x + d * r * 0.55, 560, r * 0.36, 90);
  } else arch(brown, g, x, 690, 100, 130);
  flat(grey, g, 24, 690, W - 48, 80, 6);
  swell(blue, g, 800, 876, 7, 22);
  if (big) { for (const d of [-1, 1]) bush(g, 600 + d * 400, 700, 110); return; }
  // a red double-decker bus on the road
  flat(red, g, 690, 590, 330, 170, 24);
  panes(pale, g, 712, 608, fine ? 5 : 3, fine ? 60 : 102, fine ? 46 : 80, 50);
  panes(pale, g, 712, 682, fine ? 3 : 2, fine ? 60 : 102, fine ? 46 : 80, 46);
  flat(sun, g, 920, 682, 62, 78, 6);
  for (const wx of [755, 950]) { fill(coal, g, wx, 762, 34); fill(grey, g, wx, 762, 14); }
  bush(g, 110, 695, 65); bird(g, 620, 150, 28); bird(g, 700, 215, 20);
  if (fine) { bush(g, 1130, 695, 46, lime); sailboat(g, 250, 825, 30, sun); }
}
function towerbridge(g, rng, big, fine) {
  if (!big) { sunny(g, 600, 110, 52); cloud(g, 140, 130, 70); cloud(g, 1060, 130, 75); }
  else cloud(g, 600, 120, 100);
  const roof = [teal, blue, navy][int(rng, 0, 2)];
  // hanging chains out to the banks and the high walkways
  for (const d of [-1, 1]) {
    const x = 600 + d * 260;
    form(blue, g, p => { p.moveTo(x, 300); p.quadraticCurveTo(x + d * 100, 540, x + d * 320, 540); p.lineTo(x + d * 320, 600); p.quadraticCurveTo(x + d * 80, 600, x, 380); });
    if (!big) for (const k of fine ? [90, 140, 195, 250] : [110, 200]) flat(grey, g, x + d * k - 8, 420 + k * 0.45, 16, 630 - 420 - k * 0.45, 4);
  }
  flat(blue, g, 420, 270, 360, 48, 4);
  if (!big) { flat(blue, g, 420, 345, 360, 34, 4); if (fine) panes(pale, g, 432, 280, 8, 43, 30, 28); }
  for (const d of [-1, 1]) {
    const x = 600 + d * 250;
    flat(sand, g, x - 95, 250, 190, 480, 8);
    sides(roof, g, x - 75, 250, x + 75, 250, x, 105);
    for (const e of [-1, 1]) { flat(stone, g, x + e * 95 - 25, 215, 50, 140, 8); sides(roof, g, x + e * 95 - 30, 215, x + e * 95 + 30, 215, x + e * 95, 140); }
    fill(sun, g, x, 98, 14);
    if (!big) for (const y of fine ? [340, 440] : [380]) for (const e of [-1, 1]) arch(pale, g, x + e * 32, y + (fine ? 0 : 20), 42, fine ? 70 : 100);
    arch(brown, g, x, 610, 100, big ? 200 : 130);
    flat(amber, g, x - 110, 680, 220, 60, 8);
  }
  flat(red, g, 24, 600, W - 48, 50, 4);
  swell(aqua, g, 730, 876, big ? 5 : 10, 22);
  if (big) { sailboat(g, 600, 790, 90, sun); return; }
  swell(blue, g, 810, 876, 7, 22);
  // a bus crossing, and a boat beneath
  flat(red, g, 530, 510, 150, 80, 14); panes(pale, g, 544, 524, 3, 42, 34, 30); for (const x of [560, 650]) fill(coal, g, x, 592, 17);
  sailboat(g, 600, 780, 58, sun);
  if (fine) { sailboat(g, 110, 775, 45, violet); sailboat(g, 1090, 775, 45, pink); bird(g, 250, 240, 24); bird(g, 960, 230, 24); }
}
function windmills(g, rng, big, fine) {
  const turn = int(rng, -3, 3) * 0.06, c = int(rng, 0, 2);
  if (!big) { sunny(g, 600, 110, 55); cloud(g, 820, 250, 60); }
  ground(grass, g, 610, 20);
  const mill = (x, y, s, colour, a) => {
    sides(colour, g, x - s * 0.62, y, x + s * 0.62, y, x + s * 0.38, y - s * 1.7, x - s * 0.38, y - s * 1.7);
    form(brown, g, p => { p.moveTo(x - s * 0.46, y - s * 1.66); p.quadraticCurveTo(x, y - s * 2.45, x + s * 0.46, y - s * 1.66); });
    arch(wood, g, x, y, s * 0.36, s * 0.55);
    if (!big) for (const d of [-1, 1]) fill(pale, g, x + d * s * 0.22, y - s * 0.85, s * 0.11, s * 0.15);
    for (let i = 0; i < 4; i++) at(g, x, y - s * 1.75, 1, a + i * TAU / 4, () => {
      flat(wood, g, -s * 0.05, -s * 1.25, s * 0.1, s * 1.25, 3);
      const cells = fine ? 4 : big ? 1 : 2;
      for (let k = 0; k < cells; k++) flat(snow, g, s * 0.05, -s * 1.25 + k * s * 0.96 / cells, s * 0.32, s * 0.96 / cells, 3);
    });
    fill(sun, g, x, y - s * 1.75, s * 0.13);
  };
  if (!big) mill(1040, 615, 95, cream, TAU / 16 - turn);
  if (big) mill(600, 705, 208, red, TAU / 8 + turn);
  else mill(340, 650, 175, [red, teal, violet][c], TAU / 8 + turn);
  if (!big) mill(760, 630, 130, sand, TAU / 8 - turn);
  // the canal, then tulips in front
  form(blue, g, p => { p.moveTo(24, 700); p.quadraticCurveTo(600, 660, W - 24, 700); p.lineTo(W - 24, 750); p.quadraticCurveTo(600, 715, 24, 750); });
  const n = big ? 3 : fine ? 12 : 8;
  for (let i = 0; i < n; i++) {
    const x = 24 + (W - 48) * (i + 0.5) / n;
    if (big && i === 1) continue;
    tulip(g, x, big ? 756 : 774 + (i % 2) * 28, big ? 68 : fine ? 36 : 48, [red, sun, pink, violet, orange][(i + c) % 5]);
  }
  if (fine) { bird(g, 180, 110, 26); bird(g, 260, 170, 20); }
}
// trees pulled inside the sheet edge, so every tier stays a whole shape
const fir = (g, x, y, s) => { const t = Math.min(s, (y - 30) / 1.9), w = 30 + t * 0.78; pine(g, Math.min(Math.max(x, w), 1200 - w), Math.min(y, 866 - t * 0.4), t); };
const frond = (g, x, y, s) => palm(g, Math.min(Math.max(x, 30 + s * 0.8), 1170 - s * 1.25), y, s);
function hillcastle(g, rng, big, fine) {
  const roof = [blue, teal, violet][int(rng, 0, 2)];
  if (!big) { sunny(g, 110, 110, 55); cloud(g, 960, 110, 85); cloud(g, 270, 230, 60); }
  else sunny(g, 140, 140, 85);
  form(lilac, g, p => { p.moveTo(24, 560); p.lineTo(200, 330); p.lineTo(360, 500); p.lineTo(960, 260); p.lineTo(W - 24, 430); p.lineTo(W - 24, 700); p.lineTo(24, 700); });
  form(green, g, p => { p.moveTo(24, 876); p.lineTo(24, 800); p.bezierCurveTo(250, 760, 250, 560, 420, 560); p.lineTo(820, 560); p.bezierCurveTo(960, 570, 950, 780, W - 24, 780); p.lineTo(W - 24, 876); });
  const turret = (x, top, w, foot) => {
    flat(snow, g, x - w / 2, top, w, foot - top, 4);
    sides(roof, g, x - w * 0.68, top + 4, x + w * 0.68, top + 4, x, top - w * 1.35);
    if (!big) for (let y = top + 28; y < Math.min(foot, 540) - 50; y += fine ? 62 : 100) arch(pale, g, x, y + 38, w * 0.34, 40);
  };
  turret(690, 150, 80, 420);
  turret(455, 250, 95, 560);
  // the main hall and its steep roof
  flat(cream, g, 500, 370, 260, 200, 4);
  sides(roof, g, 480, 375, 780, 375, 720, 260, 540, 260);
  turret(800, 300, 110, 580);
  flat(snow, g, 370, 470, 190, 110, 4);
  for (let i = 0; i < 4; i++) flat(snow, g, 372 + i * 50, 442, 34, 30, 3);
  arch(brown, g, 630, 565, 84, 120);
  if (!big) {
    for (const x of [545, 630, 715]) arch(pale, g, x, 440, 40, 56);
    for (const x of [415, 500]) arch(pale, g, x, 550, 34, 50);
    if (fine) { panes(sun, g, 525, 275, 4, 55, 30, 36); for (const x of [545, 715]) arch(pale, g, x, 520, 36, 50); }
    line(g, p => { p.moveTo(455, 122); p.lineTo(455, 70); }); sides(red, g, 455, 70, 525, 90, 455, 110);
  }
  if (big) { fir(g, 160, 830, 250); fir(g, 1040, 830, 250); return; }
  form(sand, g, p => { p.moveTo(595, 565); p.bezierCurveTo(580, 660, 760, 700, 500, 876); p.lineTo(700, 876); p.bezierCurveTo(900, 690, 660, 650, 665, 565); });
  for (const [x, y, h] of [[110, 840, 220], [250, 860, 170], [1090, 850, 230], [950, 865, 160]]) fir(g, x, y, h);
  if (fine) { for (const [x, y, h] of [[360, 830, 110], [870, 760, 110], [300, 700, 90]]) fir(g, x, y, h); for (const [x, y] of [[430, 800], [820, 840], [400, 700]]) bloom(g, x, y, 24, pink); bird(g, 880, 200, 22); }
}
function llama(g, x, y, s, fine) {
  for (const dx of [-0.75, -0.4, 0.25, 0.6]) flat(wood, g, x + dx * s, y - s * 0.7, s * 0.24, s * 0.9, 8);
  fill(wood, g, x - s * 0.8, y - s * 1.1, s * 0.22, s * 0.32, -0.6);
  fill(cream, g, x - s * 0.02, y - s * 0.8, s * 0.95, s * 0.55);
  form(cream, g, p => { p.moveTo(x + s * 0.4, y - s * 0.85); p.lineTo(x + s * 0.5, y - s * 1.9); p.lineTo(x + s * 0.95, y - s * 1.9); p.quadraticCurveTo(x + s * 0.9, y - s * 1.2, x + s * 0.92, y - s * 0.7); });
  for (const dx of [0.5, 0.85]) fill(wood, g, x + dx * s, y - s * 2.45, s * 0.11, s * 0.34, (dx - 0.68) * 1.2);
  fill(cream, g, x + s * 0.76, y - s * 1.98, s * 0.42, s * 0.34);
  fill(sand, g, x + s * 1.06, y - s * 1.86, s * 0.25, s * 0.19);
  dot(g, x + s * 0.82, y - s * 2.08, s * 0.06); dot(g, x + s * 1.14, y - s * 1.9, s * 0.04);
  // a bright woven blanket
  flat(red, g, x - s * 0.45, y - s * 1.33, s * 0.75, s * 0.7, 12);
  flat(sun, g, x - s * 0.45, y - s * 1.08, s * 0.75, s * 0.22, 3);
  if (fine) for (let i = 0; i < 3; i++) fill(teal, g, x - s * 0.3 + i * s * 0.23, y - s * 0.6, s * 0.09);
}
function machupicchu(g, rng, big, fine) {
  const lean = int(rng, -30, 30);
  if (!big) { sunny(g, 130, 120, 58); cloud(g, 870, 120, 80); }
  else sunny(g, 150, 150, 85);
  form(teal, g, p => { p.moveTo(24, 620); p.lineTo(24, 420); p.quadraticCurveTo(140, 280, 260, 420); p.lineTo(400, 520); p.bezierCurveTo(480, 380, 520 + lean, 120, 610 + lean, 110); p.bezierCurveTo(690 + lean, 130, 720, 330, 800, 430); p.quadraticCurveTo(960, 200, W - 24, 350); p.lineTo(W - 24, 620); });
  if (!big) { cloud(g, 320, 370, 75); form(forest, g, p => { p.moveTo(780, 620); p.quadraticCurveTo(990, 320, W - 24, 500); p.lineTo(W - 24, 620); }); }
  const steps = big ? 2 : fine ? 4 : 3, tall = 300 / steps;
  for (let i = 0; i < steps; i++) {
    const y = 560 + i * tall, r = 640 + i * (500 / (steps));
    flat(stone, g, 24, y + tall * 0.34, r, tall * 0.66, 6);
    flat(i % 2 ? lime : grass, g, 24, y, r + 14, tall * 0.4, 10);
  }
  ground(grass, g, 862, 6);
  const home = (x, y, s) => {
    sides(stone, g, x - s, y, x + s, y, x + s, y - s, x, y - s * 1.8, x - s, y - s);
    arch(brown, g, x, y, s * 0.5, s * 0.85);
    if (!big) for (const d of [-1, 1]) flat(brown, g, x + d * s * 0.62 - s * 0.14, y - s * 0.8, s * 0.28, s * 0.34, 3);
    if (fine) flat(brown, g, x - s * 0.16, y - s * 1.35, s * 0.32, s * 0.28, 3);
  };
  if (big) { home(230, 565, 110); home(470, 565, 85); llama(g, 900, 830, 150, false); return; }
  home(130, 565, 72); home(285, 565, 92); home(455, 565, 66);
  if (fine) home(580, 565, 50);
  llama(g, 900, 830, 130, fine);
  if (fine) { llama(g, 250, 560 + tall * 3, 45, false); for (const [x, y] of [[120, 866], [520, 866], [1130, 852]]) bloom(g, x, y - 12, 22, pink); bird(g, 860, 250, 26); bird(g, 940, 210, 18); }
}
function skyscraper(g, rng, big, fine) {
  if (!big) { sunny(g, 140, 130, 62); cloud(g, 960, 150, 90); cloud(g, 330, 270, 60); }
  else sunny(g, 390, 170, 95);
  const glass = [pale, aqua, grey][int(rng, 0, 2)];
  const block = (x, y, w, colour) => {
    flat(colour, g, x, y, w, 700 - y, 8);
    if (!big) for (let j = y + 24; j < 640; j += fine ? 62 : 110) panes(sun, g, x + 16, j, 2, (w - 32) / 2 + 6, (w - 44) / 2, fine ? 38 : 60);
  };
  if (!big) { block(150, 460, 130, lilac); block(910, 430, 130, teal); }
  block(270, 540, 140, blush); block(790, 530, 140, amber);
  // the tallest tower steps in, higher and higher
  const steps = [[470, 260, 500], [505, 190, 390], [540, 120, 280], [572, 56, 170]];
  for (const [x, w, y] of steps) {
    form(glass, g, p => { p.moveTo(x, 700); p.lineTo(x, y + 28); p.quadraticCurveTo(x + w / 2, y - 28, x + w, y + 28); p.lineTo(x + w, 700); });
  }
  flat(grey, g, 589, 60, 22, 125, 6); fill(red, g, 600, 48, 18);
  if (!big) for (let y = 215; y < 660; y += fine ? 48 : 92) flat(blue, g, 586, y, 28, fine ? 30 : 56, 6);
  if (!big) for (const [x, y] of [[490, 530], [682, 530], [522, 420], [652, 420]]) for (let k = 0; k < (fine ? 2 : 1); k++) flat(blue, g, x, y + k * 80, 28, fine ? 60 : 120, 8);
  ground(sand, g, 700, 20);
  if (big) { frond(g, 170, 830, 185); frond(g, 1030, 830, 185); return; }
  form(amber, g, p => { p.moveTo(24, 790); p.quadraticCurveTo(300, 700, 620, 820); p.quadraticCurveTo(900, 740, W - 24, 800); p.lineTo(W - 24, 876); p.lineTo(24, 876); });
  frond(g, 110, 800, 190); frond(g, 1100, 810, 200);
  if (fine) { frond(g, 370, 770, 110); frond(g, 850, 780, 120); bird(g, 800, 250, 24); bird(g, 740, 320, 18); }
}
function gatewayarch(g, rng, big, fine) {
  if (!big) { sunny(g, 600, 340, 68); cloud(g, 140, 130, 80); cloud(g, 1060, 150, 85); }
  else sunny(g, 600, 340, 100);
  // city blocks under the great arch
  const c = int(rng, 0, 4), tones = [blush, aqua, lilac, sand, pale];
  const blocks = big ? [[350, 160, 180], [690, 160, 140]] : [[300, 110, 160], [420, 100, 230], [530, 140, 130], [690, 105, 200], [805, 100, 130]];
  blocks.forEach(([x, w, h], i) => {
    flat(tones[(i + c) % 5], g, x, 660 - h, w, h, 6);
    if (!big) for (let y = 680 - h; y < 610; y += fine ? 50 : 80) panes(sun, g, x + 16, y, 2, (w - 32) / 2 + 6, (w - 44) / 2, fine ? 30 : 42);
  });
  form(grey, g, p => { p.moveTo(130, 690); p.bezierCurveTo(330, -130, 870, -130, 1070, 690); p.lineTo(960, 690); p.bezierCurveTo(800, 10, 400, 10, 240, 690); });
  if (fine) for (let i = 1; i < 8; i++) { const t = 0.12 + i * 0.095, u = 1 - t; const x = 185 * u ** 3 + 3 * u * u * t * 365 + 3 * u * t * t * 835 + 1015 * t ** 3; const y = 690 * (u ** 3 + t ** 3) + 3 * u * t * -60; flat(pale, g, x - 12, y - 10, 24, 20, 5); }
  ground(grass, g, 660, 14);
  swell(blue, g, 750, 876, big ? 4 : 8, 24);
  if (big) { bush(g, 80, 700, 55); bush(g, 1120, 700, 55); sailboat(g, 600, 790, 90, red); return; }
  for (const [x, r] of [[70, 45], [1140, 45], [300, 40], [900, 40]]) bush(g, x, 715, r, forest);
  // a paddle steamer on the river
  flat(snow, g, 430, 710, 300, 70, 10);
  for (const x of [500, 570]) flat(coal, g, x, 640, 36, 72, 4);
  panes(pale, g, 450, 724, fine ? 6 : 4, fine ? 45 : 68, fine ? 30 : 46, 38);
  sides(red, g, 380, 778, 770, 778, 730, 836, 420, 836);
  fill(amber, g, 768, 800, 46); line(g, p => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; p.moveTo(768 - Math.cos(a) * 46, 800 - Math.sin(a) * 46); p.lineTo(768 + Math.cos(a) * 46, 800 + Math.sin(a) * 46); } });
  if (fine) { bird(g, 130, 300, 24); bird(g, 1080, 320, 20); for (const [x, d] of [[180, 1], [1010, -1]]) fishy(g, x, 830, 26, orange, d); }
}
function bigwheel(g, rng, big, fine) {
  const n = big ? 6 : fine ? 16 : 10, c = int(rng, 0, 5), R = big ? 265 : 290, cx = 600, cy = 370;
  if (!big) { sunny(g, 110, 110, 55); cloud(g, 1030, 110, 85); }
  if (!big) for (const [x, w, y, col] of [[60, 130, 520, lilac], [200, 100, 580, sand], [910, 110, 560, aqua], [1030, 120, 490, blush]]) {
    flat(col, g, x, y, w, 710 - y, 6);
    for (let j = y + 22; j < 650; j += fine ? 55 : 90) panes(sun, g, x + 16, j, 2, (w - 32) / 2 + 6, (w - 44) / 2, fine ? 34 : 46);
  }
  fill(grey, g, cx, cy, R);
  for (let i = 0; i < n; i++) slice(i % 2 ? snow : pale, g, cx, cy, R - 30, i / n * TAU, (i + 1) / n * TAU);
  for (const d of [-1, 1]) sides(coal, g, cx - 22, cy, cx + 22, cy, cx + d * 190 + 30, 735, cx + d * 190 - 30, 735);
  fill(red, g, cx, cy, big ? 60 : 44);
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + 0.02, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R, s = big ? 52 : fine ? 34 : 45;
    fill(MIX[(i + c) % 6], g, x, y, s, s * 0.8);
    if (!big) flat(snow, g, x - s * 0.55, y - s * 0.4, s * 1.1, s * 0.55, 6);
  }
  ground(grass, g, 710, 14);
  swell(blue, g, 780, 876, big ? 4 : 8, 24);
  if (big) return;
  sailboat(g, 230, 800, 50, sun); sailboat(g, 950, 800, 58, teal);
  if (fine) { for (const [x, d, col] of [[430, 1, orange], [640, -1, pink]]) fishy(g, x, 840, 24, col, d); for (const x of [380, 820]) bush(g, x, 750, 36); bird(g, 240, 260, 24); bird(g, 940, 260, 20); }
}
// ---- natural wonders ----
function grandcanyon(g, rng, big, fine) {
  const b = int(rng, -30, 30);
  if (!big) { sunny(g, 600, 130, 62); cloud(g, 220, 110, 80); cloud(g, 950, 100, 75); }
  else sunny(g, 600, 150, 95);
  // far buttes with flat tops
  sides(violet, g, 330, 520, 380, 340 + b, 500, 340 + b, 560, 520);
  sides(lilac, g, 640, 520, 690, 290 - b, 820, 290 - b, 880, 520);
  if (!big) { sides(rust, g, 500, 540, 545, 420, 640, 420, 690, 540); }
  const strata = big ? [amber, rust, sand] : fine ? [amber, rust, sand, red, orange, stone] : [amber, rust, sand, red];
  const wall = d => {
    const edge = x => (d < 0 ? x : W - x), n = strata.length, top = 270, h = (780 - top) / n;
    for (let i = 0; i < n; i++) {
      const y = top + i * h, r = 220 + i * (270 / n) + (i % 2) * 30;
      sides(strata[i], g, edge(24), y, edge(r), y + 8, edge(r + 70), y + h, edge(24), y + h);
      if (fine && i % 2 === 0) for (const x of [90, r - 70]) arch(brown, g, edge(x), y + h - 8, 34, h * 0.55);
    }
  };
  wall(-1); wall(1);
  form(sand, g, p => { p.moveTo(24, 780); p.lineTo(490, 780); p.lineTo(570, 520); p.lineTo(630, 520); p.lineTo(710, 780); p.lineTo(W - 24, 780); p.lineTo(W - 24, 876); p.lineTo(24, 876); });
  form(blue, g, p => { p.moveTo(588, 520); p.bezierCurveTo(690, 620, 420, 680, 420, 876); p.lineTo(720, 876); p.bezierCurveTo(600, 700, 790, 640, 612, 520); });
  if (big) { bird(g, 310, 180, 55, brown); return; }
  bird(g, 390, 240, 42, brown); bird(g, 820, 200, 28, brown);
  const cactus = (x, y, s) => { for (const d of [-1, 1]) { flat(green, g, x + d * s * 0.5 - s * 0.14, y - s * (d < 0 ? 1.5 : 1.8), s * 0.28, s * 0.8, s * 0.14); flat(green, g, x + (d < 0 ? -s * 0.6 : 0), y - s * (d < 0 ? 0.95 : 1.2), s * 0.6, s * 0.25, s * 0.1); } flat(forest, g, x - s * 0.22, y - s * 2.1, s * 0.44, s * 2.1, s * 0.22); };
  cactus(170, 860, 80); cactus(1030, 860, 65);
  if (fine) { at(g, 560, 800, 1, 0.3, () => sides(red, g, -45, 0, 55, 0, 35, 26, -30, 26)); for (const [x, y] of [[320, 840], [860, 840], [940, 815]]) fill(stone, g, x, y, 40, 24); }
}
function waterfall(g, rng, big, fine) {
  const b = int(rng, -30, 30);
  if (!big) cloud(g, 150, 100, 70);
  // the rainbow behind the falls
  const bands = big ? [red, sun, blue] : [red, orange, sun, green, blue, violet], t = 150 / bands.length;
  bands.forEach((c, i) => form(c, g, p => { p.arc(600, 560, 520 - i * t, Math.PI, 0); p.arc(600, 560, 520 - (i + 1) * t, 0, Math.PI, true); }));
  const cliff = d => {
    const e = x => (d < 0 ? x : W - x);
    form(stone, g, p => { p.moveTo(e(24), 250 + d * b); p.lineTo(e(360), 270); p.quadraticCurveTo(e(330), 450, e(380), 720); p.lineTo(e(24), 720); });
    form(green, g, p => { p.moveTo(e(24), 230 + d * b); p.quadraticCurveTo(e(200), 190, e(385), 265); p.quadraticCurveTo(e(300), 330, e(220), 290); p.quadraticCurveTo(e(120), 340, e(24), 290 + d * b); });
    if (!big) for (const [x, y] of fine ? [[90, 400], [230, 470], [100, 560], [260, 620]] : [[110, 430], [240, 580]]) fill(rust, g, e(x), y, 62, 30);
  };
  const n = big ? 3 : fine ? 9 : 5, w = 520 / n;
  for (let i = 0; i < n; i++) form(i % 2 ? pale : aqua, g, p => { const x = 340 + i * w; p.moveTo(x, 290); p.quadraticCurveTo(x + w / 2, 250, x + w, 290); p.lineTo(x + w + (i - n / 2 + 0.5) * 8, 700); p.lineTo(x + (i - n / 2 + 0.5) * 8, 700); });
  cliff(-1); cliff(1);
  swell(blue, g, 700, 876, big ? 4 : 7, 26);
  const foam = big ? 4 : fine ? 9 : 6;
  for (let i = 0; i < foam; i++) fill(snow, g, 360 + i * 480 / (foam - 1), 700 + (i % 2) * 16, 300 / foam + 14, 34);
  if (!big) {
    fir(g, 90, 260 - b, 150); fir(g, 1100, 260 + b, 160); fir(g, 230, 245, 110);
    for (const x of [180, 1010]) fill(grey, g, x, 800, 80, 44);
    fishy(g, 500, 810, 46, orange, 1); bird(g, 600, 160, 30);
  } else { fir(g, 120, 265, 170); fir(g, 1080, 265, 170); }
  if (fine) { fishy(g, 730, 835, 34, sun, -1); fir(g, 970, 255, 110); bird(g, 720, 120, 20); for (const [x, y, c] of [[150, 770, pink], [1040, 772, violet]]) bloom(g, x, y, 34, c); }
}
function bear(g, x, y, s) {
  for (const dx of [-0.8, -0.35, 0.3, 0.7]) flat(snow, g, x + dx * s - s * 0.18, y - s * 0.6, s * 0.36, s * 0.7, 14);
  fill(snow, g, x, y - s * 0.8, s * 1.1, s * 0.7);
  for (const dx of [0.75, 1.35]) fill(snow, g, x + dx * s, y - s * 1.7, s * 0.18);
  fill(snow, g, x + s * 1.05, y - s * 1.25, s * 0.55, s * 0.5);
  fill(grey, g, x + s * 1.32, y - s * 1.12, s * 0.28, s * 0.22);
  dot(g, x + s * 0.95, y - s * 1.36, s * 0.07); dot(g, x + s * 1.48, y - s * 1.18, s * 0.09);
  flat(red, g, x + s * 0.45, y - s * 0.95, s * 0.75, s * 0.24, 10);
}
function northernlights(g, rng, big, fine) {
  const b = int(rng, -35, 35);
  const ribbon = (colour, y, h, k) => form(colour, g, p => {
    p.moveTo(24, y); p.bezierCurveTo(330, y - 170 + k, 560, y + 150 - k, W - 24, y - 110);
    p.lineTo(W - 24, y - 110 + h); p.bezierCurveTo(560, y + 150 - k + h, 330, y - 170 + k + h, 24, y + h);
  });
  if (big) { ribbon(lime, 230, 100, b); ribbon(teal, 340, 90, b); }
  else { ribbon(lime, 200, 72, b); ribbon(teal, 285, 68, b); ribbon(violet, 366, 58, b); if (fine) ribbon(pink, 438, 40, b); }
  if (!big) for (const [x, y] of fine ? [[90, 70], [250, 100], [420, 60], [600, 130], [760, 60], [900, 100], [1120, 290], [110, 360]] : [[120, 80], [420, 80], [690, 100], [900, 80]]) star(sun, g, x, y, 26);
  fill(cream, g, 1070, 100, big ? 70 : 52);
  sides(navy, g, 260, 640, 520, 440, 780, 640); sides(snow, g, 450, 494, 520, 440, 590, 494, 550, 485, 520, 515, 485, 482);
  ground(snow, g, 610, 30);
  if (big) { fir(g, 175, 770, 235); bear(g, 700, 800, 150); return; }
  fir(g, 90, 700, 220); fir(g, 210, 730, 160); fir(g, 1120, 690, 210);
  // a warm little cabin
  flat(wood, g, 850, 560, 220, 150, 6);
  sides(snow, g, 820, 570, 960, 450, 1100, 570);
  arch(brown, g, 910, 710, 58, 90); flat(sun, g, 970, 610, 64, 56, 6);
  if (fine) { for (const y of [600, 640]) line(g, p => { p.moveTo(852, y); p.lineTo(878, y); }); flat(red, g, 1030, 470, 34, 60, 4); fir(g, 320, 670, 100); fir(g, 800, 660, 110); }
  bear(g, 480, 800, 120);
  if (fine) for (const [x, y] of [[90, 810], [260, 850], [780, 830], [950, 820], [1100, 830]]) flake(g, x, y, 28);
}
function mountfuji(g, rng, big, fine) {
  const b = int(rng, -30, 30);
  if (!big) { sunny(g, 1070, 130, 62); cloud(g, 880, 290, 80); }
  else sunny(g, 1040, 160, 95);
  form(navy, g, p => { p.moveTo(40, 640); p.quadraticCurveTo(360, 500, 520 + b, 170); p.quadraticCurveTo(600 + b, 140, 680 + b, 170); p.quadraticCurveTo(840, 500, W - 40, 640); });
  form(snow, g, p => { p.moveTo(520 + b, 170); p.quadraticCurveTo(600 + b, 140, 680 + b, 170); p.quadraticCurveTo(715 + b, 270, 790 + b * 0.5, 370); p.lineTo(720 + b, 335); p.lineTo(670 + b, 410); p.lineTo(610 + b, 330); p.lineTo(540 + b, 400); p.lineTo(490 + b, 335); p.lineTo(420 + b * 0.5, 370); p.quadraticCurveTo(480 + b, 270, 520 + b, 170); });
  if (!big) { cloud(g, 330, 440, 75); form(forest, g, p => { p.moveTo(24, 640); p.quadraticCurveTo(200, 540, 380, 610); p.quadraticCurveTo(620, 540, 850, 610); p.quadraticCurveTo(1030, 540, W - 24, 640); }); }
  swell(blue, g, 650, 876, big ? 4 : 8, 20);
  if (!big) swell(aqua, g, 760, 876, 6, 20);
  ground(grass, g, 850, 8);
  // a blossom tree leaning in from the side
  form(brown, g, p => { p.moveTo(40, 870); p.quadraticCurveTo(110, 600, 90, 330); p.lineTo(150, 330); p.quadraticCurveTo(140, 450, 170, 500); p.quadraticCurveTo(250, 380, 340, 330); p.lineTo(365, 360); p.quadraticCurveTo(240, 460, 185, 620); p.quadraticCurveTo(170, 760, 190, 870); });
  const puffs = [[120, 280, 110], [260, 200, 90], [350, 320, 80]];
  for (const [x, y, r] of puffs) fill(blush, g, x, y, r, r * 0.8);
  if (!big) for (const [x, y] of fine ? [[80, 260], [160, 240], [130, 320], [250, 180], [305, 215], [355, 310], [240, 340]] : [[110, 270], [260, 195], [350, 320]]) bloom(g, x, y, fine ? 32 : 44, pink);
  sailboat(g, big ? 820 : 760, 740, big ? 100 : 68, [red, sun, teal][int(rng, 0, 2)]);
  if (big) return;
  bird(g, 860, 120, 30); bird(g, 950, 190, 22);
  if (fine) { for (const [x, y, t] of [[430, 420, 1], [330, 560, -0.6], [260, 690, 2], [480, 830, 1.4]]) leaf(pink, g, x, y, 36, t); for (const [x, d] of [[520, 1], [1010, -1]]) fishy(g, x, 815, 30, orange, d); for (const [x, y] of [[300, 860], [900, 858], [1110, 855]]) bloom(g, x, y - 10, 24, sun, orange); }
}
function turtle(g, x, y, s, fine) {
  for (const [dx, dy, t] of [[-0.8, 0.45, 0.7], [0.55, 0.5, -0.5], [0.6, -0.55, 0.6], [-0.75, -0.45, -0.7]]) fill(lime, g, x + dx * s, y + dy * s, s * 0.45, s * 0.2, t);
  fill(lime, g, x + s * 1.25, y - s * 0.1, s * 0.42, s * 0.34);
  fill(forest, g, x, y, s, s * 0.66);
  fill(green, g, x, y, s * 0.7, s * 0.42);
  if (fine) for (const [dx, dy] of [[-0.35, 0], [0, 0], [0.35, 0]]) fill(lime, g, x + dx * s, y + dy * s, s * 0.14, s * 0.2);
  dot(g, x + s * 1.4, y - s * 0.18, s * 0.06); line(g, p => p.arc(x + s * 1.4, y, s * 0.14, 0.4, 2.2));
}
function coralreef(g, rng, big, fine) {
  const c = int(rng, 0, 2);
  swell(aqua, g, 90, 170, big ? 4 : 7, 30);
  ground(sand, g, 740, 30);
  const branch = (colour, x, y, s) => form(colour, g, p => {
    p.moveTo(x - s * 0.22, y);
    const arm = (bx, by, tx, ty) => { p.lineTo(x + bx * s, y - by * s); p.lineTo(x + (tx - 0.13) * s, y - ty * s); p.quadraticCurveTo(x + tx * s, y - (ty + 0.25) * s, x + (tx + 0.13) * s, y - ty * s); };
    arm(-0.22, 0.5, -0.75, 1.15); p.lineTo(x - s * 0.15, y - s * 0.95);
    arm(-0.15, 1.2, -0.12, 1.75); p.lineTo(x + s * 0.15, y - s * 1.05);
    arm(0.2, 1.05, 0.7, 1.45); p.lineTo(x + s * 0.25, y - s * 0.6); p.lineTo(x + s * 0.22, y);
  });
  const fan = (colour, x, y, s) => {
    const n = fine ? 7 : 5;
    for (let i = 0; i < n; i++) slice(i % 2 ? snow : colour, g, x, y, s, Math.PI + i / n * Math.PI, Math.PI + (i + 1) / n * Math.PI);
    fill(colour, g, x, y, s * 0.28, s * 0.2);
  };
  const weed = (x, y, h) => form(green, g, p => { p.moveTo(x - 22, y); p.bezierCurveTo(x - 80, y - h * 0.4, x + 30, y - h * 0.6, x - 10, y - h); p.bezierCurveTo(x + 80, y - h * 0.6, x - 20, y - h * 0.4, x + 24, y); });
  if (big) {
    weed(100, 780, 380); branch([red, pink, orange][c], 300, 800, 180); fan(violet, 940, 790, 170);
    turtle(g, 620, 360, 180, false); fishy(g, 640, 690, 95, orange, -1, true); return;
  }
  weed(80, 780, 420); weed(1125, 790, 360); if (fine) { weed(520, 770, 220); weed(590, 775, 150); }
  branch([red, pink, orange][c], 230, 800, 170); fan(violet, 950, 800, 160); branch([orange, red, pink][c], 750, 810, 110);
  for (const [x, y, r] of [[470, 815, 90], [620, 825, 60]]) { form(amber, g, p => p.arc(x, y, r, Math.PI, 0)); line(g, p => { p.moveTo(x - r * 0.6, y - r * 0.3); p.quadraticCurveTo(x - r * 0.2, y - r, x, y - r * 0.4); p.quadraticCurveTo(x + r * 0.3, y, x + r * 0.6, y - r * 0.5); }); }
  turtle(g, 590, 330, 150, fine);
  fishy(g, 340, 500, 62, orange, 1, true); fishy(g, 860, 520, 68, sun, -1); fishy(g, 210, 250, 48, pink, 1); fishy(g, 1010, 260, 55, blue, -1, true);
  star(rose, g, 370, 845, 36); star(orange, g, 1070, 840, 42);
  if (fine) {
    for (const [x, y, col, d] of [[520, 560, violet, -1], [660, 590, teal, -1], [160, 390, sun, 1], [1070, 420, rose, -1], [400, 210, lime, 1]]) fishy(g, x, y, 30, col, d);
    for (const [x, y, r] of [[830, 300, 24], [870, 230, 18], [850, 380, 14], [130, 180, 20], [700, 200, 16]]) fill(pale, g, x, y, r);
    for (const [x, y] of [[860, 850], [130, 845]]) fill(pink, g, x, y, 34, 20);
  }
}
function balloonvalley(g, rng, big, fine) {
  const c = int(rng, 0, 5);
  const balloonAt = (x, y, r, k) => {
    const colour = MIX[(k + c) % 6];
    line(g, p => { for (const d of [-1, 1]) { p.moveTo(x + d * r * 0.45, y + r * 0.8); p.lineTo(x + d * r * 0.2, y + r * 1.55); } });
    form(colour, g, p => { p.moveTo(x - r * 0.3, y + r * 1.1); p.bezierCurveTo(x - r * 0.5, y + r * 0.7, x - r, y + r * 0.5, x - r, y); p.arc(x, y, r, Math.PI, 0); p.bezierCurveTo(x + r, y + r * 0.5, x + r * 0.5, y + r * 0.7, x + r * 0.3, y + r * 1.1); });
    form(snow, g, p => p.ellipse(x, y + r * 0.02, r * 0.55, r * 0.98, 0, 0, TAU));
    if (r > 70 || !big) fill(MIX[(k + c + 2) % 6], g, x, y + r * 0.02, r * 0.2, r * 0.96);
    flat(wood, g, x - r * 0.28, y + r * 1.5, r * 0.56, r * 0.38, 6);
  };
  if (!big) { sunny(g, 1090, 105, 52); cloud(g, 250, 100, 65); }
  if (big) { balloonAt(380, 230, 150, 0); balloonAt(850, 270, 115, 2); }
  else { balloonAt(330, 220, 118, 0); balloonAt(690, 170, 88, 2); balloonAt(960, 320, 80, 4); if (fine) { balloonAt(110, 370, 55, 1); balloonAt(540, 420, 52, 3); balloonAt(800, 400, 42, 5); } }
  ground(sand, g, 710, 30);
  const chimney = (x, y, w, h) => {
    form(stone, g, p => { p.moveTo(x - w, y); p.quadraticCurveTo(x - w * 0.4, y - h * 0.5, x - w * 0.34, y - h); p.lineTo(x + w * 0.34, y - h); p.quadraticCurveTo(x + w * 0.4, y - h * 0.5, x + w, y); });
    form(rust, g, p => { p.moveTo(x - w * 0.58, y - h + 8); p.quadraticCurveTo(x - w * 0.2, y - h - w * 1.1, x, y - h - w * 1.15); p.quadraticCurveTo(x + w * 0.2, y - h - w * 1.1, x + w * 0.58, y - h + 8); p.quadraticCurveTo(x, y - h - 14, x - w * 0.58, y - h + 8); });
    if (!big) { arch(brown, g, x, y - h * 0.12, w * 0.4, h * 0.25); if (fine) { arch(brown, g, x - w * 0.12, y - h * 0.5, w * 0.2, h * 0.14); arch(brown, g, x + w * 0.14, y - h * 0.68, w * 0.18, h * 0.12); } }
  };
  if (big) { chimney(170, 830, 130, 260); chimney(620, 800, 100, 200); chimney(1030, 850, 140, 290); return; }
  chimney(420, 750, 80, 150); chimney(790, 740, 75, 130); chimney(150, 830, 115, 250); chimney(1040, 840, 120, 270); chimney(610, 840, 95, 190);
  if (fine) { chimney(300, 860, 60, 100); chimney(880, 860, 65, 120); for (const x of [450, 750]) bush(g, x, 865, 36, forest); }
}
function lemur(g, x, y, s) {
  // a long striped tail curling up behind
  const tail = [[-0.6, -0.2], [-1.05, -0.35], [-1.35, -0.75], [-1.4, -1.25], [-1.25, -1.7], [-0.95, -2.02], [-0.55, -2.1]];
  tail.forEach(([dx, dy], i) => fill(i % 2 ? coal : snow, g, x + dx * s, y + dy * s, s * 0.3));
  fill(grey, g, x, y - s * 0.65, s * 0.6, s * 0.75);
  fill(snow, g, x + s * 0.1, y - s * 0.55, s * 0.32, s * 0.48);
  for (const d of [-1, 1]) sides(grey, g, x + s * (0.2 + d * 0.5), y - s * 1.65, x + s * (0.2 + d * 0.55), y - s * 2.2, x + s * (0.2 + d * 0.1), y - s * 1.95);
  fill(snow, g, x + s * 0.2, y - s * 1.55, s * 0.55, s * 0.5);
  for (const d of [-1, 1]) { fill(coal, g, x + s * (0.2 + d * 0.22), y - s * 1.62, s * 0.17); fill(sun, g, x + s * (0.2 + d * 0.22), y - s * 1.62, s * 0.08); }
  fill(coal, g, x + s * 0.2, y - s * 1.32, s * 0.11, s * 0.08);
  for (const d of [-1, 1]) fill(grey, g, x + d * s * 0.38, y, s * 0.3, s * 0.16);
}
function baobabs(g, rng, big, fine) {
  const b = int(rng, -30, 30);
  fill(orange, g, 600, 560, big ? 230 : 200);
  if (!big) { cloud(g, 340, 90, 60); cloud(g, 900, 250, 55); }
  ground(sand, g, 620, 20);
  form(rust, g, p => { p.moveTo(575, 622); p.lineTo(625, 622); p.lineTo(880, 876); p.lineTo(320, 876); });
  const tree = (x, y, w, h) => {
    const top = y - h;
    const crown = [[-1.2, -0.25], [1.2, -0.25], [-0.55, -0.65], [0.55, -0.65]];
    for (const [dx, dy] of crown) sides(brown, g, x + dx * w * 0.2 - 8, top + 20, x + dx * w, top + dy * w, x + dx * w + 16, top + dy * w + 6, x + dx * w * 0.2 + 16, top + 34);
    form(wood, g, p => { p.moveTo(x - w * 0.55, y); p.bezierCurveTo(x - w * 0.8, y - h * 0.4, x - w * 0.6, y - h * 0.75, x - w * 0.3, top); p.lineTo(x + w * 0.3, top); p.bezierCurveTo(x + w * 0.6, y - h * 0.75, x + w * 0.8, y - h * 0.4, x + w * 0.55, y); });
    for (const [dx, dy] of crown) fill(dy < -0.5 ? green : forest, g, x + dx * w, top + dy * w, w * 0.56, w * 0.3);
    if (fine && w > 60) for (const d of [-1, 1]) line(g, p => { p.moveTo(x + d * w * 0.2, y - 20); p.quadraticCurveTo(x + d * w * 0.36, y - h * 0.5, x + d * w * 0.14, top + 30); });
  };
  if (big) { tree(310, 800, 155, 470 + b); tree(930, 760, 135, 400 - b); lemur(g, 640, 820, 110); return; }
  tree(440, 650, 48, 200); tree(760, 660, 52, 230);
  if (fine) { tree(560, 625, 24, 100); tree(670, 628, 22, 90); }
  tree(235, 790, 120, 460 + b); tree(965, 780, 115, 430 - b);
  lemur(g, 640, 815, 85);
  if (fine) { lemur(g, 420, 820, 50); for (const x of [90, 300, 850, 1120]) sides(lime, g, x - 45, 850, x - 30, 800, x - 8, 835, x + 6, 785, x + 22, 832, x + 42, 805, x + 50, 850); bird(g, 600, 120, 28); bird(g, 690, 180, 20); }
  else bird(g, 600, 160, 28);
}
function tortoise(g, rng, big, fine) {
  const c = int(rng, 0, 2), shellC = [forest, brown, teal][c];
  if (!big) { sunny(g, 120, 120, 62); cloud(g, 470, 100, 75); }
  else sunny(g, 140, 150, 85);
  swell(blue, g, 420, 640, big ? 4 : 8, 26);
  ground(sand, g, 580, 20);
  const cactus = (x, y, s) => { flat(brown, g, x - s * 0.14, y - s, s * 0.28, s, 8); for (const [dx, dy, t] of [[0, -1.3, 0], [-0.45, -1.65, -0.6], [0.45, -1.7, 0.6]]) { fill(green, g, x + dx * s, y + dy * s, s * 0.32, s * 0.45, t); if (!big) fill(pink, g, x + dx * s * 1.4, y + dy * s - s * 0.45, s * 0.12); } };
  cactus(160, 720, big ? 180 : 165);
  if (fine) cactus(1100, 690, 90);
  // legs, neck and head, then the high domed shell
  for (const x of [330, 660]) { flat(sand, g, x, 640, 110, 170, 40); if (!big) for (const d of [25, 55, 85]) fill(cream, g, x + d, 800, 14, 16); }
  form(lime, g, p => { p.moveTo(690, 640); p.bezierCurveTo(820, 640, 800, 440, 850, 390); p.lineTo(960, 420); p.bezierCurveTo(920, 500, 930, 700, 720, 720); });
  fill(lime, g, 935, 385, 100, 75, 0.15);
  fill(snow, g, 945, 362, 24); dot(g, 952, 364, 11); dot(g, 1008, 385, 5); line(g, p => { p.moveTo(950, 418); p.quadraticCurveTo(995, 430, 1028, 405); });
  form(shellC, g, p => { p.moveTo(200, 680); p.bezierCurveTo(200, 240, 780, 240, 800, 680); p.quadraticCurveTo(500, 760, 200, 680); });
  const plate = (x, y, r) => sides(amber, g, x - r, y, x - r * 0.5, y - r * 0.85, x + r * 0.5, y - r * 0.85, x + r, y, x + r * 0.5, y + r * 0.85, x - r * 0.5, y + r * 0.85);
  const plates = big ? [[500, 500, 105]] : [[495, 455, 76], [352, 530, 68], [640, 530, 68], [495, 610, 68]];
  for (const [x, y, r] of plates) { plate(x, y, r); if (fine) fill(sun, g, x, y, r * 0.42); }
  form(sand, g, p => { p.moveTo(185, 672); p.quadraticCurveTo(500, 752, 815, 672); p.quadraticCurveTo(820, 720, 790, 724); p.quadraticCurveTo(500, 800, 210, 724); p.quadraticCurveTo(180, 720, 185, 672); });
  if (big) return;
  if (fine) for (let i = 1; i < 8; i++) { const x = 200 + i * 75, t = (x - 200) / 600; line(g, p => { p.moveTo(x, 686 + 140 * t * (1 - t)); p.lineTo(x, 730 + 150 * t * (1 - t)); }); }
  // a little finch riding on top
  fill(red, g, 440, 335, 45, 34); fill(red, g, 475, 305, 28); sides(sun, g, 498, 298, 528, 308, 498, 320); dot(g, 482, 300, 5); sides(deep, g, 408, 325, 362, 300, 372, 345);
  for (const [x, y] of [[90, 800], [250, 840], [900, 820]]) bloom(g, x, y, 30, rose);
  if (fine) { bloom(g, 560, 845, 26, violet); crabby(g, 1010, 840); bird(g, 720, 190, 26); bird(g, 800, 240, 18); }
}
// A small red crab.
function crabby(g, x, y) {
  for (const d of [-1, 1]) { for (const i of [0, 1]) line(g, p => { p.moveTo(x + d * 30, y + i * 12); p.lineTo(x + d * 62, y + 6 + i * 20); }); fill(red, g, x + d * 52, y - 26, 20, 16); }
  fill(red, g, x, y, 44, 30); smile(g, x, y, 30);
}

const W_ = ['wonders'], N = ['wonders', 'nature'];
export const WONDERS = [
  page('greatwall', 'Great Wall of China', 'A long, long wall!', W_, sky, greatwall),
  page('colosseum', 'Colosseum', 'So many arches!', W_, sky, colosseum),
  page('eiffeltower', 'Eiffel Tower', 'Up, up the Eiffel Tower!', W_, sky, eiffel),
  page('operahouse', 'Sydney Opera House', 'Roofs like sails!', W_, sky, operahouse),
  page('clocktower', 'Big Ben', 'Bong! What time is it?', W_, sky, clocktower),
  page('towerbridge', 'Tower Bridge', 'Over the bridge we go!', W_, sky, towerbridge),
  page('windmills', 'Dutch Windmills', 'Windmills and tulips!', W_, sky, windmills),
  page('hillcastle', 'Neuschwanstein Castle', 'A fairytale castle!', W_, sky, hillcastle),
  page('machupicchu', 'Machu Picchu', 'A llama high in the mountains!', W_, sky, machupicchu),
  page('skyscraper', 'Burj Khalifa', 'The tallest tower of all!', W_, sky, skyscraper),
  page('gatewayarch', 'Gateway Arch', 'A giant arch by the river!', W_, sky, gatewayarch),
  page('bigwheel', 'Big Wheel', 'Round and round we go!', W_, sky, bigwheel),
  page('grandcanyon', 'Grand Canyon', 'What a deep canyon!', N, sky, grandcanyon),
  page('waterfall', 'Great Waterfall', 'Splash! A rainbow!', N, sky, waterfall),
  page('northernlights', 'Northern Lights', 'The sky is dancing!', N, night, northernlights),
  page('mountfuji', 'Mount Fuji', 'A snowy mountain and blossom.', N, sky, mountfuji),
  page('coralreef', 'Great Barrier Reef', 'Fish on the coral reef!', N, pale, coralreef),
  page('balloonvalley', 'Cappadocia', 'Balloons over fairy chimneys!', N, sky, balloonvalley),
  page('baobabs', 'Baobab Trees', 'Great fat baobab trees!', N, blush, baobabs),
  page('tortoise', 'Galapagos Tortoise', 'A giant, slow tortoise.', N, sky, tortoise),
];
