// Colour-by-number pixel pictures. Pure data and helpers: nothing here touches the DOM at import.
// In rows, a digit is a paint number, '#' is a fixed dark outline and '.' is background, coloured with paint `back`.

export const PIXELS = [
  {
    id: 'pixel-car', title: 'Little car', say: 'A little red car, ready to go.', easy: true,
    paints: [{ hex: '#e53935', name: 'red' }, { hex: '#81d4fa', name: 'sky blue' }, { hex: '#546e7a', name: 'dark grey' }, { hex: '#fdd835', name: 'yellow' }], back: 2,
    rows: [
      '....######....',
      '...#111111#...',
      '...#2221221#..',
      '...#2221221#..',
      '.##122212211#.',
      '#111111111144#',
      '#111111111144#',
      '#13331111333#.',
      '.#333####333#.',
      '.#333#..#333#.',
      '..###....###..',
    ],
  },
  {
    id: 'pixel-rocket', title: 'Rocket', say: 'A rocket zooming up to the sky.', easy: true,
    paints: [{ hex: '#81d4fa', name: 'sky blue' }, { hex: '#e53935', name: 'red' }, { hex: '#fdd835', name: 'yellow' }, { hex: '#fb8c00', name: 'orange' }, { hex: '#5e35b1', name: 'purple' }], back: 5,
    rows: [
      '.....##.....',
      '....#22#....',
      '...#2222#...',
      '...#2222#...',
      '..#222222#..',
      '..#111111#..',
      '..#133331#..',
      '..#133331#..',
      '..#133331#..',
      '.#21111112#.',
      '#2211111122#',
      '#2211111122#',
      '#22#4444#22#',
      '#2##4444##2#',
      '.#..#44#..#.',
      '.....##.....',
    ],
  },
  {
    id: 'pixel-whale', title: 'Whale', say: 'A big blue whale blowing water.', easy: true,
    paints: [{ hex: '#1e88e5', name: 'blue' }, { hex: '#ffcc80', name: 'peach' }, { hex: '#81d4fa', name: 'sky blue' }, { hex: '#8e24aa', name: 'purple' }], back: 2,
    rows: [
      '...##.##......',
      '..#33#33#.....',
      '.#333#333#....',
      '..##333##.....',
      '....#3#...#.#.',
      '...##3####4#4#',
      '..#111111#444#',
      '.#11111111#1#.',
      '#11111111111#.',
      '#11#11111111#.',
      '#11111111111#.',
      '.#222222111#..',
      '..#22222###...',
      '...#####......',
    ],
  },
  {
    id: 'pixel-icecream', title: 'Ice cream', say: 'Two scoops and a cherry on top.', easy: true,
    paints: [{ hex: '#f06292', name: 'pink' }, { hex: '#9ccc65', name: 'light green' }, { hex: '#e53935', name: 'red' }, { hex: '#fb8c00', name: 'orange' }, { hex: '#81d4fa', name: 'sky blue' }], back: 5,
    rows: [
      '....#33#....',
      '...##33##...',
      '..#111111#..',
      '..#111111#..',
      '..#111111#..',
      '.#21111112#.',
      '.#22111122#.',
      '#2222222222#',
      '.#22222222#.',
      '..#222222#..',
      '..#444444#..',
      '...#4444#...',
      '...#4444#...',
      '....#44#....',
      '....#44#....',
      '.....##.....',
    ],
  },
  {
    id: 'pixel-pumpkin', title: 'Pumpkin', say: 'A round orange pumpkin from the garden.', easy: true,
    paints: [{ hex: '#fb8c00', name: 'orange' }, { hex: '#fdd835', name: 'yellow' }, { hex: '#8d5524', name: 'brown' }, { hex: '#43a047', name: 'green' }, { hex: '#81d4fa', name: 'sky blue' }], back: 5,
    rows: [
      '......#####...',
      '.....#33444#..',
      '..####33444#..',
      '.#1112222111#.',
      '.#1112222111#.',
      '#111222222111#',
      '#111222222111#',
      '#111222222111#',
      '#111222222111#',
      '.#1112222111#.',
      '.#1112222111#.',
      '..##########..',
    ],
  },
  {
    id: 'pixel-flower', title: 'Flower', say: 'A bright flower with two green leaves.', easy: true,
    paints: [{ hex: '#f06292', name: 'pink' }, { hex: '#8e24aa', name: 'purple' }, { hex: '#fdd835', name: 'yellow' }, { hex: '#43a047', name: 'green' }, { hex: '#81d4fa', name: 'sky blue' }], back: 5,
    rows: [
      '....####....',
      '...#1111#...',
      '...#1111#...',
      '.###1111###.',
      '#2223333222#',
      '#2223333222#',
      '#2223333222#',
      '.###1111###.',
      '...#1111#...',
      '...#1111#...',
      '..###44###..',
      '.#44444444#.',
      '.#44444444#.',
      '..###44###..',
      '.....##.....',
    ],
  },
  {
    id: 'pixel-butterfly', title: 'Butterfly', say: 'A butterfly with big bright wings.', easy: true,
    paints: [{ hex: '#8e24aa', name: 'purple' }, { hex: '#fb8c00', name: 'orange' }, { hex: '#fdd835', name: 'yellow' }, { hex: '#1e88e5', name: 'blue' }, { hex: '#9ccc65', name: 'light green' }], back: 5,
    rows: [
      '..###....###..',
      '.#111#..#111#.',
      '#11111##11111#',
      '#133114411331#',
      '#133114411331#',
      '#111114411111#',
      '.#122#44#221#.',
      '.#2222442222#.',
      '#222224422222#',
      '#222224422222#',
      '.#2222442222#.',
      '..#22#44#22#..',
      '...##.##.##...',
    ],
  },
  {
    id: 'pixel-racecar', title: 'Racing car', say: 'A fast racing car with big wheels.', easy: false,
    paints: [{ hex: '#e53935', name: 'red' }, { hex: '#1e88e5', name: 'blue' }, { hex: '#fdd835', name: 'yellow' }, { hex: '#81d4fa', name: 'sky blue' }, { hex: '#546e7a', name: 'dark grey' }, { hex: '#fb8c00', name: 'orange' }], back: 4,
    rows: [
      '........................',
      '........................',
      '.####.....####..........',
      '#2222#...#3333#.........',
      '#2222#...#3333#.........',
      '.#55#.###333444#........',
      '.#55##11113333#####.....',
      '.#55##11113333#1111####.',
      '#1111111111111111111133#',
      '11155555666666665555533#',
      '11555355566666655535555#',
      '#1553335511111155333555#',
      '.#5533355######5533355#.',
      '.#5553555#....#5553555#.',
      '..#55555#......#55555#..',
      '...#####........#####...',
      '555555555555555555555555',
    ],
  },
  {
    id: 'pixel-digger', title: 'Digger', say: 'A yellow digger with a big scoop.', easy: false,
    paints: [{ hex: '#fdd835', name: 'yellow' }, { hex: '#81d4fa', name: 'sky blue' }, { hex: '#fb8c00', name: 'orange' }, { hex: '#90a4ae', name: 'grey' }, { hex: '#546e7a', name: 'dark grey' }, { hex: '#e53935', name: 'red' }, { hex: '#ffcc80', name: 'peach' }, { hex: '#8d5524', name: 'brown' }], back: 2,
    rows: [
      '.....##.................',
      '....#66#................',
      '...##66###....###.......',
      '..#1111111#..#333#......',
      '..#1111111#.#33333#.....',
      '..#1222122##333#333#....',
      '..#1222122#333#.#333#...',
      '..#1222122333#...#333#..',
      '..#1111111333#....#33#..',
      '.##111111133###..#4444#.',
      '#11111111111111##44444#.',
      '#16661111111111#444444#.',
      '#11111111111111#444444#.',
      '.#55555555555555#444444#',
      '#5577555775577555#4#4#4#',
      '#5577555775577555##.#.#.',
      '.#55555555555555#####...',
      '#88888888888888888888#..',
      '.####################...',
    ],
  },
  {
    id: 'pixel-lion', title: 'Lion', say: 'A friendly lion with a shaggy mane.', easy: false,
    paints: [{ hex: '#8d5524', name: 'brown' }, { hex: '#fb8c00', name: 'orange' }, { hex: '#fdd835', name: 'yellow' }, { hex: '#ffcc80', name: 'peach' }, { hex: '#f06292', name: 'pink' }, { hex: '#9ccc65', name: 'light green' }], back: 6,
    rows: [
      '........######........',
      '.....###111111###.....',
      '....#331111111133#....',
      '...#33332222223333#...',
      '..#3355332222335533#..',
      '..#3355332222335533#..',
      '.#133553333333355331#.',
      '.#113333333333333311#.',
      '#11222333333333322211#',
      '#112233##3333##332211#',
      '#112233##3333##332211#',
      '#11223333333333332211#',
      '#11225533333333552211#',
      '#11225534555543552211#',
      '.#112334445544433211#.',
      '.#11223444##44432211#.',
      '..#112244#44#442211#..',
      '...#11224444442211#...',
      '....#111222222111#....',
      '.....#1111111111#.....',
      '......##111111##......',
      '........######........',
    ],
  },
  {
    id: 'pixel-fox', title: 'Fox', say: 'A clever orange fox with a bushy tail.', easy: false,
    paints: [{ hex: '#fb8c00', name: 'orange' }, { hex: '#ffcc80', name: 'peach' }, { hex: '#f06292', name: 'pink' }, { hex: '#546e7a', name: 'dark grey' }, { hex: '#e53935', name: 'red' }, { hex: '#8d5524', name: 'brown' }, { hex: '#8e24aa', name: 'purple' }, { hex: '#9ccc65', name: 'light green' }], back: 8,
    rows: [
      '..#..............#..',
      '.#1#............#1#.',
      '.#11#..........#11#.',
      '.#133#........#331#.',
      '.#1331########1331#.',
      '.#111111111111111#..',
      '.#111111111111111#..',
      '#11111111111111111#.',
      '#11111111111111111#.',
      '#22211111111112222#.',
      '.#2222221111222222#.',
      '..#222222442222222#.',
      '...##2222442222###..',
      '.....##222222#####..',
      '.###.#111221112222#.',
      '#777#11112211112211#',
      '#777#11112211111111#',
      '#777#1111221111111#.',
      '#777#1551111551111#.',
      '.####555####555###..',
      '..#66666666666666#..',
      '...##############...',
    ],
  },
  {
    id: 'pixel-penguin', title: 'Penguin', say: 'A penguin wrapped up in a warm scarf.', easy: false,
    paints: [{ hex: '#546e7a', name: 'dark grey' }, { hex: '#ffe0b2', name: 'cream' }, { hex: '#fb8c00', name: 'orange' }, { hex: '#e53935', name: 'red' }, { hex: '#43a047', name: 'green' }, { hex: '#fdd835', name: 'yellow' }, { hex: '#81d4fa', name: 'ice blue' }], back: 7,
    rows: [
      '........##........',
      '......##55##......',
      '.....#555555#.....',
      '....#55555555#....',
      '....#66666666#....',
      '...#1111111111#...',
      '...#1122112211##..',
      '..#112#2222#2222#.',
      '..#112222222222#..',
      '..#111223333221#..',
      '..#111122333111#..',
      '..#44444444444#...',
      '..#44444444444##..',
      '.#11222222224411#.',
      '#111222222224411#.',
      '#111222222224111#.',
      '#11#2222222222#11#',
      '#1##2222222222##1#',
      '.#.#2222222222#.#.',
      '...##22222222##...',
      '..#3333#22#3333#..',
      '.#33333####33333#.',
      '..#####....#####..',
    ],
  },
  {
    id: 'pixel-snowman', title: 'Snowman', say: 'A happy snowman with a tall hat.', easy: false,
    paints: [{ hex: '#81d4fa', name: 'ice blue' }, { hex: '#8e24aa', name: 'purple' }, { hex: '#e53935', name: 'red' }, { hex: '#fb8c00', name: 'orange' }, { hex: '#fdd835', name: 'yellow' }, { hex: '#8d5524', name: 'brown' }, { hex: '#43a047', name: 'green' }, { hex: '#3949ab', name: 'night blue' }], back: 8,
    rows: [
      '.......######.......',
      '......#222222#......',
      '......#222222#......',
      '.....##333333##.....',
      '....#2222222222#....',
      '.....#11111111#.....',
      '.....#11#11#11#.....',
      '.....#11114411#.....',
      '.##..#11114444#..##.',
      '#66#.#11111111#.#66#',
      '#66#.#11111111#.#66#',
      '#666##33333333##666#',
      '.##66#33333333#66##.',
      '...##11111113316#...',
      '...#111115513311#...',
      '...#111115513311#...',
      '..#11111111133111#..',
      '...#111111111111#...',
      '...#111115511111#...',
      '.####1111551111####.',
      '#7777#11111111#7777#',
      '.####.########.####.',
    ],
  },
  {
    id: 'pixel-dinosaur', title: 'Dinosaur', say: 'A tall green dinosaur out in the sunshine.', easy: false,
    paints: [{ hex: '#43a047', name: 'green' }, { hex: '#9ccc65', name: 'light green' }, { hex: '#fdd835', name: 'yellow' }, { hex: '#fb8c00', name: 'orange' }, { hex: '#8d5524', name: 'brown' }, { hex: '#81d4fa', name: 'sky blue' }], back: 6,
    rows: [
      '..##..................',
      '.#44#..........###....',
      '#4444#.......##111##..',
      '#4444#......#1111#11#.',
      '.#44##..#..##1111111#.',
      '..###4##4##4#1111111#.',
      '....#44#44#4411111##..',
      '.###.########133##....',
      '#111##1111331133#.....',
      '#111113311331111#.....',
      '.#11113311111111#.....',
      '..#1111113311111#.....',
      '...#11122332211#......',
      '...#11222222221#......',
      '...#11122222211#......',
      '...#11#11#11#11#......',
      '####11#11#11#11#######',
      '5555555555555555555555',
      '5555555555555555555555',
    ],
  },
  {
    id: 'pixel-parrot', title: 'Parrot', say: 'A colourful parrot sitting on a branch.', easy: false,
    paints: [{ hex: '#e53935', name: 'red' }, { hex: '#81d4fa', name: 'sky blue' }, { hex: '#ffcc80', name: 'peach' }, { hex: '#1e88e5', name: 'blue' }, { hex: '#43a047', name: 'green' }, { hex: '#8d5524', name: 'brown' }, { hex: '#fdd835', name: 'yellow' }], back: 2,
    rows: [
      '......#####.......',
      '..##.#11111#......',
      '.#77#1111111#.....',
      '#77#222211113##...',
      '#77#22222111333#..',
      '.#7#22#221113333#.',
      '..##222221113333#.',
      '...#122211113333#.',
      '...#111111444##3#.',
      '....#11114444#.#..',
      '...#7771444444#...',
      '...#7777444444#...',
      '...#7777444444#...',
      '.###7777444444##..',
      '#55#7777455555#5#.',
      '#555#777155555#55#',
      '#555#771115555#5#.',
      '#5####11111555##..',
      '.#66666666666666#.',
      '.#66666666666666#.',
      '..####5555######..',
      '......#555#.......',
      '.......###........',
    ],
  },
  {
    id: 'pixel-scooter', title: 'Scooter', say: 'A little red scooter.', easy: true,
    paints: [{ hex: '#e53935', name: 'red' }, { hex: '#546e7a', name: 'dark grey' }, { hex: '#8d5524', name: 'brown' }, { hex: '#fdd835', name: 'yellow' }, { hex: '#81d4fa', name: 'sky blue' }], back: 5,
    rows: [
      '..............',
      '.........####.',
      '........#1144#',
      '........#1144#',
      '..####...#11#.',
      '.#3333#..#11#.',
      '#111111#.#11#.',
      '#111111###11#.',
      '#11111111111#.',
      '.#22######22#.',
      '#2222#..#2222#',
      '.#22#....#22#.',
      '..##......##..',
    ],
  },
  {
    id: 'pixel-motorbike', title: 'Motorbike', say: 'A motorbike out on the road.', easy: false,
    paints: [{ hex: '#e53935', name: 'red' }, { hex: '#455a64', name: 'dark grey' }, { hex: '#b0bec5', name: 'silver' }, { hex: '#fdd835', name: 'yellow' }, { hex: '#8d5524', name: 'brown' }, { hex: '#cfd8dc', name: 'light grey' }, { hex: '#81d4fa', name: 'sky blue' }], back: 7,
    rows: [
      '..............###......',
      '.............#222#.....',
      '...........#####2#.....',
      '...##.#####111113###...',
      '..#11#55555144413#44#..',
      '...#1155555144411144#..',
      '...##2###1111111#2##...',
      '..#22222333333322222#..',
      '.#2223222333332223222#.',
      '.#2233322333332233322#.',
      '.#2233322#####2233322#.',
      '.#22232223333#2223222#.',
      '..#22222#####.#22222#..',
      '#####2###########2#####',
      '66666666666666666666666',
      '66444466644446664444666',
    ],
  },
  {
    id: 'pixel-quilt', title: 'Patchwork quilt', say: 'A cosy quilt made of many patches.', easy: false,
    paints: [{ hex: '#e53935', name: 'red' }, { hex: '#81d4fa', name: 'sky blue' }, { hex: '#9ccc65', name: 'light green' }, { hex: '#fdd835', name: 'yellow' }, { hex: '#8e24aa', name: 'purple' }, { hex: '#fb8c00', name: 'orange' }],
    rows: [
      '#####################',
      '#1111#2222#3333#1111#',
      '#1441#2222#3553#1111#',
      '#1441#2222#3553#1111#',
      '#1111#2222#3333#1111#',
      '#####################',
      '#3333#1111#2222#3333#',
      '#3333#1441#2222#3553#',
      '#3333#1441#2222#3553#',
      '#3333#1111#2222#3333#',
      '#####################',
      '#2222#3333#1111#2222#',
      '#2662#3333#1441#2222#',
      '#2662#3333#1441#2222#',
      '#2222#3333#1111#2222#',
      '#####################',
      '#1111#2222#3333#1111#',
      '#1111#2662#3333#1441#',
      '#1111#2662#3333#1441#',
      '#1111#2222#3333#1111#',
      '#####################',
    ],
  },
  {
    id: 'pixel-street', title: 'Our street', say: 'Three houses in a row on a sunny day.', easy: false,
    paints: [{ hex: '#81d4fa', name: 'sky blue' }, { hex: '#fdd835', name: 'yellow' }, { hex: '#e53935', name: 'red' }, { hex: '#7cb342', name: 'green' }, { hex: '#8d6e63', name: 'brown' }, { hex: '#546e7a', name: 'dark grey' }, { hex: '#f06292', name: 'pink' }],
    rows: [
      '111111111111111111111111',
      '112221111111111111177711',
      '112221111177777711177711',
      '112221111177777711111111',
      '111111111111111111111111',
      '111111111111111111111111',
      '111331111115511111133111',
      '113333111155551111333311',
      '133333311555555113333331',
      '133333311555555113333331',
      '122222211333333115555551',
      '127711211377113115771151',
      '127711211377113115771151',
      '122222211333333115555551',
      '122662211336633115566551',
      '122662211336633115566551',
      '122662211336633115566551',
      '444444444444444444444444',
      '444444444444444444444444',
      '666666666666666666666666',
      '622662266226622662266226',
      '666666666666666666666666',
    ],
  },
];

