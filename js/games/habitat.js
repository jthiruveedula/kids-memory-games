// Skill: working out who would like to live where, by putting things beside each other.
// Core loop: choose a thing, tap a spot, tap the moon and see who moves in.
// The tick comes when everyone is home with every wish met. Older children have one of each thing.
// Nothing wilts, runs out or waits on a clock; a lifted thing only sends its friend to wait on the ledge.
import { h, button, pic, draw, nudge } from '../engine/dom.js';
import { int, one, shuffle, sample } from '../engine/random.js';
import { art as frame } from '../pals.js';
import { place } from '../art.js';
import { scene as strip } from '../goal.js';
import { newCreature, creatureName, creatureArt, creatureSvg } from '../creature.js';
import { wiggle, count } from './basket.js';
import { thump } from './drop.js';

export const WORLDS = ['forest', 'desert', 'moon', 'burrow', 'roof'];
export const THINGS = ['water', 'plant', 'rock', 'lamp', 'log', 'snack'];
const A = { water: 'water', plant: 'a plant', rock: 'a rock', lamp: 'a lamp', log: 'a log', snack: 'a snack' };
// Pairs of neighbouring plots that never share a plot, so every friend can have one to itself.
const PAIRS = { 3: [[0, 1], [2, 5], [3, 4], [6, 7]], 4: [[0, 1], [2, 3], [4, 5], [6, 7], [8, 9]] };
const AT_ONCE = 3;

// ---- Rules (pure) ----
const shapeOf = level => (level === 0 ? { cols: 3, plots: 3 } : level < 4 ? { cols: 3, plots: 6 }
  : level < 7 ? { cols: 3, plots: 9 } : { cols: 4, plots: 12 });
const friendCount = level => (level < 4 ? level + 1 : level < 7 ? level - 2 : [3, 3, 4, 4][level - 7]);
const awayCount = level => (level < 7 ? 0 : [1, 2, 2, 2][level - 7]);
// From level 7: how many friends have a second wish, kept apart or two neighbours.
const doubleCount = level => (level < 7 ? 0 : [1, 3, 3, 4][level - 7]);
// The youngest and the oldest have one of each thing.
export const single = level => level === 0 || level >= 7;

// Up, down, left and right. Edges do not wrap.
function beside(plot, cols, plots) {
  const x = plot % cols;
  return [x > 0 ? plot - 1 : -1, x < cols - 1 ? plot + 1 : -1, plot - cols, plot + cols].filter(p => p >= 0 && p < plots);
}
// The whole like: the thing itself, what should be next door and what should not.
export function meets(plan, cols, plot, { thing, near, near2, away }) {
  if (plan[plot] !== thing) return false;
  const around = beside(plot, cols, plan.length).map(p => plan[p]);
  return (!near || around.includes(near)) && (!near2 || around.includes(near2)) && (!away || !around.includes(away));
}
// Every friend at home with every wish met.
export const finished = (board, cols, friends, homes) => friends.every((f, i) => homes[i] != null && meets(board, cols, homes[i], f.likes[0]));
// Who lives where. A friend keeps its home while its thing is still there; the others get one plot each,
// first as many moving in as can, then as many wishes met as can be. When `loose`, the thing alone is
// enough to move in and near or away is only a wish.
export function settle(board, cols, friends, homes = [], loose = false) {
  const taken = new Set();
  const now = friends.map((f, i) => {
    const at = homes?.[i];
    if (at == null || taken.has(at) || board[at] !== f.likes[0].thing) return null;
    taken.add(at);
    return at;
  });
  const options = friends.map((f, i) => (now[i] !== null ? [] : board.map((_, p) => p)
    .filter(p => !taken.has(p) && (loose ? board[p] === f.likes[0].thing : meets(board, cols, p, f.likes[0])))));
  let best = [...now], score = -1;
  const pick = [...now];
  (function seek(i, total) {
    if (i === friends.length) {
      if (total > score) { score = total; best = [...pick]; }
      return;
    }
    for (const p of options[i]) {
      if (taken.has(p)) continue;
      taken.add(p);
      pick[i] = p;
      seek(i + 1, total + 100 + (meets(board, cols, p, friends[i].likes[0]) ? 1 : 0));
      taken.delete(p);
      pick[i] = null;
    }
    seek(i + 1, total);
  })(0, 0);
  return best;
}

