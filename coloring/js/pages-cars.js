// Cars: the ones children know from the road, the race track and the building site.
import { int } from '../../js/engine/random.js';
import { H, TAU, W, at, dot, layer, line } from './pen.js';
import { page, fill, flat, sides, form, smile, star, leaf, ground, cloud, sunny, pine, palm } from './season.js';

const sun = '#ffd646', amber = '#ffb52e', orange = '#ff9a2e', red = '#ee5a50', deep = '#c93a46';
const blue = '#5c97e8', navy = '#5a78c8', pale = '#c5e9ff', teal = '#46b7a6', violet = '#9668d2';
const grass = '#a6da78', green = '#5fbc68', forest = '#3f9a58';
const brown = '#b57c4e', wood = '#d69d62', sand = '#f4dba0', cream = '#fdf0d5', snow = '#fdfdf8', grey = '#cfd8e8';
const blush = '#ffb3c0', coal = '#6d6f86', sky = '#d9efff', night = '#6f76b5';
const PAINT = [red, blue, green, orange, violet, teal];

// ---- shared shapes ----
const paint = (rng, list = PAINT) => list[int(rng, 0, list.length - 1)];
// Draws `fn` at x, y, k times the size, with the lines kept as thick as before.
function scaled(g, x, y, k, fn) { g.save(); g.translate(x, y); g.scale(k, k); g.lineWidth /= k; fn(); g.lineWidth *= k; g.restore(); }
// A tyre, a wheel rim and a hub cap; the finest pages get spokes.
function wheel(g, x, y, r, big, fine, hub = sun) {
  layer(g, 'wheel');
  fill(coal, g, x, y, r);
  fill(grey, g, x, y, r * 0.6);
  if (fine) for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - TAU / 4; fill(snow, g, x + Math.cos(a) * r * 0.39, y + Math.sin(a) * r * 0.39, r * 0.14); }
  if (!big) fill(hub, g, x, y, r * (fine ? 0.18 : 0.25));
  layer(g);
}
// Wheels in their arches: the body ends at the middle of the wheel.
function wheels(g, xs, y, r, big, fine, hub) {
  for (const x of xs) form(coal, g, p => { p.arc(x, y, r * 1.2, Math.PI, 0); });
  for (const x of xs) wheel(g, x, y, r, big, fine, hub);
}
function road(g, y, big) {
  ground(grey, g, y, 6);
  if (!big) for (let x = 60; x < 1100; x += 230) flat(snow, g, x, Math.min(y + 62, 836), 130, 24, 8);
}
function weather(g, rng, big, fine, x = 1070) {
  sunny(g, x, 115, big ? 68 : 55);
  if (!big) cloud(g, x > 600 ? 170 + int(rng, 0, 80) : 940 - int(rng, 0, 80), 120, 80);
  if (fine) cloud(g, x > 600 ? 620 + int(rng, -60, 60) : 520, 85, 60);
}
function trees(g, rng, spots) { for (const [x, y, s] of spots) pine(g, x, y, s + int(rng, -6, 6)); }
const bolt = (colour, g, x, y, s) => sides(colour, g, x + s * 0.25, y - s, x - s * 0.55, y + s * 0.15, x - s * 0.08, y + s * 0.15, x - s * 0.28, y + s, x + s * 0.6, y - s * 0.2, x + s * 0.1, y - s * 0.2, x + s * 0.55, y - s);
// A decoration for a door or a bonnet: star, bolt or ring, chosen by the seed.
function emblem(g, kind, x, y, s, colour = sun) {
  fill(snow, g, x, y, s);
  if (kind === 0) star(colour, g, x, y, s * 0.78);
  else if (kind === 1) bolt(colour, g, x, y, s * 0.75);
  else { fill(colour, g, x, y, s * 0.62); fill(snow, g, x, y, s * 0.28); }
}
function chequer(g, x, y, cols, rows, w, h, wave = 0) {
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const a = x + i * w, b = x + (i + 1) * w, u = Math.sin(i / cols * TAU) * wave, v = Math.sin((i + 1) / cols * TAU) * wave;
    sides((i + j) % 2 ? coal : snow, g, a, y + j * h + u, b, y + j * h + v, b, y + (j + 1) * h + v, a, y + (j + 1) * h + u);
  }
}
function driver(g, x, y, r, helmet) {
  fill(helmet, g, x, y, r);
  flat(pale, g, x - r * 0.1, y - r * 0.4, r * 1.1, r * 0.7, r * 0.3);
}
function face(g, x, y, r, skin = wood) {
  fill(skin, g, x, y, r);
  dot(g, x - r * 0.35, y - r * 0.15, r * 0.13); dot(g, x + r * 0.35, y - r * 0.15, r * 0.13);
  line(g, p => p.arc(x, y + r * 0.1, r * 0.45, 0.4, Math.PI - 0.4));
}
function cone(g, x, y, s) {
  flat(coal, g, x - s * 0.7, y - s * 0.22, s * 1.4, s * 0.22, 6);
  sides(orange, g, x - s * 0.5, y - s * 0.22, x - s * 0.1, y - s * 1.6, x + s * 0.1, y - s * 1.6, x + s * 0.5, y - s * 0.22);
  sides(snow, g, x - s * 0.34, y - s * 0.7, x - s * 0.22, y - s * 1.12, x + s * 0.22, y - s * 1.12, x + s * 0.34, y - s * 0.7);
}
function house(g, x, y, w, h, wall, roof, fine) {
  flat(wall, g, x, y - h, w, h, 6);
  sides(roof, g, x - 20, y - h, x + w / 2, y - h - 80, x + w + 20, y - h);
  for (const k of [0.14, 0.58]) flat(pale, g, x + w * k, y - h + 30, w * 0.28, 55, 6);
  if (fine) flat(brown, g, x + w * 0.38, y - 75, w * 0.24, 75, 8);
}
// A plain saloon or hatchback seen from the side, 420 wide, wheels at y.
function littlecar(g, x, y, s, colour, big) {
  scaled(g, x, y, s, () => {
    form(colour, g, p => { p.moveTo(-200, 0); p.lineTo(-205, -70); p.quadraticCurveTo(-190, -90, -130, -95); p.quadraticCurveTo(-90, -185, 0, -185); p.quadraticCurveTo(80, -185, 120, -100); p.quadraticCurveTo(210, -90, 205, -40); p.lineTo(200, 0); });
    form(pale, g, p => { p.moveTo(-100, -100); p.quadraticCurveTo(-70, -162, 0, -162); p.quadraticCurveTo(60, -162, 92, -100); });
    for (const d of [-118, 122]) { fill(coal, g, d, 0, 52); if (!big) fill(grey, g, d, 0, 25); }
  });
}

