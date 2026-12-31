import { h, pic, button, nudge, fit } from '../engine/dom.js';
import { int, one, shuffle, at } from '../engine/random.js';
import { still } from './drop.js';
import { scene } from '../goal.js';

// Per level: objects on the shelf, how many the magpie takes, and the tray's decoys:
// objects never shown, and objects that are still on the shelf.
const COUNT = [3, 4, 5, 5, 5, 5, 6, 6, 7, 8];
const TAKEN = [1, 1, 1, 1, 1, 2, 2, 2, 3, 3];
const EXTRA = [2, 2, 3, 3, 2, 2, 2, 3, 2, 2];
const HERE = [0, 0, 0, 1, 1, 2, 2, 2, 2, 2];
const REARRANGE_FROM = 5;

export const POOL = ['sun', 'hat', 'cat', 'bus', 'cup', 'key', 'egg', 'fish', 'star', 'tree', 'moon', 'boat', 'frog', 'leaf',
  'kite', 'bell', 'crab', 'duck', 'drum', 'apple', 'house', 'snail', 'cloud', 'shell', 'whale', 'candle', 'flower',
  'carrot', 'moth', 'bottle', 'lantern', 'spoon', 'mushroom'];

const SORRY = ['Oh! The {x}. Sorry!', 'Oops, the {x} fell in my nest.', 'You got me! Here is the {x}.', 'I only borrowed the {x}.'];

// One leaf curtain, drawn for the left side: soft uneven folds, a gathered inner edge in deep shade and a wooden rod.
const DRAPE = '<svg class="drape" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">'
  + '<path d="M0 0H95C90 22 82 40 90 52C101 66 101 84 97 100H0Z" class="f-moss"/>'
  + '<path d="M12 0C17 34 7 68 10 100H24C25 66 27 32 20 0ZM44 0C52 30 40 66 47 100H58C55 64 63 34 51 0Z" class="f-leaf" opacity="0.45"/>'
  + '<path d="M95 0C90 22 82 40 90 52C101 66 101 84 97 100H86C91 82 90 68 80 53C73 40 81 20 85 0Z" class="f-ink" opacity="0.28"/>'
  + '<rect width="100" height="5" class="f-wood"/></svg>';

// Where an element sits on screen, or nothing where there is no layout.
const middle = el => {
  const r = el.getBoundingClientRect?.();
  return r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height } : null;
};

const extra = level => level === 0 ? 1 : at(EXTRA, level);
const here = level => level === 0 ? 0 : at(HERE, level);

