// After Finished on a car or bike page, the child's own painted vehicle drives along a road.
// The page's lines are drawn again unseen: the layer names in them say which parts of the painted
// picture are the vehicle and which of those are wheels.
// A creature's page works the same way: its 'body' layer lifts out and moves in a small world.
import { h } from '../../js/engine/dom.js';
import { H, W, readId, sketch } from './draw.js';
import { seeded } from '../../js/engine/random.js';
import { icon } from './icons.js';

const RUN = 9000, EASE = 1400, SPEED = 90;   // one unhurried trip: milliseconds, and road units a second
const VW = 600, VH = 260, GROUND = 222;

// A painted picture has no drawn layers, so its creature is traced: points on the 1600-wide art.
const TRACED = {
  elephant: { moves: 'sway', outline: '1011 198,1046 202,1078 219,1102 246,1120 283,1128 317,1130 357,1119 425,1119 489,1134 473,1147 448,1159 390,1176 374,1190 372,1200 376,1218 396,1247 410,1256 427,1255 439,1244 454,1226 465,1207 541,1191 571,1159 606,1138 621,1091 641,1054 647,1018 646,977 690,977 747,1035 828,1052 878,1051 913,1039 961,1011 1012,1001 1020,983 1025,953 1021,904 996,875 964,894 1034,893 1055,879 1071,860 1080,813 1090,783 1090,733 1078,711 1061,702 1038,683 1039,643 1038,618 1031,616 1045,607 1057,561 1075,516 1076,457 1059,437 1042,427 1017,427 970,444 906,423 817,420 783,410 792,411 817,397 842,374 854,355 846,364 801,372 788,389 777,407 721,423 707,466 628,501 593,461 546,438 493,432 429,445 370,483 308,510 286,544 270,569 265,617 268,648 278,698 308,726 282,755 264,811 244,875 240,928 254,963 218,986 205' },
};
const creature = id => readId(id) ?? (TRACED[id] && { kind: TRACED[id], seed: 1 });
export const drives = id => { const k = creature(id)?.kind; return !!(k?.wheels || k?.moves); };

function blank(w, high) {
  const c = document.createElement('canvas');
  c.width = w; c.height = high;
  return [c, c.getContext('2d')];
}

// 'body': the vehicle without its wheels, less whatever a wheel is in front of. 'wheel': the wheels only.
function cutter(id, want) {
  const [c, g] = blank(W, H), stack = [];
  g.layer = name => {
    if (name) stack.push(name); else stack.pop();
    const body = stack.includes('body'), wheel = body && stack.includes('wheel');
    g.globalAlpha = (want === 'body' ? body : wheel) ? 1 : 0;
    g.globalCompositeOperation = want === 'body' && wheel ? 'destination-out' : 'source-over';
  };
  g.globalAlpha = 0;
  sketch(g, id);
  return c;
}

/** The vehicle cut out of the painted picture, in page units: a still body and wheels that can turn. */
export function cutOut(id, shot) {
  const { kind, big } = readId(id);
  const body = cutter(id, 'body'), rims = cutter(id, 'wheel');
  const keep = (mask) => {
    const [c, g] = blank(W, H);
    g.drawImage(shot, 0, 0, W, H);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0);
    return c;
  };
  const still = keep(body), painted = keep(rims);
  const wheels = kind.wheels(big).map(([x, y, r]) => {
    const R = Math.ceil(r * 1.1), [c, g] = blank(R * 2, R * 2);
    g.beginPath(); g.arc(R, R, R, 0, Math.PI * 2); g.clip();
    g.drawImage(painted, R - x, R - y);
    // Where the body stands in front of a wheel, the wheel is filled in from its own other side.
    g.globalCompositeOperation = 'destination-out'; g.drawImage(body, R - x, R - y);
    const [half, hg] = blank(R * 2, R * 2);
    hg.drawImage(c, 0, 0);
    g.globalCompositeOperation = 'destination-over';
    for (const turn of [0.5, 1, 0.25, 0.75, 1.25, 1.75]) {
      g.save(); g.translate(R, R); g.rotate(turn * Math.PI); g.drawImage(half, -R, -R); g.restore();
    }
    return { x, y, r, R, art: c };
  });
  return { still, wheels, box: bounds(still, wheels) };
}