// ---- race track and road ----
function racecar(g, rng, big, fine) {
  const body = paint(rng), trim = body === orange ? blue : sun, kind = int(rng, 0, 2);
  if (!big) {
    // grandstand flags behind
    flat(grey, g, 24, 250, W - 48, 170, 10);
    for (let x = 70; x < 1100; x += fine ? 95 : 190) { fill(PAINT[(x / 95 | 0) % 6], g, x + 30, 330, 32, 38); fill(wood, g, x + 30, 285, 26); }
    chequer(g, 70, 60, 4, fine ? 3 : 2, 60, fine ? 40 : 55, 14);
    line(g, p => { p.moveTo(70, 60); p.lineTo(70, 250); });
    sunny(g, 1070, 110, 55); cloud(g, 640, 120, 80);
  } else { sunny(g, 1050, 140, 72); chequer(g, 90, 80, 2, 2, 130, 90, 20); }
  road(g, 724, big);
  layer(g, 'body');
  // rear wing
  flat(coal, g, 150, 430, 30, 170, 6);
  flat(trim, g, 70, 380, 190, 74, 18);
  flat(body, g, 66, 360, 46, 160, 14);
  // engine cover, body and long nose
  form(body, g, p => { p.moveTo(200, 640); p.lineTo(190, 520); p.quadraticCurveTo(330, 500, 430, 390); p.lineTo(520, 390); p.lineTo(540, 500); p.lineTo(700, 500); p.quadraticCurveTo(940, 560, 1140, 620); p.lineTo(1140, 660); p.lineTo(200, 660); });
  if (!big) form(trim, g, p => { p.moveTo(194, 580); p.quadraticCurveTo(600, 540, 1140, 625); p.lineTo(1140, 645); p.quadraticCurveTo(620, 600, 196, 625); });
  driver(g, 605, 470, 62, trim);
  form(coal, g, p => { p.moveTo(520, 525); p.lineTo(540, 490); p.lineTo(700, 490); p.quadraticCurveTo(720, 505, 730, 525); });
  flat(body, g, 380, 560, 330, 100, 36);
  emblem(g, kind, big ? 545 : 460, 610, big ? 55 : 40, trim === sun ? red : blue);
  if (!big) { for (let i = 0; i < 3; i++) flat(coal, g, 580 + i * 38, 582, 22, 56, 8); flat(trim, g, 1040, 660, 136, 30, 10); flat(coal, g, 425, 405, 70, 40, 14); }
  wheel(g, 300, 624, 112, big, fine); wheel(g, 900, 640, 96, big, fine);
  if (fine) { line(g, p => { p.moveTo(720, 520); p.lineTo(770, 490); }); fill(coal, g, 782, 485, 22, 16); star(sun, g, 165, 418, 26); star(sun, g, 940, 605, 20); }
  layer(g);
  if (fine) { cone(g, 90, 830, 56); cone(g, 1120, 830, 56); }
}
function sportscar(g, rng, big, fine) {
  const body = paint(rng, [red, orange, violet, teal, sun]), trim = body === sun ? red : sun, stripes = int(rng, 0, 2);
  weather(g, rng, big, fine);
  if (!big) {
    form(violet, g, p => { p.moveTo(24, 600); p.lineTo(220, 310); p.lineTo(360, 480); p.lineTo(520, 260); p.lineTo(780, 600); });
    form(navy, g, p => { p.moveTo(560, 600); p.lineTo(900, 300); p.lineTo(1176, 600); });
    ground(grass, g, 560, 20);
    if (fine) trees(g, rng, [[90, 560, 54], [1120, 555, 54], [640, 540, 40]]);
  }
  road(g, 724, big);
  layer(g, 'body');
  // one long low wedge
  form(body, g, p => { p.moveTo(75, 640); p.lineTo(70, 520); p.quadraticCurveTo(120, 480, 300, 470); p.quadraticCurveTo(430, 340, 600, 340); p.quadraticCurveTo(720, 345, 820, 485); p.quadraticCurveTo(1080, 520, 1140, 590); p.quadraticCurveTo(1150, 640, 1100, 650); p.lineTo(100, 660); });
  form(pale, g, p => { p.moveTo(380, 470); p.quadraticCurveTo(470, 372, 600, 372); p.quadraticCurveTo(690, 376, 768, 478); });
  if (!big) {
    line(g, p => { p.moveTo(575, 372); p.lineTo(565, 475); });
    form(body, g, p => { p.moveTo(90, 505); p.lineTo(60, 415); p.lineTo(200, 415); p.lineTo(215, 480); });
    form(coal, g, p => { p.moveTo(420, 550); p.lineTo(520, 545); p.lineTo(490, 620); p.lineTo(430, 615); });
  }
  if (stripes === 0) form(trim, g, p => { p.moveTo(76, 560); p.lineTo(1130, 570); p.lineTo(1142, 605); p.lineTo(73, 598); });
  else if (stripes === 1) for (let i = 0; i < (big ? 1 : 3); i++) bolt(trim, g, big ? 560 : 560 + i * 90, 560, big ? 75 : 50);
  else for (let i = 0; i < (big ? 2 : 4); i++) star(trim, g, 530 + i * (big ? 130 : 72), 560, big ? 55 : 30);
  form(snow, g, p => { p.moveTo(1040, 540); p.quadraticCurveTo(1100, 550, 1125, 585); p.quadraticCurveTo(1070, 590, 1035, 565); });
  if (!big) { flat(coal, g, 540, 640, 260, 34, 10); flat(red, g, 74, 525, 44, 40, 10); }
  wheels(g, [285, 915], 640, 90, big, fine, red);
  if (fine) { flat(grey, g, 600, 495, 70, 18, 8); line(g, p => { p.moveTo(370, 485); p.quadraticCurveTo(350, 560, 395, 640); p.moveTo(800, 490); p.lineTo(805, 640); }); fill(coal, g, 790, 455, 30, 18); for (let i = 0; i < 3; i++) flat(coal, g, 920 + i * 34, 505 + i * 8, 20, 30, 6); flat(grey, g, 40, 610, 50, 30, 10); }
  layer(g);
}
function monstertruck(g, rng, big, fine) {
  const body = paint(rng, [green, violet, blue, red]), trim = paint(rng, [sun, orange]), kind = int(rng, 0, 1);
  weather(g, rng, big, fine, 1070);
  if (!big) { for (let x = 90; x < 1100; x += fine ? 105 : 210) { fill(PAINT[(x / 105 | 0) % 6], g, x + 30, 510, 36, 42); fill(wood, g, x + 30, 465, 27); } flat(wood, g, 24, 530, W - 48, 60, 8); }
  ground(wood, g, 760, 10);
  // the flattened cars underneath
  const cars = big ? [[370, 800, sun], [830, 800, blue]] : [[250, 815, sun], [600, 815, red], [950, 815, blue]];
  for (const [x, y, c] of cars) {
    const w = big ? 420 : 330, c2 = c === body ? teal : c;
    form(c2, g, p => { p.moveTo(x - w / 2, y + 30); p.lineTo(x - w / 2, y - 30); p.lineTo(x - w * 0.22, y - 48); p.lineTo(x - w * 0.13, y - 86); p.lineTo(x, y - 66); p.lineTo(x + w * 0.2, y - 92); p.lineTo(x + w * 0.27, y - 42); p.lineTo(x + w / 2, y - 24); p.lineTo(x + w / 2, y + 30); });
    if (!big) form(pale, g, p => { p.moveTo(x - w * 0.14, y - 46); p.lineTo(x - w * 0.09, y - 70); p.lineTo(x + w * 0.01, y - 54); p.lineTo(x + w * 0.16, y - 70); p.lineTo(x + w * 0.19, y - 44); });
    for (const d of [-0.3, 0.3]) fill(coal, g, x + w * d, y + 26, big ? 40 : 32, big ? 24 : 20);
  }
  layer(g, 'body');
  at(g, 600, 420, 1, -0.07, () => {
    // axles and springs
    flat(coal, g, -290, 90, 580, 40, 12);
    if (!big) for (const d of [-190, 190]) { flat(sun, g, d - 24, -20, 48, 120, 10); for (const y of [10, 40, 70]) line(g, p => { p.moveTo(d - 24, y - 14); p.lineTo(d + 24, y + 6); }); }
    // the pickup body
    form(body, g, p => { p.moveTo(-390, 0); p.lineTo(-390, -130); p.lineTo(-120, -130); p.lineTo(-70, -295); p.lineTo(160, -295); p.lineTo(250, -160); p.quadraticCurveTo(400, -140, 400, -90); p.lineTo(400, 0); p.lineTo(330, 0); p.arc(230, 30, 160, -0.2, Math.PI + 0.2, true); p.lineTo(-135, 0); p.arc(-230, 30, 160, -0.2, Math.PI + 0.2, true); });
    for (const x of [-230, 230]) form(coal, g, p => p.arc(x, 30, 160, Math.PI + 0.2, -0.2));
    form(pale, g, p => { p.moveTo(-82, -145); p.lineTo(-45, -268); p.lineTo(146, -268); p.lineTo(220, -160); p.lineTo(220, -145); });
    if (!big) { line(g, p => { p.moveTo(50, -268); p.lineTo(50, -5); }); flat(snow, g, -60, -125, 55, 18, 8); }
    if (kind) bolt(trim, g, 10, -68, 55); else star(trim, g, 10, -68, 52);
    fill(sun, g, 375, -90, 24, 30);
    if (!big) { flat(coal, g, -40, -330, 180, 34, 10); for (const x of [-10, 50, 110]) fill(sun, g, x, -336, 26); flat(coal, g, -160, -240, 32, 110, 8); }
    if (fine) { for (let x = -370; x < -140; x += 46) sides(trim, g, x, -130, x + 40, -130, x + 20, -100); form(trim, g, p => { p.moveTo(150, -40); p.quadraticCurveTo(260, -130, 390, -40); p.lineTo(330, -55); p.lineTo(300, -30); p.lineTo(260, -65); p.lineTo(225, -35); p.lineTo(195, -55); }); }
    for (const x of [-230, 230]) {
      layer(g, 'wheel');
      fill(coal, g, x, 110, big ? 145 : 150);
      if (!big) for (let i = 0; i < 12; i++) { const a = i * TAU / 12; at(g, x, 110, 1, a, () => flat(coal, g, 138, -20, 30, 40, 8)); }
      wheel(g, x, 110, 95, big, fine, red);
      layer(g);
    }
  });
  layer(g);
}
function policecar(g, rng, big, fine) {
  const trim = paint(rng, [blue, navy, teal]), kind = int(rng, 0, 1) * 2;
  weather(g, rng, big, fine);
  if (!big) {
    house(g, 70, 600, 250, 230, cream, red, fine); house(g, 860, 600, 260, 260, sand, teal, fine);
    if (fine) { house(g, 390, 600, 180, 170, grey, brown, false); trees(g, rng, [[660, 600, 50], [780, 600, 42]]); }
    ground(grass, g, 590, 8);
  }
  road(g, 724, big);
  layer(g, 'body');
  form(snow, g, p => { p.moveTo(90, 640); p.lineTo(85, 500); p.quadraticCurveTo(100, 470, 230, 465); p.lineTo(330, 310); p.quadraticCurveTo(345, 290, 390, 290); p.lineTo(700, 290); p.quadraticCurveTo(740, 292, 770, 320); p.lineTo(890, 465); p.quadraticCurveTo(1110, 490, 1115, 560); p.lineTo(1115, 640); });
  form(pale, g, p => { p.moveTo(285, 465); p.lineTo(365, 340); p.lineTo(530, 340); p.lineTo(530, 465); });
  form(pale, g, p => { p.moveTo(575, 340); p.lineTo(720, 340); p.lineTo(825, 465); p.lineTo(575, 465); });
  face(g, 660, 415, 46);
  flat(trim, g, 606, 342, 108, 44, 16);
  flat(trim, g, 88, 505, 1025, big ? 90 : 65, 6);
  // the blue light on the roof
  form(blue, g, p => { p.moveTo(440, 290); p.quadraticCurveTo(445, 215, 535, 215); p.lineTo(535, 290); });
  form(red, g, p => { p.moveTo(535, 290); p.lineTo(535, 215); p.quadraticCurveTo(625, 215, 630, 290); });
  if (!big) for (const [x, y, x2, y2] of [[420, 240, 370, 210], [460, 200, 435, 160], [610, 200, 640, 160], [650, 240, 700, 210]]) line(g, p => { p.moveTo(x, y); p.lineTo(x2, y2); });
  star(sun, g, 450, big ? 545 : 537, big ? 60 : 42, kind ? 8 : 5, kind ? 0.7 : 0.5);
  fill(sun, g, 1085, 530, 22, 32);
  if (!big) { flat(red, g, 92, 480, 38, 44, 10); line(g, p => { p.moveTo(552, 470); p.lineTo(552, 640); p.moveTo(345, 470); p.lineTo(345, 510); p.moveTo(850, 475); p.lineTo(850, 640); }); flat(coal, g, 60, 610, 110, 40, 12); flat(coal, g, 1040, 610, 110, 40, 12); }
  wheels(g, [280, 920], 640, 90, big, fine, grey);
  if (fine) { for (const x of [380, 620]) flat(grey, g, x, 482, 60, 16, 6); for (let x = 600; x < 800; x += 70) flat(snow, g, x, 515, 36, 45, 4); fill(coal, g, 850, 440, 24, 20); flat(sun, g, 540, 610, 260, 20, 6); }
  layer(g);
  if (fine) { cone(g, 600, 850, 56); }
}
function fireengine(g, rng, big, fine) {
  const body = paint(rng, [red, deep]), fire = int(rng, 0, 1);
  weather(g, rng, big, fine, 140);
  if (!big) {
    house(g, 990, 660, 150, 330, cream, coal, false);
    if (fine) { house(g, 430, 660, 200, 180, sand, teal, true); trees(g, rng, [[90, 650, 60]]); }
  }
  road(g, 724, big);
  layer(g, 'body');
  // the ladder, raised on its turntable
  flat(coal, g, 200, 360, 130, 90, 16);
  at(g, 250, 370, 1, -0.24, () => {
    for (const y of [-60, 20]) flat(grey, g, -20, y, 760, 24, 8);
    const n = big ? 4 : fine ? 11 : 7;
    for (let i = 0; i < n; i++) flat(grey, g, 10 + i * (720 / n), -38, big ? 34 : 22, 60, 6);
    flat(sun, g, 720, -90, 100, 134, 16);
  });
  flat(body, g, 80, 420, 690, 230, 20);
  form(body, g, p => { p.moveTo(770, 340); p.lineTo(1010, 340); p.quadraticCurveTo(1060, 345, 1080, 400); p.lineTo(1120, 520); p.lineTo(1120, 650); p.lineTo(770, 650); });
  form(pale, g, p => { p.moveTo(810, 375); p.lineTo(905, 375); p.lineTo(905, 500); p.lineTo(810, 500); });
  form(pale, g, p => { p.moveTo(940, 375); p.lineTo(1030, 375); p.lineTo(1085, 500); p.lineTo(940, 500); });
  face(g, 995, 458, 36);
  form(sun, g, p => { p.moveTo(953, 440); p.quadraticCurveTo(995, 378, 1037, 440); });
  form(blue, g, p => p.arc(890, 340, 42, Math.PI, 0));
  if (!big) {
    for (let i = 0; i < (fine ? 3 : 2); i++) { const w = fine ? 120 : 185, x = 110 + i * (w + 20); flat(grey, g, x, 450, w, fine ? 80 : 140, 12); line(g, p => { p.moveTo(x + 20, 478); p.lineTo(x + w - 20, 478); }); }
    flat(sun, g, 80, 610, 690, 30, 4);
    fill(sun, g, 610, 535, 70); fill(coal, g, 610, 535, 46); fill(sun, g, 610, 535, 20);
  } else fill(sun, g, 610, 530, 70);
  if (fine) { for (let i = 0; i < 3; i++) flat(sun, g, 112 + i * 140, 555, 115, 40, 10); star(sun, g, 857, 560, 34); flat(grey, g, 1060, 540, 50, 60, 8); if (fire) { flat(red, g, 1140, 660, 36, 70, 8); } }
  fill(sun, g, 1090, 615, 20, 24);
  flat(coal, g, 60, 640, 1090, 34, 10);
  wheels(g, big ? [260, 940] : [210, 390, 940], 660, 70, big, fine, grey);
  layer(g);
}
function ambulance(g, rng, big, fine) {
  const trim = paint(rng, [red, orange, green]), heart = int(rng, 0, 1);
  weather(g, rng, big, fine);
  if (!big) {
    form(grass, g, p => { p.moveTo(24, 620); p.quadraticCurveTo(250, 430, 520, 600); p.quadraticCurveTo(850, 440, 1176, 590); p.lineTo(1176, 740); p.lineTo(24, 740); });
    if (fine) trees(g, rng, [[80, 640, 64], [170, 640, 44], [1140, 640, 40]]);
  }
  road(g, 724, big);
  layer(g, 'body');
  flat(snow, g, 100, 230, 660, 420, 40);
  form(snow, g, p => { p.moveTo(760, 330); p.lineTo(910, 330); p.quadraticCurveTo(950, 335, 975, 380); p.lineTo(1030, 490); p.quadraticCurveTo(1120, 500, 1120, 570); p.lineTo(1120, 650); p.lineTo(760, 650); });
  form(pale, g, p => { p.moveTo(795, 370); p.lineTo(935, 370); p.lineTo(1000, 495); p.lineTo(795, 495); });
  face(g, 870, 445, 44);
  flat(trim, g, 100, 520, 1020, big ? 90 : 60, 4);
  const hx = big ? 430 : 410, hy = 375, s = big ? 1.15 : 1;
  if (heart) form(red, g, p => { p.moveTo(hx, hy + 95 * s); p.bezierCurveTo(hx - 180 * s, hy - 20 * s, hx - 70 * s, hy - 130 * s, hx, hy - 45 * s); p.bezierCurveTo(hx + 70 * s, hy - 130 * s, hx + 180 * s, hy - 20 * s, hx, hy + 95 * s); });
  else star(red, g, hx, hy, 110 * s);
  form(blue, g, p => p.arc(820, 330, 50, Math.PI, 0));
  if (!big) {
    form(blue, g, p => p.arc(180, 230, 36, Math.PI, 0));
    flat(pale, g, 150, 300, 110, 100, 16); flat(pale, g, 570, 300, 130, 100, 16);
    line(g, p => { p.moveTo(290, 240); p.lineTo(290, 515); p.moveTo(540, 240); p.lineTo(540, 515); });
    flat(grey, g, 515, 430, 14, 60, 4); flat(red, g, 102, 440, 34, 60, 8);
  }
  if (fine) { line(g, p => { p.moveTo(770, 505); p.lineTo(770, 640); p.moveTo(1000, 500); p.lineTo(1010, 640); }); flat(grey, g, 800, 590, 60, 18, 6); fill(coal, g, 1010, 455, 18, 30); for (let x = 130; x < 700; x += 80) sides(sun, g, x, 580, x + 30, 530, x + 60, 530, x + 30, 580); flat(grey, g, 340, 196, 300, 34, 8); }
  fill(sun, g, 1090, 560, 20, 30);
  flat(coal, g, 80, 640, 1070, 30, 10);
  wheels(g, [280, 930], 650, 80, big, fine, grey);
  layer(g);
}

