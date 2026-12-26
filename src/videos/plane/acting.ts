// Acting layer v2 (shared): Rick-style performance beats for the toon cast.
// On every beat the character settles into a new ATTITUDE (head tilt, upper-body lean, eye dart, nod / dip),
// may throw an arm GESTURE that fits the mood, and its FACE moves to another member of the same mood family.
// Changes land ~2 f before the beat, ease in over 4 f and settle with a springy overshoot.
import type { Expr, FrontOpts } from "./toon";

export type Gesture = "point" | "flail" | "rub" | "cross" | "hooray" | "relax";
export type Beat = { f: number; mood: Expr; stress?: boolean; gesture?: Gesture | null; big?: boolean };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const sm = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };

/** mood families: the face changes inside the mood on each beat */
export const FAMILY: Partial<Record<Expr, Expr[]>> = {
  neutral: ["neutral", "blank", "curious", "skeptic", "smile"],
  smile: ["smile", "smile_closed", "cheeky", "smug", "joy"],
  grin: ["grin", "joy", "smile_closed", "cheeky", "relief"],
  laugh: ["laugh", "grin", "relief_open"],
  nervous: ["nervous", "uhoh", "sheepish", "pained", "stunned"],
  shock: ["shock", "gasp", "stunned"],
  stern: ["stern", "grumpy", "gritted", "determined", "skeptic"],
  sad: ["sad", "nervous", "pained"],
  pained: ["pained", "gritted", "uhoh"],
  relief: ["relief", "smile_closed", "joy"],
};
/** gestures that read for each mood (picked when a beat is stressed and has no explicit gesture) */
const MOOD_GESTURES: Partial<Record<Expr, Gesture[]>> = { // no thumbs-up: at our hand size the raised thumb reads as a rude finger
  neutral: ["point", "relax", "cross"], smile: ["relax", "point", "hooray"], grin: ["hooray", "relax"], laugh: ["hooray"],
  nervous: ["rub", "flail"], shock: ["flail", "hooray"], stern: ["cross", "point"], sad: ["rub"], pained: ["rub", "flail"], relief: ["relax", "hooray"],
};
export const variantOf = (i: number, base: Expr, n: number): Expr => {
  const fam = FAMILY[base]; if (!fam || n <= 0) return base;
  let k = Math.floor(hh(i * 53 + n, 21) * fam.length); const prev = n === 1 ? 0 : Math.floor(hh(i * 53 + n - 1, 21) * fam.length);
  if (k === prev) k = (k + 1) % fam.length;
  return fam[k];
};
/** springy ease: target in 4 f, ~15 % overshoot, settled by ~10 f */
export const settle = (n: number) => n <= 0 ? 0 : n < 4 ? sm(n / 4) * 1.15 : 1 + 0.15 * Math.exp(-(n - 4) / 2.4) * Math.cos((n - 4) * 0.85);

export type Performance = { head: number; lean: number; look: number; dip: number; bounce: number; belly: number; expr: Expr; pose?: Gesture; poseK: number; swaps: number[] };

/** frame-stepped damped spring chasing target(fr) (deterministic: simulated from 90 f back at 4 substeps/frame) */
const springTo = (target: (fr: number) => number, f: number, freq: number, zeta: number) => {
  const w = 2 * Math.PI * freq, dt = 1 / 120; let x = target(f - 90), v = 0;
  for (let fr = f - 90; fr < f; fr += 0.25) { const a = w * w * (target(fr) - x) - 2 * zeta * w * v; v += a * dt; x += v * dt; }
  return { x, v };
};

