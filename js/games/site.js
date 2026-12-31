// Building Site: work a digger, a tipper and a crane with their own levers, and finish the job.
import { h, draw, button } from '../engine/dom.js';
import { art as frame, sceneArt } from '../pals.js';
import { makeSite, verifySite } from '../road3d/site-jobs.js';
import { createSite, tierOf, CAP, CARDS, ORDER } from '../road3d/site-sim.js';
import { createSiteView } from '../road3d/site-view.js';
import { createSiteFlat } from '../road3d/site-flat.js';

const svg = body => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
const BUCKET = '<path d="M5 9h13l-2 8a3 3 0 0 1-3 2H9a3 3 0 0 1-3-2zM6 19l-1 3h3l1-2zM11 20l0 2h3l0-2z"/>';
const HOOK = '<path d="M11 2h2v7a5 5 0 1 1-8 4l2-1a3 3 0 1 0 4-3z"/>';
const TRUCK = '<path d="M2 9l12-3v9H2zM15 9h4l3 4v4h-7zM6 16a2.5 2.5 0 1 0 .1 0zM18 16a2.5 2.5 0 1 0 .1 0z"/>';
const ICON = {
  left: '<path d="M11 4 3 12l8 8v-5h10V9H11z"/>',
  right: '<path d="m13 4 8 8-8 8v-5H3V9h10z"/>',
  up: '<path d="m4 11 8-8 8 8h-5v10H9V11z"/>',
  down: '<path d="m4 13 8 8 8-8h-5V3H9v10z"/>',
  out: '<path d="M3 4h3v16H3zM8 10h7V6l7 6-7 6v-4H8z"/>',
  in: '<path d="M3 4h3v16H3zM22 10h-7V6l-7 6 7 6v-4h7z"/>',
  scoop: '<path d="M4 13h13l-2 6H7zM8 9a7 7 0 0 1 10-4l1-3 3 7-7 1 2-2a5 5 0 0 0-6 2z"/>',
  pour: '<path d="M3 4l12 3-3 8-7-2zM15 13h3v3h-3zM18 18h3v3h-3zM12 18h3v3h-3z"/>',
  go: '<path d="M5 3l16 9-16 9z"/>',
  back: '<path d="M19 3 3 12l16 9z"/>',
  tip: '<path d="M3 3l14 6-3 7L3 10zM16 17h3v3h-3zM19 12h3v3h-3zM2 20h12v2H2z"/>',
  work: BUCKET, dig: BUCKET, hook: HOOK, grab: HOOK, haul: TRUCK, lift: HOOK,
  plan: '<path d="M5 3h14v18H5zm3 4v2h8V7zm0 4v2h8v-2zm0 4v2h5v-2z"/>',
  fence: '<path d="M3 5h3v15H3zM10.5 5h3v15h-3zM18 5h3v15h-3zM2 8h20v3H2zM2 14h20v3H2z"/>',
  slab: '<path d="M2 14h20v5H2zM5 9h14v4H5z"/>',
  walls: '<path d="M3 4h8v5H3zm10 0h8v5h-8zM3 10h4v5H3zm6 0h8v5H9zm10 0h2v5h-2zM3 16h8v5H3zm10 0h8v5h-8z"/>',
  roof: '<path d="M12 3 2 13h3v7h14v-7h3z"/>',
  cube: '<path d="M4 4h16v16H4z"/>',
  drum: '<circle cx="12" cy="12" r="9"/>',
  beam: '<path d="M2 8h20v8H2z"/>',
  crown: '<path d="M12 3 22 20H2z"/>',
};
const SHAPE_ICON = { cube: 'cube', drum: 'drum', beam: 'beam', roof: 'crown' };
const SHAPE_NAME = { cube: 'square block', drum: 'round drum', beam: 'long beam', roof: 'roof' };
const icon = (name, cls = '') => draw(svg(ICON[name]), `site-icon ${cls}`);

