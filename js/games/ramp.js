// Skill: rolling; a ball put at the top of a slope rolls, and a steeper one rolls faster and further.
// Core loop: tap a lane, the ball goes to the top, rolls down and along, and stops where it stops.
// Machine: leaf-lane ramps of different heights with a friend waiting near or far.
// Feedback: the ball reaches the friend, stops short, or rolls past; it stays there to be looked at.
// Difficulty ramp: level 0 is one ramp to enjoy, level 1 chooses of two, level 2 of three.
// From level 3 height is counted in blocks: one block rolls two sand squares or one grass square.
// 3-4 choose the height, 5 compare two, 6 predict the stop, 7 add a second ramp, 8 compare three
// chains over grass patches, 9 choose a height over patches, 10 pick two of five block stacks.
import { h, button, draw } from '../engine/dom.js';
import { int, one, shuffle } from '../engine/random.js';
import { art as frame, palArt } from '../pals.js';
import { answer, beside, BALL, land, LINE, machine, move, point, rest, rolled, sky, thump, weather, wiggle } from './drop.js';

const FRIENDS = ['lion', 'elephant', 'owl', 'giraffe', 'turtle'];
const LANES = [['steep'], ['flat', 'steep'], ['flat', 'mid', 'steep']];
// How high each ramp is beside the steepest. Roll distance on the flat follows height.
const HIGH = { flat: 0.4, mid: 0.7, steep: 1 };
const NAME = { flat: 'Low ramp', mid: 'Middle ramp', steep: 'High ramp' };
const R = 22, FOOT = 98, FAR = 120, G_UNITS = 600;

// Where the ball is and how long it takes, in view units, for a view `hgt` tall.
export function course(kind, hgt = 180, high = HIGH[kind], far = FAR) {
  const ground = hgt - 40, tall = Math.min(200, Math.round(ground * 0.7)), rise = tall * high;
  const length = Math.hypot(90, rise), ux = 90 / length, uy = rise / length;
  const s = Math.max(8, (R + 8 - uy * R) / ux);
  const top = [Math.round(ux * s + uy * R), Math.round(ground - rise + uy * s - ux * R)];
  const foot = [FOOT, ground - R], end = [Math.round(FOOT + far * high), ground - R];
  const slope = Math.hypot(foot[0] - top[0], foot[1] - top[1]), flat = end[0] - foot[0];
  const down = Math.sqrt(2 * slope / (G_UNITS * uy)), speed = 2 * slope / down, along = 2 * flat / speed;
  const turn = d => Math.round(d * 180 / (Math.PI * R));
  return { ground, rise, top, foot, end, speed, ms: Math.round((down + along) * 1000), at: down / (down + along),
    turns: [turn(slope), turn(slope + flat)] };
}

// Grass rubs the ball, so every ramp rolls less far on it.
const FARS = { smooth: FAR, grass: 95 };
// Heights sampled per round; the ranges stay far enough apart that only one ramp reaches.
const HEIGHTS = { flat: [0.3, 0.35, 0.4], mid: [0.64, 0.67, 0.7], steep: [0.95, 0.97, 1] };
const ALONE = [0.75, 0.82, 0.9, 1];
const tufts = ground => Array.from({ length: 9 }, (_, i) => `<path d="M${FOOT + 8 + i * 16} ${ground}l3 -8 3 8 3 -6 3 6" fill="none" class="s-moss" stroke-width="3"/>`).join('');
const lane = (kind, goal, friend, today, hgt = 180, ring = false, high = HIGH, surface = 'smooth') => {
  const c = course(kind, hgt, high[kind], FARS[surface]), stop = course(goal, hgt, high[goal], FARS[surface]).end[0];
  return land(c.ground) + weather(today, 22)
    + `<path d="M0 ${c.ground - c.rise} 90 ${c.ground}H0Z" class="f-leaf s-ink" stroke-width="3"/>`
    + `<ellipse cx="${stop}" cy="${c.ground + 5}" rx="26" ry="7" class="f-sand"/>`
    + `<g transform="translate(${stop - 2} ${c.ground - 94}) scale(.8)">${palArt(friend)}</g>`
    + (surface === 'grass' ? tufts(c.ground) : '')
    + `<g class="ball"><g class="face">${ring ? `<circle r="${R + 7}" class="ring" fill="none"/>` : ''}`
    + `<g transform="scale(${R / 16})">${BALL}</g></g></g>`;
};
const picture = (kind, friend) => {
  const c = course(kind);
  return frame(lane(kind, kind, friend) + '', 300, 180).replace('class="ball"', `class="ball" transform="translate(${c.top})"`);
};
// Why it rolled as it did, in a few words.
const WHY = { flat: 'A low ramp rolls slowly and stops soon.', mid: 'A middle slope. Not too fast!', steep: 'A steep ramp rolls fast and far.' };
const RUB = 'Grass rubs the ball and slows it down.';
const wide = () => Boolean(globalThis.matchMedia?.('(orientation: landscape)').matches);