// ---- Help (pure) ----
// One of each: where every wished-for thing could stand, moving as few placed things as possible.
function arrange(board, cols, friends) {
  const likes = friends.map(f => f.likes[0]);
  const things = [...new Set(likes.flatMap(l => [l.thing, l.near, l.near2, l.away]).filter(Boolean))];
  const next = board.map((_, p) => beside(p, cols, board.length));
  const spot = {};
  let best = null, cost = Infinity;
  const fits = () => likes.every(({ thing, near, near2, away }) => {
    const own = spot[thing];
    if (own === undefined) return true;
    return [near, near2].every(t => !t || spot[t] === undefined || next[own].includes(spot[t]))
      && (!away || spot[away] === undefined || !next[own].includes(spot[away]));
  });
  const used = new Set();
  (function seek(i, moved) {
    if (moved >= cost) return;
    if (i === things.length) {
      cost = moved;
      best = { ...spot };
      return;
    }
    const at = board.indexOf(things[i]);
    const order = at < 0 ? board.map((_, p) => p) : [at, ...board.map((_, p) => p).filter(p => p !== at)];
    for (const p of order) {
      if (used.has(p)) continue;
      spot[things[i]] = p;
      used.add(p);
      if (fits()) seek(i + 1, moved + (at >= 0 && p !== at ? 1 : 0));
      used.delete(p);
      delete spot[things[i]];
    }
  })(0, 0);
  const map = board.map(() => null);
  for (const [thing, p] of Object.entries(best ?? {})) map[p] = thing;
  return map;
}
// Any number of each: a plot and its neighbour for every friend still waiting, with the least lifting
// and placing. Plots that a contented friend relies on are left alone when there is room to do so.
function extend(board, cols, friends, homes, keep) {
  const map = board.map(() => null);
  const waiting = [];
  friends.forEach((f, i) => {
    const { thing, near } = f.likes[0];
    const at = homes[i];
    if (keep && at != null && meets(board, cols, at, f.likes[0])) {
      map[at] = thing;
      if (near) map[beside(at, cols, board.length).find(p => board[p] === near)] = near;
    } else waiting.push(i);
  });
  const price = (p, thing) => (board[p] === thing ? 0 : board[p] ? 2 : 1);
  const homesUsed = new Set(map.map((t, p) => (friends.some((f, i) => homes[i] === p && f.likes[0].thing === t) ? p : -1)));
  let best = null, cost = Infinity;
  (function seek(k, total) {
    if (total >= cost) return;
    if (k === waiting.length) {
      cost = total;
      best = [...map];
      return;
    }
    const { thing, near } = friends[waiting[k]].likes[0];
    const at = homes[waiting[k]];
    for (let own = 0; own < map.length; own++) {
      if ((at != null && own !== at) || homesUsed.has(own) || (map[own] && map[own] !== thing)) continue;
      const was = map[own], first = was ? 0 : price(own, thing);
      map[own] = thing;
      homesUsed.add(own);
      if (!near) seek(k + 1, total + first);
      else {
        for (const p of beside(own, cols, map.length)) {
          if (map[p] && map[p] !== near) continue;
          const before = map[p];
          map[p] = near;
          seek(k + 1, total + first + (before ? 0 : price(p, near)));
          map[p] = before;
        }
      }
      homesUsed.delete(own);
      map[own] = was;
    }
  })(0, 0);
  return best;
}
// The next move that helps: 'done', 'moon' (someone can move in), 'lift' or 'place'.
export function advise(board, cols, friends, homes, level) {
  if (finished(board, cols, friends, homes)) return { move: 'done' };
  if (level && settle(board, cols, friends, homes, level >= 7).some((p, i) => p !== null && homes[i] == null)) return { move: 'moon' };
  const map = level >= 7 ? arrange(board, cols, friends)
    : extend(board, cols, friends, homes, true) ?? extend(board, cols, friends, homes, false);
  const wrong = board.findIndex((t, p) => t && (map[p] ? map[p] !== t : single(level) && map.includes(t)));
  if (wrong >= 0) return { move: 'lift', plot: wrong, thing: board[wrong] };
  const plot = map.findIndex((t, p) => t && !board[p]);
  return { move: 'place', plot, thing: map[plot] };
}

