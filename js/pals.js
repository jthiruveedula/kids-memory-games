// Pip the little red pull-toy car and friends. Pure strings and class toggles: importable in Node.
// pipArt(): <g> in a 160x110 box, facing right. palArt(name): <g> in a 100x120 box, feet on y=120.
// art(markup, w, h, cls) wraps either in an <svg>. Colour and stroke classes: css/art.css + css/pals.css.

const STAR = 'M0-7 2-2.4 7-2.2 3.1 1.2 4.4 6.2 0 3.4-4.4 6.2-3.1 1.2-7-2.2-2-2.4Z';
const HEART = 'M0 6C-10 0-6-9 0-3 6-9 10 0 0 6Z';

export const art = (markup, w, h, cls = '') =>
  `<svg class="art ${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">${markup}</svg>`;

// A wooden wheel centred on cx,cy with radius r. hub: 'star' or 'heart'.
export const wheelArt = (cx, cy, r, hub = 'star') =>
  `<g transform="translate(${cx} ${cy}) scale(${r / 18})"><g class="pip-wheel">`
  + '<circle r="18" class="f-ink"/><circle r="11" class="f-sand"/>'
  + `<path d="${hub === 'heart' ? HEART : STAR}" class="${hub === 'heart' ? 'f-coral' : 'f-leaf'}"/></g></g>`;

