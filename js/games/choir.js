// Night Choir.  Skill: hearing high and low, and putting sounds in an order of one's own.
// Invented night creatures sing when tapped: the bigger one, the lower its voice. Stones hold a tune,
// and from level 7 two beetle drums keep the beat. Any order sounds good; nothing is timed or wrong.
import { newCreature, creatureArt, PARTS } from '../creature.js';
import { h, draw, pic, button, nudge } from '../engine/dom.js';
import { int, shuffle } from '../engine/random.js';
import { art as frame } from '../pals.js';

export const WORLDS = ['forest', 'cave', 'deck'];
// Each body shape borrows the instrument of one of the other places.
export const VOICE = { round: 'fireflies', bean: 'frogs', pear: 'bottles', long: 'bridge', puff: 'shells', drop: 'colour' };
// Steps on the five-note scale, from the biggest singer to the smallest. Index 6 would repeat 5, so none goes there.
export const DEGREES = { 3: [0, 2, 4], 4: [0, 2, 3, 5] };
export const singersFor = level => (level === 0 ? 3 : 4);
export const stonesFor = level => (level === 0 ? 0 : level < 4 ? 4 : level < 7 ? 8 : 16);
const rowsFor = level => (level >= 7 ? 1 : 0);
export const SLOW = 600, QUICK = 350;
const NOTE = 0.45, BEAT = 0.2;
// Empty, the big beetle, the little one.
const DRUMS = [null,
  { name: 'big drum', voice: 'physics', degree: 0 },
  { name: 'little drum', voice: 'crab', degree: 5 }];

const SIZES = { 3: ['Big', 'Middle', 'Small'], 4: ['Biggest', 'Big', 'Small', 'Tiny'] };
const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight',
  'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen'];

// ---- pictures ----
const glyph = inner => `<svg class="art" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${inner}</svg>`;
const STOP = glyph('<rect x="11" y="11" width="26" height="26" rx="5" fill="currentColor"/>');
const TUNE = glyph('<ellipse cx="13" cy="36" rx="8" ry="6" fill="currentColor"/><ellipse cx="34" cy="32" rx="8" ry="6" fill="currentColor"/>'
  + '<path d="M18 34V10l21-4v24h-3V14L21 17v17Z" fill="currentColor"/>');
