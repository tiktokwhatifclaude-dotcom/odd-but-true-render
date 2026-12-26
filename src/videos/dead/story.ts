// "The man who spent 18 years proving he wasn't dead" (Lal Bihari): shots timed to the narration (words.json,
// forced alignment), cameras, the STEP counter and the stamps. Frame 1: the DEAD stamp slams while he waves an
// "I'M ALIVE" sign. The end cuts straight back into frame 1.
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
export const OFFICE: V3 = [0, 0, 0];       // the land-records office (photo dome: a cluttered old room) + desk, files, fan
export const FIELD: V3 = [1000, 0, 0];     // his village and his tiny plot / his funeral (photo dome: countryside)
export const JAIL: V3 = [2000, 0, 0];      // a cell (photo dome: stone cellar) + bars + bench
export const HALL: V3 = [3000, 0, 0];      // the election rally / the club (photo dome: big hall) + stage, banner, mic
export const DESK: V3 = [0, 0, -0.1];      // the official's desk in the office

// ---------------- shots ----------------
export type SetName = "office" | "field" | "jail" | "hall";
export type ShotDef = { id: number; a: number; b: number; light: LightName; set: SetName };
const S = (id: number, a: number, b: number, set: SetName, light: LightName = "warm"): ShotDef => ({ id, a, b, set, light });
export const SHOTS: ShotDef[] = [
  S(1, 0, wf(11), "office"),           // HOOK: the DEAD stamp slams; he waves his "I'M ALIVE" sign
  S(2, wf(11), wf(20), "office"),      // "alive the whole time. The paperwork disagreed."
  S(3, wf(20), wf(32), "office"),      // the cousins slip the official an envelope of cash
  S(4, wf(32), wf(37), "field", "day"),// "to steal his tiny piece of land": the cousins on the plot
  S(5, wf(37), wf(38), "field", "day"),// "Family.": his deadpan face
  S(6, wf(38), wf(55), "office"),      // "Hi, I'm alive." "Sir, you're dead."
  S(7, wf(55), wf(60), "office"),      // STEP 1: he sues. Nothing.
  S(8, wf(60), wf(75), "jail", "cool"),// STEP 2: arrested on purpose; happy behind bars
  S(9, wf(75), wf(100), "hall"),       // STEP 3: the election rally... he loses... a dead man got votes
  S(10, wf(100), wf(117), "office"),   // STEP 4: a widow's pension for his wife
  S(11, wf(117), wf(127), "field", "day"),  // STEP 5: his own funeral... and he shows up
  S(12, wf(127), wf(145), "office"),   // "Lal Bihari the Dead", "the late Lal Bihari"
  S(13, wf(145), wf(159), "office"),   // finally: ALIVE
  S(14, wf(159), wf(172), "hall"),     // the Association of Dead People
  S(15, wf(172), TOTAL, "hall"),       // a prize... not bad for a dead guy
];
SHOTS.sort((a, b) => a.a - b.a);
export const SCENE_START = 0;
export const SCENE_END = TOTAL;
export const shotById = (id: number) => SHOTS.find((s) => s.id === id)!;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