export function pipArt({ wheels = true } = {}) {
  return '<g class="pip">'
    // leaf spoiler on two pegs at the back
    + '<path d="M20 40V26M30 40V26" class="s-wood" fill="none" stroke-width="4" stroke-linecap="round"/>'
    + '<path d="M2 24C8 6 36 4 52 19 38 34 14 36 2 24Z" class="f-leaf"/>'
    + '<path d="M6 24Q26 18 46 20" class="s-moss" fill="none" stroke-width="2" stroke-linecap="round"/>'
    // squarish rounded body and cab
    + '<rect x="38" y="10" width="72" height="46" rx="19" class="f-red"/>'
    + '<rect x="48" y="18" width="24" height="22" rx="8" class="f-sky"/><rect x="78" y="18" width="23" height="22" rx="8" class="f-sky"/>'
    + '<rect x="10" y="38" width="142" height="50" rx="20" class="f-red"/>'
    // cream door with polka dots
    + '<rect x="50" y="44" width="48" height="36" rx="11" class="f-sand"/>'
    + [[60, 53], [76, 52], [90, 55], [66, 66], [83, 68], [58, 73]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" class="f-coral"/>`).join('')
    + '<rect x="86" y="62" width="8" height="4" rx="2" class="f-wood"/>'
    // round headlight at the front, with a sleepy lid that blinks
    + '<circle cx="142" cy="57" r="11" class="f-sun"/><circle cx="142" cy="57" r="11" class="s-wood" fill="none" stroke-width="2"/>'
    + '<path class="pip-lid f-red" d="M130 57A12 12 0 0 1 154 57Z"/>'
    + '<path d="M135 75q8 5 15-1" class="s-ink" fill="none" stroke-width="3" stroke-linecap="round"/>'
    + (wheels ? wheelArt(40, 90, 18, 'star') + wheelArt(120, 90, 18, 'heart') : '')
    + '</g>';
}

const face = (cy = 44) =>
  `<circle cx="40" cy="${cy}" r="4" class="f-ink"/><circle cx="60" cy="${cy}" r="4" class="f-ink"/>`
  + `<path d="M42 ${cy + 13}q8 7 16 0" class="s-ink" fill="none" stroke-width="3" stroke-linecap="round"/>`;
const feet = c => `<rect x="28" y="102" width="16" height="18" rx="7" class="${c}"/><rect x="56" y="102" width="16" height="18" rx="7" class="${c}"/>`;
const body = c => `${feet(c)}<rect x="24" y="66" width="52" height="46" rx="22" class="${c}"/>`;

const FRIENDS = {
  lion: () => `${body('f-coral')}<circle cx="50" cy="46" r="40" class="f-amber"/><circle cx="24" cy="20" r="9" class="f-coral"/>`
    + `<circle cx="76" cy="20" r="9" class="f-coral"/><circle cx="50" cy="48" r="29" class="f-coral"/>`
    + `<ellipse cx="50" cy="56" rx="17" ry="12" class="f-sand"/>${face(42)}`,
  elephant: () => `${body('f-blue')}<ellipse cx="17" cy="42" rx="16" ry="23" class="f-blue"/><ellipse cx="83" cy="42" rx="16" ry="23" class="f-blue"/>`
    + `<ellipse cx="17" cy="42" rx="8" ry="14" class="f-pink"/><ellipse cx="83" cy="42" rx="8" ry="14" class="f-pink"/>`
    + `<circle cx="50" cy="42" r="28" class="f-blue"/><circle cx="39" cy="36" r="6" class="f-foam"/><circle cx="61" cy="36" r="6" class="f-foam"/>`
    + `<circle cx="39" cy="37" r="3.5" class="f-ink"/><circle cx="61" cy="37" r="3.5" class="f-ink"/>`
    + `<path d="M50 46v26q0 12 13 9" class="s-blue" fill="none" stroke-width="13" stroke-linecap="round"/>`,
  owl: () => `${feet('f-amber')}<path d="M22 30 20 6 42 18M78 30 80 6 58 18" class="f-purple"/>`
    + `<rect x="18" y="14" width="64" height="96" rx="32" class="f-purple"/><ellipse cx="50" cy="82" rx="21" ry="24" class="f-sand"/>`
    + `<circle cx="37" cy="42" r="14" class="f-foam"/><circle cx="63" cy="42" r="14" class="f-foam"/>`
    + `<circle cx="39" cy="42" r="6" class="f-ink"/><circle cx="61" cy="42" r="6" class="f-ink"/><path d="M43 55h14l-7 11Z" class="f-amber"/>`,
  giraffe: () => `${feet('f-amber')}<rect x="30" y="76" width="44" height="34" rx="16" class="f-amber"/>`
    + `<rect x="39" y="40" width="22" height="50" class="f-amber"/><path d="M40 16V5M60 16V5" class="s-wood" stroke-width="5" stroke-linecap="round"/>`
    + `<ellipse cx="22" cy="26" rx="10" ry="6" class="f-amber"/><ellipse cx="78" cy="26" rx="10" ry="6" class="f-amber"/>`
    + `<rect x="26" y="12" width="48" height="50" rx="24" class="f-amber"/><ellipse cx="50" cy="48" rx="19" ry="13" class="f-sand"/>`
    + `<circle cx="46" cy="72" r="5" class="f-wood"/><circle cx="56" cy="86" r="6" class="f-wood"/><circle cx="40" cy="98" r="4" class="f-wood"/>${face(33)}`,
  turtle: () => `${feet('f-leaf')}<ellipse cx="10" cy="92" rx="10" ry="7" class="f-leaf"/><ellipse cx="90" cy="92" rx="10" ry="7" class="f-leaf"/>`
    + `<path d="M6 100Q6 20 50 20T94 100Z" class="f-teal"/>`
    + `<path d="M32 50 41 34h18l9 16M41 34l-7-9M59 34l7-9M32 50 13 62M68 50l19 12" class="s-moss" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<rect x="4" y="94.5" width="92" height="12.5" rx="6" class="f-moss"/><circle cx="50" cy="74" r="25" class="f-leaf"/>${face(70)}`,
};

export const PALS = Object.keys(FRIENDS);
export function palArt(name) {
  if (!FRIENDS[name]) throw new Error(`no such friend: ${name}`);
  return `<g class="pal pal-${name}">${FRIENDS[name]()}</g>`;
}

export const at2 = (markup, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${markup}</g>`;
// Everybody together: a friend, Pip, a friend. 360x120.
export const crewArt = ([a, b] = ['lion', 'turtle']) => at2(palArt(a), 0, 0) + at2(pipArt(), 100, 10) + at2(palArt(b), 260, 0);
// The picture at the end of a trip, same frame as a story page.
export const sceneArt = (label, inner) =>
  `<svg class="page-art" viewBox="0 0 400 260" role="img" aria-label="${label}">`
  + `<rect width="400" height="260" rx="16" class="f-navy"/><rect y="214" width="400" height="46" class="f-moss"/>${inner}</svg>`;

// The three hints, the same in every car game: point, then quieten the others, then show how.
export function point(scope, step, target, others = [], show) {
  if (!target) return target;
  target.classList.remove('hint', 'hint-still');
  void target.getBoundingClientRect?.();
  target.classList.add('hint');
  // The pulse stops after three beats at most; a still ring stays where it was.
  scope.after(1000, () => { if (target.classList.contains('hint')) { target.classList.remove('hint'); target.classList.add('hint-still'); } });
  if (step > 1) for (const el of others) if (el !== target) el.classList.add('faded');
  if (step > 2) { target.classList.add('show-how'); show?.(); }
  return target;
}
export const unpoint = els => els.forEach(el => el.classList.remove('hint', 'hint-still', 'faded', 'show-how'));

// Every round is composed from the rng; this one never hands out the same round twice running.
const lastRound = new Map();
export function fresh(id, compose) {
  let round, key;
  for (let i = 0; i < 20; i++) {
    round = compose();
    key = JSON.stringify(round);
    if (key !== lastRound.get(id)) break;
  }
  lastRound.set(id, key);
  return round;
}
