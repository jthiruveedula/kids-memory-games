// Count My Wheels!  Skill: counting, one number word for each thing.
// Core loop: tap a wheel, it pops onto the next empty hub and one dot fills.
// Machine: a jacked-up Pip (with a picnic trailer for three) waiting for wheels, then a horn.
// Feedback: a rising note and the spoken count; the spare wheel is politely sent home.
// Ramp: level 0 = one or two wheels; level 1 = two or three; level 2 = two or three and a spare to send back.
import { h, draw, button, nudge, pic } from '../engine/dom.js';
import { shuffle, int } from '../engine/random.js';
import { art as frame, pipArt, palArt, wheelArt, sceneArt, at2, point, unpoint, fresh, PALS } from '../pals.js';
import { busy, nearTap } from './park.js';

const WORDS = ['One', 'Two', 'Three'];
const HUBS = ['star', 'heart'];
const HORN = '<path d="M14 40h18l34-22v64L32 60H14Z" class="f-amber"/><path d="M76 32q14 18 0 36M86 22q22 28 0 56" class="s-ink" fill="none" stroke-width="6" stroke-linecap="round"/>';

// The car, its empty hubs, and two friends waiting out of sight.
function machine(hubs, friends, sun) {
  const n = hubs.length;
  const long = n > 2;
  const w = long ? 340 : 196;
  const px = long ? 165 : 18;
  // With only one wheel to find, the back one is already on.
  const xs = long ? [76, px + 40, px + 120] : n === 2 ? [px + 40, px + 120] : [px + 120];
  const already = n === 1 ? wheelArt(px + 40, 170, 20, hubs[0]) : '';
  const trailer = long
    ? '<path d="M140 150h40" class="s-wood" stroke-width="7"/><rect x="10" y="128" width="132" height="40" rx="10" class="f-wood"/>'
      + '<path d="M16 142h120" class="s-sand" stroke-width="4"/>'
    : '';
  const slots = xs.map((x, i) => `<circle cx="${x}" cy="170" r="19" class="f-foam s-ink slot" stroke-width="3" stroke-dasharray="7 6"/>`
    + `<g class="fitted">${wheelArt(x, 170, 20, hubs[i])}</g>`).join('');
  const party = `<g class="party">${at2(palArt(friends[0]), w / 2 - 88, 0, 0.75)}${at2(palArt(friends[1]), w / 2 + 14, 0, 0.75)}</g>`;
  const sky = `<circle cx="${[16, w / 2, w - 16][sun]}" cy="16" r="12" class="f-sun"/>`;
  return frame(sky + `<path d="M4 194h${w - 8}" class="s-moss" stroke-width="8" stroke-linecap="round"/>`
    + `<g class="rig">${party}${trailer}${at2(pipArt({ wheels: false }), px, 80)}${already}${slots}</g>`, w, 200);
}