function bounds(still, wheels) {
  const [c, g] = blank(W / 4, H / 4);
  g.drawImage(still, 0, 0, c.width, c.height);
  for (const w of wheels) g.drawImage(w.art, (w.x - w.R) / 4, (w.y - w.R) / 4, w.R / 2, w.R / 2);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let l = c.width, r = 0, t = c.height, b = 0;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    if (d[(y * c.width + x) * 4 + 3] < 128) continue;
    l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1);
  }
  return r ? { x: l * 4, y: t * 4, w: (r - l) * 4, h: (b - t) * 4 } : { x: 0, y: 0, w: W, h: H };
}

function country(g, gone) {
  g.fillStyle = '#d9efff'; g.fillRect(0, 0, VW, VH);
  g.fillStyle = '#ffd646'; g.beginPath(); g.arc(528, 46, 24, 0, Math.PI * 2); g.fill();
  const hills = (colour, pace, top, span) => {
    g.fillStyle = colour;
    for (let x = -(gone * pace % span) - span; x < VW + span; x += span) {
      g.beginPath(); g.ellipse(x + span / 2, GROUND - 24, span * 0.68, GROUND - 24 - top, 0, Math.PI, 0); g.fill();
    }
  };
  hills('#c4e6a2', 0.15, 120, 340);
  hills('#a6da78', 0.35, 158, 250);
  g.fillStyle = '#5fbc68'; g.fillRect(0, GROUND - 26, VW, 26);
  g.fillStyle = '#8b8ea6'; g.fillRect(0, GROUND - 6, VW, VH - GROUND + 6);
  g.fillStyle = '#fdfdf8';
  for (let x = -(gone % 96); x < VW; x += 96) g.fillRect(x, GROUND + 14, 48, 6);
}

// Not `.still`: that stops buzzing only, and it is on whenever the sound is off, as it is to begin with.
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');

/** A road with the vehicle on it. A tap sends it off again; a calm page shows it standing. */
export function driveCard(id, shot, scope) {
  if (creature(id).kind.moves) return aliveCard(id, shot, scope);
  const [canvas, g] = blank(VW * 2, VH * 2);
  const card = h('button', { type: 'button', class: 'drive', 'aria-label': 'Drive again' }, canvas);
  const { still, wheels, box } = cutOut(id, shot);
  const size = Math.min(330 / box.w, 190 / box.h);
  // The lowest wheel touches the road; tracks and the like rest on their lowest line.
  const floor = wheels.length ? Math.max(...wheels.map(w => w.y + w.r)) : box.y + box.h;
  const home = (VW - box.w * size) / 2;
  const paint = (left, gone) => {
    g.setTransform(2, 0, 0, 2, 0, 0);
    country(g, gone);
    g.translate(left - box.x * size, GROUND - floor * size);
    g.scale(size, size);
    for (const w of wheels) {
      g.save(); g.translate(w.x, w.y); g.rotate((gone + left - home) / (w.r * size)); g.drawImage(w.art, -w.R, -w.R); g.restore();
    }
    g.drawImage(still, 0, 0);
  };

  let frame = 0, going = false;
  const go = () => {
    if (going) return;
    if (calm()) return paint(home, 0);
    going = true;
    let start = 0;
    const tick = now => {
      start ||= now;
      const t = Math.min(now - start, RUN);
      const k = Math.min(1, t / 3200), left = -box.w * size + (home + box.w * size) * (1 - (1 - k) ** 2);
      // The road starts to pass as the vehicle arrives, and slows to a stop at the end.
      const rolled = Math.max(0, t - 1800), tail = Math.max(0, t - (RUN - EASE));
      const gone = SPEED / 1000 * (rolled - tail * tail / (2 * EASE));
      paint(left, gone);
      if (t < RUN) frame = requestAnimationFrame(tick); else going = false;
    };
    paint(-box.w * size, 0);
    frame = requestAnimationFrame(tick);
  };
  card.addEventListener('click', go);
  scope.add(() => cancelAnimationFrame(frame));
  go();
  return card;
}

