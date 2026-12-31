// Drawing the outlines of a page of one's own, with one thick pen. Undo takes away a whole line.
import { button, h } from '../../js/engine/dom.js';
import { icon } from './icons.js';
import { house } from './parts.js';
import { MOST_STROKES, OWN_H, OWN_W, PEN, addPoint, drawStroke, inkColour, ownStored, ownThumb, readOwn, toPaper } from './own.js';

export function sketch(app, scope, id) {
  const { gallery, audio } = app;
  const paint = h('canvas', { width: OWN_W, height: OWN_H });
  const over = h('canvas', { width: OWN_W, height: OWN_H });
  const board = h('div', { class: 'easel', tabindex: '0', role: 'application', 'aria-label': 'Your paper. Draw with a finger. With keys: arrows move the pen, Space puts it down or lifts it.' }, paint, over);
  const undo = button(scope, { class: 'big undo', 'aria-label': 'Take back one line' }, () => back(), icon('back'));
  const done = button(scope, { class: 'btn sketch-done' }, () => finish(), icon('bucket'), h('span', {}, 'Colour it'));
  const note = h('p', { class: 'note', role: 'status' });
  const el = h('main', { class: 'screen sketch' },
    h('header', { class: 'top' }, house('#', 'Back'), h('h1', { tabindex: '-1' }, 'Draw your page')),
    h('div', { class: 'sketch-room' }, h('div', { class: 'paper' }, board)),
    h('div', { class: 'sketch-dock' }, undo, done),
    note);

  let strokes = [], stroke = null, finger = null, ready = false, created = Date.now();
  let cursor = [OWN_W / 2, OWN_H / 2];
  let saving = Promise.resolve(true), ink = 'black';

  const g = () => paint.getContext('2d');
  function redraw() {
    g().clearRect(0, 0, OWN_W, OWN_H);
    for (const s of strokes) drawStroke(g(), s, ink);
  }
  function mark(show) {
    const o = over.getContext('2d');
    o.clearRect(0, 0, OWN_W, OWN_H);
    if (!show) return;
    o.lineWidth = 8; o.strokeStyle = ink;
    o.beginPath(); o.arc(cursor[0], cursor[1], PEN * 1.5, 0, Math.PI * 2); o.stroke();
  }
  function buttons() {
    for (const [b, off] of [[undo, !strokes.length], [done, !strokes.length]]) {
      b.classList.toggle('asleep', off); b.setAttribute('aria-disabled', String(off));
    }
  }

  // The drawing is kept after every line, with a card for My Pictures. packVersion 0 says nothing is coloured yet.
  function save() {
    const now = strokes.slice();
    saving = saving.then(async () => {
      if (!now.length) { await gallery.dropPhoto(app.who, id); return true; }
      const thumb = ownThumb(now);
      await gallery.keepPhoto(app.who, { id, stored: ownStored(now), thumb, created });
      await gallery.keep(app.who, { pageId: id, title: 'My Drawing', packVersion: 0, regions: {}, thumb });
      return true;
    }).catch(error => {
      console.warn(error);
      note.textContent = 'This device will not keep pictures just now.';
      return false;
    });
    return saving;
  }

  function begin(x, y) {
    if (strokes.length >= MOST_STROKES) return false;
    stroke = [];
    addPoint(stroke, x, y);
    drawStroke(g(), stroke, ink);
    return true;
  }
  function move(x, y) {
    if (stroke && addPoint(stroke, x, y) && stroke.length >= 4) drawStroke(g(), stroke, ink, stroke.length - 4);
  }
  function lift() {
    if (!stroke) return;
    strokes.push(stroke);
    stroke = null;
    redraw(); buttons(); save();
  }
  function back() {
    if (stroke) lift();
    if (!strokes.length) return;
    strokes.pop();
    audio.soft(); redraw(); buttons(); save();
  }
  async function finish() {
    if (stroke) lift();
    if (!strokes.length) return app.say('Draw something first!');
    audio.tap();
    if (await save()) app.go(`page/${id}`);
  }

  scope.on(board, 'pointerdown', e => {
    if (!ready || finger !== null || e.button > 0) return;
    e.preventDefault();
    lift(); mark(false);
    if (!begin(...toPaper(board.getBoundingClientRect(), e.clientX, e.clientY))) return;
    finger = e.pointerId;
    try { board.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ }
  });
  scope.on(board, 'pointermove', e => {
    if (e.pointerId !== finger) return;
    const box = board.getBoundingClientRect();
    for (const p of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) move(...toPaper(box, p.clientX, p.clientY));
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    scope.on(board, type, e => { if (e.pointerId === finger) { finger = null; lift(); } });
  }
  scope.on(board, 'keydown', e => {
    if (!ready || finger !== null) return;
    const step = e.shiftKey ? 60 : 20;
    const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (by) {
      e.preventDefault();
      cursor = [Math.max(0, Math.min(OWN_W, cursor[0] + by[0])), Math.max(0, Math.min(OWN_H, cursor[1] + by[1]))];
      move(...cursor); mark(true);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (e.repeat) return;
      if (stroke) lift(); else begin(...cursor);
      mark(true);
    }
  });
  scope.on(board, 'blur', () => { if (finger === null) lift(); mark(false); });
  scope.on(document, 'keydown', e => {
    if (e.key === 'Backspace' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z')) { e.preventDefault(); if (ready) back(); }
  });
  buttons();

  return {
    el, title: 'Draw your page',
    async ready() {
      const [kept, work] = await Promise.all([gallery.photo(app.who, id), gallery.started(app.who, id)]);
      // Once there is colour on it the lines stay as they are, or the colour would no longer fit.
      if (work?.packVersion) return app.go(`page/${id}`);
      if (kept) {
        try { strokes = readOwn(kept.stored); created = kept.created; } catch (error) { console.warn(error); }
      }
      ink = inkColour();
      redraw(); buttons();
      ready = true;
      app.say('Draw some shapes. Then colour them in.');
    },
    async close() { ready = false; lift(); await saving; },
  };
}
