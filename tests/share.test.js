import test from 'node:test';
import assert from 'node:assert/strict';
import { asFile, canShareFile, fileName, shareFile } from '../coloring/js/share.js';

const file = asFile(new Blob(['x'], { type: 'image/png' }), 'Sports Car');
const nav = (share, can = () => true) => ({ share, canShare: can });
const tally = () => { const save = () => { save.n++; }; save.n = 0; return save; };

test('the file is named for the page alone, in plain ASCII', () => {
  assert.equal(fileName('Sports Car'), 'sports-car.png');
  assert.equal(fileName('  Crème brûlée & "Friends"!  '), 'creme-brulee-friends.png');
  assert.equal(fileName('../..'), 'picture.png');
  assert.equal(fileName(undefined), 'picture.png');
  assert.equal(file.name, 'sports-car.png');
  assert.equal(file.type, 'image/png');
});

test('sharing is offered only where the device takes a picture file', () => {
  assert.equal(canShareFile(file, nav(() => {})), true);
  assert.equal(canShareFile(file, nav(() => {}, () => false)), false);
  assert.equal(canShareFile(file, { share() {} }), false);
  assert.equal(canShareFile(file, {}), false);
  assert.equal(canShareFile(file, undefined), false);
  assert.equal(canShareFile(file, nav(() => {}, () => { throw new TypeError('no'); })), false);
});

test('only the file goes to the share sheet, with no name or other words', async () => {
  let sent; const save = tally();
  assert.equal(await shareFile(file, { nav: nav(async data => { sent = data; }), save }), 'shared');
  assert.deepEqual(Object.keys(sent), ['files']);
  assert.equal(sent.files[0], file);
  assert.equal(save.n, 0);
});

test('the share sheet is asked for before anything is waited for', () => {
  let asked = false;
  shareFile(file, { nav: nav(() => { asked = true; return Promise.resolve(); }), save: tally() });
  assert.equal(asked, true);
});

test('putting the sheet away saves nothing', async () => {
  const save = tally();
  const share = async () => { throw Object.assign(new Error('closed'), { name: 'AbortError' }); };
  assert.equal(await shareFile(file, { nav: nav(share), save }), 'closed');
  assert.equal(save.n, 0);
});

test('any other failure, or no support, saves the picture instead', async t => {
  t.mock.method(console, 'warn', () => {});
  const save = tally();
  const share = async () => { throw Object.assign(new Error('no'), { name: 'NotAllowedError' }); };
  assert.equal(await shareFile(file, { nav: nav(share), save }), 'saved');
  assert.equal(await shareFile(file, { nav: {}, save }), 'saved');
  assert.equal(save.n, 2);
});