// What the first words say, by the job in hand and how much of the machine the driver works.
const SAY = {
  dig: { one: 'Press the big button to dig!', two: 'Turn, then Dig. Fill the truck.', arm: 'Lower the bucket in. Fill the truck.', full: 'Work the arm. Fill the truck.' },
  haul: { one: 'Press to drive and tip.', two: 'Drive to the cones, then tip.', arm: 'Drive to the cones, then tip.', full: 'Stop between the cones, then tip.' },
  lift: { one: 'Press to lift a block!', two: 'Turn the crane, then press Take.', arm: 'Set each block on its own shape.', full: 'Set each block on its own shape.' },
  plan: { one: 'Plan the job.', two: 'Plan the job.', arm: 'What comes first?', full: 'Plan the job. What comes first?' },
};

// The levers for one kind of job: groups of [name, word, spoken name].
function padsFor(kind, tier) {
  if (kind === 'plan') return [];
  if (tier === 'one') return [['', [['work', '', kind === 'dig' ? 'Dig' : kind === 'haul' ? 'Drive and tip' : 'Lift', kind]]]];
  const turn = ['Turn', [['left', 'Left', 'Turn left'], ['right', 'Right', 'Turn right']]];
  if (kind === 'haul') return [['Drive', [['go', 'Go', 'Drive forward'], ['back', 'Back', 'Drive back']]], ['Bed', [['tip', 'Tip', 'Tip the bed']]]];
  if (kind === 'dig') {
    if (tier === 'two') return [turn, ['Arm', [['dig', 'Dig', 'Dig or tip']]]];
    const boom = ['Boom', [['up', 'Up', 'Boom up'], ['down', 'Down', 'Boom down']]];
    const bucket = ['Bucket', [['scoop', 'Scoop', 'Curl the bucket'], ['pour', 'Tip', 'Open the bucket']]];
    return tier === 'arm' ? [turn, boom, bucket] : [turn, ['Stick', [['out', 'Out', 'Stick out'], ['in', 'In', 'Stick in']]], boom, bucket];
  }
  if (tier === 'two') return [turn, ['Hook', [['hook', 'Take', 'Take or put down']]]];
  const hoist = ['Hook', [['up', 'Up', 'Hook up'], ['down', 'Down', 'Hook down']]];
  const grab = ['Load', [['grab', 'Take', 'Take or let go']]];
  return tier === 'arm' ? [turn, hoist, grab]
    : [turn, ['Trolley', [['out', 'Out', 'Trolley out'], ['in', 'In', 'Trolley in']]], hoist, grab];
}