// ---- Drawing (pure) ----
const INK = 'stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
const THING_ART = {
  water: `<path class="f-sea s-ink" d="M10 74C10 60 30 54 52 56C78 56 92 64 90 76C88 90 68 92 46 90C24 90 10 86 10 74Z" ${INK}/>`
    + '<path class="s-foam" d="M26 72q9-7 18 0t18 0M42 82q7-5 14 0t14 0" fill="none" stroke-width="4" stroke-linecap="round"/>',
  plant: `<path class="s-moss" d="M50 90V34" fill="none" stroke-width="6" stroke-linecap="round"/>`
    + `<path class="f-leaf s-ink" d="M50 72C30 76 16 64 14 48C34 46 48 56 50 72ZM50 58C70 62 84 50 86 32C66 30 52 42 50 58ZM50 38C38 30 40 16 50 8C60 16 62 30 50 38Z" ${INK}/>`
    + `<path class="f-wood s-ink" d="M32 84H68L62 94H38Z" ${INK}/>`,
  rock: `<path class="f-stone s-ink" d="M10 90C8 70 22 52 40 50C48 36 74 38 80 56C92 62 94 80 90 90Z" ${INK}/>`
    + '<path class="s-foam" d="M24 74q4-13 16-16M58 50q9-1 13 7" fill="none" stroke-width="4" stroke-linecap="round"/>',
  lamp: `<path class="f-wood s-ink" d="M45 40h10v48H45Z" ${INK}/><path class="f-wood s-ink" d="M32 86h36v8H32Z" ${INK}/>`
    + `<path class="f-sun s-ink" d="M30 44L37 14Q50 6 63 14L70 44Z" ${INK}/><circle class="f-foam" cx="50" cy="30" r="7"/>`,
  log: `<path class="f-wood s-ink" d="M24 56H74C92 56 92 90 74 90H24Z" ${INK}/><ellipse class="f-sand s-ink" cx="24" cy="73" rx="13" ry="17" ${INK}/>`
    + '<ellipse class="s-wood" cx="24" cy="73" rx="5" ry="8" fill="none" stroke-width="3"/><path class="s-ink" d="M50 66h22M44 80h18" fill="none" stroke-width="3" stroke-linecap="round"/>',
  snack: `<circle class="f-red s-ink" cx="36" cy="56" r="14" ${INK}/><circle class="f-red s-ink" cx="64" cy="56" r="14" ${INK}/><circle class="f-amber s-ink" cx="50" cy="42" r="15" ${INK}/>`
    + '<path class="s-moss" d="M50 28q2-12 14-14" fill="none" stroke-width="4" stroke-linecap="round"/>'
    + `<path class="f-sand s-ink" d="M12 62H88C86 82 70 92 50 92S14 82 12 62Z" ${INK}/>`,
};
export const thingSvg = name => frame(THING_ART[name], 100, 100);
// A wish as two plots side by side; "not next door" sets them apart with a little fence between.
const PLOT = (x, w = 94) => `<rect class="f-foam s-ink" x="${x}" y="4" width="${w}" height="92" rx="18" stroke-width="5"/>`;
const FENCE = '<path class="f-wood s-ink" d="M89 24l5-9l5 9v66H89ZM101 24l5-9l5 9v66H101ZM84 38h32v10H84ZM84 64h32v10H84Z" stroke-width="3" stroke-linejoin="round"/>';
const pairArt = (thing, other, not) => (not
  ? PLOT(3, 74) + PLOT(123, 74) + at(THING_ART[thing], 7, 17, 0.66) + at(THING_ART[other], 127, 17, 0.66) + FENCE
  : PLOT(4) + PLOT(102) + at(THING_ART[thing], 9, 8, 0.84) + at(THING_ART[other], 107, 8, 0.84));
export const pairSvg = (thing, other, not = false) => frame(pairArt(thing, other, not), 200, 100);
// The wishes a like holds, each as [other thing, kept apart].
const wishList = ({ near, near2, away }) => [[near, false], [near2, false], [away, true]].filter(([t]) => t);
const unknownSvg = () => frame('<path class="f-stone s-ink" d="M24 36L20 8L42 22Q50 20 58 22L80 8L76 36Q84 46 84 60C84 82 70 92 50 92S16 82 16 60Q16 46 24 36Z" stroke-width="4" stroke-linejoin="round"/>'
  + '<path class="s-foam" d="M40 50q2-11 12-10t8 11q-1 6-10 10v6M50 78h.1" fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>', 100, 100);