// ---- building site ----
function site(g, rng, big, fine) {
  weather(g, rng, big, fine, 1070);
  if (!big) {
    form(sand, g, p => { p.moveTo(24, 700); p.quadraticCurveTo(200, 420, 450, 700); });
    if (fine) { flat(sun, g, 500, 200, 26, 520, 6); flat(sun, g, 380, 200, 320, 26, 6); line(g, p => { p.moveTo(680, 226); p.lineTo(680, 320); }); flat(red, g, 650, 320, 60, 40, 8); }
  }
  ground(wood, g, 750, 10);
  if (fine) for (const [x, y] of [[110, 825], [420, 850], [760, 830], [1090, 850]]) fill(grey, g, x, y, 30, 18);
}
function stones(g, list) { for (const [x, y, r, c] of list) form(c, g, p => { p.moveTo(x - r, y + r * 0.5); p.lineTo(x - r * 0.7, y - r * 0.6); p.lineTo(x + r * 0.2, y - r); p.lineTo(x + r, y - r * 0.2); p.lineTo(x + r * 0.7, y + r * 0.7); }); }
function dumptruck(g, rng, big, fine) {
  const body = paint(rng, [sun, orange, green]), tip = paint(rng, [red, blue, teal]);
  site(g, rng, big, fine);
  layer(g, 'body');
  flat(coal, g, 110, 580, 980, 60, 14);
  stones(g, big ? [[270, 250, 90, grey], [470, 225, 105, wood], [630, 260, 80, grey]] : [[190, 275, 60, grey], [300, 240, 75, wood], [430, 215, 80, grey], [560, 235, 72, sand], [670, 280, 62, grey]]);
  form(tip, g, p => { p.moveTo(60, 270); p.lineTo(750, 270); p.lineTo(720, 570); p.lineTo(160, 570); });
  flat(tip, g, 50, 250, 720, 40, 10);
  if (!big) for (const x of [230, 370, 510, 630]) flat(tip, g, x - 22, 310, 44, 230, 10);
  form(body, g, p => { p.moveTo(790, 280); p.lineTo(980, 280); p.quadraticCurveTo(1015, 285, 1030, 320); p.lineTo(1070, 440); p.quadraticCurveTo(1140, 445, 1140, 500); p.lineTo(1140, 640); p.lineTo(790, 640); });
  form(pale, g, p => { p.moveTo(825, 320); p.lineTo(990, 320); p.lineTo(1035, 440); p.lineTo(825, 440); });
  face(g, 915, 392, 40);
  form(sun, g, p => { p.moveTo(868, 372); p.quadraticCurveTo(915, 305, 962, 372); });
  fill(sun, g, 1108, 525, 22, 30);
  if (!big) { flat(coal, g, 1010, 560, 150, 50, 10); for (let y = 500; y <= 540; y += 20) line(g, p => { p.moveTo(1010, y); p.lineTo(1080, y); }); flat(coal, g, 750, 200, 36, 400, 8); flat(grey, g, 875, 248, 50, 32, 8); }
  if (fine) { for (let x = 80; x < 750; x += 90) dot(g, x, 270, 8); line(g, p => { p.moveTo(850, 455); p.lineTo(850, 630); p.moveTo(1000, 455); p.lineTo(1000, 630); }); flat(coal, g, 860, 480, 60, 20, 6); }
  wheels(g, big ? [330, 930] : [255, 465, 940], 645, big ? 110 : 98, big, fine, body);
  layer(g);
}
function digger(g, rng, big, fine) {
  const body = paint(rng, [sun, amber, orange]), dirt = paint(rng, [brown, wood]);
  weather(g, rng, big, fine, 140);
  if (!big) {
    if (fine) { house(g, 60, 560, 190, 170, cream, red, false); flat(grey, g, 280, 450, 130, 110, 8); for (let x = 40; x < 460; x += 70) flat(wood, g, x, 560, 24, 90, 6); }
    ground(sand, g, 610, 24);
  }
  ground(wood, g, 760, 10);
  form(dirt, g, p => { p.moveTo(820, 785); p.quadraticCurveTo(990, 540, 1170, 785); });
  layer(g, 'body');
  // tracks
  flat(coal, g, 80, 610, 620, 180, 90);
  flat(grey, g, 120, 650, 540, 100, 50);
  const rollers = big ? [180, 600] : [175, 320, 460, 605];
  for (const x of rollers) { fill(coal, g, x, 700, 44); fill(body, g, x, 700, 18); }
  if (fine) for (let x = 160; x < 640; x += 60) { flat(grey, g, x, 612, 32, 26, 6); flat(grey, g, x, 762, 32, 26, 6); }
  flat(coal, g, 280, 560, 220, 60, 10);
  // house with its cab
  form(body, g, p => { p.moveTo(100, 570); p.lineTo(100, 420); p.quadraticCurveTo(110, 390, 160, 390); p.lineTo(300, 390); p.lineTo(300, 200); p.quadraticCurveTo(305, 175, 340, 175); p.lineTo(540, 175); p.lineTo(600, 390); p.lineTo(640, 570); });
  form(pale, g, p => { p.moveTo(335, 210); p.lineTo(515, 210); p.lineTo(565, 390); p.lineTo(335, 390); });
  face(g, 440, 335, 46);
  form(red, g, p => { p.moveTo(386, 310); p.quadraticCurveTo(440, 240, 494, 310); });
  if (!big) { flat(coal, g, 170, 310, 40, 80, 8); line(g, p => { p.moveTo(440, 390); p.lineTo(440, 570); p.moveTo(320, 390); p.lineTo(320, 570); }); for (const y of [430, 460, 490]) line(g, p => { p.moveTo(130, y); p.lineTo(240, y); }); }
  if (fine) { flat(coal, g, 460, 430, 70, 18, 6); flat(coal, g, 100, 535, 540, 35, 6); star(red, g, 270, 470, 30); flat(sun, g, 395, 140, 60, 36, 12); }
  // the long arm
  sides(body, g, 560, 480, 760, 140, 830, 150, 650, 520);
  sides(body, g, 760, 140, 830, 120, 1010, 420, 940, 450);
  fill(grey, g, 795, 155, 36); fill(grey, g, 605, 500, 32);
  if (!big) { line(g, p => { p.moveTo(640, 500); p.lineTo(760, 290); }); sides(grey, g, 628, 505, 645, 520, 730, 390, 712, 378); fill(grey, g, 975, 432, 24); }
  // bucket with teeth
  form(body, g, p => { p.moveTo(920, 430); p.lineTo(1030, 405); p.quadraticCurveTo(1150, 480, 1120, 610); p.lineTo(900, 560); p.quadraticCurveTo(890, 480, 920, 430); });
  const teeth = big ? 3 : 4, step = 220 / teeth;
  for (let i = 0; i < teeth; i++) { const x = 900 + i * step, y = 560 + i * step * 0.227; sides(grey, g, x, y, x + step, y + step * 0.227, x + step * 0.3, y + 55); }
  layer(g);
  stones(g, big ? [[960, 750, 55, grey]] : [[930, 740, 34, grey], [1010, 700, 44, sand], [1080, 750, 36, grey], [970, 640, 24, dirt], [1040, 660, 20, dirt]]);
}
function cementmixer(g, rng, big, fine) {
  const body = paint(rng, [red, blue, green, orange]), band = body === orange ? teal : orange;
  site(g, rng, big, fine);
  layer(g, 'body');
  flat(coal, g, 90, 580, 1000, 60, 14);
  sides(grey, g, 190, 580, 250, 470, 310, 580);
  sides(grey, g, 620, 580, 660, 450, 710, 580);
  // the turning drum, tipped up at the back
  const drum = p => { p.moveTo(150, 300); p.quadraticCurveTo(160, 250, 220, 250); p.bezierCurveTo(400, 210, 640, 260, 730, 420); p.quadraticCurveTo(765, 500, 690, 540); p.bezierCurveTo(500, 600, 250, 560, 160, 420); p.quadraticCurveTo(140, 360, 150, 300); };
  form(snow, g, drum);
  g.save(); g.beginPath(); drum(g); g.clip();
  const n = big ? 2 : fine ? 5 : 3;
  for (let i = 0; i < n; i++) { const x = 230 + i * (420 / (n - (big ? 0.5 : 0))) + (big ? 40 : 0), w = 210 / n; sides(band, g, x, 180, x + w, 180, x + w - 120, 640, x - 120, 640); }
  g.restore();
  line(g, drum);
  sides(grey, g, 80, 250, 215, 255, 165, 340, 130, 330);
  if (!big) { sides(grey, g, 60, 360, 130, 390, 90, 540, 40, 520); flat(coal, g, 90, 440, 40, 160, 8); }
  form(body, g, p => { p.moveTo(790, 300); p.lineTo(980, 300); p.quadraticCurveTo(1015, 305, 1030, 340); p.lineTo(1065, 440); p.quadraticCurveTo(1140, 445, 1140, 500); p.lineTo(1140, 640); p.lineTo(790, 640); });
  form(pale, g, p => { p.moveTo(825, 338); p.lineTo(990, 338); p.lineTo(1030, 440); p.lineTo(825, 440); });
  face(g, 915, 398, 36);
  fill(sun, g, 1108, 525, 22, 30);
  flat(amber, g, 880, 258, 70, 42, 14);
  if (!big) { flat(coal, g, 1010, 565, 150, 45, 10); line(g, p => { p.moveTo(850, 455); p.lineTo(850, 630); p.moveTo(1010, 455); p.lineTo(1010, 630); }); flat(grey, g, 865, 480, 60, 20, 6); }
  if (fine) { for (let y = 490; y <= 545; y += 24) line(g, p => { p.moveTo(1035, y); p.lineTo(1110, y); }); star(sun, g, 920, 550, 36); flat(sun, g, 500, 590, 120, 30, 8); }
  wheels(g, big ? [320, 940] : [260, 470, 940], 645, big ? 105 : 95, big, fine, sun);
  layer(g);
}
function towtruck(g, rng, big, fine) {
  const body = paint(rng, [amber, teal, blue]), broken = paint(rng, [red, violet, green]);
  weather(g, rng, big, fine, 140);
  if (!big) { ground(grass, g, 600, 24); if (fine) { trees(g, rng, [[80, 590, 56], [480, 600, 44], [1130, 590, 56]]); house(g, 250, 610, 170, 140, cream, red, false); } }
  road(g, 724, big);
  layer(g, 'body');
  // the car being carried, tipped up on the back
  at(g, 325, 470, 1, -0.12, () => {
    littlecar(g, 0, 0, 1, broken, big);
    if (!big) { fill(sun, g, 190, -55, 14, 20); line(g, p => { p.moveTo(0, -95); p.lineTo(0, -15); }); flat(snow, g, -50, -75, 36, 14, 5); }
  });
  sides(grey, g, 70, 520, 560, 455, 640, 540, 640, 590, 90, 570);
  flat(body, g, 60, 560, 720, 80, 16);
  flat(coal, g, 640, 300, 40, 270, 8);
  sides(coal, g, 670, 320, 650, 285, 470, 190, 455, 225);
  line(g, p => { p.moveTo(465, 212); p.lineTo(465, 280); });
  line(g, p => p.arc(465, 298, 18, -TAU / 4, Math.PI * 0.9));
  form(body, g, p => { p.moveTo(720, 340); p.lineTo(930, 340); p.quadraticCurveTo(965, 345, 985, 380); p.lineTo(1035, 480); p.quadraticCurveTo(1140, 490, 1140, 560); p.lineTo(1140, 640); p.lineTo(720, 640); });
  form(pale, g, p => { p.moveTo(755, 375); p.lineTo(945, 375); p.lineTo(995, 480); p.lineTo(755, 480); });
  face(g, 870, 430, 40);
  form(orange, g, p => { p.moveTo(770, 340); p.quadraticCurveTo(775, 270, 830, 270); p.quadraticCurveTo(885, 270, 890, 340); });
  fill(sun, g, 1105, 550, 22, 30);
  if (!big) { line(g, p => { p.moveTo(775, 490); p.lineTo(775, 630); p.moveTo(985, 485); p.lineTo(985, 630); }); flat(grey, g, 800, 510, 60, 20, 6); flat(coal, g, 1080, 610, 80, 44, 10); }
  if (fine) { for (let x = 80; x < 640; x += 90) sides(coal, g, x, 640, x + 40, 560, x + 75, 560, x + 35, 640); star(sun, g, 900, 565, 40); line(g, p => { p.moveTo(830, 250); p.lineTo(830, 215); p.moveTo(765, 290); p.lineTo(735, 265); p.moveTo(895, 290); p.lineTo(925, 265); }); }
  layer(g);
  if (fine) { cone(g, 600, 850, 56); }
  layer(g, 'body');
  wheels(g, [240, 930], 645, 90, big, fine, grey);
  layer(g);
}
function cartransporter(g, rng, big, fine) {
  const c = [red, blue, green, violet, orange, sun], o = int(rng, 0, 5), col = i => c[(i + o) % 6];
  const cab = paint(rng, [teal, navy, deep]);
  if (!big) { sunny(g, 1080, 100, 50); cloud(g, 950, 250, 60); ground(grass, g, 650, 20); }
  if (fine) { trees(g, rng, [[1110, 640, 46], [940, 640, 36]]); cloud(g, 820, 100, 60); }
  road(g, 764, big);
  layer(g, 'body');
  // two decks on posts
  for (const x of big ? [60, 810] : [60, 340, 640, 810]) flat(grey, g, x, 370, 26, 320, 6);
  flat(grey, g, 40, 390, 840, 36, 10);
  flat(grey, g, 40, 660, 860, 46, 10);
  const top = big ? [[460, 0]] : [[185, 0], [455, 1], [725, 2]];
  for (const [x, i] of top) littlecar(g, x, 345, big ? 1.05 : 0.63, col(i), big);
  const low = big ? [[280, 2]] : [[220, 3], [540, 4]];
  for (const [x, i] of low) littlecar(g, x, 630, big ? 0.9 : 0.68, col(i), big);
  form(cab, g, p => { p.moveTo(900, 420); p.lineTo(1030, 420); p.quadraticCurveTo(1065, 425, 1080, 460); p.lineTo(1110, 550); p.quadraticCurveTo(1170, 555, 1170, 600); p.lineTo(1170, 710); p.lineTo(880, 710); p.lineTo(880, 440); });
  form(pale, g, p => { p.moveTo(920, 455); p.lineTo(1040, 455); p.lineTo(1075, 550); p.lineTo(920, 550); });
  face(g, 985, 510, 32);
  fill(sun, g, 1140, 625, 18, 26);
  if (!big) { line(g, p => { p.moveTo(1055, 560); p.lineTo(1055, 700); }); flat(grey, g, 940, 580, 55, 18, 6); flat(amber, g, 950, 385, 50, 35, 12); for (let x = 90; x < 860; x += fine ? 70 : 140) { fill(coal, g, x, 408, 9); } }
  if (fine) { for (let x = 395; x < 640; x += 55) flat(sun, g, x, 672, 34, 22, 6); for (const [x, y] of [[760, 540], [760, 620]]) star(sun, g, x, y, 28); }
  for (const x of big ? [180, 700, 1040] : [140, 280, 700, 1040]) wheel(g, x, 710, 62, big, fine, sun);
  layer(g);
}
function offroader(g, rng, big, fine) {
  const body = paint(rng, [green, orange, red, teal]), load = paint(rng, [sun, violet, blue]);
  sunny(g, 1080, 110, big ? 66 : 54);
  form(violet, g, p => { p.moveTo(24, 640); p.lineTo(300, 150); p.lineTo(620, 640); });
  form(navy, g, p => { p.moveTo(470, 640); p.lineTo(820, 230); p.lineTo(1176, 640); });
  sides(snow, g, 232, 270, 300, 150, 376, 266, 335, 245, 300, 285, 265, 248);
  if (!big) sides(snow, g, 758, 303, 820, 230, 884, 303, 850, 285, 820, 318, 790, 287);
  if (!big) cloud(g, 600, 120, 75);
  ground(grass, g, 590, 30);
  if (fine) trees(g, rng, [[80, 620, 60], [170, 600, 44], [1130, 610, 58], [1050, 590, 40]]);
  form(wood, g, p => { p.moveTo(24, 750); p.quadraticCurveTo(300, 700, 560, 760); p.quadraticCurveTo(900, 800, 1176, 690); p.lineTo(1176, 876); p.lineTo(24, 876); });
  layer(g, 'body');
  at(g, 610, 660, 1, -0.05, () => {
    if (!big) { flat(load, g, -250, -440, 170, 80, 20); flat(brown, g, -60, -420, 150, 60, 16); flat(coal, g, -290, -370, 420, 26, 8); }
    form(body, g, p => { p.moveTo(-380, 0); p.lineTo(-380, -200); p.lineTo(-310, -200); p.lineTo(-300, -345); p.lineTo(130, -345); p.lineTo(200, -200); p.lineTo(370, -190); p.quadraticCurveTo(405, -185, 405, -150); p.lineTo(405, 0); });
    for (const [x, w] of big ? [[-260, 180], [-50, 180]] : [[-270, 130], [-115, 130], [40, 90]]) form(pale, g, p => { p.moveTo(x, -200); p.lineTo(x, -310); p.lineTo(x + w, -310); p.lineTo(x + w + (x > -100 ? 40 : 0), -200); });
    face(g, big ? 30 : -50, -245, 38);
    fill(sun, g, 375, -135, 22, 30);
    flat(coal, g, -400, -30, 80, 45, 10); flat(coal, g, 340, -30, 100, 45, 10);
    if (!big) {
      fill(coal, g, -395, -130, 42, 78); fill(grey, g, -395, -130, 18, 34);
      line(g, p => { p.moveTo(-130, -190); p.lineTo(-130, 0); p.moveTo(140, -190); p.lineTo(140, 0); });
      flat(grey, g, -105, -160, 55, 18, 6); flat(grey, g, 30, -160, 55, 18, 6);
      flat(coal, g, -130, -10, 250, 34, 8);
    }
    if (fine) { for (const x of [300, 330, 360]) line(g, p => { p.moveTo(x, -170); p.lineTo(x, -90); }); for (const x of [-80, 40]) fill(sun, g, x, -365, 20); for (const x of [-250, 160]) star(snow, g, x - 0, -90, 0.1); star(sun, g, 90, -90, 34); }
    wheels(g, [-230, 245], 0, 100, big, fine, body);
  });
  layer(g);
  stones(g, big ? [[130, 810, 55, grey]] : [[110, 810, 46, grey], [1080, 790, 50, grey], [520, 840, 30, grey]]);
}
function beachcar(g, rng, big, fine) {
  const body = paint(rng, [red, teal, violet, orange]), ball = int(rng, 0, 1);
  sunny(g, 1070, 120, big ? 70 : 58);
  if (!big) { cloud(g, 640, 110, 75); form(blue, g, p => { p.moveTo(24, 450); for (let x = 24; x < 1150; x += 192) p.quadraticCurveTo(x + 96, 420, x + 192, 450); p.lineTo(1176, 620); p.lineTo(24, 620); }); sides(snow, g, 560, 410, 560, 260, 660, 405); sides(red, g, 500, 420, 690, 420, 660, 460, 530, 460); }
  ground(sand, g, 600, 20);
  if (!big) palm(g, 110, 640, 110);
  road(g, 724, big);
  layer(g, 'body');
  // surfboard and passengers in an open, rounded car
  if (!big) { fill(sun, g, 270, 390, 52, 170, -0.45); line(g, p => { p.moveTo(196, 240); p.lineTo(345, 540); }); }
  for (const [x, skin, hair] of big ? [[520, wood, coal], [700, sand, brown]] : [[420, sand, brown], [540, wood, coal], [700, brown, coal]]) {
    fill(hair, g, x, 378, 62);
    face(g, x, 392, 54, skin);
    flat(PAINT[x % 6], g, x - 45, 440, 90, 80, 26);
  }
  form(pale, g, p => { p.moveTo(770, 480); p.lineTo(800, 330); p.lineTo(840, 330); p.lineTo(870, 480); });
  form(body, g, p => { p.moveTo(120, 650); p.quadraticCurveTo(110, 490, 260, 480); p.quadraticCurveTo(340, 475, 370, 470); p.quadraticCurveTo(600, 500, 770, 470); p.lineTo(900, 470); p.quadraticCurveTo(1120, 470, 1135, 600); p.lineTo(1135, 650); });
  form(snow, g, p => { p.moveTo(125, 560); p.quadraticCurveTo(600, 600, 1125, 555); p.lineTo(1133, 595); p.quadraticCurveTo(600, 640, 118, 600); });
  fill(sun, g, 1085, 525, 30, 34);
  flat(grey, g, 80, 640, 110, 38, 18); flat(grey, g, 1070, 640, 100, 38, 18);
  if (!big) { line(g, p => { p.moveTo(440, 495); p.quadraticCurveTo(430, 580, 470, 650); p.moveTo(770, 490); p.lineTo(765, 645); }); flat(grey, g, 680, 510, 60, 18, 8); flat(red, g, 122, 520, 34, 40, 14); }
  if (fine) { for (const x of [200, 250]) fill(coal, g, x, 535, 10, 24); line(g, p => { p.moveTo(940, 480); p.quadraticCurveTo(1020, 500, 1050, 550); }); fill(coal, g, 865, 420, 26, 18); }
  wheels(g, [310, 930], 650, 80, big, fine, body);
  if (ball && !big) { fill(snow, g, 620, 830, 40); sides(red, g, 620, 790, 645, 830, 620, 870, 595, 830); }
  layer(g);
}
function rallycar(g, rng, big, fine) {
  const body = paint(rng, [blue, red, green, violet]), trim = paint(rng, [sun, amber]), kind = int(rng, 0, 2);
  weather(g, rng, big, fine, 140);
  if (!big) { ground(grass, g, 520, 40); trees(g, rng, [[1100, 530, 80], [960, 500, 54]]); if (fine) { trees(g, rng, [[330, 500, 46], [430, 520, 60], [800, 500, 40]]); for (let x = 500; x < 760; x += 90) { flat(wood, g, x, 450, 22, 90, 6); } flat(snow, g, 480, 465, 300, 26, 8); } }
  form(wood, g, p => { p.moveTo(24, 690); p.quadraticCurveTo(600, 640, 1176, 720); p.lineTo(1176, 876); p.lineTo(24, 876); });
  // mud thrown up behind
  form(brown, g, p => { p.moveTo(300, 720); p.quadraticCurveTo(200, 500, 60, 480); p.quadraticCurveTo(120, 560, 40, 580); p.quadraticCurveTo(110, 630, 30, 690); p.quadraticCurveTo(120, 760, 300, 720); });
  for (const [x, y, r] of big ? [[110, 420, 36]] : [[90, 430, 28], [180, 420, 20], [60, 770, 24], [210, 800, 30]]) fill(brown, g, x, y, r);
  layer(g, 'body');
  at(g, 660, 655, 1, -0.09, () => {
    form(body, g, p => { p.moveTo(-390, 0); p.lineTo(-385, -170); p.quadraticCurveTo(-370, -190, -320, -190); p.lineTo(-200, -320); p.quadraticCurveTo(-170, -340, -130, -340); p.lineTo(90, -340); p.quadraticCurveTo(130, -335, 160, -310); p.lineTo(260, -200); p.quadraticCurveTo(420, -180, 430, -110); p.lineTo(430, 0); });
    form(body, g, p => { p.moveTo(-320, -190); p.lineTo(-420, -290); p.lineTo(-270, -290); p.lineTo(-240, -270); });
    form(pale, g, p => { p.moveTo(-260, -200); p.lineTo(-170, -302); p.lineTo(-50, -302); p.lineTo(-50, -200); });
    form(pale, g, p => { p.moveTo(-10, -302); p.lineTo(105, -302); p.lineTo(200, -200); p.lineTo(-10, -200); });
    driver(g, 65, -235, 42, trim);
    form(trim, g, p => { p.moveTo(-388, -120); p.lineTo(120, -130); p.lineTo(300, -190); p.lineTo(340, -182); p.lineTo(170, -80); p.lineTo(-388, -70); });
    emblem(g, kind, -70, -105, big ? 68 : 52, red);
    fill(sun, g, 390, -115, 24, 30);
    if (!big) { flat(coal, g, -90, -368, 130, 28, 10); line(g, p => { p.moveTo(-145, -185); p.lineTo(-145, 0); p.moveTo(40, -190); p.lineTo(40, 0); }); for (const x of [300, 345]) { fill(grey, g, x, -50, 30); fill(sun, g, x, -50, 16); } flat(red, g, -390, -175, 30, 44, 8); }
    if (fine) { for (let i = 0; i < 3; i++) star(snow, g, -320 + i * 56, -155, 24); flat(grey, g, -120, -170, 55, 16, 6); }
    wheels(g, [-230, 260], 0, 98, big, fine, sun);
  layer(g);
    for (const x of [-230, 260]) form(brown, g, p => { p.moveTo(x - 130, 78); p.quadraticCurveTo(x - 90, 30, x - 50, 80); p.quadraticCurveTo(x, 50, x + 40, 84); p.quadraticCurveTo(x + 90, 60, x + 120, 100); p.quadraticCurveTo(x, 130, x - 130, 78); });
  });
}