// --- Levels 3 and up: the block track ---
export const PLANS = {
  3: { mode: 'height', n: 8, opts: [1, 2, 3], grass: 'no' },
  4: { mode: 'height', n: 10, opts: [1, 2, 3, 4], grass: 'maybe' },
  5: { mode: 'further', n: 12, lanes: 2 },
  6: { mode: 'where', n: 12, grass: 'maybe' },
  7: { mode: 'chain', n: 12, opts: [1, 2, 3, 4], grass: 'maybe' },
  8: { mode: 'which', n: 12, lanes: 3 },
  9: { mode: 'patch', n: 12, opts: [1, 2, 3, 4, 5, 6] },
  10: { mode: 'towers', n: 16 },
};
const total = blocks => blocks.reduce((a, b) => a + b, 0);
// The square the ball stops on: height is energy, sand takes one of it, grass two.
export const reach = (blocks, grass, n) => rolled(0, 2 * total(blocks), grass, n);
// Every choice that is right; a good round has exactly one.
export function solve(p) {
  const [{ blocks, grass }] = p.lanes;
  switch (p.mode) {
    case 'further': {
      const far = p.lanes.map(l => reach(l.blocks, l.grass, p.n));
      return far.flatMap((d, i) => d === Math.max(...far) ? [i] : []);
    }
    case 'which': return p.lanes.flatMap((l, i) => reach(l.blocks, l.grass, p.n) === p.target ? [i] : []);
    case 'where': return p.spots.filter(spot => spot === reach(blocks, grass, p.n));
    case 'towers': return p.opts.flatMap((a, i) => p.opts.slice(i + 1).flatMap(b => reach([a, b], grass, p.n) === p.target ? [[a, b]] : []));
    default: return p.opts.filter(k => reach([...blocks, k], grass, p.n) === p.target);
  }
}
const all = n => Array.from({ length: n }, (_, i) => i + 1);
const patch = (rng, n, lo, hi) => shuffle(rng, all(n)).slice(0, int(rng, lo, hi)).sort((a, b) => a - b);
function draft(rng, level) {
  const plan = PLANS[level], { mode, n } = plan;
  const plain = () => plan.grass === 'maybe' && rng() < 0.5 ? all(n) : [];
  const p = { mode, n, friend: one(rng, FRIENDS), sky: sky(rng) };
  if (mode === 'height' || mode === 'chain') {
    const fixed = mode === 'chain' ? [int(rng, 1, 3)] : [];
    const lane = { blocks: fixed, grass: plain() };
    return { ...p, lanes: [lane], opts: plan.opts, target: reach([...fixed, one(rng, plan.opts)], lane.grass, n + 4) };
  }
  if (mode === 'further') {
    const sand = int(rng, 0, 1);
    // Never a tie, and the taller ramp on grass does not always win or always lose.
    const low = int(rng, 1, 3), tall = one(rng, [2, 3, 4, 5].filter(k => k > low && k !== 2 * low));
    return { ...p, lanes: [0, 1].map(i => ({ blocks: [i === sand ? low : tall], grass: i === sand ? [] : all(n) })) };
  }
  if (mode === 'where') {
    const lane = { blocks: [int(rng, 2, 5)], grass: plain() };
    const stop = reach(lane.blocks, lane.grass, n);
    // The tempting wrong answers: forgetting the grass, or counting one square a block.
    const tempt = [total(lane.blocks), 2 * total(lane.blocks), stop - 2, stop + 2].filter(x => x !== stop && x >= 1 && x <= n);
    const spots = [stop, ...shuffle(rng, [...new Set(tempt)]).slice(0, 2)].sort((a, b) => a - b);
    return { ...p, lanes: [lane], spots, friends: shuffle(rng, FRIENDS).slice(0, 3) };
  }
  if (mode === 'which') {
    const lanes = [0, 1, 2].map(() => ({ blocks: [int(rng, 1, 3), int(rng, 1, 3)], grass: patch(rng, n, 2, 5) }));
    return { ...p, lanes, target: reach(lanes[0].blocks, lanes[0].grass, n), ...{ lanes: shuffle(rng, lanes) } };
  }
  const grass = patch(rng, n, 3, mode === 'towers' ? 6 : 5);
  if (mode === 'patch') return { ...p, lanes: [{ blocks: [], grass }], opts: plan.opts, target: reach([one(rng, plan.opts)], grass, n) };
  const opts = shuffle(rng, all(9)).slice(0, 5).sort((a, b) => a - b);
  const [a, b] = shuffle(rng, opts);
  return { ...p, lanes: [{ blocks: [], grass }], opts, target: reach([a, b], grass, n) };
}
function fair(p) {
  if (solve(p).length !== 1) return false;
  if (p.target !== undefined && !(p.target >= 2 && p.target < p.n)) return false;
  const far = p.lanes.map(l => reach(l.blocks, l.grass, p.n));
  if (p.mode === 'further') {
    // Never "the taller one wins": the higher ramp stops sooner, on grass.
    const [a, b] = p.lanes.map(l => total(l.blocks));
    return far.every(d => d < p.n) && far[0] !== far[1] && a !== b && (a > b) !== (far[0] > far[1]);
  }
  if (p.mode === 'which') return new Set(far).size === 3 && far.every(d => d < p.n);
  // Flags stand two squares apart, so their names never touch.
  if (p.mode === 'where') return p.spots.length === 3 && p.spots.every((s, i) => !i || s - p.spots[i - 1] > 1) && far[0] < p.n;
  // Over patches, counting two squares a block must give the wrong height.
  if (p.mode === 'patch') return solve(p)[0] !== Math.round(p.target / 2);
  if (p.mode === 'towers') return total(solve(p)[0]) !== Math.round(p.target / 2);
  return true;
}
function compose(rng, level) {
  for (let i = 0; i < 4000; i++) {
    const p = draft(rng, level);
    if (fair(p)) return p;
  }
  throw new Error('ramp: no track');
}
function check(p, level) {
  const plan = PLANS[level];
  const fail = why => { throw new Error(`ramp: ${why}`); };
  if (p.mode !== plan.mode || p.n !== plan.n || !FRIENDS.includes(p.friend)) fail('bad track');
  if (p.lanes?.length !== (plan.lanes ?? 1)) fail('wrong ramps');
  if (p.lanes.some(l => l.blocks.some(k => !(k >= 1 && k <= 9)) || l.grass.some(i => !(i >= 1 && i <= p.n)))) fail('bad ground');
  if (plan.opts && p.opts.join() !== plan.opts.join()) fail('wrong choices');
  if (p.mode === 'towers' && new Set(p.opts).size !== 5) fail('wrong towers');
  if (!fair(p)) fail('not one answer');
  return true;
}