// ---- creatures ----

const HOME = Object.freeze({ x: 0, y: 0, turn: 0, sx: 1, sy: 1 });
const OWN = 4000, CALL = 4400, TRICK = 2000, ARRIVE = 700;
// A creature's card is four wide by three high, with its feet on this line.
const AH = 450, AG = 392, FAR = 540;
// Which way each side-on creature looks: it always travels head first. The rest look out at us.
const FACES = {
  flamingo: -1, toucan: -1, macaw: -1, swan: -1, hummingbird: 1, ducklings: -1, ostrich: -1, puffin: -1, seagull: -1, pigeon: -1,
  kangaroo: 1, chameleon: 1, goat: -1, zebra: 1, cheetah: 1, warthog: -1, crocodile: -1, goldfish: -1, whale: -1, orca: 1,
  shark: -1, seaturtle: 1, seahorse: -1, clownfish: 1, narwhal: 1,
};
const SEA = new Set(['whale', 'orca', 'shark', 'octopus', 'seaturtle', 'seahorse', 'jellyfish', 'mantaray', 'clownfish', 'pufferfish', 'narwhal', 'goldfish']);
const SURFACE = new Set(['swan', 'ducklings', 'otter', 'crocodile']);
// The page draws the sea across the foot of these two, so they are shown up at the top of it.
const BREACH = new Set(['whale', 'orca']);
const HANGS = new Set(['sloth']);
const LAND = ['sky', 'meadow', 'pond', 'desert', 'woodland'], WATERS = ['sea', 'reef', 'deep'], AFLOAT = ['pond', 'evening'], OCEAN = ['ocean', 'dusk'];
const WATERLINE = { pond: ['#7cc8ee', '#b9e6fb'], evening: ['#6d9fd8', '#f6c9a8'], ocean: ['#3f8fd4', '#a9dcfa'], dusk: ['#4a6fb8', '#f6c9a8'] };
const FIRST = { fly: 'sky', hop: 'meadow', swim: 'pond', sway: 'woodland', float: 'pond' };
const WORD = { fly: 'fly', hop: 'hop', swim: 'swim', sway: 'sway', float: 'float' };
const ease = k => k * k * (3 - 2 * k);
const clamp = k => Math.min(1, Math.max(0, k));

/**
 * Where a creature is, as offsets from home, `p` of the way through its own move. It ends at home.
 * `faces` is -1 or 1 for a creature seen from the side, which comes on from behind its own head,
 * and 0 for one looking out, which never slides sideways. Nothing tips, squashes or overshoots.
 */
export function pose(moves, p, faces = 0) {
  if (p >= 1) return { ...HOME };
  const at = { ...HOME };
  // One slow breath in and out, where it stands.
  const breathe = () => { at.sy = 1 + 0.045 * Math.sin(Math.PI * p) ** 2; };
  if (moves === 'fly') {
    const k = clamp(p / 0.7), left = (1 - k) ** 2;
    if (faces) { at.x = -faces * FAR * left; at.y = -90 * (1 - ease(k)) - 30 * Math.sin(Math.PI * k); }
    else at.y = -AG * left;
  } else if (moves === 'hop') {
    if (!faces) breathe();
    else {
      // Two long low hops, each one touching down softly.
      const k = clamp(p / 0.85);
      at.x = -faces * FAR * (1 - k) ** 1.6;
      at.y = -56 * Math.sin(2 * Math.PI * k) ** 2;
    }
  } else if (moves === 'swim') {
    const k = clamp(p / 0.8), left = (1 - k) ** 2.4;
    if (faces) { at.x = -faces * FAR * left; at.y = -14 * Math.sin(2 * Math.PI * k) * (1 - k); }
    else at.y = AH * 0.5 * left;
  } else if (moves === 'sway') breathe();
  else at.y = -26 * Math.sin(Math.PI * p) ** 2;
  return at;
}

