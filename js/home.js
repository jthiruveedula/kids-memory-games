// The front page: index.html works on its own, this adds depth on scroll and the shape hunt.
import { button, draw, pic } from './engine/dom.js';
import { place } from './art.js';

const $ = (sel, from = document) => from.querySelector(sel);
const SHAPES = [['circle', 'Circle, in the magnifying glass'], ['square', 'Square, behind the waterfall'], ['star', 'Star, on the door'], ['steps', 'Footprints, on the stepping stones']];
// Extra downward shift for each scrolled pixel. The page itself moves by 1, so more shift is slower.
const DEPTH = { sky: 0.16, hills: 0.05, friends: -0.03 };
const clamp = v => Math.min(1, Math.max(0, v));

// Two games have no painted card, so theirs is a scene built from the game drawings, framed 4:3 like the rest.
const box = (c, x, y, w, h, r = 0) => `<rect class="f-${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const SCENES = {
  magpie: () => box('sand', 0, 0, 560, 420) + box('wood', 30, 176, 500, 24, 10) + box('wood', 30, 356, 500, 24, 10) +
    place('cup', 110, 126, 1.05) + place('key', 280, 128, 1.05) + place('bell', 450, 126, 1.05) + place('shell', 110, 306, 1.05) +
    '<circle class="s-wood" cx="265" cy="304" r="44" fill="none" stroke-width="8" stroke-dasharray="18 16"/>' +
    place('magpie', 440, 272, 1.8, true),
  apple: () => box('sky', 0, 0, 560, 420) + place('sun', 470, 74, 1.1) + box('sea', 0, 300, 560, 120) +
    box('moss', -30, 230, 190, 220, 40) + box('moss', 400, 230, 190, 220, 40) +
    [158, 220, 344].map(x => box('wood', x, 232, 54, 26, 6)).join('') +
    place('tree', 62, 150, 1.8) + place('puffin', 190, 180, 1.1) + place('apple', 470, 190, 0.9) + place('apple', 525, 204, 0.7),
};
const scene = name => draw(`<svg class="art" viewBox="0 0 560 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${SCENES[name]()}</svg>`);

function decorate(root) {
  for (const a of root.querySelectorAll('.game[data-pic]')) a.prepend(scene(a.dataset.pic));
  // Oona floats over the painted world.
  root.dataset.ready = '';
}

function hunt(scope, root) {
  const picture = $('#hunt-picture', root);
  const status = $('#hunt-found', root);
  const seen = new Set();
  const say = () => { status.textContent = seen.size === SHAPES.length ? 'You found all four!' : `${seen.size} of ${SHAPES.length} found. Tap the picture.`; };
  const spots = SHAPES.map(([id, label]) => button(scope, { class: `hide-spot ${id}`, 'aria-label': label, 'aria-pressed': 'false' }, el => {
    seen.add(id);
    el.setAttribute('aria-pressed', 'true');
    say();
  }));
  picture.append(...spots);
  scope.add(() => spots.forEach(s => s.remove()));
  say();
}

export function home(scope, app) {
  const root = $('#home');
  if (!('ready' in root.dataset)) decorate(root);
  hunt(scope, root);
  // Tap Oona and she hums.
  const oona = button(scope, { class: 'hero-whale', 'aria-label': 'Hear Oona hum' }, () => app.audio.whale(), pic('whale'));
  $('.world', root).append(oona);
  scope.add(() => oona.remove());
  const sound = $('.sound-slot', root);
  sound.replaceChildren(app.soundButton(scope));
  scope.add(() => sound.replaceChildren());

  const layers = Object.entries(DEPTH).map(([name, depth]) => [$(`.layer.${name}`, root), depth]);
  const drifts = [...root.querySelectorAll('.drift:not(#hunt-picture)') /* the hunt holds things to tap */];
  const dusk = $('.dusk', root);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width: 700px), (max-height: 460px)');
  const near = new Set();
  let waiting = 0;

  const paint = () => {
    waiting = 0;
    const tall = innerHeight;
    const still = calm.matches;
    const amount = still ? 0 : small.matches ? 0.6 : 1;
    // Read everything first, then write, so one frame never lays out twice.
    const hero = near.has(layers[0][0].parentElement) ? Math.max(0, scrollY) : null;
    const boxes = drifts.filter(d => near.has(d.parentElement)).map(d => [d, d.parentElement.getBoundingClientRect()]);
    const evening = near.has(dusk.parentElement) ? dusk.parentElement.getBoundingClientRect() : null;
    if (hero !== null) for (const [el, depth] of layers) el.style.transform = amount ? `translate3d(0, ${(hero * depth * amount).toFixed(1)}px, 0)` : '';
    for (const [el, box] of boxes) {
      const along = clamp((tall - box.top) / (tall + box.height));
      el.style.transform = amount ? `translate3d(0, ${((along - 0.5) * 0.08 * amount * box.height).toFixed(1)}px, 0)` : '';
    }
    if (evening) {
      const end = (tall - evening.height) / 2; // night has come when the picture is centred
      dusk.style.opacity = still ? '0' : clamp((evening.top - end) / (tall * 0.85 - end)).toFixed(3);
    }
  };
  const ask = () => { waiting ||= requestAnimationFrame(paint); };

  const watch = new IntersectionObserver(list => {
    for (const e of list) near[e.isIntersecting ? 'add' : 'delete'](e.target);
    ask();
  }, { rootMargin: '10% 0px' });
  root.querySelectorAll('.world, .scene').forEach(el => watch.observe(el));
  scope.on(window, 'scroll', ask, { passive: true });
  scope.on(window, 'resize', ask);
  scope.on(calm, 'change', ask);
  scope.add(() => { watch.disconnect(); cancelAnimationFrame(waiting); });

  // Soft arrival for text and cards that are still below the fold.
  const arrive = new IntersectionObserver(list => {
    for (const e of list) if (e.isIntersecting) { e.target.classList.remove('later'); arrive.unobserve(e.target); }
  }, { rootMargin: '0px 0px -6% 0px' });
  if (!calm.matches) {
    for (const el of root.querySelectorAll('.inner > *, .tries > li')) {
      if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('later'); arrive.observe(el); }
    }
  }
  scope.add(() => { arrive.disconnect(); root.querySelectorAll('.later').forEach(el => el.classList.remove('later')); });
}