// ---- places for cars ----
function topcar(g, x, y, s, turn, colour, fine) {
  at(g, x, y, s, turn, () => scaled(g, 0, 0, s, () => {
    for (const [a, b] of [[-62, -55], [32, -55], [-62, 27], [32, 27]]) flat(coal, g, a, b, 38, 28, 8);
    flat(colour, g, -85, -40, 170, 80, 30);
    flat(pale, g, -5, -28, 40, 56, 12);
    if (fine) { flat(snow, g, -75, -10, 60, 20, 6); flat(sun, g, 66, -28, 14, 18, 5); flat(sun, g, 66, 10, 14, 18, 5); }
  }));
}
function racetrack(g, rng, big, fine) {
  const o = int(rng, 0, 5), col = i => PAINT[(i + o) % 6], bend = int(rng, 0, 1);
  flat(grass, g, 30, 30, 1140, 840, 40);
  form(grey, g, p => { p.moveTo(250, 80); p.lineTo(950, 80); p.bezierCurveTo(1200, 80, 1200, 820, 950, 820); p.lineTo(250, 820); p.bezierCurveTo(0, 820, 0, 80, 250, 80); });
  form(grass, g, p => {
    p.moveTo(330, 280); p.lineTo(470, 280);
    if (bend) p.bezierCurveTo(530, 420, 670, 420, 730, 280); else p.lineTo(730, 280);
    p.lineTo(870, 280); p.bezierCurveTo(980, 280, 980, 620, 870, 620); p.lineTo(330, 620); p.bezierCurveTo(220, 620, 220, 280, 330, 280);
  });
  chequer(g, 575, 620, 2, big ? 4 : 5, 40, big ? 50 : 40);
  if (big) {
    topcar(g, 400, 720, 1.5, 0, col(0)); topcar(g, 790, 180, 1.5, Math.PI + 0.1, col(2));
    fill(blue, g, 420, 450, 110, 80); star(sun, g, 770, 480, 100);
    return;
  }
  const cars = [[400, 675, 0], [300, 760, 0], [790, 720, -0.05], [960, 190, Math.PI + 0.45], [690, 155, Math.PI], [300, 185, Math.PI - 0.4]];
  cars.slice(0, fine ? 6 : 4).forEach(([x, y, t], i) => topcar(g, x, y, fine ? 1.1 : 1.35, t, col(i), fine));
  // infield: a stand, a pond and trees
  flat(red, g, 330, 330, 120, 250, 16);
  for (let y = 355; y < 560; y += fine ? 50 : 95) for (const x of [365, 415]) fill((x + y) % 2 ? wood : sun, g, x, y + 8, fine ? 20 : 26);
  fill(blue, g, 600, 510, 110, 62);
  for (const [x, y] of fine ? [[800, 370], [880, 450], [790, 540], [500, 370], [710, 420]] : [[810, 400], [830, 540]]) { fill(forest, g, x, y, 45); fill(green, g, x, y, 24); }
  if (fine) { fill(snow, g, 590, 505, 30, 14); for (let x = 260; x <= 940; x += 85) { flat(red, g, x - 30, 58, 45, 22, 4); flat(red, g, x - 30, 820, 45, 22, 4); } for (let y = 360; y <= 500; y += 70) for (const x of [145, 1030]) flat(snow, g, x, y, 14, 45, 4); }
}
function carlift(g, rng, big, fine) {
  const car = paint(rng, [red, blue, green, violet, orange]), wall = paint(rng, [cream, sky]);
  flat(wall, g, 40, 40, 1120, 700, 10);
  flat(grey, g, 24, 740, 1152, 136, 4);
  // the lift and the car on it
  for (const x of [190, 810]) flat(sun, g, x, 150, 60, 610, 10);
  flat(coal, g, 140, 450, 740, 44, 10);
  if (!big) for (const x of [190, 810]) for (let y = 540; y < 740; y += 70) sides(coal, g, x, y, x + 60, y - 30, x + 60, y, x, y + 30);
  littlecar(g, 510, 375, 1.45, car, big);
  if (!big) { fill(sun, g, 780, 290, 18, 26); line(g, p => { p.moveTo(500, 242); p.lineTo(500, 370); }); flat(grey, g, 420, 265, 50, 16, 6); }
  // the mechanic underneath, holding a spanner
  flat(blue, g, 430, 640, 130, 170, 30);
  for (const x of [445, 500]) flat(blue, g, x, 790, 45, 50, 8);
  face(g, 495, 588, 60);
  form(red, g, p => { p.moveTo(432, 562); p.quadraticCurveTo(495, 482, 558, 562); });
  form(wood, g, p => { p.moveTo(550, 665); p.lineTo(640, 590); p.lineTo(665, 620); p.lineTo(560, 715); });
  at(g, 665, 585, 1, 0.7, () => { flat(grey, g, -16, -40, 32, 130, 10); form(grey, g, p => p.arc(0, -55, 38, -TAU / 4 + 0.55, -TAU / 4 - 0.55 + TAU)); });
  // tool wall and tyres
  if (!big) flat(wood, g, 920, 130, 220, 210, 12);
  for (let i = 0; i < (big ? 0 : 3); i++) { const x = 965 + i * 65; flat(grey, g, x - 12, 180, 24, 130, 8); fill(grey, g, x, 180, 28); }
  for (let i = 0; i < 3; i++) { const y = 790 - i * 90; flat(coal, g, 920, y - 40, 210, 86, 40); if (!big) flat(grey, g, 985, y - 12, 80, 28, 12); }
  if (!big) {
    flat(red, g, 60, 610, 130, 170, 12); for (const y of [630, 680, 730]) { flat(grey, g, 75, y, 100, 36, 8); }
    fill(snow, g, 100, 120, 55); line(g, p => { p.moveTo(100, 80); p.lineTo(100, 120); p.lineTo(130, 135); });
  }
  if (fine) {
    for (let x = 280; x < 790; x += 100) { flat(sun, g, x, 40, 60, 40, 8); }
    sides(sun, g, 300, 740, 380, 740, 360, 640, 320, 640); line(g, p => { p.moveTo(340, 640); p.lineTo(340, 610); });
    for (const x of [280, 740]) { flat(teal, g, x, 800, 60, 60, 12); }
    for (const x of [640, 690]) fill(grey, g, x, 840, 18);
    flat(snow, g, 940, 420, 170, 130, 12); star(sun, g, 1025, 485, 48);
  }
}
function carface(g, rng, big, fine) {
  const body = paint(rng, [red, blue, green, orange, violet, teal]), trim = paint(rng, [snow, sun]);
  if (!big) { sunny(g, 105, 110, 52); cloud(g, 1070, 120, 65); ground(grass, g, 560, 20); }
  ground(grey, g, 770, 10);
  for (const x of [150, 890]) flat(coal, g, x, 640, 160, 190, 50);
  // cabin and windscreen with a driver
  form(body, g, p => { p.moveTo(250, 440); p.lineTo(330, 160); p.quadraticCurveTo(350, 100, 420, 95); p.lineTo(780, 95); p.quadraticCurveTo(850, 100, 870, 160); p.lineTo(950, 440); });
  form(pale, g, p => { p.moveTo(310, 420); p.lineTo(375, 185); p.quadraticCurveTo(385, 150, 420, 148); p.lineTo(780, 148); p.quadraticCurveTo(815, 150, 825, 185); p.lineTo(890, 420); });
  face(g, 460, 320, 66);
  if (!big) { flat(red, g, 395, 385, 130, 40, 18); line(g, p => p.arc(460, 430, 70, Math.PI, 0)); line(g, p => { p.moveTo(600, 415); p.lineTo(720, 260); p.moveTo(660, 415); p.lineTo(790, 300); }); flat(coal, g, 555, 165, 90, 34, 10); }
  // mirrors
  for (const d of [-1, 1]) { sides(body, g, 600 + d * 330, 390, 600 + d * 420, 370, 600 + d * 420, 400, 600 + d * 345, 425); fill(body, g, 600 + d * 465, 380, 68, 50); }
  form(body, g, p => { p.moveTo(110, 720); p.lineTo(120, 530); p.quadraticCurveTo(140, 420, 320, 410); p.lineTo(880, 410); p.quadraticCurveTo(1060, 420, 1080, 530); p.lineTo(1090, 720); p.quadraticCurveTo(1085, 750, 1050, 750); p.lineTo(150, 750); p.quadraticCurveTo(115, 750, 110, 720); });
  // headlamps and grille
  for (const x of [280, 920]) { fill(grey, g, x, 540, 100); fill(sun, g, x, 540, big ? 60 : 72); if (!big) { fill(coal, g, x, 540, 36); fill(snow, g, x - 12, 528, 13); } }
  form(coal, g, p => { p.moveTo(420, 560); p.lineTo(780, 560); p.quadraticCurveTo(760, 690, 600, 695); p.quadraticCurveTo(440, 690, 420, 560); });
  if (!big) for (const x of fine ? [462, 510, 558, 606, 654, 702] : [480, 565, 650]) flat(grey, g, x, 578, 30, 90, 14);
  if (!big) { sides(trim, g, 540, 412, 660, 412, 640, 530, 560, 530); star(body === red ? blue : red, g, 600, 465, 32); }
  flat(grey, g, 80, 710, 1040, 70, 34);
  flat(snow, g, 500, 720, 200, 75, 12);
  if (!big) for (const x of [210, 990]) fill(orange, g, x, 665, 52, 30);
  if (fine) { for (const x of [545, 600, 655]) star(sun, g, x, 757, 24); line(g, p => { p.moveTo(330, 415); p.quadraticCurveTo(400, 470, 430, 560); p.moveTo(870, 415); p.quadraticCurveTo(800, 470, 770, 560); }); for (const x of [370, 830]) fill(snow, g, x, 745, 24); for (const x of [170, 910]) for (let y = 790; y < 830; y += 24) line(g, p => { p.moveTo(x + 20, y); p.lineTo(x + 100, y); }); trees(g, rng, [[70, 700, 40], [1135, 700, 40]]); }
}