/** A tap on the creature itself: it answers where it is, with one slow lift or one slow breath. */
export function stay(moves, p) {
  const at = { ...HOME };
  if (p >= 1) return at;
  const rise = Math.sin(Math.PI * p) ** 2;
  if (moves === 'sway') at.sy = 1 + 0.06 * rise;
  else at.y = -{ fly: 46, hop: 56, swim: 24, float: 26 }[moves] * rise;
  return at;
}

/**
 * A call to `dx` from home. One seen from the side never turns round: it only ever goes head first,
 * leaving by the edge in front of it and coming back on from behind, out of sight in between.
 * One looking out at us goes there and back.
 */
export function called(dx, p, faces) {
  if (p >= 1) return { ...HOME };
  const leg = (from, to) => ease(clamp((p - from) / (to - from)));
  if (!faces) return { ...HOME, x: dx * (leg(0.05, 0.4) - leg(0.55, 0.9)) };
  // Distances ahead of home, the way it looks. FAR ahead and FAR behind are both out of sight.
  const spot = dx * faces, round = u => (u > FAR ? u - 2 * FAR : u);
  let ahead;
  if (spot >= 0) ahead = p < 0.45 ? spot * leg(0.04, 0.26) : round(spot + (2 * FAR - spot) * leg(0.4, 0.96));
  else ahead = p < 0.68 ? round((2 * FAR + spot) * leg(0.03, 0.6)) : spot * (1 - leg(0.7, 0.94));
  return { ...HOME, x: ahead * faces };
}

