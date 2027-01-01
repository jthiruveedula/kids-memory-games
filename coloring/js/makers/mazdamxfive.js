// Mazda MX-5 Miata: a tiny open two-seater with the roof down, out for a drive by the sea.
import { maker, int, layer, line, fill, flat, sides, form, ground, cloud, sunny, road, paint, face, alloys, doorline, handle, taillamp, mirror,
  sun, amber, orange, red, blue, pale, teal, violet, green, brown, wood, sand, snow, grey, blush, coal, sky } from '../makers-kit.js';

const XS = [327, 893], WY = 640, WR = 78;

// A sun hat on a head at x, y of size r: a round crown with a wide brim.
function sunhat(g, x, y, r, colour, band) {
  fill(colour, g, x - r * 0.05, y - r * 0.95, r * 0.78, r * 0.6);
  fill(band, g, x - r * 0.05, y - r * 0.62, r * 1.4, r * 0.24, -0.08);
}
function sailboat(g, x, y, s, colour) {
  line(g, p => { p.moveTo(x, y - s * 1.25); p.lineTo(x, y); });
  sides(snow, g, x - s * 0.08, y - s * 1.2, x - s * 0.08, y - s * 0.12, x - s * 0.7, y - s * 0.12);
  sides(colour, g, x + s * 0.08, y - s * 1.0, x + s * 0.08, y - s * 0.12, x + s * 0.62, y - s * 0.12);
  form(brown, g, p => { p.moveTo(x - s * 0.8, y); p.lineTo(x + s * 0.8, y); p.quadraticCurveTo(x + s * 0.6, y + s * 0.36, x + s * 0.3, y + s * 0.36); p.lineTo(x - s * 0.4, y + s * 0.36); p.quadraticCurveTo(x - s * 0.7, y + s * 0.3, x - s * 0.8, y); });
}
function lighthouse(g, x, y) {
  form(grey, g, p => { p.moveTo(x - 90, y + 30); p.quadraticCurveTo(x - 70, y - 20, x, y - 12); p.quadraticCurveTo(x + 66, y - 20, x + 76, y + 30); });
  sides(snow, g, x - 34, y, x - 24, y - 170, x + 24, y - 170, x + 34, y);
  sides(red, g, x - 31, y - 60, x - 27, y - 115, x + 27, y - 115, x + 31, y - 60);
  flat(sun, g, x - 24, y - 212, 48, 42, 6);
  sides(red, g, x - 36, y - 212, x, y - 250, x + 36, y - 212);
}

function draw(g, rng, big, fine) {
  const body = paint(rng, [red, green, sun, orange, violet, teal]);
  const scarf = body === red || body === orange ? sun : red, hat = body === sun ? blush : sun, band = body === violet ? teal : violet;
  const detail = big ? 0 : int(rng, 0, 1), boat = paint(rng, [red, orange, sun, violet]);

  // ---- the seaside: sky, sea, sand and the road ----
  // the sun moves over to make room for the lighthouse
  sunny(g, detail ? 900 : 1070, 118, big ? 66 : 55);
  if (!big) cloud(g, 180 + int(rng, 0, 90), 130, 80);
  if (fine) cloud(g, 600 + int(rng, -50, 50), 95, 60);
  sides(blue, g, 24, 350, 1176, 350, 1176, 640, 24, 640);
  if (big || detail === 0) sailboat(g, 1062, 404, big ? 110 : 90, boat);
  else lighthouse(g, 1084, 410);
  if (fine) {
    // sea birds and little waves
    for (const [x, y] of [[420, 210], [500, 170], [730, 240]]) line(g, p => { p.moveTo(x - 26, y - 8); p.quadraticCurveTo(x - 12, y - 22, x, y); p.quadraticCurveTo(x + 12, y - 22, x + 26, y - 8); });
    for (const [x, y] of [[90, 420], [250, 470], [760, 400], [840, 460], [1100, 520], [70, 540]]) line(g, p => { p.moveTo(x - 30, y); p.quadraticCurveTo(x - 15, y - 14, x, y); p.quadraticCurveTo(x + 15, y - 14, x + 30, y); });
  }
  ground(sand, g, 612, 8);
  road(g, 690, big);
  if (!big) {
    // a hat the wind took
    fill(hat, g, 236, 398, 30, 24, -0.45);
    fill(band, g, 226, 416, 54, 14, -0.45);
    line(g, p => { p.moveTo(300, 380); p.quadraticCurveTo(340, 372, 352, 396); p.moveTo(296, 428); p.quadraticCurveTo(330, 440, 356, 428); });
  }

  layer0(g, body, scarf, hat, band, big, fine);
}

