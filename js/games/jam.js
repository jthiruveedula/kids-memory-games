// Out You Go!  Skill: seeing what is in the way, then planning which car moves first.
// Levels 0-4: every car points one way; tap it and it drives off if the road ahead is clear.
// Level 5 up: the sliding car park. Cars slide along their own line until red Pip can reach the exit.
import { h, draw, button, nudge } from '../engine/dom.js';
import { one, shuffle, int } from '../engine/random.js';
import { art as frame, palArt, at2, sceneArt, point, unpoint, fresh, PALS } from '../pals.js';

// ---- levels 0-4: one-way cars ----
export const DIRS = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
const FACING = { n: 'up', e: 'right', s: 'down', w: 'left' };
// [grid, cars, longest chain at least]
const OUT = [null, [3, 4, 2], [4, 6, 3], [4, 8, 3], [5, 11, 4]];
export function ahead(car, cars, size) {
  const [dx, dy] = DIRS[car.d], on = [];
  for (let x = car.x + dx, y = car.y + dy; x >= 0 && y >= 0 && x < size && y < size; x += dx, y += dy) {
    const hit = cars.find(c => c.x === x && c.y === y);
    if (hit) on.push(hit);
  }
  return on;
}
// Driving a car away only ever opens roads, so taking every clear car in turn never dead-ends.
export function waves(cars, size) {
  let left = cars, n = 0;
  while (left.length) {
    const stay = left.filter(c => ahead(c, left, size).length);
    if (stay.length === left.length) return 0;
    left = stay; n++;
  }
  return n;
}
function lane(rng) {
  const d = one(rng, Object.keys(DIRS)), [dx, dy] = DIRS[d];
  const spots = one(rng, [[1], [2], [1, 2]]), paints = shuffle(rng, [0, 1, 2]);
  return { mode: 'out', size: 3, cars: [0, ...spots].map((t, i) => ({ x: 1 + dx * (t - 1), y: 1 + dy * (t - 1), d, c: i ? paints[i - 1] : 'pip' })) };
}
// Each new car gets a clear road as it is parked, so driving out in reverse order always works.
function jumble(rng, level) {
  const [size, count, depth] = OUT[level];
  for (let tries = 0; ; tries++) {
    const cars = [];
    while (cars.length < count) {
      const open = [];
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        if (cars.some(c => c.x === x && c.y === y)) continue;
        for (const d of Object.keys(DIRS)) {
          const car = { x, y, d };
          if (ahead(car, cars, size).length) continue;
          // Parking in somebody's road is what makes a puzzle, so those places are picked more often.
          const blocks = cars.filter(c => ahead(c, [car], size).length).length;
          for (let k = 0; k <= blocks * 4; k++) open.push(car);
        }
      }
      if (!open.length) break;
      cars.push({ ...one(rng, open), c: cars.length % 4 });
    }
    if (cars.length === count && (waves(cars, size) >= depth || tries > 300)) return { mode: 'out', size, cars: shuffle(rng, cars) };
  }
}

