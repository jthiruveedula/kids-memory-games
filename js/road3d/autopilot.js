// A tidy driver that uses only the controls a child has. Used to prove every town can be driven.
import { line, locate, turnKind, onward, SPACING, MID, TURN, STOPLINE } from './net.js';
import { follow, halt } from './drive.js';
import { CAR } from './physics.js';
import { lightFor } from './rules.js';

export function createPilot(sim) {
  let plan = null;
  let tapped = 0;
  return function controls() {
    const { net, car } = sim;
    const where = locate(net, car.x, car.z, car.h);
    const go = { steer: 0, go: true, stop: false, back: false };
    if (sim.done) return { ...go, go: false, stop: true };
    if (where && !where.inside && !(plan && plan.to === where.from && where.along < TURN + 0.5)) {
      if (!plan || plan.from !== where.from || plan.to !== where.to) {
        const path = sim.path();
        const next = path?.[2] ?? onward(net, where.from, where.to)[0];
        plan = { from: where.from, to: where.to, next, pts: line(net, [where.from, where.to, next], Math.max(0, where.along - 2)) };
      }
    }
    const aimed = sim.mode === 'free' && plan;
    const out = { ...go, steer: aimed ? follow(car, plan.pts) : 0 };
    if (where && !where.inside) {
      const goal = sim.goals.some(g => (g.a === where.from && g.b === where.to) || (g.b === where.from && g.a === where.to));
      let slow = goal && where.along < MID + 1.5 ? MID - where.along : null;
      // Slow down before a turn, and wait at a red light.
      const turning = plan && plan.to === where.to && turnKind(net, plan.from, plan.to, plan.next) !== 'straight';
      if (sim.mode === 'free' && turning && where.along > SPACING - 18 && car.v > 3) { out.go = false; out.stop = car.v > 3.6; }
      const reach = where.along + CAR.length / 2;
      if (sim.town.lights.includes(where.to) && reach <= SPACING - STOPLINE && lightFor(net, where.from, where.to, sim.time) !== 'green') {
        const d = SPACING - STOPLINE - reach - 0.3;
        if (slow == null || d < slow) slow = d;
      }
      if (slow != null && slow < car.v * car.v / 4 + 2.5) Object.assign(out, halt(car.v, slow));
      // Guided cars are told which way to turn, one tap at a time.
      if (sim.mode === 'guide' && plan && plan.to === where.to && where.along > 9) {
        const way = turnKind(net, plan.from, plan.to, plan.next);
        const want = way === 'straight' || sim.indicator === way ? 0 : way === 'right' ? 1 : -1;
        tapped = tapped ? 0 : want;
        out.steer = tapped;
      }
    }
    return out;
  };
}
