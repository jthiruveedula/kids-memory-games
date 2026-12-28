// The start screen's scene: one big colouring page that colours itself in, and that a finger can recolour.
import { draw } from '../../js/engine/dom.js';

const PAINTS = ['red', 'amber', 'sun', 'leaf', 'sea', 'sky', 'plum', 'pink'];

// A shape is there twice: the plain page underneath, and the paint that arrives on top of it.
const spot = (colour, shape) => `<g class="spot">${shape.replace('/>', ' class="bare"/>')}${shape.replace('/>', ` class="paint f-${colour}" data-paint="${colour}"/>`)}</g>`;
const path = (colour, d) => spot(colour, `<path d="${d}"/>`);
const dot = (colour, x, y, r) => spot(colour, `<circle cx="${x}" cy="${y}" r="${r}"/>`);

const band = (colour, r, w = 44) => path(colour, `M${600 - r} 640A${r} ${r} 0 0 1 ${600 + r} 640H${600 + r - w}A${r - w} ${r - w} 0 0 0 ${600 - r + w} 640Z`);
const cloud = (x, y, s) => path('foam', `M${x} ${y}q${-34 * s} ${-4 * s} ${-28 * s} ${-34 * s}q${6 * s} ${-28 * s} ${38 * s} ${-22 * s}q${16 * s} ${-44 * s} ${60 * s} ${-30 * s}q${28 * s} ${8 * s} ${28 * s} ${32 * s}q${44 * s} ${-6 * s} ${42 * s} ${28 * s}q${-2 * s} ${26 * s} ${-34 * s} ${26 * s}Z`);
const tree = (x, y, colour) => `${path('wood', `M${x - 11} ${y}v-74h22v74Z`)}${dot(colour, x, y - 108, 52)}`;
const balloon = (x, y, a, b) => `${path('wood', `M${x - 22} ${y + 108}h44l-5 34h-34Z`)}<path class="line" d="M${x - 40} ${y + 56}L${x - 20} ${y + 108}M${x + 40} ${y + 56}L${x + 20} ${y + 108}"/>${dot(a, x, y, 72)}${path(b, `M${x} ${y - 72}C${x - 44} ${y - 40} ${x - 44} ${y + 40} ${x} ${y + 72}C${x + 44} ${y + 40} ${x + 44} ${y - 40} ${x} ${y - 72}Z`)}`;
const bloom = (x, y, colour) => `<path class="line" d="M${x} ${y}v52"/>${[0, 1, 2, 3, 4].map(i => { const t = i * 1.2566 - 1.57; return dot(colour, Math.round(x + 17 * Math.cos(t)), Math.round(y + 17 * Math.sin(t)), 13); }).join('')}${dot('sun', x, y, 11)}`;

// The crayons stand along the bottom, like a fence, each one its own colour.
const crayon = (x, top, colour) => `${path(colour, `M${x + 8} ${top + 54}L${x + 26} ${top + 8}q9 -12 18 0L${x + 62} ${top + 54}Z`)}${path(colour, `M${x} ${top + 52}h70V920h-70Z`)}<path class="line" d="M${x} ${top + 78}h70M${x} ${top + 92}h70"/>`;

const markup = () => `<svg viewBox="0 0 1200 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
${[['red', 560], ['amber', 516], ['sun', 472], ['leaf', 428], ['sky', 384], ['plum', 340]].map(([c, r]) => band(c, r)).join('')}
${dot('sun', 1050, 130, 62)}${cloud(70, 200, 1.1)}${cloud(930, 330, .9)}${cloud(520, 92, .8)}
${balloon(150, 330, 'red', 'sun')}
${path('sea', 'M-20 640Q180 470 430 600T860 560T1220 600V920H-20Z')}
${tree(250, 610, 'leaf')}${tree(1010, 600, 'amber')}${tree(1100, 620, 'moss')}
${path('leaf', 'M-20 720Q250 600 560 700T1220 660V920H-20Z')}
${bloom(70, 700, 'pink')}${bloom(410, 715, 'red')}${bloom(790, 720, 'plum')}${bloom(1130, 700, 'pink')}
${Array.from({ length: 16 }, (_, i) => crayon(i * 76 - 6, 802 + [0, 26, 8, 36, 14][i % 5], PAINTS[i * 3 % PAINTS.length])).join('')}
</svg>`;

/** The page behind the start screen. A touch on any part gives it the next colour. */
export function scene(app, scope) {
  const el = draw(markup(), 'studio-scene');
  el.querySelectorAll('.paint').forEach((p, i, all) => p.style.setProperty('--turn', (i / all.length).toFixed(3)));
  scope.on(el, 'click', e => {
    const paint = e.target.closest('.spot')?.querySelector('.paint');
    if (!paint) return;
    const next = PAINTS[(PAINTS.indexOf(paint.dataset.paint) + 1) % PAINTS.length];
    paint.classList.replace(`f-${paint.dataset.paint}`, `f-${next}`);
    paint.dataset.paint = next;
    app.audio.note(PAINTS.indexOf(next) % 5, .3);
  });
  return el;
}