// ---- badges, all our own ----
// Rays behind a badge, so the sheet around it is never one empty piece.
function rays(g, big, colour) {
  flat(cream, g, 30, 30, 1140, 840, 40);
  const n = big ? 5 : 9, pts = [];
  for (let i = 0; i <= n * 2; i++) pts.push(i / (n * 2));
  if (big) return;
  for (let i = 0; i < n; i++) { const a = Math.PI + pts[i * 2 + 1] * Math.PI - 0.08, b = a + 0.16; sides(colour, g, 600, 450, 600 + Math.cos(a) * 560, 450 + Math.sin(a) * 400, 600 + Math.cos(b) * 560, 450 + Math.sin(b) * 400); }
}
const shield = (k = 1) => p => { const X = x => 600 + (x - 600) * k, Y = y => 440 + (y - 440) * k; p.moveTo(X(310), Y(130)); p.quadraticCurveTo(X(450), Y(175), X(600), Y(100)); p.quadraticCurveTo(X(750), Y(175), X(890), Y(130)); p.bezierCurveTo(X(930), Y(470), X(850), Y(660), X(600), Y(790)); p.bezierCurveTo(X(350), Y(660), X(270), Y(470), X(310), Y(130)); };
function ribbon(g, y, colour, big) {
  for (const d of [-1, 1]) sides(colour, g, 600 + d * 260, y - 20, 600 + d * 500, y - 20, 600 + d * 440, y + 40, 600 + d * 500, y + 100, 600 + d * 260, y + 100);
  form(colour, g, p => { p.moveTo(280, y); p.quadraticCurveTo(600, y + 60, 920, y); p.lineTo(920, y + 80); p.quadraticCurveTo(600, y + 140, 280, y + 80); });
  if (!big) for (const x of [480, 600, 720]) star(sun, g, x, y + (x === 600 ? 70 : 62), 30);
}
function badgeshield(g, rng, big, fine) {
  const a = paint(rng), b = a === blue ? red : blue, lean = int(rng, 0, 1) ? 1 : -1;
  rays(g, big, sky);
  form(grey, g, shield(1));
  form(a, g, shield(0.88));
  g.save(); g.beginPath(); shield(0.88)(g); g.clip();
  const stripe = (colour, off, w) => sides(colour, g, 600 + off - lean * 330, 800, 600 + off - lean * 330 + w, 800, 600 + off + lean * 330 + w, 60, 600 + off + lean * 330, 60);
  stripe(snow, -110, 220);
  if (!big) stripe(b, -55, 110);
  g.restore();
  line(g, shield(0.88));
  star(sun, g, 600 - lean * 160, 300, big ? 95 : 80);
  wheel(g, 600 + lean * 130, 540, big ? 100 : 90, big, fine);
  if (fine) { for (const d of [-1, 0, 1]) star(sun, g, 600 + d * 90, 195 + Math.abs(d) * 14, 34); for (const [x, y] of [[345, 200], [855, 200], [350, 440], [850, 440], [450, 660], [750, 660]]) fill(snow, g, x, y, 16); }
  if (!big) ribbon(g, 730, sun === a ? red : orange, true);
}
function wing(g, d, big, fine, a, b) {
  const rows = big ? 2 : fine ? 5 : 3, h = 260 / rows;
  for (let i = rows - 1; i >= 0; i--) {
    const y = 250 + i * h, len = 450 - i * (260 / rows);
    form(i % 2 ? b : a, g, p => {
      const X = v => 600 + d * v;
      p.moveTo(X(110), y); p.quadraticCurveTo(X(110 + len * 0.6), y - 30, X(110 + len), y - 90 + i * 6);
      p.quadraticCurveTo(X(110 + len * 0.95), y + h * 0.7, X(110 + len * 0.6), y + h); p.quadraticCurveTo(X(250), y + h + 30, X(110), y + h + 10);
    });
  }
}
function badgewings(g, rng, big, fine) {
  const a = paint(rng, [sun, grey, amber]), b = paint(rng, [blue, red, teal]);
  rays(g, big, sky);
  for (const d of [-1, 1]) wing(g, d, big, fine, a, b);
  fill(coal, g, 600, 440, 215);
  fill(grey, g, 600, 440, 150);
  if (!big) for (let i = 0; i < (fine ? 8 : 5); i++) { const t = i * TAU / (fine ? 8 : 5) - TAU / 4; fill(snow, g, 600 + Math.cos(t) * 98, 440 + Math.sin(t) * 98, fine ? 32 : 40); }
  fill(b, g, 600, 440, big ? 90 : 56);
  star(sun, g, 600, 440, big ? 65 : 42);
  if (fine) for (let i = 0; i < 16; i++) { const t = i * TAU / 16; line(g, p => { p.moveTo(600 + Math.cos(t) * 172, 440 + Math.sin(t) * 172); p.lineTo(600 + Math.cos(t + 0.12) * 214, 440 + Math.sin(t + 0.12) * 214); }); }
  star(sun, g, 600, 130, 70);
  if (!big) for (const d of [-1, 1]) star(sun, g, 600 + d * 130, 170, 40);
  ribbon(g, 660, red, big);
}
// A tiger pouncing straight out of the ring, paws first.
function badgecat(g, rng, big, fine) {
  const ring = paint(rng, [blue, teal, violet, green]), eye = paint(rng, [green, amber]);
  rays(g, big, sky);
  fill(grey, g, 600, 450, 400);
  fill(ring, g, 600, 450, 345);
  if (!big) for (let i = 0; i < (fine ? 12 : 6); i++) { const t = i * TAU / (fine ? 12 : 6) - TAU / 4; star(sun, g, 600 + Math.cos(t) * 372, 450 + Math.sin(t) * 372, 24); }
  for (const d of [-1, 1]) { fill(orange, g, 600 + d * 190, 220, 90); fill(blush, g, 600 + d * 190, 222, 45); }
  form(orange, g, p => { p.moveTo(350, 400); p.bezierCurveTo(350, 130, 850, 130, 850, 400); p.lineTo(910, 480); p.lineTo(840, 495); p.lineTo(870, 570); p.quadraticCurveTo(730, 690, 600, 690); p.quadraticCurveTo(470, 690, 330, 570); p.lineTo(360, 495); p.lineTo(290, 480); });
  for (const d of [-1, 1]) {
    if (!big) fill(snow, g, 600 + d * 105, 385, 66, 55, d * 0.25);
    fill(eye, g, 600 + d * 100, 390, 38);
    dot(g, 600 + d * 96, 393, 18);
  }
  fill(snow, g, 545, 525, 80, 68); fill(snow, g, 655, 525, 80, 68);
  sides(red, g, 550, 465, 650, 465, 600, 515);
  form(deep, g, p => { p.moveTo(540, 580); p.quadraticCurveTo(600, 560, 660, 580); p.quadraticCurveTo(650, 665, 600, 665); p.quadraticCurveTo(550, 665, 540, 580); });
  if (!big) for (const x of [556, 624]) sides(snow, g, x, 575, x + 20, 575, x + 10, 610);
  if (!big) {
    sides(coal, g, 560, 225, 600, 320, 640, 225);
    for (const d of [-1, 1]) { sides(coal, g, 600 + d * 90, 240, 600 + d * 105, 320, 600 + d * 140, 250); sides(coal, g, 600 + d * 248, 370, 600 + d * 175, 440, 600 + d * 250, 430); for (const y of [505, 535]) line(g, p => { p.moveTo(600 + d * 110, y); p.lineTo(600 + d * 280, y + (y - 520) * 2); }); }
  }
  if (fine) for (const d of [-1, 1]) sides(coal, g, 600 + d * 275, 500, 600 + d * 190, 545, 600 + d * 250, 555);
  for (const d of [-1, 1]) {
    const x = 600 + d * 225, y = 710;
    fill(orange, g, x, y, 120, 105);
    for (const k of big ? [] : [-1, 0, 1]) { fill(snow, g, x + k * 66, y + 58 - Math.abs(k) * 18, 34, 42); sides(snow, g, x + k * 66 - 10, y + 96 - Math.abs(k) * 18, x + k * 66 + 10, y + 96 - Math.abs(k) * 18, x + k * 66, y + 128 - Math.abs(k) * 18); }
    if (big) for (const k of [-35, 35]) line(g, p => { p.moveTo(x + k, y + 40); p.lineTo(x + k, y + 102); });
  }
}
function badgebolt(g, rng, big, fine) {
  const a = paint(rng, [blue, violet, red, teal]), teeth = int(rng, 0, 1) ? 12 : 16;
  rays(g, big, sky);
  const n = big ? 8 : teeth;
  form(grey, g, p => { for (let i = 0; i < n * 4; i++) { const t = (i + 0.5) * TAU / (n * 4), r = i % 4 < 2 ? 410 : 360; p.lineTo(600 + Math.cos(t) * r, 450 + Math.sin(t) * r); } });
  fill(snow, g, 600, 450, 330);
  fill(a, g, 600, 450, 270);
  if (!big) for (let i = 0; i < 8; i++) { const t = i * TAU / 8; if (i !== 6 && i !== 2) fill(sun, g, 600 + Math.cos(t) * 300, 450 + Math.sin(t) * 300, 20); }
  bolt(sun, g, 600, 450, 340);
  if (!big) { bolt(orange, g, 600, 450, 210); for (const [x, y] of [[440, 340], [760, 560]]) star(snow, g, x, y, 55); }
  if (fine) { for (const [x, y] of [[450, 560], [750, 340]]) star(sun, g, x, y, 34); for (let i = 0; i < teeth; i++) { const t = i * TAU / teeth; fill(coal, g, 600 + Math.cos(t + 0.1) * 355, 450 + Math.sin(t + 0.1) * 355, 14); } for (const [x, y] of [[110, 110], [1090, 110], [110, 790], [1090, 790]]) { fill(grey, g, x, y, 55); bolt(sun, g, x, y, 40); } }
}
function badgestar(g, rng, big, fine) {
  const a = paint(rng), points = int(rng, 0, 1) ? 5 : 8;
  rays(g, big, sky);
  fill(a, g, 600, 410, 260);
  if (!big) fill(snow, g, 600, 410, 215);
  // laurel: two branches of leaves
  const n = big ? 3 : fine ? 8 : 5;
  for (const d of [-1, 1]) {
    line(g, p => p.arc(600, 410, 330, TAU / 4 - d * 0.25, TAU / 4 - d * 2.6, d > 0));
    for (let i = 0; i < n; i++) {
      const t = TAU / 4 - d * (big ? 1.05 + i * 0.75 : 0.85 + i * 1.75 / (n - 1)), x = 600 + Math.cos(t) * 330, y = 410 + Math.sin(t) * 330, along = t - d * TAU / 4;
      const size = big ? 90 : fine ? 62 : 78;
      for (const k of [-1, 1]) leaf(k > 0 ? green : forest, g, x + Math.cos(t) * k * size * 0.3, y + Math.sin(t) * k * size * 0.3, size, along + k * d * 0.55);
    }
  }
  star(sun, g, 600, 410, 220, points, points === 5 ? 0.48 : 0.6);
  if (!big) star(amber, g, 600, 410, 115, points, points === 5 ? 0.48 : 0.6);
  if (fine) { fill(red, g, 600, 410, 45); for (const d of [-1, 0, 1]) star(sun, g, 600 + d * 110, 90 + Math.abs(d) * 25, 36); }
  ribbon(g, 710, red, big);
}
function flag(g, d, big, fine) {
  // a pole from the foot of the badge up to the top corner
  at(g, 600, 640, 1, d * 0.62, () => {
    flat(wood, g, -14, -560, 28, 600, 10);
    fill(sun, g, 0, -570, 30);
    const cols = big ? 2 : fine ? 5 : 4, rows = big ? 2 : fine ? 4 : 3;
    const w = 270 / cols, h = 220 / rows;
    chequer(g, d < 0 ? -284 : 14, -530, cols, rows, w, h, 26);
  });
}
function badgeflags(g, rng, big, fine) {
  const a = paint(rng, [red, blue, green, orange]), tool = int(rng, 0, 1);
  rays(g, big, sky);
  for (const d of [-1, 1]) flag(g, d, big, fine);
  // a piston, or a spanner, standing in front
  if (tool) {
    flat(grey, g, 555, 420, 90, 260, 24);
    fill(grey, g, 600, 670, 85); fill(coal, g, 600, 670, 40);
    flat(grey, g, 465, 210, 270, 230, 36);
    for (const y of big ? [270] : [250, 295, 340]) flat(coal, g, 465, y, 270, 24, 6);
    fill(snow, g, 600, 395, 30);
  } else {
    flat(grey, g, 560, 340, 80, 300, 20);
    form(grey, g, p => { p.arc(600, 280, 130, -TAU / 4 + 0.45, -TAU / 4 - 0.45 + TAU); p.lineTo(555, 275); p.quadraticCurveTo(600, 335, 645, 275); });
    fill(grey, g, 600, 660, 90); fill(sky, g, 600, 660, 40);
  }
  fill(a, g, 600, 505, big ? 115 : 95);
  star(sun, g, 600, 505, big ? 85 : 68);
  ribbon(g, 730, a, big);
}
function badgemine(g, rng, big, fine) {
  const frame = paint(rng), round_ = int(rng, 0, 1), car = paint(rng);
  flat(cream, g, 30, 30, 1140, 840, 40);
  // an empty frame to fill with your own badge
  if (round_) { fill(frame, g, 600, 310, 265); fill(snow, g, 600, 310, 205); }
  else { scaled(g, 180, 22, 0.7, () => { form(frame, g, shield(1.05)); form(snow, g, shield(0.84)); }); }
  if (!big) {
    for (const d of [-1, 1]) for (let i = 0; i < (fine ? 4 : 3); i++) { const y = 200 + i * (fine ? 62 : 85); sides(grey, g, 600 + d * 285, y, 600 + d * (520 - i * 50), y - 30, 600 + d * (490 - i * 50), y + 30, 600 + d * 285, y + 40); }
    for (const [x, y] of [[110, 110], [1090, 110]]) star(sun, g, x, y, 55);
  }
  if (fine) { for (const [x, y] of [[260, 100], [940, 100], [110, 500], [1090, 500]]) star(amber, g, x, y, 34); for (let i = 0; i < 4; i++) { const x = [300, 410, 790, 900][i]; fill(PAINT[i], g, x, 545, 24); } }
  ground(grey, g, 815, 6);
  littlecar(g, 600, 778, 1.1, car, big);
  if (!big) { fill(sun, g, 815, 722, 12, 18); line(g, p => { p.moveTo(600, 672); p.lineTo(600, 765); }); chequer(g, 90, 650, 3, 3, 50, 45, 12); line(g, p => { p.moveTo(90, 650); p.lineTo(90, 815); }); cone(g, 1060, 815, 80); }
}

