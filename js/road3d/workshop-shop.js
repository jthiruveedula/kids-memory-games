// The workshop and its parts: room, lift, big wheel with nuts, brakes and engine bay. Pure meshes.
import { Mesh, GLOW } from './geom.js';
import { move, rotZ } from './math.js';
import { COL, PAINT } from './palette.js';
import { WHEEL_R } from './car-model.js';

export const NUT_R = 0.19;       // how far the nuts sit from the middle of the wheel
export const BAY = [30, 0, 0];   // the engine bay is its own bench, well away from the lift

const made = fn => { const m = new Mesh(); fn(m); return m; };
// A round thing whose axle lies along x.
const axle = (m, x0, x1, r, colour, shine = 0, sides = 20) => m.put(rotZ(-Math.PI / 2), n => n.tube(0, 0, x0, x1, r, r, colour, sides, shine));
const disc = (m, x, r, colour, shine = 0, sides = 24) => {
  for (let i = 0; i < sides; i++) {
    const a = i / sides * Math.PI * 2, b = (i + 1) / sides * Math.PI * 2;
    m.tri([x, 0, 0], [x, Math.cos(a) * r, Math.sin(a) * r], [x, Math.cos(b) * r, Math.sin(b) * r], colour, shine);
  }
};

export const room = () => made(m => {
  m.slab(-7, -7, 7, 7, 0, COL.pave);
  // Painted bay lines on the floor.
  for (const x of [-1.9, 1.9]) m.slab(x - 0.05, -2.7, x + 0.05, 2.7, 0.004, COL.lineY);
  m.box(-4.2, 2.2, 0, 0.3, 4.4, 14, COL.walls[0]);
  m.box(0, 2.2, -5.6, 14, 4.4, 0.3, COL.walls[3]);
  m.box(-4.03, 0.25, 0, 0.06, 0.5, 14, COL.stone);
  // Tool board with spanners and a spare tyre rack.
  m.box(-4.0, 1.8, -1.2, 0.1, 1.5, 2.6, COL.soil);
  for (let i = 0; i < 6; i++) {
    const z = -2.25 + i * 0.42, len = 0.5 + i * 0.07;
    m.box(-3.93, 2.1 - len / 2, z, 0.05, len, 0.07, COL.chrome, 1);
    m.box(-3.93, 2.16, z, 0.05, 0.14, 0.18, COL.chrome, 1);
  }
  m.box(-3.6, 0.45, 2.2, 0.8, 0.9, 1.6, PAINT.red, 0.5);
  for (let i = 0; i < 3; i++) m.box(-3.19, 0.25 + i * 0.25, 2.2, 0.03, 0.05, 1.3, COL.chrome, 1);
  for (const [x, z] of [[-3.3, -4.4], [-2.3, -4.6]]) for (let i = 0; i < 3; i++) m.tube(x, z, i * 0.26, i * 0.26 + 0.24, 0.4, 0.4, COL.tyre, 18, 0.15);
});

// A scissor lift: floor plates that stay put, a deck under each sill, and crossed legs that open
// between them, so the raised car is always standing on something.
export const LEG = 1.5;          // length of one scissor leg
export const LIFT_X = 0.68;      // how far each side of the lift sits from the middle of the car
export const liftBase = () => made(m => {
  for (const x of [-LIFT_X, LIFT_X]) {
    m.box(x, 0.025, 0, 0.3, 0.05, 1.7, COL.dark, 0.3);
    m.box(x, 0.052, 0.9, 0.3, 0.02, 0.1, COL.lineY, 0.4);
    m.box(x, 0.052, -0.9, 0.3, 0.02, 0.1, COL.lineY, 0.4);
  }
});
// Drawn at the lift's height: the deck and the rubber blocks the sills rest on.
export const liftDeck = () => made(m => {
  for (const x of [-LIFT_X, LIFT_X]) {
    m.box(x, 0.29, 0, 0.3, 0.09, 1.7, COL.lineY, 0.5);
    for (const z of [-0.6, 0.6]) m.box(x, 0.355, z, 0.26, 0.05, 0.24, COL.tyre, 0.15);
  }
});
export const liftLeg = () => made(m => {
  m.box(0, 0, 0, 0.07, 0.09, LEG, PAINT.sea, 0.6);
  for (const z of [-LEG / 2, 0, LEG / 2]) m.put(move(0, 0, z), n => axle(n, -0.05, 0.05, 0.05, COL.chrome, 1, 10));
});
// A parts tray on a stand: nuts and bolts wait in it. The stem is one metre, scaled to fit.
export const tray = () => made(m => {
  m.box(0, -0.02, 0, 0.2, 0.03, 0.74, COL.stone, 0.5);
  for (const x of [-0.1, 0.1]) m.box(x, 0.005, 0, 0.02, 0.04, 0.74, PAINT.red, 0.5);
});
export const stem = () => made(m => {
  m.tube(0, 0, 0, 1, 0.03, 0.03, COL.chrome, 10, 0.9);
});

