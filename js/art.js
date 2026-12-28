// Flat cut-paper drawings, 100x100. Pure strings: importable in Node.
// Colours come only from the f-*/s-* classes in css/art.css.
const P = (c, d) => `<path class="f-${c}" d="${d}"/>`;
const C = (c, x, y, r) => `<circle class="f-${c}" cx="${x}" cy="${y}" r="${r}"/>`;
const E = (c, x, y, rx, ry, a = 0) => `<ellipse class="f-${c}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${a ? ` transform="rotate(${a} ${x} ${y})"` : ''}/>`;
const R = (c, x, y, w, h, r = 0) => `<rect class="f-${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const L = (c, d, w = 5) => `<path class="s-${c}" d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
// translucent navy laid over a colour gives its shade side
const shade = d => `<path class="f-navy" fill-opacity="0.28" d="${d}"/>`;
const G = (t, s) => `<g transform="${t}">${s}</g>`;

const eye = (x, y, r = 3.6) => C('ink', x, y, r) + C('foam', x + r * 0.3, y - r * 0.35, r * 0.34);
const smile = (x, y, w = 5, c = 'ink') => L(c, `M${x - w} ${y}q${w} ${w * 0.9} ${w * 2} 0`, 2.6);
const cheek = (x, y, r = 4, c = 'pink') => E(c, x, y, r, r * 0.68);
// two eyes, two cheeks, one smile
const face = (x, y, gap, ck = 'pink') =>
  eye(x - gap, y) + eye(x + gap, y) + cheek(x - gap - 4.5, y + 7.5, 4, ck) + cheek(x + gap + 4.5, y + 7.5, 4, ck) + smile(x, y + 6, 4);

