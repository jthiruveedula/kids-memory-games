// Park Pip!  Skill: remembering where something went, over a short wait.
// Core loop: watch a car roll into a garage, the covers close, tap the right door.
// Machine: a row of treehouse garages with sliding covers; each roof has its own colour and shape.
// Feedback: a wrong door opens on a smiling friend; the right one lights the treehouse.
// Ramp: level 0 = 2 doors, 2 s sheer cover; level 1 = 3 doors, 4 s solid cover, a drifting leaf.
import { h, draw, button } from '../engine/dom.js';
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
const rider = who => who === 'pip'
  ? frame(pipArt(), 160, 112)
  : frame(`${palArt(who)}<rect x="6" y="112" width="88" height="10" rx="5" class="f-wood"/>${wheelArt(24, 124, 11)}${wheelArt(76, 124, 11, 'heart')}`, 100, 136);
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
const name = who => who === 'pip' ? 'Pip' : `the ${who}`;

export default {
  id: 'park',
  title: 'Park Pip!',
  place: 'Treehouse Garage',
  skill: 'Practises remembering where something went. More doors, a longer wait and a solid cover as it gets harder.',
  tip: 'Hide a toy car under one of two cups, wait a moment, and ask which cup it is under.',
  free: false,
  top: 1,
  voice: 'cars',
  paper: 'cars',
  close: 'Everybody is home. Good night, garage.',
  ask: 'Where does your favourite toy sleep?',

  make(level, rng) {
    const n = level >= 1 ? 3 : 2;
    return fresh(`park${level}`, () => {
      const who = one(rng, ['pip', 'pip', ...PALS]);
      return {
        bays: shuffle(rng, Object.keys(SIGNS)).slice(0, n),
        who,
        spot: int(rng, 0, n - 1),
        peek: shuffle(rng, PALS.filter(p => p !== who)).slice(0, n),
        wait: level >= 1 ? 4000 : 2000,
        sheer: level < 1,
      };
    });
  },

  verify({ bays, who, spot, peek, wait, sheer }, level) {
    const n = level >= 1 ? 3 : 2;
    if (bays?.length !== n || new Set(bays).size !== n || bays.some(b => !SIGNS[b])) throw new Error('park: wrong garages');
    if (who !== 'pip' && !PALS.includes(who)) throw new Error('park: unknown rider');
    if (!Number.isInteger(spot) || spot < 0 || spot >= n) throw new Error('park: no such door');
    if (peek?.length !== n || peek.includes(who) || peek.some(p => !PALS.includes(p))) throw new Error('park: wrong friends');
    if (wait !== (level >= 1 ? 4000 : 2000) || sheer !== level < 1) throw new Error('park: wrong cover');
    return true;
  },

  mount(ctx, { bays, who, spot, peek, wait, sheer }) {
    const { scope, audio } = ctx;
    let phase = 'watch';
    let skip = null;
    const rest = ms => new Promise(done => { skip = done; scope.after(ms, done); });
    const top = h('div', { class: 'house' }, draw(tree(bays)));
    const inside = bays.map((s, i) => draw(i === spot ? rider(who) : frame(at2(palArt(peek[i]), 0, 0), 100, 120), i === spot ? 'car away' : 'friend'));
    const doors = bays.map((s, i) => button(scope, { class: `bay${sheer ? ' sheer' : ''}`, 'aria-label': `${SIGNS[s]} ${s} garage`, 'aria-disabled': 'true' }, el => choose(i, el),
      h('span', { class: 'room' }, inside[i], h('span', { class: 'shutter' }, h('span', { class: 'door' }, draw(badge(s), 'sign')))),
      h('span', { class: 'top' }, draw(roof(s), 'peak'), draw(badge(s), 'badge'))));
    inside[spot].classList.add('rider');
    const leaf = h('div', { class: 'drive', 'aria-hidden': 'true' });
    const root = h('div', { class: `g g-park doors-${bays.length}` }, top, h('div', { class: 'bays' }, doors), leaf);
    // The other garages stay empty until a door is opened.
    inside.forEach((el, i) => { if (i !== spot) el.classList.add('unseen'); });
    ctx.stage.append(root);
    scope.on(root, 'click', () => skip?.());
    ctx.guide(null);
    play();

    async function play() {
      ctx.tell(`Watch where ${name(who)} parks.`);
      await rest(700);
      inside[spot].classList.remove('away');
      audio.vroom(0.8);
      await rest(1700);
      doors.forEach(d => d.classList.add('shut'));
      audio.thud();
      ctx.tell(`Shh! ${who === 'pip' ? 'Pip' : `The ${who}`} is hiding.`);
      if (!sheer) leaf.classList.add('drift');
      await rest(wait);
      skip = null;
      leaf.classList.remove('drift');
      phase = 'find';
      doors.forEach(d => d.removeAttribute('aria-disabled'));
      ctx.tell(`Where is ${name(who)}? Tap the door.`);
      ctx.guide(step => point(scope, step, doors[spot], doors));
    }

    function choose(i, el) {
      if (phase !== 'find' || el.getAttribute('aria-disabled')) return;
      el.classList.remove('shut');
      if (i !== spot) {
        el.setAttribute('aria-disabled', 'true');
        inside[i].classList.remove('unseen');
        ctx.slip(el);
        ctx.tell(`Peekaboo! That is the ${peek[i]}.`);
        scope.after(1400, () => {
          if (phase !== 'find') return;
          el.classList.add('shut');
          el.removeAttribute('aria-disabled');
        });
        return;
      }
      phase = 'done';
      ctx.guide(null);
      unpoint(doors);
      root.classList.add('won');
      ctx.good(el);
      audio.horn();
      ctx.tell(`You found ${name(who)}! Lights on!`);
      scope.after(1400, () => ctx.win(el));
    }
  },

  art: () => frame(`<path d="M14 56 80 6l66 50Z" class="f-coral"/><rect x="28" y="56" width="104" height="64" rx="8" class="f-wood"/>${at2(pipArt(), 34, 62, 0.58)}`, 160, 120),
  scene: () => sceneArt('Pip and friends by the lit treehouse garage',
    `<rect x="90" y="30" width="220" height="100" rx="20" class="f-wood"/>${[130, 200, 270].map((x, i) => `<circle cx="${x}" cy="72" r="24" class="f-${['sun', 'amber', 'sun'][i]}"/>`).join('')}${at2(crewArt(['lion', 'elephant']), 20, 108, 1)}`),
};