const X0 = 72, WIDE = 224;
const cell = (i, n) => X0 + (i - 0.5) * WIDE / n;
const unit = blocks => Math.min(11, 62 / Math.max(1, total(blocks)));
const tower = (x, w, ground, k, u) => Array.from({ length: k }, (_, i) => `<rect x="${x}" y="${ground - (i + 1) * u}" width="${w}" height="${u}" class="f-wood s-ink" stroke-width="1.5"/>`).join('');
const slope = (x, y, to, low) => `<path d="M${x} ${y}L${to} ${low}" fill="none" class="s-ink" stroke-width="5" stroke-linecap="round"/>`;
const ground = (grass, n, y) => all(n).map(i => {
  const w = WIDE / n - 2, x = cell(i, n) - w / 2;
  return `<rect x="${x}" y="${y}" width="${w}" height="14" rx="3" class="${grass.includes(i) ? 'f-leaf' : 'f-foam'} s-ink" stroke-width="1.5"/>`
    + (grass.includes(i) ? `<path d="M${x} ${y}l${w / 4} -7 ${w / 4} 7 ${w / 4} -7 ${w / 4} 7" fill="none" class="s-moss" stroke-width="2"/>` : '');
}).join('');
const sitter = (friend, x, y, k = 0.34) => `<g transform="translate(${x - 50 * k} ${y - 121 * k}) scale(${k})">${palArt(friend)}</g>`;
// The ramp itself: one stack and slope, or two, one after the other, both pushing the ball along.
function hill(blocks, y) {
  const u = unit(blocks);
  if (!blocks.length) return `<path d="M8 ${y}V${y - 38}L${X0 - 6} ${y}Z" fill="none" class="s-ink" stroke-width="3" stroke-dasharray="7 5"/>`;
  if (blocks.length === 1) return tower(8, 22, y, blocks[0], u) + slope(30, y - blocks[0] * u, X0 - 6, y);
  const [a, b] = blocks;
  return tower(4, 18, y, a + b, u) + slope(22, y - (a + b) * u, 34, y - b * u) + tower(34, 16, y, b, u) + slope(50, y - b * u, X0 - 4, y);
}
const top = blocks => [blocks.length > 1 ? 14 : 20, 96 - total(blocks) * unit(blocks) - 7];
const track = (p, lane, extra = '', blocks = lane.blocks) => `<rect x="-900" y="96" width="2100" height="900" class="f-sand"/>`
  + hill(blocks, 96) + ground(lane.grass, p.n, 96) + extra
  + `<g class="ball"><g class="face"><g transform="scale(.45)">${BALL}</g></g></g>`;
