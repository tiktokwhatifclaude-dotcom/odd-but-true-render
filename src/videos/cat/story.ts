// "The cat who was mayor for 20 years" (Stubbs, Talkeetna): shots timed to the narration (words.json), cameras, punches.
// Frame 1: the empty MAYOR chair at the town meeting. The end: he hops off the chair, which is empty again = frame 1.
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
export const MEET: V3 = [0, 0, 0];         // the town meeting (a real 3D dining room): the empty MAYOR chair at the head of the table
export const TOWN: V3 = [1000, 0, 0];      // the town (photo dome: forest) + the wooden general store front, a parked car, the box
export const STORE: V3 = [2000, 0, 0];     // inside the general store (photo dome: market hall) + counter, shelves, the mayor's cushion
export const VET: V3 = [3000, 0, 0];       // the vet (a real 3D white room)

// ---------------- shots ----------------
export type SetName = "meet" | "town" | "store" | "vet";
export type ShotDef = { id: number; a: number; b: number; light: LightName; set: SetName };
const S = (id: number, a: number, b: number, set: SetName, light: LightName = "warm"): ShotDef => ({ id, a, b, set, light });
export const SHOTS: ShotDef[] = [
  S(1, 0, wf(18), "meet"),             // HOOK: the meeting waits for the mayor; the chair at the head of the table is empty
  S(2, wf(18), wf(23), "meet"),        // "Because he was a cat.": the cat is in the chair
  S(3, wf(23), wf(36), "town", "day"), // a tiny town in Alaska, ~900 people, no human mayor
  S(4, wf(36), wf(56), "town", "day"), // the lady from the store finds a kitten in a box in her parking lot
  S(5, wf(56), wf(61), "town", "day"), // the locals had an idea (light bulb)
  S(6, wf(61), wf(72), "town", "day"), // they wrote him in... he won! (ballot, confetti)
  S(7, wf(72), wf(83), "store"),       // Mayor Stubbs: office hours, main policy: naps
  S(8, wf(83), wf(92), "store"),       // tourists line up to meet him (camera flashes)
  S(9, wf(92), wf(103), "town", "day"),// a dog attacks him
  S(10, wf(103), wf(115), "vet", "cool"), // the vet: bandaged; letters and donations pour in; he pulls through
  S(11, wf(115), wf(126), "store"),    // twenty years in office... longer than most politicians
  S(12, wf(126), TOTAL, "meet"),       // not bad for a guy who never said a word... he hops off: the chair is empty again (loop)
];
SHOTS.sort((a, b) => a.a - b.a);
export const SCENE_START = 0;
export const SCENE_END = TOTAL;
export const shotById = (id: number) => SHOTS.find((s) => s.id === id)!;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
/** frames where the cat pops in (poof) and hops off at the end */
export const POOF = wf(22) - 3;
export const HOP = TOTAL - 14;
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
const Mt = MEET, T = TOWN, St = STORE, Vt = VET;
const KEYS: Record<number, Key[]> = {
  1: [{ f: 0, s: at(Mt, [-0.35, 1.5, 0.1], [1.0, 0.78, 0.1], 42, 0, 0.0004) }, { f: 4, dur: 26, s: at(Mt, [-3.3, 1.45, 0.25], [1.0, 0.95, 0.1], 50, 4, 0.0016, 0.003) }],
  2: [{ f: wf(18), s: at(Mt, [-0.35, 1.5, 0.1], [1.0, 0.78, 0.1], 42, wf(18), 0.001) }],
  3: [{ f: wf(23), s: at(T, [-0.6, 2.0, 10.5], [0.3, 1.7, 0], 54, wf(23), 0.0014, 0.006) }],
  4: [{ f: wf(36), s: at(T, [1.6, 1.4, 4.8], [0.3, 0.8, 1.2], 46, wf(36), 0.0012) },
    { f: wf(47) - 3, dur: 7, s: at(T, [0.55, 1.05, 4.0], [0.3, 0.6, 1.6], 40, wf(47), 0.001) }],
  5: [{ f: wf(56), s: at(T, [0.2, 1.5, 3.4], [0, 1.3, 1.0], 44, wf(56), 0.0016) }],
  6: [{ f: wf(61), s: at(T, [0.3, 1.6, 6.2], [0, 1.2, 1.0], 48, wf(61), 0.0016) }],
  7: [{ f: wf(72), s: at(St, [0.15, 1.35, 1.9], [0, 1.0, 0], 42, wf(72), 0.0014) }],
  8: [{ f: wf(83), s: at(St, [0.15, 1.65, 3.7], [0, 1.1, 0], 58, wf(83), 0.0014) }],
  9: [{ f: wf(92), s: at(T, [0.4, 1.2, 4.6], [0.2, 0.6, 1.2], 46, wf(92), 0.0016) }],
  10: [{ f: wf(103), s: at(Vt, [0, 1.5, 2.6], [0, 1.05, 0], 46, wf(103), 0.0014) }],
  11: [{ f: wf(115), s: at(St, [-0.1, 1.45, 2.9], [0.2, 1.1, 0], 48, wf(115), 0.0006) }],
  12: [{ f: wf(126), s: at(Mt, [-0.45, 1.5, 0.1], [1.0, 0.8, 0.1], 42, wf(126), 0.0006) }],
};
const PUNCH: [number, number][] = [[wf(5), 0.1], [wf(9), 0.1], [wf(17), 0.12], [wf(22), 0.14], [wf(35), 0.1], [wf(60), 0.12], [wf(71), 0.14], [wf(82), 0.14],
  [wf(97), 0.14], [wf(113), 0.12], [wf(125), 0.14], [wf(136), 0.12]];
const punchK = (id: number, f: number) => { const s = shotById(id); let k = 1; for (const [p, a] of PUNCH) if (p >= s.a && p < s.b && f >= p) k *= 1 - a * Math.min(1, ((f - p) / 5) ** 0.7); return k; };
const run2 = (id: number, f: number) => { const c = run(KEYS[id], f); return { ...c, fov: c.fov * punchK(id, f) }; };
const nz = (f: number, s: number) => Math.sin(f * 2.1 + s) * 0.6 + Math.sin(f * 3.7 + s * 2.3) * 0.4;
const shake = (f: number) => { let a = 0; for (const k of [wf(97)]) if (f >= k && f < k + 12) a += 0.9 * Math.exp(-(f - k) / 3); return a; };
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
export const dofAt = (_f: number, shot?: number): Dof => (shot === 2 || shot === 12 ? { cInf: 6 } : shot === 3 || shot === 6 ? { cInf: 0 } : { cInf: 3 });
