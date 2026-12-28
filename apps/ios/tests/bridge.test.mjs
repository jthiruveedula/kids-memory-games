// The script the app adds to the page, run against a pretend window.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const tick = () => new Promise(done => setImmediate(done));

function load(answer = () => true) {
  const sent = [], clicks = [], heard = {};
  class HTMLElement { click() { clicks.push(this); } }
  class HTMLAnchorElement extends HTMLElement {
    constructor(attrs) { super(); this.attrs = attrs; }
    getAttribute(k) { return this.attrs[k] ?? null; }
  }
  const window = {
    HTMLElement, HTMLAnchorElement, navigator: {},
    webkit: { messageHandlers: { colouring: { postMessage: m => { sent.push(m); return Promise.resolve(answer(m)); } } } },
    addEventListener: (type, fn) => { heard[type] = fn; },
  };
  vm.runInNewContext(read('../Colouring/bridge.js'), { window });
  const save = () => new HTMLAnchorElement({ download: 'a.png', href: 'data:image/png;base64,QUJD' }).click();
  const press = words => {
    let stopped = false;
    heard.click({ target: { closest: () => ({ textContent: words }) }, preventDefault() {}, stopImmediatePropagation() { stopped = true; } });
    return stopped;
  };
  return { window, sent, clicks, save, press, HTMLAnchorElement };
}
const TAKE = 'Copies are safe, take them down';

test('a picture download goes to the app; an ordinary link still works', () => {
  const app = load();
  app.save();
  assert.deepEqual({ ...app.sent[0] }, { type: 'save', name: 'a.png', data: 'QUJD' });
  new app.HTMLAnchorElement({ href: '#x' }).click();
  assert.equal(app.clicks.length, 1);
});

test('pictures cannot come down while a copy is waiting or was not saved', async () => {
  let finish;
  const app = load(m => m.type === 'save' ? new Promise(done => { finish = done; }) : true);
  app.press('Save copies');
  app.save();
  assert.equal(app.press(TAKE), true);
  await tick();
  finish(false);
  await tick();
  assert.equal(app.press(TAKE), true);
  app.press('Save copies');
  app.save();
  await tick();
  finish(true);
  await tick();
  assert.equal(app.press(TAKE), false);
});

test('printing and buzzing reach the app', () => {
  const app = load();
  app.window.print();
  app.window.navigator.vibrate(0);
  app.window.navigator.vibrate([10, 5]);
  assert.deepEqual(app.sent.map(m => m.type), ['print', 'buzz']);
});

// The bridge leans on these; if the site changes them, change bridge.js too.
test('the site still saves and takes down pictures the way the bridge expects', () => {
  const grownups = read('../../../coloring/js/grownups.js');
  assert.ok(grownups.includes(`'${TAKE}'`) && grownups.includes("'Save copies'"));
  assert.match(read('../../../coloring/js/parts.js'), /h\('a', \{ href: reader\.result, download: name \}\)\.click\(\)/);
});
