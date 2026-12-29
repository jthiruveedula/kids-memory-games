// The garage: more made-up car badges, and the things that live around cars.
// Every badge is our own invention. None may look like a real maker's mark.
import { int } from '../../js/engine/random.js';
import { TAU, at, dot, layer, line } from './pen.js';
import { fill, flat, sides, form, star, ground, cloud, sunny } from './season.js';
import { sun, amber, orange, red, deep, blue, navy, pale, teal, violet, grass, green, forest, brown, wood, sand, cream, snow, grey, blush, coal, sky, night, PAINT,
  paint, scaled, wheel, wheels, road, weather, trees, bolt, emblem, chequer, driver, face, cone, house, littlecar, rays, shield, ribbon, car } from './pages-cars.js';

const round = (i, n, from = -TAU / 4) => from + i * TAU / n;

// ---- badges, all our own ----
function badgeshark(g, rng, big, fine) {
  const ring = paint(rng, [red, orange, violet, green]), skin = paint(rng, [blue, navy, teal]);
  rays(g, big, sky);
  fill(ring, g, 600, 400, 355);
  fill(pale, g, 600, 400, big ? 285 : 300);
  if (fine) for (let i = 0; i < 16; i++) { const t = round(i, 16); fill(sun, g, 600 + Math.cos(t) * 328, 400 + Math.sin(t) * 328, 13); }
  // a shark leaping up out of the water, nose to the right
  form(skin, g, p => { p.moveTo(470, 330); p.lineTo(480, 130); p.quadraticCurveTo(610, 170, 650, 270); });
  form(skin, g, p => { p.moveTo(290, 650); p.quadraticCurveTo(300, 330, 600, 250); p.quadraticCurveTo(810, 200, 970, 290); p.quadraticCurveTo(930, 370, 810, 400); p.quadraticCurveTo(640, 470, 600, 660); });
  form(snow, g, p => { p.moveTo(470, 655); p.quadraticCurveTo(520, 430, 800, 385); p.quadraticCurveTo(650, 470, 600, 660); });
  form(deep, g, p => { p.moveTo(930, 325); p.quadraticCurveTo(820, 330, 735, 365); p.quadraticCurveTo(790, 410, 830, 392); p.quadraticCurveTo(900, 370, 930, 325); });
  if (!big) for (let i = 0; i < 4; i++) sides(snow, g, 765 + i * 34, 352 - i * 7, 795 + i * 34, 344 - i * 6, 783 + i * 33, 374 - i * 8);
  fill(snow, g, 775, 285, 27); dot(g, 781, 285, 12);
  form(skin, g, p => { p.moveTo(420, 470); p.quadraticCurveTo(330, 500, 250, 610); p.quadraticCurveTo(400, 620, 500, 530); });
  if (!big) for (let i = 0; i < 3; i++) line(g, p => { p.moveTo(585 + i * 34, 320 - i * 9); p.quadraticCurveTo(565 + i * 34, 355, 580 + i * 34, 395 - i * 12); });
  form(blue, g, p => { p.moveTo(170, 640); for (let i = 0; i < 4; i++) p.quadraticCurveTo(225 + i * 215, 545, 385 + i * 215, 640); p.lineTo(960, 730); p.lineTo(240, 730); });
  if (fine) for (const [x, y, r] of [[330, 250, 22], [380, 200, 14], [860, 480, 22], [810, 520, 13]]) fill(sky, g, x, y, r);
  ribbon(g, 720, ring, big);
}
function badgedino(g, rng, big, fine) {
  const frame = paint(rng, [red, blue, violet, orange]), skin = paint(rng, [green, teal, grass]);
  rays(g, big, sky);
  form(frame, g, shield(1.08));
  form(cream, g, shield(0.92));
  // spikes down the back of the neck, then the head
  for (let i = 0; i < (big ? 3 : 5); i++) { const n = big ? 3 : 5, y = 250 + i * 330 / n; sides(sun, g, 455 - i * 6, y, 345 + i * 4, y + 20, 440 - i * 6, y + 300 / n); }
  form(skin, g, p => { p.moveTo(430, 650); p.quadraticCurveTo(410, 420, 420, 310); p.quadraticCurveTo(440, 200, 580, 195); p.quadraticCurveTo(690, 190, 790, 260); p.quadraticCurveTo(850, 300, 830, 385); p.lineTo(620, 410); p.lineTo(800, 455); p.quadraticCurveTo(800, 540, 690, 535); p.quadraticCurveTo(630, 540, 640, 660); p.quadraticCurveTo(530, 730, 430, 650); });
  form(deep, g, p => { p.moveTo(620, 410); p.lineTo(822, 385); p.lineTo(795, 455); });
  for (let i = 0; i < (big ? 2 : 4); i++) { const s = big ? 60 : 38, x = 690 + i * (big ? 65 : 36); sides(snow, g, x, 402 - (x - 690) * 0.12, x + s * 0.8, 397 - (x - 690) * 0.12, x + s * 0.4, 402 + (big ? 30 : 26)); }
  fill(snow, g, 590, 285, 48); dot(g, 602, 288, 19);
  if (!big) { line(g, p => { p.moveTo(535, 235); p.lineTo(645, 250); }); dot(g, 785, 298, 9); for (const [x, y, r] of [[500, 430, 28], [545, 510, 22], [490, 570, 30]]) fill(forest, g, x, y, r); }
  if (fine) { for (const [x, y] of [[345, 190], [855, 190]]) star(sun, g, x, y, 26); for (const [x, y, r] of [[570, 600, 16], [560, 430, 13], [480, 350, 16]]) fill(forest, g, x, y, r); }
  ribbon(g, 710, frame, big);
}
function badgerocket(g, rng, big, fine) {
  const frame = paint(rng, [teal, orange, red, green]), nose = frame === red ? blue : red;
  rays(g, big, sky);
  form(frame, g, shield(1.08));
  form(night, g, shield(0.92));
  if (!big) for (const [x, y, s] of [[400, 260, 34], [800, 260, 34], [380, 430, 24], [820, 430, 24]]) star(sun, g, x, y, s);
  if (fine) { fill(amber, g, 730, 200, 34); for (const [x, y] of [[470, 190], [440, 520], [760, 520], [720, 340], [480, 350]]) star(snow, g, x, y, 17); }
  // flames, fins, body
  form(orange, g, p => { p.moveTo(530, 560); p.quadraticCurveTo(500, 660, 600, 745); p.quadraticCurveTo(700, 660, 670, 560); });
  if (!big) form(sun, g, p => { p.moveTo(565, 565); p.quadraticCurveTo(550, 635, 600, 680); p.quadraticCurveTo(650, 635, 635, 565); });
  for (const d of [-1, 1]) form(nose, g, p => { p.moveTo(600 + d * 85, 420); p.quadraticCurveTo(600 + d * 190, 470, 600 + d * 185, 620); p.lineTo(600 + d * 75, 560); });
  form(snow, g, p => { p.moveTo(600, 130); p.bezierCurveTo(735, 230, 735, 440, 680, 580); p.lineTo(520, 580); p.bezierCurveTo(465, 440, 465, 230, 600, 130); });
  form(nose, g, p => { p.moveTo(600, 130); p.quadraticCurveTo(665, 178, 690, 250); p.lineTo(510, 250); p.quadraticCurveTo(535, 178, 600, 130); });
  fill(frame, g, 600, 360, 68);
  if (!big) { fill(pale, g, 600, 360, 45); flat(frame, g, 522, 490, 156, 40, 8); }
  if (fine) for (const x of [555, 600, 645]) dot(g, x, 460, 6);
  ribbon(g, 735, nose, big);
}
function badgeflame(g, rng, big, fine) {
  const a = paint(rng, [red, deep, blue, violet]), b = a === blue || a === violet ? pale : orange;
  rays(g, big, sky);
  // flames streaming off the back of a fast wheel
  form(a, g, p => { p.moveTo(760, 130); p.quadraticCurveTo(430, 60, 60, 190); p.quadraticCurveTo(200, 210, 280, 260); p.quadraticCurveTo(170, 270, 50, 370); p.quadraticCurveTo(190, 370, 270, 410); p.quadraticCurveTo(170, 450, 90, 560); p.quadraticCurveTo(230, 520, 330, 560); p.quadraticCurveTo(270, 610, 250, 700); p.quadraticCurveTo(450, 660, 760, 690); });
  form(b, g, p => { p.moveTo(740, 180); p.quadraticCurveTo(480, 140, 270, 205); p.quadraticCurveTo(370, 240, 420, 290); p.quadraticCurveTo(310, 310, 230, 365); p.quadraticCurveTo(360, 380, 410, 430); p.quadraticCurveTo(330, 460, 280, 505); p.quadraticCurveTo(410, 510, 460, 560); p.quadraticCurveTo(430, 590, 410, 625); p.quadraticCurveTo(560, 620, 740, 640); });
  fill(coal, g, 760, 410, 290);
  fill(grey, g, 760, 410, 200);
  const n = fine ? 7 : 5;
  if (!big) for (let i = 0; i < n; i++) at(g, 760, 410, 1, i * TAU / n, () => flat(snow, g, -26, -178, 52, 120, 16));
  fill(a, g, 760, 410, big ? 110 : 72);
  star(sun, g, 760, 410, big ? 78 : 50);
  if (fine) for (let i = 0; i < 20; i++) { const t = round(i, 20); line(g, p => { p.moveTo(760 + Math.cos(t) * 245, 410 + Math.sin(t) * 245); p.lineTo(760 + Math.cos(t + 0.06) * 288, 410 + Math.sin(t + 0.06) * 288); }); }
  ribbon(g, 740, a, big);
}
function badgecrown(g, rng, big, fine) {
  const a = paint(rng, [blue, violet, red, green]), b = a === red ? blue : red;
  rays(g, big, sky);
  at(g, 600, 130, 1, 0, () => scaled(g, -426, 122, 0.71, () => { form(sun, g, shield(1.07)); form(a, g, shield(0.93)); }));
  if (big) flat(snow, g, 470, 420, 260, 110, 20);
  else { chequer(g, 420, 430, fine ? 8 : 6, 2, fine ? 45 : 60, 52); star(sun, g, 600, 640, 62); }
  // the crown sits on top
  form(sun, g, p => { p.moveTo(400, 330); p.lineTo(360, 130); p.lineTo(490, 220); p.lineTo(600, 75); p.lineTo(710, 220); p.lineTo(840, 130); p.lineTo(800, 330); p.quadraticCurveTo(600, 380, 400, 330); });
  for (const [x, y] of [[360, 122], [600, 72], [840, 122]]) fill(b, g, x, y, big ? 42 : 32);
  if (!big) for (const [x, y] of [[490, 285], [600, 295], [710, 285]]) sides(x === 600 ? teal : b, g, x, y - 38, x + 28, y, x, y + 38, x - 28, y);
  if (fine) { for (const d of [-1, 1]) { star(amber, g, 600 + d * 420, 300, 44); star(amber, g, 600 + d * 400, 480, 30); fill(teal, g, 600 + d * 130, 640, 18); } }
  ribbon(g, 735, b, big);
}
function badgemountain(g, rng, big, fine) {
  const frame = paint(rng, [forest, red, blue, brown]), hill = paint(rng, [violet, navy, teal]);
  rays(g, big, sky);
  const six = r => Array.from({ length: 6 }, (_, i) => [600 + Math.cos(round(i, 6, 0)) * r, 410 + Math.sin(round(i, 6, 0)) * r * 0.94]).flat();
  sides(frame, g, ...six(410));
  sides(pale, g, ...six(350));
  fill(sun, g, 600, 215, big ? 80 : 72);
  if (fine) for (let i = 0; i < 7; i++) { const t = Math.PI + (i + 0.5) * Math.PI / 7; line(g, p => { p.moveTo(600 + Math.cos(t) * 86, 212 + Math.sin(t) * 86); p.lineTo(600 + Math.cos(t) * 104, 212 + Math.sin(t) * 104); }); }
  sides(hill, g, 330, 560, 480, 250, 640, 560);
  sides(hill, g, 520, 560, 725, 215, 880, 560);
  sides(snow, g, 428, 357, 480, 250, 535, 357, 505, 338, 480, 372, 455, 338);
  sides(snow, g, 646, 348, 725, 215, 785, 348, 752, 326, 722, 368, 690, 326);
  form(grass, g, p => { p.moveTo(284, 510); p.quadraticCurveTo(600, 460, 916, 510); p.lineTo(776, 736); p.lineTo(424, 736); });
  // a road winding up to the peaks
  form(coal, g, p => { p.moveTo(500, 736); p.quadraticCurveTo(700, 640, 590, 580); p.quadraticCurveTo(540, 540, 620, 487); p.lineTo(645, 488); p.quadraticCurveTo(600, 540, 670, 580); p.quadraticCurveTo(790, 650, 700, 736); });
  if (!big) trees(g, rng, fine ? [[400, 610, 58], [470, 660, 50], [800, 610, 56], [340, 560, 38]] : [[420, 640, 66], [800, 620, 62]]);
  ribbon(g, 745, frame, big);
}
function badgeeagle(g, rng, big, fine) {
  const a = paint(rng, [brown, navy, red, teal]), b = paint(rng, [sun, orange]), n = big ? 3 : fine ? 6 : 4;
  rays(g, big, sky);
  // each wing is a fan of long feathers, the lowest drawn first
  for (const d of [-1, 1]) for (let i = 0; i < n; i++) {
    const t = big ? 0.4 - i * 0.5 : 0.95 - i * 1.55 / (n - 1), len = 500 - (n - 1 - i) * 150 / n, wide = big ? 135 : fine ? 52 : 74;
    at(g, 600 + d * 70, 400, 1, d > 0 ? t : Math.PI - t, () => form(i % 2 ? b : a, g, p => { p.moveTo(0, -wide * 0.7); p.lineTo(len * 0.8, -wide * 0.8); p.quadraticCurveTo(len, -wide * 0.5, len, 0); p.quadraticCurveTo(len * 0.9, wide * 0.8, 0, wide * 0.7); }));
  }
  sides(b, g, 545, 600, 480, 735, 600, 700, 720, 735, 655, 600);
  form(a, g, p => { p.moveTo(600, 230); p.bezierCurveTo(790, 300, 730, 560, 600, 690); p.bezierCurveTo(470, 560, 410, 300, 600, 230); });
  form(snow, g, p => { p.moveTo(470, 330); p.quadraticCurveTo(450, 110, 600, 105); p.quadraticCurveTo(750, 110, 730, 330); p.lineTo(665, 300); p.lineTo(600, 350); p.lineTo(535, 300); });
  for (const d of [-1, 1]) { dot(g, 600 + d * 58, 205, 15); if (!big) line(g, p => { p.moveTo(600 + d * 25, 188); p.lineTo(600 + d * 95, 165); }); }
  form(sun, g, p => { p.moveTo(555, 215); p.quadraticCurveTo(600, 180, 645, 215); p.quadraticCurveTo(645, 270, 600, 305); p.quadraticCurveTo(555, 270, 555, 215); });
  star(sun, g, 600, 475, big ? 85 : 68);
  if (fine) for (const [x, y] of [[540, 400], [660, 400], [555, 565], [645, 565]]) fill(b, g, x, y, 17);
  ribbon(g, 725, a === red ? blue : red, big);
}
function badgerobot(g, rng, big, fine) {
  const gear = paint(rng, [sun, orange, teal]), head = paint(rng, [blue, red, violet, green]), n = big ? 8 : 12;
  rays(g, big, sky);
  form(gear, g, p => { for (let i = 0; i < n * 4; i++) { const t = (i + 0.5) * TAU / (n * 4), r = i % 4 < 2 ? 368 : 315; p.lineTo(600 + Math.cos(t) * r, 415 + Math.sin(t) * r); } });
  fill(cream, g, 600, 415, 272);
  if (fine) for (let i = 0; i < 12; i++) { const t = round(i, 12); fill(snow, g, 600 + Math.cos(t) * 293, 415 + Math.sin(t) * 293, 11); }
  line(g, p => { p.moveTo(600, 280); p.lineTo(600, 210); });
  fill(red, g, 600, 205, 30);
  for (const d of [-1, 1]) flat(grey, g, 600 + d * 195 - 28, 360, 56, 110, 16);
  flat(head, g, 420, 270, 360, 300, 60);
  // headlamp eyes and a grille for a mouth
  for (const d of [-1, 1]) { fill(snow, g, 600 + d * 85, 375, 62); fill(sun, g, 600 + d * 85, 375, 32); }
  flat(coal, g, 490, 465, 220, 70, 24);
  if (!big) for (let i = 0; i < (fine ? 5 : 3); i++) { const k = fine ? 40 : 66; flat(grey, g, 503 + i * k, 478, k - 14, 44, 6); }
  if (fine) for (const [x, y] of [[450, 300], [750, 300], [450, 540], [750, 540]]) dot(g, x, y, 7);
  ribbon(g, 735, head, big);
}
// Six small badges to colour as a set.
function badgesheet(g, rng, big, fine) {
  const start = int(rng, 0, 5), cols = big ? 2 : 3, w = big ? 540 : 370, h = 405;
  const inside = [
    s => star(sun, g, 0, 0, s),
    s => bolt(sun, g, 0, 0, s),
    s => { fill(coal, g, 0, 0, s * 0.9); fill(grey, g, 0, 0, s * 0.5); },
    s => sides(sun, g, -s, s * 0.6, -s, -s * 0.6, -s * 0.45, 0, 0, -s * 0.85, s * 0.45, 0, s, -s * 0.6, s, s * 0.6),
    s => form(orange, g, p => { p.moveTo(0, -s); p.quadraticCurveTo(s * 0.95, -s * 0.1, s * 0.6, s * 0.6); p.quadraticCurveTo(0, s * 1.15, -s * 0.6, s * 0.6); p.quadraticCurveTo(-s * 0.85, s * 0.1, -s * 0.35, -s * 0.2); p.quadraticCurveTo(-s * 0.1, -s * 0.4, 0, -s); }),
    s => { sides(violet, g, -s, s * 0.6, -s * 0.2, -s * 0.8, s * 0.2, -s * 0.1, s * 0.45, -s * 0.45, s, s * 0.6); }
  ];
  for (let i = 0; i < cols * 2; i++) {
    const k = (i + start) % 6, a = PAINT[k], x = 600 + (i % cols - (cols - 1) / 2) * w, y = 247 + (i / cols | 0) * h;
    flat(cream, g, x - w / 2 + 10, y - h / 2 + 12, w - 20, h - 24, 34);
    at(g, x, y, 1, 0, () => {
      if (k % 3 === 0) { fill(a, g, 0, 0, 165); fill(snow, g, 0, 0, 122); }
      else if (k % 3 === 1) scaled(g, -312, -230, 0.52, () => { form(a, g, shield(1)); form(snow, g, shield(0.78)); });
      else { sides(a, g, 0, -172, 165, 0, 0, 172, -165, 0); sides(snow, g, 0, -125, 120, 0, 0, 125, -120, 0); }
      inside[k](k % 3 === 2 ? 55 : 72);
      if (fine) for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) star(sun, g, u * 145, v * 152, 20);
    });
  }
}