export default {
  id: 'wheels',
  title: 'Count My Wheels!',
  family: 'cars',
  place: "Pip's Workbench",
  skill: 'Puts one wheel in each space while hearing the count. Later, up to three wheels, with a spare to leave out.',
  tip: 'Count the wheels on a toy car together, touching each one once.',
  free: false,
  top: 2,
  voice: 'cars',
  paper: 'cars',
  close: 'All the wheels are on. Good rolling!',
  ask: 'What else at home has wheels?',

  make(level, rng) {
    return fresh(`wheels${level}`, () => {
      const count = level < 1 ? int(rng, 1, 2) : int(rng, 2, 3);
      const spare = level >= 2 ? 1 : 0;
      return {
        count,
        tray: Array.from({ length: count + spare }, () => HUBS[int(rng, 0, 1)]),
        friends: shuffle(rng, PALS).slice(0, 2),
        sun: int(rng, 0, 2),
      };
    });
  },

  verify({ count, tray, friends, sun }, level) {
    if (![0, 1, 2].includes(sun)) throw new Error('wheels: wrong sky');
    if (!(level < 1 ? [1, 2] : [2, 3]).includes(count)) throw new Error('wheels: wrong count');
    if (tray?.length !== count + (level >= 2 ? 1 : 0) || tray.some(x => !HUBS.includes(x))) throw new Error('wheels: wrong tray');
    if (friends?.length !== 2 || friends[0] === friends[1] || friends.some(f => !PALS.includes(f))) throw new Error('wheels: wrong friends');
    return true;
  },

  mount(ctx, { count, tray, friends, sun }) {
    const { scope, audio } = ctx;
    // Every wheel fits every hub, so no tap on the tray can be wrong.
    let on = 0, phase = 'fit';
    const scene = h('div', { class: 'scene' }, draw(machine(tray.slice(0, count), friends, sun)));
    const fitted = [...(scene.querySelectorAll?.('.fitted') ?? [])];
    const dots = h('div', { class: 'dots', 'aria-hidden': 'true' }, Array.from({ length: count }, () => h('span', { class: 'dot' })));
    const wheels = tray.map(hub => button(scope, { class: 'wheel', 'aria-label': 'Wheel' }, el => take(el), draw(frame(wheelArt(20, 20, 20, hub), 40, 40))));
    const bench = h('div', { class: 'bench' }, wheels);
    const root = h('div', { class: `g g-wheels hubs-${count}` }, scene, dots, bench);
    ctx.stage.append(root);
    nearTap(scope, root);
    // Tapping the car or the dots is answered too.
    scope.on(scene, 'click', () => busy(ctx, dots));
    ctx.tell('Pip needs wheels. Tap a wheel!');
    const left = () => wheels.filter(w => !w.classList.contains('used'));
    const guide = () => ctx.guide(step => {
      const next = left()[0];
      point(scope, step, next, left());
      return next;
    });
    guide();

    function take(el) {
      if (el.classList.contains('used') || phase === 'done') return busy(ctx, el);
      if (phase === 'spare') return sendBack(el);
      if (phase !== 'fit') return busy(ctx, el);
      el.classList.add('used');
      el.setAttribute('aria-disabled', 'true');
      unpoint(wheels);
      fitted[on]?.classList.add('on');
      dots.children[on].classList.add('on');
      if (audio.count) audio.count(on + 1); else audio.note(on, 0.4);
      ctx.tell(`${WORDS[on]}!`);
      on++;
      if (on < count) return guide();
      ctx.guide(null);
      if (left().length) {
        phase = 'spare';
        scope.after(900, () => {
          ctx.tell('All full! Tap the spare wheel home.');
          guide();
        });
        return;
      }
      scope.after(800, horn);
    }

    function sendBack(el) {
      phase = 'wait';
      ctx.guide(null);
      unpoint(wheels);
      el.classList.add('used', 'home');
      el.setAttribute('aria-disabled', 'true');
      audio.roll(0.7);
      ctx.tell('No thank you, wheel. Bye bye!');
      scope.after(900, horn);
    }

    function horn() {
      phase = 'horn';
      const b = button(scope, { class: 'horn', 'aria-label': 'Horn' }, go, draw(frame(HORN, 100, 100)));
      bench.replaceChildren(b);
      ctx.tell('Ready! Tap the horn.');
      ctx.guide(step => { point(scope, step, b); return b; });
      if (document.activeElement === ctx.stage) b.focus({ preventScroll: true });
    }

    function go(el) {
      if (phase !== 'horn') return busy(ctx, el);
      phase = 'done';
      ctx.guide(null);
      audio.horn();
      nudge(scope, el, 'hint', 1000);
      root.classList.add('won');
      ctx.tell('Beep beep! Off we go!');
      scope.after(1300, () => ctx.win(scene));
    }
  },

  art: () => frame(at2(pipArt(), 0, 0), 160, 112),
  scene: () => sceneArt('Pip rolling along with two friends', at2(palArt('giraffe'), 40, 96) + at2(pipArt(), 135, 114) + at2(palArt('turtle'), 300, 96)),
};