const DARK = '#2b2a33';
const EDGE = '#b9b6c2';
const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const CELL = 40;

export function pixelPage(id) {
  const picture = PIXELS.find((p) => p.id === id);
  if (!picture) return null;
  const { title, say, rows, easy } = picture;
  return {
    id, title, say, w: rows[0].length * CELL, h: rows.length * CELL,
    packVersion: 1, tier: easy ? 1 : 2, themes: ['numbers'], pixels: true, picture,
  };
}

export function pixelIds(band) {
  const easy = PIXELS.filter((p) => p.easy);
  const rest = band === 'A' ? [] : PIXELS.filter((p) => !p.easy);
  const shelf = [...easy, ...rest];
  // The oldest meet the pictures with the most to do first.
  if (band === 'C') shelf.sort((a, b) => regions(b).list.length - regions(a).list.length);
  return shelf.map((p) => p.id);
}

const found = new WeakMap();

// A region is an edge-connected group of one digit. The background, holes and all, is one more region: a single tap
// fills it, and nothing is left white. It comes last, so work kept before it existed still matches.
export function regions(picture) {
  if (found.has(picture)) return found.get(picture);
  const { rows } = picture;
  const cols = rows[0].length;
  const at = new Int16Array(cols * rows.length).fill(-1);
  const list = [];
  const beside = (cell) => NEAR.map(([dx, dy]) => {
    const x = (cell % cols) + dx;
    const y = Math.floor(cell / cols) + dy;
    return x >= 0 && x < cols && y >= 0 && y < rows.length ? y * cols + x : -1;
  });
  const digit = (cell) => rows[Math.floor(cell / cols)][cell % cols];
  const group = (start, n) => {
    const cells = [start];
    at[start] = n;
    for (let i = 0; i < cells.length; i++) {
      for (const next of beside(cells[i])) {
        if (next >= 0 && at[next] < 0 && digit(next) === digit(start)) {
          at[next] = n;
          cells.push(next);
        }
      }
    }
    return cells;
  };
  for (let start = 0; start < at.length; start++) {
    const d = digit(start);
    if (at[start] >= 0 || d < '1' || d > '9') continue;
    const n = list.length;
    const cells = group(start, n);
    list.push({ paint: Number(d) - 1, cells, label: labelFor(cells, at, n, cols, beside), spots: [spotFor(cells, at, n, cols)] });
  }
  if (picture.back) {
    const n = list.length;
    const parts = [];
    for (let start = 0; start < at.length; start++) if (at[start] < 0 && digit(start) === '.') parts.push(group(start, n));
    const cells = parts.flat();
    // Each separate part carries the number.
    list.push({ paint: picture.back - 1, cells, label: labelFor(cells, at, n, cols, beside), spots: parts.map((part) => spotFor(part, at, n, cols)) });
  }
  const out = { cols, rows: rows.length, at, list };
  found.set(picture, out);
  return out;
}