function world(g, place, seed) {
  const next = seeded(seed), r = (lo, hi) => lo + next() * (hi - lo);
  const fill = (colour, draw) => { g.fillStyle = colour; g.beginPath(); draw(); g.fill(); };
  const box = (colour, x, y, w, high) => fill(colour, () => g.rect(x, y, w, high));
  const oval = (colour, x, y, rx, ry, turn = 0) => fill(colour, () => g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2));
  const fade = (top, bottom, from = 0, to = AH) => {
    const shade = g.createLinearGradient(0, from, 0, to);
    shade.addColorStop(0, top); shade.addColorStop(1, bottom);
    box(shade, 0, 0, VW, AH);
  };
  const sun = () => {
    const x = r(0, 1) < 0.5 ? r(52, 100) : r(500, 548), y = r(52, 74);
    oval('#ffefb0', x, y, 46, 46); oval('#ffd646', x, y, 30, 30);
  };
  const cloud = (x, y, s) => { for (const [dx, dy, k] of [[-30, 6, 0.7], [0, -4, 1], [32, 6, 0.75]]) oval('#fdfdf8', x + dx * s, y + dy * s, 30 * s * k, 22 * s * k); };
  const hills = (colour, y, rx, lo, hi) => { for (let x = r(-60, 0); x < VW + rx; x += rx * 1.35) oval(colour, x, y, rx, r(lo, hi)); };
  const flower = (colour, x, y) => {
    box('#3f9a55', x - 2, y, 4, 16);
    for (let i = 0; i < 5; i++) oval(colour, x + 7 * Math.cos(i * 1.257), y + 7 * Math.sin(i * 1.257), 6, 6);
    oval('#ff9f1c', x, y, 4, 4);
  };
  const grass = (top, flowers) => {
    fill('#5fbc68', () => { g.moveTo(0, top + 14); g.quadraticCurveTo(150, top - 18, 320, top + 4); g.quadraticCurveTo(480, top + 22, VW, top - 6); g.lineTo(VW, AH); g.lineTo(0, AH); });
    for (let i = 0; i < 7; i++) oval('#4aa455', i * 90 + r(10, 60), r(top + 22, AH - 6), 15, 5);
    for (let i = 0; i < flowers; i++) flower(['#fdfdf8', '#ffd646', '#ff9ec0'][i % 3], (i < flowers / 2 ? 22 : 440) + (i % (flowers / 2)) * 44 + r(0, 16), r(top + 14, AH - 24));
  };
  const water = (colour, light, top) => {
    box(colour, 0, top, VW, AH - top);
    for (let i = 0; i < 9; i++) oval(light, r(30, 570), top + 14 + i * (AH - top - 24) / 9, r(20, 46), 3.5);
  };
  const lilies = () => { for (const x of [r(40, 90), r(515, 565)]) { oval('#3f9a55', x, r(410, 432), 40, 12); oval('#ff9ec0', x + 10, 408, 11, 9); oval('#ffd646', x + 10, 406, 4, 3); } };
  const reeds = () => { for (const [x, d] of [[22, 1], [578, -1]]) for (let i = 0; i < 3; i++) { box('#3f9a55', x + d * i * 16, 206 + i * 22, 5, 130); oval('#8a5a36', x + d * i * 16 + 2, 206 + i * 22, 6, 20); } };
  const weed = (colour, x, high, lean) => {
    g.strokeStyle = colour; g.lineWidth = 11; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, AH - 20); g.bezierCurveTo(x - 22 * lean, AH - high * 0.35, x + 24 * lean, AH - high * 0.65, x, AH - high); g.stroke();
  };
  const coral = (colour, x, y) => {
    g.strokeStyle = colour; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath();
    g.moveTo(x, y + 30); g.lineTo(x, y - 36); g.moveTo(x, y); g.quadraticCurveTo(x - 30, y - 4, x - 28, y - 30); g.moveTo(x, y - 14); g.quadraticCurveTo(x + 28, y - 16, x + 26, y - 44); g.stroke();
  };
  if (place === 'sky') {
    fade('#8fd0ff', '#eef8ff'); sun();
    cloud(r(120, 220), r(80, 120), r(1.1, 1.5)); cloud(r(390, 500), r(150, 210), r(0.8, 1.2)); cloud(r(60, 140), r(240, 280), r(0.7, 1));
    hills('#c4e6a2', AH + 10, 120, 90, 120);
    oval('#a6da78', 300, AH + 40, 270, 90);
  } else if (place === 'meadow') {
    fade('#bfe4ff', '#f4fbff', 0, 300); sun(); cloud(r(190, 400), r(56, 90), 1.1); cloud(r(420, 520), r(150, 180), 0.6);
    hills('#c4e6a2', 350, 170, 100, 150);
    hills('#a6da78', 392, 150, 60, 90);
    grass(362, 8);
  } else if (place === 'pond' || place === 'evening') {
    const late = place === 'evening';
    fade(late ? '#ffc9a0' : '#bfe4ff', late ? '#fff0d0' : '#f4fbff', 0, 260);
    if (late) { oval('#ff9f1c', 450, 232, 44, 44); } else sun();
    cloud(r(160, 420), r(60, 100), 1);
    hills('#a6da78', 258, 150, 60, 105); hills('#7fc66a', 262, 120, 24, 44);
    water(late ? '#6d9fd8' : '#7cc8ee', late ? '#f6c9a8' : '#b9e6fb', 258);
    reeds(); lilies();
  } else if (place === 'ocean' || place === 'dusk') {
    const late = place === 'dusk';
    fade(late ? '#ffb996' : '#a9dcfa', late ? '#fff0d0' : '#f4fbff', 0, 270);
    if (late) oval('#ff9f1c', r(80, 140), 236, 46, 46); else sun();
    cloud(r(180, 420), r(60, 110), r(0.9, 1.3)); cloud(r(420, 540), r(150, 190), 0.6);
    const [sea, light] = WATERLINE[place];
    water(sea, light, 262);
  } else if (place === 'desert') {
    fade('#ffd9a8', '#fff5e2', 0, 300); sun();
    oval('#f6d79a', r(100, 200), 372, 300, r(110, 150)); oval('#efc77c', r(420, 500), 384, 280, r(80, 120));
    box('#e9b866', 0, 366, VW, AH - 366);
    for (let i = 0; i < 6; i++) oval('#d9a452', i * 104 + r(10, 70), r(396, AH - 8), 18, 5);
    for (const x of [r(46, 70), r(530, 556)]) {
      box('#4f9e58', x - 11, 250, 22, 130); oval('#4f9e58', x, 250, 11, 11);
      box('#4f9e58', x - 32, 310, 32, 13); box('#4f9e58', x - 36, 282, 13, 40);
      box('#4f9e58', x, 328, 32, 13); box('#4f9e58', x + 24, 296, 13, 44);
      oval('#ff9ec0', x, 238, 9, 7);
    }
  } else if (place === 'woodland') {
    fade('#d9efff', '#fdfbe8', 0, 340);
    for (let x = r(-20, 20); x < VW + 40; x += r(66, 92)) oval('#c4e6a2', x, r(220, 260), 56, r(100, 140));
    for (let x = r(0, 40); x < VW + 40; x += r(100, 130)) oval('#a6da78', x, r(320, 350), 66, r(50, 70));
    for (const x of [r(34, 56), r(544, 568)]) {
      box('#8a5a36', x - 13, 180, 26, 210);
      for (const [dx, dy, s] of [[-30, 170, 46], [32, 164, 46], [0, 130, 58]]) oval('#3f9a55', x + dx, dy, s, s * 0.9);
    }
    grass(364, 4);
  } else {
    // Under the sea: the whole card is water, with the creature well inside it.
    const [top, bottom, sand, ray] = place === 'deep' ? ['#3f79c4', '#24477f', '#c9b183', '#4d86cc']
      : place === 'reef' ? ['#8fe0e6', '#3fa9c9', '#f6d79a', '#a6e8ec'] : ['#a9dcfa', '#4f9fe0', '#f2d9a0', '#bce5fb'];
    fade(top, bottom);
    for (const x of [r(90, 150), r(280, 330), r(440, 500)]) fill(ray, () => { g.moveTo(x, 0); g.lineTo(x + 34, 0); g.lineTo(x - 46, 250); g.lineTo(x - 70, 250); });
    oval(sand, 130, AH + 8, 250, 48); oval(sand, 470, AH + 14, 260, 52);
    weed('#3f9a55', 34, 170, 1); weed('#5fbc68', 62, 112, -1); weed('#3f9a55', 566, 140, -1); weed('#5fbc68', 540, 92, 1);
    coral('#ff7d6b', r(100, 130), 404); coral(place === 'reef' ? '#b98be0' : '#ff9ec0', r(470, 500), 408);
    if (place === 'reef') { coral('#ffd646', 180, 420); coral('#ff9f1c', 420, 422); }
    for (const x of [r(200, 250), r(330, 400)]) oval('#8b8ea6', x, AH - 18, r(20, 32), 14);
    g.strokeStyle = '#eef9ff'; g.lineWidth = 3;
    for (const [x, y, s] of [[r(40, 90), r(60, 120), 12], [r(70, 110), r(150, 190), 7], [r(500, 560), r(50, 100), 9], [r(520, 570), r(170, 230), 14]]) { g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.stroke(); }
  }
}