function mount(ctx, puzzle) {
  const { scope, audio } = ctx;
  const html = document.documentElement.classList;
  const calm = html.contains('calm') || Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const tier = tierOf(puzzle.level, ctx.baby);
  const sim = createSite(puzzle, { baby: ctx.baby, calm });
  const words = puzzle.level > 0 && !ctx.baby;

  const canvas = h('canvas', { class: 'site-canvas', role: 'img', 'aria-label': 'The building site' });
  const jobs = h('ol', { class: 'site-jobs', 'aria-label': 'Jobs to do' });
  const count = h('div', { class: 'site-count', role: 'img' });
  const chip = h('div', { class: 'site-chip' }, jobs, count);
  const plan = h('div', { class: 'site-plan' });
  plan.hidden = true;
  const scene = h('div', { class: 'site-view' }, canvas, chip);
  const keys = h('div', { class: 'site-keys' });
  const root = h('div', { class: `g g-site tier-${tier}${ctx.baby ? ' baby' : ''}` }, scene, keys, plan);
  ctx.stage.append(root);

  /* ---- holding a lever: a pointer, a key, or one press from a switch or screen reader ---- */
  const held = new Map(), least = new Map(), edges = new Set();
  const buttons = new Map();
  let clock = 0, demo = 0, guide = null;
  const press = (name, by, min = 0.15) => {
    if (!buttons.has(name)) return;
    const set = held.get(name) ?? (held.set(name, new Set()), held.get(name));
    if (!set.size) { audio.tap?.(); edges.add(name); }
    set.add(by);
    least.set(name, Math.max(least.get(name) ?? 0, clock + min));
    buttons.get(name).classList.add('down');
    // A hand on the levers takes over from the showing.
    demo = 0;
    sim.pilot = null;
    guide?.();
  };
  const lift = (name, by) => {
    const set = held.get(name);
    set?.delete(by);
    if (!set?.size) buttons.get(name)?.classList.remove('down');
  };
  const liftAll = () => { held.clear(); least.clear(); edges.clear(); for (const b of buttons.values()) b.classList.remove('down'); };
  const on = name => (held.get(name)?.size ?? 0) > 0 || clock < (least.get(name) ?? 0);

  let kind = null, levers = null;
  function lever([name, word, label, pic = name], inside) {
    const b = h('button', { type: 'button', class: `site-key key-${name}`, 'aria-label': label },
      icon(pic), words && word ? h('span', { class: 'site-word' }, word) : null);
    buttons.set(name, b);
    inside.on(b, 'pointerdown', e => {
      e.preventDefault();
      b.setPointerCapture?.(e.pointerId);
      b.focus({ preventScroll: true });
      press(name, e.pointerId);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) inside.on(b, type, e => lift(name, e.pointerId));
    inside.on(b, 'keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (!e.repeat) press(name, 'key');
    });
    inside.on(b, 'keyup', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lift(name, 'key'); } });
    inside.on(b, 'blur', () => lift(name, 'key'));
    inside.on(b, 'click', e => { e.preventDefault(); if (e.detail === 0) { press(name, 'once', 0.5); lift(name, 'once'); } });
    inside.on(b, 'contextmenu', e => e.preventDefault());
    return b;
  }

  function setLevers(now) {
    liftAll();
    buttons.clear();
    levers?.dispose();
    levers = scope.child();
    const pads = padsFor(now, tier);
    const groups = pads.map(([cap, list]) => h('div', { class: 'site-pad', role: 'group', 'aria-label': cap || 'Work' },
      words && cap ? h('span', { class: 'site-cap', 'aria-hidden': 'true' }, cap) : null,
      h('div', { class: 'site-pair' }, list.map(k => lever(k, levers)))));
    // A lone lever goes under the right thumb.
    const half = Math.floor(groups.length / 2) + (groups.length > 2 ? groups.length % 2 : 0);
    keys.replaceChildren(h('div', { class: 'site-hand left' }, groups.slice(0, half)), h('div', { class: 'site-hand right' }, groups.slice(half)));
  }

  /* ---- the plan ---- */
  const cards = new Map(), answers = new Map();
  let planning = null;
  function showPlan(step) {
    planning?.dispose();
    planning = scope.child();
    cards.clear();
    answers.clear();
    const list = step.cards.map(card => {
      const b = button(planning, { class: 'site-card', 'aria-pressed': 'false' }, () => {
        if (sim.plan.picked.includes(card)) return;
        sim.choose(card);
        drain();
        mark();
        guide?.();
      }, icon(card), h('span', {}, CARDS[card]));
      cards.set(card, b);
      return b;
    });
    const parts = [h('div', { class: 'site-cards' }, list)];
    if (step.ask) {
      const { hole, holds } = step.ask;
      parts.push(h('p', { class: 'site-ask' }, `The hole gives ${hole} scoops. The truck holds ${holds}. How many trips?`));
      parts.push(h('div', { class: 'site-answers' }, [1, 2, 3, 4].map(n => {
        const b = button(planning, { class: 'site-answer' }, () => {
          if (sim.plan.answered) return;
          if (!sim.answer(n)) { b.classList.add('tried'); ctx.slip(b); }
          else b.classList.add('chosen');
          drain();
          guide?.();
        }, String(n));
        answers.set(n, b);
        return b;
      })));
    }
    plan.replaceChildren(...parts);
  }
  function mark() {
    for (const [card, b] of cards) {
      const at = sim.plan.picked.indexOf(card);
      b.classList.toggle('chosen', at >= 0);
      b.setAttribute('aria-pressed', String(at >= 0));
      if (at >= 0) b.dataset.order = String(at + 1);
    }
  }

  /* ---- what the job looks like now ---- */
  let shownCount = '';
  function chips() {
    jobs.replaceChildren(...puzzle.steps.map((s, i) => {
      const state = i < sim.at ? 'done' : i === sim.at ? 'now' : 'later';
      const name = { dig: 'Dig', haul: 'Cart away', lift: 'Crane', plan: 'Plan' }[s.kind];
      return h('li', { class: `site-job ${state}`, 'aria-label': `${name}: ${state === 'later' ? 'to do' : state}` }, icon(s.kind));
    }));
    jobs.hidden = puzzle.steps.length < 2;
  }
  function tally() {
    const step = sim.current();
    let list = [], label = '';
    if (step?.kind === 'dig') {
      const got = Math.max(0, Math.min(step.scoops, Math.floor((sim.truck.load - (sim.truck.need - step.scoops * CAP)) / CAP + 0.05)));
      list = Array.from({ length: step.scoops }, (_, i) => ['dig', i < got]);
      label = `${got} of ${step.scoops} scoops in the truck`;
    } else if (step?.kind === 'lift') {
      list = sim.blocks.map(b => [SHAPE_ICON[b.shape], b.placed]);
      label = `${sim.blocks.filter(b => b.placed).length} of ${sim.blocks.length} blocks in place`;
    }
    const key = label + list.map(x => x.join()).join(';');
    if (key === shownCount) return;
    shownCount = key;
    count.hidden = !list.length;
    count.setAttribute('aria-label', label);
    count.replaceChildren(...list.map(([name, done]) => h('span', { class: `site-pip${done ? ' done' : ''}` }, icon(name))));
  }
  // The action keys say what they will do next.
  function labels() {
    const text = (name, word) => {
      const el = buttons.get(name)?.querySelector('.site-word');
      if (el && el.textContent !== word) el.textContent = word;
    };
    text('dig', sim.arm.load >= CAP * 0.4 ? 'Tip' : 'Dig');
    const holding = sim.crane?.held >= 0;
    text('hook', holding ? 'Put' : 'Take');
    text('grab', holding ? 'Put' : 'Take');
  }

  function enter() {
    kind = sim.current()?.kind ?? kind;
    root.classList.toggle('planning', kind === 'plan');
    plan.hidden = kind !== 'plan';
    setLevers(kind);
    if (kind === 'plan') showPlan(sim.current());
    chips();
    tally();
    labels();
  }

  /* ---- what happened ---- */
  const said = new Map();
  const tell = (text, again = 2.5) => {
    if (clock - (said.get(text) ?? -99) < again) return;
    said.set(text, clock);
    ctx.tell(text);
  };
  function hear(e) {
    const { type } = e;
    if (type === 'step') { enter(); tell(SAY[e.kind][tier]); guide?.(); }
    else if (type === 'stepdone') { ctx.mark(`site:${e.kind}`, true); audio.good?.(); }
    else if (type === 'scoop') { audio.thud?.(); tell('A full bucket! Now the truck.', 6); }
    else if (type === 'into') { audio.soft?.(); tell('In the truck!'); }
    else if (type === 'spilt') { audio.soft?.(); tell('On the ground. Turn to the truck.', 6); }
    else if (type === 'atspot') { audio.horn?.(); tell('At the cones. Now tip.'); }
    else if (type === 'far') tell(e.past ? 'A bit far. Back to the cones.' : 'Drive on to the cones.', 5);
    else if (type === 'tipped') { audio.thud?.(); tell('All tipped out!'); }
    else if (type === 'nothing') tell(e.over ? 'Lower the hook to the block, then take it.' : 'Move the hook over a block.', 4);
    else if (type === 'heavy') tell('Heavy! Keep inside the dotted ring.', 6);
    else if (type === 'high') tell('Lower it more, then put it down.', 4);
    else if (type === 'grab') { audio.creak?.(); tell(`The ${SHAPE_NAME[e.shape]}. Find its shape.`); }
    else if (type === 'placed') { audio.good?.(); ctx.good(scene); if (e.left) tell(`It fits! ${e.left} to go.`); }
    else if (type === 'misfit') { ctx.slip(scene); tell("That is another block's place."); }
    else if (type === 'order') tell('Something goes under this one first.');
    else if (type === 'rest') tell('Now find its own shape.', 6);
    else if (type === 'picked') { audio.good?.(); mark(); }
    else if (type === 'answered') { audio.good?.(); tell(`Yes, ${e.trips} trips.`); }
    else if (type === 'wrong') { if (e.card) ctx.slip(cards.get(e.card)); audio.soft?.(); ctx.tell(e.why); }
    else if (type === 'done') {
      ctx.guide(null);
      guide = null;
      demo = 0;
      liftAll();
      tell('The job is done!');
      chips();
      scope.after(700, () => ctx.win(scene));
    }
  }
  function drain() {
    const list = sim.events.splice(0);
    for (const e of list) hear(e);
  }

  /* ---- hints ---- */
  function nameOf(inp) {
    for (const k of ['work', 'dig', 'hook', 'grab', 'go', 'back', 'tip']) if (inp[k]) return k;
    const lever = { swing: ['left', 'right'], boom: ['up', 'down'], hoist: ['up', 'down'], stick: ['out', 'in'], trolley: ['out', 'in'], bucket: ['scoop', 'pour'] };
    for (const [k, [plus, minus]] of Object.entries(lever)) if (inp[k]) return inp[k] > 0 ? plus : minus;
    return null;
  }
  const hint = step => {
    if (sim.done) return null;
    if (kind === 'plan') {
      const now = sim.current();
      const next = ORDER.filter(c => now.cards.includes(c))[sim.plan.picked.length];
      const el = next ? cards.get(next) : answers.get(now.ask.hole / now.ask.holds);
      return step > 2 ? { el, answer: true } : el;
    }
    if (step > 2 && tier !== 'one') { demo = clock + 2.5; sim.pilot = null; }
    return buttons.get(sim.next()) ?? buttons.values().next().value;
  };
  guide = () => ctx.guide(hint);

  /* ---- what a step takes in ---- */
  const pair = (a, b) => (on(a) ? 1 : 0) - (on(b) ? 1 : 0);
  function input(dt) {
    if (clock < demo) {
      const inp = sim.auto(dt);
      const name = nameOf(inp);
      for (const [k, b] of buttons) b.classList.toggle('asked', k === name);
      return inp;
    }
    return {
      work: on('work'), dig: on('dig'), hook: edges.has('hook'), grab: edges.has('grab'),
      swing: pair('left', 'right'), boom: pair('up', 'down'), hoist: pair('up', 'down'),
      stick: pair('out', 'in'), trolley: pair('out', 'in'), bucket: pair('scoop', 'pour'),
      go: on('go'), back: on('back'), tip: on('tip'),
    };
  }

  const KEYS = {
    arrowleft: ['left'], a: ['left'], arrowright: ['right'], d: ['right'], arrowup: ['up', 'go'], arrowdown: ['down', 'back'],
    w: ['out'], s: ['in'], e: ['scoop'], q: ['pour'], ' ': ['work', 'dig', 'hook', 'grab', 'tip'],
  };
  scope.on(document, 'keydown', e => {
    const key = e.key.toLowerCase();
    if (!KEYS[key] || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    // Space on a focused button belongs to that button.
    if (key === ' ' && e.target.closest?.('button, a, input')) return;
    // With one lever, every one of these keys works it.
    const name = buttons.has('work') ? 'work' : KEYS[key].find(n => buttons.has(n));
    if (!name) return;
    e.preventDefault();
    if (!e.repeat) press(name, key);
  });
  scope.on(document, 'keyup', e => {
    const key = e.key.toLowerCase();
    if (!KEYS[key]) return;
    for (const name of buttons.has('work') ? ['work'] : KEYS[key]) lift(name, key);
  });
  scope.on(window, 'blur', liftAll);

  /* ---- the picture ---- */
  let view = null, waiting = null;
  // Without 3D the same job is done on a drawing of the site, so there is always a round to finish.
  const flat = () => {
    root.classList.add('flat');
    view = createSiteFlat(sim);
    scene.prepend(view.el);
    Object.assign(root, { view });
    // Said together, so the notice never takes the place of what to do.
    ctx.tell(`We will work from the drawing. ${SAY[kind][tier]}`);
  };
  enter();
  try {
    view = createSiteView(canvas, scope, {
      site: sim, calm, colour: ctx.ride?.colour,
      onLost: () => { liftAll(); waiting = scope.child(); waiting.after(4000, flat); },
      onBack: () => waiting?.dispose(),
    });
  } catch (e) { console.warn(e); }
  if (view) ctx.tell(SAY[kind][tier]);
  else flat();
  Object.assign(root, { sim, view }); // for checks in the browser
  guide();

  let last = 0, owed = 0, frame = 0, woke = 0;
  const STEP = 1 / 60;
  const tick = now => {
    frame = requestAnimationFrame(tick);
    const ms = last ? now - last : 0;
    last = now;
    const dt = Math.min(0.1, ms / 1000);
    clock += dt;
    owed += dt;
    while (owed >= STEP) {
      owed -= STEP;
      if (sim.done || kind === 'plan') continue;
      sim.step(STEP, input(STEP));
      edges.clear();
      drain();
    }
    if (demo && clock >= demo) {
      demo = 0;
      sim.pilot = null;
      for (const b of buttons.values()) b.classList.remove('asked');
    }
    // Working a lever counts as playing: no hint while a machine is being moved.
    if (guide && clock - woke > 1 && [...held.values()].some(s => s.size)) { woke = clock; guide(); }
    tally();
    labels();
    view?.pace(ms);
    view?.draw(dt);
  };
  const run = () => {
    cancelAnimationFrame(frame);
    last = 0;
    if (document.hidden) liftAll();
    else frame = requestAnimationFrame(tick);
  };
  scope.on(document, 'visibilitychange', run);
  scope.add(() => cancelAnimationFrame(frame));
  run();
}

