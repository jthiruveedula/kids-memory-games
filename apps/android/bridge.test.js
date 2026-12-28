// What web/bridge.js promises the page. Run: node --test apps/android/bridge.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function page(saves, modern = true) {
  const calls = [];
  const heard = [];
  const document = { addEventListener: (type, fn) => heard.push(fn) };
  class Anchor { constructor(href, download) { Object.assign(this, { href, download }); } click() { calls.push('followed'); } }
  const Android = { save: (name, data) => { calls.push(`save ${name} ${data}`); return saves; }, print: () => calls.push('print') };
  const window = { Android, location: { replace: to => calls.push(`go ${to}`) } };
  const press = button => heard.forEach(fn => fn({ target: { closest: () => button } }));
  vm.runInNewContext(readFileSync(new URL('web/bridge.js', import.meta.url), 'utf8'),
    { window, document, HTMLAnchorElement: Anchor, CSS: { supports: () => modern } });
  return { window, Anchor, calls, press };
}

test('a picture goes to the device, not to a link', () => {
  const { Anchor, calls } = page(true);
  new Anchor('data:image/png;base64,AAAA', 'lion.png').click();
  new Anchor('#page', '').click();
  assert.deepEqual(calls, ['save lion.png AAAA', 'followed']);
});

test('a picture that was not written is never reported as saved', () => {
  const { Anchor } = page(false);
  assert.throws(() => new Anchor('data:image/png;base64,AAAA', 'lion.png').click());
});

test('print asks Android', () => {
  const { window, calls } = page(true);
  window.print();
  assert.deepEqual(calls, ['print']);
});

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');

test('a web view too old for the pages is sent to the page that says so', () => {
  const { calls } = page(true, false);
  assert.deepEqual(calls, ['go ../__app/update.html']);
  assert.match(read('web/update.html'), /update/i);
  // Old web views must be able to read the file that sends them there.
  assert.doesNotMatch(read('web/bridge.js').replace(/\/\/.*$/gm, ''), /\?\.|\?\?|\|\|=|&&=/);
});

test('a failed save frees "Save copies" and nothing else', () => {
  const { Anchor, press } = page(false);
  const save = { textContent: 'Save copies', disabled: false };
  const other = { textContent: 'Copies are safe, take them down', disabled: true };
  press(save);
  save.disabled = true;
  press(other);
  assert.throws(() => new Anchor('data:image/png;base64,AAAA', 'lion.png').click());
  assert.equal(save.disabled, false);
  assert.equal(other.disabled, true);
  assert.match(read('../../coloring/js/grownups.js'), /'Save copies'/);
});
