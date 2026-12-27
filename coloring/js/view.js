// Looking closer: how far in, and which corner. Numbers only, no page and no paint.
// x and y say how far the picture has slid, as a share of the paper (0 to 1 - z).
export const WHOLE = Object.freeze({ z: 1, x: 0, y: 0 });
export const CLOSEST = 4;
export const STEPS = [1, 1.5, 2, 3, CLOSEST];

const within = (n, low, high) => Math.min(high, Math.max(low, n)) + 0;
const settle = (z, x, y) => ({ z, x: within(x, 1 - z, 0), y: within(y, 1 - z, 0) });

// The spot under p ends up under q, so a pinch keeps hold of what it touched.
export function zoomTo(view, z, [px, py] = [.5, .5], [qx, qy] = [px, py]) {
  const next = within(z, 1, CLOSEST);
  const grow = next / view.z;
  return settle(next, qx - (px - view.x) * grow, qy - (py - view.y) * grow);
}

export const shift = (view, dx, dy) => settle(view.z, view.x + dx, view.y + dy);

export const closer = view => zoomTo(view, STEPS.find(z => z > view.z + .01) ?? CLOSEST);
export const farther = view => zoomTo(view, STEPS.findLast(z => z < view.z - .01) ?? 1);

export const css = ({ z, x, y }) => (z === 1 ? '' : `translate(${x * 100}%, ${y * 100}%) scale(${z})`);