// The cell furthest from the region's edge, nearest the middle when several tie.
function labelFor(cells, at, n, cols, beside) {
  const depth = new Map();
  const queue = cells.filter((c) => beside(c).some((b) => b < 0 || at[b] !== n));
  for (const c of queue) depth.set(c, 0);
  for (let i = 0; i < queue.length; i++) {
    for (const b of beside(queue[i])) {
      if (b >= 0 && at[b] === n && !depth.has(b)) {
        depth.set(b, depth.get(queue[i]) + 1);
        queue.push(b);
      }
    }
  }
  const mx = cells.reduce((s, c) => s + (c % cols), 0) / cells.length;
  const my = cells.reduce((s, c) => s + Math.floor(c / cols), 0) / cells.length;
  const off = (c) => Math.hypot((c % cols) - mx, Math.floor(c / cols) - my);
  const best = cells.reduce((a, c) => ((depth.get(c) - depth.get(a) || off(a) - off(c)) > 0 ? c : a));
  return { x: best % cols, y: Math.floor(best / cols) };
}

// The biggest square that lies wholly inside region n: room for a numeral that crosses no line.
// Ties go to the square nearest the middle. x and y are its centre, in cells.
function spotFor(cells, at, n, cols) {
  const mx = cells.reduce((t, c) => t + (c % cols) + 0.5, 0) / cells.length;
  const my = cells.reduce((t, c) => t + Math.floor(c / cols) + 0.5, 0) / cells.length;
  let best = null;
  for (const c of cells) {
    const x = c % cols, y = Math.floor(c / cols);
    let s = 1;
    while (x + s < cols && Array.from({ length: s + 1 }, (_, i) => i).every((i) => at[(y + s) * cols + x + i] === n && at[(y + i) * cols + x + s] === n)) s++;
    const spot = { x: x + s / 2, y: y + s / 2, s };
    const off = Math.hypot(spot.x - mx, spot.y - my);
    if (!best || s > best.s || (s === best.s && off < best.off)) best = { ...spot, off };
  }
  return { x: best.x, y: best.y, s: best.s };
}