// ---- level 5 up: sliding blocks, Pip in a middle row, exit on the right ----
// Layouts found by a search; each has positions up to 6+ (easy), 10+ (middle) and 15+ (hard) moves from the exit.
const LAYOUTS = {
  easy: '..BGG...B.E.AAB.E..CDDD..C.....CFF.. ...G.E...G.E..AA.B...D.B...DCC.FF... ...GDD...GFB..AAFBEEECC............. ...FEE...FG...AAG....B..CC.BD....BD. ...C.F...C.F..AA.D..BB.D...EGG...E.. ....E....FEBAA.FEB...CCD...GGD.....D ...C.....CDEAABCDE..BFFG..B..G...... ..CE....CEFF..BAAD..B..D.....G.....G .........BBBAADF.E..DF.E..D..C.GG..C .CCGBB...GE...AAE...FFD.....D....... ..D.....DGGB..CAAB..CF.B...FEE...... .......BB....FAAE..F.GE..D.GE..D.GCC ..BC....BC..AABDF..EEDF....D.....GG. ...GD....GD...AAE...BBE....FCC...F.. ..GDD..FG....FAAB..EEEB.....C.....C. ...DEE...D...AAG.....GC.BBFFC....... .......DD.E..AA.ECFFF.EC..GBBB..G... ...GGG...EEE.AABCF...BCF...BCD.....D C..DEEC..DF...AAF.......GGBBB....... .EC....EC.G.AAC.G..FFFDB....DB.....B G.....G.DDC.AAB.C...B.....EFF...E... .DD.FF....E.AA..E.G...E.GCC.BB...... CC.BBB.....FD.AA.FD..E.F...E.....EGG ...E.....ECC..AAG....DG....DF...BBF.',
  middle: '.FFIHH.EEICC..AADG....DG..BBJG....J. .....I.DEEFI.DAAFG.HHB.G..JB.G..JBCC .B.IGG.B.I.JEBAA.JEFFCCDH....DH..... ...B.....BJJ.AAGI....GIDEEECCD..FFHH ....G..DD.G..FAAGI.FCBBIHHCJJE.....E D..I..D..IHEDAAGHE..BG.JF.BCCJF..... ..F...E.FCCJEAAI.JG.HIDDG.HB..G..B.. .BHHH..BIGJ.AAIGJ.CCIDDE.....E.FF... G.HH.DGFFF.DAA.C.IJJ.C.I...B.I...BEE H.IIG.H.J.G.AAJ...CCEBBB.DE....DFF.. ..GGGF.DDD.FAA.C.F...C..HEEBBBH...II .DDCBBHHHCI.AA.CI.JJ.FF.G.EEE.G..... ..FG....FGBB.AACI...ECI.JJEDD....HH. .DG....DGJJ.AABC..IIBCF..HHHF...EEE. F.EHHHFCE.IGBCAAIGB...DG.J..D..J..D. EEJ.GG..JCI..AACI..FFFDH....DH.BBB.H ......CCCIIJ..HAAJ..HB.J.DDBFF..EEGG IIGFF...GBBB.AAH.J...H.JEEDDDJ....CC .GGIIF...J.FDAAJ..D.CCEED..HBB...H.. .HHHE..IIIE...AAC..BDDC..BFJJ...F.GG ..EFBB..EFGIJAA.GIJDDCCC...H.....H.. .EDDCCBEHHGGBAAJF....JF.....I.....I. ..J.CC..J...AADEIH..DEIH..D.BHGGFFB. .IBBEE.I...D.AA.JD....JD.FFCCC.HHHGG',
  hard: 'DDDEE.CCCHJ.AABHJ...B...K.BFF.KGG.II CKKEEECGGBBBAAI.....ID.HLLLD.HJJFFF. EIII..E..GDDHAAG..H..FFFCCBBBKJJJLLK DDDBB...CGGGAAC..HJJFF.HEEEI.....IKK ..HHC.FFBBC.IAA.C.I..LJJKE.L..KEDDGG .DFFEE.D.JJG.AA.KGHHLLKG..CBII..CB.. FFIIIL..HDCLAAHDCJ.BGEEJ.BG....KK... J.FFG.J.L.GDAALHKDBBBHKDIII....EEECC ...H..G..HD.GAAKDLGC.KBLICJJBLIFFEEE JIIE..J.HE.LAAH..LDDDCKKFF.C.B..GG.B EEFFJG...LJGAA.LIDKCCLIDKH....KH.BBB .CCJEEIIIJ.FAA.J.F..HDDDL.H.BGLKK.BG EHHJJDE..C.DAA.C..GB.CIIGBKKF.G.LLF. .GG.EEJJL...AALH...CLHII.CDDKB.CFFKB GGCCDKH..IDKHAAI..HFFBB.E..LJJE..L.. ..IEEE.DI.GB.DAAGBKKCCCB.HH.FF...JJJ FHHLLKF..I.KDAAI..DG.IEE.GCCJ..GBBJ. E..B..E..BFL.AADFL.G.DCI.GJJCI.HHHKK .IIIFE..J.FEAAJ....GDDHH.G.CCLKKBBBL L.IIH.L.K.HGAAKCBGDDDCBJ.E...J.EFFF. L...G.LJJDG.AAIDEF.KI.EF.KBBBF.CCCHH .D.BCC.D.B..JGKAALJGK.EL.G..EIHHFFEI .BBLL...IEDDAAIE..K.GECCK.GFFJK.HH.J .BB.C..KK.C.FEAAC.FEL...GHLJJ.GHDDII',
};
// From level 11 there are flower boxes ('#') that never move; from 13 the car park is 7 by 7.
const WALLED = {
  six: 'B..GEEBCCGIJAADGIJ..DHH#.#D.F..KK.F. JJD...#EDBBB.EAAF..IIHF.#..HG..CC.G. KKFE....FE##AACD...ICDHJ.IBBHJ...GGG FFCCG...E.GDAAEB.D.#EB#.IHHB.KI.JJ.K IHJJCKIHGBCKAAGB.D..F.#D..F#......EE ..#..#...BE..AABE....BGG.F.CCD.FHHHD ...H..#..HFI.AACFI.DDCEJ.BGGEJ#B.KK. #CCCDE.JIIDEFJHAAEF#HG.....GBB..LLKK #GGGIC..E.ICAAEBI...HBFFJ.H..#JKKDD. #.BGG#..B.EEAAB.LDFKCCLDFKJJJD.IIHH. G.CC..G.JJE.AAFDEHIIFDBH.##DBH...... .HHHF..#..F..AAJDECCBJDEI.BJGGI.#...',
  seven: '.FFFMMJHG.#..JHGKDBBNAAKD.LNE.KOOL.E#IIIL.CC.#... IIIH..JKFFH.#JK.MC..#AAMC....#MBBBL.GGG.EL.DDD.E. .FF..CC.LLIIH##.KKEHOAAD.EHOG.D.BBOG.D.M...#JJMNN KKK.#...#CCCFF.#LHEEEAALH...MIIBBBDM.GGG.D...JJ.. .#.FDDDH..FBBBHGGGJ.IAA..JNIMMM#ENI.CC.EKK.OO#LL. LLI.K..FFI.KHH.MCCCE..MAA.E..BB#.D#.#OO.DN.GGJJJN J.BEDD#J.BE...CCCMMI..AA.FI.#.GLFKK..GLHHH.#..... ......#II.GLL.KK.G##.H.AAJD.H.M.JD.CCMFFD..EEEBB.',
};
const BANDS = [[3, 4], [5, 6], [6, 7], [7, 8], [8, 9], [10, 12], [13, 14], [15, 16], [17, 18], [19, 20], [21, 22], [23, 26]];
export const band = level => BANDS[Math.min(16, Math.max(5, level)) - 5];
const tier = level => (level < 7 ? 'easy' : level < 10 ? 'middle' : 'hard');
const layouts = level => (level < 11 ? LAYOUTS[tier(level)] : WALLED[level < 13 ? 'six' : 'seven']).split(' ');
const sizeAt = level => (level < 13 ? 6 : 7);
// cars[0] is Pip. { h: lies across, len, lane: its row or column, p: where it starts along the lane }
function parse(text) {
  const size = Math.sqrt(text.length), walls = [];
  const cells = {};
  [...text].forEach((ch, i) => {
    if (ch === '#') walls.push(i);
    else if (ch !== '.') (cells[ch] ??= []).push(i);
  });
  const cars = Object.keys(cells).sort().map(ch => {
    const [a, b] = cells[ch], h = b - a === 1;
    return { h, len: cells[ch].length, lane: h ? Math.floor(a / size) : a % size, p: h ? a % size : Math.floor(a / size) };
  });
  return { size, walls, cars };
}
const POW = Array.from({ length: 16 }, (_, i) => 8 ** i);
// Every position reachable from here, and how many moves each one is from the exit (a move is one slide, any length).
export function explore(cars, size = 6, walls = []) {
  const start = cars.reduce((a, c, i) => a + c.p * POW[i], 0);
  const ids = new Map([[start, 0]]), states = [start], next = [], grid = new Uint8Array(size * size), pos = [];
  for (let q = 0; q < states.length && states.length < 40000; q++) {
    let s = states[q];
    grid.fill(0);
    for (const w of walls) grid[w] = 1;
    cars.forEach((c, i) => {
      pos[i] = s % 8; s = Math.floor(s / 8);
      for (let k = 0; k < c.len; k++) grid[c.h ? c.lane * size + pos[i] + k : (pos[i] + k) * size + c.lane] = 1;
    });
    const out = [];
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i], p = pos[i], step = c.h ? 1 : size, base = c.h ? c.lane * size : c.lane;
      for (const dir of [-1, 1]) {
        for (let n = p + dir; n >= 0 && n <= size - c.len && !grid[base + step * (dir < 0 ? n : n + c.len - 1)]; n += dir) {
          const t = states[q] + (n - p) * POW[i];
          let id = ids.get(t);
          if (id === undefined) { id = states.push(t) - 1; ids.set(t, id); }
          out.push(id);
        }
      }
    }
    next.push(out);
  }
  const far = new Array(states.length).fill(-1), queue = [];
  states.forEach((s, i) => { if (s % 8 === size - 2) { far[i] = 0; queue.push(i); } });
  for (let q = 0; q < queue.length; q++) {
    for (const n of next[queue[q]] ?? []) if (far[n] < 0) { far[n] = far[queue[q]] + 1; queue.push(n); }
  }
  return { states, next, far };
}
// The first move of a shortest way out from where the cars are now: { i, to }, or null when there is none.
export function solve(cars, size, walls) {
  const { states, next, far } = explore(cars, size, walls);
  if (far[0] < 1) return null;
  let s = states[next[0].find(n => far[n] === far[0] - 1)];
  for (let i = 0; i < cars.length; i++, s = Math.floor(s / 8)) if (s % 8 !== cars[i].p) return { i, to: s % 8, moves: far[0] };
  return null;
}
function park(rng, level) {
  const { size, walls, cars } = parse(one(rng, layouts(level)));
  const found = explore(cars, size, walls), [lo, hi] = band(level), want = int(rng, lo, hi);
  let pool = [], d = want;
  while (!pool.length) pool = found.states.filter((_, i) => found.far[i] === d), d += pool.length ? 0 : -1;
  let s = one(rng, pool);
  // Turned upside down, the exit sits one row lower: the same puzzle looks new.
  const flip = rng() < 0.5, paint = int(rng, 0, 3);
  return {
    mode: 'slide',
    size,
    walls: walls.map(w => (flip ? (size - 1 - Math.floor(w / size)) * size + w % size : w)),
    moves: found.far[found.states.indexOf(s)],
    cars: cars.map((c, i) => {
      const p = s % 8;
      s = Math.floor(s / 8);
      const car = { h: c.h, len: c.len, lane: c.lane, p, c: i ? (i + paint) % 4 : 'pip' };
      if (flip) { if (c.h) car.lane = size - 1 - c.lane; else car.p = size - c.len - p; }
      return car;
    }),
  };
}