const chevron = x => `<path d="M${x} 12l12 12l-12 12" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
const SPEED = [glyph(chevron(18)), glyph(chevron(10) + chevron(26))];
// A round dome with a split back, and a slim pointed beetle with long feelers.
const BEETLES = [
  '<ellipse cx="24" cy="27" rx="20" ry="17" class="f-sun s-ink" stroke-width="3"/><circle cx="24" cy="9" r="6" class="f-ink"/>'
    + '<path d="M24 11v32" class="s-ink" stroke-width="3"/><circle cx="15" cy="25" r="4" class="f-ink"/><circle cx="33" cy="25" r="4" class="f-ink"/>',
  '<path d="M20 18Q12 14 9 5M28 18Q36 14 39 5" fill="none" class="s-ink" stroke-width="3" stroke-linecap="round"/>'
    + '<path d="M24 14C34 22 34 34 24 44C14 34 14 22 24 14Z" class="f-sea s-ink" stroke-width="3" stroke-linejoin="round"/><circle cx="24" cy="16" r="5" class="f-ink"/>',
].map(glyph);

const trunk = (x, w) => `<path d="M${x} 200V0h${w}v200ZM${x + w} 70l22-22v12l-22 22Z" class="f-ink"/>`;
const crystal = (x, y, w, tall, c) => `<path d="M${x} ${y}l${w / 2} ${-tall}l${w / 2} ${tall}Z" class="${c} s-ink" stroke-width="3" stroke-linejoin="round"/>`;
const SCENERY = {
  forest: '<rect width="400" height="200" class="f-navy"/>'
    + trunk(8, 22) + trunk(96, 14) + trunk(286, 12) + trunk(356, 24)
    + '<path d="M0 176Q100 156 200 174T400 170V200H0Z" class="f-moss"/>',
  cave: '<rect width="400" height="200" class="f-ink"/>'
    + '<path d="M0 0H400V40L370 22L340 56L300 18L250 34L220 12L170 48L130 14L80 30L48 62L22 24L0 44Z" class="f-navy"/>'
    + crystal(14, 186, 34, 96, 'f-plum') + crystal(42, 190, 26, 58, 'f-sea') + crystal(330, 190, 30, 70, 'f-sea')
    + crystal(356, 186, 36, 110, 'f-plum') + '<path d="M0 182Q200 164 400 182V200H0Z" class="f-navy"/>',
  deck: '<rect width="400" height="200" class="f-navy"/>'
    + '<path d="M0 118H400M0 142H400" class="s-stone" stroke-width="5"/>'
    + [20, 92, 164, 236, 308, 380].map(x => `<rect x="${x - 5}" y="110" width="10" height="60" rx="4" class="f-stone"/>`).join('')
    + '<path d="M0 166H400V200H0Z" class="f-wood s-ink" stroke-width="3"/><path d="M0 178H400M0 189H400" class="s-ink" stroke-width="2"/>',
};
const scenery = world => `<svg class="art" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${SCENERY[world]}</svg>`;

// The sky is its own layer, hung from the top, so the moon and stars stay in sight on every shape of screen.
const dot = (cls, x, y, r) => `<circle cx="${x}%" cy="${y}%" r="${r}" class="${cls}"/>`;
const STARS = [[6, 22, 2.5], [17, 9, 3.5], [29, 34, 2], [40, 14, 2.5], [52, 27, 2], [61, 7, 3], [70, 38, 2.5], [92, 45, 2], [11, 50, 2], [95, 11, 3]]
  .map(([x, y, r]) => dot('f-foam', x, y, r)).join('');
const GLOWS = [[9, 30], [13, 37], [24, 18], [38, 26], [43, 21], [57, 33], [68, 16], [73, 24], [88, 34], [93, 27]]
  .map(([x, y], i) => dot(i % 2 ? 'f-sea' : 'f-sun', x, y, 3)).join('');
const orb = inner => `<svg class="art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${inner}</svg>`;
const MOONS = {
  forest: orb('<path d="M62 8A44 44 0 1 0 92 66A36 36 0 0 1 62 8Z" class="f-foam"/>'),
  deck: orb('<circle cx="50" cy="50" r="30" class="f-amber"/><ellipse cx="50" cy="53" rx="47" ry="10" fill="none" class="s-foam" stroke-width="4"/>'),
};
const heavens = world => h('span', { class: 'heavens', 'aria-hidden': 'true' },
  draw(`<svg class="art" aria-hidden="true" focusable="false">${world === 'cave' ? GLOWS : STARS}</svg>`),
  MOONS[world] ? draw(MOONS[world], 'moon') : null);

// The same three friends on the game's card and on its island.
const FRIENDS = [[0, 4, 1], [1, 3, 3], [4, 1, 2]].map(([body, colour, top]) => ({ v: 1, body, colour, top, accent: (colour + 2) % 6, legs: 1 }));
const trio = mood => FRIENDS.map((c, i) => `<g transform="translate(${[2, 98, 200][i]} ${[150, 172, 160][i]}) scale(${[1.3, 1.05, 0.95][i]})">`
  + `${creatureArt(c, { mood: i === 1 ? mood : 'happy', stage: 2 })}</g>`).join('');
const card = mood => frame('<rect x="-400" y="-100" width="1100" height="500" class="f-navy"/>'
  + '<circle cx="236" cy="62" r="34" class="f-foam"/><circle cx="252" cy="54" r="30" class="f-navy"/>'
  + '<path d="M-400 268Q150 236 700 268V400H-400Z" class="f-moss"/>' + trio(mood), 300, 300);