/** the performance at frame f for character i, from its beat list (beats sorted by f). amp scales the body acting, wig the wobble. */
export const perform = (i: number, f: number, beats: Beat[], amp = 1, lead = 2, wig = 1): Performance => {
  // ---- discrete beat targets (what the character settles into after each beat) ----
  type Tg = { at: number; head: number; lean: number; look: number; dip: number; expr: Expr; pose?: Gesture; until: number };
  const tg: Tg[] = []; let n = 0, lastMood: Expr | null = null;
  beats.forEach((b, k) => {
    n = b.mood === lastMood ? n + 1 : 0; lastMood = b.mood;
    const r = (s: number) => hh(i * 97 + k * 13, s), side = (k % 2 ? 1 : -1) * (r(1) < 0.8 ? 1 : -1), big = b.big ? 1.6 : 1;
    const gl = MOOD_GESTURES[b.mood] ?? ["point"];
    const g = b.gesture === null ? undefined : b.gesture ?? ((b.big || (b.stress && r(9) < 0.35)) && r(7) < 0.7 ? gl[Math.floor(r(8) * gl.length)] : undefined);
    const next = beats[k + 1], at = b.f - lead - 3;
    tg.push({ at, head: amp * big * side * (4 + 5 * r(2)), lean: amp * big * side * (2 + 2.5 * r(3)) * (r(4) < 0.7 ? 1 : -0.6),
      look: r(5) < 0.25 ? (r(6) < 0.5 ? -0.6 : 0.6) : 0, dip: b.stress ? 0.8 * amp * big : 0.3 * amp, expr: variantOf(i, b.mood, n), pose: g,
      until: next ? Math.max(at + 16, next.f - lead - 3) : at + 40 });
  });
  const cur = (fr: number) => { let c: Tg | null = null; for (const t of tg) if (fr >= t.at) c = t; return c; };
  const T = (key: "head" | "lean", fr: number) => { const c = cur(fr); return c ? c[key] : 0; };
  // ---- springs: everything overshoots and wobbles before it settles (rubbery, Rick-style over-animation) ----
  const sway = (fr: number) => Math.sin(fr * 0.11 + i) * 0.25 * wig;             // slow weight shift even between beats
  const head = springTo((fr) => T("head", fr) + sway(fr), f, 2.5, 0.3 / Math.max(0.5, wig)).x;
  const lean = springTo((fr) => T("lean", fr) + 0.5 * sway(fr), f, 2.0, 0.32 / Math.max(0.5, wig)).x;
  // a beat "drops" the body: target dips for 3 f then releases -> the spring bounces it back up past rest
  const dipT = (fr: number) => { const c = cur(fr); return c && fr - c.at < 3 ? c.dip : 0; };
  const bs = springTo(dipT, f, 3.2, 0.26 / Math.max(0.5, wig));
  // belly jiggle rides on the bounce velocity
  const belly = 0.06 * wig * springTo((fr) => -springTo(dipT, fr, 3.2, 0.2).v * 0.02, f, 5.5, 0.12).x;
  // gesture: arm springs in (overshoots ~20 %), holds, springs out
  const c = cur(f), poseOn = (fr: number) => { const q = cur(fr); return q && q.pose && fr < q.until ? 1 : 0; };
  let pose: Gesture | undefined; for (const t of tg) if (t.at <= f && t.pose && f < t.until + 12) pose = t.pose;
  const poseK = pose ? Math.max(0, springTo(poseOn, f, 3.0, 0.3 / Math.max(0.5, wig)).x) : 0;
  return { head, lean, look: c ? (f - c.at >= 3 ? c.look : 0) : 0, dip: bs.x, bounce: bs.x, belly, expr: c ? c.expr : (beats[0]?.mood ?? "neutral"),
    pose, poseK, swaps: tg.map((t) => t.at + 1) };
};
/** fold a performance into FrontOpts (adds to the shot's own head tilt / lean; keeps an authored pose) */
export const applyFront = (fo: FrontOpts, p: Performance, u = 1): FrontOpts => ({
  ...fo, expr: p.expr, headTilt: (fo.headTilt ?? 0) + p.head * u, tilt: (fo.tilt ?? 0) + p.lean * u, look: p.look || fo.look,
  ...(fo.pose ? {} : p.pose && p.poseK > 0 ? { pose: p.pose, poseK: Math.min(1, p.poseK), rub: (fo.rub ?? 0) } : {}),
  phys: { ...(fo.phys ?? {}), hdy: (fo.phys?.hdy ?? 0) + 6 * p.dip, belly: (fo.phys?.belly ?? 0) + p.belly },
});
