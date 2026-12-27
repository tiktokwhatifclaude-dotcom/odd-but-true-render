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
export const DISSOLVE = new Set([3, 7, 9, 10, 11, 12]);
export const CONT = new Set([2, 4, 5, 6, 8]);
const DIS = 8;
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  const cur = shotAt(f), i = SHOTS.indexOf(cur);
  if (DISSOLVE.has(cur.id) && i > 0 && f < cur.a + DIS) return [{ id: SHOTS[i - 1].id, alpha: 1 }, { id: cur.id, alpha: smooth((f - cur.a + 1) / DIS) }];
  return [{ id: cur.id, alpha: 1 }];
};
/** the council around the meeting table (set space): standing at the chairs on both sides, turned to each other */
export const COUNCIL: V3[] = [[-1.0, 0, 0.05], [-1.0, 0, 1.0], [-0.2, 0, -1.7], [1.0, 0, -1.45]]; // two behind the chairs on the long side, one at each end of the table
/** the store lady's walk out to the box (town space) */
export const LADYWALK: [V3, V3] = [[-0.3, 0, -1.9], [-0.25, 0, 1.5]];
/** frames where the cat pops in (poof) and hops off at the end */
export const POOF = wf(22) - 6; // he leaps up into the mayor's chair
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
const c = (set: V3, pos: V3, look: V3, fov: number) => (): Shot => ({ pos: add(set, pos), look: add(set, look), fov, roll: 0 });
const KEYS: Record<number, Key[]> = {
  // HOOK, moving from frame 0: low and fast along the table between the arguing council members -> past them -> "never once showed up":
  // everyone turns to the head of the table and the camera pushes into the EMPTY mayor's chair
  1: [{ f: 0, s: (f) => ({ pos: add(Mt, [-1.65 + 0.004 * f, 1.6, -1.05 + 0.006 * f]), look: add(Mt, [0.35, 1.4, -1.7]), fov: 44, roll: 0 }) },
    { f: wf(6) - 6, dur: 36, s: c(Mt, [-1.9, 2.45, -1.45], [0.3, 0.9, -0.2], 58) },
    { f: wf(9) + 6, dur: 24, s: c(Mt, [-2.2, 2.2, -0.9], [0.8, 0.9, 0.0], 54) },
    { f: wf(13), dur: 40, s: c(Mt, [-1.3, 1.85, -0.5], [1.0, 0.85, 0.1], 48) }],
  // "Because he was a cat.": the push carries on; he leaps up into the chair; close on him
  2: [{ f: wf(18), dur: 26, s: c(Mt, [-0.25, 1.65, 0.12], [1.0, 0.8, 0.12], 42) }],
  // the town: from high over the trees, craning down into the street with the people walking about
  3: [{ f: wf(23), s: c(T, [-0.4, 6.5, 12.5], [0.3, 1.2, 0], 56) }, { f: wf(23) + 2, dur: 90, s: c(T, [-0.6, 1.9, 9.5], [0.3, 1.5, 0], 54) }],
  // the lady: tracking beside her as she walks out to the box -> low and close on the box as the kitten pops up
  4: [{ f: wf(36), s: (f) => { const u = clamp01((f - wf(36)) / (wf(45) - wf(36))), z = -1.9 + 3.4 * u; return { pos: add(T, [2.0, 1.4, z + 1.2]), look: add(T, [-0.2, 1.1, z]), fov: 48, roll: 0 }; } },
    { f: wf(45), dur: 26, s: c(T, [0.95, 0.75, 3.4], [0.35, 0.45, 1.6], 40) }],
  // the locals gather round the box (CONT)
  5: [{ f: wf(56), dur: 20, s: c(T, [1.7, 1.9, 5.2], [0.3, 0.9, 1.6], 48) }],
  6: [{ f: wf(61), dur: 50, s: c(T, [0.3, 1.5, 5.4], [0.3, 1.0, 1.4], 50) }, { f: wf(70), dur: 20, s: c(T, [0.4, 0.9, 3.1], [0.35, 0.7, 1.6], 42) }],
  // the store: his cushion; a slow push; he dozes off
  7: [{ f: wf(72), s: c(St, [0.3, 1.4, 2.2], [0, 1.1, -0.18], 44) }, { f: wf(72) + 2, dur: 100, s: c(St, [0.1, 1.3, 1.2], [0, 1.15, -0.18], 40) }],
  // tourists: pull back to show them lining up with cameras
  8: [{ f: wf(83), dur: 30, s: c(St, [0.2, 1.65, 3.6], [0, 1.1, 0], 54) }],
  // the dog: low by the box, the dog charges in from the left; the lady runs out
  9: [{ f: wf(92), s: c(T, [1.2, 0.9, 4.0], [0.0, 0.6, 1.8], 46) }, { f: wf(97), dur: 30, s: c(T, [1.0, 1.3, 4.2], [0.1, 0.8, 1.7], 48) }],
  // the vet: bandaged on the table, the vet and the lady with him; slow push
  10: [{ f: wf(103), s: c(Vt, [0.3, 1.5, 2.8], [0, 1.05, 0], 46) }, { f: wf(103) + 2, dur: 100, s: c(Vt, [0.1, 1.4, 1.8], [0, 1.1, 0], 42) }],
  // twenty years: on his cushion; a politician walks up beside him
  11: [{ f: wf(115), s: c(St, [-0.1, 1.45, 2.9], [0.2, 1.1, 0], 48) }, { f: wf(115) + 2, dur: 90, s: c(St, [0.1, 1.4, 2.3], [0.3, 1.15, 0], 46) }],
  // back at the meeting, in his chair; he hops off: the chair is empty again (= frame 1)
  12: [{ f: wf(126), s: c(Mt, [-0.25, 1.65, 0.12], [1.0, 0.8, 0.12], 44) }, { f: wf(126) + 2, dur: 60, s: c(Mt, [-1.2, 2.15, -0.75], [1.0, 0.8, 0.1], 48) }],
};
const push = (c: Cam, k: number): Cam => ({ ...c, pos: [c.pos[0] + (c.look[0] - c.pos[0]) * k, c.pos[1] + (c.look[1] - c.pos[1]) * k, c.pos[2] + (c.look[2] - c.pos[2]) * k] as V3, fov: c.fov * (1 - 0.35 * k) });
const run2 = (id: number, f: number): Cam => {
  const sh = shotById(id), i = SHOTS.indexOf(sh), next = SHOTS[i + 1], prev = SHOTS[i - 1];
  let c = run(KEYS[id], f);
  if (CONT.has(id) && prev) { const p0 = run2(prev.id, sh.a - 1), u = glide((f - sh.a) / 26); if (u < 1) c = mixC(p0, c, u); }
  if (next && DISSOLVE.has(next.id) && f >= next.a - 10) { const u = clamp01((f - (next.a - 10)) / (10 + DIS)); c = push(c, 0.4 * u * u); }
  if (DISSOLVE.has(id) && f < sh.a + 20) { const u = clamp01((f - sh.a) / 20); c = push(c, 0.35 * (1 - u) * (1 - u)); }
  return c;
};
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