export default {
  id: 'magpie',
  title: 'Magpie Shelf',
  place: "Magpie's Nest",
  skill: "Practises noticing what is missing. More objects, more missing ones and a mixed-up shelf as levels rise.",
  tip: 'Put a few spoons and toys on a tray, cover it, take one away, and ask what is gone.',

  make(level, rng, pick) {
    // Level 0: two or three things, one goes, two choices (the other was never there).
    const count = level === 0 ? int(rng, 2, 3) : at(COUNT, level), takes = level === 0 ? 1 : at(TAKEN, level);
    const all = shuffle(rng, pick(POOL, count + extra(level), 'magpie'));
    const objects = all.slice(0, count);
    const gone = new Set(shuffle(rng, objects).slice(0, takes));
    const taken = objects.filter(x => gone.has(x));
    let after = objects.map(x => gone.has(x) ? null : x);
    if (level >= REARRANGE_FROM) {
      const before = after;
      do after = shuffle(rng, before);
      while (!after.some((x, i) => x && x !== objects[i]));
    }
    const stayed = shuffle(rng, objects.filter(x => !gone.has(x))).slice(0, here(level));
    return { objects, taken, after, tray: shuffle(rng, [...taken, ...stayed, ...all.slice(count)]) };
  },

  verify({ objects, taken, after, tray }, level) {
    const distinct = list => new Set(list).size === list.length;
    const count = objects?.length;
    if ((level === 0 ? count !== 2 && count !== 3 : count !== at(COUNT, level)) || !distinct(objects)) throw new Error('shelf is wrong');
    if (objects.some(x => !POOL.includes(x))) throw new Error('unknown object');
    if (taken?.length !== (level === 0 ? 1 : at(TAKEN, level)) || !distinct(taken)) throw new Error('wrong number taken');
    if (taken.some(x => !objects.includes(x))) throw new Error('took something that was not there');
    if (after?.length !== objects.length) throw new Error('shelf changed size');
    const left = after.filter(Boolean);
    if (!distinct(left) || left.length !== objects.length - taken.length
      || left.some(x => !objects.includes(x) || taken.includes(x))) throw new Error('shelf after is wrong');
    const moved = after.some((x, i) => x && x !== objects[i]);
    if (level < REARRANGE_FROM && moved) throw new Error('shelf moved too early');
    if (level >= REARRANGE_FROM && !moved) throw new Error('shelf should be mixed up');
    if (tray?.length !== taken.length + here(level) + extra(level) || !distinct(tray)) throw new Error('tray is wrong');
    if (taken.some(x => !tray.includes(x))) throw new Error('tray is missing an answer');
    if (tray.some(x => !POOL.includes(x))) throw new Error('tray has an unknown object');
    if (tray.filter(x => left.includes(x)).length !== here(level)) throw new Error('tray has the wrong shelf objects');
    return true;
  },

  mount(ctx, { objects, taken, after, tray }) {
    const { scope, audio, level, baby } = ctx;
    // The youngest get fewer decoys, so big buttons fit.
    let spare = baby ? Math.max(3, taken.length + 1) - taken.length : tray.length;
    const offered = tray.filter(x => taken.includes(x) || spare-- > 0);
    const mixed = after.some((x, i) => x && x !== objects[i]);
    const missing = new Set(taken);
    let phase = 'look';
    let slips = 0;           // since the last thing found
    let peeking = false;

    ctx.tell(level === 0 ? 'Remember these. Some will hide!'
      : ctx.first ? 'Remember these. Some will hide! Then tap Ready.' : 'Remember these. Some will hide! Tap Ready.');
    // Look, then which one is gone. Only the first few things fit on the card.
    // Plain dots, never the shelf's own things: a named gap would give away, or contradict, what is hidden.
    const dots = hole => scene(240, [0, 1, 2].map(i => `<circle cx="${40 + 80 * i}" cy="50" r="28" ${i === hole
      ? 'fill="none" class="s-navy" stroke-width="7" stroke-dasharray="12 10"' : 'class="f-amber"'}/>`).join(''));
    // One picture of dots would read as a number, so the youngest get the words alone.
    if (!ctx.baby) ctx.goal?.(['eye', dots(), dots(1)]);

    // Which gap each missing thing goes back into.
    const owner = new Map();
    const queue = [...taken];
    after.forEach((x, i) => { if (!x) owner.set(i, mixed ? queue.shift() : objects[i]); });

    const shelf = h('div', { class: 'shelf' });
    // Every tap gets an answer. The magpie's trick is never skipped.
    const busy = el => {
      if (ctx.busy) return ctx.busy(el);
      audio.tap();
      nudge(scope, el, 'busy-tap', 300);
    };
    const slot = (name, i) => {
      if (name) {
        return button(scope, { class: 'slot', 'aria-label': name }, el => {
          if (phase === 'busy') return busy(el);
          audio.note(i % 6, 0.3);
          nudge(scope, el, 'nod');
          if (phase === 'look') ctx.tell(`${name[0].toUpperCase()}${name.slice(1)}.`);
          else audio.say(name);
        }, pic(name, 'thing'));
      }
      return button(scope, { class: 'slot gap', 'aria-label': 'Empty spot' }, el => {
        audio.tap();
        nudge(scope, el, 'nod');
        ctx.tell('Something was here. Find it below.');
      }, pic(owner.get(i), 'thing ghost'), h('span', { class: 'mystery', 'aria-hidden': 'true' }, level === 0 ? '' : '?'));
    };
    const fill = list => shelf.replaceChildren(...list.map(slot));
    fill(objects);

    const curtain = h('div', { class: 'curtain', 'aria-hidden': 'true' },
      ['left', 'right'].map(side => {
        const half = h('div', { class: `half ${side}` });
        half.innerHTML = DRAPE;
        return half;
      }));
    const box = h('div', { class: 'box' }, shelf);
    const bird = button(scope, { class: 'bird', 'aria-label': 'Magpie' }, el => {
      audio.note(5, 0.12);
      nudge(scope, el, 'sheepish', 800);
      ctx.tell(phase === 'look' ? 'Caw! I love shiny things.' : 'Who, me? Caw!');
    }, pic('magpie'));
    const room = h('div', { class: 'room' }, box, curtain);
    scope.on(curtain, 'click', () => busy(room));
    const ready = button(scope, { class: 'btn ready', 'aria-label': 'Ready' }, close, pic('check'),
      level === 0 ? null : h('span', {}, 'Ready'));
    const panel = h('div', { class: 'panel' }, ready);
    const root = h('div', { class: `g g-magpie${baby ? ' baby' : ''}${level === 0 ? ' tiny' : ''}` }, bird, room, panel);
    ctx.stage.append(root);
    // Columns stay fixed for the whole round, so nothing moves unless the magpie moved it.
    const n = objects.length, cols = n > 3 ? Math.ceil(n / 2) : n;
    fit(scope, box, { cols, rows: n > 3 ? 2 : 1, gap: 8, max: n > 3 ? 160 : 200 });
    // The runner parks focus on the stage between rounds: hand it to Ready.
    scope.after(0, () => { if (document.activeElement === ctx.stage) ready.focus({ preventScroll: true }); });

    // Before the curtain: 1 points at Ready, 2 quietens the magpie, 3 says it again.
    function readyHint(step) {
      if (phase !== 'look') return;
      if (step === 2) bird.classList.add('faded');
      if (step === 3) ctx.tell('Know them all? Tap the tick.');
      nudge(scope, ready, 'hinting', 1000);
      return ready;
    }
    ctx.guide(readyHint);

    // Finding: 1 touches the empty spot (never an answer), 2 fades the others, 3 shows the shadows and glows.
    function findHint(step) {
      if (phase !== 'guess') return;
      const choices = [...panel.querySelectorAll('.choice')];
      const right = choices.find(c => missing.has(c.dataset.name));
      if (!right) return;
      const gap = shelf.querySelector('.gap');
      if (step === 1) {
        nudge(scope, gap, 'nod');
        return gap;
      }
      if (step === 2) choices.forEach(c => c.classList.toggle('faded', !missing.has(c.dataset.name)));
      if (step === 3) {
        showShadows();
        right.classList.add('glim');
        ctx.tell('Try the one that glows.');
      }
      nudge(scope, right, 'hinting', 1000);
      return { el: right, answer: true };
    }

    // The magpie flies by (dx, dy) from its perch; home again with no arguments. It stays put on a still screen.
    function fly(dx, dy) {
      if (dx === undefined) return bird.classList.remove('out');
      if (still()) return;
      bird.style.setProperty('--mx', `${dx}px`);
      bird.style.setProperty('--my', `${dy}px`);
      bird.classList.add('out');
    }

    async function close() {
      if (phase !== 'look') return busy(ready);
      const hadFocus = document.activeElement === ready;
      phase = 'busy';
      ctx.guide(null);
      bird.classList.remove('faded');
      audio.tap();
      ready.setAttribute('aria-disabled', 'true');
      curtain.classList.add('shut');
      ctx.tell('Shh! The magpie is busy...');
      // Down to the closed curtain, a slow sweep across it (beak first), and home.
      const from = middle(bird), to = middle(room);
      if (from && to) fly(to.x - from.x + to.w * 0.2, to.y - from.y);
      await scope.wait(700);
      fill(after);
      if (from && to) fly(to.x - from.x - to.w * 0.2, to.y - from.y);
      for (const i of [3, 1, 4]) { audio.note(i, 0.12); await scope.wait(260); }
      await scope.wait(350);
      fly();
      curtain.classList.remove('shut');
      await scope.wait(500);
      guess(hadFocus);
    }

    function question() {
      const n = missing.size;
      if (level === 0) return 'Which thing is gone? Tap it below.';
      return n === 1 ? 'Which thing is gone? Tap it below.' : `${n} things are gone. Tap them below.`;
    }

    function guess(moveFocus) {
      phase = 'guess';
      const choices = offered.map(name => button(scope, { class: 'choice', 'aria-label': name, 'data-name': name }, el => choose(name, el), pic(name, 'thing')));
      const peek = button(scope, { class: 'btn quiet peek', 'aria-label': 'Peek' }, () => {
        audio.tap();
        if (phase !== 'guess') return;
        showShadows();
        ctx.tell('Peek! Look at the shadows.');
      }, pic('eye'), level === 0 ? null : h('span', {}, 'Peek'));
      panel.replaceChildren(h('div', { class: 'tray' }, choices), peek);
      root.classList.add('guessing');
      if (moveFocus) choices[0].focus({ preventScroll: true });
      ctx.tell(mixed ? `I mixed up the rest! ${question()}` : question());
      ctx.guide(findHint);
    }

    function showShadows() {
      peeking = true;
      shelf.classList.add('peeking');
    }

    function choose(name, el) {
      if (phase !== 'guess') return busy(el);
      if (el.getAttribute('aria-disabled')) {
        audio.tap();
        nudge(scope, el, 'nod');
        return;
      }
      if (!missing.has(name)) {
        slips++;
        ctx.slip(el);
        el.classList.add('tried');
        el.setAttribute('aria-disabled', 'true');
        const here = after.includes(name);
        el.setAttribute('aria-label', `${name}, ${here ? 'is still on the shelf' : 'was not on the shelf'}`);
        if (slips >= 2) {
          const again = peeking;
          showShadows();
          if (again || slips >= 3) {
            const right = [...panel.querySelectorAll('.choice')].find(c => missing.has(c.dataset.name));
            right?.classList.add('glim');
            ctx.tell('Try the one that glows.');
          } else ctx.tell('Here are the shadows. Do they help?');
        } else if (baby) ctx.tell(question());
        else ctx.tell(here ? `The ${name} is still on my shelf. Tap another.` : `The ${name} was not there. Tap another.`);
        return;
      }
      missing.delete(name);
      ctx.mark(`magpie:${name}`, true, slips > 0 || peeking);
      slips = 0;
      el.classList.add('used');
      el.append(pic('check', 'tick'));
      panel.querySelectorAll('.choice').forEach(c => c.classList.remove('glim', 'faded', 'hinting'));
      el.setAttribute('aria-disabled', 'true');
      el.setAttribute('aria-label', `${name}, back on the shelf`);
      const i = [...owner].find(([, x]) => x === name)[0];
      const back = slot(name, i);
      back.classList.add('returned');
      shelf.children[i].replaceWith(back);
      ctx.good(back);
      // Carried home: the thing starts in the beak and both travel the same way.
      const perch = bird.classList.contains('out') ? null : middle(bird), spot = middle(back);
      if (perch && spot) {
        const dx = perch.x - perch.w * 0.4 - spot.x, dy = perch.y - perch.h * 0.12 - spot.y;
        const thing = back.querySelector('.thing');
        thing.style.setProperty('--fx', `${dx}px`);
        thing.style.setProperty('--fy', `${dy}px`);
        fly(-dx, -dy);
        scope.after(750, () => fly());
      } else nudge(scope, bird, 'sheepish', 900);
      const sorry = one(ctx.rng, SORRY).replace('{x}', name);
      if (missing.size) {
        ctx.tell(`${sorry} ${missing.size} more.`);
        ctx.guide(findHint);
        return;
      }
      phase = 'done';
      ctx.guide(null);
      root.classList.add('done');
      ctx.tell(sorry);
      if (root.contains(document.activeElement)) back.focus({ preventScroll: true });
      scope.after(1500, () => ctx.win(back));
    }
  },
};