const HILLS = '<path class="f-moss" d="M-1200 130H-200Q-40 70 90 120T330 100T600 120H1600V300H-1200Z" opacity=".55"/>';
const tree = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-5" y="0" width="10" height="34" class="f-wood"/><path class="f-moss" d="M0-52L30 6H-30Z"/></g>`;
const DAY = {
  forest: '<rect x="-1200" y="-200" width="2800" height="1200" class="f-sky"/>' + HILLS + tree(36, 92, 1) + tree(84, 100, 0.7) + tree(352, 90, 1.1)
    + '<path class="f-leaf" d="M-1200 140H-200Q80 118 220 138T600 132H1600V1000H-1200Z" opacity=".75"/>',
  desert: '<rect x="-1200" y="-200" width="2800" height="1200" class="f-sky"/><circle cx="330" cy="48" r="26" class="f-sun"/>'
    + '<path class="f-sand" d="M-1200 82H-200Q-20 58 130 84Q260 62 600 86H1600V1000H-1200Z"/>'
    + '<g transform="translate(70 -2) scale(.6)"><path class="s-moss" d="M52 140V70M52 112H34V90M52 100H70V82" fill="none" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></g>',
  // Lunar day: a pale sky and bright ground, so evening is a real change.
  moon: '<rect x="-1200" y="-200" width="2800" height="1200" class="f-sky"/><circle cx="328" cy="52" r="24" class="f-sea"/><path class="f-leaf" d="M312 42q14-10 22 4t-12 12z"/>'
    + '<circle cx="62" cy="46" r="20" class="f-sun"/>'
    + '<path class="f-stone" d="M-1200 134H-200Q100 108 220 132T600 124H1600V1000H-1200Z"/><ellipse cx="60" cy="150" rx="28" ry="7" class="f-foam" opacity=".6"/><ellipse cx="330" cy="156" rx="36" ry="8" class="f-foam" opacity=".6"/>',
  burrow: '<rect x="-1200" y="-200" width="2800" height="1200" class="f-wood"/><path class="f-sky" d="M-1200 -200H1600V42H600Q300 70 200 48T-200 60H-1200Z"/>'
    + '<path class="f-leaf" d="M-1200 60H-200Q0 34 200 48T600 42H1600V64H600Q380 84 200 68T-200 80H-1200Z"/>'
    + '<path class="f-sand" d="M-1200 130H-200Q80 100 200 126T600 116H1600V1000H-1200Z" opacity=".8"/>'
    + '<path class="s-sand" d="M70 76q-6 22 8 34t2 28M330 72q10 20-4 30t0 22" fill="none" stroke-width="5" stroke-linecap="round"/>',
  roof: '<rect x="-1200" y="-200" width="2800" height="1200" class="f-sky"/><ellipse cx="90" cy="50" rx="34" ry="13" class="f-foam"/>'
    + '<path class="f-stone" d="M8 130V84H66V130ZM300 130V70H352V130Z"/><path class="f-wood" d="M4 84L37 58L70 84ZM318 70V42H336V70Z"/>'
    + '<path class="f-sand" d="M-1200 128H1600V1000H-1200Z"/><path class="s-wood" d="M-1200 128H1600" fill="none" stroke-width="10"/>'
    + '<path class="s-wood" d="M-1200 170H1600M-1200 214H1600M-1200 258H1600" fill="none" stroke-width="3" opacity=".45"/>',
};
const NIGHT = '<rect x="-1200" y="-200" width="2800" height="326" class="f-navy"/><rect x="-1200" y="120" width="2800" height="880" class="f-navy"/><path class="f-sea" d="M-1200 134H-200Q60 104 200 128T600 120H1600V1000H-1200Z" opacity=".45"/>'
  + '<path class="f-sun" d="M66 20a26 26 0 1 0 22 40a21 21 0 0 1-22-40Z"/>'
  + '<path class="s-foam" d="M136 30h.1M190 62h.1M236 24h.1M284 70h.1M344 34h.1M28 92h.1M376 88h.1M160 98h.1" fill="none" stroke-width="5" stroke-linecap="round"/>';
const backdrop = (inner, cls) => `<svg class="art ${cls}" viewBox="0 0 400 300" preserveAspectRatio="xMidYMin meet" aria-hidden="true" focusable="false">${inner}</svg>`;

