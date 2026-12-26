// After a deploy: every published file must be byte-identical to this commit.
import { published, siteFiles } from './site.mjs';

const base = new URL(process.argv[2]);
if (base.protocol !== 'https:') throw new Error('the live site must be https');
if (!base.pathname.endsWith('/')) base.pathname += '/';
const TRIES = 12; // the CDN can take a couple of minutes to catch up

async function problems(files) {
  const bad = [];
  for (const f of files) {
    const res = await fetch(new URL(`${f}?check=${Date.now()}`, base)).catch(e => ({ ok: false, status: e.message }));
    if (!res.ok) bad.push([f, res.status]);
    else if (!Buffer.from(await res.arrayBuffer()).equals(published(f))) bad.push([f, 'differs']);
  }
  return bad;
}

let left = siteFiles().map(f => [f]);
const total = left.length;
for (let i = 1; left.length && i <= TRIES; i++) {
  if (i > 1) await new Promise(r => setTimeout(r, 10000));
  left = await problems(left.map(x => x[0]));
}
if (left.length) {
  console.error('Live site does not match:', left);
  process.exit(1);
}
const missing = await fetch(new URL('docs/ARCHITECTURE.md', base));
if (missing.ok) throw new Error('repository docs should not be published');
console.log(`${total} live files match this commit: ${base}`);