export const chock = () => made(m => {
  const a = [-0.17, 0, -0.16], b = [0.17, 0, -0.16], c = [0.17, 0, 0.14], d = [-0.17, 0, 0.14], e = [-0.17, 0.22, -0.16], f = [0.17, 0.22, -0.16];
  m.quad(d, c, f, e, COL.lineY, 0.3);
  m.quad(b, a, e, f, COL.amber, 0.3);
  m.tri(b, f, c, COL.amber, 0.3);
  m.tri(a, d, e, COL.amber, 0.3);
});

// The wheel being worked on: a fat tyre on a bright steel rim with holes for the studs. Hub face is +x.
export const bigWheel = () => made(m => {
  const R = WHEEL_R, sides = 28;
  const ring = (x, r) => Array.from({ length: sides }, (_, j) => [x, Math.cos(j / sides * Math.PI * 2) * r, Math.sin(j / sides * Math.PI * 2) * r]);
  m.loft([ring(-0.13, R * 0.74), ring(-0.14, R * 0.9), ring(-0.07, R), ring(0.07, R), ring(0.14, R * 0.9), ring(0.13, R * 0.74)], () => [COL.tyre, 0.12]);
  m.loft([ring(0.13, R * 0.74), ring(0.155, R * 0.7), ring(0.11, R * 0.66)], () => [COL.chrome, 1]);
  disc(m, 0.11, R * 0.66, COL.stone, 0.6, sides);
  disc(m, -0.12, R * 0.74, COL.dark, 0, sides);
  axle(m, 0.11, 0.135, 0.075, COL.chrome, 1);
  disc(m, 0.135, 0.075, COL.chrome, 1);
});

// A wheel nut, built about its own middle: a six sided nut with a washer.
export const nut = (colour = COL.chrome) => made(m => {
  axle(m, 0, 0.015, 0.062, COL.dark, 0.3, 14);
  disc(m, 0.015, 0.062, COL.dark, 0.3, 14);
  axle(m, 0.015, 0.07, 0.048, colour, 1, 6);
  disc(m, 0.07, 0.048, colour, 1, 6);
  disc(m, 0.072, 0.018, COL.dark, 0.2, 10);
});

export const hub = () => made(m => {
  // A solid brake disc standing clear of the arch: bright face, darker middle, hub boss.
  axle(m, -0.02, 0.04, 0.27, COL.stone, 0.9);
  disc(m, 0.04, 0.27, COL.chrome, 0.4);
  disc(m, 0.043, 0.15, COL.dark, 0.3);
  disc(m, -0.02, 0.27, COL.dark);
  axle(m, 0.04, 0.09, 0.09, COL.stone, 0.5);
  disc(m, 0.09, 0.09, COL.stone, 0.5);
});
export const stud = () => made(m => { axle(m, 0, 0.14, 0.022, COL.chrome, 1, 8); disc(m, 0.14, 0.022, COL.chrome, 1, 8); });

