// The child's own creature as a page to colour. Its looks are spelled out in the page's id, so a
// painted page keeps its shape when the creature changes later, and nothing else needs to be kept.
// The drawing is the one My Creature shows, read piece by piece and drawn again as clean outlines.
import { PARTS, COLOURS, cleanCreature, creatureArt, creatureKey } from '../../js/creature.js';
import { INK, TAU, W, WHITE, glint, hill, hue, layer, shape, tint } from './pen.js';

const A = 'abcdefghijklmnopqrstuvwxyz';
const FIELDS = [...Object.keys(PARTS), 'colour', 'accent'];
// The colours of css/tokens.css as a canvas and the coloured example read them.
export const PAINT = { red: '#ea3d35', sun: '#ffc82f', leaf: '#4aae57', sea: '#007f98', plum: '#913f82', pink: '#fd9eb2', foam: '#edfafb' };

/** The id of the page that shows this creature. `young` gives the thicker lines. */
export const petId = (creature, young) => `made-pet${creatureKey(creature).split('.').map(n => A[n]).join('')}-${young ? 'a' : 'b'}-1`;

function read(letters) {
  if (letters.length !== FIELDS.length) return null;
  const values = [...letters].map(l => A.indexOf(l));
  const creature = cleanCreature(Object.fromEntries(FIELDS.map((k, i) => [k, values[i]])));
  // Only the spelling petId writes is a page.
  return creatureKey(creature) === values.join('.') ? creature : null;
}

/** The kind of drawn page behind a `pet...` name, or null. */
export function petKind(name) {
  const creature = name.startsWith('pet') ? read(name.slice(3)) : null;
  if (!creature) return null;
  return {
    id: name, title: 'My Creature', say: 'Your creature!', set: 'pet',
    moves: PARTS.wings[creature.wings] !== 'none' ? 'fly' : PARTS.legs[creature.legs] !== 'none' ? 'hop' : 'sway',
    draw: g => draw(g, creature),
  };
}

const attr = (text, name) => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(text)?.[1];

/** The creature's drawing as a flat list of outlines. Shading that only tints what is under it is left out. */
export function pieces(creature) {
  const list = [];
  for (const [, closing, tag, text] of creatureArt(creature, { stage: 2, page: true }).matchAll(/<(\/?)(g|path|circle|ellipse)\b([^>]*?)\/?>/g)) {
    if (tag === 'g') { list.push(closing ? { end: true } : { group: attr(text, 'transform') ?? '' }); continue; }
    const classes = (attr(text, 'class') ?? '').split(' ');
    const fill = classes.find(c => c.startsWith('f-'))?.slice(2), stroke = classes.find(c => c.startsWith('s-'))?.slice(2);
    if (attr(text, 'fill-opacity') || (attr(text, 'fill') === 'none' && stroke === 'foam')) continue;
    const num = name => Number(attr(text, name) ?? 0);
    const piece = tag === 'path' ? { d: attr(text, 'd') } : { x: num('cx'), y: num('cy'), rx: num(tag === 'circle' ? 'r' : 'rx'), ry: num(tag === 'circle' ? 'r' : 'ry') };
    const open = attr(text, 'fill') === 'none';
    list.push({ ...piece, turn: attr(text, 'transform') ?? '', fill: open ? null : fill, line: open ? stroke : null, width: num('stroke-width') });
  }
  return merge(list);
}

// A fluffy tail is drawn as ink circles with smaller coloured ones on top. As a page it is one
// shape: each ink circle becomes a rim the size of its partner, and the coloured ones cover its inside.
function merge(list) {
  list.forEach((under, i) => {
    if (under.d || under.fill !== 'ink') return;
    const top = list.slice(i + 1).find(p => !p.d && p.x === under.x && p.y === under.y && p.rx < under.rx && p.fill !== 'ink');
    if (top) { under.rim = top.rx; top.bare = true; }
  });
  list.forEach((p, i) => { if (!p.d && !p.width && list[i - 1]?.bare && list[i - 1].fill === p.fill) p.bare = true; });
  return list;
}

// "translate(x y)" and "rotate(degrees x y)", the only two the drawing uses.
function move(g, transform) {
  for (const [, how, args] of transform.matchAll(/(translate|rotate)\(([^)]*)\)/g)) {
    const [a, b = 0, c = 0] = args.trim().split(/[\s,]+/).map(Number);
    if (how === 'translate') g.translate(a, b);
    else { g.translate(b, c); g.rotate(a * TAU / 360); g.translate(-b, -c); }
  }
}

const SCALE = 9;
function draw(g, creature) {
  const thick = g.lineWidth;
  g.save();
  tint(PAINT.sun, () => shape(g, p => p.arc(W - 125, 130, 75, 0, TAU)));
  hill(g, 800, 30);
  layer(g, 'body');
  g.translate(W / 2 - 52 * SCALE, 45 - 6 * SCALE);
  g.scale(SCALE, SCALE);
  const lw = thick / SCALE, list = pieces(creature);
  list.forEach((piece, i) => {
    if (piece.end) return g.restore();
    if (piece.group !== undefined) { g.save(); return move(g, piece.group); }
    g.save();
    move(g, piece.turn);
    const path = piece.d ? new Path2D(piece.d) : null;
    const trace = () => { if (!path) { g.beginPath(); g.ellipse(piece.x, piece.y, piece.rx, piece.ry, 0, 0, TAU); } };
    const fill = () => (path ? g.fill(path) : g.fill());
    const stroke = () => (path ? g.stroke(path) : g.stroke());
    g.strokeStyle = INK;
    if (piece.line) {
      // A wide ink line with a coloured one along it is a tube: an outline with room to paint inside.
      const inside = list[i + 1]?.d === piece.d && list[i + 1].line !== 'ink' ? list[i + 1].width : 0;
      if (piece.line === 'ink') {
        g.lineWidth = inside ? inside + 2 * lw : lw;
        stroke();
      } else tint(PAINT[piece.line], () => { g.lineWidth = piece.width; g.strokeStyle = hue(WHITE); stroke(); });
    } else if (piece.rim) {
      g.beginPath();
      g.ellipse(piece.x, piece.y, piece.rim, piece.rim, 0, 0, TAU);
      g.lineWidth = 2 * lw;
      g.stroke();
    } else if (piece.fill === 'ink') {
      trace(); g.fillStyle = INK; fill();
    } else if (piece.fill === 'foam' && piece.rx < 4) {
      glint(g, piece.x, piece.y, piece.rx);
    } else if (piece.fill) {
      tint(PAINT[piece.fill], () => { trace(); g.lineWidth = lw; g.fillStyle = hue(WHITE); fill(); if (!piece.bare) stroke(); });
    }
    g.restore();
  });
  layer(g);
  g.restore();
}