const star = (c, cx, cy, ro, ri, w) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? ri : ro;
    return `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
  }).join('L');
  return `<path class="f-${c} s-${c}" d="M${pts}Z" stroke-width="${w}" stroke-linejoin="round"/>`;
};

function frog({ body, shade, belly, sx = 1, sy = 1, cheekC = 'pink', marks = '' }) {
  const s =
    E(shade, 20, 79, 15, 11, -22) + E(shade, 80, 79, 15, 11, 22) +
    E(body, 50, 62, 33, 26) + C(body, 32, 34, 15) + C(body, 68, 34, 15) +
    E(belly, 50, 73, 19, 13) + marks +
    C('foam', 32, 33, 9.5) + C('foam', 68, 33, 9.5) + eye(33, 34, 5) + eye(67, 34, 5) +
    L('ink', 'M35 56q15 11 30 0', 3) + cheek(26, 55, 5, cheekC) + cheek(74, 55, 5, cheekC) +
    E(shade, 34, 88, 11, 5) + E(shade, 66, 88, 11, 5);
  return sx === 1 && sy === 1 ? s : G(`translate(50 93) scale(${sx} ${sy}) translate(-50 -93)`, s);
}

const DRAW = {
  sun: () =>
    Array.from({ length: 8 }, (_, i) => G(`rotate(${i * 45} 50 50)`, P('amber', 'M42 22L50 3L58 22Z'))).join('') +
    C('amber', 50, 50, 29) + C('sun', 47, 47, 26) + face(48, 45, 9, 'amber'),

  hat: () =>
    E('amber', 50, 72, 46, 15) + E('sun', 50, 68, 43, 12) +
    P('sun', 'M23 68C23 34 32 22 50 22S77 34 77 68Q50 77 23 68Z') +
    P('amber', 'M58 23C72 28 77 44 77 68Q70 70 62 71C65 50 64 34 58 23Z') +
    P('red', 'M23.5 54Q50 63 76.500 54L77 68Q50 77 23 68Z') +
    C('red', 75, 63, 8) + P('red', 'M76 65L92 80L80 82ZM74 67L72 86L64 80Z'),

  cat: () =>
    P('amber', 'M16 52L17 9Q19 6 23 9L48 30ZM84 52L83 9Q81 6 77 9L52 30Z') +
    P('pink', 'M22 36L23 18L37 31ZM78 36L77 18L63 31Z') +
    E('amber', 50, 57, 37, 33) + P('wood', 'M44 25h12l-6 15ZM13 54l13 3l-12 5ZM87 54l-13 3l12 5Z') +
    E('foam', 50, 72, 21, 15) + eye(35, 54, 4.6) + eye(65, 54, 4.6) + P('red', 'M44 64h12l-6 7Z') +
    L('ink', 'M50 71q-4 7 -10 3M50 71q4 7 10 3', 2.6) + L('wood', 'M27 69L8 66M28 75L11 80M73 69L92 66M72 75L89 80', 2.4),

  bus: () =>
    R('sun', 6, 20, 88, 56, 14) + R('amber', 6, 56, 88, 20, 8) + R('red', 6, 54, 88, 7) +
    R('sky', 14, 29, 18, 20, 4) + R('sky', 37, 29, 18, 20, 4) + R('sky', 60, 29, 28, 20, 4) +
    C('navy', 27, 77, 12) + C('navy', 73, 77, 12) + C('foam', 27, 77, 4.5) + C('foam', 73, 77, 4.5) +
    C('foam', 89, 67, 4),

  crayon: () =>
    P('sun', 'M62 10L90 38L38 90L10 62Z') + P('amber', 'M76 24L90 38L38 90L24 76Z') + P('foam', 'M50 22L78 50L70 58L42 30Z') +
    P('sand', 'M10 62L38 90L8 92Z') + P('ink', 'M9 77L23 91L8 92Z'),

  car: () =>
    P('red', 'M20 50L31 28Q33 24 38 24H63Q68 24 71 28L82 48Q95 50 95 60V72Q95 76 91 76H9Q5 76 5 72V58Q5 51 12 50Z') +
    P('sky', 'M29 48L37 32H49V48ZM54 32H63L73 48H54Z') + P('foam', 'M5 61H95V66H5Z') +
    C('navy', 27, 76, 13) + C('navy', 73, 76, 13) + C('foam', 27, 76, 5) + C('foam', 73, 76, 5) + C('sun', 90, 56, 4),

  cup: () =>
    L('red', 'M68 47h8a14 14 0 0 1 0 28h-10', 9) +
    P('red', 'M15 37H71V69Q71 91 43 91T15 69Z') + P('plum', 'M55 37H71V69Q71 87 52 90Q58 80 55 37Z') +
    E('foam', 43, 37, 28, 8) + E('wood', 43, 38, 22, 5) +
    L('stone', 'M32 25q-7 -7 0 -14M50 25q-7 -7 0 -14', 5) +
    C('foam', 30, 66, 4) + C('foam', 44, 72, 4) + C('foam', 46, 56, 4),

  key: () => G('rotate(-35 50 50)',
    L('amber', 'M45 50H88M74 52V68M87 52V68', 12) + L('sun', 'M45 47H88', 5) +
    `<circle class="s-amber" cx="29" cy="50" r="17" fill="none" stroke-width="15"/>` +
    L('sun', 'M13.500 44A17 17 0 0 1 38 35.500', 6)),

  egg: () =>
    P('foam', 'M50 5C68 5 78 33 78 48C78 66 66 74 50 74S22 66 22 48C22 33 32 5 50 5Z') +
    P('sand', 'M50 5C68 5 78 33 78 48C78 66 66 74 50 74C65 61 70 30 50 5Z') +
    C('wood', 40, 30, 3) + C('wood', 56, 44, 4) + C('wood', 37, 48, 2.5) +
    P('sea', 'M17 58Q50 70 83 58Q80 80 58 83L63 90Q66 95 58 95H42Q34 95 37 90L42 83Q20 80 17 58Z') +
    shade('M83 58Q80 80 58 83L63 90Q66 95 58 95H52V83Q70 78 70 62Z') + L('sky', 'M26 68Q50 77 74 68', 4),

  fish: () =>
    P('red', 'M68 50L95 24Q89 50 95 76Z') + P('red', 'M36 30Q50 6 64 28Z') +
    E('amber', 43, 52, 37, 28) + P('red', 'M7 56Q18 80 45 80Q70 79 78 58Q45 70 7 56Z') +
    L('sun', 'M50 35q11 16 0 32M63 40q8 11 0 23', 5) + eye(24, 45, 5) + cheek(28, 57, 5) + smile(14, 56, 4),

  shapes: () => P('sea', 'M50 6L80 50H20Z') + R('amber', 7, 53, 40, 40, 4) + C('red', 73, 73, 21) +
    C('ink', 20, 70, 3) + C('ink', 34, 70, 3) + smile(27, 78, 5),

  star: () => star('amber', 50, 53, 43, 21, 10) + star('sun', 48, 51, 34, 17, 7) + face(49, 49, 7, 'amber'),

  tree: () =>
    P('wood', 'M42 93L45 56H55L58 93Z') + L('wood', 'M50 70L64 54', 5) +
    C('moss', 66, 45, 24) + C('leaf', 36, 46, 27) + C('leaf', 52, 28, 24) +
    C('red', 32, 40, 4.5) + C('red', 56, 24, 4.5) + C('red', 58, 52, 4.5) + E('moss', 50, 93, 24, 4),

  moon: () =>
    P('sun', 'M62 7C36 7 14 25 14 51S37 94 62 94Q78 94 89 85C60 87 45 70 45 49S59 13 80 14Q72 7 62 7Z') +
    P('amber', 'M14 51C14 76 37 94 62 94Q78 94 89 85C55 94 20 80 14 51Z') +
    L('ink', 'M24 47q5 5 10 0', 3) + cheek(27, 60, 5, 'amber') + smile(39, 67, 4),

  boat: () =>
    L('wood', 'M50 8V68', 5) + P('red', 'M54 12Q84 34 88 60H54Z') + P('amber', 'M46 20Q22 38 14 60H46Z') +
    P('wood', 'M7 66H93Q84 88 66 88H32Q16 88 7 66Z') + P('sand', 'M7 66H93L90 73H10Z') +
    L('sea', 'M8 92q10 -7 21 0t21 0t21 0t21 0', 5),

  frog: () => frog({ body: 'leaf', shade: 'moss', belly: 'sand' }),

  leaf: () =>
    L('wood', 'M26 76L10 92', 7) + P('leaf', 'M18 82C6 40 40 10 91 9C92 60 62 94 18 82Z') +
    P('moss', 'M18 82C62 94 92 60 91 9C70 40 48 62 18 82Z') +
    L('sand', 'M22 78Q52 54 78 22M40 62L36 40M55 47L76 49', 3.5),

  kite: () =>
    L('wood', 'M46 66C40 80 62 78 58 94', 3) +
    P('red', 'M46 5L18 36H46Z') + P('sun', 'M46 5L76 36H46Z') + P('sea', 'M18 36L46 70V36Z') + P('leaf', 'M46 70L76 36H46Z') +
    L('wood', 'M46 7V68M20 36H74', 2.5) +
    P('plum', 'M45 77l-11 -5v11ZM45 77l11 -5v11Z') + P('red', 'M61 88l-10 -6v11ZM61 88l11 -4l-2 11Z'),

  bell: () =>
    `<circle class="s-wood" cx="50" cy="15" r="8" fill="none" stroke-width="6"/>` +
    C('wood', 50, 84, 10) +
    P('sun', 'M50 20C31 20 27 37 26 52C25 65 18 70 11 75H89C82 70 75 65 74 52C73 37 69 20 50 20Z') +
    P('amber', 'M50 20C69 20 73 37 74 52C75 65 82 70 89 75H64C66 50 64 30 50 20Z') +
    R('amber', 8, 70, 84, 10, 5) + L('foam', 'M37 37q-4 8 -3 19', 5),

  crab: () =>
    L('red', 'M26 68L10 74L8 85M30 76L20 86L21 93M74 68L90 74L92 85M70 76L80 86L79 93M28 56L18 42M72 56L82 42', 6) +
    P('red', 'M20 46C2 44 2 18 18 10L18 27L28 14C39 26 33 44 20 46ZM80 46C98 44 98 18 82 10L82 27L72 14C61 26 67 44 80 46Z') +
    L('red', 'M41 52L39 38M59 52L61 38', 5) + E('red', 50, 66, 31, 22) +
    C('foam', 39, 36, 8) + C('foam', 61, 36, 8) + eye(40, 37, 4.4) + eye(60, 37, 4.4) +
    cheek(33, 66, 5) + cheek(67, 66, 5) + smile(50, 66, 8),

  duck: () =>
    P('sun', 'M22 60Q14 56 8 42Q24 50 36 50H70V60Z') +
    P('sun', 'M16 60Q18 88 52 88Q90 88 90 62Q90 46 70 48Z') + C('sun', 66, 33, 22) +
    P('amber', 'M28 61Q48 52 66 64Q56 82 36 73Z') + P('red', 'M84 33Q100 34 96 42Q90 48 80 44Z') +
    P('amber', 'M83 30Q99 28 98 37L82 41Z') + eye(72, 27, 4) + cheek(70, 40, 5, 'pink') +
    L('sea', 'M10 92q10 -7 21 0t21 0t21 0t21 0', 5),

  drum: () =>
    L('wood', 'M12 8L45 36M88 8L55 36', 5) + C('amber', 12, 8, 6) + C('amber', 88, 8, 6) +
    P('red', 'M14 42V78C14 94 86 94 86 78V42Z') + P('plum', 'M66 50V90Q86 87 86 78V42Z') +
    L('sun', 'M16 54L28 82L40 58L52 85L64 58L76 82L84 56', 4) +
    E('sun', 50, 42, 36, 13) + E('sand', 50, 41, 30, 9),

  apple: () =>
    P('red', 'M50 31C62 20 90 22 90 52C90 74 74 94 62 92Q56 88 50 88T38 92C26 94 10 74 10 52C10 22 38 20 50 31Z') +
    P('plum', 'M68 24C82 26 90 36 90 52C90 74 74 94 62 92Q56 89 52 88C78 76 82 46 68 24Z') +
    L('wood', 'M50 32Q48 18 55 8', 6) + P('leaf', 'M54 21C60 6 78 6 84 11C78 24 64 28 54 21Z') +
    E('pink', 27, 46, 5, 10, 25),

  house: () =>
    R('wood', 68, 14, 12, 26, 2) + R('sand', 17, 44, 66, 48, 3) + R('amber', 64, 44, 19, 48, 2) +
    P('red', 'M5 50L47 11Q50 8 53 11L95 50Q96 55 90 55H10Q4 55 5 50Z') +
    P('sea', 'M27 92V69Q27 60 37 60T47 69V92Z') + C('sun', 42, 78, 2.4) +
    R('sky', 57, 62, 19, 17, 3) + L('foam', 'M66.500 62V79M57 70.500H76', 2.6),

  snail: () =>
    L('leaf', 'M76 52L72 27M84 52L91 29', 5) + C('leaf', 72, 26, 5.5) + C('leaf', 91, 28, 5.5) +
    P('leaf', 'M6 90Q14 78 30 78H68V60Q70 46 82 47Q96 49 94 68Q92 90 72 90Z') +
    C('amber', 41, 52, 31) + shade('M62 29A31 31 0 0 1 41 83A31 31 0 0 1 14 68C40 82 72 62 62 29Z') +
    L('wood', 'M42 53Q42 45 49 48Q56 53 50 61Q40 68 32 58Q26 44 38 36Q54 28 64 42Q70 56 62 68', 6) +
    eye(78, 63, 3.4) + eye(88, 63, 3.4) + cheek(76, 72, 4) + smile(84, 72, 4),

  cloud: () =>
    P('sky', 'M22 82C2 82 2 52 24 52C22 28 48 18 58 36C70 24 88 34 83 50C100 50 100 82 80 82Z') +
    P('foam', 'M23 73C8 73 8 52 26 52C25 30 49 22 57 40C69 28 86 36 80 53C95 52 93 73 79 73Z') +
    eye(40, 57, 3.6) + eye(62, 57, 3.6) + cheek(33, 65, 5) + cheek(69, 65, 5) + smile(51, 63, 5),

  shell: () =>
    P('amber', 'M36 74L30 92H70L64 74Z') +
    P('pink', 'M50 88L9 46Q5 33 18 30Q19 16 34 19Q40 7 50 13Q60 7 66 19Q81 16 82 30Q95 33 91 46Z') +
    L('red', 'M50 82L20 37M50 82L35 25M50 82V20M50 82L65 25M50 82L80 37', 4) +
    R('amber', 34, 80, 32, 11, 5),

  whale: () =>
    L('sea', 'M42 30V17M42 19Q34 6 24 15M42 19Q50 6 60 15', 6) +
    P('sea', 'M70 62Q84 56 82 40Q70 42 66 27Q80 24 86 35Q90 23 99 27Q99 44 91 47Q94 78 66 84Z') +
    P('sea', 'M5 62C5 40 22 33 42 33C68 33 82 50 82 66C82 82 68 88 46 88C20 88 5 80 5 62Z') +
    P('sky', 'M6 68Q30 72 50 66Q66 66 76 76Q66 88 46 88C22 88 9 81 6 68Z') +
    L('sea', 'M18 78Q36 82 52 76', 2.5) + eye(24, 55, 4.4) + cheek(32, 64, 5.5) + smile(13, 62, 5) +
    P('navy', 'M46 68Q62 66 66 80Q52 82 46 68Z'),

  candle: () =>
    E('amber', 50, 86, 38, 9) + E('sun', 50, 83, 33, 6) +
    R('red', 36, 40, 28, 44, 4) + R('plum', 53, 40, 11, 44, 3) +
    P('pink', 'M36 40H64V48Q60 50 58 46V56Q53 62 50 54V47Q44 50 43 46Q40 52 36 48Z') +
    L('ink', 'M50 40V32', 3) +
    P('amber', 'M50 3C62 15 66 22 62 29Q58 36 50 36T38 29C34 22 40 14 50 3Z') +
    P('sun', 'M50 14Q60 25 55 31Q50 35 45 31Q41 25 50 14Z'),

  flower: () =>
    L('moss', 'M50 56V94', 6) + P('leaf', 'M50 88Q30 92 20 74Q42 70 50 88ZM50 82Q68 84 80 66Q58 64 50 82Z') +
    Array.from({ length: 6 }, (_, i) => G(`rotate(${i * 60} 50 36)`, E(i % 2 ? 'red' : 'pink', 50, 17, 13, 16))).join('') +
    C('sun', 50, 36, 17) + eye(44, 33, 2.8) + eye(56, 33, 2.8) + smile(50, 40, 5),

  carrot: () =>
    P('leaf', 'M62 34Q50 10 62 5Q72 12 68 32ZM68 36Q74 8 90 12Q90 28 72 40Z') +
    P('moss', 'M70 38Q88 24 96 36Q88 48 70 44Z') +
    P('amber', 'M56 28C70 22 82 40 74 50Q52 76 12 94Q6 96 8 90Q28 46 56 28Z') +
    P('red', 'M74 50Q52 76 12 94Q50 66 70 38Q78 44 74 50Z') +
    L('wood', 'M46 42l10 8M32 60l9 6M24 76l6 4', 3.5),

  puffin: () =>
    P('amber', 'M34 82L24 93H46ZM62 82L54 93H76Z') +
    P('navy', 'M50 7C74 7 82 30 80 52Q86 62 88 74Q78 74 74 70Q66 88 47 88C26 88 18 70 20 48C22 24 30 7 50 7Z') +
    E('foam', 46, 64, 22, 23) + P('foam', 'M50 18C34 16 24 28 27 40Q34 52 54 46Q66 32 50 18Z') +
    eye(42, 31, 4.4) + L('ink', 'M36 40q4 3 8 1', 2.4) + cheek(35, 40, 4) +
    P('amber', 'M56 24Q86 26 94 44Q76 52 56 48Z') + P('red', 'M70 28Q90 32 94 44Q84 49 72 49Q76 38 70 28Z') +
    L('sun', 'M63 27Q68 38 64 48', 3),

  magpie: () =>
    L('wood', 'M44 72V88M58 72V88M36 89H68', 4.5) +
    P('sea', 'M60 52L97 16Q99 30 92 38L72 66Z') + P('navy', 'M70 60L92 38Q94 48 84 56L72 68Z') +
    P('navy', 'M10 34Q14 14 33 14Q50 14 52 34Q76 40 78 62Q70 80 48 78C24 76 18 58 18 44Z') +
    P('foam', 'M20 46Q34 50 42 44Q56 66 50 77Q24 76 20 46Z') +
    P('sea', 'M46 42Q70 40 78 62Q60 68 50 58Z') + P('foam', 'M52 48Q64 47 70 55Q60 58 52 48Z') +
    P('amber', 'M14 28L1 37L16 40Z') + C('foam', 29, 30, 7) + eye(28, 30, 4.2) + cheek(32, 41, 4),

  bottle: () =>
    R('wood', 40, 4, 20, 14, 4) +
    P('sea', 'M40 15H60V27C60 36 76 38 76 52V84Q76 94 66 94H34Q24 94 24 84V52C24 38 40 36 40 27Z') +
    P('navy', 'M63 39Q76 43 76 52V84Q76 94 66 94H58Q65 90 65 80Z') +
    R('foam', 31, 52, 38, 29, 4) + L('wood', 'M38 60H62M38 67H62M38 74H52', 3) +
    L('foam', 'M33 49q0 -6 7 -9', 4) + R('sky', 37, 17, 26, 6, 3),

  lantern: () =>
    `<circle class="s-wood" cx="50" cy="15" r="11" fill="none" stroke-width="5"/>` +
    P('red', 'M22 38L36 21H64L78 38Z') +
    R('sun', 28, 36, 44, 46, 3) + R('amber', 59, 36, 13, 46) +
    P('foam', 'M48 46Q60 58 55 66Q50 72 43 68Q38 60 48 46Z') + P('red', 'M49 57Q55 65 50 68Q43 66 49 57Z') +
    L('red', 'M29 38V80M71 38V80', 6) + R('red', 20, 79, 60, 12, 5) + R('plum', 58, 79, 22, 12, 5) + R('red', 23, 33, 54, 8, 4),

  spoon: () => G('rotate(45 50 50)',
    P('stone', 'M46 38H54L58 92Q59 104 50 104T42 92Z') + E('stone', 50, 20, 18, 25) +
    shade('M50 27C62 27 66 14 62 6C72 18 68 40 50 40S30 24 36 12C36 22 40 27 50 27ZM50 45H54L58 92Q59 104 50 104Z') +
    L('foam', 'M39 20Q39 6 48 1M47 55L45 92', 4.5)),

  mushroom: () =>
    P('sand', 'M35 50H65L70 82Q72 93 50 93T30 82Z') +
    P('red', 'M6 52C6 24 26 8 50 8S94 24 94 52Q94 61 82 61H18Q6 61 6 52Z') +
    P('plum', 'M66 11C84 19 94 34 94 52Q94 61 82 61H72C82 45 80 24 66 11Z') +
    C('foam', 30, 29, 8) + C('foam', 56, 21, 6) + C('foam', 62, 45, 8) + C('foam', 20, 48, 5) +
    eye(43, 73, 3.2) + eye(57, 73, 3.2) + cheek(37, 80) + cheek(63, 80) + smile(50, 79, 4),

  // eight shells: silhouette and colour both differ
  shell1: () => DRAW.shell(),
  shell2: () => // whelk: round spiral with a pointed tip
    P('leaf', 'M92 5C82 16 66 14 50 18C24 22 6 40 7 62C8 84 28 96 50 93Q66 92 76 96Q90 96 86 84C96 68 94 46 80 32Q92 20 92 5Z') +
    shade('M80 32C94 46 96 68 86 84Q90 96 76 96Q66 92 50 93C80 82 90 54 68 30Z') +
    L('moss', 'M66 18Q70 28 80 32M48 59Q50 50 58 55Q65 66 52 71Q36 74 34 59Q34 42 52 40Q74 40 75 62Q73 82 50 83', 6) +
    E('sand', 22, 70, 9, 16, -32) + E('pink', 23, 71, 4, 10, -32),
  shell3: () => // tall cone
    P('plum', 'M50 3Q54 3 56 8L81 76Q84 90 62 94Q48 98 32 92Q18 88 21 76L44 8Q46 3 50 3Z') +
    L('pink', 'M42 24Q50 29 59 26M35 42Q50 50 66 44M28 62Q50 74 74 62', 6) + E('sand', 44, 85, 15, 6, 8),
  shell4: () => // sand dollar
    C('wood', 51, 53, 42) + C('sand', 49, 49, 41) +
    Array.from({ length: 5 }, (_, i) => G(`rotate(${i * 72} 49 49)`, E('wood', 49, 30, 6, 14))).join('') +
    C('wood', 49, 49, 5) +
    Array.from({ length: 5 }, (_, i) => G(`rotate(${i * 72 + 36} 49 49)`, C('wood', 49, 17, 3))).join(''),
  shell5: () => // starfish
    star('red', 50, 54, 42, 17, 13) + star('amber', 50, 54, 37, 15, 11) +
    C('sun', 50, 54, 5) + C('sun', 50, 36, 3.5) + C('sun', 67, 49, 3.5) + C('sun', 61, 69, 3.5) + C('sun', 39, 69, 3.5) + C('sun', 33, 49, 3.5),
  shell6: () => G('rotate(-30 50 50)', // cowrie
    E('wood', 50, 50, 32, 45) + shade('M50 5C68 5 82 25 82 50S68 95 50 95C66 80 72 20 50 5Z') +
    P('foam', 'M52 9Q66 50 52 91Q38 50 52 9Z') + L('wood', 'M46 28h12M43 40h15M42 52h16M43 64h15M46 76h12', 3.5) +
    C('sand', 29, 34, 5) + C('sand', 27, 54, 4) + C('sand', 33, 70, 5.5) + C('sand', 34, 20, 3)),
  shell7: () => // nautilus
    P('foam', 'M56 92C24 94 6 76 7 51C8 25 28 8 52 8C78 8 94 27 94 49C94 62 86 71 75 71L90 82Q82 91 56 92Z') +
    P('red', 'M12 33Q30 34 44 48L38 54Q26 42 8 45ZM28 14Q45 24 52 43L44 46Q36 28 19 22ZM54 8Q64 22 60 43L53 43Q56 23 43 10ZM80 17Q78 34 66 47L61 43Q73 28 69 10Z') +
    L('amber', 'M62 66C46 70 36 55 46 46C58 36 76 46 72 58C68 66 56 62 59 54', 6) +
    P('sand', 'M75 71L90 82Q82 91 60 92Q76 84 75 71Z'),
  shell8: () => G('rotate(38 50 50)', // razor
    R('sea', 36, 1, 28, 98, 11) + R('navy', 54, 1, 10, 98, 5) +
    L('sky', 'M39 22q11 7 17 0M39 40q11 7 17 0M39 58q11 7 17 0M39 76q11 7 17 0', 4.5) + L('foam', 'M43 8V14', 4)),

  // six frogs: colour, size and marking all differ
  frog1: () => frog({ body: 'leaf', shade: 'moss', belly: 'sand' }),
  frog2: () => frog({ body: 'sun', shade: 'amber', belly: 'foam', sx: 0.74, sy: 0.74, cheekC: 'amber',
    marks: C('wood', 50, 41, 4) + C('wood', 23, 68, 5) + C('wood', 77, 66, 5) + C('wood', 70, 78, 3.5) }),
  frog3: () => frog({ body: 'red', shade: 'plum', belly: 'pink', sx: 0.9, sy: 0.9,
    marks: C('navy', 50, 42, 5) + C('navy', 23, 66, 6) + C('navy', 77, 66, 6) + C('navy', 31, 77, 3.5) + C('navy', 69, 77, 3.5) }),
  frog4: () => frog({ body: 'sea', shade: 'navy', belly: 'sky', sx: 0.82, sy: 1.1,
    marks: L('sun', 'M45 38v10M55 38v10M19 62l12 4M19 72l11 2M81 62l-12 4M81 72l-11 2', 4.5) }),
  frog5: () => frog({ body: 'wood', shade: 'moss', belly: 'sand', sx: 1.04, sy: 0.82,
    marks: C('sand', 50, 44, 4.5) + C('sand', 23, 66, 4) + C('sand', 77, 66, 4) + C('sand', 29, 74, 3) + C('sand', 71, 74, 3) + C('sand', 42, 46, 2.5) }),
  frog6: () => frog({ body: 'pink', shade: 'plum', belly: 'foam', sx: 0.62, sy: 0.62, cheekC: 'red',
    marks: star('plum', 50, 43, 9, 4, 2) }),

  moth: () =>
    L('wood', 'M45 24Q38 8 22 7M55 24Q62 8 78 7M29 8l-3 8M37 12l-6 7M71 8l3 8M63 12l6 7', 3.5) +
    P('wood', 'M46 36Q22 20 3 22Q4 48 24 60Q36 64 48 54ZM54 36Q78 20 97 22Q96 48 76 60Q64 64 52 54Z') +
    P('plum', 'M48 54C30 54 16 66 24 80C34 92 48 78 49 62ZM52 54C70 54 84 66 76 80C66 92 52 78 51 62Z') +
    L('sand', 'M14 32Q24 46 40 47M86 32Q76 46 60 47', 4) + C('sand', 31, 71, 5) + C('sand', 69, 71, 5) +
    E('sand', 50, 57, 9, 29) + L('wood', 'M43 60q7 4 14 0M44 72q6 4 12 0', 3) + C('sand', 50, 33, 13) +
    eye(45, 32, 3.4) + eye(55, 32, 3.4) + smile(50, 38, 3),

  firefly: () =>
    C('sun', 50, 70, 25) + C('foam', 50, 74, 12) +
    E('sky', 25, 40, 22, 12, 28) + E('sky', 75, 40, 22, 12, -28) + E('foam', 27, 39, 14, 6, 28) + E('foam', 73, 39, 14, 6, -28) +
    E('wood', 50, 46, 14, 17) + L('amber', 'M40 52q10 5 20 0', 4) +
    L('amber', 'M43 17Q38 6 30 8M57 17Q62 6 70 8', 3.5) + C('sand', 50, 28, 16) +
    eye(44, 27, 3.6) + eye(56, 27, 3.6) + cheek(38, 33, 3.5) + cheek(62, 33, 3.5) + smile(50, 33, 4),

  rock: () =>
    P('stone', 'M8 80Q6 58 24 50Q28 26 52 24Q72 22 78 46Q95 54 93 74Q92 90 74 90H24Q9 92 8 80Z') +
    shade('M52 24Q72 22 78 46Q95 54 93 74Q92 90 74 90H56Q78 70 68 46Q64 30 52 24Z') +
    P('foam', 'M31 42Q36 31 49 30Q45 38 31 42Z') + L('wood', 'M36 56l8 9l-3 9', 3) +
    E('leaf', 22, 87, 15, 8) + E('moss', 76, 90, 13, 6),
};

// UI glyphs: one colour, chunky and rounded.
const S = (d, w = 11) => L('current', d, w);
const F = d => `<path class="f-current s-current" d="${d}" stroke-width="7" stroke-linejoin="round"/>`;
const D = (x, y, rx, ry = rx) => E('current', x, y, rx, ry);
Object.assign(DRAW, {
  back: () => S('M84 50H20M44 22L16 50L44 78'),
  home: () => S('M10 50L50 14L90 50', 10) + F('M24 52L50 29L76 52V85H60V65H40V85H24Z'),
  book: () => S('M50 26Q32 14 12 20V76Q32 70 50 82Q68 70 88 76V20Q68 14 50 26ZM50 28V80', 9),
  replay: () => S('M24 34A31 31 0 1 1 20 58', 11) + F('M12 16L14 44L42 40Z'),
  speaker: () => F('M12 38H28L48 20V80L28 62H12Z') + S('M62 36q11 14 0 28M75 25q22 25 0 50', 8),
  mute: () => F('M12 38H28L48 20V80L28 62H12Z') + S('M62 37L88 63M88 37L62 63', 10),
  undo: () => S('M22 38H58A23 23 0 0 1 58 84H38') + F('M14 38L38 18V58Z'),
  play: () => F('M28 16L82 50L28 84Z'),
  check: () => S('M16 54L39 76L84 26', 15),
  lock: () => S('M32 46V32a18 18 0 0 1 36 0V46', 10) + F('M22 48H78V86H22Z'),
  plus: () => S('M50 18V82M18 50H82', 15),
  trash: () => S('M16 28H84M38 26V15H62V26', 9) + S('M26 32L31 85H69L74 32', 9) + S('M42 45V70M58 45V70', 7),
  gear: () =>
    `<circle class="s-current" cx="50" cy="50" r="23" fill="none" stroke-width="15"/>` +
    S(Array.from({ length: 8 }, (_, i) => {
      const a = i * Math.PI / 4, x = r => (50 + Math.cos(a) * r).toFixed(1), y = r => (50 + Math.sin(a) * r).toFixed(1);
      return `M${x(29)} ${y(29)}L${x(39)} ${y(39)}`;
    }).join(''), 13),
  up: () => S('M50 84V20M22 44L50 16L78 44', 13),
  down: () => G('rotate(180 50 50)', DRAW.up()),
  left: () => G('rotate(-90 50 50)', DRAW.up()),
  right: () => G('rotate(90 50 50)', DRAW.up()),
  'turn-right': () => S('M28 86V56Q28 36 48 36H72', 13) + S('M58 16L80 36L58 56', 13),
  'turn-left': () => G('translate(100 0) scale(-1 1)', DRAW['turn-right']()),
  step: () => D(32, 34, 13, 19) + D(32, 65, 9) + D(68, 54, 13, 19) + D(68, 85, 9),
  eye: () => S('M8 50Q50 6 92 50Q50 94 8 50Z', 9) + D(50, 50, 14),
  wing: () => F('M14 74C10 40 36 16 90 16Q88 30 74 34Q82 36 82 40Q74 52 62 52Q68 55 66 60Q54 72 38 68Q30 80 14 74Z'),
  paw: () => F('M50 50C66 50 80 72 74 82Q68 90 50 82Q32 90 26 82C20 72 34 50 50 50Z') +
    D(18, 48, 9, 12) + D(37, 26, 10, 13) + D(63, 26, 10, 13) + D(82, 48, 9, 12),
});

export const NAMES = Object.keys(DRAW);

function body(name) {
  if (!Object.hasOwn(DRAW, name)) throw new Error(`Unknown art: ${name}`);
  return DRAW[name]();
}

export const svg = name =>
  `<svg class="art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${body(name)}</svg>`;

// (x, y) is the CENTRE of the drawing; scale 1 is 100 scene units wide.
export const place = (name, x, y, scale = 1, flip = false) =>
  G(`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale}) translate(-50 -50)`, body(name));