const air = today => '<rect x="-900" y="-900" width="2100" height="2100" class="f-sky"/>' + weather(today, 14);
// The rule as a picture: one block, then the squares it is worth on sand and on grass.
const KEY = '<rect x="6" y="8" width="22" height="14" class="f-wood s-ink" stroke-width="2"/><path d="M36 15h14M43 9l7 6-7 6" fill="none" class="s-ink" stroke-width="3"/>'
  + [0, 1].map(i => `<rect x="${58 + i * 20}" y="9" width="17" height="13" rx="3" class="f-foam s-ink" stroke-width="2"/>`).join('')
  + '<rect x="126" y="8" width="22" height="14" class="f-wood s-ink" stroke-width="2"/><path d="M156 15h14M163 9l7 6-7 6" fill="none" class="s-ink" stroke-width="3"/>'
  + '<rect x="178" y="9" width="17" height="13" rx="3" class="f-leaf s-ink" stroke-width="2"/><path d="M178 9l4-6 4 6 5-6 4 6" fill="none" class="s-moss" stroke-width="2"/>';
const stack = k => frame(tower(32, 36, 96, k, 10), 100, 100);
const count = k => k === 1 ? '1 block' : `${k} blocks`;

function mountTrack(ctx, p) {
  const { scope, audio } = ctx;
  const { mode, n, friend, target, lanes, opts, spots, friends, sky: today } = p;
  const lanely = mode === 'further' || mode === 'which';
  const [right] = solve(p);
  let busy = false, picked = [];

  const sitters = mode === 'where' ? spots.map((s, i) => sitter(friends[i], cell(s, n), 96)).join('')
    : mode === 'further' ? '' : sitter(friend, cell(target, n), 96, 0.5);
  const made = lanes.map((lane, i) => {
    const box = machine(air(today) + track(p, lane, sitters), 300, 116);
    const el = lanely
      ? button(scope, { class: 'lane', 'aria-label': `Ramp ${i + 1}` }, () => choose(i), box)
      : h('div', { class: 'view', role: 'img', 'aria-label': `${lane.blocks.length ? count(total(lane.blocks)) : 'No blocks yet'}, ${lane.grass.length} grass squares` }, box);
    return { lane, el, box, ball: box.querySelector('.ball') };
  });
  const values = lanely ? [] : mode === 'where' ? spots : opts;
  const picks = values.map((v, i) => button(scope, {
    class: 'pick', 'aria-label': mode === 'where' ? `The ${friends[i]}` : count(v),
  }, () => choose(v), mode === 'where' ? draw(frame(palArt(friends[i]), 100, 120)) : draw(stack(v))));
  const row = picks.length ? h('div', { class: 'row' }, picks) : null;
  const key = machine(KEY, 200, 30, 'key');
  key.setAttribute('role', 'img');
  key.setAttribute('aria-label', 'One block rolls two sand squares, or one grass square.');
  ctx.stage.append(h('div', { class: 'g g-ramp g-blocks' }, key, made.map(m => m.el), row));
  if (row) beside(ctx, row, picks);
  const park = m => rest(m.ball, ...top(m.lane.blocks));
  made.forEach(park);

  const grassy = lanes.some(l => l.grass.length);
  const slow = grassy ? ' Grass slows it.' : '';
  ctx.tell({
    height: slow ? `Tap blocks to send the ball to the ${friend}.${slow}` : `Tap the blocks that send the ball to the ${friend}.`,
    further: 'Tap the ramp whose ball rolls further. Grass slows it.',
    where: `Tap the friend the ball will reach.${slow || ' Count sand squares.'}`,
    chain: `Add blocks so the ball reaches the ${friend}.${slow || ' Both ramps push.'}`,
    which: `Tap the ramp that reaches the ${friend}. Grass slows it.`,
    patch: `Which blocks stop the ball at the ${friend}? Grass slows it.`,
    towers: `Tap two block stacks to reach the ${friend}. Grass slows it.`,
  }[mode]);

  const wanted = () => {
    if (lanely) return made[right].el;
    const want = mode === 'towers' ? right.find(k => !picked.includes(k)) : right;
    if (mode === 'towers' && picked.some(k => !right.includes(k))) return picks[values.indexOf(picked[0])];
    return picks[values.indexOf(want)];
  };
  const choices = lanely ? made.map(m => m.el) : picks;
  const hint = step => {
    if (step === 1) {
      for (const c of choices) point(scope, c);
      return choices[0];
    }
    const next = wanted();
    for (const c of choices) if (c !== next) c.classList.add('faded');
    point(scope, next);
    if (step > 2) ctx.tell('This one. Tap it.');
    return answer(next);
  };
  ctx.guide(hint);

  async function roll(m, blocks) {
    const u = unit(blocks), stop = reach(blocks, m.lane.grass, n), y = 89;
    const way = [top(blocks)];
    if (blocks.length > 1) way.push([36, 96 - blocks[1] * u - 7], [46, 96 - blocks[1] * u - 7]);
    way.push([X0 - 4, y], [stop ? cell(stop, n) : X0, y]);
    audio.roll(1.2);
    await move(scope, m.ball, way.map((at, i) => [...at, i * 180]), 1500, 'linear');
  }

  async function choose(v) {
    const el = lanely ? made[v].el : picks[values.indexOf(v)];
    if (busy) return wiggle(ctx, el);
    ctx.guide(null);
    audio.tap();
    for (const c of choices) c.classList.remove('faded');
    if (mode === 'towers') {
      picked = picked.includes(v) ? picked.filter(k => k !== v) : [...picked, v];
      picks.forEach((b, i) => b.setAttribute('aria-pressed', String(picked.includes(values[i]))));
      if (picked.length < 2) {
        made[0].box.innerHTML = frame(air(today) + track(p, lanes[0], sitters, picked), 300, 116);
        made[0].ball = made[0].box.querySelector('.ball');
        park({ ...made[0], lane: { blocks: picked, grass: lanes[0].grass } });
        ctx.tell(picked.length ? 'One stack is in. Tap one more.' : 'Tap two block stacks.');
        return ctx.guide(hint);
      }
    }
    busy = true;
    const m = made[lanely ? v : 0];
    const blocks = mode === 'towers' ? picked : ['height', 'patch', 'chain'].includes(mode) ? [...m.lane.blocks, v] : m.lane.blocks;
    if (!lanely && mode !== 'where') {
      m.box.innerHTML = frame(air(today) + track(p, m.lane, sitters, blocks), 300, 116);
      m.ball = m.box.querySelector('.ball');
      rest(m.ball, ...top(blocks));
    }
    await roll(m, blocks);
    const stop = reach(blocks, m.lane.grass, n);
    const won = lanely ? v === right : mode === 'where' ? v === right : stop === target;
    if (won) {
      thump(ctx, 'thud');
      ctx.tell(mode === 'further' ? 'This ball rolls further. The ground rubs less.' : 'The ground rubs, and the ball stops here.');
      await scope.wait(LINE);
      return ctx.win(m.box);
    }
    ctx.slip(el);
    ctx.tell({
      further: 'That one stops sooner. Count blocks and grass.',
      which: stop < target ? 'That ball stops short. Count its grass.' : 'That ball rolls past. Try another ramp.',
      where: 'The ball stops here. Count the squares again.',
    }[mode] ?? (stop < target ? 'Too short. More blocks roll further.' : 'Too far. Try fewer blocks.'));
    await scope.wait(LINE);
    picked = [];
    for (const b of picks) b.removeAttribute('aria-pressed');
    if (!lanely && mode !== 'where') {
      m.box.innerHTML = frame(air(today) + track(p, m.lane, sitters), 300, 116);
      m.ball = m.box.querySelector('.ball');
    }
    park(m);
    busy = false;
    ctx.guide(hint);
  }
}

