// "The man who sued himself" (Robert Lee Brock, 1995): shots timed to the narration, cameras, punches.
// Frame 1: the same man at the plaintiff's and the defendant's table. The end ("he lost... to himself") loops to frame 1.
import WORDS from "./words.json";
import type { LightName } from "./lights";
export const FPS = 30;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export type Word = { w: string; s: number; e: number };
export const W = WORDS as Word[];
export const wf = (i: number) => Math.round(W[i].s * FPS);
export const TOTAL = Math.round(W[W.length - 1].e * FPS) + 4;

// ---------------- places ----------------
export const COURT: V3 = [0, 0, 0];        // the courtroom (photo dome: a columned hall) + judge's bench, two counsel tables, flag
export const CELL: V3 = [1000, 0, 0];      // his prison cell (built: concrete walls, bars, cot, steel desk, barred window)
export const ALLEY: V3 = [2000, 0, 0];     // the street at night (photo dome: an old alley, darkened) + street lamp, police lights
export const BENCH: V3 = [0, 0, -2.3];     // the judge's bench
export const PLT: V3 = [-0.45, 0, 0.35];   // the plaintiff's table (him)
export const DEF: V3 = [0.45, 0, 0.35];    // the defendant's table (also him)

// ---------------- shots ----------------
export type SetName = "court" | "cell" | "alley";
export type ShotDef = { id: number; a: number; b: number; light: LightName; set: SetName };
const S = (id: number, a: number, b: number, set: SetName, light: LightName = "warm"): ShotDef => ({ id, a, b, set, light });
export const SHOTS: ShotDef[] = [
  S(1, 0, wf(13), "court"),            // HOOK: the same man at both tables, plaintiff and defendant
  S(2, wf(13), wf(14), "court"),       // "Himself.": he points at himself across the aisle
  S(3, wf(14), wf(28), "cell", "cool"),// in prison, 23 years (tally marks)... and a theory
  S(4, wf(28), wf(38), "alley", "night"), // one night he got drunk... arrested
  S(5, wf(38), wf(45), "cell", "cool"),// "violated his own rights" (behind bars, outraged)
  S(6, wf(45), wf(53), "cell", "cool"),// he writes a seven-page lawsuit by hand
  S(7, wf(53), wf(58), "court"),       // plaintiff: him. defendant: also him.
  S(8, wf(58), wf(63), "court"),       // the damages: five million dollars
  S(9, wf(63), wf(71), "cell", "cool"),// one problem: he was broke (empty pockets)
  S(10, wf(71), wf(81), "court"),      // he asks the state to pay himself for him
  S(11, wf(81), wf(96), "court"),      // the judge: "an innovative approach"... DISMISSED, "totally ludicrous"
  S(12, wf(96), TOTAL, "court"),       // he lost... to himself (the loop back to frame 1)
];
SHOTS.sort((a, b) => a.a - b.a);
export const SCENE_START = 0;
export const SCENE_END = TOTAL;
export const shotById = (id: number) => SHOTS.find((s) => s.id === id)!;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
/** the gavel comes down on "threw it out" */
export const GAVEL = wf(90) - 2;
export const STAMPS: [number, number, string][] = [];

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const easeQ = (u: number) => { const x = clamp01(u); return x < 0.5 ? 8 * x ** 4 : 1 - 8 * (1 - x) ** 4; };
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i]; if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), (k.dur ?? 24) <= 8 ? easeQ((f - k.f) / (k.dur ?? 24)) : glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const at = (set: V3, pos: V3, look: V3, fov: number, f0 = 0, push = 0.0014, drift = 0.004) => (f: number): Shot => {
  const P = add(set, pos), L = add(set, look), u = Math.max(0, f - f0), k = Math.min(0.3, u * push * 1.8);
  const dx = L[0] - P[0], dz = L[2] - P[2], dl = Math.hypot(dx, dz) || 1, sd = (Math.floor(f0 / 7) % 2 ? 1 : -1) * Math.min(0.45, u * drift);
  return { pos: [P[0] + (L[0] - P[0]) * k - sd * dz / dl, P[1] + (L[1] - P[1]) * k, P[2] + (L[2] - P[2]) * k + sd * dx / dl], look: L, fov, roll: 0 };
};
const C = COURT, Ce = CELL, A = ALLEY;
const KEYS: Record<number, Key[]> = {
  1: [{ f: 0, s: at(C, [0, 1.7, -1.85], [0, 1.0, 0.5], 56, 0, 0.0004, 0) }],
  2: [{ f: wf(13), s: at(C, [0, 1.6, -1.8], [0, 1.15, 0.5], 54, wf(13), 0.001, 0) }],
  3: [{ f: wf(14), s: at(Ce, [0.6, 1.55, 1.45], [-0.35, 1.15, -1.0], 62, wf(14), 0.0012) }],
  4: [{ f: wf(28), s: at(A, [0.3, 1.45, 3.9], [0.3, 1.1, 0.5], 54, wf(28), 0.0008, 0) }],
  5: [{ f: wf(38), s: at(Ce, [0, 1.45, 3.0], [0, 1.2, 0.6], 44, wf(38), 0.0016) }],
  6: [{ f: wf(45), s: at(Ce, [-0.3, 1.55, 1.45], [0.6, 1.0, -0.45], 56, wf(45), 0.0012) }],
  7: [{ f: wf(53), s: at(C, [0, 1.65, -1.8], [0, 1.0, 0.5], 56, wf(53), 0.0004, 0) }],
  8: [{ f: wf(58), s: at(C, [-0.3, 1.55, -1.75], [-0.45, 1.25, 0.4], 48, wf(58), 0.0008) }],
  9: [{ f: wf(63), s: at(Ce, [0, 1.45, 1.5], [0, 1.05, -0.4], 60, wf(63), 0.0012) }],
  10: [{ f: wf(71), s: at(C, [0.1, 1.55, -1.8], [0, 1.1, 0.4], 54, wf(71), 0.0014) }],
  11: [{ f: wf(81), s: at(C, [0, 1.75, 0.9], [0, 1.55, -2.3], 46, wf(81), 0.0016) },
    { f: GAVEL - 8, cut: true, s: at(C, [0.85, 1.6, -1.35], [0.55, 1.36, -2.05], 34, GAVEL - 8, 0.0005, 0) },
    { f: GAVEL + 9, cut: true, s: at(C, [0, 1.75, 0.6], [0, 1.55, -2.3], 46, GAVEL + 9, 0.0012) }],
  12: [{ f: wf(96), s: at(C, [0, 1.7, -1.85], [0, 1.0, 0.5], 56, wf(96), 0.0004, 0) }],
};
const PUNCH: [number, number][] = [[wf(12), 0.1], [wf(13), 0.14], [wf(20), 0.1], [wf(37), 0.14], [wf(44), 0.12], [wf(57), 0.12], [wf(60), 0.14], [wf(70), 0.14], [wf(87), 0.1]];
const punchK = (id: number, f: number) => { const s = shotById(id); let k = 1; for (const [p, a] of PUNCH) if (p >= s.a && p < s.b && f >= p) k *= 1 - a * Math.min(1, ((f - p) / 5) ** 0.7); return k; };
const run2 = (id: number, f: number) => { const c = run(KEYS[id], f); return { ...c, fov: c.fov * punchK(id, f) }; };
const nz = (f: number, s: number) => Math.sin(f * 2.1 + s) * 0.6 + Math.sin(f * 3.7 + s * 2.3) * 0.4;
const shake = (f: number) => { let a = 0; for (const k of [GAVEL]) if (f >= k && f < k + 12) a += 0.9 * Math.exp(-(f - k) / 3); return a; };
export const WHIPS: [number, number][] = [];
export const whipAt = (f: number) => { for (const [a, n] of WHIPS) if (f >= a && f < a + n) return Math.sin(Math.PI * (f - a + 0.5) / n); return 0; };
export const baseCam = (id: number, f: number): Cam => run2(id, f);
export const camAt = (id: number, f: number): Cam => {
  const c = run2(id, f), a = shake(f);
  if (a < 0.001) return c;
  const d = 0.03 * a;
  return { ...c, pos: [c.pos[0] + d * nz(f, 1), c.pos[1] + d * nz(f, 2), c.pos[2] + d * nz(f, 3)], look: [c.look[0] + d * nz(f, 4), c.look[1] + d * nz(f, 5), c.look[2] + d * nz(f, 6)], roll: c.roll + 0.025 * a * nz(f, 7) };
};
export type Dof = { cInf: number; focus?: (f: number) => V3 };
export const dofAt = (_f: number, shot?: number): Dof => (shot === 8 || shot === 2 ? { cInf: 6 } : { cInf: 3 });
