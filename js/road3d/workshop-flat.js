// The same workshop drawn flat, for a device without WebGL. Same interface as the 3D one.
import { FLUIDS } from './workshop-jobs.js';

const PAINT = { red: 'f-red', sea: 'f-sea', sun: 'f-sun', leaf: 'f-leaf', plum: 'f-plum', pink: 'f-pink' };
const LIFT = { down: 0, touch: 12, up: 70 };
const CAP = { oil: [215, 128], coolant: [82, 130], washer: [325, 175] };
const CAPC = { oil: 'f-sun', coolant: 'f-pink', washer: 'f-sea' };

const rect = (x, y, w, h, c, r = 6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${c}"/>`;
const circle = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" class="${c}"/>`;
const nutAt = (cx, cy, i, n, r) => [cx + Math.sin(i / n * Math.PI * 2) * r, cy - Math.cos(i / n * Math.PI * 2) * r];
const STUD_R = 76; // wide enough apart for a ring on each, on the smallest screen
const nutDraw = ([x, y]) => circle(x, y, 13, 'f-ink') + circle(x, y, 9, 'f-foam') + circle(x, y, 3, 'f-ink');

export function createFlat(box, job) {
  let state = null, view = '', gone = false;
  const wheelY = () => 165;
  const tray = i => [330, 66 + i * 36];
  const boltAt = i => [262, wheelY() + (i ? 44 : -44)];
  const lift = () => LIFT[state.lift];
  const carY = () => 214 - lift();

  function car() {
    const y = carY(), front = job.wheel === 0, wx = front ? 292 : 108, other = front ? 108 : 292, out = front ? -1 : 1;
    const wheel = (x, c) => (state.wheel === 'off' && x === wx ? circle(x, y + 8, 13, 'f-stone')
      : state.wheel === 'flat' && x === wx ? `<ellipse cx="${x}" cy="${y + 16}" rx="34" ry="24" class="${c}"/>` + circle(x, y + 16, 13, 'f-foam')
        : circle(x, y + 8, 30, c) + circle(x, y + 8, 13, 'f-foam'));
    // The scissor lift: crossed legs from the floor to a deck under the car.
    const top = gone ? 244 : y; // folded flat once the car has left it
    const leg = (a, b) => `<path d="M${a} 252h12L${b + 12} ${top}h-12z" class="f-sea"/>`;
    return rect(0, 252, 400, 48, 'f-stone', 0) + leg(130, 258) + leg(258, 130)
      + rect(122, 250, 156, 8, 'f-ink', 2) + rect(112, top - 8, 176, 10, 'f-sun', 2)
      + (gone ? '<g class="ws-leave">' : '')
      + rect(58, y - 52, 284, 46, PAINT[job.paint], 18) + rect(110, y - 96, 165, 52, PAINT[job.paint], 22)
      + rect(124, y - 86, 62, 30, 'f-sky') + rect(198, y - 86, 62, 30, 'f-sky')
      + wheel(wx, 'f-ink') + wheel(other, 'f-ink')
      + (gone ? '</g>' : '')
      + (state.chock && !gone ? `<path d="M${other + out * 46} 252H${other + out * 14}L${other + out * 22} 232z" class="f-amber"/>` : `<path d="M180 270h34v-24z" class="f-amber"/>`)
      + (state.wheel === 'off' ? circle(200, 270, 26, 'f-ink') + circle(200, 270, 11, 'f-foam') : '');
  }

  function wheel() {
    const cy = wheelY(), n = state.nuts.length;
    let out = rect(0, 0, 400, 300, PAINT[job.paint], 0) + circle(180, cy, 128, 'f-ink');
    const hasTyre = job.faults.includes('tyre');
    if (state.wheel === 'off') {
      out += circle(180, cy, 100, 'f-stone') + circle(180, cy, 30, 'f-ink');
      for (let i = 0; i < n; i++) { const [x, y] = nutAt(180, cy, i, n, STUD_R); out += circle(x, y, 6, 'f-foam'); }
    } else {
      const flat = state.wheel === 'flat';
      out += `<ellipse cx="180" cy="${flat ? cy + 12 : cy}" rx="${flat ? 122 : 114}" ry="${flat ? 100 : 114}" class="f-ink"/>`
        + circle(180, cy, 88, 'f-stone') + circle(180, cy, 24, 'f-foam');
      state.nuts.forEach((s, i) => {
        out += s === 'off' ? circle(...nutAt(180, cy, i, n, STUD_R), 6, 'f-foam') : nutDraw(nutAt(180, cy, i, n, s === 'tight' ? STUD_R : STUD_R + 4));
      });
    }
    // Nuts wait in a tray on a stand.
    if (state.nuts.includes('off')) {
      const last = tray(state.nuts.length - 1)[1];
      out += rect(326, last, 8, 300 - last, 'f-stone', 2) + rect(311, 46, 38, last - 26, 'f-foam', 8);
    }
    state.nuts.forEach((s, i) => { if (s === 'off') out += nutDraw(tray(i)); });
    if (job.faults.includes('brakes') && state.wheel === 'off') {
      const off = state.caliper === 'off';
      if (state.pads === 'worn') out += rect(250, cy - 22, 7, 44, 'f-wood', 2);
      if (state.pads === 'out') out += rect(330, 230, 7, 44, 'f-wood', 2);
      if (state.pads === 'new') out += rect(246, cy - 22, 16, 44, 'f-plum', 3);
      out += rect(off ? 250 : 242, off ? 38 : cy - 50, 42, 100, 'f-red', 12);
      state.bolts.forEach((b, i) => { const [x, y] = b === 'out' ? [300 + i * 36, 260] : [262, (off ? 88 : cy) + (i ? 44 : -44)]; out += circle(x, y, 11, 'f-sun') + circle(x, y, 4, 'f-ink'); });
    }
    if (hasTyre && (state.wheel === 'off')) out += circle(40, 268, 30, 'f-ink');
    if (state.wrench) out += rect(300, 200, 14, 80, 'f-foam') + rect(294, 262, 26, 30, 'f-ink');
    return out;
  }

  function bay() {
    let out = rect(0, 0, 400, 300, 'f-stone', 0) + rect(24, 70, 352, 208, 'f-ink', 18)
      + rect(150, 120, 130, 110, 'f-stone') + rect(52, 110, 62, 66, 'f-foam') + rect(298, 152, 58, 60, 'f-sea')
      + rect(268, 82, 96, 62, state.battery === 'flat' ? 'f-wood' : state.battery === 'out' ? 'f-ink' : 'f-leaf');
    if (state.battery === 'out') out += rect(8, 232, 96, 58, 'f-wood');
    for (const [which, x] of [['neg', 290], ['pos', 344]]) {
      const y = state.clamp[which] ? 92 : 50;
      out += circle(x, y, 17, which === 'pos' ? 'f-red' : 'f-ink') + rect(x - 8, y - 2, 16, 4, 'f-foam', 1) + (which === 'pos' ? rect(x - 2, y - 8, 4, 16, 'f-foam', 1) : '');
    }
    for (const f of FLUIDS) {
      const [x, y] = CAP[f];
      out += circle(x, y, 17, 'f-ink');
      out += state.cap[f] ? circle(x, y, 18, CAPC[f]) + rect(x - 14, y - 4, 28, 8, 'f-foam') : circle(x + 36, y - 30, 16, CAPC[f]);
    }
    if (state.done.includes('dip') || (state.dipped && !state.bottle && state.cap.oil)) out += rect(178, 150, 7, 90, 'f-foam', 2) + circle(181, 148, 12, 'f-sun');
    else out += circle(181, 196, 12, 'f-sun');
    if (state.bottle) { const [x, y] = CAP[state.bottle]; out += `<g transform="rotate(-40 ${x + 34} ${y - 52})">${rect(x + 18, y - 82, 34, 62, CAPC[state.bottle])}</g>`; }
    if (job.faults.includes('coolant') && !state.cool && state.cap.coolant) out += circle(70, 92, 11, 'f-foam') + circle(92, 72, 15, 'f-foam') + circle(76, 46, 18, 'f-foam');
    out += state.bonnet ? rect(24, 4, 228, 26, PAINT[job.paint], 8) : rect(24, 40, 352, 30, PAINT[job.paint], 10);
    if (!state.bonnet) out += rect(24, 70, 352, 208, PAINT[job.paint], 18) + rect(80, 100, 240, 10, 'f-ink');
    return out;
  }

  function where(id) {
    const [verb, arg] = id.split(':');
    const i = Number(arg), cy = wheelY();
    const nut = () => nutAt(180, cy, i, state.nuts.length, STUD_R);
    const caliper = () => [263, state.caliper === 'off' ? 88 : cy];
    const map = {
      chock: () => (state.chock ? [job.wheel === 0 ? 78 : 322, 240] : [198, 258]),
      up: () => [200, carY() - 40], down: () => [200, carY() - 40], touch: () => [200, carY() - 40],
      loosen: nut, off: nut, on: nut, tight: nut,
      'wheel-off': () => [180, cy], 'wheel-on': () => [180, cy],
      'bolt-off': () => boltAt(i), 'bolt-on': () => boltAt(i),
      'caliper-off': caliper, 'caliper-on': caliper,
      'pads-out': () => [254, cy], 'pads-in': () => [254, cy],
      'bonnet-open': () => [200, 170], 'bonnet-close': () => [138, 18],
      cool: () => CAP.coolant, dip: () => [181, 180],
      'cap-off': () => CAP[arg], 'cap-on': () => [CAP[arg][0] + 36, CAP[arg][1] - 30], pour: () => CAP[arg],
      'clamp-off': () => [arg === 'neg' ? 290 : 344, 92], 'clamp-on': () => [arg === 'neg' ? 290 : 344, 50],
      'battery-out': () => [316, 120], 'battery-in': () => [316, 120],
    };
    return map[verb]?.() ?? null;
  }

  function paint() {
    const inner = view === 'wheel' ? wheel() : view === 'car' ? car() : bay();
    // The battery view is the same bench, seen closer.
    const vb = view === 'battery' ? '210 20 190 190' : '0 0 400 300';
    box.innerHTML = `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">${inner}</svg>`;
  }

  return {
    kind: 'flat',
    onResize: null,
    show(next, v, settled) { state = next; view = v; paint(); settled?.(); },
    pouring() {},
    // The ending: the fixed car drives off to the side. Says how long it takes, in milliseconds.
    leave() {
      gone = true;
      paint();
      const calm = document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (calm) return 900;
      box.querySelector('.ws-leave')?.animate?.([{ transform: 'translateX(0)' }, { transform: 'translateX(420px)' }], { duration: 2000, easing: 'ease-in', fill: 'forwards' });
      return 2400;
    },
    spot(id) {
      const p = state && where(id);
      if (!p) return null;
      const [vx, vy, vw, vh] = view === 'battery' ? [210, 20, 190, 190] : [0, 0, 400, 300];
      const W = box.clientWidth, H = box.clientHeight, k = Math.min(W / vw, H / vh);
      return { x: (W - vw * k) / 2 + (p[0] - vx) * k, y: (H - vh * k) / 2 + (p[1] - vy) * k };
    },
  };
}