export default {
  id: 'ramp',
  title: 'Leaf-Lane Ramps',
  place: 'The Leaf Lanes',
  skill: 'Practises watching things roll, then choosing a high or low ramp to reach a friend near or far.',
  tip: 'Lean a tray on a cushion, then on two, and let a ball roll off each.',
  top: 10,
  css: ['physics', 'ramp'],
  family: 'physics',
  voice: 'physics',
  paper: 'physics',
  close: 'The ball rolled and rolled.',
  ask: 'Which way did the ball roll?',

  make(level, rng) {
    if (level > 2) return compose(rng, level);
    const lanes = level ? shuffle(rng, LANES[level]) : ['steep'];
    const high = Object.fromEntries(LANES[level].map(k => [k, one(rng, level ? HEIGHTS[k] : ALONE)]));
    return { friend: one(rng, FRIENDS), lanes, goal: level ? one(rng, LANES[level]) : 'steep', high, surface: one(rng, ['smooth', 'grass']), sky: sky(rng) };
  },

  verify(p, level) {
    if (level > 2) return check(p, level);
    const { friend, lanes, goal, high, surface } = p;
    if (!FRIENDS.includes(friend)) throw new Error('unknown friend');
    if ([...(lanes ?? [])].sort().join() !== LANES[level].join()) throw new Error('wrong lanes');
    if (!lanes.includes(goal)) throw new Error('no way to reach the friend');
    if (!FARS[surface] || lanes.some(k => !(level ? HEIGHTS[k] : ALONE).includes(high?.[k]))) throw new Error('bad slope');
    // Only the right ramp's ball may stop by the friend.
    const end = k => course(k, 180, high[k], FARS[surface]).end[0];
    if (lanes.some(k => k !== goal && Math.abs(end(k) - end(goal)) < R)) throw new Error('two ramps reach');
    return true;
  },

  art: () => picture('steep', 'owl'),
  scene: () => picture('steep', 'turtle'),

  mount(ctx, p) {
    if (p.mode) return mountTrack(ctx, p);
    const { friend, lanes, goal, high, surface, sky: today } = p;
    const { scope, audio } = ctx;
    const many = lanes.length > 1;
    // A tall view in portrait, so the drawing fills the stage.
    const hgt = wide() ? 180 : [400, 240, 180][lanes.length - 1];
    let busy = false;
    const made = lanes.map((kind, i) => {
      const box = machine(lane(kind, goal, friend, today, hgt, !many, high, surface), 300, hgt);
      // A little room left of the ramp keeps the ball and its ring off the screen edge.
      box.querySelector('svg')?.setAttribute('viewBox', `-24 0 324 ${hgt}`);
      const el = button(scope, { class: 'lane', 'aria-label': NAME[kind] }, () => roll(i), box);
      return { kind, el, ball: box.querySelector('.ball'), face: box.querySelector('.face'), away: false, c: course(kind, hgt, high[kind], FARS[surface]) };
    });
    ctx.stage.append(h('div', { class: 'g g-ramp' }, made.map(m => m.el)));
    made.forEach(m => rest(m.ball, ...m.c.top));
    const good = made.find(m => m.kind === goal);
    const ask = many ? `${surface === 'grass' ? 'Grass slows it. ' : ''}Which ramp gets to the ${friend}?` : 'Tap the ball!';
    ctx.tell(ask);
    const hint = step => {
      if (!many || step === 1) {
        for (const m of made) point(scope, m.face);
        return made[0].el;
      }
      for (const m of made) if (m !== good) m.el.classList.add('faded');
      point(scope, good.face);
      if (step > 2) ctx.tell('This one. Tap it.');
      return answer(good.el);
    };
    ctx.guide(hint);

    async function roll(i) {
      const m = made[i];
      if (busy) return wiggle(ctx, m.el);
      busy = true;
      ctx.guide(null);
      audio.tap();
      for (const x of made) x.el.classList.remove('faded');
      const { top, foot, end, turns, ms, at } = m.c;
      // A ball that already rolled is carried back up first.
      if (m.away) await move(scope, m.ball, [[...end, turns[1]], [...top, 0]], 800);
      audio.roll(ms / 1000);
      await move(scope, m.ball, [[...top, 0, 'ease-in', 1, 0], [...foot, turns[0], 'ease-out', 1, at], [...end, turns[1], 'linear', 1, 1]], ms);
      m.away = true;
      if (m === good) {
        thump(ctx, 'thud');
        ctx.tell(surface === 'grass' ? RUB : WHY[m.kind]);
        await scope.wait(LINE);
        return ctx.win(m.el);
      }
      const short = m.c.end[0] < good.c.end[0];
      ctx.slip(m.el);
      ctx.tell(short ? 'Too short. Steeper ramps roll further.' : 'Too far. Lower ramps roll less far.');
      busy = false;
      ctx.guide(hint);
    }
  },
};
