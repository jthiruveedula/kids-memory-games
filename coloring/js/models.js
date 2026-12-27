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
/** A shiny round eye with a pale rim, so it still shows on a dark coat. */
const eye = (x, y, r = 25) => extra(`<ellipse cx="${x}" cy="${y}" rx="${r + 6}" ry="${r + 10}" fill="${PRIMER}"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r + 4}" fill="${LINE}"/><circle cx="${x + 8}" cy="${y - 11}" r="8" fill="${PRIMER}"/>`);
/** A big car eye. `to` is how far the pupil looks to the right. */
const lamp = (x, y, r, to = 0) => extra(`<circle cx="${x}" cy="${y}" r="${r}" fill="${PRIMER}" ${INK} stroke-width="6"/><circle cx="${x + to}" cy="${y}" r="${at(r * .56)}" fill="${LINE}"/><circle cx="${x + to + 5}" cy="${y - 7}" r="6" fill="${PRIMER}"/>`);
const arch = (x, y, r) => extra(`<path d="M${x - r} ${y}A${r} ${r} 0 0 1 ${x + r} ${y}Z" fill="${LINE}" opacity=".16"/>`);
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
  part('spoiler', path('M150 400L142 318Q60 322 30 236Q130 190 226 232Q290 262 300 312Q250 330 196 322L212 400Z')), line('M78 256Q170 260 246 298M150 262L166 238M190 274L214 250'),
  part('cabin', path('M205 382Q225 140 380 130L560 130Q690 140 748 382Z')),
  part('windows', path('M274 352Q288 200 384 190L445 190L445 352ZM495 190L550 190Q640 205 674 352L495 352Z')), lamp(582, 290, 42, 12),
  part('body', path('M112 616Q66 616 66 572L68 462Q74 376 160 372L748 372Q926 380 934 496L934 572Q934 616 890 616Z')),
  part(side, path('M400 382L650 382Q664 382 664 396L664 606L386 606L386 396Q386 382 400 382Z')), line('M412 424L462 424'),
  dots([[540, 425], [615, 450], [470, 505], [560, 515], [620, 565], [425, 565], [520, 580]]),
  part('bumpers', path('M52 558Q52 534 78 534L150 534L138 598L78 598Q52 598 52 574ZM948 558Q948 534 922 534L856 534L880 598L922 598Q948 598 948 574Z')),
  ...flower(878, 452, 46), arch(240, 616, 94), arch(780, 616, 94),
  part('wheels-back', oval(240, 624, 78)), heart(240, 624, 34),
  part('wheels-front', oval(780, 624, 78)), star(780, 624, 44),
];
const pipEnd = (wheels, more, leafFirst) => {
  const y = leafFirst ? 268 : 340;
  const leaf = [
    part('spoiler', path(`M170 ${y - 26}Q330 ${y - 72} 500 ${y - 44}Q670 ${y - 72} 830 ${y - 26}Q720 ${y + 56} 500 ${y + 50}Q280 ${y + 56} 170 ${y - 26}Z`)),
    line(`M240 ${y - 12}Q500 ${y + 24} 760 ${y - 12}M360 ${y + 2}L336 ${y - 28}M640 ${y + 2}L664 ${y - 28}`),
  ];
  return [
    part(wheels, slab(246, 570, 116, 130, 36) + slab(638, 570, 116, 130, 36)),
    ...(leafFirst ? leaf : []),
    part('cabin', path('M280 385Q296 140 400 130L600 130Q704 140 720 385Z')),
    part('windows', path('M344 356Q354 200 420 190L580 190Q646 200 656 356Z')),
    part('body', path('M272 620Q222 620 222 570L224 460Q230 376 316 372L684 372Q770 376 776 460L778 570Q778 620 728 620Z')),
    part('bumpers', slab(232, 552, 536, 62, 31)),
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
        part('spoiler', path('M128 400L122 312Q48 312 26 230Q122 184 212 226Q270 254 282 306Q232 324 176 316L190 400Z')), line('M70 250Q156 254 230 292M138 256L154 232M176 268L200 244'),
        part('cabin', path('M185 378Q205 150 330 136L560 124Q690 124 735 160Q805 240 835 362L620 382Z')),
        part('windows', path('M245 352Q260 205 345 194L530 186Q570 260 592 352ZM605 184L700 178Q755 250 788 338L655 352Q635 262 605 184Z')),
        lamp(664, 284, 33, 8), lamp(736, 276, 33, 8),
        part('body', path('M112 622Q74 618 72 580L68 450Q72 380 150 374L620 374L860 358Q936 364 940 440L942 550Q940 590 900 598L650 640Q630 642 600 640Z')),
        shade('M640 374L860 358Q936 364 940 440L942 550Q940 590 900 598L650 640Z'), line('M640 376L648 638'), arch(176, 624, 82),
        part('door-right', path('M294 384L486 384Q502 384 502 400L502 622L278 614L278 400Q278 384 294 384Z')),
        dots([[325, 440], [405, 425], [465, 455], [345, 525], [430, 520], [320, 588], [400, 590]]),
        part('bumpers', path('M50 562Q50 536 76 536L116 536L108 600L76 600Q50 600 50 576Z') + path('M682 566L915 532Q952 530 952 560Q952 586 920 594L690 632Q660 634 660 602Q660 572 682 566Z')),
        ...flower(715, 474, 52), ...flower(880, 448, 46), line('M770 508Q804 534 836 498'),
        part('wheels-back', oval(176, 628, 66, 76)), heart(176, 628, 32),
        part('wheels-front', oval(585, 646, 66, 76)), star(585, 646, 42),
      ],
      pads: [['wheels-back', 176, 620, REACH], ['wheels-front', 585, 620, REACH], ['spoiler', 144, 220, REACH], ['headlights', 715, 474, 66], ['headlights', 880, 448, 62]],
    },
    right: { draw: pipSide('door-right'), pads: [['wheels-back', 240, 620, REACH], ['wheels-front', 780, 620, REACH], ['spoiler', 144, 220, REACH], ['headlights', 880, 455, 62]] },
    front: {
      draw: pipEnd('wheels-front', [...flower(325, 462, 58), ...flower(675, 462, 58), line('M436 470Q500 534 564 470'), lamp(446, 284, 44), lamp(554, 284, 44)], true),
      pads: [['wheels-front', 302, 650, REACH], ['wheels-front', 698, 650, REACH], ['headlights', 325, 462, 74], ['headlights', 675, 462, 74]],
    },
    back: { draw: pipEnd('wheels-back', [heart(500, 478, 40)], false), pads: [['wheels-back', 302, 650, REACH], ['wheels-back', 698, 650, REACH], ['spoiler', 500, 340, REACH]] },
    left: { mirror: 'right', swap: { 'door-right': 'door-left' } },
  },
};

