// "The men who stole a bridge" (Czech Republic, 2012): shots timed to the narration, cameras, punches.
// Frame 1: three "workers" in hard hats pose by a truck loaded with the bridge. The end comes back to that picture.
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
/** three photo sets 1000 m apart: the old railway line in the hills (the bridge), the railway office, the scrapyard */
export const SETS = ["line", "office", "scrap"] as const;
export type SetName = typeof SETS[number];
export const at3 = (s: SetName): V3 => [SETS.indexOf(s) * 1000, 0, 0];
/** the footbridge spans x (-SPAN/2..SPAN/2) at z = 0, deck at DECK m; the disused track runs along z under it */
export const SPAN = 10, DECK = 4.4;

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; set: SetName };
const S = (id: number, a: number, b: number, set: SetName, light: LightName = "day"): ShotDef => ({ id, a, b, set, light });
export const SHOTS: ShotDef[] = [
  S(1, 0, wf(8), "line"),                // HOOK: the three "workers" pose by their truck, loaded with the bridge; the empty gap behind
  S(2, wf(8), wf(15), "line"),           // ten tons of steel, in broad daylight: the bridge as it was
  S(3, wf(15), wf(30), "line"),          // they show up: hard hats, a crane, a truck... and official papers
  S(4, wf(30), wf(48), "office", "home"), // the papers: the bridge must come down for a new bike path (the clerk nods)
  S(5, wf(48), wf(58), "line"),          // nobody asks questions: they unbolt it, piece by piece (the crane lifts sections)
  S(6, wf(58), wf(75), "line"),          // a police patrol pulls up; they don't run: they hand over the paperwork
  S(7, wf(75), wf(86), "line"),          // the officers read it... and let them get back to work
  S(8, wf(86), wf(103), "line"),         // while they're there: the railway tracks too, 200 metres
  S(9, wf(103), wf(117), "office", "home"), // only later someone checks the papers: fake
  S(10, wf(117), wf(127), "scrap", "grey"), // worth about $6,000 in scrap
  S(11, wf(127), wf(130), "line"),       // replacing it? millions: the officials stare at the empty gap
  S(12, wf(130), TOTAL, "line"),         // it wasn't even the first bridge stolen there (= frame 1: the loop)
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
const P = (s: SetName) => at3(s);
const KEYS: Record<number, Key[]> = {
  1: [{ f: 0, s: at(P("line"), [-0.2, 1.7, 27.5], [0.1, 2.25, 21.0], 54, 0, 0.0014, 0) }],
  2: [{ f: wf(8), s: at(P("line"), [0.3, 2.0, 27.0], [0, 3.6, 0], 52, wf(8), 0.0016, 0) }],
  3: [{ f: wf(15), s: at(P("line"), [1.2, 1.5, 11.0], [-0.6, 1.6, 3.4], 54, wf(15), 0.0010, 0) },
      { f: wf(25), cut: true, s: at(P("line"), [-1.0, 1.55, 6.9], [-1.3, 1.45, 4.0], 44, wf(25), 0.0012, 0) }],
  4: [{ f: wf(30), s: at(P("office"), [0, 1.45, 3.4], [0, 1.0, 0], 50, wf(30), 0.0012, 0) }],
  5: [{ f: wf(48), s: at(P("line"), [-3.0, 1.2, 12.0], [0.5, 3.6, 0], 56, wf(48), 0.0010, 0) }],
  6: [{ f: wf(58), s: at(P("line"), [1.6, 1.5, 11.5], [0.6, 1.4, 3.6], 54, wf(58), 0.0010, 0) },
      { f: wf(68), cut: true, s: at(P("line"), [1.4, 1.5, 7.6], [1.1, 1.45, 4.0], 46, wf(68), 0.0012, 0) }],
  7: [{ f: wf(75), s: at(P("line"), [1.3, 1.5, 7.8], [1.1, 1.4, 4.0], 46, wf(75), 0.0012, 0) }],
  8: [{ f: wf(86), s: at(P("line"), [2.6, 2.4, 10.0], [0, 0.4, -6], 56, wf(86), 0.0012, 0) }],
  9: [{ f: wf(103), s: at(P("office"), [0, 1.45, 3.0], [0, 1.05, 0], 48, wf(103), 0.0016, 0) }],
  10: [{ f: wf(117), s: at(P("scrap"), [0.4, 1.5, 5.6], [0, 1.1, 0], 52, wf(117), 0.0012, 0) }],
  11: [{ f: wf(127), s: at(P("line"), [0.3, 1.6, 27.0], [0, 1.8, 20.8], 52, wf(127), 0.0016, 0) }],
  12: [{ f: wf(130), s: at(P("line"), [-0.2, 1.7, 27.5], [0.1, 2.25, 21.0], 54, wf(130), 0.0014, 0) }],
};
const PUNCH: [number, number][] = [[wf(4), 0.1], [wf(7), 0.06], [wf(29), 0.08], [wf(63), 0.08], [wf(85), 0.08], [wf(116), 0.12], [wf(129), 0.12], [wf(139), 0.08]];
const punchK = (id: number, f: number) => { const s = shotById(id); let k = 1; for (const [p, a] of PUNCH) if (p >= s.a && p < s.b && f >= p) k *= 1 - a * Math.min(1, ((f - p) / 5) ** 0.7); return k; };
const run2 = (id: number, f: number) => { const c = run(KEYS[id], f); return { ...c, fov: c.fov * punchK(id, f) }; };
const nz = (f: number, s: number) => Math.sin(f * 2.1 + s) * 0.6 + Math.sin(f * 3.7 + s * 2.3) * 0.4;
const shake = (f: number) => { let a = 0; for (const k of [] as number[]) if (f >= k && f < k + 12) a += 0.9 * Math.exp(-(f - k) / 3); return a; };
export const WHIPS: [number, number][] = [wf(30), wf(48), wf(103), wf(117)].map((c) => [c - 3, 6] as [number, number]);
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