// Wheels as [x, y, radius], for the drive after painting. A tipped vehicle tips its wheels too.
const tipped = (cx, cy, turn, spots) => spots.map(([x, y, r]) => [Math.round(cx + x * Math.cos(turn) - y * Math.sin(turn)), Math.round(cy + x * Math.sin(turn) + y * Math.cos(turn)), r]);
const row = (xs, y, r) => xs.map(x => [x, y, r]);
const WHEELS = {
  racecar: () => [[300, 624, 112], [900, 640, 96]],
  sportscar: () => row([285, 915], 640, 90),
  monstertruck: big => tipped(600, 420, -0.07, row([-230, 230], 110, big ? 145 : 168)),
  policecar: () => row([280, 920], 640, 90),
  fireengine: big => row(big ? [260, 940] : [210, 390, 940], 660, 70),
  rescuevan: () => row([280, 930], 650, 80),
  dumptruck: big => row(big ? [330, 930] : [255, 465, 940], 645, big ? 110 : 98),
  digger: () => [],
  cementmixer: big => row(big ? [320, 940] : [260, 470, 940], 645, big ? 105 : 95),
  towtruck: () => row([240, 930], 645, 90),
  cartransporter: big => row(big ? [180, 700, 1040] : [140, 280, 700, 1040], 710, 62),
  offroader: () => tipped(610, 660, -0.05, row([-230, 245], 0, 100)),
  beachcar: () => row([310, 930], 650, 80),
  rallycar: () => tipped(660, 655, -0.09, row([-230, 260], 0, 98)),
  gokart: () => [[290, 745, 95], [940, 755, 85]],
  hotrod: () => [[310, 680, 145], [945, 725, 100]],
  classiccar: () => row([310, 930], 725, 110),
  campervan: () => row([350, 860], 750, 85),
};
export const car = (id, title, say, behind, draw) => page(id, title, say, ['cars', 'vehicles'], behind, draw, WHEELS[id] && { wheels: WHEELS[id] });
// The shapes and colours the garage pages share.
export { sun, amber, orange, red, deep, blue, navy, pale, teal, violet, grass, green, forest, brown, wood, sand, cream, snow, grey, blush, coal, sky, night, PAINT,
  paint, scaled, wheel, wheels, road, weather, trees, bolt, emblem, chequer, driver, face, cone, house, littlecar, rays, shield, ribbon };