// The water a floating creature sits in, drawn over the foot of it.
function waterline(g, place, top) {
  const [sea, light] = WATERLINE[place];
  g.fillStyle = sea;
  g.beginPath(); g.moveTo(0, top);
  for (let x = 0; x < VW; x += 60) g.quadraticCurveTo(x + 30, top + (x / 60 % 2 ? 7 : -7), x + 60, top);
  g.lineTo(VW, AH); g.lineTo(0, AH); g.fill();
  g.fillStyle = light;
  for (const [x, y, w] of [[170, 14, 46], [420, 20, 58], [300, 40, 34]]) { g.beginPath(); g.ellipse(x, top + y, w, 3.5, 0, 0, Math.PI * 2); g.fill(); }
}

// Draws the page with no paint on show, keeping the body, or one loose part of it, or both.
// `want` is null for the whole creature, 0 for the body without its loose parts, n for the nth part.
function trace(id, want, joints) {
  const [c, g] = blank(W, H), stack = [];
  let parts = 0;
  const set = () => {
    const part = stack.findLast(s => s.part)?.part ?? 0;
    const keep = stack.some(s => s.name === 'body') && (want === null || want === part);
    g.globalCompositeOperation = keep ? 'source-over' : 'destination-out';
  };
  g.layer = (name, joint) => {
    if (!name) stack.pop();
    else if (name !== 'part') stack.push({ name });
    else {
      stack.push({ name, part: ++parts });
      // The joint is given where the part is drawn, so it follows any turn or mirroring there.
      const [x, y, swing, beats] = joint, at = g.getTransform().transformPoint({ x, y });
      joints?.push({ x: at.x, y: at.y, swing, beats });
    }
    set();
  };
  set();
  sketch(g, id);
  return c;
}

