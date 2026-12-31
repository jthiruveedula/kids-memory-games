// The painting screen: paper, paints, brushes, the mixing tray and the frame at the end.
import { button, draw, h, pic } from '../../js/engine/dom.js';
import { one, seeded } from '../../js/engine/random.js';
import { dayOf, mix } from '../../js/today.js';
import { BRUSHES, ERASER, FIRST, MORE, PATTERNS, PATTERN_SAY, SIZES, patternSample, sample } from './brushes.js';
import { icon } from './icons.js';
import { BASE, BOXES, CHIPS, mixPaints, mixWords, paint, wheelHex } from './mix.js';
import { swapOf } from './draw.js';
import { kaleidoId } from './catalog.js';
import { driveCard, drives } from './drive.js';
import { exampleColours } from './example.js';
import { artFrom } from './photo.js';
import { ownArt } from './own.js';
import { keyFor, MOST, SIGN, signLayer, tick } from './signs.js';
import { Easel, PRINTED, readingOrder } from './paint.js';
import { families, isMagic, look, tint, tray as palette } from './palette.js';
import { download, house, preview, sheet, tileWidth } from './parts.js';
import { keepButtons } from './share.js';
import { printSheet } from './print.js';
import { EASY, STAMPS, face } from './stamps.js';
import { whoFirst } from './hello.js';
import { pacer } from './undo.js';
import { WHOLE, closer, farther, shift } from './view.js';
import { FrameAsk, LINES, Noticer } from './voice.js';

// A stretch of sea for the whale to swim into: sky behind it, and a wave in front of its belly.
const SKY = '<svg viewBox="0 0 400 144" preserveAspectRatio="xMidYMid slice"><path class="f-sky" d="M0 0h400v144H0z"/><circle class="f-sun" cx="92" cy="34" r="18"/><path class="f-foam" d="M262 40a15 15 0 0 1 24-12 20 20 0 0 1 34 2 13 13 0 0 1 4 26h-50a10 10 0 0 1-12-16z"/><path class="f-sea" d="M0 98q50-12 100 0t100 0 100 0 100 0v46H0z"/></svg>';
const WAVE = '<svg viewBox="0 0 400 144" preserveAspectRatio="xMidYMax slice"><path class="f-sea" d="M0 120q40-14 80 0t80 0 80 0 80 0 80 0v24H0z"/><path class="f-foam" d="M58 130h44a4 4 0 0 1 0 8H58a4 4 0 0 1 0-8zM286 126h52a4 4 0 0 1 0 8h-52a4 4 0 0 1 0-8z"/></svg>';
const bay = () => h('div', { class: 'bay' }, draw(SKY), h('div', { class: 'swim' }, pic('whale')), draw(WAVE));

const CALM = 6000;        // quiet sea before the next choice appears
const ENTRANCE = 2400;    // a vehicle or creature of their own coming on, which is all there is to wait for
const HUES = 10;
const HOLD = 600;         // a press this long keeps a colour close
const WHITE = paint('white', '#ffffff');
const SLICES = { B: [4, 6], C: [4, 6, 8, 12] };   // what kaleidoscope paper can be cut into
// A little wheel of n spokes.
const wheelOf = n => `<svg viewBox="-12 -12 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle r="10"/><path d="${Array.from({ length: n }, (_, i) => {
  const a = (i / n - .25) * 2 * Math.PI;
  return `M0 0L${(10 * Math.cos(a)).toFixed(2)} ${(10 * Math.sin(a)).toFixed(2)}`;
}).join('')}"/></svg>`;
// Faint lines at the edges of the slices, and between them when reflected. Only to look at.
const guideLines = (n, flip) => Array.from({ length: flip ? 2 * n : n }, (_, i) => {
  const a = (i / (flip ? 2 * n : n) - .25) * 2 * Math.PI;
  return `<path d="M600 450L${(600 + 750 * Math.cos(a)).toFixed(1)} ${(450 + 750 * Math.sin(a)).toFixed(1)}"/>`;
}).join('');

