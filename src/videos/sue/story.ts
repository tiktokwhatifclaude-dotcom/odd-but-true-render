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
export const PLT: V3 = [-0.55, 0, 0.35];   // the plaintiff's table (him)
export const DEF: V3 = [0.55, 0, 0.35];    // the defendant's table (also him)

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
/** scene changes: zoom-through crossfades between places; in the same place there is no cut, the camera carries on (CONT) */
export const DISSOLVE = new Set([3, 4, 5, 6, 7, 9, 10, 12]);
export const CONT = new Set([2, 8, 11]);
const DIS = 8;
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  const cur = shotAt(f), i = SHOTS.indexOf(cur);
  if (DISSOLVE.has(cur.id) && i > 0 && f < cur.a + DIS) return [{ id: SHOTS[i - 1].id, alpha: 1 }, { id: cur.id, alpha: smooth((f - cur.a + 1) / DIS) }];
  return [{ id: cur.id, alpha: 1 }];
};
/** the drunk walk in the alley (shot 4) */
export const DRUNK: [V3, V3] = [[-1.4, 0, 0.8], [0.2, 0, 0.65]];
export const drunkX = (f: number) => { const u = clamp01((f - wf(29)) / (wf(35) - wf(29))); return DRUNK[0][0] + (DRUNK[1][0] - DRUNK[0][0]) * u; };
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
const c = (set: V3, pos: V3, look: V3, fov: number, roll = 0) => (): Shot => ({ pos: add(set, pos), look: add(set, look), fov, roll });
const KEYS: Record<number, Key[]> = {
  // HOOK: close on him at the plaintiff's table, glaring across the aisle; he points at "the person" -> one slow pull back that reveals
  // who is at the defendant's table: him
  1: [{ f: 0, s: (f) => ({ pos: add(C, [0.75, 1.42 - 0.004 * f, -1.55 + 0.01 * f]), look: add(C, [0.55, 1.36, -2.05]), fov: 34, roll: 0 }) },
    { f: 13, dur: 10, s: c(C, [-0.05, 1.45, -0.95], [-0.42, 1.42, 0.35], 46) },
    { f: 24, dur: 26, s: c(C, [-0.2, 1.42, -0.85], [-0.48, 1.35, 0.35], 42) },
    { f: wf(8), dur: 8, s: c(C, [0.2, 1.45, -0.85], [0.47, 1.38, 0.35], 42) },
    { f: wf(10) + 2, dur: 30, s: c(C, [1.55, 1.55, -1.35], [-0.1, 1.25, 0.35], 56) }],
  2: [{ f: wf(13), s: c(C, [1.55, 1.55, -1.35], [-0.1, 1.25, 0.35], 56) }, { f: wf(13) + 1, dur: 16, s: c(C, [1.35, 1.5, -1.1], [-0.1, 1.3, 0.35], 52) }],
  3: [{ f: wf(14), s: c(Ce, [0.35, 1.45, 3.0], [-0.4, 1.0, -0.9], 50) }, { f: wf(14) + 2, dur: 120, s: c(Ce, [0.2, 1.4, 2.05], [-0.4, 1.0, -0.9], 46) }],
  // the alley: tracking alongside his drunk walk under the street lamp; the officer walks into frame
  4: [{ f: wf(28), s: (f) => ({ pos: add(A, [drunkX(f) + 0.4, 1.35, 3.7]), look: add(A, [drunkX(f) + 0.2, 1.15, 0.6]), fov: 50, roll: 0 }) },
    { f: wf(35) - 4, dur: 20, s: c(A, [0.75, 1.4, 3.6], [0.55, 1.2, 0.65], 48) }],
  // behind bars: close on him gripping the bars, pulling slowly back
  5: [{ f: wf(38), s: c(Ce, [0.09, 1.5, 2.3], [0.09, 1.45, 1.3], 40) }, { f: wf(38) + 2, dur: 80, s: c(Ce, [0.12, 1.45, 3.2], [0.09, 1.35, 1.1], 46) }],
  // writing the lawsuit: inside the cell over his shoulder at the desk, slow push
  6: [{ f: wf(45), s: c(Ce, [-0.15, 1.35, 1.25], [0.75, 0.95, -0.35], 48) }, { f: wf(45) + 2, dur: 76, s: c(Ce, [0.15, 1.3, 0.85], [0.75, 0.95, -0.35], 42) }],
  // "Plaintiff: him." on him -> "Defendant: also him." a smooth pan across the aisle to... him
  7: [{ f: wf(53), s: c(C, [-0.25, 1.45, -1.3], [-0.42, 1.37, 0.35], 46) }, { f: wf(55), dur: 26, s: c(C, [0.25, 1.45, -1.3], [0.42, 1.37, 0.35], 46) }],
  // the damages: push in on the plaintiff rubbing his hands -> pan to the defendant sweating
  8: [{ f: wf(58), s: c(C, [-0.25, 1.45, -1.2], [-0.42, 1.4, 0.35], 46) }, { f: wf(58) + 2, dur: 40, s: c(C, [-0.3, 1.45, -0.85], [-0.42, 1.45, 0.35], 42) },
    { f: wf(62), dur: 16, s: c(C, [0.45, 1.45, -0.85], [0.6, 1.45, 0.35], 42) }],
  // broke: outside the bars, he turns his pockets out
  9: [{ f: wf(63), s: c(Ce, [0.27, 1.4, 2.9], [0.27, 1.0, 0.2], 48) }, { f: wf(63) + 2, dur: 60, s: c(Ce, [0.27, 1.35, 2.3], [0.27, 1.0, 0.2], 44) }],
  // he asks the state to pay: a two-shot of him and the state's lawyer across the aisle, slow push
  10: [{ f: wf(71), s: c(C, [1.55, 1.55, -1.35], [-0.1, 1.25, 0.35], 56) }, { f: wf(71) + 2, dur: 76, s: c(C, [1.3, 1.5, -1.05], [-0.1, 1.3, 0.35], 52) }],
  // the judge: low angle, slow push while he speaks; the gavel slams (close); back on him for "totally ludicrous"
  11: [{ f: wf(81), s: c(C, [0.2, 1.3, 0.6], [0, 1.6, -2.3], 46) }, { f: wf(81) + 2, dur: 60, s: c(C, [0.1, 1.35, -0.1], [0, 1.6, -2.3], 44) },
    { f: GAVEL - 8, cut: true, s: c(C, [0.85, 1.6, -1.35], [0.55, 1.36, -2.05], 34) },
    { f: GAVEL + 9, cut: true, s: c(C, [0.1, 1.4, -0.4], [0, 1.65, -2.3], 42) }],
  // he lost: the two-shot again, then the slow push back to the plaintiff, where frame 1 begins
  12: [{ f: wf(96), s: c(C, [1.55, 1.55, -1.35], [-0.1, 1.25, 0.35], 56) }, { f: wf(100) - 6, dur: 40, s: c(C, [-0.1, 1.45, -0.95], [-0.42, 1.42, 0.35], 44) }],
};
const push = (c: Cam, k: number): Cam => ({ ...c, pos: [c.pos[0] + (c.look[0] - c.pos[0]) * k, c.pos[1] + (c.look[1] - c.pos[1]) * k, c.pos[2] + (c.look[2] - c.pos[2]) * k] as V3, fov: c.fov * (1 - 0.35 * k) });
const run2 = (id: number, f: number): Cam => {
  const sh = shotById(id), i = SHOTS.indexOf(sh), next = SHOTS[i + 1], prev = SHOTS[i - 1];
  let c = run(KEYS[id], f);
  if (CONT.has(id) && prev) { const p0 = run2(prev.id, sh.a - 1), u = glide((f - sh.a) / 30); if (u < 1) c = mixC(p0, c, u); }
  if (next && DISSOLVE.has(next.id) && f >= next.a - 10) { const u = clamp01((f - (next.a - 10)) / (10 + DIS)); c = push(c, 0.45 * u * u); }
  if (DISSOLVE.has(id) && f < sh.a + 20) { const u = clamp01((f - sh.a) / 20); c = push(c, 0.4 * (1 - u) * (1 - u)); }
  return c;
};
const nz = (f: number, s: number) => Math.sin(f * 2.1 + s) * 0.6 + Math.sin(f * 3.7 + s * 2.3) * 0.4;
const shake = (f: number) => { let a = 0; for (const k of [4, GAVEL]) if (f >= k && f < k + 12) a += 0.9 * Math.exp(-(f - k) / 3); return a; };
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
