// A full-size crew cab pickup on the farm, with pumpkins and the farm dog in the bed.
import { int, dot, layer, line, fill, flat, sides, form, star, ground, weather, paint, maker, alloy, glass, doorline, handle, headlamp, taillamp, mirror,
  sun, amber, orange, red, deep, blue, navy, teal, violet, grass, green, brown, wood, sand, snow, grey, coal, sky } from '../makers-kit.js';

const XS = [303, 950], WY = 658, WR = 82;

// A pumpkin with its stalk; the ribbed ones have a middle slice.
function pumpkin(g, x, y, rx, ry, ribs) {
  flat(green, g, x - rx * 0.16, y - ry - rx * 0.26, rx * 0.32, rx * 0.44, 6);
  fill(orange, g, x, y, rx, ry);
  if (ribs) fill(amber, g, x, y, rx * 0.42, ry);
}
// The farm dog, sitting up: chest, floppy ears and a happy face.
function dog(g, x, y, r, big, fine) {
  fill(wood, g, x, y + r * 1.75, r * 1.15, r * 1.3);
  if (fine) flat(red, g, x - r * 0.75, y + r * 0.86, r * 1.5, r * 0.36, 8);
  for (const d of [-1, 1]) fill(brown, g, x + d * r * 0.98, y + r * 0.05, r * 0.42, r * 0.8, d * -0.25);
  fill(wood, g, x, y, r);
  fill(snow, g, x, y + r * 0.38, r * 0.52, r * 0.4);
  dot(g, x, y + r * 0.2, r * 0.15);
  dot(g, x - r * 0.38, y - r * 0.26, r * 0.11); dot(g, x + r * 0.38, y - r * 0.26, r * 0.11);
  if (!big) line(g, p => p.arc(x, y + r * 0.36, r * 0.26, 0.5, Math.PI - 0.5));
}
// The barn stands up on the meadow, clear of the bonnet.
function barn(g, big, fine) {
  flat(deep, g, 905, 282, 230, 180, 6);
  sides(coal, g, 887, 288, 933, 222, 1020, 190, 1107, 222, 1153, 288);
  flat(snow, g, 975, 336, 90, 126, 8);
  if (!big) fill(sun, g, 1020, 245, 24);
  if (fine) line(g, p => { p.moveTo(1020, 336); p.lineTo(1020, 462); });
}
function bale(g, x, y) {
  flat(sun, g, x - 70, y - 80, 140, 80, 14);
  for (const d of [-26, 26]) flat(wood, g, x + d - 9, y - 80, 18, 80, 4);
}

function draw(g, rng, big, fine) {
  const body = paint(rng, [red, blue, teal, violet, navy]);
  weather(g, rng, big, fine, 130);
  const extra = int(rng, 0, 1);
  ground(grass, g, 336, 26);
  barn(g, big, fine);
  ground(sand, g, 724, 6);

  layer(g, 'body');
  // the load rides behind the bed wall
  if (big) { pumpkin(g, 162, 470, 58, 54, false); pumpkin(g, 280, 474, 52, 46, false); }
  else {
    if (fine) pumpkin(g, 215, 432, 44, 38, false);
    pumpkin(g, 160, 474, 52, 46, true); pumpkin(g, 272, 478, 50, 42, true);
  }
  dog(g, big ? 392 : 385, 436, big ? 46 : 42, big, fine);

  // long bed, tall cab, high square bonnet
  form(body, g, p => {
    p.moveTo(100, 652); p.lineTo(100, 528); p.quadraticCurveTo(100, 512, 116, 512); p.lineTo(450, 512);
    p.lineTo(452, 400); p.quadraticCurveTo(453, 380, 476, 380); p.lineTo(750, 380); p.quadraticCurveTo(786, 382, 808, 420);
    p.lineTo(856, 498); p.quadraticCurveTo(980, 496, 1074, 504); p.quadraticCurveTo(1100, 508, 1100, 536); p.lineTo(1100, 652);
  });
  glass(g, p => {
    p.moveTo(480, 500); p.lineTo(480, 420); p.quadraticCurveTo(480, 406, 494, 406); p.lineTo(742, 406);
    p.quadraticCurveTo(770, 408, 788, 438); p.lineTo(826, 500);
  }, [[640, 406, 640, 500]]);
  if (!big) {
    line(g, p => { p.moveTo(450, 512); p.lineTo(450, 652); });
    doorline(g, 640, 500, 652, 0, 0); doorline(g, 836, 500, 652, 0, 6);
    handle(g, 566, 526); handle(g, 756, 526);
    mirror(g, 812, 506, body);
    taillamp(g, 100, 526, 32, 58);
    flat(grey, g, 84, 604, 72, 50, 12); flat(grey, g, 1046, 604, 68, 50, 12);
    star(sun, g, 738, 592, 34);
  }
  flat(snow, g, 1034, 518, 66, big ? 52 : 44, 10);
  if (fine) {
    flat(amber, g, 1058, 570, 42, 28, 8);
    star(sun, g, 545, 592, 34);
    line(g, p => { p.moveTo(132, 512); p.lineTo(132, 604); });
  }
  // square truck arches, then the wheels
  for (const x of XS) form(coal, g, p => {
    p.moveTo(x - 102, WY); p.lineTo(x - 84, WY - 84); p.quadraticCurveTo(x - 80, WY - 100, x - 62, WY - 100);
    p.lineTo(x + 62, WY - 100); p.quadraticCurveTo(x + 80, WY - 100, x + 84, WY - 84); p.lineTo(x + 102, WY);
  });
  if (!big) flat(grey, g, 416, 636, 422, 28, 10);
  for (const x of XS) alloy(g, x, WY, WR, big, fine, { spokes: 6 });
  layer(g);

  if (!big) {
    if (extra) bale(g, 1090, 860); else pumpkin(g, 110, 815, 58, 48, true);
    if (fine) { if (extra) pumpkin(g, 110, 815, 58, 48, true); else bale(g, 1090, 860); }
  }
}

export default maker('chevysilverado', 'Chevy Silverado', 'A big strong pickup truck! Its bed is full of pumpkins, and the farm dog rides along.', sky, draw,
  () => XS.map(x => [x, WY, WR]));