export const caliper = () => made(m => {
  m.box(-0.05, 0, 0, 0.16, 0.36, 0.14, PAINT.red, 0.6);
  m.box(0.035, 0, 0, 0.02, 0.2, 0.07, COL.dark, 0.3);
});
export const bolt = () => made(m => { axle(m, 0, 0.05, 0.035, COL.lineY, 1, 6); disc(m, 0.05, 0.035, COL.lineY, 1, 6); });
export const pad = thick => made(m => {
  m.box(0, 0, 0, 0.03, 0.22, 0.09, COL.chrome, 0.8);
  m.box(-0.015 - thick / 2, 0, 0, thick, 0.2, 0.08, thick > 0.02 ? COL.dark : COL.soil, 0.1);
});

// Engine bay, about BAY: x across (+x is the driver's side), z towards the front of the car.
export const bay = () => made(mesh => mesh.put(move(...BAY), m => {
  m.slab(-4, -3, 4, 3, 0, COL.pave);
  m.box(0, 0.2, 0, 1.9, 0.12, 1.3, COL.dark);
  m.box(0, 0.33, 0.68, 1.9, 0.38, 0.1, COL.stone, 0.4);
  m.box(0, 0.4, -0.68, 1.9, 0.52, 0.1, COL.stone, 0.4);
  for (const x of [-1.02, 1.02]) m.box(x, 0.36, 0, 0.16, 0.46, 1.46, [0, 0, 0], 0.7, GLOW.paint);
  // Grille and headlamps on the nose.
  for (let i = 0; i < 6; i++) m.box(-0.4 + i * 0.16, 0.33, 0.74, 0.1, 0.2, 0.02, COL.dark);
  for (const x of [-0.72, 0.72]) m.box(x, 0.36, 0.74, 0.24, 0.15, 0.04, COL.lamp, 1, GLOW.on);
  // Engine block with its rocker cover and hoses.
  m.box(0.02, 0.34, 0, 0.5, 0.2, 0.62, COL.stone, 0.6);
  m.box(0.02, 0.48, 0, 0.36, 0.1, 0.56, COL.chrome, 0.8);
  for (let i = 0; i < 4; i++) m.box(0.02, 0.54, -0.21 + i * 0.14, 0.3, 0.03, 0.05, COL.stone, 0.6);
  m.box(-0.35, 0.34, 0.45, 0.7, 0.08, 0.09, COL.tyre, 0.2);
  m.box(-0.32, 0.34, -0.45, 0.5, 0.07, 0.07, COL.tyre, 0.2);
  // Coolant tank (pale), washer bottle (blue), brake fluid.
  m.box(-0.62, 0.4, -0.2, 0.34, 0.28, 0.34, COL.frame, 0.8);
  m.box(-0.62, 0.36, -0.02, 0.26, 0.14, 0.01, PAINT.pink, 0.4);
  m.box(0.62, 0.38, 0.3, 0.3, 0.24, 0.3, PAINT.sea, 0.8);
  m.box(-0.62, 0.36, 0.3, 0.24, 0.2, 0.2, COL.lineY, 0.8);
  m.tube(-0.62, 0.3, 0.46, 0.5, 0.05, 0.05, COL.dark, 10, 0.3);
  // Battery tray.
  m.box(0.55, 0.28, -0.3, 0.56, 0.05, 0.4, COL.dark, 0.3);
}));

