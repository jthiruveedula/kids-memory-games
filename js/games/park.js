// Park Pip!  Skill: remembering where something went, over a short wait.
// Core loop: Pip hosts; watch a friend roll into a garage, the covers close, tap the right door.
// Machine: a row of treehouse garages with sliding covers; each roof has its own colour and shape.
// Feedback: a wrong door opens on an empty garage ("Not here!"); the right one lights the treehouse.
// Ramp: level 0 = 2 doors, sheer cover; level 1 = 3 doors, solid cover, a drifting leaf;
// level 2 = two friends park and Pip asks for one of them.
// (This file also holds the small helpers the car games share.)
import { h, draw, button, nearest, nudge, pic } from '../engine/dom.js';
import { one, shuffle, int } from '../engine/random.js';
import { art as frame, pipArt, palArt, wheelArt, crewArt, sceneArt, at2, point, unpoint, fresh, PALS } from '../pals.js';

const SIGNS = { circle: 'coral', triangle: 'blue', square: 'amber' };
const SIGN_ART = {
  circle: '<circle cx="50" cy="20" r="11" class="f-foam"/>',
  triangle: '<path d="M50 8 63 31H37Z" class="f-foam"/>',
  square: '<rect x="40" y="10" width="21" height="21" rx="3" class="f-foam"/>',
};
const stretch = markup => markup.replace('<svg ', '<svg preserveAspectRatio="none" ');
const roof = sign => stretch(frame(`<path d="M1 39 50 2l49 37Z" class="f-${SIGNS[sign]}"/>`, 100, 40, 'roof'));
const badge = sign => frame(SIGN_ART[sign], 100, 40);
const rider = who => frame(`${palArt(who)}<rect x="6" y="112" width="88" height="10" rx="5" class="f-wood"/>${wheelArt(24, 124, 11)}${wheelArt(76, 124, 11, 'heart')}`, 100, 136);

// Every tap is answered, also while something is moving.
export function busy(ctx, el) {
  if (!el) return;
  if (ctx.busy) return ctx.busy(el);
  ctx.audio.tap();
  nudge(ctx.scope, el, 'wiggle', 400);
}
// A tap that lands within 24px of a button counts for it. Buttons marked data-far (All done) never take one.
export function nearTap(scope, root, miss) {
  scope.on(root, 'click', e => {
    if (e.target?.closest?.('button')) return;
    const best = nearest(root, e.clientX, e.clientY);
    e.preventDefault?.();
    if (best) best.click(); else miss?.();
  });
}
// Pip the host and a picture button; either one plays the watching part again.
export const host = (scope, again) => h('div', { class: 'host' },
  button(scope, { class: 'pip-host', 'aria-label': 'Pip' }, again, draw(frame(pipArt(), 160, 112))),
  button(scope, { class: 'btn quiet watch', 'aria-label': 'Watch again' }, again, pic('eye'), h('span', {}, 'Watch again')));
const lamps = bays => bays.map((s, i) => {
  const x = 170 + (i - (bays.length - 1) / 2) * 38;
  return `<circle cx="${x}" cy="84" r="15" class="f-sand"/><g class="lamp"><circle cx="${x}" cy="84" r="15" class="f-sun"/></g>`
    + `<path d="M${x - 15} 84h30M${x} 69v30" class="s-wood" stroke-width="3"/>`;
}).join('');
// A tree with a hut in it: crown, trunk, roof, windows that light up and a ladder.
const tree = bays => frame('<rect x="150" y="100" width="40" height="40" class="f-wood"/>'
  + '<circle cx="112" cy="62" r="46" class="f-moss"/><circle cx="228" cy="62" r="46" class="f-moss"/><circle cx="170" cy="46" r="46" class="f-leaf"/>'
  + '<rect x="108" y="60" width="124" height="50" rx="8" class="f-wood"/><path d="M96 64 170 22l74 42Z" class="f-coral"/>'
  + lamps(bays) + '<path d="M218 110v30M236 110v30M218 118h18M218 130h18" class="s-wood" fill="none" stroke-width="4"/>'
  + '<path d="M20 138h300" class="s-moss" stroke-width="6" stroke-linecap="round"/>'
  + `<g class="party">${at2(palArt('lion'), 24, 62, 0.62)}${at2(pipArt(), 250, 92, 0.42)}${at2(palArt('turtle'), 76, 72, 0.54)}</g>`, 340, 142, 'tree');

