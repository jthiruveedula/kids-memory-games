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
const OWN = 4000, CALL = 3000, ARRIVE = 700;
const PLACES = ['sky', 'meadow', 'pond', 'desert', 'woodland'];
const FIRST = { fly: 'sky', hop: 'meadow', swim: 'pond', sway: 'woodland', float: 'pond' };
const WORD = { fly: 'fly', hop: 'hop', swim: 'swim', sway: 'sway', float: 'float' };
const ease = k => k * k * (3 - 2 * k);

/** Where a creature is, as offsets from home, `p` of the way through its own move. It ends at home. */
export function pose(moves, p) {
  if (p >= 1) return { ...HOME };
  const at = { ...HOME };
  if (moves === 'fly') {
    // Swoops in on an arc, three soft bobs, lands.
    const inward = Math.min(1, p / 0.4), bob = Math.min(1, Math.max(0, (p - 0.4) / 0.45)), down = Math.max(0, (p - 0.85) / 0.15);
    at.x = -420 * (1 - inward) ** 2;
    at.y = -50 * (1 - ease(down)) - 30 * Math.sin(Math.PI * inward) - 14 * Math.abs(Math.sin(3 * Math.PI * bob));
    at.turn = 0.14 * (1 - inward);
  } else if (moves === 'hop') {
    const k = Math.min(1, p / 0.9), f = (k * 3) % 1, squash = k < 1 ? Math.max(0, 1 - Math.min(f, 1 - f) / 0.14) : 0;
    at.x = -130 * (1 - k);
    at.y = -44 * Math.abs(Math.sin(3 * Math.PI * k));
    at.sx = 1 + 0.07 * squash; at.sy = 1 - 0.09 * squash;
  } else if (moves === 'swim') {
    at.x = 120 * Math.sin(2 * Math.PI * p);
    at.y = -8 * Math.abs(Math.sin(4 * Math.PI * p));
    at.turn = 0.08 * Math.sin(6 * Math.PI * p);
  } else if (moves === 'sway') {
    at.turn = 4 * Math.PI / 180 * Math.sin(6 * Math.PI * p) * (1 - 0.4 * p);
  } else {
    at.y = -30 * Math.sin(2 * Math.PI * p) ** 2;
    at.turn = 0.07 * Math.sin(2 * Math.PI * p);
  }
  return at;
}

// Out to where the finger was, a short stay, and home again.
function called(dx, p) {
  if (p >= 1) return { ...HOME };
  const out = ease(Math.min(1, p / 0.4)), back = ease(Math.max(0, (p - 0.6) / 0.4));
  return { ...HOME, x: dx * (out - back), turn: Math.sign(dx) * 0.11 * (Math.sin(Math.PI * Math.min(1, p / 0.4)) - Math.sin(Math.PI * Math.max(0, (p - 0.6) / 0.4))) };
}

function world(g, place, seed) {
  const next = seeded(seed), r = (lo, hi) => lo + next() * (hi - lo);
  const fill = (colour, draw) => { g.fillStyle = colour; g.beginPath(); draw(); g.fill(); };
  const box = (colour, x, y, w, high) => fill(colour, () => g.rect(x, y, w, high));
  const oval = (colour, x, y, rx, ry, turn = 0) => fill(colour, () => g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2));
  const sun = () => oval('#ffd646', r(0, 1) < 0.5 ? r(40, 100) : r(500, 560), r(36, 56), 24, 24);
  const cloud = (x, y, s) => { for (const [dx, dy, k] of [[-30, 6, 0.7], [0, -4, 1], [32, 6, 0.75]]) oval('#fdfdf8', x + dx * s, y + dy * s, 30 * s * k, 22 * s * k); };
  const ground = (colour, top) => box(colour, 0, top, VW, VH - top);
  if (place === 'sky') {
    box('#bfe4ff', 0, 0, VW, VH); sun();
    cloud(r(60, 220), r(40, 90), r(0.9, 1.3)); cloud(r(360, 540), r(90, 150), r(0.7, 1.1)); cloud(r(80, 520), r(170, 200), r(0.6, 0.9));
    for (let x = r(-40, 0); x < VW + 80; x += 150) oval('#c4e6a2', x, VH + 8, 110, r(26, 40));
  } else if (place === 'meadow') {
    box('#d9efff', 0, 0, VW, VH); sun(); cloud(r(150, 450), r(40, 70), 0.9);
    for (let x = r(-60, 0); x < VW + 120; x += 240) oval('#c4e6a2', x, GROUND - 20, 170, r(60, 100));
    ground('#5fbc68', GROUND - 20);
    for (let i = 0; i < 9; i++) oval(['#fdfdf8', '#ffd646', '#ff9ec0'][i % 3], i * 68 + r(8, 50), r(GROUND, VH - 8), 6, 6);
  } else if (place === 'pond') {
    box('#d9efff', 0, 0, VW, VH); sun();
    oval('#a6da78', r(80, 200), 118, 190, r(34, 56)); oval('#c4e6a2', r(400, 520), 118, 200, r(30, 50));
    ground('#7cc8ee', 112);
    for (let i = 0; i < 7; i++) oval('#a9def7', r(20, 580), 130 + i * 18, r(22, 48), 4);
    for (const x of [r(30, 90), r(510, 570)]) { oval('#5fbc68', x, r(226, 246), 34, 10); oval('#ff9ec0', x + 8, 226, 9, 7); }
  } else if (place === 'desert') {
    box('#ffeeda', 0, 0, VW, VH); sun();
    oval('#f6d79a', r(100, 220), GROUND, 260, r(70, 110)); oval('#efc77c', r(400, 520), GROUND, 250, r(50, 84));
    ground('#e9b866', GROUND - 18);
    for (const x of [r(36, 90), r(505, 560)]) {
      box('#4f9e58', x - 9, GROUND - 92, 18, 92); oval('#4f9e58', x, GROUND - 92, 9, 9);
      box('#4f9e58', x - 26, GROUND - 58, 26, 10); box('#4f9e58', x - 30, GROUND - 76, 10, 24);
      box('#4f9e58', x, GROUND - 46, 26, 10); box('#4f9e58', x + 20, GROUND - 68, 10, 28);
    }
  } else {
    box('#d9efff', 0, 0, VW, VH);
    for (let x = r(-20, 20); x < VW + 40; x += r(62, 90)) oval('#c4e6a2', x, r(130, 160), 46, r(58, 80));
    for (const x of [r(30, 80), r(520, 575)]) { box('#8a5a36', x - 10, 120, 20, GROUND - 120); oval('#3f9a55', x, r(92, 112), 50, 58); }
    ground('#5fbc68', GROUND - 18);
    for (let i = 0; i < 6; i++) oval('#a6da78', i * 104 + r(10, 70), r(GROUND, VH - 8), 16, 6);
  }
}