export const CARS = [
  car('racecar', 'Racing Car', 'Ready, steady, go!', sky, racecar),
  car('sportscar', 'Sports Car', 'Zoom goes the sports car!', sky, sportscar),
  car('monstertruck', 'Monster Truck', 'The monster truck jumps!', sky, monstertruck),
  car('policecar', 'Police Car', 'Here comes the police car.', sky, policecar),
  car('fireengine', 'Fire Engine', 'Nee naw, fire engine!', sky, fireengine),
  car('rescuevan', 'Ambulance', 'The ambulance is on its way.', sky, ambulance),
  car('dumptruck', 'Dump Truck', 'The dump truck is full of rocks.', sky, dumptruck),
  car('digger', 'Digger', 'Dig, dig, digger!', sky, digger),
  car('cementmixer', 'Cement Mixer', 'Round and round goes the mixer.', sky, cementmixer),
  car('towtruck', 'Tow Truck', 'The tow truck helps a car.', sky, towtruck),
  car('cartransporter', 'Car Transporter', 'So many cars on one lorry!', sky, cartransporter),
  car('offroader', 'Mountain Truck', 'Up into the mountains!', sky, offroader),
  car('beachcar', 'Beach Drive', 'A drive to the beach.', sky, beachcar),
  car('rallycar', 'Rally Car', 'Splash through the mud!', sky, rallycar),
  car('racetrack', 'Race Track', 'Round the race track we go.', grass, racetrack),
  car('carlift', 'The Garage', 'Up goes the car in the garage.', cream, carlift),
  car('carface', 'Hello, Car', 'Beep beep, hello!', sky, carface),
  car('badgeshield', 'Shield Badge', 'A shield badge.', cream, badgeshield),
  car('badgewings', 'Winged Wheel', 'A wheel with wings!', cream, badgewings),
  car('badgecat', 'Tiger Badge', 'Roar! A tiger badge.', cream, badgecat),
  car('badgebolt', 'Lightning Badge', 'Flash! A lightning badge.', cream, badgebolt),
  car('badgestar', 'Star Badge', 'A star badge for a winner.', cream, badgestar),
  car('badgeflags', 'Flag Badge', 'Chequered flags!', cream, badgeflags),
  car('badgemine', 'My Own Badge', 'Make your very own badge.', cream, badgemine),
];
