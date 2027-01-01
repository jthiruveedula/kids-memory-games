// Porsche 911, the classic one: a long sloping tail, round lamps that stand up on the wings,
// and a side window shaped like a teardrop. It drives along a road in autumn.
import { maker, int, form, fill, flat, line, leaf, ground, cloud, sunny, layer, paint,
  sun, amber, orange, red, deep, blue, teal, violet, green, brown, sand, grey, coal, snow, sky,
  alloys, glass, doorline, handle, headlamp, taillamp, mirror } from '../makers-kit.js';

const LEAVES = [orange, red, sun, amber, deep];
const WX = [352, 892], WY = 638, WR = 88;

// A tree in autumn colours: a trunk and a round crown, or three puffs on the finer pages.
function tree(g, x, y, s, colour, big) {
  flat(brown, g, x - s * 0.17, y - s * 1.5, s * 0.34, s * 1.5, 8);
  if (big) { fill(colour, g, x, y - s * 2, s * 1.05, s * 0.95); return; }
  fill(colour, g, x - s * 0.55, y - s * 1.7, s * 0.62);
  fill(colour, g, x + s * 0.55, y - s * 1.7, s * 0.62);
  fill(colour, g, x, y - s * 2.25, s * 0.78);
}

function draw(g, rng, big, fine) {
  const body = paint(rng, [red, blue, green, teal, violet, sun]);
  const first = int(rng, 0, 4), sway = int(rng, -25, 25);
  const tone = i => LEAVES[(first + i) % 5];

  // sky, sun and the trees behind
  sunny(g, 610, 135, big ? 68 : 56);
  if (fine) { cloud(g, 390, 110, 62); cloud(g, 850, 95, 56); }
  ground(sand, g, 566, 16);
  tree(g, 170, 580, big ? 118 : 104, tone(0), big);
  if (!big) tree(g, 1030, 580, 104, tone(2), false);
  // leaves coming down
  if (!big) {
    leaf(tone(1), g, 400 + sway, 300, 58, 0.7);
    leaf(tone(3), g, 830 - sway, 330, 58, -0.8);
    if (fine) { leaf(tone(4), g, 300, 200 + sway, 50, -0.5); leaf(tone(0), g, 770, 215 - sway, 50, 0.6); }
  }
  // the road, with leaves lying on it
  ground(grey, g, 724, 6);
  const lying = big ? [[250, 0], [930, 2]] : fine ? [[120, 0], [330, 3], [540, 1], [760, 4], [960, 2], [1110, 3]] : [[170, 0], [470, 3], [770, 1], [1050, 4]];
  lying.forEach(([x, c], i) => leaf(tone(c), g, x + (i % 2 ? sway : -sway) * 0.6, 820 + (i % 2) * 22, big ? 110 : 74, i % 2 ? 1.25 : -1.3));

  layer(g, 'body');
  // one smooth shell: round tail, long fastback, short screen, low bonnet between the wings
  form(body, g, p => {
    p.moveTo(150, 668); p.quadraticCurveTo(106, 663, 106, 600); p.quadraticCurveTo(102, 536, 150, 518);
    p.bezierCurveTo(280, 456, 450, 394, 640, 394); p.quadraticCurveTo(735, 400, 800, 486);
    p.quadraticCurveTo(960, 484, 1046, 506); p.quadraticCurveTo(1100, 526, 1100, 600);
    p.quadraticCurveTo(1100, 665, 1060, 668);
  });
  // the teardrop window, pointed at the back
  glass(g, p => { p.moveTo(778, 494); p.quadraticCurveTo(725, 422, 640, 419); p.bezierCurveTo(540, 419, 440, 446, 345, 494); },
    big ? [] : [[600, 420, 594, 494]]);
  if (!big) {
    doorline(g, 594, 494, 668, -14, 8);
    doorline(g, 778, 494, 668, 6, -8);
    handle(g, 612, 516);
    // bumpers
    flat(grey, g, 1036, 610, 78, 30, 13);
    flat(grey, g, 92, 604, 82, 30, 13);
  }
  // lamps: a round one standing up at the front, a red one round the tail
  if (big) fill(sun, g, 1052, 550, 40); else headlamp(g, 1052, 546, 36, 36);
  taillamp(g, 102, 538, big ? 62 : 52, big ? 52 : 44);
  if (fine) {
    // air slots over the engine, a mirror and a turn light
    for (let i = 0; i < 3; i++) flat(coal, g, 200 + i * 38, 512 - i * 16, 24, 36, 8);
    mirror(g, 748, 498, body, 0.8);
    flat(orange, g, 990, 574, 36, 24, 10);
  }
  alloys(g, WX, WY, WR, big, fine, { hub: coal });
  layer(g);
}

export default maker('porscheclassic', 'Porsche 911', 'A little round sports car zooms through the autumn leaves!', sky, draw,
  () => WX.map(x => [x, WY, WR]));