const at = (markup, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${markup}</g>`;
const PALS = [{ v: 1, body: 0, eyes: 0, top: 2, legs: 1, colour: 4, accent: 5 }, { v: 1, body: 2, eyes: 1, top: 1, legs: 0, colour: 1, accent: 3, pattern: 1 }];

// ---- Puzzles ----
// One of each, standing together in a block of six; every wish is read off that block, so it can be met.
function wishes(level, rng, plan, cols, likes) {
  const [w, h] = one(rng, [[3, 2], [2, 3]]);
  const left = int(rng, 0, cols - w), top = int(rng, 0, plan.length / cols - h);
  shuffle(rng, THINGS).forEach((thing, k) => { plan[(top + Math.floor(k / w)) * cols + left + (k % w)] = thing; });
  const doubles = shuffle(rng, likes.map((_, i) => i)).slice(0, doubleCount(level));
  likes.forEach((like, i) => {
    const around = shuffle(rng, beside(plan.indexOf(like.thing), cols, plan.length).map(p => plan[p]).filter(Boolean));
    like.near = around[0];
    const k = doubles.indexOf(i);
    if (k < 0) return;
    if (k < awayCount(level)) like.away = one(rng, THINGS.filter(t => t !== like.thing && !around.includes(t)));
    else like.near2 = around[1];
  });
}

function home(level, rng) {
  const { cols, plots } = shapeOf(level);
  const plan = Array(plots).fill(null);
  const things = level ? [...THINGS] : sample(rng, THINGS, int(rng, 2, 3));
  const liked = level ? sample(rng, THINGS, friendCount(level)) : things;
  const likes = liked.map(thing => ({ thing }));
  if (level >= 7) wishes(level, rng, plan, cols, likes);
  else if (level < 4) {
    const spots = shuffle(rng, plan.map((_, p) => p));
    likes.forEach((like, i) => { plan[spots[i]] = like.thing; });
  } else {
    const pairs = shuffle(rng, PAIRS[cols]).map(pair => (rng() < 0.5 ? [...pair].reverse() : pair));
    likes.forEach((like, i) => {
      const [own, next] = pairs[i];
      plan[own] = like.thing;
      like.near = one(rng, THINGS.filter(t => t !== like.thing));
      plan[next] = like.near;
    });
  }
  const names = new Set();
  const friends = likes.map(like => {
    let creature = newCreature(rng);
    for (let n = 0; n < 8 && names.has(creatureName(creature)); n++) creature = newCreature(rng);
    names.add(creatureName(creature));
    return { creature, likes: [like] };
  });
  return { world: one(rng, WORLDS), cols, plots, things, friends, plan };
}

function check({ world, cols, plots, things, friends, plan }, level) {
  const bad = why => { throw new Error(`habitat: ${why}`); };
  const size = shapeOf(level);
  if (!WORLDS.includes(world)) bad('unknown world');
  if (cols !== size.cols || plots !== size.plots) bad('wrong grid');
  if (!Array.isArray(things) || things.some(t => !THINGS.includes(t)) || new Set(things).size !== things.length) bad('bad tray');
  if (level ? things.length !== THINGS.length : things.length < 2 || things.length > 3) bad('wrong number of things');
  if (!Array.isArray(plan) || plan.length !== plots || plan.some(t => t !== null && !things.includes(t))) bad('broken plan');
  if (!Array.isArray(friends) || friends.length !== (level ? friendCount(level) : things.length)) bad('wrong number of friends');
  for (const f of friends) {
    if (!f?.creature || typeof f.creature !== 'object' || f.likes?.length !== 1) bad('bad friend');
    const { thing, near, near2, away } = f.likes[0];
    if ([thing, near, near2, away].some((t, k) => (k === 0 || t !== undefined) && !things.includes(t))) bad('like of a thing that is not there');
    if ((near !== undefined) !== (level >= 4) || (level < 7 && (near2 ?? away) !== undefined)
      || (near2 !== undefined && (away !== undefined || near2 === near))) bad('wrong kind of like');
  }
  if (friends.filter(f => wishList(f.likes[0]).length === 2).length !== doubleCount(level)) bad('wrong number of double wishes');
  if (single(level) && plan.filter(Boolean).length !== new Set(plan.filter(Boolean)).size) bad('a thing is out twice');
  if (new Set(friends.map(f => f.likes[0].thing)).size !== friends.length) bad('two friends like the same thing');
  if (friends.filter(f => f.likes[0].away).length !== awayCount(level)) bad('wrong number of away wishes');
  if (!finished(plan, cols, friends, settle(plan, cols, friends))) bad('the plan does not house every friend');
  return true;
}

export default {
  id: 'habitat',
  title: 'Little Worlds',
  place: 'Little Worlds',
  skill: 'Build a home and see who moves in. Older children plan what goes next to what, and what stays apart.',
  tip: 'Outdoors, lift a stone or look under a log together, then put it back and talk about who likes it there.',
  free: true,
  top: 10,
  family: 'wild',
  close: 'What a home!',
  ask: 'Who would you like to live next to?',

  make: home,
  verify: check,

  art: () => frame(DAY.forest.replaceAll('-200 140Q80 118 220 138T600 132', '-200 170Q80 150 220 168T600 162')
    + at(THING_ART.water, 40, 172, 1.3) + at(creatureArt(PALS[0]), 150, 108, 1.7) + at(THING_ART.plant, 280, 170, 1), 400, 300),
  scene: () => frame(NIGHT + '<path class="f-moss" d="M-200 210Q120 180 260 208T600 200V500H-200Z"/>'
    + at(THING_ART.lamp, 30, 120, 1.4) + at(creatureArt(PALS[0]), 120, 136, 1.4) + at(creatureArt(PALS[1], { mood: 'proud' }), 240, 150, 1.25)
    + at(THING_ART.log, 290, 190, 0.9) + place('star', 220, 110, 0.6), 400, 300),

  mount(ctx, { world, cols, plots, things, friends }) {
    const { scope, audio, level } = ctx;
    const loose = level >= 7, rows = plots / cols, scarce = single(level);
    const names = friends.map(f => creatureName(f.creature));
    const board = Array(plots).fill(null);
    let homes = friends.map(() => null);
    const found = new Set(), ledge = new Set(), grown = new Set();
    const stage = friends.map(() => (loose ? 0 : 1));
    const mood = friends.map(() => 'happy');
    let chosen = null, lifting = false, night = false, evenings = 0, over = false;
    let arrivals = [], faces = 0;

    const lives = i => homes[i] !== null;
    const met = i => lives(i) && meets(board, cols, homes[i], friends[i].likes[0]);
    const living = p => friends.findIndex((_, i) => homes[i] === p);
    const wishWords = ({ near, near2, away }) => (near ? ` next to ${A[near]}${near2 ? ` and ${A[near2]}` : ''}` : '')
      + (away ? `, not near ${A[away]}` : '');
    // How one wish looks now: met, unmet, or nothing to say yet.
    const wishState = (i, other, not) => {
      const own = loose ? board.indexOf(friends[i].likes[0].thing) : homes[i] ?? -1;
      if (own < 0) return '';
      const there = beside(own, cols, plots).some(p => board[p] === other);
      if (not) return there ? 'unmet' : board.includes(other) ? 'yes' : '';
      return there ? 'yes' : 'unmet';
    };
    const spotName = p => `Row ${Math.floor(p / cols) + 1}, spot ${(p % cols) + 1}`;

    const spots = Array.from({ length: plots }, (_, p) => button(scope, { class: 'plot' }, () => tapPlot(p), h('span', { class: 'spot' })));
    // The strip is the friend book: one card for each friend.
    const cards = level ? friends.map((_, i) => button(scope, { class: 'card' }, () => tapCard(i),
      h('span', { class: 'face-of' }), h('span', { class: 'wants' }), h('span', { class: 'starry' }, pic('star')))) : [];
    const picks = things.map(name => button(scope, { class: 'pick thing', 'aria-label': name, 'aria-pressed': 'false' }, el => choose(name, el), draw(thingSvg(name))));
    const lift = level ? button(scope, { class: 'pick lift', 'aria-label': 'Pick up', 'aria-pressed': 'false' }, tapLift, pic('undo')) : null;
    const sun = level ? button(scope, { class: 'pick sky', 'aria-label': 'Make it evening' }, tapSky, pic('moon')) : null;
    const done = button(scope, { class: 'pick done unseen', 'aria-label': 'All done' }, () => {
      if (over) return;
      over = true;
      ctx.guide(null);
      ctx.win(done);
    }, pic('check'));
    const shelf = level ? h('div', { class: 'ledge', role: 'img' }) : null;
    const guest = ctx.creature && level ? h('div', { class: 'guest', 'aria-hidden': 'true' }, draw(creatureSvg(ctx.creature, { mood: 'surprised' }))) : null;
    const grid = h('div', { class: 'plots', role: 'group', 'aria-label': 'Home', style: { '--cols': cols, '--rows': rows } }, spots);
    const land = h('div', { class: `land w-${world}${rows > 2 ? ' deep' : ''}`, style: { '--cols': cols } }, draw(backdrop(DAY[world], 'day'), 'back'), draw(backdrop(NIGHT, 'night'), 'back dusk'),
      shelf, grid, guest);
    const root = h('div', { class: `g g-habitat${level ? '' : ' first-home'}${ctx.baby ? ' little' : ''}${level >= 4 ? ' wishful' : ''}${loose ? ' wide-cards' : ''}` },
      level ? h('div', { class: 'strip' }, cards) : null, land,
      h('div', { class: 'tray' }, picks, lift, sun), h('div', { class: 'exit' }, done));
    ctx.stage.append(root);
    paint();

    const opening = loose ? 'One of each thing. Make every card come true.'
      : level >= 4 ? 'Put side by side what each card shows.' : 'Pick a thing. Then tap a spot.';
    ctx.tell(opening);
    // From level 7 the cards are the goal, and the room is better spent on them.
    if (!loose) {
      const { thing, near } = friends[0].likes[0];
      ctx.goal?.(['paw', near ? strip(200, pairArt(thing, near)) : strip(100, THING_ART[things[0]]), ...(level ? ['moon'] : [])]);
    }
    wait();

    // ---- Drawing the state ----
    function fill(el, key, make) {
      if (el.dataset.key === key) return;
      el.dataset.key = key;
      el.replaceChildren(...make().filter(Boolean));
    }
    function paint() {
      spots.forEach((el, p) => {
        const thing = board[p], i = living(p);
        const order = arrivals.indexOf(i);
        const key = `${thing}.${i}.${i < 0 ? '' : `${mood[i]}.${stage[i]}`}.${night}.${order}`;
        el.setAttribute('aria-label', `${spotName(p)}, ${!thing ? 'empty' : i < 0 ? thing : `${names[i]} on ${thing}`}`);
        el.classList.toggle('full', Boolean(thing));
        el.classList.toggle('home', i >= 0);
        fill(el.firstChild, key, () => {
          if (!thing) return [];
          const item = draw(thingSvg(thing), 'item');
          if (i < 0) return [item];
          const pal = draw(creatureSvg(friends[i].creature, { mood: mood[i], stage: stage[i] }), 'pal');
          // What drew a newcomer, shown until morning.
          const why = order >= 0 && night ? draw(thingSvg(thing), 'why') : null;
          if (order >= 0) {
            for (const part of [pal, why]) part?.style.setProperty('--n', order);
            pal.classList.add('arrive');
            why?.classList.add('show');
            const left = p % cols < cols / 2;
            pal.style.setProperty('--from', `${left ? -(el.offsetLeft + el.offsetWidth) : el.parentElement.offsetWidth - el.offsetLeft}px`);
          }
          return [item, pal, why];
        });
      });
      cards.forEach((el, i) => {
        const like = friends[i].likes[0], seen = found.has(i), told = seen || level >= 4;
        const list = wishList(like), states = list.map(([other, not]) => wishState(i, other, not));
        el.classList.toggle('found', seen);
        el.classList.toggle('met', level >= 4 ? met(i) : lives(i));
        el.classList.toggle('two', list.length > 1);
        el.setAttribute('aria-label', !told ? 'A friend not found yet'
          : `${seen ? `${names[i]}. ` : ''}Wants ${A[like.thing]}${wishWords(like)}${seen ? ', found' : ''}${met(i) && level >= 4 ? ', wish met' : states.includes('unmet') ? ', wish not met' : ''}`);
        fill(el.children[0], seen ? `${stage[i]}` : 'no', () => [draw(seen ? creatureSvg(friends[i].creature, { stage: 2 }) : unknownSvg())]);
        fill(el.children[1], `${told}.${states}`, () => (!told ? [] : list.length
          ? list.map(([other, not], k) => draw(pairSvg(like.thing, other, not), `wish ${states[k]}`))
          : [draw(thingSvg(like.thing), 'alone')]));
      });
      done.classList.toggle('unseen', !finished(board, cols, friends, homes));
      picks.forEach((el, k) => {
        el.setAttribute('aria-pressed', `${chosen === things[k]}`);
        // With one of each, a thing already out is shown as gone.
        if (scarce) el.setAttribute('aria-disabled', `${board.includes(things[k])}`);
      });
      lift?.setAttribute('aria-pressed', `${lifting}`);
      if (sun) {
        fill(sun, night ? 'sun' : 'moon', () => [pic(night ? 'sun' : 'moon')]);
        sun.setAttribute('aria-label', night ? 'Make it day' : 'Make it evening');
      }
      if (shelf) {
        const waiting = [...ledge];
        shelf.setAttribute('aria-label', waiting.length ? `Waiting on the ledge: ${waiting.map(i => names[i]).join(', ')}` : 'The ledge is empty');
        fill(shelf, waiting.map(i => `${i}.${stage[i]}`).join(), () => waiting.map(i => draw(creatureSvg(friends[i].creature, { stage: stage[i] }), 'waiting')));
      }
      land.classList.toggle('evening', night);
    }

    // ---- Taps ----
    function choose(name, el) {
      if (scarce && board.includes(name)) {
        wiggle(ctx, el);
        return level ? ctx.tell(`Only one ${name}. Pick it up to move it.`) : undefined;
      }
      audio.tap();
      chosen = name;
      lifting = false;
      arrivals = [];
      paint();
      ctx.tell(`${name[0].toUpperCase()}${name.slice(1)}. Now tap a spot.`);
      wait();
    }
    function tapLift() {
      audio.tap();
      lifting = !lifting;
      chosen = null;
      paint();
      ctx.tell(lifting ? 'Tap a thing to pick it up.' : 'Pick a thing. Then tap a spot.');
      wait();
    }
    // Building happens by day, and last evening's newcomers are old friends by then.
    function morning() {
      night = false;
      arrivals = [];
    }
    function tapPlot(p) {
      if (over) return;
      const i = living(p);
      if (lifting) {
        if (!board[p]) return ctx.tell('Tap a thing to pick it up.');
        return takeBack(p);
      }
      if (board[p]) return i >= 0 ? greet(i, spots[p]) : takeBack(p);
      if (!chosen) {
        audio.tap();
        return ctx.tell('Pick a thing first.');
      }
      const name = chosen;
      morning();
      board[p] = name;
      if (scarce) chosen = null;
      if (name === 'water') thump(ctx, 'splash');
      else if (name === 'rock' || name === 'log') thump(ctx, 'thud');
      else audio.note(THINGS.indexOf(name));
      if (!level) {
        const before = homes;
        homes = settle(board, cols, friends, homes);
        const fresh = friends.map((_, f) => f).filter(f => before[f] === null && homes[f] !== null);
        arrive(fresh);
      } else {
        // With one of each, a friend on the ledge goes home as soon as its thing is out again.
        const back = loose ? [...ledge].find(f => friends[f].likes[0].thing === name) : undefined;
        if (back !== undefined) {
          homes[back] = p;
          ledge.delete(back);
        }
        paint();
        ctx.tell(finished(board, cols, friends, homes) ? 'Everyone is home. Tap the tick when ready.'
          : back !== undefined ? `${names[back]} is home again.`
            : `The ${name} is there. ${evenings ? 'What next?' : 'Tap the moon when ready.'}`);
      }
      wait();
    }
    function takeBack(p) {
      const i = living(p), thing = board[p];
      morning();
      board[p] = null;
      audio.tap();
      if (i >= 0) {
        homes[i] = null;
        ledge.add(i);
        grown.delete(i);
      }
      paint();
      ctx.tell(i >= 0 ? `${names[i]} waits on the ledge, quite happy.` : `The ${thing} is back.`);
      wait();
    }
    function greet(i, el) {
      const like = friends[i].likes[0];
      mood[i] = ['surprised', 'proud', 'curious'][(int(ctx.rng, 0, 2))];
      arrivals = [];
      audio.tap();
      paint();
      nudge(scope, el, 'react', 700);
      // The face goes back to happy a little later, counted from the latest tap.
      const turn = ++faces;
      scope.after(1400, () => {
        if (turn !== faces) return;
        mood.fill('happy');
        paint();
      });
      ctx.tell(`${names[i]} likes ${A[like.thing]}${wishWords(like)}.`);
      wait();
    }
    function tapCard(i) {
      const like = friends[i].likes[0];
      audio.tap();
      nudge(scope, cards[i], 'react', 700);
      ctx.tell(found.has(i) ? `${names[i]} likes ${A[like.thing]}${wishWords(like)}.`
        : level >= 4 ? `Someone wants ${A[like.thing]}${wishWords(like)}.` : 'A friend is still to come. Try things!');
      wait();
    }
    function tapSky() {
      if (over) return;
      audio.tap();
      if (night) {
        morning();
        paint();
        ctx.tell('Good morning. What shall we build?');
        return wait();
      }
      night = true;
      evenings++;
      lifting = false;
      chosen = null;
      // A wish that was already met last evening makes its friend grow.
      if (loose) for (const i of grown) stage[i] = Math.min(2, stage[i] + 1);
      const after = settle(board, cols, friends, homes, loose);
      const fresh = friends.map((_, i) => i).filter(i => !lives(i) && after[i] !== null).slice(0, AT_ONCE);
      for (const i of fresh) homes[i] = after[i];
      grown.clear();
      friends.forEach((_, i) => { if (met(i)) grown.add(i); });
      audio.good();
      arrive(fresh);
      wait(fresh.length * 700 + 900);
    }
    function arrive(fresh) {
      arrivals = fresh;
      for (const i of fresh) {
        found.add(i);
        ledge.delete(i);
        mood[i] = 'happy';
      }
      paint();
      fresh.forEach((_, n) => scope.after(300 + n * 700, () => count(audio, n + 1)));
      if (fresh.length && guest) {
        guest.classList.add('here');
        scope.after(2600, () => guest.classList.remove('here'));
      }
      const [first] = fresh;
      const some = fresh.length === 1 ? `${names[first]} moved in.` : `${fresh.length === 2 ? 'Two' : 'Three'} friends moved in.`;
      ctx.tell(finished(board, cols, friends, homes) ? 'Everyone is home. What a cosy place!'
        : level && advise(board, cols, friends, homes, level).move === 'moon' ? `${some} Morning, then more will come.`
          : friends.every((_, i) => lives(i)) ? 'All home. A card still has a wish waiting.'
            : fresh.length === 1 ? `${some} ${names[first]} likes ${A[friends[first].likes[0].thing]}.`
              : fresh.length ? `${some} Tap one to meet it.` : 'A quiet evening. Try something else.');
    }

    // ---- Help ----
    function wait(ms = 0) {
      ctx.guide(null);
      const go = () => ctx.guide(help);
      if (ms) scope.after(ms, () => { if (!over) go(); });
      else go();
    }
    function help(step) {
      for (const el of picks) el.classList.remove('faded', 'glow');
      const point = el => { nudge(scope, el, 'point', 1100); return el; };
      const next = advise(board, cols, friends, homes, level);
      if (next.move === 'done') return point(done);
      if (next.move === 'moon') {
        if (step === 3) ctx.tell(night ? 'Morning, then another evening. More are coming.' : 'Tap the moon and see who comes.');
        return point(sun);
      }
      const { thing, plot } = next;
      if (next.move === 'lift') {
        if (step === 3) ctx.tell(`Pick up the ${thing}. Try it somewhere else.`);
        return point(living(plot) >= 0 && !lifting ? lift : spots[plot]);
      }
      const target = picks[things.indexOf(thing)];
      if (step >= 2) {
        const liked = new Set(friends.flatMap((f, i) => (met(i) ? [] : [f.likes[0].thing, f.likes[0].near, f.likes[0].near2])));
        picks.forEach((el, k) => { if (!liked.has(things[k])) el.classList.add('faded'); });
      }
      if (step === 3) {
        target.classList.add('glow');
        ctx.tell(friends.some(f => f.likes[0].thing === thing) ? `Someone here likes ${A[thing]}.` : `A card shows ${A[thing]} next door.`);
      }
      return point(chosen === thing ? spots[plot] : target);
    }
  },
};
