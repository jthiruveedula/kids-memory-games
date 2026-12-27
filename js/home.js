// The front page: index.html works on its own, this adds depth on scroll and the shape hunt.
import { button, draw, hold, pic } from './engine/dom.js';
import { PLAYS } from './games/index.js';
import { allowed } from './today.js';

const $ = (sel, from = document) => from.querySelector(sel);
const SHAPES = [['circle', 'Circle, in the magnifying glass'], ['square', 'Square, behind the waterfall'], ['star', 'Star, on the door'], ['steps', 'Footprints, on the stepping stones']];
// Extra downward shift for each scrolled pixel. The page itself moves by 1, so more shift is slower.
const DEPTH = { sky: 0.16, hills: 0.05, friends: -0.03 };
const clamp = v => Math.min(1, Math.max(0, v));

// Each little machine gets its own drawing. Painted cards are in the page already.
function decorate(root) {
  for (const a of root.querySelectorAll('.toy')) {
    const toy = PLAYS.find(p => a.getAttribute('href') === `#/play/${p.id}`);
    if (toy) a.prepend(draw(toy.art(), 'toy-art'));
  }
  root.dataset.ready = '';
}

// A two or three year old is offered only the games made for them.
function choose(app, root) {
  const fits = allowed(app.store.profile ? app.store.state.size : null);
  for (const a of root.querySelectorAll('.game, .toy')) a.parentElement.hidden = !fits(a.getAttribute('href').split('/').pop());
}

// The ways in for grown-ups are held, not tapped. The plain links stay for a page without scripts.
function grownUps(scope, app, root) {
  for (const link of root.querySelectorAll('a.grown-link, a.grown-more')) {
    const held = hold(scope, { class: link.className, 'aria-label': `${link.textContent}: press and hold` }, 1500, () => app.go('#/grownups'), link.textContent);
    link.hidden = true;
    link.after(held);
    scope.add(() => { held.remove(); link.hidden = false; });
  }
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
  choose(app, root);
  grownUps(scope, app, root);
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
