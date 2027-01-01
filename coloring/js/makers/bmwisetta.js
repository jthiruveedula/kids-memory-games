// BMW Isetta: the little egg-shaped bubble car of the 1950s. Its whole front swings open as the door.
import { int, fill, flat, sides, form, ground, cloud, sunny, road, face, layer, maker, alloys, glass, doorline, headlamp,
  sun, red, blue, teal, orange, violet, blush, pale, cream, snow, grey, coal, wood, brown, sand, sky, green } from '../makers-kit.js';

const FRONT = 862, REAR = 300, AXLE = 652, R = 88;
const FLAVOURS = [blush, cream, green, brown, violet, sun];

// The stand's sign: a cone with scoops on top.
function sign(g, x, y, s, scoops, cherry) {
  sides(wood, g, x - 45 * s, y - 100 * s, x + 45 * s, y - 100 * s, x, y);
  fill(scoops[0], g, x, y - 122 * s, 48 * s);
  if (scoops[1]) fill(scoops[1], g, x, y - 178 * s, 38 * s);
  if (cherry) fill(red, g, x, y - 224 * s, 16 * s);
}

function draw(g, rng, big, fine) {
  const body = [red, blue, teal, orange, violet, sun][int(rng, 0, 5)];
  const first = int(rng, 0, 5), scoops = [FLAVOURS[first], FLAVOURS[(first + 2) % 6]], cherry = int(rng, 0, 1);

  // ---- the town ----
  if (big) {
    sunny(g, 1050, 140, 72);
    road(g, 724, true);
    flat(snow, g, 50, 330, 200, 300, 10);
    flat(pale, g, 76, 366, 124, 84, 10);
    sign(g, 150, 300, 1.2, [scoops[0]], 0);
    flat(red, g, 36, 262, 228, 76, 20);
  } else {
    sunny(g, 1070, 115, 55);
    cloud(g, 470 + int(rng, -50, 50), 110, 70);
    if (fine) cloud(g, 800, 95, 50);
    ground(sand, g, 600, 10);
    // a house down the street
    flat(blush, g, 900, 332, 266, 282, 6);
    sides(brown, g, 880, 336, 1032, 236, 1174, 336);
    flat(pale, g, 1040, 372, 92, 84, 8);
    if (fine) flat(wood, g, 1056, 500, 76, 114, 8);
    // the ice cream stand
    flat(snow, g, 50, 300, 210, 324, 8);
    flat(pale, g, 76, 340, 158, 106, 8);
    if (fine) face(g, 155, 398, 40);
    flat(wood, g, 38, 446, 234, 30, 10);
    sign(g, 155, 262, 1, scoops, cherry);
    for (let i = 0; i < 4; i++) { const x = 35 + i * 60; sides(i % 2 ? sun : red, g, x, 250, x + 60, 250, x + 60, 314, x, 314); }
    road(g, 724, false);
  }

  // ---- the bubble car ----
  layer(g, 'body');
  // lower shell: short round tail, flat floor, bulging front
  form(body, g, p => {
    p.moveTo(190, 450); p.lineTo(988, 450); p.bezierCurveTo(1002, 520, 1000, 620, 984, 652); p.quadraticCurveTo(972, 692, 930, 692);
    p.lineTo(232, 692); p.quadraticCurveTo(158, 686, 142, 600); p.quadraticCurveTo(132, 500, 190, 450);
  });
  // the bubble top
  form(cream, g, p => {
    p.moveTo(190, 450); p.bezierCurveTo(225, 300, 400, 235, 610, 235); p.bezierCurveTo(820, 235, 940, 250, 968, 340);
    p.quadraticCurveTo(985, 395, 988, 450);
  });
  const window = p => {
    p.moveTo(240, 450); p.bezierCurveTo(272, 330, 420, 273, 610, 273); p.bezierCurveTo(800, 273, 905, 290, 935, 360);
    p.quadraticCurveTo(950, 405, 952, 450);
  };
  // the pillar at the front is the edge of the door
  glass(g, window, big ? [[888, 297, 912, 450]] : fine ? [[440, 292, 440, 450], [610, 273, 610, 450], [888, 297, 912, 450]] : [[500, 280, 500, 450], [888, 297, 912, 450]]);
  // a smiling driver
  if (big) face(g, 750, 372, 60);
  else {
    form(blue === body ? orange : blue, g, p => { p.moveTo(675, 450); p.ellipse(760, 450, 85, 60, 0, Math.PI, 0); });
    face(g, 760, 362, 50);
    form(body === red ? teal : red, g, p => { p.arc(760, 342, 52, Math.PI, 0); });
  }
  // the door edge runs on down to the front wheel
  doorline(g, 912, 450, 566, 4, 6);
  // the lamp sits in a pod on the side
  if (!big) form(body, g, p => { p.moveTo(735, 502); p.quadraticCurveTo(790, 462, 846, 466); p.lineTo(846, 534); p.quadraticCurveTo(790, 538, 735, 502); });
  headlamp(g, 848, 500, big ? 38 : 34, big ? 38 : 34);
  flat(grey, g, 950, 640, 66, 28, 12);
  flat(grey, g, 122, 615, 64, 28, 12);
  if (!big) fill(red, g, 186, 505, 16, 24);
  if (fine) {
    flat(grey, g, 235, 488, 480, 24, 12);
    for (const x of [166, 198]) flat(coal, g, x, 542, 22, 40, 8);
  }
  alloys(g, [REAR, FRONT], AXLE, R, big, fine, { spokes: 4, rim: snow, hub: grey });
  layer(g);
}

export default maker('bmwisetta', 'BMW Isetta', 'A little bubble car stops for ice cream. Its whole front opens like a door!', sky, draw,
  () => [[REAR, AXLE, R], [FRONT, AXLE, R]]);
