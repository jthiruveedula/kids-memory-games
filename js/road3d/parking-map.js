// The car park drawn flat from above: the small view beside the 3D one, and the whole game without 3D.
import { draw } from '../engine/dom.js';
import { wheelTracks, wayIn, paints, BODY } from './parking-lot.js';

const NEAR = 9; // metres shown each way when the map follows the car
const f = v => +v.toFixed(2);
const path = points => `M${points.map(([x, z]) => `${f(x)} ${f(z)}`).join('L')}`;
// Turned so that heading 0 points down the page, as south is down.
const at = p => `translate(${f(p.x)} ${f(p.z)}) rotate(${f(-(p.h ?? 0) * 180 / Math.PI)})`;

const car = (p, cls) => `<g class="${cls}" transform="${at(p)}"><rect x="${-BODY.width / 2}" y="${-BODY.length / 2}" width="${BODY.width}" height="${BODY.length}" rx="0.6"/>`
  + '<path class="pm-glass" d="M-.65 .35h1.3l-.15 .75h-1z"/><path class="pm-lamp" d="M-.65 1.7h.35v.2h-.35zm.95 0h.35v.2H.3z"/></g>';

export function createMap(round, drive, colour) {
  const { bounds: b, bay, things } = round;
  const hues = paints(colour);
  const whole = `${f(b.x0 - 0.4)} ${f(b.z0 - 0.4)} ${f(b.x1 - b.x0 + 0.8)} ${f(b.z1 - b.z0 + 0.8)}`;
  const parts = things.map(t => {
    if (t.kind === 'car') return car(t, `pm-car pm-${hues.of(t.paint)}`);
    if (t.kind === 'cone') return `<g class="pm-cone" transform="${at(t)}"><circle r=".34"/><circle class="pm-cone-tip" r=".12"/></g>`;
    return `<g transform="${at(t)}"><rect class="pm-kerb" x="${-t.w / 2}" y="${f(-t.l / 2)}" width="${t.w}" height="${f(t.l)}"/></g>`;
  }).join('');
  const svg = `<svg viewBox="${whole}" aria-hidden="true" focusable="false"><g class="pm-turn">`
    + `<rect class="pm-ground" x="${b.x0}" y="${b.z0}" width="${f(b.x1 - b.x0)}" height="${f(b.z1 - b.z0)}"/>`
    + `<g transform="${at(bay)}"><rect class="pm-bay" x="${-bay.w / 2}" y="${-bay.l / 2}" width="${bay.w}" height="${bay.l}"/>`
    + '<path class="pm-arrow" d="M-.15-1.1h.3V.4h.45L0 1.25-.6 .4h.45z"/></g>'
    + `<path class="pm-way" d="${path(wayIn(round, 0.4).map(p => [p.x, p.z]))}"/>${parts}`
    + `<g class="pm-me"><path class="pm-other" d=""/><path class="pm-lines" d=""/>${car({ x: 0, z: 0 }, `pm-mine pm-${hues.mine}`)}</g></g></svg>`;
  const el = draw(svg, 'park-map-art');
  const me = el.querySelector('.pm-me'), lines = el.querySelector('.pm-lines'), other = el.querySelector('.pm-other'), bayEl = el.querySelector('.pm-bay');
  const sheet = el.querySelector('svg'), world = el.querySelector('.pm-turn');
  const tracks = (n, dir) => wheelTracks(n * round.unit, dir).map(path).join('');
  let shown = '', placed = '', turned = '';
  // Beside the chase camera the map keeps the car in the middle, nose up, so left and right agree.
  const turn = (follow, c) => {
    const next = follow ? `rotate(${f(c.h * 180 / Math.PI - 180)} ${f(c.x)} ${f(c.z)})` : '';
    const view = follow ? `${f(c.x - NEAR)} ${f(c.z - NEAR)} ${NEAR * 2} ${NEAR * 2}` : whole;
    if (next + view === turned) return;
    turned = next + view;
    world.setAttribute('transform', next);
    sheet.setAttribute('viewBox', view);
  };
  return {
    el,
    update({ done, showWay, showLines, follow = false }) {
      const c = drive.car;
      turn(follow, c);
      const where = at(c);
      if (where !== placed) me.setAttribute('transform', placed = where);
      const key = `${drive.n}:${drive.dir}:${done}:${showWay}:${showLines}`;
      if (key === shown) return;
      shown = key;
      lines.setAttribute('d', showLines ? tracks(drive.n, drive.dir) : '');
      lines.classList.toggle('pm-back', drive.dir < 0);
      other.setAttribute('d', showLines ? tracks(drive.n, -drive.dir) : '');
      bayEl.classList.toggle('done', done);
      el.classList.toggle('show-way', showWay);
    },
  };
}
