// The painting screen: paper, paints, brushes, the mixing tray and the frame at the end.
import { button, h, pic } from '../../js/engine/dom.js';
import { one, seeded } from '../../js/engine/random.js';
import { dayOf, mix } from '../../js/today.js';
import { BRUSHES, ERASER, FIRST, MORE } from './brushes.js';
import { icon } from './icons.js';
import { BASE, BOXES, CHIPS, mixPaints, mixWords, paint, wheelHex } from './mix.js';
import { Easel } from './paint.js';
import { families, isMagic, look, tint, tray as palette } from './palette.js';
import { house, sheet } from './parts.js';
import { whoFirst } from './hello.js';
import { pacer } from './undo.js';
import { FrameAsk, LINES, Noticer } from './voice.js';

const CALM = 6000;        // quiet sea before the next choice appears
const HUES = 10;
const HOLD = 600;         // a press this long keeps a colour close
const WHITE = paint('white', '#ffffff');

export function painting(app, scope, page) {
  const { prefs, audio, gallery } = app;
  const big = prefs.band !== 'A';
  const rng = Math.random;
  const words = [...page.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  let boxAt = Math.floor(seeded(mix(dayOf(), words))() * BOXES.length);
  let held = paint(CHIPS[0], BOXES[boxAt].shades[0]);
  let real = held;          // the last colour that can go in the mixing tray
  const shelves = families(new Date(), { spooky: prefs.spooky });
  let family = shelves.find(f => f.id === app.family) ?? shelves[0];
  let brush = BRUSHES[FIRST[prefs.band][0]];
  let ready = false, dirty = false, framedSame = false, talked = 0, last = performance.now(), glowed = 0, sounded = 0, saveTimer = null;
  let ask = null;
  const say = text => { talked = performance.now(); app.say(text); };
  const noticer = new Noticer(text => { if (performance.now() - talked > 3000) say(text); }, rng);
  const frameAsk = new FrameAsk(prefs.band, performance.now());

  // Paper
  const box = h('div', { class: 'easel', role: 'img', 'aria-label': page.alt ?? page.title });
  const over = h('div', { class: 'over', hidden: true });
  const idleHand = button(scope, { class: 'big idle-hand', 'aria-label': 'Show me how', hidden: true }, () => showMe(), icon('hand'));
  const paper = h('div', { class: 'paper', 'aria-busy': 'true' }, box, idleHand);
  const easel = new Easel(box, {
    touch() { audio.unlock(); stir(); closeTray(); idleHand.hidden = true; if (stale) fillChips(); },
    start() { stir(); },
    slow() { app.light = true; },     // the next page opens on lighter paper
    end() { noticer.did('stroke'); },
    fill(id, hex) { if (hex) { audio.tone(420, .16, { slide: .6, gain: .12 }); noticer.did('fill'); } else if (hex === null) audio.soft(); },
    change() { dirty = true; framedSame = false; stir(); buttons(); saveSoon(); },
    sound(b, speed) {
      const now = performance.now();
      if (now - sounded < 110) return;
      sounded = now;
      audio.tone((b.note ?? 240) * (1 + Math.min(.2, speed * .05)), .09, { type: 'sine', gain: .035 });
    },
  }, rng);
  easel.stage = prefs.stage;
  easel.light = Boolean(app.light);

  function stir() { last = performance.now(); }

  // Top bar
  const may = pacer();
  const back = button(scope, { class: 'big undo', 'aria-label': 'Go back one step' }, () => { stir(); if (may(performance.now()) && easel.canUndo) { easel.undo(); audio.soft(); noticer.undid(); } }, icon('back'));
  const forth = button(scope, { class: 'big redo', 'aria-label': 'Put it back' }, () => { stir(); if (easel.canRedo) { easel.redo(); audio.tap(); } }, icon('forth'));
  const hand = button(scope, { class: 'big hand', 'aria-label': 'Show me how', hidden: !prefs.hand }, () => showMe(), icon('hand'));
  const done = button(scope, { class: 'big done', 'aria-label': 'Finished' }, () => finish(), pic('check'));
  // Never disabled for real: a small finger on a sleeping button should not fall through to nothing.
  function buttons() {
    back.classList.toggle('asleep', !easel.canUndo); back.setAttribute('aria-disabled', String(!easel.canUndo));
    forth.classList.toggle('asleep', !easel.canRedo); forth.setAttribute('aria-disabled', String(!easel.canRedo));
  }

  // Tools
  const tools = h('div', { class: 'tools', role: 'group', 'aria-label': 'Tools' });
  const toolButtons = new Map();
  const isOn = id => (easel.mode === 'fill' && easel.brush !== 'eraser' ? 'bucket' : easel.brush === 'eraser' ? 'eraser' : brush.id) === id;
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
  const brushButton = id => tool(id, BRUSHES[id].say, () => {
    // On a narrow screen the brushes share one place, so a second touch changes brush.
    if (isOn(id) && narrow()) { if (big) return openBrushes(); const other = FIRST.A.find(x => x !== id); return take(other); }
    take(id);
  });
  const narrow = () => window.matchMedia('(max-width: 359px)').matches;
  const slot = big ? button(scope, { class: 'big tool', 'aria-pressed': 'false' }, () => (isOn(brush.id) && narrow() ? openBrushes() : take(brush.id))) : null;
  const more = big ? button(scope, { class: 'big tool more', 'aria-label': 'More brushes', 'aria-expanded': 'false' }, () => openBrushes(), icon('more')) : null;
  const mixer = button(scope, { class: 'big tool mixer', 'aria-label': 'Mix two colours', 'aria-expanded': 'false' }, () => openMixer(), icon('mixer'));
  tools.append(tool('bucket', 'Fill', () => take('bucket')), ...(big ? [slot, more] : FIRST.A.map(brushButton)), tool('eraser', ERASER.say, () => take('eraser')), ...(big ? [mixer] : [])); // mixing starts with the 4 to 6 tools
  function lookTools() {
    if (slot) { slot.replaceChildren(icon(brush.id)); slot.setAttribute('aria-label', brush.say); slot.setAttribute('aria-pressed', String(isOn(brush.id))); }
    for (const [id, b] of toolButtons) {
      b.setAttribute('aria-pressed', String(isOn(id)));
      if (FIRST.A.includes(id)) b.classList.toggle('spare', id !== brush.id);
    }
  }

  // Paints
  const chips = h('div', { class: `chips ${big ? 'many' : ''} ${prefs.band === 'C' ? 'wide' : ''}`, role: 'group', 'aria-label': 'Colours' });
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
  const tab = big ? button(scope, { class: 'family', 'aria-expanded': 'false' }, () => openFamilies()) : null;
  function fillChips() {
    stale = false;
    const on = palette({ band: prefs.band, family: family.id, box: boxAt, party: family.party, pinned: prefs.pinned, recents: prefs.recents });
    shown.clear();
    for (const p of [...on.family, ...on.magic, ...on.mine]) shown.set(p.hex, p);
    const group = (name, paints, extra) => (paints.length ? h('div', { class: `paints ${name}` }, ...paints.map(p => chipFor(p, extra?.(p)))) : null);
    if (!big) return chips.replaceChildren(...on.family.map(p => chipFor(p)), ...on.magic.map(p => chipFor(p, 'magic')));
    tab.replaceChildren(icon(family.icon), h('span', { class: 'now', 'aria-hidden': 'true' }));
    tab.setAttribute('aria-label', `${family.name} colours. More colours`);
    chips.replaceChildren(...[tab, group('own', on.family), h('span', { class: 'divide', 'aria-hidden': 'true' }, icon('star')), group('stars', on.magic, () => 'magic'),
      group('mine', on.mine, p => (prefs.isPinned(p) ? 'mine pinned' : 'mine'))].filter(Boolean));
  }
  function openFamilies() {
    if (strip === 'families') return closeTray();
    closeTray(); stir(); audio.tap(); showStrip('families'); tab.setAttribute('aria-expanded', 'true');
  }
  function openFamily(f) {
    stir(); audio.tap(); family = f; app.family = f.id; say(`${f.name} colours!`);
    closeTray(); fillChips(); chips.scrollTo(0, 0); tab.focus({ preventScroll: true });
  }
  if (prefs.band === 'C') {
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
  }

  // Mixing tray and the strip over the paper
  let tray = null;     // { a, b, arm, out }
  let strip = null;    // 'brushes' | 'mix' | 'wheel' | 'families'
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
    if (strip) { strip = null; over.hidden = true; over.replaceChildren(); more?.setAttribute('aria-expanded', 'false'); tab?.setAttribute('aria-expanded', 'false'); }
  }
  function openBrushes() {
    if (strip === 'brushes') return closeTray();
    closeTray(); stir(); audio.tap(); showStrip('brushes'); more.setAttribute('aria-expanded', 'true');
  }
  function showStrip(kind) {
    strip = kind;
    const kids = kind === 'brushes'
      ? [...FIRST.B, ...MORE].filter((id, i, all) => all.indexOf(id) === i).map(id => button(scope, { class: 'big tool', 'aria-label': BRUSHES[id].say, 'aria-pressed': String(isOn(id)) }, () => take(id), icon(id)))
        .concat(button(scope, { class: 'big tool', 'aria-label': 'Wash the page' }, () => askWash(), icon('wash')))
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

  // Show me
  const ghost = h('span', { class: 'ghost', 'aria-hidden': 'true' }, icon('hand'));
  function showMe() { if (!ready) return; stir(); idleHand.hidden = true; closeTray(); audio.tap(); easel.demo(ghost, stir); }

  // Keeping the picture safe
  let saving = Promise.resolve();
  function save() {
    clearTimeout(saveTimer);
    if (!dirty || !ready) return saving;
    dirty = false;
    saving = saving.then(async () => {
      if (easel.blank) return gallery.forget(app.who, page.id);
      const work = await easel.save();
      await gallery.keep(app.who, { pageId: page.id, title: page.title, packVersion: page.packVersion, ...work, thumb: easel.picture(400).toDataURL('image/webp', .8) });
    }).catch(error => { console.warn('Could not save this picture yet', error); dirty = true; });
    return saving;
  }
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 2000); }
  scope.add(() => clearTimeout(saveTimer));
  scope.on(document, 'visibilitychange', () => { if (document.hidden) save(); });
  scope.on(window, 'pagehide', () => save());

  // Puts the picture on the child's own wall, and answers with its place there.
  async function hang(shot) {
    const png = await new Promise((ok, no) => shot.toBlob(b => (b ? ok(b) : no(new Error('no picture'))), 'image/png'));
    return gallery.frame({ who: app.who, pageId: page.id, title: page.title, png, lowRes: easel.lowRes, thumb: easel.picture(320).toDataURL('image/webp', .8) });
  }

  // A clean page. The painted one is on the wall before any colour leaves, and going back a step brings it here again.
  function askWash() {
    stir(); audio.tap(); closeTray();
    if (!ready || easel.busy) return;
    if (easel.blank) { say('The page is all clean!'); return; }
    say(LINES.wash);
    sheet(scope, el, 'Wash the page?', (sc, close) => [h('div', { class: 'framed' }, easel.picture(480)), h('div', { class: 'after' },
      button(sc, { class: 'card' }, () => { audio.tap(); close(); wash(); }, icon('wash', 'thumb'), h('span', { class: 'card-name' }, 'Wash it')),
      button(sc, { class: 'card' }, () => { audio.tap(); close(); stir(); }, icon('crayon', 'thumb'), h('span', { class: 'card-name' }, 'Keep painting')))], { leave: stir });
  }
  let washing = false;
  async function wash() {
    if (washing || easel.blank) return;
    washing = true;
    try {
      if (!framedSame) {
        const kept = await hang(easel.picture(1200));
        if (!await gallery.has(kept.id)) throw new Error('the picture did not reach the wall');
      }
      if (easel.wash()) { audio.splash(); say(LINES.washed); }
    } catch (error) { console.warn('Kept the page as it is', error); say(LINES.kept); }
    washing = false;
  }

  // Finished
  async function finish() {
    stir(); closeTray();
    if (!ready) return;
    if (easel.blank) { audio.tap(); app.go('pick'); return; }
    if (easel.busy) return;
    const shot = easel.picture(1200);
    let kept = true;
    if (!framedSame) {
      try {
        await hang(shot);
        clearTimeout(saveTimer); dirty = false; framedSame = true;
        await saving;
        await gallery.forget(app.who, page.id);
        prefs.finished(); easel.stage = prefs.stage;
      } catch (error) { console.warn('Could not frame this picture', error); kept = false; dirty = true; save(); }
    }
    if (el.isConnected) frameUp(shot, kept);
  }
  function frameUp(shot, kept) {
    audio.win(); say(LINES.framed);
    const next = h('div', { class: 'after', hidden: true });
    sheet(scope, el, 'Your picture is in a frame', (sc, close) => {
      next.append(
        button(sc, { class: 'card' }, () => { audio.tap(); close(); stir(); }, icon('crayon', 'thumb'), h('span', { class: 'card-name' }, 'Keep painting')),
        button(sc, { class: 'card' }, () => { audio.tap(); close(); app.go(kept ? 'gallery' : 'pick'); }, icon(kept ? 'frame' : 'pages', 'thumb'), h('span', { class: 'card-name' }, kept ? 'My Pictures' : 'More pages')));
      const whale = h('div', { class: 'swim' }, pic('whale'));
      sc.after(CALM, () => { whale.remove(); next.hidden = false; say(LINES.calm); });
      return [h('div', { class: 'framed' }, shot), h('div', { class: 'foot' }, whale, next)];
    }, { cls: 'finale', leave: stir });
  }

  // Quiet company while painting
  every(scope, 2000, () => {
    if (!ready || document.hidden || easel.busy || el.querySelector('.veil')) return;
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

  const el = h('main', { class: `screen painting band-${prefs.band.toLowerCase()}` },
    h('h1', { class: 'sr-only', tabindex: '-1' }, page.title),
    h('nav', { class: 'bar', 'aria-label': 'Picture' }, house('#', 'Back'), back, forth, hand, done),
    h('div', { class: 'room' }, paper, over),
    h('div', { class: 'dock' }, tools, mixRow, chips));
  fillChips(); hold(held); lookTools(); buttons();

  return {
    el, title: page.title,
    async ready() {
      let art;
      try { art = await app.catalog.art(page, prefs.band); } catch (error) {
        console.warn(error);
        paper.removeAttribute('aria-busy');
        say('This page is still at sea. Let us pick another!');
        paper.replaceChildren(h('div', { class: 'lost' }, pic('boat'), h('p', {}, 'This page needs the internet the first time.'),
          button(scope, { class: 'btn' }, () => app.go('pick'), 'Pick another page')));
        return;
      }
      const old = await gallery.started(app.who, page.id);
      await easel.open(art, old && old.packVersion === page.packVersion ? old : null);
      easel.mode = big ? 'paint' : 'fill'; easel.brush = brush; easel.colour = held.hex;
      if (page.blank) easel.mode = 'paint';
      paper.removeAttribute('aria-busy');
      ready = true; stir(); lookTools(); buttons();
      whoFirst(app, scope, el);
    },
    async close() { ask?.(); easel.stopDemo(); await save(); easel.close(); },
  };
}

function every(scope, ms, fn) { const t = setInterval(fn, ms); scope.add(() => clearInterval(t)); }