export default {
  id: 'park',
  title: 'Park Pip!',
  family: 'cars',
  place: 'Treehouse Garage',
  skill: 'At first, watching where a friend goes. Next, remembering it behind a closed door. Then remembering which of two friends is where.',
  tip: 'Hide a toy car under one of two cups, wait a moment, and ask which cup it is under.',
  free: false,
  top: 2,
  voice: 'cars',
  paper: 'cars',
  close: 'Everybody is home. Good night, garage.',
  ask: 'Where does your favourite toy sleep?',

  make(level, rng) {
    const n = level >= 1 ? 3 : 2;
    return fresh(`park${level}`, () => {
      // riders[0] is the one Pip asks for; spots[i] is where riders[i] parks.
      const riders = shuffle(rng, PALS).slice(0, level >= 2 ? 2 : 1);
      return {
        bays: shuffle(rng, Object.keys(SIGNS)).slice(0, n),
        riders,
        spots: shuffle(rng, Array.from({ length: n }, (_, i) => i)).slice(0, riders.length),
        wait: level >= 1 ? 2500 : 1500,
        sheer: level < 1,
      };
    });
  },

  verify({ bays, riders, spots, wait, sheer }, level) {
    const n = level >= 1 ? 3 : 2, m = level >= 2 ? 2 : 1;
    if (bays?.length !== n || new Set(bays).size !== n || bays.some(b => !SIGNS[b])) throw new Error('park: wrong garages');
    if (riders?.length !== m || new Set(riders).size !== m || riders.some(p => !PALS.includes(p))) throw new Error('park: unknown rider');
    if (spots?.length !== m || new Set(spots).size !== m || spots.some(s => !Number.isInteger(s) || s < 0 || s >= n)) throw new Error('park: no such door');
    if (wait !== (level >= 1 ? 2500 : 1500) || sheer !== level < 1) throw new Error('park: wrong cover');
    return true;
  },

  mount(ctx, { bays, riders, spots, wait, sheer }) {
    const { scope, audio } = ctx;
    const [who] = riders, [spot] = spots;
    let phase = 'watch';
    // Watching is never cut short: taps only wiggle.
    const rest = ms => scope.wait(ms);
    const top = h('div', { class: 'house' }, draw(tree(bays)));
    const inside = bays.map((s, i) => {
      const r = spots.indexOf(i);
      return r < 0 ? h('span', { class: 'empty unseen' }, 'Not here!') : draw(rider(riders[r]), 'car away rider');
    });
    const doors = bays.map((s, i) => button(scope, { class: `bay${sheer ? ' sheer' : ''}`, 'aria-label': `${SIGNS[s]} ${s} garage`, 'aria-disabled': 'true' }, el => choose(i, el),
      h('span', { class: 'room' }, inside[i], h('span', { class: 'shutter' }, h('span', { class: 'door' }, draw(badge(s), 'sign')))),
      h('span', { class: 'top' }, draw(roof(s), 'peak'), draw(badge(s), 'badge'))));
    const leaf = h('div', { class: 'drive', 'aria-hidden': 'true' });
    const row = h('div', { class: 'bays' }, doors);
    const pip = host(scope, el => replay(el));
    // What to do now, in a picture and two words: eyes while watching, a down arrow on your turn.
    const cue = h('div', { class: 'cue', 'aria-hidden': 'true' });
    const show = (icon, words) => cue.replaceChildren(pic(icon), h('span', {}, words));
    const root = h('div', { class: `g g-park doors-${bays.length}` }, top, cue, row, leaf, pip);
    ctx.stage.append(root);
    nearTap(scope, root, () => { if (phase !== 'find') busy(ctx, row); });
    const question = () => `Where did the ${who} go? Tap a door.`;
    const watching = () => {
      phase = 'watch';
      root.classList.remove('turn');
      show('eye', 'Watch…');
    };
    const turn = () => {
      phase = 'find';
      root.classList.add('turn');
      show('down', 'Your turn!');
      ctx.tell(`Your turn! ${question()}`);
      guide();
    };

    ctx.guide(null);
    play();

    function guide() {
      // The first hint shows only that doors can be tapped; later ones give the answer away.
      ctx.guide(step => {
        if (step < 2) { point(scope, step, row); return row; }
        point(scope, step, doors[spot], doors);
        return { el: doors[spot], answer: true };
      });
    }

    async function play() {
      watching();
      ctx.tell(riders[1] ? `Watch the ${who} and the ${riders[1]}…` : `Watch the ${who}…`);
      await rest(400);
      spots.forEach(i => inside[i].classList.remove('away'));
      audio.vroom(0.8);
      // drive in, then stay in full view
      await rest(2400);
      doors.forEach(d => d.classList.add('shut'));
      audio.thud();
      ctx.tell(`Shh! The ${who} is hiding.`);
      if (!sheer) leaf.classList.add('drift');
      await rest(wait);
      leaf.classList.remove('drift');
      doors.forEach(d => d.removeAttribute('aria-disabled'));
      turn();
    }

    async function replay(el) {
      if (phase !== 'find') return busy(ctx, el);
      watching();
      ctx.helped();
      ctx.guide(null);
      unpoint([...doors, row]);
      ctx.tell('Watch again.');
      spots.forEach(i => doors[i].classList.remove('shut'));
      await rest(2200);
      spots.forEach(i => doors[i].classList.add('shut'));
      audio.thud();
      await rest(900);
      turn();
    }

    function choose(i, el) {
      if (phase !== 'find' || el.getAttribute('aria-disabled')) return busy(ctx, el);
      el.classList.remove('shut');
      if (i !== spot) {
        el.setAttribute('aria-disabled', 'true');
        inside[i].classList.remove('unseen');
        ctx.slip(el);
        const found = riders[spots.indexOf(i)];
        ctx.tell(found ? `That is the ${found}. ${question()}` : `Not here! ${question()}`);
        scope.after(1800, () => {
          if (phase === 'done') return;
          el.classList.add('shut');
          el.removeAttribute('aria-disabled');
        });
        return;
      }
      phase = 'done';
      ctx.guide(null);
      unpoint([...doors, row]);
      root.classList.add('won');
      root.classList.remove('turn');
      cue.replaceChildren();
      ctx.good(el);
      audio.horn();
      ctx.tell(`You found the ${who}! Lights on!`);
      scope.after(1400, () => ctx.win(el));
    }
  },

  art: () => frame(`<path d="M14 56 80 6l66 50Z" class="f-coral"/><rect x="28" y="56" width="104" height="64" rx="8" class="f-wood"/>${at2(pipArt(), 34, 62, 0.58)}`, 160, 120),
  scene: () => sceneArt('Pip and friends by the lit treehouse garage',
    `<rect x="90" y="30" width="220" height="100" rx="20" class="f-wood"/>${[130, 200, 270].map((x, i) => `<circle cx="${x}" cy="72" r="24" class="f-${['sun', 'amber', 'sun'][i]}"/>`).join('')}${at2(crewArt(['lion', 'elephant']), 20, 108, 1)}`),
};
