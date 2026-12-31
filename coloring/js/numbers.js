// Colour by number: a crayon notebook page, a pixel picture and round pots of paint.
import { button, draw, h, nudge, pic } from '../../js/engine/dom.js';
import { icon } from './icons.js';
import { download, house, sheet } from './parts.js';
import { keepButtons } from './share.js';
import { printSheet } from './print.js';
import { whoFirst } from './hello.js';
import { LINES } from './voice.js';
import { drawPixels, pixelIds, regions } from './pixels.js';

const ZOOMS = [1, 1.5, 2, 3];
const SCRIBBLE = '<svg viewBox="0 0 48 48"><path d="M6 36C14 18 22 8 25 12S14 38 19 40 33 14 37 17 30 38 34 39s6-4 9-8" fill="none" stroke="#d9381e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function numbers(app, scope, page) {
  const { gallery, prefs, audio } = app;
  const picture = page.picture;
  const map = regions(picture), { cols, rows, at, list } = map;
  const paints = picture.paints;
  const total = list.length;
  const young = prefs.kit === 'A';

  let done = new Set();
  let chosen = 0, hinted = -1, hints = 0, wrong = -1;
  let cursor = null;
  let zoom = 0, cell = 0;
  let ready = false, dirty = false, framed = false, edits = 0;
  const past = [], future = [];
  let stroke = null;

  const open = p => list.map((r, i) => i).filter(i => !done.has(i) && (p == null || list[i].paint === p));
  // The youngest match colours: no numeral is shown or spoken to them.
  const named = p => (young ? paints[p].name : `number ${p + 1}, ${paints[p].name}`);
  const say = text => app.say(text);

  // The picture
  const canvas = h('canvas', { class: 'nb-canvas', tabindex: '0', role: 'application', 'aria-label': `${page.title}. Arrow keys move, Enter colours${young ? '' : ', number keys choose a paint'}.` });
  const stage = h('div', { class: 'nb-stage' }, canvas);
  const status = h('p', { class: 'sr-only', role: 'status' });

  function paintCanvas() {
    if (!cell) return;
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, canvas.width, canvas.height);
    drawPixels(g, picture, { size: cell, done, max: 28 * (globalThis.devicePixelRatio || 1), dots: young });
    const each = (i, fn) => { for (const c of list[i].cells) fn((c % cols) * cell, Math.floor(c / cols) * cell, c); };
    // The chosen paint tints its open spaces.
    g.save(); g.globalAlpha = .28; g.fillStyle = paints[chosen].hex;
    for (const i of open(chosen)) each(i, (x, y) => g.fillRect(x, y, cell, cell));
    g.restore();
    g.strokeStyle = '#1e2a4a';
    if (hinted >= 0 && !done.has(hinted)) {
      g.lineWidth = Math.max(3, cell * .14); g.lineCap = 'round';
      g.beginPath();
      const inside = (c, ok) => ok && at[c] === hinted;
      each(hinted, (x, y, c) => {
        if (!inside(c - cols, c >= cols)) { g.moveTo(x, y); g.lineTo(x + cell, y); }
        if (!inside(c + cols, c + cols < at.length)) { g.moveTo(x, y + cell); g.lineTo(x + cell, y + cell); }
        if (!inside(c - 1, c % cols > 0)) { g.moveTo(x, y); g.lineTo(x, y + cell); }
        if (!inside(c + 1, c % cols < cols - 1)) { g.moveTo(x + cell, y); g.lineTo(x + cell, y + cell); }
      });
      g.stroke();
    }
    if (cursor != null) {
      const x = (cursor % cols) * cell, y = Math.floor(cursor / cols) * cell, w = Math.max(3, cell * .1);
      g.lineWidth = w * 2; g.strokeStyle = '#ffffff'; g.strokeRect(x + w, y + w, cell - w * 2, cell - w * 2);
      g.lineWidth = w; g.strokeStyle = '#1e2a4a'; g.strokeRect(x + w, y + w, cell - w * 2, cell - w * 2);
    }
  }

  // Fits the whole picture in the card, then magnifies it. The middle of the view stays put.
  function size() {
    // The zoom buttons sit inside the card: the picture fits in what they leave.
    const pad = getComputedStyle(stage);
    const W = stage.clientWidth - parseFloat(pad.paddingRight), H = stage.clientHeight - parseFloat(pad.paddingBottom);
    if (!W || !H) return;
    const mid = canvas.offsetWidth ? [(stage.scrollLeft + W / 2) / canvas.offsetWidth, (stage.scrollTop + H / 2) / canvas.offsetHeight] : [.5, .5];
    const css = Math.min((W - 12) / cols, (H - 12) / rows) * ZOOMS[zoom];
    cell = Math.max(8, Math.min(Math.round(css * (globalThis.devicePixelRatio || 1)), Math.floor(2400 / Math.max(cols, rows))));
    canvas.width = cols * cell; canvas.height = rows * cell;
    canvas.style.setProperty('width', `${Math.floor(css * cols)}px`);
    canvas.style.setProperty('height', `${Math.floor(css * rows)}px`);
    stage.scrollLeft = mid[0] * canvas.offsetWidth - W / 2;
    stage.scrollTop = mid[1] * canvas.offsetHeight - H / 2;
    paintCanvas();
  }
  const watch = new ResizeObserver(size);
  watch.observe(stage);
  scope.add(() => watch.disconnect());

  // Brings a cell into view when the picture is magnified.
  function reveal(c) {
    const w = canvas.offsetWidth / cols, h_ = canvas.offsetHeight / rows;
    const x = (c % cols) * w, y = Math.floor(c / cols) * h_;
    stage.scrollLeft = Math.min(Math.max(stage.scrollLeft, x + w * 2 - stage.clientWidth), x - w);
    stage.scrollTop = Math.min(Math.max(stage.scrollTop, y + h_ * 2 - stage.clientHeight), y - h_);
  }

  // Paints
  const swatches = paints.map((p, i) => {
    const b = button(scope, { class: 'nb-paint' }, () => { if (!ready) return; audio.tap(); choose(i); say(named(i)); },
      h('span', { class: 'nb-num', 'aria-hidden': 'true' }, String(i + 1)), h('span', { class: 'nb-tick', 'aria-hidden': 'true', hidden: true }));
    b.style.setProperty('--paint', p.hex);
    return b;
  });
  const paintRow = h('div', { class: `nb-paints${paints.length > 6 ? ' many' : ''}`, role: 'group', 'aria-label': 'Paints' }, ...swatches);
  function choose(p) { chosen = p; hinted = -1; look(); }

  // Progress
  const count = h('p', { class: 'nb-count', 'aria-live': 'polite' });
  const fill = h('span', { class: 'nb-fill' });

  // Colouring
  function colour(i) {
    if (!stroke) { stroke = { on: true, regions: [] }; past.push(stroke); future.length = 0; }
    stroke.regions.push(i);
    done.add(i);
    hinted = -1; wrong = -1;
    changed();
    const p = list[i].paint;
    if (done.size === total) { stroke = null; finish(); return; }
    if (!open(p).length) {
      say(young ? `All the ${paints[p].name} is done!` : `All of number ${p + 1} is done!`);
      if (young) choose(list[open()[0]].paint);
    }
  }
  function tap(i) {
    if (!ready || i < 0) return;
    if (done.has(i)) return;
    const p = list[i].paint;
    if (p === chosen) { audio.tap(); colour(i); return; }
    // The youngest are helped on a second try at the same space.
    if (young && wrong === i) { choose(p); audio.tap(); colour(i); return; }
    wrong = i;
    audio.soft();
    nudge(scope, swatches[p], 'wiggle', 600);
    say(`This space is ${named(p)}.`);
    status.textContent = `This space is ${named(p)}.`;
  }

  function changed() { dirty = true; framed = false; edits++; look(); saveSoon(); }

  function apply(op, on) {
    for (const i of op.regions) if (on) done.add(i); else done.delete(i);
    hinted = -1; changed();
  }
  function undo() { if (!ready || !past.length) return; audio.soft(); const op = past.pop(); future.push(op); apply(op, !op.on); }
  function redo() { if (!ready || !future.length) return; audio.tap(); const op = future.pop(); past.push(op); apply(op, op.on); if (done.size === total) finish(); }

  function hint() {
    if (!ready) return;
    let spaces = open(chosen);
    if (!spaces.length) spaces = open(open().length ? list[open()[0]].paint : chosen);
    if (!spaces.length) return;
    audio.tap();
    const i = spaces[hints++ % spaces.length];
    chosen = list[i].paint; hinted = i; look();
    reveal(list[i].label.y * cols + list[i].label.x);
    say(`Look for ${named(chosen)}.`);
    status.textContent = `${named(chosen)}: row ${list[i].label.y + 1}, column ${list[i].label.x + 1}.`;
  }

  function askClear() {
    if (!ready || !done.size) return;
    audio.tap();
    sheet(scope, el, 'Start this picture again?', (sc, close) => [h('h2', {}, 'Start again?'), h('div', { class: 'after' },
      button(sc, { class: 'card' }, () => { audio.tap(); close(); const op = { on: false, regions: [...done] }; past.push(op); future.length = 0; apply(op, false); }, icon('wash', 'thumb'), h('span', { class: 'card-name' }, 'Clear it')),
      button(sc, { class: 'card' }, () => { audio.tap(); close(); }, icon('crayon', 'thumb'), h('span', { class: 'card-name' }, 'Keep colouring')))]);
  }

  // The picture on a white 4:3 sheet, for the wall, the printer and the thumbnail.
  function shot(wide, filled, key = false) {
    const high = wide * .75, pad = wide * .02, foot = key ? wide * .09 : 0;
    const c = h('canvas', { width: wide, height: high });
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, wide, high);
    const s = Math.max(1, Math.floor(Math.min((wide - pad * 2) / cols, (high - pad * 2 - foot) / rows)));
    const art = h('canvas', { width: cols * s, height: rows * s });
    drawPixels(art.getContext('2d'), picture, { size: s, done: filled, dots: young });
    g.drawImage(art, Math.round((wide - art.width) / 2), Math.round((high - foot - art.height) / 2));
    art.width = 0;
    if (key) {
      const step = (wide - pad * 2) / paints.length, r = Math.min(foot * .34, step * .25), y = high - foot / 2 - pad / 2;
      g.font = `700 ${Math.round(r * 1.4)}px sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'center';
      paints.forEach((p, i) => {
        const x = pad + step * i + step / 2;
        g.beginPath(); g.arc(x + r * .6, y, r, 0, Math.PI * 2); g.fillStyle = p.hex; g.fill();
        g.lineWidth = Math.max(2, r * .12); g.strokeStyle = '#1e2a4a'; g.stroke();
        g.fillStyle = '#1e2a4a'; g.fillText(String(i + 1), x - r, y);
      });
    }
    return c;
  }
  const thumbOf = () => shot(640, done).toDataURL('image/webp', .8);

  // Keeping the work safe
  let saving = Promise.resolve(), saveTimer = 0;
  function save() {
    clearTimeout(saveTimer); saveTimer = 0;
    if (!dirty || !ready) return saving;
    dirty = false;
    saving = saving.then(async () => {
      if (!done.size) return gallery.forget(app.who, page.id);
      await gallery.keep(app.who, { pageId: page.id, title: page.title, packVersion: page.packVersion, thumb: thumbOf(), cells: [...done] });
    }).catch(error => { console.warn('Could not save this picture yet', error); dirty = true; });
    return saving;
  }
  // Never put off by the next tap: a quick reload may stop a save that starts as the page closes.
  function saveSoon() { saveTimer ||= setTimeout(save, 400); }
  scope.add(() => clearTimeout(saveTimer));
  scope.on(document, 'visibilitychange', () => { if (document.hidden) save(); });
  scope.on(window, 'pagehide', () => save());

  // Finished: the work is kept until the framed picture is safely on the wall.
  let finishing = null;
  function finish() {
    finishing ??= (async () => {
      const made = shot(1200, null), mark = edits;
      let kept = true;
      if (!framed) {
        try {
          await save();
          const png = await new Promise((ok, no) => made.toBlob(b => (b ? ok(b) : no(new Error('no picture'))), 'image/png'));
          await gallery.frame({ who: app.who, pageId: page.id, title: page.title, png, lowRes: false, thumb: shot(640, null).toDataURL('image/webp', .8) });
          // A step back taken while the picture was going up is newer work, and stays.
          if (mark === edits) {
            framed = true; clearTimeout(saveTimer); saveTimer = 0; dirty = false;
            await (saving = saving.then(() => gallery.forget(app.who, page.id)));
          }
          prefs.finished();
        } catch (error) { console.warn('Could not frame this picture', error); kept = false; dirty = true; save(); }
      }
      if (el.isConnected && done.size === total) frameUp(made, kept);
    })().finally(() => { finishing = null; });
  }
  function another() {
    const ids = pixelIds(prefs.kit);
    return ids[(ids.indexOf(page.id) + 1) % ids.length];
  }
  let closeSheet = null;
  function frameUp(made, kept) {
    if (kept) audio.win();
    say(kept ? LINES.framed : LINES.unkept);
    const shown = performance.now();
    closeSheet = sheet(scope, el, kept ? 'Your picture is in a frame' : LINES.unkept, (sc, close) => {
      // A finger still tapping the last spaces must not leave the frame unseen.
      const go = to => () => { if (performance.now() - shown < 900) return; audio.tap(); close(); app.go(to()); };
      const keep = h('div', { class: 'keep' });
      made.toBlob(png => {
        if (!png || !keep.isConnected) return;
        keep.append(...keepButtons(sc, { png, title: page.title, save: () => download({ title: page.title, png }), tap: () => audio.tap(), say: app.say }));
      }, 'image/png');
      const next = h('div', { class: 'after' },
        button(sc, { class: 'card' }, go(() => `page/${another()}`), icon('dice', 'thumb'), h('span', { class: 'card-name' }, 'Another one')),
        button(sc, { class: 'card' }, go(() => (kept ? 'gallery' : 'pick')), icon(kept ? 'frame' : 'pages', 'thumb'), h('span', { class: 'card-name' }, kept ? 'My Pictures' : 'More pages')));
      return [h('div', { class: 'framed' }, made), h('div', { class: 'side' }, !kept && h('p', { class: 'unkept' }, LINES.unkept), h('div', { class: 'foot' }, next), keep)];
    }, { cls: 'finale reveal' });
  }

  // Tools
  const tool = (name, label, fn, cls = '') => button(scope, { class: `nb-tool ${cls}`, 'aria-label': label, title: label }, fn, icon(name));
  const bulb = tool('bulb', 'Show me a space', hint, 'nb-hint');
  const back = tool('back', 'Go back one step', undo);
  const forth = tool('forth', 'Put it back', redo);
  const keepIt = tool('save', 'Save', () => {
    if (!ready) return;
    audio.tap();
    shot(1200, done).toBlob(png => { if (png) download({ title: page.title, png }); }, 'image/png');
    dirty = !framed; save();
  });
  const print = tool('print', 'Print. For a grown-up', () => { if (!ready) return; audio.tap(); printSheet(scope, el, clean => shot(1600, clean ? new Set() : done, clean), () => {}); });
  const wipe = tool('wash', 'Clear the picture', askClear);
  const root = document.documentElement;
  const canFull = Boolean(document.fullscreenEnabled && root.requestFullscreen);
  let wentFull = false;
  const full = canFull ? tool('full', 'Full screen', () => {
    audio.tap();
    wentFull = !document.fullscreenElement;
    (wentFull ? root.requestFullscreen() : document.exitFullscreen()).catch(error => console.warn(error));
  }, 'nb-full') : null;
  if (full) scope.on(document, 'fullscreenchange', () => full.setAttribute('aria-pressed', String(Boolean(document.fullscreenElement))));
  const magnify = by => { if (!ready) return; const to = Math.min(ZOOMS.length - 1, Math.max(0, zoom + by)); if (to === zoom) return; audio.tap(); zoom = to; size(); look(); };
  const nearer = tool('plus', 'Zoom in', () => magnify(1));
  const farther = tool('minus', 'Zoom out', () => magnify(-1));
  const tools = h('div', { class: 'nb-tools', role: 'group', 'aria-label': 'Tools' },
    ...(young ? [bulb, back] : [bulb, back, forth, keepIt, print, wipe, full]).filter(Boolean));
  const zooms = young ? null : h('div', { class: 'nb-zoom', role: 'group', 'aria-label': 'Zoom' }, nearer, farther);

  const asleep = (b, yes) => { b.classList.toggle('asleep', yes); b.setAttribute('aria-disabled', String(yes)); };
  function look() {
    swatches.forEach((b, i) => {
      const over = !open(i).length;
      b.setAttribute('aria-pressed', String(i === chosen));
      b.setAttribute('aria-label', `${young ? `${paints[i].name} paint` : `Paint ${i + 1}, ${paints[i].name}`}${over ? ', finished' : ''}`);
      b.lastChild.hidden = !over;
    });
    count.textContent = `${done.size} / ${total}`;
    fill.style.setProperty('transform', `scaleX(${total ? done.size / total : 0})`);
    asleep(back, !past.length); asleep(forth, !future.length); asleep(wipe, !done.size);
    asleep(nearer, zoom === ZOOMS.length - 1); asleep(farther, zoom === 0);
    stage.classList.toggle('near', zoom > 0);
    paintCanvas();
  }

  // Touch and mouse. A drag colours matching spaces; on a magnified picture, any other drag moves it.
  let press = null;
  const cellAt = (x, y) => {
    const r = canvas.getBoundingClientRect();
    const col = Math.floor((x - r.left) / r.width * cols), row = Math.floor((y - r.top) / r.height * rows);
    return col >= 0 && col < cols && row >= 0 && row < rows ? row * cols + col : -1;
  };
  const spaceAt = (x, y) => { const c = cellAt(x, y); return c < 0 ? -1 : at[c]; };
  const matches = i => i >= 0 && !done.has(i) && list[i].paint === chosen;
  scope.on(canvas, 'pointerdown', e => {
    if (!ready || press || e.button > 0) return;
    e.preventDefault();
    canvas.setPointerCapture?.(e.pointerId);
    if (cursor != null) { cursor = null; paintCanvas(); }
    const i = spaceAt(e.clientX, e.clientY);
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, pan: zoom > 0 && !matches(i), moved: false };
    stroke = null;
    if (!press.pan) tap(i);
  });
  scope.on(canvas, 'pointermove', e => {
    if (!press || e.pointerId !== press.id) return;
    const dx = e.clientX - press.x, dy = e.clientY - press.y;
    if (press.pan) {
      if (!press.moved && Math.hypot(e.clientX - press.x0, e.clientY - press.y0) < 8) return;
      press.moved = true;
      stage.scrollLeft -= dx; stage.scrollTop -= dy;
    } else {
      // Steps along the way so a quick finger skips nothing.
      const step = canvas.offsetWidth / cols / 2 || 4, n = Math.ceil(Math.hypot(dx, dy) / step);
      for (let k = 1; k <= n && done.size < total; k++) {
        const i = spaceAt(press.x + dx * k / n, press.y + dy * k / n);
        if (matches(i)) { audio.tap(); colour(i); }
      }
    }
    press.x = e.clientX; press.y = e.clientY;
  });
  const lift = e => {
    if (!press || e.pointerId !== press.id) return;
    if (press.pan && !press.moved && e.type === 'pointerup') tap(spaceAt(press.x, press.y));
    press = null; stroke = null;
  };
  scope.on(canvas, 'pointerup', lift);
  scope.on(canvas, 'pointercancel', lift);

  const STEPS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  scope.on(canvas, 'keydown', e => {
    if (!ready || e.ctrlKey || e.metaKey || e.altKey) return;
    const start = () => cursor ?? list[open()[0] ?? 0].label.y * cols + list[open()[0] ?? 0].label.x;
    if (STEPS[e.key]) {
      e.preventDefault();
      const [dx, dy] = STEPS[e.key], from = start();
      const col = Math.min(cols - 1, Math.max(0, from % cols + (cursor == null ? 0 : dx)));
      const row = Math.min(rows - 1, Math.max(0, Math.floor(from / cols) + (cursor == null ? 0 : dy)));
      cursor = row * cols + col;
      reveal(cursor); paintCanvas();
      const i = at[cursor];
      status.textContent = `Row ${row + 1}, column ${col + 1}: ${i < 0 ? 'nothing to colour' : `${named(list[i].paint)}, ${done.has(i) ? 'coloured' : 'not coloured yet'}`}.`;
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (e.repeat) return;
      if (cursor == null) { cursor = start(); paintCanvas(); return; }
      stroke = null; tap(at[cursor]); stroke = null;
    } else if (/^[1-9]$/.test(e.key) && +e.key <= paints.length) { choose(+e.key - 1); status.textContent = named(chosen); }
  });
  scope.on(canvas, 'blur', () => { if (cursor != null) { cursor = null; paintCanvas(); } });

  const el = h('main', { class: `screen numbers${young ? ' band-a' : ''}` },
    h('header', { class: 'nb-head' }, house('#', 'Back'),
      h('div', { class: 'nb-name' },
        h('div', { class: 'nb-title' }, draw(SCRIBBLE, 'nb-scribble'), h('h1', { tabindex: '-1' }, page.title)),
        h('div', { class: 'nb-progress' }, h('span', { class: 'nb-bar', 'aria-hidden': 'true' }, fill), count))),
    tools, stage, zooms, paintRow, status);
  look();

  return {
    el, title: page.title,
    async ready() {
      let old = null;
      try { old = await gallery.started(app.who, page.id); } catch (error) { console.warn(error); }
      if (old && old.packVersion === page.packVersion) done = new Set((old.cells ?? []).filter(i => Number.isInteger(i) && i >= 0 && i < total));
      chosen = list[open()[0] ?? 0].paint;
      ready = true; look(); size();
      whoFirst(app, scope, el);
      // Kept work that is complete never reached the wall: try again.
      if (done.size === total) finish();
    },
    async close() {
      closeSheet?.();
      if (wentFull && document.fullscreenElement) document.exitFullscreen().catch(() => {});
      await finishing;
      await save();
    },
  };
}