// How tall a numeral is, in pixels: it grows with its space, and stops at max.
export function numeralSize(size, s, digits = 1, max = Infinity) {
  const fit = s > 1 ? Math.min(s, 3) * 0.68 : digits > 1 ? 0.8 : 0.95;
  return Math.max(1, Math.round(Math.min(size * fit, Math.max(max, size * 0.8))));
}

// size is pixels per cell. done is null for fully coloured, or a Set of filled region indexes.
export function drawPixels(g, picture, { size, done = null, max, dots = false }) {
  const { cols, rows, at, list } = regions(picture);
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, cols * size, rows * size);
  for (let i = 0; i < at.length; i++) {
    const x = i % cols;
    const y = Math.floor(i / cols);
    const n = at[i];
    if (n < 0) {
      if (picture.rows[y][x] !== '#') continue;
      g.fillStyle = DARK;
    } else if (!done || done.has(n)) {
      g.fillStyle = picture.paints[list[n].paint].hex;
    } else continue;
    g.fillRect(x * size, y * size, size, size);
  }
  if (!done) return;
  // thin edges round the regions still to fill
  const line = Math.max(1, Math.round(size / 24));
  g.fillStyle = EDGE;
  for (let i = 0; i < at.length; i++) {
    const n = at[i];
    if (n < 0 || done.has(n)) continue;
    const x = i % cols;
    const y = Math.floor(i / cols);
    if (x === 0 || at[i - 1] !== n) g.fillRect(x * size, y * size, line, size);
    if (x === cols - 1 || at[i + 1] !== n) g.fillRect((x + 1) * size - line, y * size, line, size);
    if (y === 0 || at[i - cols] !== n) g.fillRect(x * size, y * size, size, line);
    if (y === rows - 1 || at[i + cols] !== n) g.fillRect(x * size, (y + 1) * size - line, size, line);
  }
  g.fillStyle = DARK;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const labels = list.flatMap(({ paint, spots }, n) => (done.has(n) ? [] : spots.map((spot) => ({ paint, spot }))));
  for (const { paint, spot } of labels) {
    // For players who do not read numerals yet, a dot of the paint stands in for its number.
    if (dots) {
      g.beginPath();
      g.arc(spot.x * size, spot.y * size, Math.min(size * Math.min(spot.s, 3) * 0.32, (max ?? Infinity) / 2), 0, Math.PI * 2);
      g.fillStyle = picture.paints[paint].hex;
      g.fill();
      g.lineWidth = line;
      g.strokeStyle = DARK;
      g.stroke();
      continue;
    }
    const text = String(paint + 1);
    const px = numeralSize(size, spot.s, text.length, max);
    g.font = `bold ${px}px system-ui, sans-serif`;
    g.fillText(text, spot.x * size, spot.y * size + px * 0.05);
  }
}
