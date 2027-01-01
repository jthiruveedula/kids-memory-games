// Nissan GT-R: a boxy, strong coupe with a kinked roof, a round tail lamp and a rear wing,
// crossing a bridge at night under the moon, with cherry blossom overhead.
import { int, layer, line, fill, flat, sides, form, smile, star, ground, maker, alloys, glass, doorline, handle, headlamp, mirror,
  sun, orange, red, deep, blue, violet, teal, brown, cream, snow, grey, blush, coal, night, paint } from '../makers-kit.js';

const pink = '#ff94bb';
// Five round petals and a yellow middle.
function blossom(g, x, y, r, colour) {
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4 - Math.PI / 2; fill(colour, g, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.44); }
  fill(sun, g, x, y, r * 0.34);
}
function draw(g, rng, big, fine) {
  const body = paint(rng, [red, blue, orange, violet, teal, sun]), petals = int(rng, 0, 1) ? pink : blush, sky = int(rng, 0, 2);

  // ---- the night sky ----
  fill(cream, g, 640, 190, big ? 100 : 88);
  smile(g, 640, 190, big ? 80 : 70);
  if (big) star(sun, g, 880, 210, 46);
  else {
    const spots = [[870, 110, 30], [800, 335, 26], [760, 80, 24], [440, 275, 24], [925, 305, 22], [1120, 90, 26]];
    for (let i = 0; i < (fine ? 6 : 3); i++) { const [x, y, r] = spots[(i + sky) % 6]; star(sun, g, x, y, r); }
  }

  // ---- the bridge: a tower, its cables and a low wall ----
  if (!big) {
    line(g, p => { p.moveTo(1064, 140); p.lineTo(1176, 320); });
    // the long cable hangs in the sky, clear of the car and its wing
    line(g, p => { p.moveTo(1000, 140); p.quadraticCurveTo(560, 480, 24, 280); });
    flat(deep, g, 1000, 120, 64, 480, 6);
    flat(orange, g, 982, 96, 100, 40, 10);
    if (fine) { fill(sun, g, 1032, 66, 24); flat(orange, g, 988, 300, 88, 36, 8); }
  }
  flat(grey, g, 24, 585, 1152, 150, 0);
  ground(coal, g, 724, 6);
  if (!big) for (let x = 60; x < 1100; x += 230) flat(snow, g, x, 786, 130, 24, 8);

  // ---- cherry blossom from the top left corner ----
  form(brown, g, p => { p.moveTo(24, 40); p.quadraticCurveTo(160, 70, 320, 150); p.lineTo(308, 172); p.quadraticCurveTo(150, 110, 24, 96); });
  if (big) blossom(g, 190, 150, 84, petals);
  else {
    blossom(g, 300, 180, 48, petals); blossom(g, 170, 110, 48, petals); blossom(g, 90, 200, 46, petals);
    if (fine) { blossom(g, 70, 75, 34, petals); for (const [x, y, a] of [[410, 180, -0.5], [250, 270, 0.6], [535, 290, -0.9]]) fill(petals, g, x, y, 20, 13, a); }
  }

  layer(g, 'body');
  // rear wing: a post and a flat blade
  sides(coal, g, 120, 486, 136, 436, 192, 436, 212, 486);
  flat(body, g, 66, 408, 180, 34, 10);
  // the body: tall tail, kinked roof, long flat bonnet, blunt nose
  form(body, g, p => {
    p.moveTo(110, 666); p.lineTo(90, 636); p.lineTo(86, 510); p.quadraticCurveTo(88, 480, 118, 480);
    p.lineTo(292, 480); p.lineTo(410, 420); p.lineTo(545, 404); p.lineTo(645, 410); p.lineTo(792, 490);
    p.lineTo(1066, 498); p.quadraticCurveTo(1128, 500, 1134, 556); p.lineTo(1138, 640); p.quadraticCurveTo(1134, 666, 1104, 666);
  });
  // side glass, coming to a point at the back
  glass(g, p => { p.moveTo(758, 492); p.lineTo(642, 428); p.lineTo(545, 422); p.lineTo(428, 437); p.lineTo(356, 474); p.lineTo(352, 489); },
    big ? [] : [[505, 427, 497, 491]]);
  // round tail lamp and swept head lamp
  fill(red, g, 130, 540, big ? 38 : 32);
  if (!big) fill(sun, g, 130, 540, 15);
  sides(snow, g, 1016, 514, 1104, 518, 1130, 588, 1080, 576);
  if (!big) {
    doorline(g, 497, 491, 666, -6); doorline(g, 744, 492, 666, -6);
    // air vent behind the front wheel, and the mouth in the bumper
    sides(coal, g, 776, 560, 812, 560, 804, 624, 768, 624);
    sides(coal, g, 1076, 604, 1130, 604, 1132, 648, 1086, 652);
    mirror(g, 722, 514, body, 0.75);
    star(sun, g, 625, 575, 40);
  }
  if (fine) { handle(g, 520, 520); flat(grey, g, 50, 606, 56, 42, 12); }
  alloys(g, [300, 915], 640, 80, big, fine);
  layer(g);
}

export default maker('nissangtr', 'Nissan GT-R', 'Zoom! A strong, speedy car crosses the bridge under the big round moon!', night, draw, () => [[300, 640, 80], [915, 640, 80]]);