export const fluidCap = colour => made(m => {
  m.tube(0, 0, 0, 0.07, 0.1, 0.1, colour, 10, 0.5);
  m.box(0, 0.085, 0, 0.17, 0.03, 0.05, colour, 0.5);
});
export const neck = () => made(m => m.tube(0, 0, -0.05, 0, 0.07, 0.07, COL.dark, 12, 0.3));
export const dipstick = () => made(m => {
  m.box(0, 0.02, 0, 0.03, 0.5, 0.012, COL.chrome, 1);
  m.box(0, 0.3, 0, 0.13, 0.04, 0.04, COL.lineY, 0.6);
  m.box(0, 0.35, 0, 0.13, 0.04, 0.04, COL.lineY, 0.6);
  for (const x of [-0.055, 0.055]) m.box(x, 0.325, 0, 0.03, 0.06, 0.04, COL.lineY, 0.6);
  m.box(0, -0.2, 0, 0.034, 0.07, 0.016, COL.soil, 0.3);
});
// Each bottle differs in shape as well as colour.
export const bottle = f => made(m => {
  if (f === 'oil') {
    m.box(0, 0.19, 0, 0.26, 0.38, 0.14, PAINT.sun, 0.7);
    m.tube(0.07, 0, 0.38, 0.48, 0.045, 0.035, COL.dark, 8, 0.3);
  } else if (f === 'coolant') {
    m.tube(0, 0, 0, 0.36, 0.13, 0.13, PAINT.pink, 14, 0.7);
    m.tube(0, 0, 0.36, 0.46, 0.13, 0.04, PAINT.pink, 14, 0.7);
    m.tube(0, 0, 0.45, 0.49, 0.05, 0.05, COL.dark, 8, 0.3);
  } else {
    m.box(0, 0.17, 0, 0.3, 0.34, 0.18, PAINT.sea, 0.7);
    m.box(0, 0.4, 0, 0.18, 0.12, 0.06, PAINT.sea, 0.7);
    m.tube(0.11, 0, 0.34, 0.46, 0.035, 0.03, COL.white, 8, 0.3);
  }
});
export const stream = colour => made(m => m.tube(0, 0, -0.3, 0, 0.02, 0.02, colour, 8, 0.8));

export const battery = old => made(m => {
  m.box(0, 0.14, 0, 0.5, 0.26, 0.34, old ? COL.seat : COL.dark, 0.4);
  m.box(0, 0.29, 0, 0.5, 0.04, 0.34, COL.stone, 0.4);
  m.box(0, 0.16, 0.175, 0.3, 0.12, 0.01, old ? COL.soil : PAINT.leaf, 0.3);
  for (const x of [-0.17, 0.17]) m.tube(x, 0, 0.31, 0.37, 0.03, 0.03, COL.chrome, 8, 1);
});
// Battery clamps: red has a plus on top, black a minus, so colour is never the only sign.
export const clamp = plus => made(m => {
  const colour = plus ? COL.red : COL.dark;
  m.tube(0, 0, 0, 0.07, 0.065, 0.065, colour, 14, 0.5);
  m.box(0, 0.076, 0, 0.09, 0.012, 0.025, COL.white, 0.3);
  if (plus) m.box(0, 0.077, 0, 0.025, 0.012, 0.09, COL.white, 0.3);
  m.box(0, 0.03, -0.13, 0.04, 0.035, 0.2, colour, 0.4);
});

// The bonnet, hinged at its back edge (z = 0 here) and reaching forward.
export const bonnet = () => made(m => {
  m.box(0, 0.02, 0.68, 1.9, 0.04, 1.36, [0, 0, 0], 0.8, GLOW.paint);
  m.box(0, -0.005, 0.68, 1.7, 0.012, 1.18, COL.dark, 0.2);
  // Two creases, a badge at the nose and the shadow gap at the scuttle, so shut it still reads as a bonnet.
  for (const x of [-0.46, 0.46]) m.box(x, 0.048, 0.66, 0.05, 0.02, 1.12, COL.chrome, 0.9);
  m.tube(0, 1.22, 0.04, 0.065, 0.09, 0.09, COL.chrome, 16, 1);
  m.box(0, 0.045, 0.08, 1.6, 0.012, 0.07, COL.dark, 0.2);
});

export const torqueWrench = () => made(m => {
  axle(m, 0, 0.09, 0.05, COL.chrome, 1, 10);
  m.box(0.07, -0.02, 0.24, 0.05, 0.06, 0.42, COL.chrome, 1);
  m.box(0.07, -0.02, 0.5, 0.07, 0.08, 0.16, COL.dark, 0.3);
  m.box(0.1, -0.02, 0.36, 0.02, 0.045, 0.09, COL.lineY, 0.5, GLOW.on);
});

export const puff = () => made(m => m.ball(0, 0, 0, 0.09, 0.08, 0.09, COL.white, 8, 6, 0, GLOW.on));