// ---- things around cars ----
function dashboard(g, rng, big, fine) {
  const trim = paint(rng), seat = paint(rng, [navy, teal, violet]);
  // the road ahead through the windscreen
  flat(sky, g, 30, 30, 1140, 420, 40);
  form(grass, g, p => { p.moveTo(30, 260); p.quadraticCurveTo(600, 210, 1170, 260); p.lineTo(1170, 450); p.lineTo(30, 450); });
  sides(coal, g, 560, 235, 640, 235, 860, 450, 340, 450);
  if (!big) { for (const [y, s] of [[265, 9], [315, 14], [385, 20]]) sides(snow, g, 600 - s * 0.6, y, 600 + s * 0.6, y, 600 + s, y + s * 2.2, 600 - s, y + s * 2.2); cloud(g, 270, 115, 70); sunny(g, 1050, 120, 48); trees(g, rng, [[230, 370, 75], [960, 370, 75]]); flat(coal, g, 500, 45, 200, 70, 24); }
  if (fine) { house(g, 60, 250, 90, 90, cream, red, false); cone(g, 1100, 420, 45); }
  form(seat, g, p => { p.moveTo(24, 876); p.lineTo(24, 470); p.quadraticCurveTo(600, 380, 1176, 470); p.lineTo(1176, 876); });
  // dials, screen and air vents
  for (const x of [230, 550]) { fill(snow, g, x, 520, 92); if (!big) { line(g, p => { p.moveTo(x, 525); p.lineTo(x + 45, 475); }); dot(g, x, 525, 11); } }
  if (fine) for (const x of [230, 550]) for (let i = 0; i < 7; i++) { const t = Math.PI + i * Math.PI / 6; line(g, p => { p.moveTo(x + Math.cos(t) * 74, 520 + Math.sin(t) * 74); p.lineTo(x + Math.cos(t) * 89, 520 + Math.sin(t) * 89); }); }
  flat(pale, g, 760, 480, 340, 190, 24);
  if (!big) { form(green, g, p => { p.moveTo(765, 650); p.quadraticCurveTo(880, 560, 1095, 610); p.lineTo(1095, 645); p.quadraticCurveTo(1090, 665, 1070, 665); p.lineTo(790, 665); }); fill(red, g, 930, 545, 30); for (let i = 0; i < 4; i++) fill(PAINT[i], g, 795 + i * 90, 735, 32); }
  flat(grey, g, 790, 790, 280, 60, 26);
  if (fine) for (let i = 0; i < 4; i++) dot(g, 850 + i * 53, 820, 8);
  // steering wheel
  fill(coal, g, 390, 660, 205); fill(seat, g, 390, 660, 155);
  form(coal, g, p => { p.moveTo(238, 630); p.lineTo(542, 630); p.lineTo(535, 700); p.lineTo(430, 720); p.lineTo(420, 812); p.lineTo(360, 812); p.lineTo(350, 720); p.lineTo(245, 700); });
  fill(trim, g, 390, 665, 72);
  star(sun, g, 390, 665, 48);
}
function engine(g, rng, big, fine) {
  const block = paint(rng, [red, blue, orange, green]), cover = block === red ? sun : red;
  flat(cream, g, 30, 30, 1140, 840, 40);
  flat(wood, g, 60, 770, 1080, 85, 16);
  // pipes sweep out either side
  for (const d of [-1, 1]) for (let i = 0; i < (big ? 1 : 3); i++) { const y = 420 + i * 72, x = v => 600 + d * v; form(grey, g, p => { p.moveTo(x(210), y); p.quadraticCurveTo(x(430), y - 10, x(450), y + 130); p.lineTo(x(395), y + 135); p.quadraticCurveTo(x(380), y + 50, x(210), y + 50); }); }
  sides(block, g, 370, 390, 830, 390, 790, 750, 410, 750);
  for (const d of [-1, 1]) at(g, 600 + d * 165, 330, 1, d * 0.42, () => { flat(cover, g, -120, -70, 240, 145, 26); if (!big) for (const y of [-38, 8]) flat(snow, g, -95, y, 190, 26, 10); if (fine) for (const x of [-105, 105]) dot(g, x, 58, 6); });
  // air filter on top
  flat(grey, g, 555, 210, 90, 130, 10);
  flat(coal, g, 440, 130, 320, 95, 30);
  fill(sun, g, 600, 125, 190, 34);
  // belts and pulleys
  if (!big) form(coal, g, p => { p.moveTo(600, 440); p.lineTo(735, 610); p.quadraticCurveTo(765, 720, 660, 725); p.lineTo(540, 725); p.quadraticCurveTo(435, 720, 465, 610); });
  fill(grey, g, 600, 510, big ? 95 : 65);
  if (!big) for (const x of [530, 670]) fill(grey, g, x, 655, 55);
  fill(snow, g, 600, 510, big ? 45 : 26);
  if (!big) for (const x of [530, 670]) fill(teal, g, x, 655, 24);
  if (big) flat(snow, g, 480, 650, 240, 70, 20);
  if (fine) { for (const x of [420, 780]) for (const y of [430, 690]) fill(snow, g, x + (y > 600 ? (x < 600 ? 24 : -24) : 0), y, 15); for (const x of [150, 1050]) { flat(teal, g, x - 45, 670, 90, 100, 12); flat(grey, g, x - 20, 640, 40, 30, 5); } }
  else if (!big) for (const x of [140, 1060]) fill(grey, g, x, 735, 38);
}
function trafficlights(g, rng, big, fine) {
  const a = paint(rng), b = paint(rng);
  weather(g, rng, big, fine, 130);
  if (!big) { house(g, 330, 590, 210, 280, cream, red, fine); house(g, 600, 590, 200, 230, sand, blue, fine); }
  ground(grass, g, 560, 6);
  road(g, 650, true);
  // the lights, tall on the right
  flat(grey, g, 975, 520, 50, 300, 8);
  flat(coal, g, 890, 70, 220, 480, 50);
  [red, amber, green].forEach((c, i) => fill(c, g, 1000, 155 + i * 155, big ? 68 : 62));
  if (!big) for (let i = 0; i < 3; i++) line(g, p => p.arc(1000, 155 + i * 155, 76, Math.PI * 1.1, Math.PI * 1.9));
  // zebra crossing
  for (let i = 0; i < (big ? 2 : 4); i++) flat(snow, g, big ? 740 : 715, 680 + i * (big ? 90 : 45), 200, big ? 55 : 28, 6);
  littlecar(g, 400, 760, big ? 1.35 : 1.15, a, big);
  if (!big) { fill(sun, g, 625, 700, 11, 18); line(g, p => { p.moveTo(400, 650); p.lineTo(400, 742); }); }
  if (fine) { littlecar(g, 170, 610, 0.45, b, true); cone(g, 1110, 835, 50); flat(sun, g, 1000, 600, 60, 80, 10); fill(red, g, 1030, 640, 15); }
}
function chargestation(g, rng, big, fine) {
  const body = paint(rng, [blue, teal, green, violet]), post = paint(rng, [red, orange, sun]);
  weather(g, rng, big, fine, 1080);
  if (!big) { ground(grass, g, 545, 16); flat(teal, g, 30, 235, 560, 60, 14); for (const x of [60, 530]) flat(grey, g, x, 295, 34, 320, 4); trees(g, rng, [[1090, 560, 80]]); }
  ground(grey, g, 690, 6);
  flat(post, g, 130, 330, 210, 440, 34);
  flat(pale, g, 165, 370, 140, 110, 14);
  bolt(sun, g, 235, 590, 75);
  flat(coal, g, 100, 760, 270, 50, 10);
  // the cable loops across to the car
  form(coal, g, p => { p.moveTo(338, 470); p.bezierCurveTo(470, 480, 360, 740, 520, 620); p.lineTo(535, 645); p.bezierCurveTo(345, 800, 430, 510, 338, 505); });
  form(body, g, p => { p.moveTo(490, 750); p.lineTo(485, 600); p.quadraticCurveTo(500, 545, 610, 530); p.quadraticCurveTo(690, 380, 830, 380); p.quadraticCurveTo(960, 385, 1010, 535); p.quadraticCurveTo(1130, 550, 1140, 640); p.lineTo(1135, 750); });
  form(pale, g, p => { p.moveTo(655, 535); p.quadraticCurveTo(710, 418, 825, 418); p.quadraticCurveTo(920, 420, 955, 535); });
  if (!big) { line(g, p => { p.moveTo(805, 418); p.lineTo(805, 735); }); flat(grey, g, 735, 575, 50, 16, 6); fill(sun, g, 1108, 620, 18, 28); bolt(sun, g, 890, 640, 42); }
  flat(grey, g, 505, 600, 50, 50, 12);
  wheels(g, [620, 1010], 750, 78, big, fine);
  if (fine) { for (let i = 0; i < 4; i++) flat(green, g, 180 + i * 29, 440 - i * 13, 20, 28 + i * 13, 4); for (let i = 0; i < 5; i++) flat(night, g, 60 + i * 102, 247, 86, 36, 4); }
}
function carwash(g, rng, big, fine) {
  const body = paint(rng), brush = paint(rng, [teal, violet, green]), y = 740;
  flat(sky, g, 40, 150, 1120, 610, 12);
  flat(grey, g, 24, 740, 1152, 136, 4);
  flat(sun, g, 40, 40, 1120, 120, 24);
  if (!big) for (let i = 0; i < 6; i++) flat(i % 2 ? red : snow, g, 70 + i * 178, 65, 150, 70, 16);
  // tall spinning brushes either end
  for (const x of [130, 1070]) { flat(coal, g, x - 14, 160, 28, 600, 6); const n = big ? 3 : fine ? 8 : 5, h = 540 / n; for (let i = 0; i < n; i++) fill(i % 2 ? pale : brush, g, x, 205 + (i + 0.5) * h, 82, h * 0.52); }
  scaled(g, 600, y, 1.55, () => littlecar(g, 0, 0, 1, body, big));
  if (!big) { line(g, p => { p.moveTo(600, 490); p.lineTo(600, 710); }); fill(sun, g, 895, 655, 18, 26); }
  // foam over the roof, bubbles all round
  for (const [dx, dy, r] of big ? [[-110, 0, 75], [0, -30, 90], [115, 0, 75]] : [[-150, 45, 52], [-80, 5, 60], [0, -20, 68], [85, 0, 60], [155, 45, 50]]) fill(snow, g, 590 + dx, 460 + dy, r);
  if (!big) for (const [bx, by, r] of [[290, 300, 42], [370, 420, 28], [850, 290, 44], [920, 420, 30], [480, 260, 26], [720, 250, 30]]) fill(pale, g, bx, by, r);
  if (fine) { for (const [bx, by, r] of [[250, 480, 22], [330, 220, 20], [600, 310, 24], [950, 530, 20], [780, 380, 18]]) fill(blush, g, bx, by, r); for (const x of [280, 890]) { form(blue, g, p => { p.moveTo(x, 825); p.quadraticCurveTo(x + 60, 795, x + 130, 825); p.quadraticCurveTo(x + 60, 860, x, 825); }); } }
}
function toolbox(g, rng, big, fine) {
  const box = paint(rng, [red, blue, green, orange]);
  flat(cream, g, 30, 30, 1140, 840, 40);
  flat(wood, g, 60, 765, 1080, 90, 16);
  // tools stand up behind the front of the box
  at(g, 360, 400, 1, -0.2, () => { flat(grey, g, -28, -160, 56, 360, 14); form(grey, g, p => { p.arc(0, -205, 85, -TAU / 4 + 0.5, -TAU / 4 - 0.5 + TAU); p.lineTo(-38, -215); p.quadraticCurveTo(0, -170, 38, -215); }); });
  flat(wood, g, 575, 170, 50, 340, 14); flat(coal, g, 480, 110, 240, 95, 18);
  at(g, 830, 400, 1, 0.2, () => { flat(sun, g, -42, -250, 84, 190, 32); flat(grey, g, -16, -60, 32, 220, 4); if (!big) for (const x of [-14, 14]) line(g, p => { p.moveTo(x, -225); p.lineTo(x, -90); }); });
  if (!big) { flat(teal, g, 450, 300, 70, 200, 16); flat(violet, g, 680, 310, 70, 190, 16); }
  flat(box, g, 210, 480, 780, 285, 26);
  flat(coal, g, 180, 450, 840, 75, 20);
  if (!big) for (const x of [330, 790]) flat(grey, g, x, 500, 80, 80, 12);
  flat(snow, g, 440, 580, 320, 120, 24);
  emblem(g, int(rng, 0, 2), 600, 640, big ? 45 : 48);
  if (!big) for (const x of [110, 1090]) { sides(grey, g, ...Array.from({ length: 6 }, (_, i) => [x + Math.cos(round(i, 6)) * 48, 715 + Math.sin(round(i, 6)) * 48]).flat()); fill(cream, g, x, 715, 21); }
  if (fine) { for (const x of [245, 955]) for (const y of [555, 735]) dot(g, x, y, 8); for (const [x, y] of [[150, 130], [1050, 130]]) { fill(coal, g, x, y, 65); fill(grey, g, x, y, 34); } for (const x of [120, 1080]) flat(orange, g, x - 35, 480, 70, 130, 14); }
}
function racehelmet(g, rng, big, fine) {
  const a = paint(rng), b = a === orange ? blue : sun, number = int(rng, 0, 2);
  rays(g, big, sky);
  flat(wood, g, 60, 780, 1080, 80, 16);
  form(a, g, p => { p.moveTo(280, 720); p.bezierCurveTo(130, 330, 330, 90, 620, 95); p.bezierCurveTo(880, 100, 990, 290, 960, 470); p.lineTo(975, 640); p.quadraticCurveTo(960, 740, 850, 760); p.lineTo(420, 780); p.quadraticCurveTo(320, 780, 280, 720); });
  form(b, g, p => { p.moveTo(222, 445); p.bezierCurveTo(230, 260, 370, 130, 520, 104); p.lineTo(640, 95); p.bezierCurveTo(440, 180, 330, 300, 330, 480); });
  // visor
  form(pale, g, p => { p.moveTo(955, 330); p.quadraticCurveTo(760, 270, 570, 330); p.quadraticCurveTo(520, 420, 560, 520); p.quadraticCurveTo(760, 560, 965, 530); p.quadraticCurveTo(985, 430, 955, 330); });
  fill(grey, g, 555, 430, 50);
  if (!big) { form(snow, g, p => { p.moveTo(700, 335); p.lineTo(765, 325); p.lineTo(715, 510); p.lineTo(650, 505); }); for (let i = 0; i < 3; i++) flat(coal, g, 800 + i * 48, 620, 30, 70, 10); }
  emblem(g, number, 440, 620, big ? 85 : 78, a === sun ? red : b);
  if (fine) { for (const [x, y] of [[620, 650], [690, 650]]) star(b, g, x, y, 28); line(g, p => { p.moveTo(300, 740); p.quadraticCurveTo(600, 715, 940, 700); }); chequer(g, 700, 170, 3, 2, 42, 34); }
  if (!big) for (const x of [110, 1090]) star(sun, g, x, 130, 48);
}
function podium(g, rng, big, fine) {
  const cars = [paint(rng, [red, orange]), paint(rng, [blue, violet]), paint(rng, [green, teal])];
  if (!big) { flat(sky, g, 30, 30, 1140, 500, 20); for (const [x, y] of [[110, 110], [1090, 110], [260, 210], [940, 210]]) star(sun, g, x, y, 38); }
  ground(grass, g, 790, 6);
  flat(sun, g, 420, 500, 360, 320, 12);
  flat(grey, g, 70, 590, 350, 230, 12);
  flat(wood, g, 780, 640, 350, 180, 12);
  // one, two and three dots of stars tell the places
  [[600, 1, 660], [245, 2, 705], [955, 3, 730]].forEach(([x, n, y]) => { for (let i = 0; i < n; i++) star(snow, g, x + (i - (n - 1) / 2) * 92, y, big ? 46 : 42); });
  littlecar(g, 600, 455, big ? 0.85 : 0.8, cars[0], true);
  littlecar(g, 245, 550, big ? 0.75 : 0.7, cars[1], true);
  littlecar(g, 955, 600, big ? 0.75 : 0.7, cars[2], true);
  // the cup
  form(sun, g, p => { p.moveTo(520, 60); p.lineTo(680, 60); p.quadraticCurveTo(675, 185, 622, 200); p.lineTo(622, 232); p.lineTo(660, 262); p.lineTo(540, 262); p.lineTo(578, 232); p.lineTo(578, 200); p.quadraticCurveTo(525, 185, 520, 60); });
  if (!big) for (const d of [-1, 1]) line(g, p => { p.moveTo(600 + d * 78, 85); p.bezierCurveTo(600 + d * 150, 70, 600 + d * 140, 170, 600 + d * 62, 165); });
  if (fine) { const spots = [[380, 80], [450, 160], [760, 160], [820, 80], [160, 260], [1040, 270], [360, 300], [840, 330], [180, 380], [1010, 420]]; spots.forEach(([x, y], i) => at(g, x, y, 1, i, () => flat(PAINT[i % 6], g, -20, -12, 40, 24, 5))); }
}
function gokart(g, rng, big, fine) {
  const body = paint(rng), helmet = body === red ? blue : red;
  weather(g, rng, big, fine);
  if (!big) { ground(grass, g, 540, 14); for (let i = 0; i < (fine ? 7 : 5); i++) { const w = 1120 / (fine ? 7 : 5); fill(coal, g, 40 + (i + 0.5) * w, 610, w * 0.46, 60); fill(i % 2 ? red : snow, g, 40 + (i + 0.5) * w, 610, w * 0.22, 26); } }
  road(g, 690, big);
  layer(g, 'body');
  // seat, driver leaning in, then the low frame
  form(coal, g, p => { p.moveTo(330, 680); p.lineTo(290, 430); p.quadraticCurveTo(350, 390, 400, 440); p.lineTo(470, 660); });
  form(body, g, p => { p.moveTo(400, 680); p.quadraticCurveTo(370, 480, 450, 435); p.quadraticCurveTo(560, 430, 580, 560); p.lineTo(600, 680); });
  driver(g, 500, 340, 115, helmet);
  form(body, g, p => { p.moveTo(530, 490); p.lineTo(730, 520); p.lineTo(725, 570); p.lineTo(530, 560); });
  fill(blush, g, 735, 545, 34);
  at(g, 760, 555, 1, 0.35, () => flat(coal, g, -16, -85, 32, 170, 14));
  form(body, g, p => { p.moveTo(190, 740); p.lineTo(200, 650); p.lineTo(640, 655); p.quadraticCurveTo(800, 590, 960, 640); p.quadraticCurveTo(1080, 670, 1100, 740); });
  flat(grey, g, 180, 715, 900, 45, 18);
  if (!big) { flat(grey, g, 130, 560, 150, 95, 14); for (const x of [150, 195, 240]) flat(coal, g, x, 578, 18, 58, 5); emblem(g, int(rng, 0, 2), 850, 668, 36); }
  wheel(g, 290, 745, 95, big, fine); wheel(g, 940, 755, 85, big, fine);
  layer(g);
  if (fine) { star(sun, g, 445, 300, 24); cone(g, 1110, 835, 48); cone(g, 80, 835, 48); }
}
function hotrod(g, rng, big, fine) {
  const body = paint(rng, [red, blue, violet, teal, green]), flame = body === red ? sun : orange;
  weather(g, rng, big, fine);
  if (!big) { ground(sand, g, 560, 18); for (const x of [90, 1100]) { flat(forest, g, x - 20, 400, 40, 180, 18); flat(forest, g, x - 62, 440, 30, 70, 14); flat(forest, g, x + 32, 420, 30, 70, 14); } }
  road(g, 710, big);
  layer(g, 'body');
  // tall cab, long open bonnet
  form(body, g, p => { p.moveTo(170, 680); p.lineTo(180, 480); p.quadraticCurveTo(200, 440, 270, 430); p.lineTo(300, 270); p.quadraticCurveTo(320, 235, 370, 235); p.lineTo(560, 235); p.lineTo(610, 430); p.lineTo(990, 455); p.lineTo(1000, 680); });
  form(pale, g, p => { p.moveTo(335, 425); p.lineTo(355, 285); p.lineTo(530, 285); p.lineTo(560, 425); });
  form(flame, g, p => { p.moveTo(995, 485); p.lineTo(800, 475); p.quadraticCurveTo(740, 470, 640, 500); p.quadraticCurveTo(710, 510, 740, 530); p.quadraticCurveTo(660, 530, 560, 575); p.quadraticCurveTo(680, 565, 730, 585); p.quadraticCurveTo(690, 600, 650, 640); p.quadraticCurveTo(800, 600, 998, 640); });
  // engine poking out of the top, and pipes
  flat(grey, g, 700, 360, 210, 95, 12);
  for (let i = 0; i < (big ? 2 : 4); i++) flat(coal, g, (big ? 715 : 708) + i * (big ? 95 : 50), 290, big ? 80 : 40, 75, 10);
  if (!big) for (let i = 0; i < 3; i++) flat(snow, g, 640 + i * 60, 650, 44, 60, 12);
  flat(grey, g, 990, 440, 50, 240, 14);
  fill(sun, g, 1065, 510, 42);
  flat(coal, g, 200, 680, 850, 40, 14);
  wheel(g, 310, 680, 145, big, fine); wheel(g, 945, 725, 100, big, fine);
  if (fine) { for (let y = 465; y < 660; y += 45) line(g, p => { p.moveTo(996, y); p.lineTo(1034, y); }); face(g, 445, 375, 45); cloud(g, 110, 600, 34); }
  layer(g);
}
function classiccar(g, rng, big, fine) {
  const body = paint(rng, [teal, blush, blue, red, green]), top = paint(rng, [cream, snow]);
  weather(g, rng, big, fine);
  if (!big) { ground(grass, g, 550, 16); house(g, 60, 585, 200, 230, cream, red, fine); trees(g, rng, [[1060, 580, 95]]); }
  road(g, 710, big);
  layer(g, 'body');
  // round roof, running board and big swooping wings
  form(top, g, p => { p.moveTo(290, 480); p.quadraticCurveTo(300, 250, 480, 235); p.lineTo(620, 235); p.quadraticCurveTo(720, 245, 750, 480); });
  form(pale, g, p => { p.moveTo(350, 470); p.quadraticCurveTo(360, 300, 480, 288); p.lineTo(505, 288); p.lineTo(505, 470); });
  form(pale, g, p => { p.moveTo(540, 470); p.lineTo(540, 288); p.lineTo(610, 288); p.quadraticCurveTo(670, 295, 695, 470); });
  form(body, g, p => { p.moveTo(170, 700); p.quadraticCurveTo(150, 480, 300, 470); p.lineTo(960, 470); p.quadraticCurveTo(1030, 480, 1030, 580); p.lineTo(1030, 700); });
  for (const [x, r] of [[310, 170], [930, 165]]) form(amber, g, p => { p.arc(x, 720, r, Math.PI, 0); });
  flat(grey, g, 470, 690, 310, 40, 14);
  flat(grey, g, 1020, 480, 60, 190, 26);
  fill(sun, g, 975, 480, 52);
  if (!big) { for (const x of [520, 640]) line(g, p => { p.moveTo(x, 475); p.lineTo(x, 685); }); flat(grey, g, 540, 530, 60, 18, 8); flat(grey, g, 1040, 690, 110, 34, 14); }
  wheel(g, 310, 725, 110, big, fine); wheel(g, 930, 725, 110, big, fine);
  if (fine) { for (let i = 0; i < 4; i++) flat(coal, g, 700 + i * 28, 520, 14, 80, 5); fill(sun, g, 195, 590, 20); star(sun, g, 1050, 450, 24); }
  layer(g);
}
function campervan(g, rng, big, fine) {
  const body = paint(rng, [orange, teal, blue, red, green]), flag_ = body === red ? sun : red;
  weather(g, rng, big, fine);
  if (!big) { form(navy, g, p => { p.moveTo(24, 570); p.lineTo(200, 330); p.lineTo(420, 570); }); ground(grass, g, 550, 18); trees(g, rng, fine ? [[80, 640, 90], [1110, 620, 100], [1020, 590, 60]] : [[1090, 620, 100]]); }
  ground(green, g, 720, 10);
  layer(g, 'body');
  // roof rack with bags
  flat(grey, g, 330, 235, 460, 28, 8);
  for (const [x, w, h, c] of big ? [[380, 330, 100, brown]] : [[350, 170, 85, brown], [540, 110, 65, sun], [670, 100, 95, violet]]) flat(c, g, x, 237 - h, w, h, 16);
  flat(cream, g, 190, 260, 810, 240, 80);
  form(body, g, p => { p.moveTo(185, 730); p.lineTo(185, 480); p.lineTo(1000, 480); p.quadraticCurveTo(1045, 560, 1040, 730); });
  for (const x of big ? [260, 530] : [240, 420, 600]) flat(pale, g, x, 320, big ? 220 : 150, 130, 20);
  form(pale, g, p => { p.moveTo(800, 320); p.lineTo(920, 320); p.quadraticCurveTo(970, 360, 980, 450); p.lineTo(800, 450); });
  if (!big) { for (const x of [590, 780]) line(g, p => { p.moveTo(x, 485); p.lineTo(x, 725); }); flat(grey, g, 720, 560, 45, 16, 6); }
  star(flag_ === sun ? sun : snow, g, big ? 640 : 690, 625, big ? 65 : 42);
  fill(sun, g, 1000, 600, 38, 48);
  flat(grey, g, 160, 715, 910, 40, 18);
  wheels(g, [350, 860], 750, 85, big, fine);
  if (fine) for (const x of [240, 420, 600]) for (const d of [0, 1]) form(flag_, g, p => { p.moveTo(x + d * 150, 330); p.lineTo(x + d * 150 + (d ? -50 : 50), 330); p.quadraticCurveTo(x + d * 150 + (d ? -40 : 40), 400, x + d * 150, 430); });
  layer(g);
}
function toycars(g, rng, big, fine) {
  const start = int(rng, 0, 5), cols = big ? 2 : 3, rows = big ? 2 : 3, w = 1120 / cols, h = 820 / rows;
  flat(wood, g, 24, 24, 1152, 852, 24);
  for (let i = 0; i < cols * rows; i++) {
    const x = 40 + (i % cols) * w, y = 40 + (i / cols | 0) * h, c = PAINT[(i * 5 + start + (i / cols | 0)) % 6], k = big ? 1.05 : 0.7, cx = x + w / 2, by = y + h - (big ? 85 : 60);
    flat([cream, sky, sand][(i + start) % 3], g, x + 8, y + 8, w - 16, h - 16, 16);
    scaled(g, cx, by, k, () => {
      const kind = (i + start) % 4;
      if (kind === 0) littlecar(g, 0, 0, 1, c, big);
      else if (kind === 1) { // truck
        flat(c === orange ? teal : orange, g, -210, -190, 260, 165, 12); form(c, g, p => { p.moveTo(55, -10); p.lineTo(55, -150); p.lineTo(140, -150); p.lineTo(205, -80); p.lineTo(205, -10); }); sides(pale, g, 80, -80, 80, -130, 130, -130, 172, -80); flat(coal, g, -210, -30, 415, 25, 6);
        for (const d of [-125, 125]) { fill(coal, g, d, 0, 50); if (!big) fill(grey, g, d, 0, 24); }
      } else if (kind === 2) { // racer
        flat(coal, g, -205, -125, 30, 90, 4); flat(sun, g, -225, -145, 90, 34, 8); form(c, g, p => { p.moveTo(-200, -10); p.lineTo(-195, -80); p.lineTo(-40, -95); p.lineTo(60, -75); p.quadraticCurveTo(170, -60, 220, -15); }); fill(snow, g, -10, -105, 42);
        for (const d of [-120, 120]) { fill(coal, g, d, 0, 54); if (!big) fill(grey, g, d, 0, 26); }
      } else { // bus
        flat(c, g, -210, -195, 420, 185, 30); for (const d of big ? [-175, 15] : [-185, -90, 5, 100]) flat(pale, g, d, -165, big ? 150 : 78, 70, 10);
        for (const d of [-120, 120]) { fill(coal, g, d, 0, 48); if (!big) fill(grey, g, d, 0, 23); }
      }
    });
    if (fine) for (const d of [-1, 1]) star(sun, g, cx + d * (w / 2 - 40), y + 42, 18);
  }
}