export default {
  id: 'site',
  title: 'Building Site',
  family: 'cars',
  place: 'Dig Yard',
  skill: 'Cause and effect, then planning',
  tip: 'Ask what the machine will do before the lever is pushed, and what has to happen first.',
  free: false,
  top: 10,
  voice: 'cars',
  paper: 'cars',
  close: 'What a site. Every job finished.',
  ask: 'Which machine would you like to drive? Why?',
  make: (level, rng) => makeSite(level, rng),
  verify: (puzzle, level) => verifySite(puzzle, level),
  mount,
  art: () => frame('<rect width="160" height="112" class="f-sky"/><rect y="82" width="160" height="30" class="f-wood"/>'
    + '<rect x="24" y="78" width="58" height="14" rx="7" class="f-ink"/><rect x="30" y="54" width="34" height="24" rx="3" class="f-sun"/><rect x="34" y="42" width="18" height="16" class="f-sun"/><rect x="38" y="46" width="10" height="10" class="f-foam"/>'
    + '<path d="M60 62 94 28l30 30" fill="none" class="s-amber" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M112 54h26l-5 20h-14z" class="f-ink"/><path d="M112 82a18 10 0 0 1 36 0z" class="f-amber"/>', 160, 112),
  scene: () => sceneArt('A digger and a crane on a building site', '<rect y="170" width="400" height="44" class="f-wood"/>'
    + '<rect x="290" y="50" width="14" height="124" class="f-sun"/><rect x="190" y="44" width="150" height="10" class="f-sun"/><path d="M214 54v58" class="s-foam" fill="none" stroke-width="3"/><rect x="196" y="112" width="36" height="30" class="f-red"/>'
    + '<rect x="50" y="170" width="110" height="24" rx="12" class="f-ink"/><rect x="62" y="128" width="64" height="42" rx="5" class="f-sun"/><rect x="70" y="106" width="34" height="28" class="f-sun"/><rect x="77" y="112" width="20" height="18" class="f-foam"/>'
    + '<path d="M118 142 162 96l34 46" fill="none" class="s-amber" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><path d="M180 138h36l-6 28h-20z" class="f-ink"/>'),
};