// The creature alone: what is behind it is never kept, and what is drawn in front of it is taken away.
export function creatureMask(id) {
  const [c, g] = blank(W, H), stack = [];
  g.layer = name => {
    if (name) stack.push(name); else stack.pop();
    g.globalCompositeOperation = stack.includes('body') ? 'source-over' : 'destination-out';
  };
  if (TRACED[id]) {
    g.beginPath();
    for (const point of TRACED[id].outline.split(',')) g.lineTo(...point.split(' ').map(n => n * W / 1600));
    g.fill();
    return c;
  }
  g.globalCompositeOperation = 'destination-out';
  sketch(g, id);
  return c;
}

function aliveCard(id, shot, scope) {
  const { kind, seed } = creature(id);
  const moves = kind.moves;
  const [still, sg] = blank(W, H);
  sg.drawImage(shot, 0, 0, W, H);
  sg.globalCompositeOperation = 'destination-in'; sg.drawImage(creatureMask(id), 0, 0);
  const box = bounds(still, []);
  const size = Math.min(260 / box.w, 180 / box.h);
  const wide = box.w * size, high = box.h * size;
  // A tall creature has less room above it, so it rises less.
  const lift = Math.min(1, (GROUND - high - 4) / 70);

  const [canvas, g] = blank(VW * 2, VH * 2);
  const card = h('button', { type: 'button', class: 'drive', 'aria-label': `Watch it ${WORD[moves]} again` }, canvas);
  const root = document.documentElement;
  const baby = () => root.classList.contains('baby');
  let place = PLACES.indexOf(PLACES.includes(kind.backdrop) ? kind.backdrop : FIRST[moves]);
  let now = HOME, shown = 1;

  const paint = (at = now, seen = shown) => {
    now = at; shown = seen;
    g.setTransform(2, 0, 0, 2, 0, 0);
    world(g, PLACES[place], seed);
    g.globalAlpha = seen;
    g.translate(VW / 2 + at.x, GROUND + (at.y < 0 ? at.y * lift : at.y));
    g.rotate(at.turn);
    g.scale(at.sx * size, at.sy * size);
    g.drawImage(still, -(box.x + box.w / 2), -(box.y + box.h));
    g.globalAlpha = 1;
  };

  let frame = 0, going = false;
  const run = (time, where, arriving) => {
    going = true;
    let start = 0;
    const step = stamp => {
      start ||= stamp;
      const t = stamp - start, at = where(Math.min(1, t / time));
      // Lifting out of the page: it comes up into its world as it appears.
      const k = arriving ? Math.min(1, t / ARRIVE) : 1;
      paint({ ...at, y: at.y + 36 * (1 - k) ** 2 }, k);
      if (t < time) frame = requestAnimationFrame(step); else going = false;
    };
    paint(where(0), arriving ? 0 : 1);
    frame = requestAnimationFrame(step);
  };
  const own = arriving => run(OWN, p => pose(moves, p), arriving);

  let keys = 0;
  card.addEventListener('click', e => {
    if (going) return;
    if (calm()) return paint(now.turn ? HOME : { ...HOME, turn: 5 * Math.PI / 180 }, 1);
    if (baby()) return own();
    const r = canvas.getBoundingClientRect();
    let x, mine;
    if (e.detail === 0) {
      mine = keys++ % 2 === 0;
      x = keys % 4 === 0 ? VW * 0.8 : VW * 0.2;
    } else {
      x = (e.clientX - r.left) * VW / r.width;
      const y = (e.clientY - r.top) * VH / r.height, least = 44 * VW / r.width;
      mine = Math.abs(x - VW / 2) <= Math.max(wide, least) / 2 && Math.abs(y - (GROUND - high / 2)) <= Math.max(high, least) / 2;
    }
    if (mine) return own();
    const room = Math.max(0, VW / 2 - wide / 2 - 8);
    const dx = Math.max(-room, Math.min(room, x - VW / 2));
    run(CALL, p => called(dx, p));
  });
  scope.add(() => cancelAnimationFrame(frame));
  if (calm()) paint(HOME, 1); else own(true);

  const holder = h('div', { class: 'alive' }, card);
  if (!baby() && ['middle', 'big', 'teen'].includes(root.dataset.size)) {
    const where = h('button', { type: 'button', class: 'alive-where', 'aria-label': 'Somewhere else' }, icon('pages'));
    where.addEventListener('click', () => { place = (place + 1) % PLACES.length; paint(); });
    holder.append(where);
  }
  return holder;
}