export const GARAGE = [
  car('badgeshark', 'Shark Badge', 'Snap! A shark badge.', cream, badgeshark),
  car('badgedino', 'Dinosaur Badge', 'Roar! A dinosaur badge.', cream, badgedino),
  car('badgerocket', 'Rocket Badge', 'Three, two, one, zoom!', cream, badgerocket),
  car('badgeflame', 'Flame Badge', 'A wheel so fast it flames!', cream, badgeflame),
  car('badgecrown', 'Crown Badge', 'A badge for the king of the road.', cream, badgecrown),
  car('badgemountain', 'Mountain Badge', 'Up, up the mountain road!', cream, badgemountain),
  car('badgeeagle', 'Eagle Badge', 'Spread those wings!', cream, badgeeagle),
  car('badgerobot', 'Robot Badge', 'Beep beep! A robot badge.', cream, badgerobot),
  car('badgesheet', 'Badge Collection', 'So many badges to colour!', sky, badgesheet),
  car('dashboard', 'In the Driving Seat', 'Hands on the wheel!', cream, dashboard),
  car('engine', 'Big Engine', 'Listen to it rumble!', sky, engine),
  car('trafficlights', 'Traffic Lights', 'Red, amber, green. Go!', sky, trafficlights),
  car('chargestation', 'Charging Up', 'Plug in and power up!', sky, chargestation),
  car('carwash', 'Car Wash', 'Scrub, splash, shine!', cream, carwash),
  car('toolbox', 'Toolbox', 'Time to fix a car!', sky, toolbox),
  car('racehelmet', 'Race Helmet', 'Helmet on. Ready to race!', cream, racehelmet),
  car('podium', 'Winners', 'Three cars and a shiny cup!', cream, podium),
  car('gokart', 'Go-Kart', 'Round the bend we go!', sky, gokart),
  car('hotrod', 'Hot Rod', 'Flames down the side!', sky, hotrod),
  car('classiccar', 'Classic Car', 'A lovely old car.', sky, classiccar),
  car('campervan', 'Camper Van', 'Pack the bags, off we go!', sky, campervan),
  car('toycars', 'Toy Cars', 'Line up all the cars!', cream, toycars)
];