// One picture per singer holds all three faces; a class on the button picks which shows.
const faces = c => `<svg class="art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">`
  + `<g class="m-happy">${creatureArt(c, { mood: 'happy', stage: 2, live: true })}</g>`
  + `<g class="m-sing">${creatureArt(c, { mood: 'surprised', stage: 2 })}</g>`
  + `<g class="m-proud">${creatureArt(c, { mood: 'proud', stage: 2 })}</g></svg>`;
const face = c => `<svg class="art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${creatureArt(c, { stage: 2 })}</svg>`;

export default {
  id: 'choir',
  title: 'Night Choir',
  place: 'Singing Hollow',
  skill: 'A music toy: hear that big voices are low and small ones high, and line sounds up into a tune.',
  tip: 'Hum a few notes and let your child hum them back, then swap over.',
  free: true,
  top: 9,
  family: 'wild',
  close: 'What a song!',
  ask: 'Which singer had the lowest voice?',

  make(level, rng) {
    const n = singersFor(level);
    const bodies = shuffle(rng, PARTS.body.map((_, i) => i));
    const singers = DEGREES[n].map((degree, size) => ({ c: { ...newCreature(rng), body: bodies[size] }, size, degree }));
    const length = level >= 1 && level <= 6 ? int(rng, 2, 3) : 0;
    return {
      world: WORLDS[int(rng, 0, WORLDS.length - 1)],
      singers: shuffle(rng, singers),
      stones: stonesFor(level),
      rows: rowsFor(level),
      call: Array.from({ length }, () => int(rng, 0, n - 1)),
    };
  },

  verify({ world, singers, stones, rows, call }, level) {
    const n = singersFor(level);
    if (!WORLDS.includes(world)) throw new Error('bad world');
    if (singers?.length !== n) throw new Error('wrong number of singers');
    if (stones !== stonesFor(level) || rows !== rowsFor(level)) throw new Error('bad board');
    if (new Set(singers.map(s => s.c?.body)).size !== n) throw new Error('same shape twice');
    if (singers.some(s => !VOICE[PARTS.body[s.c.body]])) throw new Error('singer without a voice');
    if (new Set(singers.map(s => s.size)).size !== n || singers.some(s => DEGREES[n][s.size] !== s.degree)) {
      throw new Error('bigger must sing lower');
    }
    const long = level >= 1 && level <= 6;
    if (!Array.isArray(call) || (long ? call.length < 2 || call.length > 3 : call.length !== 0)) throw new Error('bad call');
    if (call.some(i => !Number.isInteger(i) || i < 0 || i >= n)) throw new Error('call names nobody');
    return true;
  },

  art: () => card('surprised'),
  scene: () => card('proud'),

  mount(ctx, puzzle) {
    const { scope, audio } = ctx;
    const n = puzzle.singers.length;
    // The child's own creature, if there is one, takes the second place and keeps that place's size and note.
    const cast = puzzle.singers.map((s, i) => (i === 1 && ctx.creature ? { ...s, c: ctx.creature } : s));
    const names = cast.map(s => `${SIZES[n][s.size]} ${PARTS.body[s.c.body] ?? PARTS.body[0]} singer`);
    const voices = cast.map(s => VOICE[PARTS.body[s.c.body]] ?? VOICE[PARTS.body[0]]);
    const tune = Array(puzzle.stones).fill(null), beats = [0, 0, 0, 0];
    let chosen = null, run = null, playing = false, quick = false, echo = 0, won = false, sung = false, rest = () => {};

    // A class that leaves again by itself; a second go starts it afresh.
    const offs = new Map();
    const flash = (el, cls, ms) => {
      const key = offs.get(el) ?? offs.set(el, {}).get(el);
      key[cls]?.();
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
      key[cls] = scope.after(ms, () => el.classList.remove(cls));
    };
    const calmDown = () => {
      for (const b of singers) b.classList.remove('proud');
      rest();
      rest = () => {};
    };

    const sound = (voice, degree, dur) => { audio.use(voice); audio.note(degree, dur); audio.use('choir'); };
    const sing = i => {
      flash(singers[i], 'sing', 500);
      sound(voices[i], cast[i].degree, NOTE);
      sung = true;
      done.classList.remove('unseen');
    };
    const drum = k => {
      const d = DRUMS[beats[k]];
      if (!d) return;
      flash(drums[k], 'beat', 300);
      sound(d.voice, d.degree, BEAT);
    };

    const light = (singer, stone) => {
      singers.forEach((b, i) => b.classList[i === singer ? 'add' : 'remove']('lit'));
      stones.forEach((b, i) => b.classList[i === stone ? 'add' : 'remove']('lit'));
    };
    const showPlay = () => {
      if (!play) return;
      playIcon.innerHTML = playing ? STOP : pic('play').innerHTML;
      playWord.textContent = playing ? 'Stop' : 'Play';
      play.setAttribute('aria-label', playing ? 'Stop' : 'Play');
    };
    const stop = () => {
      if (!run) return;
      run.dispose();
      run = null;
      playing = false;
      light(null, null);
      for (const b of singers) b.classList.remove('sing');
      for (const b of drums) b.classList.remove('beat');
      showPlay();
      if (!won) ctx.guide(hint);
    };
    // Steps in turn, the first at once; `end` follows the last.
    // Each step books the next, so a change of speed is heard from the following note.
    const sequence = (count, gap, step, end) => {
      run = scope.child();
      ctx.guide(null);
      const turn = i => {
        if (i === count) { stop(); return end?.(); }
        step(i);
        run.after(gap(), () => turn(i + 1));
      };
      turn(0);
    };

    const choose = i => {
      chosen = i;
      singers.forEach((b, k) => b.setAttribute('aria-pressed', `${k === i}`));
    };
    const tapSinger = i => {
      if (won) return;
      stop();
      calmDown();
      choose(i);
      sing(i);
      if (echo && --echo === 0) {
        for (const b of singers) b.classList.add('proud');
        rest = scope.after(2000, calmDown);
        ctx.tell('Lovely singing!');
      }
    };

    const fill = k => {
      const i = tune[k], stone = stones[k];
      stone.setAttribute('aria-label', `Stone ${NUMBERS[k]}, ${i === null ? 'empty' : names[i].toLowerCase()}`);
      stone.classList[i === null ? 'remove' : 'add']('full');
      stone.replaceChildren(...(i === null ? [] : [draw(face(cast[i].c), `size-${cast[i].size}`)]));
    };
    const tapStone = k => {
      if (won) return;
      stop();
      if (chosen === null) return ctx.tell('First tap a singer.');
      tune[k] = tune[k] === chosen ? null : chosen;
      fill(k);
      if (tune[k] === null) return audio.tap();
      sing(chosen);
    };

    const nameDrum = k => {
      const d = DRUMS[beats[k]];
      drums[k].setAttribute('aria-label', `Beat ${NUMBERS[k]}, ${d ? d.name : 'empty'}`);
      drums[k].replaceChildren(...(d ? [draw(BEETLES[beats[k] - 1], `beetle-${beats[k]}`)] : []));
    };
    const tapDrum = k => {
      if (won) return;
      beats[k] = (beats[k] + 1) % DRUMS.length;
      nameDrum(k);
      if (beats[k]) drum(k); else audio.tap();
    };

    const tapPlay = () => {
      if (won) return;
      if (playing) return stop();
      stop();
      if (tune.every(i => i === null)) return ctx.tell('Put a singer on a stone first.');
      calmDown();
      echo = 0;
      playing = true;
      showPlay();
      const count = tune.length * (puzzle.rows ? 2 : 1);
      sequence(count, () => (quick ? QUICK : SLOW), step => {
        const k = step % tune.length, i = tune[k];
        light(i, k);
        if (i !== null) sing(i);
        if (puzzle.rows) drum(k % beats.length);
      });
    };
    const tapCall = () => {
      if (won) return;
      stop();
      calmDown();
      echo = 0;
      ctx.tell('Listen.');
      sequence(puzzle.call.length, () => SLOW, step => { light(puzzle.call[step], null); sing(puzzle.call[step]); },
        () => { echo = puzzle.call.length; ctx.tell('Your turn.'); });
    };
    const tapSpeed = () => {
      quick = !quick;
      showSpeed();
      audio.tap();
    };

    const singers = cast.map((s, i) => button(scope, {
      class: `singer size-${s.size}`, 'aria-label': names[i], 'aria-pressed': 'false',
    }, () => tapSinger(i), draw(faces(s.c)), h('span', { class: 'ring', 'aria-hidden': 'true' }),
      h('span', { class: 'tune', 'aria-hidden': 'true' }, draw(TUNE))));
    const stones = tune.map((_, k) => button(scope, { class: 'stone' }, () => tapStone(k)));
    const drums = puzzle.rows ? beats.map((_, k) => button(scope, { class: 'drum' }, () => tapDrum(k))) : [];

    const playIcon = puzzle.stones ? pic('play') : null, playWord = puzzle.stones ? h('span', {}, 'Play') : null;
    const play = puzzle.stones ? button(scope, { class: 'btn play', 'aria-label': 'Play' }, tapPlay, playIcon, ctx.baby ? null : playWord) : null;
    const call = puzzle.call.length
      ? button(scope, { class: 'btn quiet call', 'aria-label': 'Sing after me' }, tapCall, draw(TUNE), ctx.baby ? null : h('span', {}, 'Sing after me')) : null;
    const speedIcon = puzzle.rows ? draw(SPEED[0]) : null, speedWord = puzzle.rows ? h('span', {}, 'Slow') : null;
    const speed = puzzle.rows ? button(scope, { class: 'btn quiet speed' }, tapSpeed, speedIcon, ctx.baby ? null : speedWord) : null;
    const showSpeed = () => {
      if (!speed) return;
      speedIcon.innerHTML = SPEED[+quick];
      speedWord.textContent = quick ? 'Quick' : 'Slow';
      speed.setAttribute('aria-label', quick ? 'Speed: quick' : 'Speed: slow');
    };
    const done = button(scope, { class: 'btn quiet done unseen', 'data-far': '', 'aria-label': 'All done' }, () => {
      if (won || !sung) return;
      stop();
      won = true;
      calmDown();
      for (const [el, keys] of offs) for (const [cls, off] of Object.entries(keys)) { off?.(); el.classList.remove(cls); }
      ctx.guide(null);
      ctx.win(done);
    }, pic('check'));

    stones.forEach((_, k) => fill(k));
    drums.forEach((_, k) => nameDrum(k));
    showSpeed();

    const board = puzzle.stones ? ` with-stones stones-${puzzle.stones}` : '';
    ctx.stage.append(h('div', { class: `g g-choir${board}${ctx.baby ? ' baby' : ''}` },
      h('div', { class: `world w-${puzzle.world}` }, draw(scenery(puzzle.world), 'sky'), heavens(puzzle.world), h('div', { class: `singers of-${n}` }, singers)),
      stones.length ? h('div', { class: 'stones' }, stones) : null,
      drums.length ? h('div', { class: 'drums' }, drums) : null,
      h('div', { class: 'controls' }, play, call, speed, done)));

    ctx.tell(!puzzle.stones ? 'Tap a singer.' : 'Tap a singer, then a stone.');
    // First a singer, later a stone that is still empty.
    function hint() {
      const empty = chosen === null ? -1 : tune.indexOf(null);
      const el = empty >= 0 ? stones[empty] : singers[0];
      nudge(scope, el, 'point', 1000);
      return el;
    }
    ctx.guide(hint);
    // A tune does not carry on unheard.
    if (globalThis.document?.addEventListener) scope.on(document, 'visibilitychange', () => { if (document.hidden) stop(); });
  },
};
