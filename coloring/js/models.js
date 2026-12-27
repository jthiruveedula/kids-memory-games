// Two friends that can be turned round and painted from every side.
// Each is a set of drawings of one thing. A part keeps its name in every drawing,
// so paint put on it from one side is there from all the others.
const LINE = '#2b2118';
const INK = `stroke="${LINE}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"`;
export const PRIMER = '#fbf7ee';
const UNDER = { 'wheels-front': '#ddd7cb', 'wheels-back': '#ddd7cb', windows: '#e9eef0' };
export const bare = part => UNDER[part] ?? PRIMER;

/** Clockwise as the child sees it: a push to the right goes one along. */
export const VIEWS = ['front', 'hero', 'right', 'back', 'left'];
export const SEEN = { front: 'from the front', hero: 'from the corner', right: 'from one side', back: 'from the back', left: 'from the other side' };
/** The window every drawing is seen through. */
export const BOX = { x: 14, y: 84, w: 972, h: 652 };
/** 88 pixels on a phone 360 wide, in drawing units. */
export const REACH = 125;

const part = (id, body) => ({ id, body });
const extra = body => ({ body });
const path = d => `<path d="${d}"/>`;
const oval = (x, y, rx, ry = rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
const slab = (x, y, w, h, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const line = d => extra(`<path d="${d}" fill="none" ${INK}/>`);
const shade = d => extra(`<path d="${d}" fill="${LINE}" opacity=".1"/>`);
const eye = (x, y) => extra(`<circle cx="${x}" cy="${y}" r="21" fill="${PRIMER}"/><circle cx="${x}" cy="${y}" r="15" fill="${LINE}"/>`);
const at = n => Math.round(n * 10) / 10;

/** A ring of round bumps: petals on a sunflower, or a lion's mane. */
function bumps(x, y, r, n, depth) {
  const spot = (i, far) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2; return `${at(x + far * Math.cos(a))} ${at(y + far * Math.sin(a))}`; };
  let d = `M${spot(0, r)}`;
  for (let i = 0; i < n; i++) d += `Q${spot(i + .5, r + depth)} ${spot(i + 1, r)}`;
  return `${d}Z`;
}
function star(x, y, r) {
  const spots = Array.from({ length: 10 }, (_, i) => {
    const a = i * Math.PI / 5 - Math.PI / 2, far = i % 2 ? r * .5 : r;
    return `${at(x + far * Math.cos(a))} ${at(y + far * Math.sin(a))}`;
  });
  return extra(`<path d="M${spots.join('L')}Z" fill="${PRIMER}" ${INK} stroke-width="5"/>`);
}
const heart = (x, y, r) => extra(`<path d="M${x} ${y + r}C${x - r * 1.8} ${y - r * .2} ${x - r * .8} ${y - r * 1.3} ${x} ${y - r * .4}C${x + r * .8} ${y - r * 1.3} ${x + r * 1.8} ${y - r * .2} ${x} ${y + r}Z" fill="${PRIMER}" ${INK} stroke-width="5"/>`);
const flower = (x, y, r) => [part('headlights', path(bumps(x, y, r * .8, 9, r * .5))), extra(`<circle cx="${x}" cy="${y}" r="${at(r * .4)}" fill="${PRIMER}" ${INK} stroke-width="5"/>`)];
const dots = spots => extra(spots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15" fill="${PRIMER}" opacity=".85"/>`).join(''));

const pipSide = side => [
  part('spoiler', path('M24 270Q120 170 290 270Q150 350 24 270Z')), line('M60 270L240 270M170 306L176 376'),
  part('cabin', path('M205 378Q225 140 380 130L560 130Q690 140 745 378Z')),
  part('windows', path('M270 356Q285 200 380 190L445 190L445 356ZM495 190L550 190Q640 205 675 356L495 356Z')), eye(590, 280),
  part('body', path('M100 616Q66 616 66 580L66 450Q70 376 150 372L770 372Q934 384 934 490L934 580Q934 616 900 616Z')),
  part(side, path('M400 382L650 382Q664 382 664 396L664 606L386 606L386 396Q386 382 400 382Z')),
  dots([[440, 440], [530, 425], [615, 450], [470, 525], [560, 515], [620, 565], [425, 575], [520, 580]]),
  part('bumpers', slab(30, 545, 100, 62, 28) + slab(870, 545, 100, 62, 28)),
  ...flower(880, 455, 46),
  part('wheels-back', oval(240, 616, 76)), heart(240, 616, 34),
  part('wheels-front', oval(780, 616, 76)), star(780, 616, 44),
];
const pipEnd = (wheels, more, leafFirst) => {
  const leaf = [part('spoiler', path('M150 262Q500 150 850 262Q500 380 150 262Z')), line('M210 262L790 262')];
  return [
    part(wheels, slab(250, 580, 105, 112, 34) + slab(645, 580, 105, 112, 34)),
    ...(leafFirst ? leaf : []),
    part('cabin', path('M285 385Q300 140 400 130L600 130Q700 140 715 385Z')),
    part('windows', path('M350 350Q360 200 420 190L580 190Q640 200 650 350Z')),
    part('body', path('M270 620Q226 620 226 575L226 450Q230 376 310 372L690 372Q770 376 774 450L774 575Q774 620 730 620Z')),
    part('bumpers', slab(245, 552, 510, 62, 30)),
    ...(leafFirst ? [] : leaf), ...more,
  ];
};
const PIP = {
  id: 'pip', name: 'Pip', hello: 'This is Pip! Paint all the way round.',
  parts: {
    body: 'the body', cabin: 'the roof', windows: 'the windows', 'wheels-front': 'the star wheels', 'wheels-back': 'the heart wheels', spoiler: 'the leaf',
    'door-right': 'this door', 'door-left': 'the other door', headlights: 'the sunflower lights', bumpers: 'the bumpers',
  },
  // For the youngest, small things go along with a big one. An empty share is left as it is.
  simple: {
    body: { say: 'the body', paints: ['body', 'bumpers'], takes: ['headlights'] },
    cabin: { say: 'the roof', paints: ['cabin'], takes: ['windows'] },
    wheels: { say: 'the wheels', paints: ['wheels-front', 'wheels-back'] },
    spoiler: { say: 'the leaf', paints: ['spoiler'] },
    doors: { say: 'the doors', paints: ['door-right', 'door-left'] },
  },
  wide: ['body'],
  views: {
    hero: {
      draw: [
        part('spoiler', path('M24 262Q110 150 280 262Q150 345 24 262Z')), line('M60 262L235 262M165 300L175 376'),
        part('cabin', path('M185 378Q205 150 330 136L560 124Q690 124 735 160Q805 240 835 362L620 382Z')),
        part('windows', path('M245 352Q260 205 345 194L530 186Q570 260 592 352ZM605 184L700 178Q755 250 788 338L655 352Q635 262 605 184Z')),
        eye(676, 272), eye(732, 266),
        part('body', path('M112 622Q74 618 72 580L68 450Q72 380 150 374L620 374L860 358Q936 364 940 440L942 550Q940 590 900 598L650 640Q630 642 600 640Z')),
        shade('M640 374L860 358Q936 364 940 440L942 550Q940 590 900 598L650 640Z'), line('M640 376L648 638'),
        part('door-right', path('M294 384L486 384Q502 384 502 400L502 622L278 614L278 400Q278 384 294 384Z')),
        dots([[325, 440], [405, 425], [465, 455], [345, 525], [430, 520], [320, 588], [400, 590]]),
        part('bumpers', slab(30, 545, 90, 60, 28) + path('M682 566L915 532Q952 530 952 560Q952 586 920 594L690 632Q660 634 660 602Q660 572 682 566Z')),
        ...flower(715, 474, 52), ...flower(880, 448, 46), line('M770 508Q804 534 836 498'),
        part('wheels-back', oval(176, 628, 66, 76)), heart(176, 628, 32),
        part('wheels-front', oval(585, 646, 66, 76)), star(585, 646, 42),
      ],
      pads: [['wheels-back', 176, 620, REACH], ['wheels-front', 585, 620, REACH], ['spoiler', 144, 220, REACH], ['headlights', 715, 474, 66], ['headlights', 880, 448, 62]],
    },
    right: { draw: pipSide('door-right'), pads: [['wheels-back', 240, 620, REACH], ['wheels-front', 780, 620, REACH], ['spoiler', 144, 220, REACH], ['headlights', 880, 455, 62]] },
    front: {
      draw: pipEnd('wheels-front', [...flower(325, 462, 58), ...flower(675, 462, 58), line('M440 480Q500 530 560 480'), eye(455, 275), eye(545, 275)], true),
      pads: [['wheels-front', 302, 650, REACH], ['wheels-front', 698, 650, REACH], ['headlights', 325, 462, 74], ['headlights', 675, 462, 74]],
    },
    back: { draw: pipEnd('wheels-back', [heart(500, 465, 44)], false), pads: [['wheels-back', 302, 650, REACH], ['wheels-back', 698, 650, REACH], ['spoiler', 500, 262, REACH]] },
    left: { mirror: 'right', swap: { 'door-right': 'door-left' } },
  },
};

const face = (x, y, gap = 56) => [
  eye(x - gap, y), eye(x + gap, y),
];
const snout = (x, y) => [
  part('muzzle', oval(x, y, 78, 56)),
  extra(`<path d="M${x - 24} ${y - 34}Q${x} ${y - 46} ${x + 24} ${y - 34}Q${x + 10} ${y - 8} ${x} ${y - 8}Q${x - 10} ${y - 8} ${x - 24} ${y - 34}Z" fill="${LINE}"/>`),
  line(`M${x} ${y - 8}L${x} ${y + 8}M${x - 32} ${y + 10}Q${x - 14} ${y + 30} ${x} ${y + 8}Q${x + 14} ${y + 30} ${x + 32} ${y + 10}`),
];
const ears = spots => part('ears', spots.map(([x, y]) => oval(x, y, 48)).join(''));
const legs = spots => part('legs', spots.map(([x, y]) => slab(x, y, 104, 726 - y, 44)).join(''));
const cub = (mane, head, more) => [
  part('tail', path('M176 500Q40 500 52 330L100 330Q96 440 196 440Z')),
  part('tuft', path('M76 356Q10 316 76 206Q142 316 76 356Z')),
  legs([[262, 560], [500, 560]]),
  part('body', oval(390, 500, 256, 158)),
  part('belly', oval(400, 590, 140, 52)),
  legs([[172, 556], [410, 566]]),
  part('mane', path(bumps(...mane, 212, 12, 52))), ...head, ...more,
];
const LION = {
  id: 'lion', name: 'Lion', hello: 'This is Lion! Paint all the way round.',
  parts: {
    head: 'the face', mane: 'the mane', body: 'the body', tail: 'the tail', legs: 'the legs', ears: 'the ears', muzzle: 'the nose', belly: 'the tummy', tuft: 'the tip of the tail',
  },
  simple: {
    head: { say: 'the face', paints: ['head', 'ears'], takes: ['muzzle'] },
    mane: { say: 'the mane', paints: ['mane'] },
    body: { say: 'the body', paints: ['body'], takes: ['belly'] },
    tail: { say: 'the tail', paints: ['tail', 'tuft'] },
    legs: { say: 'the legs', paints: ['legs'] },
  },
  wide: ['body'],
  views: {
    hero: {
      draw: cub([690, 330], [ears([[575, 190], [800, 186]]), part('head', oval(700, 340, 146, 138))], [...face(708, 306), ...snout(716, 396)]),
      pads: [['tail', 100, 350, REACH], ['tuft', 76, 285, 74], ['legs', 224, 680, REACH], ['legs', 552, 680, REACH]],
    },
    right: {
      draw: cub([690, 330], [ears([[660, 186]]), part('head', path('M610 340Q610 204 744 202Q846 206 868 306Q880 470 744 478Q610 472 610 340Z'))], [eye(786, 300), part('muzzle', oval(860, 388, 72, 54)),
        extra(`<ellipse cx="922" cy="362" rx="22" ry="18" fill="${LINE}"/>`), line('M850 410Q880 428 908 408')]),
      pads: [['tail', 100, 350, REACH], ['tuft', 76, 285, 74], ['legs', 224, 680, REACH], ['legs', 552, 680, REACH]],
    },
    front: {
      draw: [
        part('tail', path('M640 660Q800 660 792 500L840 500Q856 716 640 712Z')), part('tuft', path('M816 520Q750 480 816 370Q882 480 816 520Z')),
        part('body', oval(500, 570, 186, 140)), part('belly', oval(500, 600, 92, 80)), legs([[334, 590], [562, 590]]),
        part('mane', path(bumps(500, 326, 212, 12, 52))), ears([[384, 184], [616, 184]]), part('head', oval(500, 336, 150, 140)), ...face(500, 304), ...snout(500, 394),
      ],
      pads: [['tail', 810, 560, REACH], ['tuft', 816, 445, 74], ['legs', 386, 690, REACH], ['legs', 614, 690, REACH]],
    },
    back: {
      draw: [
        ears([[384, 156], [616, 156]]), part('mane', path(bumps(500, 322, 212, 12, 52))), line('M420 270Q450 310 430 350M500 250Q520 300 500 350M580 270Q560 310 584 350'),
        legs([[322, 590], [574, 590]]), part('body', oval(500, 570, 196, 142)),
        part('tail', path('M476 640Q470 560 600 556Q760 556 764 430L814 430Q810 606 620 606Q526 606 526 640Q500 668 476 640Z')), part('tuft', path('M790 456Q724 416 790 306Q856 416 790 456Z')),
      ],
      pads: [['tail', 780, 500, REACH], ['tuft', 790, 381, 74], ['legs', 374, 690, REACH], ['legs', 626, 690, REACH]],
    },
    left: { mirror: 'right', swap: {} },
  },
};

export const MODELS = { pip: PIP, lion: LION };

/** One drawing, with a mirrored side worked out from its twin. */
export function view(model, name) {
  const v = model.views[name];
  if (!v.mirror) return { ...v, flip: false };
  const twin = model.views[v.mirror], id = p => v.swap[p] ?? p;
  return { flip: true, draw: twin.draw.map(d => (d.id ? { ...d, id: id(d.id) } : d)), pads: twin.pads.map(([p, x, ...rest]) => [id(p), BOX.x * 2 + BOX.w - x, ...rest]) };
}

/** What a tap on a part paints, and what to call it. The youngest paint bigger pieces. */
export function share(model, id, little) {
  if (!little) return { say: model.parts[id], paints: [id] };
  return Object.values(model.simple).find(s => s.paints.includes(id) || s.takes?.includes(id));
}

/** A small part can be reached from just outside it, as long as nothing else small is there. */
export function reach({ pads }, x, y) {
  let found = null, near = 1;
  for (const [id, px, py, r] of pads) {
    const far = Math.hypot(x - px, y - py) / r;
    if (far < near) { near = far; found = id; }
  }
  return found;
}

/** The drawing as markup. Colours are checked before they get here. */
export function picture(model, name, paint, label) {
  const { draw, flip } = view(model, name);
  const body = draw.map(d => (d.id
    ? `<g class="part" data-part="${d.id}" fill="${paint[d.id] ?? bare(d.id)}" ${INK}${label ? ` tabindex="0" role="button" aria-label="Paint ${label(d.id)}"` : ''}>${d.body}</g>`
    : `<g class="still">${d.body}</g>`)).join('');
  const turn = flip ? ` transform="translate(${BOX.x * 2 + BOX.w} 0) scale(-1 1)"` : '';
  return `<svg viewBox="${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}"${label ? '' : ' aria-hidden="true"'}><g${turn}>${body}</g></svg>`;
}
