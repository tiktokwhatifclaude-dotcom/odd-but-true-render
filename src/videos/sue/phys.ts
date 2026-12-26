// secondary motion for the toon characters: damped springs driven by the inertial pseudo-force of the root motion.
// Deterministic (re-integrated per frame from the last few seconds), so frames can render in any order.
import type { Phys } from "./toon";

/** displacement of a damped spring x'' + 2*zeta*w*x' + w^2*x = drive(t), at rest 4 s before t */
export const spring = (drive: (t: number) => number, t: number, freq: number, zeta: number, dt = 1 / 240) => {
  const w = 2 * Math.PI * freq; let x = 0, v = 0;
  for (let tt = t - 4; tt < t; tt += dt) { const a = drive(tt) - 2 * zeta * w * v - w * w * x; v += a * dt; x += v * dt; }
  return x;
};
/** second derivative by central difference */
export const acc = (f: (t: number) => number, t: number, h = 1 / 120) => (f(t + h) - 2 * f(t) + f(t - h)) / (h * h);

export type Root = { x: (t: number) => number; y: (t: number) => number }; // screen px (y down), relative to the card scale
/** tuned gains: px/s^2 of root acceleration -> u units / degrees / fraction on the card */
export const physAt = (r: Root, t: number, sc: number, kick?: (t: number) => number): Phys => {
  const ax = (q: number) => -acc(r.x, q) / sc, ay = (q: number) => -acc(r.y, q) / sc + (kick ? kick(q) : 0);
  return {
    lean: 0.38 * spring(ax, t, 1.6, 0.42),    // deg: the upper body keeps going when the feet stop
    hdx: 0.46 * spring(ax, t, 2.6, 0.32),     // u: head lags, then overshoots
    hdy: 0.35 * spring(ay, t, 3.0, 0.30),     // u: head dips on landings and footfalls
    belly: 0.0055 * spring(ay, t, 4.2, 0.16), // fraction: belly wobble, lightly damped
    arm: 0.55 * spring(ax, t, 1.8, 0.30),     // u: hands trail and follow through
  };
};