/** The creature alone: what is behind it is never kept, and what is drawn in front of it is taken away. */
export function creatureMask(id) {
  if (!TRACED[id]) return trace(id, null);
  const [c, g] = blank(W, H);
  g.beginPath();
  for (const point of TRACED[id].outline.split(',')) g.lineTo(...point.split(' ').map(n => n * W / 1600));
  g.fill();
  return c;
}

/** The painted creature as a body and the loose parts that lie behind it: tail, wings or a waving arm. */
function creatureLayers(id, shot) {
  const cut = mask => {
    const [c, g] = blank(W, H);
    g.drawImage(shot, 0, 0, W, H);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0);
    return c;
  };
  const whole = cut(creatureMask(id));
  const joints = [];
  if (!TRACED[id]) trace(id, 0, joints);
  if (!joints.length) return { whole, body: whole, parts: [] };
  const body = cut(trace(id, 0));
  const parts = joints.map((joint, i) => {
    const art = cut(trace(id, i + 1)), b = bounds(art, []);
    // The part is carried a little way in under the body, so that turning it never opens a gap.
    const dx = joint.x - (b.x + b.w / 2), dy = joint.y - (b.y + b.h / 2), far = Math.hypot(dx, dy) || 1;
    const [under, ug] = blank(W, H);
    for (let k = 1; k <= 4; k++) ug.drawImage(art, dx / far * 9 * k, dy / far * 9 * k);
    ug.globalCompositeOperation = 'destination-in'; ug.drawImage(body, 0, 0);
    const g = art.getContext('2d');
    g.globalCompositeOperation = 'destination-over'; g.drawImage(under, 0, 0);
    return { ...joint, art };
  });
  return { whole, body, parts };
}