const PLANTER = frame('<rect x="8" y="8" width="84" height="84" rx="14" class="f-wood s-ink" stroke-width="5"/><rect x="20" y="20" width="60" height="60" rx="10" class="f-moss s-ink" stroke-width="4"/>'
  + [[36, 38], [64, 46], [44, 64]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" class="f-foam s-ink" stroke-width="3"/><circle cx="${x}" cy="${y}" r="3.5" class="f-sun"/>`).join(''), 100, 100);
// ---- drawing: top view, drawn facing right, then turned ----
const PAINT = ['f-blue', 'f-teal', 'f-purple', 'f-sun'];
const NAMES = ['Blue', 'Green', 'Purple', 'Yellow'];
const wheel = (x, y) => `<rect x="${x}" y="${y}" width="24" height="14" rx="6" class="f-ink"/>`;
const eye = y => `<circle cx="0" cy="${y}" r="7.5" class="f-foam s-ink" stroke-width="2.5"/><circle cx="2.5" cy="${y}" r="3.5" class="f-ink"/>`;
export function carArt(c, len = 1, dir = 'e', arrow = false) {
  const W = len * 100, pip = c === 'pip', truck = len > 2;
  const body = pip ? 'f-red' : `jam-c${c} ${PAINT[c]}`;
  let g = wheel(16, 5) + wheel(16, 81) + wheel(W - 40, 5) + wheel(W - 40, 81) + (truck ? wheel(W / 2 - 40, 5) + wheel(W / 2 - 40, 81) : '');
  if (truck) {
    // A lorry: a striped box behind a separate cab.
    g += `<rect x="6" y="13" width="${W - 92}" height="74" rx="10" class="${body} s-ink" stroke-width="4"/>`
      + Array.from({ length: 4 }, (_, i) => `<path d="M${34 + i * ((W - 140) / 3)} 17v66" class="s-ink jam-slat" stroke-width="4"/>`).join('')
      + `<rect x="${W - 82}" y="15" width="76" height="70" rx="22" class="${body} s-ink" stroke-width="4"/>`;
  } else g += `<rect x="6" y="13" width="${W - 12}" height="74" rx="28" class="${body} s-ink" stroke-width="4"/>`;
  // Rear window, windscreen with two eyes looking the way the car points, headlamps and tail lamps.
  if (!truck && !arrow) g += '<rect x="17" y="30" width="13" height="40" rx="6" class="f-sky s-ink" stroke-width="3"/>';
  g += `<rect x="${W - 46}" y="21" width="24" height="58" rx="11" class="f-sky s-ink" stroke-width="3"/><g transform="translate(${W - 34} 0)">${eye(38)}${eye(62)}</g>`
    + `<rect x="${W - 17}" y="20" width="10" height="16" rx="5" class="f-sun s-ink" stroke-width="2"/><rect x="${W - 17}" y="64" width="10" height="16" rx="5" class="f-sun s-ink" stroke-width="2"/>`
    + '<path d="M9 30v8M9 62v8" class="s-ink" stroke-width="5" stroke-linecap="round"/>';
  if (truck && c === 1) g += `<path d="M18 32h${W - 116}M18 68h${W - 116}" class="s-foam" stroke-width="7" stroke-linecap="round"/>`;
  else if (truck && c === 2) g += [0, 1, 2].flatMap(i => [32, 68].map(y => `<circle cx="${34 + (i + 0.5) * ((W - 140) / 3)}" cy="${y}" r="7" class="f-foam"/>`)).join('');
  else if (truck && c === 3) g += `<rect x="18" y="32" width="${W - 116}" height="36" rx="8" class="f-wood s-ink" stroke-width="3"/>`;
  if (pip) g += `<path d="M18 50C23 31 44 33 51 50 44 67 23 69 18 50Z" class="f-leaf s-ink" stroke-width="3"/>`
    + [[W - 62, 30], [W - 58, 68], [W / 2, 22], [W / 2 + 8, 76]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" class="f-sand"/>`).join('');
  else if (!truck && c === 1) g += `<path d="M36 36h${W - 90}M36 64h${W - 90}" class="s-foam" stroke-width="7" stroke-linecap="round"/>`;
  else if (!truck && c === 2) g += [[40, 32], [40, 68], [W - 60, 32], [W - 60, 68]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" class="f-foam"/>`).join('');
  else if (c === 3 && arrow) g += `<rect x="15" y="24" width="10" height="52" rx="5" class="f-wood"/>`;
  else if (!truck && c === 3) g += `<rect x="34" y="28" width="${W - 90}" height="44" rx="8" class="f-wood s-ink" stroke-width="3"/>`;
  // One big arrow head on the roof for the one-way game.
  if (arrow && !pip) g += '<path d="M31 32 46 50 31 68" class="jam-arrow" fill="none"/>';
  const turn = { e: '', w: `translate(${W} 0) scale(-1 1)`, s: 'translate(100 0) rotate(90)', n: `translate(0 ${W}) rotate(-90)` }[dir];
  const tall = dir === 'n' || dir === 's';
  return frame(`<g transform="${turn}">${g}</g>`, tall ? 100 : W, tall ? W : 100, 'jam-car');
}
const CHEVRON = { n: 'M6 17 14 8l8 9', s: 'M6 11l8 9 8-9', w: 'M17 6 8 14l9 8', e: 'M11 6l9 8-9 8' };
const chevron = d => frame(`<path d="${CHEVRON[d]}" class="s-ink" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`, 28, 28);
const friends = (a, b) => frame(at2(palArt(a), 0, 0) + at2(palArt(b), 110, 0), 210, 122, 'jam-pals');
const nameOf = (c, len) => (c === 'pip' ? 'Red Pip' : `${NAMES[c]} ${len > 2 ? 'lorry' : 'car'}`);

function lot(ctx, size, mode) {
  const board = h('div', { class: `board ${mode}`, style: { '--n': size } });
  const root = h('div', { class: `g g-jam ${mode}` }, h('div', { class: 'lot' }, board));
  ctx.stage.append(root);
  return { root, board };
}
function cheer(ctx, board) {
  const [a, b] = shuffle(ctx.rng, PALS);
  board.append(draw(friends(a, b), 'party'));
  ctx.audio.horn();
  ctx.scope.after(900, () => ctx.win(board));
}

function mountOut(ctx, { size, cars }) {
  const { scope, audio, level } = ctx;
  const { board } = lot(ctx, size, 'out');
  const left = cars.map(c => ({ ...c }));
  let driving = 0, lit = [];
  const els = left.map(c => {
    const el = button(scope, {
      class: 'car', style: { '--x': c.x, '--y': c.y },
      'aria-label': `${nameOf(c.c, 1)}, row ${c.y + 1}, column ${c.x + 1}, facing ${FACING[c.d]}`,
    }, () => tap(c, el), draw(carArt(c.c, 1, c.d, true)));
    return el;
  });
  board.append(...els);
  const elOf = c => els[cars.findIndex(o => o.x === c.x && o.y === c.y)];
  const unlit = () => { lit.forEach(el => el.classList.remove('in-way')); lit = []; };
  function tap(c, el) {
    if (!left.includes(c)) return;
    unpoint(els); unlit();
    const way = ahead(c, left, size);
    if (way.length) {
      audio.horn();
      const block = elOf(way[0]);
      block.classList.add('in-way');
      lit = [block];
      scope.after(1600, () => { if (lit[0] === block) unlit(); });
      ctx.tell(`${nameOf(way[0].c, 1)} is in the way. It goes first.`, { say: ctx.baby });
      // Little ones are only shown; from level 1 a blocked tap counts towards a hint.
      if (level > 0) ctx.slip(el); else ctx.busy(el);
      return;
    }
    // Never more than three cars on the move.
    if (driving >= 3) { ctx.busy(el); return; }
    const hadFocus = document.activeElement === el;
    left.splice(left.indexOf(c), 1);
    el.setAttribute('aria-disabled', 'true');
    el.setAttribute('tabindex', '-1');
    el.classList.add('gone');
    const [dx, dy] = DIRS[c.d], steps = dx + dy > 0 ? size - (dx ? c.x : c.y) : (dx ? c.x : c.y) + 1;
    el.style.setProperty('--x', c.x + dx * (steps + 0.5));
    el.style.setProperty('--y', c.y + dy * (steps + 0.5));
    driving++;
    audio.vroom(0.4);
    if (left.length) ctx.good(el);
    if (hadFocus && left.length) elOf(left.find(o => !ahead(o, left, size).length)).focus({ preventScroll: true });
    else if (hadFocus) { board.setAttribute('tabindex', '-1'); board.focus({ preventScroll: true }); }
    scope.after(650, () => { driving--; el.classList.add('away'); });
    if (!left.length) { ctx.guide(null); cheer(ctx, board); } else guide();
  }
  function guide() {
    ctx.guide(step => {
      unpoint(els);
      // The clear car that others are waiting for.
      const free = left.filter(c => !ahead(c, left, size).length);
      const best = free.find(f => left.some(c => ahead(c, left, size).includes(f))) ?? free[0];
      if (!best) return null;
      const el = elOf(best);
      point(scope, step, el, left.map(elOf));
      return { el, answer: step > 2 };
    });
  }
  ctx.tell(level > 0 ? 'Tap a car with a clear road. Get them all out!' : 'Tap a car. Help Pip drive out!');
  guide();
}

function mountSlide(ctx, puzzle) {
  const { scope, audio } = ctx;
  const { size, walls } = puzzle;
  const { root, board } = lot(ctx, size, 'slide');
  if (size > 6) root.classList.add('big');
  const boxes = walls.map(w => {
    const box = draw(PLANTER, 'wall');
    box.style.setProperty('--x', w % size);
    box.style.setProperty('--y', Math.floor(w / size));
    scope.on(box, 'click', () => { audio.tap(); ctx.tell('That flower box never moves.'); });
    return box;
  });
  const cars = puzzle.cars.map(c => ({ ...c }));
  const history = [];
  let picked = -1, done = false, drag = null, dragged = false;
  const exit = draw(frame('<path d="M5 20h24M19 8l12 12-12 12" class="jam-go" fill="none"/>', 40, 40), 'exit');
  exit.style.setProperty('--y', cars[0].lane);
  const spots = h('div', { class: 'spots' });
  const els = cars.map((c, i) => {
    const el = button(scope, { class: `car ${c.h ? 'across' : 'along'}`, style: { '--w': c.h ? c.len : 1, '--l': c.h ? 1 : c.len } },
      () => { if (dragged) dragged = false; else select(i); }, draw(carArt(c.c, c.len, c.h ? 'e' : (i % 2 ? 'n' : 's'))));
    scope.on(el, 'keydown', e => {
      const by = (c.h ? { ArrowLeft: -1, ArrowRight: 1 } : { ArrowUp: -1, ArrowDown: 1 })[e.key];
      if (e.key.startsWith('Arrow')) e.preventDefault();
      if (by) move(i, c.p + by, true);
      else if (e.key === 'Escape') select(-1);
    });
    scope.on(el, 'pointerdown', e => {
      if (done || drag || e.button > 0) return;
      dragged = false;
      const [lo, hi] = range(i);
      drag = { i, lo, hi, at: c.h ? e.clientX : e.clientY, cell: board.getBoundingClientRect().width / size, now: c.p };
      el.setPointerCapture?.(e.pointerId);
    });
    scope.on(el, 'pointermove', e => {
      if (!drag || drag.i !== i) return;
      const by = ((c.h ? e.clientX : e.clientY) - drag.at) / drag.cell;
      if (!dragged && Math.abs(by) < 0.15) return;
      dragged = true;
      el.classList.add('held');
      drag.now = Math.max(drag.lo, Math.min(drag.hi, c.p + by));
      el.style.setProperty(c.h ? '--x' : '--y', drag.now);
    });
    const drop = () => {
      if (!drag || drag.i !== i) return;
      const to = Math.round(drag.now);
      drag = null;
      el.classList.remove('held');
      if (!dragged) return;
      if (to === c.p) place(); else move(i, to);
    };
    scope.on(el, 'pointerup', drop);
    scope.on(el, 'pointercancel', () => { drop(); dragged = false; });   // no click follows a cancel
    return el;
  });
  const undo = button(scope, { class: 'btn quiet undo' }, () => {
    const last = history.pop();
    if (!last || done) { if (last) history.push(last); ctx.busy(undo); return; }
    cars[last.i].p = last.from;
    audio.tap();
    select(-1);
    place();
  }, 'Undo');
  const reset = button(scope, { class: 'btn quiet again' }, () => {
    if (!history.length || done) { ctx.busy(reset); return; }
    puzzle.cars.forEach((c, i) => { cars[i].p = c.p; });
    history.length = 0;
    audio.tap();
    select(-1);
    place();
  }, 'Start again');
  root.append(h('div', { class: 'tools' }, undo, reset));
  board.append(exit, ...boxes, ...els, spots);

  function range(i) {
    const c = cars[i], grid = new Set();
    cars.forEach((o, j) => { if (j !== i) for (let k = 0; k < o.len; k++) grid.add(o.h ? o.lane * size + o.p + k : (o.p + k) * size + o.lane); });
    for (const w of walls) grid.add(w);
    const free = n => !grid.has(c.h ? c.lane * size + n : n * size + c.lane);
    let lo = c.p, hi = c.p;
    while (lo > 0 && free(lo - 1)) lo--;
    while (hi + c.len < size && free(hi + c.len)) hi++;
    return [lo, hi];
  }
  function place() {
    unpoint(els);
    cars.forEach((c, i) => {
      const x = c.h ? c.p : c.lane, y = c.h ? c.lane : c.p;
      els[i].style.setProperty('--x', x);
      els[i].style.setProperty('--y', y);
      const where = c.h ? `row ${y + 1}, columns ${x + 1} to ${x + c.len}, slides left and right` : `column ${x + 1}, rows ${y + 1} to ${y + c.len}, slides up and down`;
      els[i].setAttribute('aria-label', `${nameOf(c.c, c.len)}, ${where}`);
    });
    for (const b of [undo, reset]) b.setAttribute('aria-disabled', String(!history.length));
  }
  function select(i) {
    if (done) return;
    picked = i === picked ? -1 : i;
    els.forEach((el, j) => {
      el.classList.toggle('picked', j === picked);
      el.classList.remove('in-way');
      el.setAttribute('aria-pressed', String(j === picked));
    });
    spots.replaceChildren();
    if (picked < 0) return;
    const c = cars[picked], [lo, hi] = range(picked);
    if (lo === hi) return blocked(picked);
    audio.tap();
    for (let to = lo; to <= hi; to++) {
      if (to === c.p) continue;
      // A spot is the square the front end of the car will cover.
      const at = to < c.p ? to : to + c.len - 1, d = c.h ? (to < c.p ? 'w' : 'e') : (to < c.p ? 'n' : 's');
      const out = picked === 0 && to === size - 2;
      const b = button(scope, {
        class: `spot${out ? ' out' : ''}`, 'data-to': to, style: { '--x': c.h ? at : c.lane, '--y': c.h ? c.lane : at },
        'aria-label': out ? 'Drive Pip to the exit' : `Move ${FACING[d]} ${Math.abs(to - c.p)}`,
      }, () => move(i, to), draw(chevron(d)));
      spots.append(b);
    }
  }
  // Show what is at both ends of a car that cannot move.
  function blocked(i) {
    const c = cars[i];
    cars.forEach((o, j) => {
      const touches = [c.p - 1, c.p + c.len].some(n => n >= 0 && n < size && Array.from({ length: o.len }, (_, k) => k)
        .some(k => (o.h ? o.lane : o.p + k) === (c.h ? c.lane : n) && (o.h ? o.p + k : o.lane) === (c.h ? n : c.lane)));
      els[j].classList.toggle('in-way', j !== i && touches);
    });
    audio.horn();
  }
  function move(i, to, keys = false) {
    if (done) return;
    const c = cars[i], [lo, hi] = range(i);
    if (to < lo || to > hi || to === c.p) {
      select(-1);
      place();
      picked = i; blocked(i); picked = -1;
      nudge(scope, els[i], 'busy-tap', 300);
      return;
    }
    // Sliding the same car again is still one move.
    const last = history.at(-1);
    if (last?.i !== i) history.push({ i, from: c.p });
    c.p = to;
    if (history.at(-1).from === to) history.pop();
    const hadFocus = root.contains(document.activeElement);
    select(-1);
    place();
    if (hadFocus) els[i].focus({ preventScroll: true });
    audio.roll?.(0.25);
    if (i === 0 && to === size - 2) return leave();
    if (!keys) audio.tap();
    guide();
  }
  function leave() {
    done = true;
    ctx.guide(null);
    els[0].setAttribute('aria-disabled', 'true');
    els[0].classList.add('gone');
    for (const b of [undo, reset]) b.setAttribute('aria-disabled', 'true');
    ctx.tell('Pip is out!', { say: false });
    scope.after(300, () => { els[0].style.setProperty('--x', size + 1); audio.vroom(0.5); });
    cheer(ctx, board);
  }
  function guide() {
    ctx.guide(step => {
      if (done || drag) return null;
      const best = solve(cars, size, walls);
      if (!best) return null;
      const el = els[best.i];
      if (picked !== best.i) select(-1);
      unpoint(els);
      point(scope, step, el, els);
      if (step < 2) return el;
      if (step > 2) { move(best.i, best.to); return { el: els[best.i], answer: true }; }
      if (picked !== best.i) select(best.i);
      const goal = [...spots.children].find(b => +b.getAttribute('data-to') === best.to);
      if (goal) point(scope, 1, goal);
      return goal ? [el, goal] : el;
    });
  }
  place();
  ctx.tell(walls.length ? 'Flower boxes stay put. Move cars to free Pip.' : 'Tap a car, then its new spot. Free red Pip.');
  guide();
}

export default {
  id: 'jam',
  title: 'Out You Go!',
  family: 'cars',
  place: 'Honk Honk Car Park',
  skill: 'Works out which car must move first so the others can leave. Later, plans several moves ahead.',
  tip: 'Line up toy cars in a box lid and take turns driving them out without a bump.',
  free: false,
  top: 16,
  voice: 'cars',
  paper: 'cars',
  close: 'Every car is on its way. Good planning!',
  ask: 'Which car had to go first?',

  make(level, rng) {
    const l = Math.max(0, Math.floor(level));
    return fresh(`jam${l}`, () => (l < 1 ? lane(rng) : l < 5 ? jumble(rng, l) : park(rng, l)));
  },

  verify(puzzle, level) {
    const l = Math.max(0, Math.floor(level));
    const fail = why => { throw new Error(`jam: ${why}`); };
    const { mode, size, cars, moves } = puzzle ?? {};
    if (mode !== (l < 5 ? 'out' : 'slide') || !Array.isArray(cars)) fail('wrong kind');
    const taken = new Set();
    const take = (x, y, n) => {
      if (!(x >= 0 && y >= 0 && x < n && y < n) || taken.has(y * n + x)) fail('cars overlap or leave the car park');
      taken.add(y * n + x);
    };
    if (mode === 'out') {
      if (size !== (l < 1 ? 3 : OUT[l][0]) || (l > 0 ? cars.length !== OUT[l][1] : cars.length < 2 || cars.length > 3)) fail('wrong number of cars');
      for (const c of cars) {
        if (!DIRS[c.d] || !(c.c === 'pip' || PAINT[c.c])) fail('unknown car');
        take(c.x, c.y, size);
      }
      if (!waves(cars, size)) fail('the cars block each other for ever');
      if (l < 1) {
        const pip = cars.find(c => c.c === 'pip'), across = 'ew'.includes(pip?.d);
        if (!pip || cars.some(c => c.d !== pip.d || (across ? c.y !== pip.y : c.x !== pip.x))) fail('not one lane');
        if (ahead(pip, cars, size).length !== cars.length - 1) fail('Pip is not at the back');
      }
      return true;
    }
    const n = sizeAt(l), { walls } = puzzle;
    if (size !== n || !Array.isArray(walls) || (l < 11 ? walls.length : walls.length < 1)) fail('wrong car park');
    for (const w of walls) take(w % n, Math.floor(w / n), n);
    for (const c of cars) {
      if (![2, 3].includes(c.len) || !(c.c === 'pip' || PAINT[c.c])) fail('unknown vehicle');
      for (let k = 0; k < c.len; k++) take(c.h ? c.p + k : c.lane, c.h ? c.lane : c.p + k, n);
    }
    const [pip] = cars;
    if (pip?.c !== 'pip' || !pip.h || pip.len !== 2 || !(n === 7 ? [3] : [2, 3]).includes(pip.lane)) fail('Pip is missing');
    if (cars.some((c, i) => i && c.h && c.lane === pip.lane)) fail('a car shares Pip\'s row');
    const found = explore(cars, n, walls).far[0], [lo, hi] = band(l);
    if (found !== moves || found < lo || found > hi) fail(`needs ${found} moves, not ${lo} to ${hi}`);
    return true;
  },

  mount(ctx, puzzle) {
    (puzzle.mode === 'slide' ? mountSlide : mountOut)(ctx, puzzle);
  },

  scene: () => sceneArt('The cars drive out of the car park while friends wave',
    at2(palArt('lion'), 40, 104) + at2(palArt('turtle'), 260, 104)
    + ['pip', 0, 3].map((c, i) => `<svg x="${110 + i * 34}" y="${96 + i * 44}" width="112" height="56" viewBox="0 0 200 100">${carArt(c, 2).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`).join('')),

  art: () => frame(`<rect x="4" y="4" width="92" height="92" rx="16" class="f-sand"/>`
    + [['pip', 10, 36, 'e'], [0, 52, 10, 'n'], [1, 56, 54, 's']].map(([c, x, y, d]) =>
      `<svg x="${x}" y="${y}" width="36" height="36" viewBox="0 0 100 100">${carArt(c, 1, d).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`).join(''), 100, 100),
};