function layer0(g, body, scarf, hat, band, big, fine) {
  layer(g, 'body');
  // seat backs and the folded roof behind them
  if (!big) {
    flat(coal, g, 456, 458, 44, 80, 16);
    form(coal, g, p => { p.moveTo(378, 530); p.quadraticCurveTo(382, 488, 420, 486); p.lineTo(456, 488); p.lineTo(456, 530); });
  }
  // the far rider in a sun hat, then the driver
  form(teal === body ? orange : teal, g, p => { p.moveTo(578, 540); p.quadraticCurveTo(580, 484, 620, 482); p.quadraticCurveTo(660, 484, 662, 540); });
  face(g, 620, 452, 34, blush);
  sunhat(g, 620, 452, 34, hat, band);
  form(scarf, g, p => { p.moveTo(494, 540); p.quadraticCurveTo(492, 474, 540, 472); p.quadraticCurveTo(586, 474, 584, 540); });
  face(g, 540, 442, 37, wood);
  form(brown, g, p => { p.arc(540, 442, 40, Math.PI + 0.45, -0.45); });
  // the little side window and the screen pillar
  sides(pale, g, 672, 410, 672, 540, 794, 540);
  sides(coal, g, 662, 400, 686, 397, 816, 540, 788, 540);
  // a pop-up lamp on the nose
  form(body, g, p => { p.moveTo(872, 530); p.quadraticCurveTo(910, 490, 966, 486); p.lineTo(968, 545); });
  flat(sun, g, 960, 486, 42, 66, 12);
  // the body: short tail, round wings, low nose
  form(body, g, p => {
    p.moveTo(160, 668); p.quadraticCurveTo(116, 664, 118, 600); p.quadraticCurveTo(120, 530, 200, 518);
    p.quadraticCurveTo(330, 496, 470, 518); p.quadraticCurveTo(620, 530, 790, 524);
    p.quadraticCurveTo(900, 504, 1010, 536); p.quadraticCurveTo(1086, 550, 1088, 608); p.quadraticCurveTo(1090, 664, 1040, 668);
  });
  if (!big) {
    doorline(g, 500, 521, 668, 8, 6); doorline(g, 778, 525, 668, -4, -6);
    handle(g, 520, 548);
    taillamp(g, 148, 552, 50, 40);
    fill(amber, g, 1058, 604, 20, 15);
  }
  mirror(g, 770, 528, body, 0.72);
  if (fine) {
    fill(snow, g, 240, 552, 17);
    flat(grey, g, 1050, 632, 40, 26, 10);
    flat(grey, g, 112, 622, 40, 26, 10);
  }
  // the scarf streams out behind
  form(scarf, g, p => {
    p.moveTo(508, 478); p.bezierCurveTo(468, 440, 428, 486, 360, 424); p.lineTo(344, 466);
    p.bezierCurveTo(408, 520, 456, 478, 504, 516);
  });
  alloys(g, XS, WY, WR, big, fine, { spokes: fine ? 7 : 5 });
  layer(g);
}

export default maker('mazdamxfive', 'Mazda MX-5 Miata', 'A little roadster zooms along by the sea. Hold on to your hat!', sky, draw, () => XS.map(x => [x, WY, WR]));