const face = (x, y, gap = 62) => [eye(x - gap, y), eye(x + gap, y)];
const snout = (x, y) => [
  part('muzzle', path(`M${x} ${y - 46}Q${x + 88} ${y - 54} ${x + 90} ${y + 8}Q${x + 84} ${y + 62} ${x} ${y + 56}Q${x - 84} ${y + 62} ${x - 90} ${y + 8}Q${x - 88} ${y - 54} ${x} ${y - 46}Z`)),
  extra(`<path d="M${x - 32} ${y - 38}Q${x} ${y - 54} ${x + 32} ${y - 38}Q${x + 14} ${y - 4} ${x} ${y - 4}Q${x - 14} ${y - 4} ${x - 32} ${y - 38}Z" fill="${LINE}"/>`),
  line(`M${x} ${y - 6}L${x} ${y + 12}M${x - 38} ${y + 12}Q${x - 18} ${y + 38} ${x} ${y + 12}Q${x + 18} ${y + 38} ${x + 38} ${y + 12}`),
];
const ears = spots => part('ears', spots.map(([x, y]) => oval(x, y, 50)).join(''));
const legs = (...shapes) => part('legs', shapes.map(path).join(''));
/** A leg that starts broad at the hip, narrows at the ankle and ends in a paw pointing right. */
const leg = (x, y, w, end) => `M${x} ${y + 60}Q${x} ${y} ${x + w / 2} ${y}Q${x + w} ${y} ${x + w} ${y + 60}Q${x + w - 4} ${end - 90} ${x + w - 14} ${end - 58}Q${x + w + 22} ${end - 50} ${x + w + 18} ${end - 18}Q${x + w + 14} ${end} ${x + w - 14} ${end}L${x + 34} ${end}Q${x + 8} ${end} ${x + 10} ${end - 30}Q${x + 14} ${end - 90} ${x} ${y + 60}Z`;
const toes = (x, y) => line(`M${x} ${y}L${x} ${y - 20}M${x + 28} ${y}L${x + 28} ${y - 20}`);
const cub = (mane, head, more) => [
  part('tail', path('M236 536Q44 530 62 320L114 324Q112 432 250 432Z')),
  part('tuft', path('M88 352Q18 326 34 264Q46 214 104 176Q110 220 136 252Q170 324 88 352Z')),
  legs(leg(308, 520, 92, 706), leg(592, 520, 92, 706)),
  part('body', path('M170 560Q150 400 320 384Q470 374 640 420L660 580Q640 640 540 640Q400 660 260 640Q176 630 170 560Z')),
  part('belly', path('M300 645Q330 574 410 574Q490 574 520 642Q400 656 300 645Z')),
  legs(leg(158, 450, 168, 726), leg(494, 500, 112, 726)), toes(292, 720), toes(574, 720),
  part('mane', path(bumps(...mane, 204, 11, 78))), ...head, ...more,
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
      draw: cub([690, 330], [ears([[578, 186], [812, 186]]), part('head', path('M700 194Q828 194 846 318Q864 470 704 478Q544 470 556 318Q572 194 700 194Z'))], [...face(706, 304), ...snout(708, 400)]),
      pads: [['tail', 100, 400, REACH], ['tuft', 86, 268, 74], ['legs', 240, 650, REACH], ['legs', 556, 650, REACH]],
    },
    right: {
      draw: cub([690, 330], [ears([[660, 186]]), part('head', path('M610 340Q610 204 744 202Q846 206 868 306Q880 470 744 478Q610 472 610 340Z'))], [eye(780, 292), part('muzzle', oval(860, 388, 72, 54)),
        extra(`<ellipse cx="922" cy="362" rx="22" ry="18" fill="${LINE}"/>`), line('M850 410Q880 428 908 408')]),
      pads: [['tail', 100, 400, REACH], ['tuft', 86, 268, 74], ['legs', 240, 650, REACH], ['legs', 556, 650, REACH]],
    },
    front: {
      draw: [
        part('tail', path('M600 716Q850 730 836 500L786 500Q790 640 600 640Z')), part('tuft', path('M812 528Q738 500 756 440Q768 392 822 354Q832 398 856 430Q890 500 812 528Z')),
        part('body', path('M500 440Q620 440 660 560Q700 700 620 712Q500 726 380 712Q300 700 340 560Q380 440 500 440Z')), part('belly', oval(500, 624, 84, 78)),
        legs('M352 560Q360 520 400 524Q440 530 436 600L436 680Q440 726 396 726L330 726Q286 724 292 684Q300 652 340 652Q344 600 352 560Z', 'M648 560Q640 520 600 524Q560 530 564 600L564 680Q560 726 604 726L670 726Q714 724 708 684Q700 652 660 652Q656 600 648 560Z'), toes(334, 720), toes(638, 720),
        part('mane', path(bumps(500, 326, 204, 11, 78))), ears([[380, 184], [620, 184]]), part('head', path('M500 192Q630 192 648 318Q666 472 500 478Q334 472 352 318Q370 192 500 192Z')), ...face(500, 304), ...snout(500, 400),
      ],
      pads: [['tail', 806, 580, REACH], ['tuft', 812, 445, 74], ['legs', 384, 680, REACH], ['legs', 616, 680, REACH]],
    },
    back: {
      draw: [
        ears([[380, 146], [620, 146]]),
        legs('M300 726Q264 724 268 690Q276 650 330 654L440 660L440 726Z', 'M700 726Q736 724 732 690Q724 650 670 654L560 660L560 726Z'),
        part('body', path('M500 420Q640 430 684 560Q720 690 640 704Q500 722 360 704Q280 690 316 560Q360 430 500 420Z')), line('M376 640Q372 586 414 560'),
        part('mane', path(bumps(500, 322, 204, 11, 78))), line('M410 270Q440 320 416 376M500 250Q522 316 500 384M590 270Q560 320 584 376'),
        part('tail', path('M474 660Q470 588 600 588Q766 590 766 440L818 440Q820 644 616 644Q530 644 526 662Q500 690 474 660Z')), part('tuft', path('M792 466Q718 438 736 378Q748 330 802 292Q812 336 836 368Q870 438 792 466Z')),
      ],
      pads: [['tail', 770, 530, REACH], ['tuft', 792, 384, 74], ['legs', 330, 690, REACH], ['legs', 670, 690, REACH]],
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