function aliveCard(id, shot, scope) {
  const { kind, seed } = creature(id);
  const moves = kind.moves, name = kind.id;
  const { whole, body, parts } = creatureLayers(id, shot);
  const box = bounds(whole, []);
  const size = Math.min(430 / box.w, 290 / box.h);
  const wide = box.w * size, high = box.h * size;
  const faces = FACES[name] ?? 0, breach = BREACH.has(name), sea = SEA.has(name) && !breach, floats = SURFACE.has(name) || breach, hangs = HANGS.has(name);
  // Swimmers hang in the middle of the water; everything else has its feet on the ground line.
  const foot = sea ? Math.min(AG, (AH + high) / 2) : breach ? 385 : floats ? 360 : AG;
  const places = breach ? OCEAN : sea ? WATERS : floats ? AFLOAT : LAND;
  // A floater glides in; a tree with its sloth only breathes, from the branch down.
  const style = floats && moves === 'float' ? 'swim' : moves;
  const comesOn = style !== 'sway' && style !== 'float' && !(style === 'hop' && !faces);

  const [canvas, g] = blank(VW * 2, AH * 2);
  const card = h('button', { type: 'button', class: 'drive live', 'aria-label': `Watch it ${WORD[moves]} again` }, canvas);
  const root = document.documentElement;
  const baby = () => root.classList.contains('baby');
  let place = Math.max(0, places.indexOf(places.includes(kind.backdrop) ? kind.backdrop : FIRST[moves]));
  let now = HOME, shown = 1, beat = 0;

  const figure = (g, at) => {
    g.save();
    g.translate(VW / 2 + at.x, foot + at.y);
    g.rotate(at.turn);
    if (hangs) g.translate(0, -high);
    g.scale(at.sx * size, at.sy * size);
    g.translate(-(box.x + box.w / 2), -(box.y + (hangs ? 0 : box.h)));
    for (const part of parts) {
      // No beats is one unhurried wave out and back.
      const turn = part.swing * (part.beats ? Math.sin(2 * Math.PI * part.beats * beat) : Math.sin(Math.PI * beat) ** 2);
      g.save(); g.translate(part.x, part.y); g.rotate(turn); g.drawImage(part.art, -part.x, -part.y); g.restore();
    }
    g.drawImage(body, 0, 0);
    g.restore();
  };
  // Fading in, it is drawn whole first, so that its own parts never show through one another.
  let glass;
  const show = (at, seen) => {
    if (seen >= 1) return figure(g, at);
    glass ||= blank(VW * 2, AH * 2);
    const [sheet, sg] = glass;
    sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, sheet.width, sheet.height);
    sg.setTransform(2, 0, 0, 2, 0, 0);
    figure(sg, at);
    g.save(); g.globalAlpha = seen; g.drawImage(sheet, 0, 0, VW, AH); g.restore();
  };

  const paint = (at = now, seen = shown, p = beat) => {
    now = at; shown = seen; beat = p;
    g.setTransform(2, 0, 0, 2, 0, 0);
    world(g, places[place], seed);
    if (!sea && !floats) {
      // A soft patch of shade keeps it on the ground, smaller the higher it goes.
      const small = Math.max(0.3, 1 + at.y / 260);
      g.fillStyle = places[place] === 'desert' ? '#d29c4c' : '#3f9a55';
      g.beginPath(); g.ellipse(VW / 2 + at.x, foot + 4, wide * 0.42 * small, 11 * small, 0, 0, Math.PI * 2); g.fill();
    }
    show(at, seen);
    if (floats) waterline(g, places[place], foot - high * (breach ? 0.22 : 0.12));
  };

  let frame = 0, going = false;
  const run = (time, where, arriving) => {
    going = true;
    let start = 0;
    const step = stamp => {
      start ||= stamp;
      const t = stamp - start, p = Math.min(1, t / time), at = where(p);
      // Lifting out of the page: one that does not come on from the side comes up into its world.
      const k = arriving && !comesOn ? Math.min(1, t / ARRIVE) : 1;
      paint({ ...at, y: at.y + 36 * (1 - k) ** 2 }, k, p);
      if (t < time) frame = requestAnimationFrame(step); else going = false;
    };
    paint(where(0), arriving && !comesOn ? 0 : 1, 0);
    frame = requestAnimationFrame(step);
  };
  // From the branch, or standing on the ground, a tap is answered without leaving.
  const trick = () => run(TRICK, p => stay(hangs ? 'sway' : style, p));

  let keys = 0;
  card.addEventListener('click', e => {
    if (going) return;
    if (calm()) return paint(HOME, 1, 0);
    if (baby() || hangs) return trick();
    const r = canvas.getBoundingClientRect();
    let x, mine;
    if (e.detail === 0) {
      mine = keys++ % 2 === 0;
      x = keys % 4 === 0 ? VW * 0.8 : VW * 0.2;
    } else {
      x = (e.clientX - r.left) * VW / r.width;
      const y = (e.clientY - r.top) * AH / r.height, least = 44 * VW / r.width;
      mine = Math.abs(x - VW / 2) <= Math.max(wide, least) / 2 && Math.abs(y - (foot - high / 2)) <= Math.max(high, least) / 2;
    }
    if (mine) return trick();
    // A wide creature still has somewhere to go, a little past the edge of the card.
    const room = Math.max(60, VW / 2 - wide / 2 - 8);
    const dx = Math.max(-room, Math.min(room, x - VW / 2));
    run(CALL, p => called(dx, p, faces));
  });
  scope.add(() => cancelAnimationFrame(frame));
  if (calm()) paint(HOME, 1, 0); else run(OWN, p => pose(style, p, faces), true);

  const holder = h('div', { class: 'alive' }, card);
  if (!baby() && ['middle', 'big', 'teen'].includes(root.dataset.size)) {
    const where = h('button', { type: 'button', class: 'alive-where', 'aria-label': 'Somewhere else' }, icon('scene'));
    where.addEventListener('click', () => { place = (place + 1) % places.length; paint(); });
    holder.append(where);
  }
  return holder;
}
