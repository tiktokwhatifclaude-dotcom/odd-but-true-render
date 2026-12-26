// "The man who joined his own search party" (2021): shots timed to the narration, cameras, punches.
// Frame 1: a line of searchers in the misty forest, and he is one of them. The end loops back to that line.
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
export const WOODS: V3 = [0, 0, 0];        // the forest (photo dome: sandstone rocks and trees) - the search, misty morning
export const CAMP: V3 = [1000, 0, 0];      // the same forest at night: a campfire, a folding table, two chairs, bottles
export const HOME: V3 = [2000, 0, 0];      // his wife at home (a real 3D breakfast room)
export const BASE: V3 = [0, 0, 2.2];         // the search base at the forest edge: a canopy tent, a map table, a radio

// ---------------- shots ----------------
export type SetName = "woods" | "camp" | "home";
export type ShotDef = { id: number; a: number; b: number; light: LightName; set: SetName };
const S = (id: number, a: number, b: number, set: SetName, light: LightName = "day"): ShotDef => ({ id, a, b, set, light });
export const SHOTS: ShotDef[] = [
  S(1, 0, wf(10), "woods", "dawn"),            // HOOK: a line of searchers with flashlights in the misty forest; he is one of them
  S(2, wf(10), wf(15), "woods", "dawn"),       // "The missing guy was him.": his MISSING poster on a tree, right next to his face
  S(3, wf(15), wf(29), "camp", "night"), // the night before: drinking by the campfire with his friend; he wanders off
  S(4, wf(29), wf(34), "home", "warm"), // his wife calls it in
  S(5, wf(34), wf(43), "woods", "dawn"),       // rescue teams and volunteers gather at the base
  S(6, wf(43), wf(60), "woods", "dawn"),       // he stumbles out of the trees, sees the crowd... joins in
  S(7, wf(60), wf(70), "woods", "dawn"),       // he searches: behind trees, in bushes
  S(8, wf(70), wf(82), "woods", "dawn"),       // they shout the missing man's name... it's his name
  S(9, wf(82), wf(97), "woods", "dawn"),       // cold sweat: "I'm right here! It's me!" nobody believes him
  S(10, wf(97), wf(111), "woods", "dawn"),     // his friend spots him: everyone turns
  S(11, wf(111), TOTAL, "woods", "dawn"),      // the search line again, him among them (= frame 1: the loop)
];
SHOTS.sort((a, b) => a.a - b.a);
export const SCENE_START = 0;
export const SCENE_END = TOTAL;
export const shotById = (id: number) => SHOTS.find((s) => s.id === id)!;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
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
const W0 = WOODS, Cp = CAMP, H = HOME, B = BASE;
const KEYS: Record<number, Key[]> = {
  1: [{ f: 0, s: at(W0, [0.1, 2.35, 5.6], [0, 0.95, -0.6], 56, 0, 0.0016, 0) }],
  2: [{ f: wf(10), s: at(W0, [1.38, 1.6, 2.3], [1.42, 1.5, -0.2], 50, wf(10), 0.0008, 0) }],
  3: [{ f: wf(15), s: at(Cp, [0.15, 1.55, 4.4], [0.0, 0.85, -0.4], 58, wf(15), 0.0006, 0) }],
  4: [{ f: wf(29), s: at(H, [0.4, 1.55, 2.6], [0.4, 1.25, 0], 48, wf(29), 0.0016, 0) }],
  5: [{ f: wf(34), s: at(B, [0.6, 1.85, 4.1], [0.6, 1.0, -0.6], 64, wf(34), 0.0008, 0) }],
  6: [{ f: wf(43), s: at(B, [-0.4, 1.6, 3.7], [-0.9, 1.05, -1.0], 62, wf(43), 0.0008, 0) }],
  7: [{ f: wf(60), s: at(W0, [-1.2, 1.5, 2.2], [-2.2, 1.2, -1.0], 48, wf(60), 0.0012, 0) },
    { f: wf(66), cut: true, s: at(W0, [1.45, 1.25, 3.4], [1.1, 0.85, 0.7], 50, wf(66), 0.0010, 0) }],
  8: [{ f: wf(70), s: at(W0, [0.2, 1.55, 4.4], [0, 1.2, 0.2], 54, wf(70), 0.0010, 0) },
    { f: wf(79) - 2, cut: true, s: at(W0, [0.15, 1.6, 2.0], [0.1, 1.55, 0.45], 40, wf(79), 0.0008, 0) }],
  9: [{ f: wf(82), s: at(W0, [0.1, 1.6, 4.6], [0, 1.2, 0.2], 54, wf(82), 0.0010, 0) }],
  10: [{ f: wf(97), s: at(W0, [0.15, 1.6, 4.8], [0.1, 1.2, 0.2], 56, wf(97), 0.0006, 0) }],
  11: [{ f: wf(111), s: at(W0, [0.1, 2.35, 5.6], [0, 0.95, -0.6], 56, wf(111), 0.0016, 0) }],
};
const PUNCH: [number, number][] = [[wf(9), 0.1], [wf(14), 0.07], [wf(55), 0.1], [wf(81), 0.1], [wf(93), 0.1], [wf(100), 0.1]];
const punchK = (id: number, f: number) => { const s = shotById(id); let k = 1; for (const [p, a] of PUNCH) if (p >= s.a && p < s.b && f >= p) k *= 1 - a * Math.min(1, ((f - p) / 5) ** 0.7); return k; };
const run2 = (id: number, f: number) => { const c = run(KEYS[id], f); return { ...c, fov: c.fov * punchK(id, f) }; };
const nz = (f: number, s: number) => Math.sin(f * 2.1 + s) * 0.6 + Math.sin(f * 3.7 + s * 2.3) * 0.4;
const shake = (f: number) => { let a = 0; for (const k of [] as number[]) if (f >= k && f < k + 12) a += 0.9 * Math.exp(-(f - k) / 3); return a; };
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
export const dofAt = (_f: number, shot?: number): Dof => (shot === 2 ? { cInf: 6 } : { cInf: 3 });
