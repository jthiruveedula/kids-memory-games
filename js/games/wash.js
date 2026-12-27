// Wash, Fuel, GO!  Skill: doing steps in the right order (first, next, last).
// Core loop: look at the picture cards, then tap each station while Pip rolls to it.
// Machine: a wash-and-go station; bubbles, drops, a basket and a leaf flag do the work.
// Feedback: a step out of turn gives a story reason; a finished card gets a tick.
// Ramp: level 0 = 2 steps, one shown at a time; level 1 = two jobs then GO, in today's order;
// level 2 = three jobs then GO.
import { h, draw, button, nudge, pic } from '../engine/dom.js';
import { shuffle, one, sample } from '../engine/random.js';
import { art as frame, pipArt, palArt, sceneArt, at2, point, unpoint, fresh, PALS } from '../pals.js';
import { busy, host, nearTap } from './park.js';

const circles = (list, cls) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`).join('');
export const STEPS = {
  wash: {
    word: 'wash', done: 'Splish splash! All clean.', sound: 'splash',
    art: '<path d="M12 56h76l-8 30q-2 8-12 8H32q-10 0-12-8Z" class="f-sea"/><rect x="6" y="50" width="88" height="10" rx="5" class="f-wood"/>',
    fx: circles([[28, 40, 9], [50, 30, 12], [72, 40, 8]], 'f-foam'),
  },
  fuel: {
    word: 'fuel', done: 'Glug, glug, glug. All full.', sound: 'bounce',
    art: '<rect x="22" y="22" width="44" height="72" rx="10" class="f-amber"/><rect x="31" y="32" width="26" height="22" rx="5" class="f-foam"/>'
      + '<path d="M66 40h10q10 0 10 12v20" class="s-ink" fill="none" stroke-width="6" stroke-linecap="round"/>',
    fx: [[82, 84], [72, 70], [86, 62]].map(([x, y]) => `<path d="M${x} ${y - 12}q9 12 0 15-9-3 0-15Z" class="f-sun"/>`).join(''),
  },
  basket: {
    word: 'snacks', done: 'Grapes in the basket. Yum!', sound: 'bounce',
    art: '<path d="M22 52q28-48 56 0" class="s-wood" fill="none" stroke-width="7"/><path d="M12 52h76l-10 40H22Z" class="f-wood"/><path d="M18 68h64M22 80h56" class="s-sand" stroke-width="4"/>',
    fx: circles([[38, 46, 9], [54, 46, 9], [46, 34, 9], [64, 38, 8]], 'f-plum'),
  },
  go: {
    word: 'go', done: 'Beep beep! Off we go!', sound: 'horn',
    art: '<path d="M26 94V10" class="s-wood" stroke-width="7" stroke-linecap="round"/><path d="M30 14q34-10 60 18-26 28-60 18Z" class="f-leaf"/><rect x="12" y="88" width="30" height="9" rx="4" class="f-wood"/>',
    fx: circles([[56, 70, 7], [74, 66, 9], [90, 72, 6]], 'f-sun'),
  },
};
const stepArt = id => frame(`${STEPS[id].art}<g class="fx">${STEPS[id].fx}</g>`, 100, 100);
const SPOTS = [[30, 66, 9], [44, 78, 7], [104, 56, 10], [120, 70, 8], [70, 30, 7], [58, 60, 8], [92, 76, 9]];
const mud = muck => `<g class="mud">${circles(muck.map(i => SPOTS[i]), 'f-wood')}</g>`;
// What the youngest is told when the first job is the only one before GO.
const ASK = { wash: 'Pip is muddy. Tap the wash tub.', fuel: 'Pip is empty. Tap the fuel pump.', basket: 'Picnic time! Tap the basket.', go: 'All ready. Tap the flag!' };
const JOBS = ['wash', 'fuel', 'basket'];
// The machine: one bay per step, each 200 x 220, with a back layer behind Pip and a front layer over him.
const box = (inner, cls) => frame(inner, 200, 220, cls).replace('<svg ', '<svg preserveAspectRatio="xMidYMax meet" ');
const belt = '<rect x="-200" y="199" width="600" height="14" rx="7" class="f-stone"/>'
  + Array.from({ length: 9 }, (_, i) => `<circle cx="${12 + i * 22}" cy="206" r="4" class="f-ink"/>`).join('');
const gate = cls => `<path d="M8 200V26M192 200V26" class="s-wood" fill="none" stroke-width="9"/><rect x="2" y="14" width="196" height="22" rx="10" class="${cls}"/>`;
const brush = x => `<rect x="${x + 9}" y="34" width="6" height="34" class="f-stone"/><rect x="${x}" y="62" width="24" height="100" rx="12" class="f-sea"/>`
  + `<path d="M${x} 80h24M${x} 102h24M${x} 124h24M${x} 146h24" class="s-ink" stroke-width="3"/>`;
const BAYS = {
  wash: {
    back: gate('f-sea') + [50, 100, 150].map(x => `<rect x="${x - 10}" y="34" width="20" height="12" rx="4" class="f-stone"/>`).join(''),
    front: `<g class="brush left">${brush(2)}</g><g class="brush right">${brush(174)}</g>`
      + `<g class="spray">${[[52, 62], [74, 82], [100, 56], [126, 80], [150, 64], [88, 104], [118, 110]].map(([x, y]) => `<path d="M${x} ${y - 10}q8 12 0 15-8-3 0-15Z" class="f-sea"/>`).join('')}</g>`
      + `<g class="suds">${circles([[40, 150, 13], [62, 168, 10], [104, 92, 11], [140, 156, 14], [166, 134, 9], [96, 176, 12]], 'f-foam')}</g>`
      + '<path d="M4 188h192l-10 26H14Z" class="f-sea"/>' + circles([[30, 188, 8], [52, 190, 6], [150, 188, 9], [172, 191, 6]], 'f-foam'),
  },
  fuel: {
    back: gate('f-amber') + '<rect x="18" y="40" width="54" height="160" rx="10" class="f-amber"/><rect x="28" y="50" width="34" height="34" rx="6" class="f-foam"/>'
      + '<rect class="gauge f-leaf" x="33" y="54" width="24" height="26" rx="4"/>',
    front: '<g class="hose"><path d="M66 62q34 4 6 70" class="s-ink" fill="none" stroke-width="7" stroke-linecap="round"/><rect x="56" y="126" width="24" height="12" rx="5" class="f-ink"/></g>',
  },
  basket: {
    back: gate('f-plum') + '<path d="M100 36v12" class="s-ink" stroke-width="5"/>',
    front: '<g class="drop"><path d="M76 66q24-38 48 0" class="s-wood" fill="none" stroke-width="6"/>'
      + circles([[86, 62, 9], [101, 60, 10], [115, 63, 9]], 'f-plum') + '<path d="M70 66h60l-8 30H78Z" class="f-wood"/></g>',
  },
  go: {
    back: gate('f-leaf') + [0, 1, 2, 3, 4, 5].map(i => `<path d="M${18 + i * 29} 36h26l-13 28Z" class="${i % 2 ? 'f-sun' : 'f-leaf'}"/>`).join(''),
    front: '',
  },
};
const car = muck => box(belt + `<g transform="translate(12 82) scale(1.1)">${pipArt()}${muck ? mud(muck) : ''}</g>`);
// Everybody stacked in a silly tower on top of Pip, in a new order each round.
const tower = (who = PALS) => frame(at2(pipArt(), 0, 180) + at2(palArt(who[0]), 34, 100, 0.8) + at2(palArt(who[1]), 44, 40, 0.65)
  + at2(palArt(who[2]), 52, 0, 0.45) + at2(palArt(who[3]), 98, 130, 0.5), 160, 292);
const cap = s => s[0].toUpperCase() + s.slice(1);

export default {
  id: 'wash',
  title: 'Wash, Fuel, GO!',
  family: 'cars',
  place: 'Leaf Lane Station',
  skill: 'Practises doing things in order: first, next, last. More steps as it gets harder.',
  tip: 'At bath time, ask what comes first, what comes next and what comes last.',
  free: false,
  top: 2,
  voice: 'cars',
  paper: 'cars',
  close: 'Pip is clean and home again.',
  ask: 'What do you do first in the morning?',

  make(level, rng) {
    return fresh(`wash${level}`, () => {
      const jobs = level < 1 ? 1 : level >= 2 ? 3 : 2;
      const steps = [...shuffle(rng, JOBS).slice(0, jobs), 'go'];
      return {
        steps,
        stations: shuffle(rng, steps),
        muck: sample(rng, SPOTS.map((_, i) => i), 4),
        friends: shuffle(rng, PALS),
      };
    });
  },

  verify({ steps, stations, muck, friends }, level) {
    const jobs = level < 1 ? 1 : level >= 2 ? 3 : 2;
    if (steps?.length !== jobs + 1 || steps[jobs] !== 'go' || new Set(steps).size !== steps.length
      || steps.slice(0, jobs).some(s => !JOBS.includes(s))) throw new Error('wash: steps are wrong');
    if (stations?.length !== steps.length || steps.some(s => !stations.includes(s))) throw new Error('wash: a station is missing');
    if (muck?.length !== 4 || new Set(muck).size !== 4 || muck.some(i => !SPOTS[i])) throw new Error('wash: wrong mud');
    if (friends?.length !== PALS.length || new Set(friends).size !== PALS.length || friends.some(f => !PALS.includes(f))) throw new Error('wash: wrong friends');
    return true;
  },

  mount(ctx, { steps, stations, muck, friends }) {
    const { scope, audio } = ctx;
    const single = ctx.level < 1;
    let at = 0, working = true;
    const cards = steps.map((s, i) => h('li', { class: 'card', 'aria-label': `Step: ${STEPS[s].word}` },
      draw(stepArt(s)), i ? h('span', { class: 'then', 'aria-hidden': 'true' }) : null));
    const pip = draw(car(steps.includes('wash') ? muck : null), 'car');
    const strip = side => h('div', { class: `strip ${side}` }, steps.map(s => h('div', { class: `bay ${s}` }, draw(box(BAYS[s][side])))));
    const back = strip('back'), front = strip('front');
    const lane = h('div', { class: 'lane', 'aria-hidden': 'true' }, back, pip, front);
    lane.style.setProperty('--n', String(steps.length));
    const buttons = stations.map(s => button(scope, { class: 'station', 'aria-label': cap(STEPS[s].word), 'data-step': s }, el => choose(s, el), draw(stepArt(s))));
    const row = h('div', { class: 'stations' }, buttons);
    const pipHost = host(scope, el => replay(el));
    const root = h('div', { class: `g g-wash steps-${steps.length}` }, h('ol', { class: 'cards' }, cards), lane, row, pipHost);
    ctx.stage.append(root);
    // Pip in the bay answers a tap by showing the order again.
    scope.on(lane, 'click', () => replay(lane));
    nearTap(scope, root);
    ctx.guide(null);
    intro();

    // Only the card and station of the step in hand are on show for the youngest.
    function paint() {
      cards.forEach((c, i) => {
        c.classList.toggle('done', i < at);
        c.classList.toggle('now', i === at);
        c.classList.toggle('unseen', single && i > at);
      });
      buttons.forEach(b => b.classList.toggle('unseen', single && b.dataset.step !== steps[at]));
    }

    // The order is shown card by card; taps cannot hurry it.
    async function intro() {
      working = true;
      paint();
      if (single) {
        ctx.tell(ASK[steps[0]]);
        nudge(scope, cards[at], 'hint', 1000);
      } else {
        ctx.tell(`${cap(steps.map(s => STEPS[s].word).join(', then '))}!`);
        for (let i = 0; i < cards.length; i++) {
          cards.forEach((c, j) => c.classList.toggle('now', i === j));
          audio.note(i, 0.3);
          await scope.wait(900);
        }
        paint();
      }
      working = false;
      guide();
    }
    function replay(el) {
      if (working || at >= steps.length) return busy(ctx, el);
      ctx.guide(null);
      unpoint([...buttons, row]);
      intro();
    }

    function guide() {
      ctx.guide(step => {
        const target = buttons.find(b => b.dataset.step === steps[at]);
        // With one station on show there is nothing to give away.
        if (single) { point(scope, step, target); return target; }
        if (step < 2) { point(scope, step, row); return row; }
        point(scope, step, target, buttons, () => nudge(scope, cards[at], 'hint', 1000));
        return { el: target, answer: true };
      });
    }

    async function choose(s, el) {
      if (working || el.classList.contains('unseen') || el.getAttribute('aria-disabled')) return busy(ctx, el);
      const want = steps[at];
      if (s !== want) {
        ctx.slip(el);
        ctx.tell(`Not yet. ${ASK[want]}`);
        nudge(scope, pip, 'cough', 600);
        return;
      }
      working = true;
      ctx.guide(null);
      unpoint([...buttons, row]);
      lane.style.setProperty('--at', String(at));
      lane.classList.add('rolling');
      audio.roll(0.8, true);
      await scope.wait(at ? 900 : 300);
      lane.classList.remove('rolling');
      const bay = [back.children[at], front.children[at]];
      bay.forEach(x => x?.classList.add('working'));
      el.classList.add('working');
      if (s === 'go') lane.classList.add('away');
      audio[STEPS[s].sound](1);
      if (s === 'wash') root.classList.add('clean');
      ctx.tell(STEPS[s].done);
      ctx.good(el);
      await scope.wait(s === 'go' ? 900 : 1300);
      el.classList.remove('working');
      bay.forEach(x => x?.classList.replace('working', 'used'));
      el.classList.add('used');
      el.append(pic('check', 'tick'));
      el.setAttribute('aria-disabled', 'true');
      cards[at].append(pic('check', 'tick'));
      at++;
      if (at < steps.length) {
        paint();
        working = false;
        guide();
        return;
      }
      cards.forEach(c => { c.classList.add('done'); c.classList.remove('now'); });
      lane.replaceChildren(draw(tower(friends), 'tower'));
      root.classList.add('won');
      pipHost.remove();
      scope.after(1200, () => ctx.win(lane));
    }
  },

  art: () => frame(`${at2(STEPS.wash.art, 0, 20, 0.7)}${at2(pipArt(), 44, 20, 0.7)}`, 160, 110),
  scene: () => sceneArt('Friends stacked in a silly tower on Pip', at2(tower(), 130, 6, 0.8) + at2(STEPS.basket.art, 280, 150, 0.8)),
};