/** the stamp slams: [frame it hits, shot, "DEAD" | "ALIVE"] */
export const STAMPS: [number, number, "DEAD" | "ALIVE"][] = [[3, 1, "DEAD"], [wf(49) - 2, 6, "DEAD"], [wf(156) - 3, 13, "ALIVE"]];
/** "Step N:" words: the counter slams in on them */
export const STEP_WORDS = [55, 60, 75, 100, 117].map((i, k) => [wf(i), k + 1] as [number, number]);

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
/** where people stand in the office: the official behind the desk, Lal in front of it (seen from the side) */
export const OFFICIAL: V3 = [-0.32, 0, -0.75];
export const LAL_OFF: V3 = [0.42, 0, 0.42];
const O = OFFICE, Fd = FIELD, J = JAIL, H = HALL;
const KEYS: Record<number, Key[]> = {
  1: [{ f: 0, s: at(O, [0.25, 1.35, 3.3], [0.05, 1.2, -0.1], 46, 0, 0.002, 0.005) }],
  2: [{ f: wf(11), s: at(O, [0.2, 1.05, 0.75], [-0.05, 0.8, -0.2], 40, wf(11), 0.0015) },
    { f: wf(17) - 2, dur: 6, s: at(O, [0.05, 1.12, 0.42], [-0.05, 0.79, -0.15], 34, wf(17), 0.001) }],
  3: [{ f: wf(20), s: at(O, [0.1, 1.35, 3.3], [0.05, 1.15, -0.2], 48, wf(20), 0.0015) }],
  4: [{ f: wf(32), s: at(Fd, [0.6, 1.4, 4.2], [0, 0.6, 0], 48, wf(32), 0.0016) }],
  5: [{ f: wf(37), s: at(Fd, [0.25, 1.45, 1.9], [0, 1.4, 0], 38, wf(37), 0.002) }],
  6: [{ f: wf(38), s: at(O, [0.55, 1.35, 3.3], [0.1, 1.2, -0.1], 46, wf(38), 0.0012) },
    { f: wf(47) - 2, dur: 7, s: at(O, [-0.15, 1.4, 2.0], [-0.3, 1.3, -0.7], 42, wf(47), 0.0012) }],
  7: [{ f: wf(55), s: at(O, [0.5, 1.4, 3.2], [0.05, 1.15, -0.1], 46, wf(55), 0.0016) }],
  8: [{ f: wf(60), s: at(J, [0.3, 1.4, 2.2], [0, 1.25, -0.3], 44, wf(60), 0.0016) }],
  9: [{ f: wf(75), s: at(H, [0.4, 2.3, 6.4], [0, 1.4, 0], 46, wf(75), 0.0012) },
    { f: wf(91) - 3, dur: 7, s: at(H, [0.2, 1.75, 2.2], [0, 1.85, 0], 40, wf(91), 0.0012) }],
  10: [{ f: wf(100), s: at(O, [0.45, 1.35, 3.5], [0.15, 1.15, 0], 50, wf(100), 0.0014) }],
  11: [{ f: wf(117), s: at(Fd, [0.1, 1.4, 5.3], [-0.1, 1.0, 0], 52, wf(117), 0.0012) }],
  12: [{ f: wf(127), s: at(O, [-0.1, 1.45, 1.8], [-0.3, 1.15, -0.4], 48, wf(127), 0.0016) }],
  13: [{ f: wf(145), s: at(O, [-0.2, 1.35, 2.0], [-0.3, 1.2, -0.7], 44, wf(145), 0.0016) },
    { f: wf(156) - 2, dur: 7, s: at(O, [0.35, 1.35, 3.3], [0.1, 1.2, -0.1], 48, wf(156), 0.0012) }],
  14: [{ f: wf(159), s: at(H, [0.4, 1.5, 4.6], [0, 1.4, 0], 50, wf(159), 0.0012) }],
  15: [{ f: wf(172), s: at(H, [0.2, 1.9, 3.6], [0, 1.8, -0.3], 46, wf(172), 0.0016) }],
};
const PUNCH: [number, number][] = [[wf(10), 0.12], [wf(19), 0.1], [wf(37), 0.14], [wf(49), 0.12], [wf(59), 0.12], [wf(69), 0.1], [wf(92), 0.12], [wf(96), 0.1],
  [wf(114), 0.12], [wf(125), 0.14], [wf(136), 0.12], [wf(144), 0.1], [wf(158), 0.12], [wf(170), 0.12], [wf(183), 0.14]];
const punchK = (id: number, f: number) => { const s = shotById(id); let k = 1; for (const [p, a] of PUNCH) if (p >= s.a && p < s.b && f >= p) k *= 1 - a * Math.min(1, ((f - p) / 5) ** 0.7); return k; };
const run2 = (id: number, f: number) => { const c = run(KEYS[id], f); return { ...c, fov: c.fov * punchK(id, f) }; };
const nz = (f: number, s: number) => Math.sin(f * 2.1 + s) * 0.6 + Math.sin(f * 3.7 + s * 2.3) * 0.4;
const shake = (f: number) => { let a = 0; for (const [k] of STAMPS) if (f >= k && f < k + 12) a += 0.9 * Math.exp(-(f - k) / 3); return a; };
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
export const dofAt = (_f: number, shot?: number): Dof => (shot === 2 ? { cInf: 6 } : shot === 4 || shot === 9 || shot === 11 || shot === 14 ? { cInf: 0 } : { cInf: 3 });
