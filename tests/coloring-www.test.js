import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { colouringFiles, copyColouring } from '../scripts/coloring-www.mjs';

const temp = t => {
  const dir = mkdtempSync(join(tmpdir(), 'www-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};
const site = (t, files) => {
  const root = temp(t);
  const whole = { 'coloring/index.html': '', 'coloring/pages/manifest.json': '[]', ...files };
  for (const [f, text] of Object.entries(whole)) {
    mkdirSync(dirname(join(root, f)), { recursive: true });
    writeFileSync(join(root, f), text);
  }
  return root;
};

test('the real colouring part is copied with what it reaches and nothing else', t => {
  const out = temp(t);
  const files = copyColouring(out);
  for (const f of ['coloring/index.html', 'coloring/js/app.js', 'js/engine/dom.js', 'js/art.js', 'js/gate.js',
    'css/tokens.css', 'images/icons/icon.svg', 'images/icons/icon-180.png', 'images/icons/icon-512.png', 'coloring/pages/lion/mask.png']) {
    assert.ok(files.includes(f) && existsSync(join(out, f)), f);
  }
  for (const f of files) assert.ok(!/(^|\/)(refs|tests)\/|sw\.js$|^index\.html$|^js\/(games|main)|page\.json$/.test(f), f);
});

test('links, imports and css addresses are all followed', t => {
  const root = site(t, {
    'coloring/index.html': '<a href="../"></a><link href="../css/a.css"><script src="app.js"></script>',
    'coloring/app.js': "import {\n  x,\n} from '../js/x.js';\nnavigator.serviceWorker.register('../sw.js');",
    'js/x.js': "export * from './y.js';\nimport './z.js';",
    'js/y.js': "const f = () => import('./w.js');", 'js/z.js': '', 'js/w.js': '', 'js/unused.js': '', 'sw.js': '',
    'css/a.css': '@import "b.css"; i { background: url("data:image/svg+xml,<svg filter=\'url(#n)\'/>") }',
    'css/b.css': "@font-face { src: url('../fonts/f.woff2') }", 'fonts/f.woff2': '',
  });
  assert.deepEqual(colouringFiles(root), ['coloring/app.js', 'coloring/index.html', 'coloring/pages/manifest.json',
    'css/a.css', 'css/b.css', 'fonts/f.woff2', 'js/w.js', 'js/x.js', 'js/y.js', 'js/z.js']);
});

test('a missing file stops the copy before anything is written', t => {
  const out = temp(t);
  const root = site(t, { 'coloring/index.html': '<link href="../css/gone.css">' });
  assert.throws(() => copyColouring(out, root), /missing: css\/gone\.css/);
  assert.ok(!existsSync(join(out, 'coloring')));
  assert.throws(() => colouringFiles(site(t, { 'coloring/pages/manifest.json': '[{"id":"cat"}]' })), /missing: coloring\/pages\/cat\//);
});