export function painting(app, scope, page) {
  const { prefs, audio, gallery } = app;
  const studio = prefs.studio;            // a quiet screen with everything on it, chosen by a grown-up
  const band = prefs.kit;
  const big = band !== 'A';
  const rng = Math.random;
  const words = [...page.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  let boxAt = Math.floor(seeded(mix(dayOf(), words))() * BOXES.length);
  let held = paint(CHIPS[0], BOXES[boxAt].shades[0]);
  let real = held;          // the last colour that can go in the mixing tray
  const shelves = families(new Date(), { spooky: prefs.spooky });
  let family = shelves.find(f => f.id === app.family) ?? shelves[0];
  const turns = page.turns ?? 0;          // above 0 on kaleidoscope paper
  // The youngest start a kaleidoscope with rainbow paint, so the first scribble is already a pattern.
  if (turns && !big) held = palette({ band, family: family.id, box: boxAt }).magic.find(p => p.hex === 'rainbow') ?? paint('rainbow', 'rainbow');
  let brush = BRUSHES[FIRST[band][0]];
  let ready = false, dirty = false, framedSame = false, talked = 0, last = performance.now(), glowed = 0, sounded = 0, saveTimer = null;
  let ask = null;
  const say = text => { talked = performance.now(); if (!studio) app.say(text); };
  const noticer = new Noticer(text => { if (performance.now() - talked > 3000) say(text); }, rng);
  const frameAsk = new FrameAsk(band, performance.now());

  // Paper
  const box = h('div', { class: 'easel', role: 'application', tabindex: '0', 'aria-label': `${turns ? `Kaleidoscope, ${turns} slices` : page.alt ?? page.title}. Arrow keys move between spaces, Enter colours.` });
  // Where the keys are: a ring over the space, and its name read out.
  const spot = h('span', { class: 'key-spot', 'aria-hidden': 'true', hidden: true });
  const heard = h('p', { class: 'sr-only', role: 'status' });
  const over = h('div', { class: 'over', hidden: true });
  const idleHand = button(scope, { class: 'big idle-hand', 'aria-label': 'Show me how', hidden: true }, () => showMe(), icon('hand'));
  const paper = h('div', { class: 'paper', 'aria-busy': 'true' }, box, spot, heard, idleHand);
  const easel = new Easel(box, {
    touch() { audio.unlock(); stir(); closeTray(); idleHand.hidden = true; if (stale) fillChips(); },
    start() { stir(); },
    slow() { app.level = Math.min(2, Math.max(app.level ?? 0, easel.tier) + 1); },   // the next page opens on lighter paper
    end() { noticer.did('stroke'); },
    fill(id, hex) { if (hex) { audio.tone(420, .16, { slide: .6, gain: .12 }); noticer.did('fill'); } else if (hex === null) audio.soft(); },
    change() { dirty = true; framedSame = false; stir(); buttons(); saveSoon(); },
    sound(b, speed) {
      const now = performance.now();
      if (now - sounded < 110) return;
      sounded = now;
      audio.tone((b.note ?? 240) * (1 + Math.min(.2, speed * .05)), .09, { type: 'sine', gain: .035 });
    },
    stamp() { audio.tone(300, .12, { slide: .7, gain: .1 }); },
    view() { lookView(); },
  }, rng);
  easel.stage = prefs.stage;
  easel.turns = page.turns ?? 1;
  easel.level = app.level ?? 0;
  easel.nib = { A: 56, B: 32 }[band] ?? 0;
  if (big) easel.thick = { brush: SIZES[prefs.widths.brush], rub: SIZES[prefs.widths.rub] };
  easel.zooms = big;
  easel.pinches = band === 'C';   // younger hands rest on the paper: they get the buttons only
  if (!big) { easel.reach = 24; easel.size = 170; }   // small hands land a little to one side

  function stir() { last = performance.now(); }

  // Top bar
  const may = pacer();
  const back = button(scope, { class: 'big undo', 'aria-label': 'Go back one step' }, () => { stir(); if (may(performance.now()) && easel.canUndo) { easel.undo(); audio.soft(); noticer.undid(); } }, icon('back'));
  const forth = button(scope, { class: 'big redo', 'aria-label': 'Put it back' }, () => { stir(); if (easel.canRedo) { easel.redo(); audio.tap(); } }, icon('forth'));
  const hand = button(scope, { class: 'big hand', 'aria-label': 'Show me how', hidden: !prefs.hand || studio }, () => showMe(), icon('hand'));
  const done = button(scope, { class: 'big done', 'aria-label': 'Finished' }, () => finish(), pic('check'));
  // Never disabled for real: a small finger on a sleeping button should not fall through to nothing.
  let redraw = null;
  function buttons() {
    back.classList.toggle('asleep', !easel.canUndo); back.setAttribute('aria-disabled', String(!easel.canUndo));
    forth.classList.toggle('asleep', !easel.canRedo); forth.setAttribute('aria-disabled', String(!easel.canRedo));
    if (redraw) redraw.hidden = !easel.blank;
  }

  // Tools
  const inHand = h('span', { class: 'in-hand', role: 'img' });   // shown on the full page
  const tools = h('div', { class: 'tools', role: 'group', 'aria-label': 'Tools' });
  const toolButtons = new Map();
  const isOn = id => (easel.mode === 'stamp' ? 'stamp' : easel.mode === 'fill' && easel.brush !== 'eraser' ? 'bucket' : easel.brush === 'eraser' ? 'eraser' : brush.id) === id;
  const tool = (id, name, act) => { const b = button(scope, { class: 'big tool', 'aria-label': name, 'aria-pressed': 'false', 'data-tool': id }, act, icon(id)); toolButtons.set(id, b); return b; };
  function take(id) {
    stir();
    if (id === 'bucket') { easel.mode = 'fill'; easel.brush = brush; }
    else if (id === 'eraser') { easel.brush = 'eraser'; easel.mode = 'paint'; }
    else { brush = BRUSHES[id]; easel.mode = 'paint'; easel.brush = brush; }
    audio.tap();
    say(id === 'bucket' ? 'Fill!' : id === 'eraser' ? ERASER.say : brush.say);
    closeTray();
    lookTools();
  }
  function takeStamp(id) {
    stir(); easel.mode = 'stamp'; easel.brush = brush; easel.stamp = id;
    audio.tap(); say(`${STAMPS[id].name}!`); closeTray(); lookTools();
  }
  function lookNow() {
    const id = isOn('eraser') ? 'eraser' : isOn('bucket') ? 'bucket' : isOn('stamp') ? 'stamp' : brush.id;
    const name = id === 'eraser' ? ERASER.say : id === 'bucket' ? 'Fill' : id === 'stamp' ? STAMPS[easel.stamp].name : brush.say;
    inHand.replaceChildren(id === 'stamp' ? stampFace(easel.stamp) : icon(id), ...(id === 'eraser' ? [] : [h('i', {})]));
    inHand.setAttribute('aria-label', id === 'eraser' ? name : `${name}, ${held.name}`);
  }
  const stampFace = id => draw(face(id, tint(held)), 'ico');
  // The simplest tools have one stamp button. Touching it again brings the next stamp.
  const nextStamp = () => takeStamp(isOn('stamp') ? EASY[(EASY.indexOf(easel.stamp) + 1) % EASY.length] : easel.stamp);
  const slot = big ? button(scope, { class: 'big tool', 'aria-pressed': 'false', 'aria-expanded': 'false' }, (from, event) => (isOn('stamp') || isOn(brush.id) ? openBrushes(from, event) : take(brush.id))) : null;
  const more = big ? button(scope, { class: 'big tool more', 'aria-label': 'More brushes', 'aria-expanded': 'false' }, openBrushes, icon('more')) : null;
  const mixer = button(scope, { class: 'big tool mixer', 'aria-label': 'Mix two colours', 'aria-expanded': 'false' }, () => openMixer(), icon('mixer'));
  tools.append(tool('bucket', 'Fill', (from, event) => (big && !tray && isOn('bucket') ? openStrip('patterns', from, event) : take('bucket'))), ...(big ? [slot, more] : [tool(brush.id, brush.say, () => take(brush.id)), tool('stamp', 'Stamp', nextStamp)]), tool('eraser', ERASER.say, (from, event) => (big && !tray && isOn('eraser') ? openStrip('rub', from, event) : take('eraser'))), ...(big ? [mixer] : [])); // mixing starts with the 4 to 6 tools
  if (big) for (const id of ['eraser', 'bucket']) toolButtons.get(id).setAttribute('aria-expanded', 'false');
  const paintHex = () => (held.hex.startsWith('#') ? held.hex : tint(held).startsWith('#') ? tint(held) : '#e8b021');
  const thickness = kind => h('span', { class: `nib n${prefs.widths[kind]} mark`, 'aria-hidden': 'true' });
  // A small mark on the button says what is set: the thickness of the line, or what the bucket lays.
  const laid = () => { const c = patternSample(easel.pattern, paintHex()); c.className = 'mark laid'; return c; };
  function lookTools() {
    const stamping = isOn('stamp');
    if (slot) { slot.replaceChildren(...(stamping ? [stampFace(easel.stamp)] : [icon(brush.id), thickness('brush')])); slot.setAttribute('aria-label', stamping ? STAMPS[easel.stamp].name : brush.say); slot.setAttribute('aria-pressed', String(stamping || isOn(brush.id))); }
    for (const [id, b] of toolButtons) {
      b.setAttribute('aria-pressed', String(isOn(id)));
      if (big && id === 'eraser') b.replaceChildren(icon(id), thickness('rub'));
      if (big && id === 'bucket') b.replaceChildren(icon(id), laid());
      if (id === 'stamp') { b.replaceChildren(stampFace(easel.stamp)); b.setAttribute('aria-label', `Stamp: ${STAMPS[easel.stamp].name}`); }
    }
    lookNow();
  }

  // Paints
  const chips = h('div', { class: `chips ${big ? 'many' : ''} ${band === 'C' ? 'wide' : ''}`, role: 'group', 'aria-label': 'Colours' });
  const chipFor = (p, extra = '') => button(scope, { class: `chip ${extra}`, style: { '--paint': look(p) }, 'aria-label': p.name, 'data-hex': p.hex, 'aria-pressed': String(p.hex === held.hex) }, () => {
    stir(); audio.tap();
    if (tray && !isMagic(p)) return pour(p);
    hold(p); prefs.used(p); stale = true; say(p.name); noticer.chose(p.name);
    if (easel.brush === 'eraser') { easel.brush = brush; easel.mode = big ? 'paint' : 'fill'; }
    closeTray(); lookTools();
  });
  // Colours stay put under a finger: lately used ones only move up when painting starts again.
  let stale = false;
  const shown = new Map();
  // Colour by sign: a switch for older hands. While it is on, the key stands where the paints were.
  let signs = null;
  const signed = big && !page.blank && !page.activity && !page.photo && !page.own
    ? button(scope, { class: 'signs-switch', 'aria-label': 'Colour by sign', 'aria-pressed': 'false' }, () => { audio.tap(); stir(); closeTray(); flipSigns(); }, icon('signs'))
    : null;
  const tab = big ? button(scope, { class: 'family', 'aria-expanded': 'false' }, () => openFamilies()) : null;
  function fillChips() {
    stale = false;
    const on = palette({ band, family: family.id, box: boxAt, party: family.party, pinned: prefs.pinned, recents: prefs.recents });
    shown.clear();
    for (const p of [...on.family, ...on.magic, ...on.mine]) shown.set(p.hex, p);
    const group = (name, paints, extra) => (paints.length ? h('div', { class: `paints ${name}` }, ...paints.map(p => chipFor(p, extra?.(p)))) : null);
    if (!big) return chips.replaceChildren(...on.family.map(p => chipFor(p)), ...on.magic.map(p => chipFor(p, 'magic')));
    if (signs) {
      const keys = signs.key.map(({ sign, hex, name }) => {
        const chip = chipFor(paint(name, hex), 'keyed');
        chip.setAttribute('aria-label', `Sign ${sign}, ${name}`);
        chip.append(h('span', { class: 'sign', 'aria-hidden': 'true' }, String(sign)));
        return chip;
      });
      if (signs.layer.done) keys.push(h('span', { class: 'key-done', role: 'img', 'aria-label': 'A tick means the part stays white. It is finished.' }, tick(), 'white'));
      return chips.replaceChildren(signed, h('div', { class: 'paints key' }, ...keys));
    }
    tab.replaceChildren(icon(family.icon), h('span', { class: 'now', 'aria-hidden': 'true' }));
    tab.setAttribute('aria-label', `${family.name} colours. More colours`);
    chips.replaceChildren(...[tab, signed, group('own', on.family), h('span', { class: 'divide', 'aria-hidden': 'true' }, icon('star')), group('stars', on.magic, () => 'magic'),
      group('mine', on.mine, p => (prefs.isPinned(p) ? 'mine pinned' : 'mine'))].filter(Boolean));
  }
  function flipSigns() {
    unshow();
    if (signs) { signs.layer.remove(); signs = null; if (plainPeek) peek.replaceChildren(plainPeek); }
    else if (ready) {
      const { key, of, colours: agreed } = keyFor(colours ??= exampleColours(page, original), easel.parts, MOST[band]);
      if (!key.length) return;
      const [width, height] = easel.mapSize;
      signs = { key, colours: agreed, layer: signLayer(box, { parts: easel.parts, of, width, height, size: SIGN[band], map: easel.map }) };
      signs.layer.fit(easel.view.z);
      const small = easel.examplePicture(agreed, tileWidth());
      if (small && plainPeek) peek.replaceChildren(small);
    }
    signed.setAttribute('aria-pressed', String(!!signs));
    fillChips(); chips.scrollTo(0, 0); signed.focus({ preventScroll: true });
  }
  function openFamilies() {
    if (strip === 'families') return closeTray();
    closeTray(); stir(); audio.tap(); showStrip('families'); tab.setAttribute('aria-expanded', 'true');
  }
  function openFamily(f) {
    stir(); audio.tap(); family = f; app.family = f.id; say(`${f.name} colours!`);
    closeTray(); fillChips(); chips.scrollTo(0, 0); tab.focus({ preventScroll: true });
  }
  if (band === 'C') {
    let timer = null, pinnedNow = false;
    const drop = () => clearTimeout(timer);
    scope.add(drop);
    scope.on(chips, 'pointerdown', event => {
      drop(); pinnedNow = false;
      const p = shown.get(event.target.closest('.chip')?.dataset.hex);
      if (p && !tray) timer = setTimeout(() => { pinnedNow = true; prefs.pin(p); stale = true; audio.good(); say(prefs.isPinned(p) ? `Keeping ${p.name} close!` : `Putting ${p.name} back!`); }, HOLD);
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave', 'scroll']) scope.on(chips, type, drop);
    scope.on(chips, 'contextmenu', event => event.preventDefault());
    // The lift after a long press is not a tap.
    chips.addEventListener('click', event => { if (pinnedNow) { event.stopPropagation(); pinnedNow = false; fillChips(); } }, true);
  }
  function hold(p) {
    held = p; easel.colour = p.hex;
    if (!isMagic(p)) real = p;
    el.style.setProperty('--held', tint(p));
    el.style.setProperty('--held-look', look(p));
    for (const c of el.querySelectorAll('.chip')) c.setAttribute('aria-pressed', String(c.dataset.hex === p.hex));
    for (const b of over.querySelectorAll('[data-brush]')) b.replaceChildren(sample(b.dataset.brush, p.hex));
    for (const b of over.querySelectorAll('[data-pattern]')) b.replaceChildren(patternSample(b.dataset.pattern, paintHex()));
    lookTools();
  }

  // Mixing tray and the strip over the paper
  let tray = null;     // { a, b, arm, out }
  let strip = null;    // 'brushes' | 'stamps' | 'mix' | 'wheel' | 'families'
  let ring = 1;
  const wells = { a: well('a', 'First colour'), b: well('b', 'Second colour'), out: button(scope, { class: 'big well out', 'aria-label': 'New colour' }, () => { if (tray?.out) { audio.good(); closeTray(); } else say(LINES.change ?? 'Pick two colours!'); }) };
  const shut = button(scope, { class: 'big tool', 'aria-label': 'Put the mixing tray away' }, () => { audio.tap(); closeTray(); }, pic('back'));
  const mixRow = h('div', { class: 'tools mixing', role: 'group', 'aria-label': 'Mixing tray', hidden: true }, shut, wells.a, h('span', { class: 'sum', 'aria-hidden': 'true' }, '+'), wells.b, h('span', { class: 'sum', 'aria-hidden': 'true' }, '='), wells.out);
  function well(id, name) { return button(scope, { class: 'big well', 'aria-label': name }, () => { if (!tray) return; audio.tap(); stir(); tray.arm = id; lookWells(); }); }
  function lookWells() {
    for (const id of ['a', 'b', 'out']) {
      const p = tray[id];
      wells[id].classList.toggle('empty', !p);
      wells[id].classList.toggle('armed', tray.arm === id);
      wells[id].style.setProperty('--paint', p?.hex ?? 'transparent');
      wells[id].setAttribute('aria-label', `${{ a: 'First colour', b: 'Second colour', out: 'New colour' }[id]}: ${p?.name ?? 'empty'}`);
    }
  }
  function openMixer() {
    stir(); audio.tap();
    tray = { a: real, b: null, out: null, arm: 'b' };
    tools.hidden = true; mixRow.hidden = false;
    mixer.setAttribute('aria-expanded', 'true');
    say('Pick another colour to mix!');
    lookWells(); showStrip('mix');
    wells.b.focus({ preventScroll: true });
  }
  function pour(p) {
    tray[tray.arm] = p;
    if (tray.a && tray.b) {
      const made = mixPaints(tray.a, tray.b);
      if (!made) { tray.b = null; tray.out = null; tray.arm = 'b'; say(LINES.tired); }
      else {
        tray.out = made; tray.arm = 'b';
        hold(made); prefs.keep(made); prefs.used(made); stale = true; audio.splash(); say(mixWords(tray.a, tray.b, made));
        showStrip(strip);
      }
    } else { tray.arm = tray.a ? 'b' : 'a'; say(p.name); }
    lookWells();
  }
  function closeTray() {
    if (tray) { tray = null; tools.hidden = false; mixRow.hidden = true; mixer.setAttribute('aria-expanded', 'false'); if (easel.brush === 'eraser') take(big ? brush.id : 'bucket'); }
    if (strip) { if (over.contains(document.activeElement)) opener?.focus(); strip = null; over.hidden = true; over.replaceChildren(); opener = null; tab?.setAttribute('aria-expanded', 'false'); for (const b of [slot, more, toolButtons.get('eraser'), toolButtons.get('bucket'), slices]) if (b?.hasAttribute('aria-expanded')) b.setAttribute('aria-expanded', 'false'); }
  }
  // Opens a strip from a tool button. Opened by keyboard, it takes the focus with it, and Escape gives it back.
  let opener = null;
  function openStrip(kind, from, event) {
    if (strip === kind) return closeTray();
    closeTray(); stir(); audio.tap(); showStrip(kind);
    opener = from;
    from.setAttribute('aria-expanded', 'true');
    if (event?.detail === 0) over.querySelector('button')?.focus();
  }
  function openBrushes(from, event) {
    openStrip('brushes', from, event);
  }
  scope.on(document, 'keydown', event => {
    if (event.key !== 'Escape' || el.querySelector('.veil')) return;
    if (!opener) { if (el.classList.contains('tucked')) { tuck.click(); tuck.focus(); } return; }
    const from = opener;
    closeTray(); from.focus();
  });
  // Painting by keyboard: arrows walk the spaces, Enter or Space colours the one with the ring.
  let at = 0;
  function atSpace(word) {
    const spaces = readingOrder(easel.parts, easel.mapSize);
    const part = spaces[at = (at + spaces.length) % spaces.length];
    if (!part) return null;
    const [w, hi] = easel.mapSize;
    // The ring sits on the paper, so it follows a closer look.
    const where = box.getBoundingClientRect(), frame = paper.getBoundingClientRect();
    spot.style.setProperty('left', `${where.left - frame.left + where.width * (part.seed[0] + .5) / w}px`);
    spot.style.setProperty('top', `${where.top - frame.top + where.height * (part.seed[1] + .5) / hi}px`);
    spot.hidden = false;
    easel.glow(part.id);
    heard.textContent = `${part.id === 1 ? 'Paper round the picture' : `Space ${at + 1} of ${spaces.length}`}, ${word ?? (easel.fillOf(part.id) ? 'coloured' : 'not filled in')}.`;
    return part;
  }
  scope.on(box, 'keydown', event => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    const press = event.key === 'Enter' || event.key === ' ';
    if (!ready || (!step && !press) || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    unshow(); stir(); closeTray(); idleHand.hidden = true;
    if (step) { at += spot.hidden ? 0 : step; atSpace(); return; }
    const part = atSpace();
    if (!part || event.repeat) return;
    audio.unlock(); if (stale) fillChips();
    easel.keyPress(part);
    atSpace(easel.mode === 'stamp' ? 'stamped' : undefined);
  });
  for (const type of ['pointerdown', 'blur']) scope.on(box, type, () => { spot.hidden = true; });
  // Three dots, three thicknesses. A choice puts its tool in the hand.
  const lineSizes = kind => h('div', { class: 'sizes', role: 'group', 'aria-label': 'Line size' }, ...['Thin line', 'Middle line', 'Thick line'].map((name, i) =>
    button(scope, { class: 'big tool', 'aria-label': name, 'aria-pressed': String(prefs.widths[kind] === i) }, () => {
      prefs.setWidth(kind, i); easel.thick[kind] = SIZES[i];
      take(kind === 'rub' ? 'eraser' : brush.id); say(name);
    }, h('span', { class: `nib n${i}`, 'aria-hidden': 'true' }))));
  function showStrip(kind) {
    strip = kind;
    const kids = kind === 'brushes'
      ? [...FIRST.B, ...MORE].filter((id, i, all) => all.indexOf(id) === i).map(id => button(scope, { class: 'big tool', 'aria-label': BRUSHES[id].say, 'aria-pressed': String(isOn(id)), 'data-brush': id }, () => take(id), sample(id, held.hex)))
        .concat(lineSizes('brush'), h('span', { class: 'split', 'aria-hidden': 'true' }),
          button(scope, { class: 'big tool', 'aria-label': 'Wash the page' }, () => askWash(), icon('wash')),
          button(scope, { class: 'big tool', 'aria-label': 'Stamps' }, () => { audio.tap(); showStrip('stamps'); }, icon('stamp')),
          button(scope, { class: 'big tool', 'aria-label': 'Print' }, () => askPrint(), icon('print')))
      : kind === 'rub' ? [lineSizes('rub')]
      : kind === 'patterns' ? [null, ...PATTERNS].map(id => button(scope, { class: 'big tool', 'aria-label': id ? PATTERN_SAY[id] : 'Plain', 'aria-pressed': String(easel.pattern === id), 'data-pattern': id ?? '' },
        () => { easel.pattern = id; take('bucket'); say(id ? PATTERN_SAY[id] : 'Plain'); }, patternSample(id, paintHex())))
      : kind === 'slices' ? SLICES[band].map(n => button(scope, { class: 'big tool slice', 'aria-label': `${n} slices`, 'aria-pressed': String(n === turns), 'data-slices': n }, () => recut(n), draw(wheelOf(n), 'ico'), h('span', { 'aria-hidden': 'true' }, String(n))))
      : kind === 'stamps'
        ? Object.keys(STAMPS).map(id => button(scope, { class: 'big tool', 'aria-label': STAMPS[id].name, 'aria-pressed': String(isOn('stamp') && easel.stamp === id) }, () => takeStamp(id), stampFace(id)))
      : kind === 'families'
        ? shelves.map(f => button(scope, { class: 'big fam', 'aria-label': `${f.name} colours`, 'aria-pressed': String(f.id === family.id) }, () => openFamily(f), icon(f.icon),
          h('span', { class: 'taste', 'aria-hidden': 'true' }, ...palette({ band: 'B', family: f.id, box: boxAt, party: f.party }).family.slice(0, 4).map(p => h('i', { style: { '--paint': p.hex } })))))
      : kind === 'wheel'
        ? [button(scope, { class: 'big tool', 'aria-label': 'Back to my colours' }, () => { audio.tap(); showStrip('mix'); }, pic('back')),
          ...Array.from({ length: HUES }, (_, i) => { const hex = wheelHex(i * 360 / HUES, ring); return chipFor({ name: 'this colour', hex, mixed: 0 }, 'round'); }),
          button(scope, { class: 'big tool', 'aria-label': ['Light colours', 'Bright colours', 'Deep colours'][ring] }, () => { audio.tap(); ring = (ring + 1) % 3; showStrip('wheel'); }, icon('again'))]
        : [chipFor(WHITE), chipFor(paint('brown', BASE.brown)), ...(big ? [] : [chipFor(paint('black', BASE.black))]), ...prefs.mine.map(m => chipFor(m, 'mine')),
          button(scope, { class: 'big tool', 'aria-label': 'Another box of paints' }, () => { audio.tap(); boxAt = (boxAt + 1) % BOXES.length; family = shelves[0]; app.family = family.id; fillChips(); say('New paints!'); }, icon('box')),
          big ? button(scope, { class: 'big tool', 'aria-label': 'Every colour' }, () => { audio.tap(); showStrip('wheel'); }, icon('wheel')) : null].filter(Boolean);
    over.replaceChildren(...kids);
    over.hidden = false;
  }

  // Under the paper: the other way to draw this page, and a closer look at it
  const small = (name, label, act, text) => button(scope, { class: `small ${text ? 'worded' : ''}`, 'aria-label': label }, () => { stir(); closeTray(); audio.tap(); act(); }, icon(name), text ? h('span', {}, text) : null);
  const other = big ? swapOf(page.id) : null;
  const go = next => easel.look(next(easel.view));
  const zoom = big ? { out: small('minus', 'Smaller', () => go(farther)), in: small('plus', 'Closer', () => go(closer)) } : null;
  const moves = zoom ? [small('left', 'Look left', () => go(v => shift(v, .3, 0))), small('up', 'Look up', () => go(v => shift(v, 0, .3))), small('down', 'Look down', () => go(v => shift(v, 0, -.3))), small('right', 'Look right', () => go(v => shift(v, -.3, 0)))] : [];
  for (const b of zoom ? [zoom.out, zoom.in, ...moves] : []) b.classList.add('nearer');
  // Every mark twice, either side of a dashed line that is never part of the picture.
  const axis = h('div', { class: 'axis', 'aria-hidden': 'true', hidden: true });
  // On kaleidoscope paper the oldest painters get reflections instead, and the others nothing.
  const mirror = big && (!turns || band === 'C') ? small('mirror', turns ? 'Reflect' : 'Mirror painting', () => {
    if (turns) {
      easel.flip = !easel.flip; lookGuides();
      mirror.setAttribute('aria-pressed', String(easel.flip));
      return say(easel.flip ? 'Reflect!' : 'Just turning');
    }
    easel.mirror = !easel.mirror; axis.hidden = !easel.mirror;
    mirror.setAttribute('aria-pressed', String(easel.mirror));
    say(easel.mirror ? 'Mirror!' : 'One brush');
  }) : null;
  mirror?.setAttribute('aria-pressed', 'false');
  mirror?.classList.add('mirror');
  // How many slices, and where their edges are.
  const slices = turns && big ? button(scope, { class: 'small worded slices', 'aria-label': `${turns} slices. Change`, 'aria-expanded': 'false' },
    (from, event) => openStrip('slices', from, event), draw(wheelOf(turns), 'ico'), h('span', {}, `${turns} slices`)) : null;
  // Another number on clean paper keeps the same page; a painted one is put by unfinished and a new one begins.
  function recut(n) {
    audio.tap(); closeTray();
    if (n === turns || !ready) return slices.focus({ preventScroll: true });
    say(`${n} slices!`);
    app.go(`page/${kaleidoId(n, easel.blank ? parseInt(page.id.split('-')[2], 36) : Math.random() * 1e6)}`);
  }
  let guides = null;
  if (turns && band === 'C') {
    const holder = document.createElement('div');
    holder.innerHTML = '<svg class="kaleido-guides" viewBox="0 0 1200 900" aria-hidden="true"></svg>';
    guides = holder.firstChild;
  }
  function lookGuides() { if (guides) guides.innerHTML = guideLines(turns, easel.flip); }
  lookGuides();
  // The full page: everything steps aside but the picture and what is in hand. The same button, or Escape, brings it back.
  const tuck = small('tuck', 'Full page', () => {
    const on = el.classList.toggle('tucked');
    tuck.setAttribute('aria-label', on ? 'Bring the tools back' : 'Full page');
    tuck.replaceChildren(icon(on ? 'untuck' : 'tuck'));
  });
  tuck.classList.add('tuck');
  // A small coloured picture stays beside the paper to copy from. Hold it to see the whole page coloured that way. The youngest tap once to see it and again to go back.
  // Dots and mazes have none: there is nothing to suggest.
  const peek = page.blank || page.activity || page.photo || page.own ? null : h('button', { type: 'button', class: 'small peek', 'aria-label': big ? 'Hold to see it coloured' : 'See it coloured', 'aria-pressed': 'false' }, preview(page));
  const plainPeek = peek?.firstChild;
  let original = null, colours = null;
  let latched = false;      // tapped up, not held: it stays until something else is touched
  function show() {
    if (!ready || easel.showing) return;
    stir(); closeTray(); audio.tap();
    easel.showExample(signs?.colours ?? (colours ??= exampleColours(page, original)));
    peek.setAttribute('aria-pressed', String(easel.showing));
  }
  function unshow() {
    latched = false;
    if (!easel.showing) return;
    stir(); easel.hideExample();
    peek.setAttribute('aria-pressed', 'false');
  }
  const flip = () => {
    if (easel.showing) return unshow();
    show(); latched = easel.showing;
  };
  if (peek) {
    scope.on(peek, 'contextmenu', event => event.preventDefault());
    if (big) {
      scope.on(peek, 'pointerdown', event => {
        if (event.button > 0) return;
        event.preventDefault();
        peek.setPointerCapture(event.pointerId);
        show();
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) scope.on(peek, type, unshow);
      for (const type of ['keydown', 'keyup']) scope.on(peek, type, event => {
        if (event.key !== ' ' && event.key !== 'Enter') return;
        event.preventDefault();
        if (type === 'keyup') unshow(); else if (!event.repeat) show();
      });
      // A click with no pointer and no key behind it comes from a screen reader or a switch.
      scope.on(peek, 'click', event => { if (!event.detail) flip(); });
    } else scope.on(peek, 'click', flip);
    scope.on(window, 'blur', unshow);
    scope.on(window, 'pagehide', unshow);
    scope.on(document, 'visibilitychange', () => { if (document.hidden) unshow(); });
  }

  // Back to the pen, for a page of one's own that has no colour on it yet.
  redraw = page.own && band !== 'A' ? small('crayon', 'Draw more lines', () => app.go(`sketch/${page.id}`)) : null;
  const under = h('div', { class: 'under', role: 'group', 'aria-label': 'Paper' }, ...[peek, other ? small('swap', other.say, () => app.go(`page/${other.id}`), other.say) : null, slices, redraw, mirror, zoom?.out, zoom?.in, ...moves, inHand, tuck].filter(Boolean));
  function lookView() {
    signs?.layer.fit(easel.view.z);
    if (!zoom) return;
    const near = easel.view.z > 1;
    for (const b of moves) b.hidden = !near;
    under.classList.toggle('near', near);
    zoom.out.classList.toggle('asleep', !near); zoom.out.setAttribute('aria-disabled', String(!near));
  }

  // Printing is a grown-up's job: it leaves the app for the printer.
  function askPrint() {
    stir(); audio.tap(); closeTray();
    if (ready && !easel.busy) printSheet(scope, el, clean => easel.picture(PRINTED, clean), stir);
  }

  // Show me
  const ghost = h('span', { class: 'ghost', 'aria-hidden': 'true' }, icon('hand'));
  function showMe() { if (!ready) return; stir(); idleHand.hidden = true; closeTray(); audio.tap(); easel.look(WHOLE); easel.demo(ghost, stir); }

  // Keeping the picture safe
  // The small picture for the shelf is slow to make, so while painting goes on the last one is kept and a new one waits for a rest.
  let saving = Promise.resolve(), unsaved = 0, thumb = null, thumbOld = false, restTimer = 0;
  function save(resting = true) {
    clearTimeout(saveTimer); unsaved = 0;
    if (!ready || !(dirty || (resting && thumbOld))) return saving;
    dirty = false;
    saving = saving.then(async () => {
      // A page the child drew is in My Pictures from the first line, coloured or not.
      if (easel.blank && !page.own) return gallery.forget(app.who, page.id);
      const work = await easel.save();
      if (resting || !thumb) { thumb = easel.picture(800).toDataURL('image/webp', .8); thumbOld = false; } else { thumbOld = true; rest(); }
      await gallery.keep(app.who, { pageId: page.id, title: page.title, packVersion: page.own && easel.blank ? 0 : page.packVersion, ...work, thumb });
    }).catch(error => { console.warn('Could not save this picture yet', error); dirty = true; });
    return saving;
  }
  // A moment after each mark, so a reload keeps it, and never under a moving finger, unless it has not paused for eight seconds.
  function rest() {
    clearTimeout(restTimer);
    restTimer = setTimeout(() => (easel.busy ? rest() : save()), 3000);
  }
  function saveSoon() {
    clearTimeout(restTimer);
    const now = performance.now();
    unsaved ||= now;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => (easel.busy && performance.now() - unsaved < 8000 ? saveSoon() : save(false)), Math.max(0, Math.min(250, unsaved + 8000 - now)));
  }
  scope.add(() => { clearTimeout(saveTimer); clearTimeout(restTimer); });
  scope.on(document, 'visibilitychange', () => { if (document.hidden) save(); });
  scope.on(window, 'pagehide', () => save());

  // Puts the picture on the child's own wall, and answers with its place there.
  async function hang(shot) {
    const png = await new Promise((ok, no) => shot.toBlob(b => (b ? ok(b) : no(new Error('no picture'))), 'image/png'));
    return gallery.frame({ who: app.who, pageId: page.id, title: page.title, png, lowRes: easel.lowRes, thumb: easel.picture(640).toDataURL('image/webp', .8) });
  }

  // A clean page. The painted one is on the wall before any colour leaves, and going back a step brings it here again.
  function askWash() {
    stir(); audio.tap(); closeTray();
    if (!ready || easel.busy) return;
    if (easel.blank) { say('The page is all clean!'); return; }
    easel.look(WHOLE); say(LINES.wash);
    sheet(scope, el, 'Wash the page?', (sc, close) => [h('div', { class: 'framed' }, easel.picture(960)), h('div', { class: 'after' },
      button(sc, { class: 'card' }, () => { audio.tap(); close(); wash(); }, icon('wash', 'thumb'), h('span', { class: 'card-name' }, 'Wash it')),
      button(sc, { class: 'card' }, () => { audio.tap(); close(); stir(); }, icon('crayon', 'thumb'), h('span', { class: 'card-name' }, 'Keep painting')))], { cls: 'finale', leave: stir });
  }
  let washing = false;
  async function wash() {
    if (washing || easel.blank) return;
    washing = true;
    try {
      if (!framedSame) {
        const kept = await hang(easel.picture(easel.keptWidth));
        if (!await gallery.has(kept.id)) throw new Error('the picture did not reach the wall');
      }
      if (easel.wash()) { audio.splash(); say(LINES.washed); }
    } catch (error) { console.warn('Kept the page as it is', error); app.say(LINES.kept); }
    washing = false;
  }

  // Finished. A second tap while the picture is going up, or once its sheet is open, does nothing.
  let finishing = false;
  async function finish() {
    if (finishing || el.querySelector('.veil')) return;
    finishing = true;
    try { await putUp(); } finally { finishing = false; }
  }
  async function putUp() {
    stir(); closeTray();
    if (!ready) return;
    if (easel.blank) { audio.tap(); app.go('pick'); return; }
    if (easel.busy) return;
    const shot = easel.picture(easel.keptWidth);
    let kept = true;
    if (!framedSame) {
      try {
        await hang(shot);
        clearTimeout(saveTimer); dirty = false; framedSame = true;
        await saving;
        clearTimeout(restTimer); thumbOld = false;
        await gallery.forget(app.who, page.id);
        prefs.finished(); easel.stage = prefs.stage;
      } catch (error) { console.warn('Could not frame this picture', error); kept = false; dirty = true; save(); }
    }
    if (el.isConnected) frameUp(shot, kept);
  }
  function frameUp(shot, kept) {
    // The whale only comes when the picture is truly on the wall. If it is not, saving it is what matters now.
    // A kaleidoscope turns by itself instead, and the buttons work at once.
    const calm = !studio && kept && !turns;
    if (!studio && kept) audio.win();
    say(kept ? LINES.framed : LINES.unkept);
    const next = h('div', { class: 'after' });
    sheet(scope, el, kept ? 'Your picture is in a frame' : LINES.unkept, (sc, close) => {
      next.append(
        button(sc, { class: 'card' }, () => { audio.tap(); close(); stir(); }, icon('crayon', 'thumb'), h('span', { class: 'card-name' }, 'Keep painting')),
        button(sc, { class: 'card' }, () => { audio.tap(); close(); app.go(kept ? 'gallery' : 'pick'); }, icon(kept ? 'frame' : 'pages', 'thumb'), h('span', { class: 'card-name' }, kept ? 'My Pictures' : 'More pages')));
      // A car or bike drives off, or a creature comes to life, instead of the whale coming by.
      const road = kept && drives(page.id) && driveCard(page.id, shot, sc);
      // A still page has no entrance to wait for.
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
      const wait = calm && !(road && still) ? (road ? ENTRANCE : CALM) : 0;
      next.hidden = !!wait;
      // Save and Share hold their place until then, so that nothing jumps.
      const keep = h('div', { class: `keep${wait ? ' waiting' : ''}` });
      shot.toBlob(png => {
        if (!png || !keep.isConnected) return;
        keep.append(...keepButtons(sc, { png, title: page.title, save: () => download({ title: page.title, png }), tap: () => audio.tap(), say: app.say }));
      }, 'image/png');
      const note = !kept && h('p', { class: 'unkept' }, LINES.unkept);
      const side = (...kids) => [h('div', { class: 'framed' }, shot), h('div', { class: 'side' }, note, road, h('div', { class: 'foot' }, ...kids), keep)];
      if (!wait) return side(next);
      const whale = road ? null : bay();
      sc.after(wait, () => { whale?.remove(); next.hidden = false; next.classList.add('arrive'); keep.classList.add('arrive'); keep.classList.remove('waiting'); if (!road) say(LINES.calm); });
      return side(whale, next);
    }, { cls: turns ? 'finale kaleido' : 'finale', leave: stir });
  }

  // Quiet company while painting
  every(scope, 2000, () => {
    if (studio || !ready || document.hidden || easel.busy || easel.showing || el.querySelector('.veil')) return;
    const now = performance.now(), idle = now - last;
    if (idle > 8000 && prefs.hand && !strip && !page.blank) idleHand.hidden = false;
    if (idle > 6000 && now - glowed > 20000 && !page.blank && !strip) {
      const open = easel.parts.filter(p => p.id > 1 && !easel.fillOf(p.id));
      if (open.length) { easel.glow(one(rng, open).id); glowed = now; }
    }
    if (idle > 3000 && !easel.blank && !framedSame && frameAsk.due(performance.now())) offer();
  });
  function offer() {
    say(LINES.ask);
    ask = sheet(scope, el, 'Put it in a frame, or keep painting?', (sc, close) => [h('div', { class: 'after' },
      button(sc, { class: 'card' }, () => { close(); finish(); }, icon('frame', 'thumb'), h('span', { class: 'card-name' }, 'Frame it')),
      button(sc, { class: 'card' }, () => { audio.tap(); close(); stir(); }, icon('crayon', 'thumb'), h('span', { class: 'card-name' }, 'Keep painting')))], { leave: stir });
  }

  const el = h('main', { class: `screen painting band-${band.toLowerCase()}${studio ? ' studio' : ''}` },
    h('h1', { class: 'sr-only', tabindex: '-1' }, page.title),
    h('nav', { class: 'bar', 'aria-label': 'Picture' }, house('#', 'Back'), back, forth, hand, done),
    h('div', { class: 'mid' }, h('div', { class: 'room' }, paper, over), under),
    h('div', { class: 'dock' }, tools, mixRow, chips));
  fillChips(); hold(held); lookTools(); lookView(); buttons();
  // A touch anywhere else puts a tapped example away. It goes first, so that Undo and the rest work on paint that can be seen.
  scope.on(el, 'click', event => { if (latched && !peek.contains(event.target)) unshow(); }, true);

  return {
    el, title: page.title,
    async ready() {
      let art;
      if (page.photo || page.own) {
        const kept = await gallery.photo(app.who, page.id);
        if (!kept) return app.go(page.own ? `sketch/${page.id}` : 'pick');
        art = page.own ? ownArt(kept.stored) : artFrom(kept.stored);
      } else try { art = await app.catalog.art(page, band); } catch (error) {
        console.warn(error);
        paper.removeAttribute('aria-busy');
        app.say('This page is still at sea. Let us pick another!');
        paper.replaceChildren(h('div', { class: 'lost' }, pic('boat'), h('p', {}, 'This page needs the internet the first time.'),
          button(scope, { class: 'btn' }, () => app.go('pick'), 'Pick another page')));
        return;
      }
      const old = await gallery.started(app.who, page.id);
      original = art;
      await easel.open(art, old && old.packVersion === page.packVersion ? old : null);
      box.append(guides ?? axis);
      easel.mode = big ? 'paint' : 'fill'; easel.brush = brush; easel.colour = held.hex;
      if (page.blank) easel.mode = 'paint';
      // A child's own outlines are there to be filled, so the bucket is in hand first.
      if (page.own) easel.mode = 'fill';
      paper.removeAttribute('aria-busy');
      ready = true; stir(); lookTools(); buttons();
      whoFirst(app, scope, el);
    },
    async close() { ask?.(); unshow(); signs?.layer.remove(); easel.stopDemo(); await save(); easel.close(); },
  };
}

function every(scope, ms, fn) { const t = setInterval(fn, ms); scope.add(() => clearInterval(t)); }
