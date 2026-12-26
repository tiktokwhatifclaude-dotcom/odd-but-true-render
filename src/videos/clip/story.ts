// "One red paperclip" (2005-06): shots timed to the narration, cameras, punches.
// Frame 1: he holds up a tiny paperclip in front of a house. The end: the giant paperclip statue, him holding the tiny one.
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
/** one photo set per trade: each set sits 1000 m apart; people stand around the set's origin */
export const SETS = ["town", "room", "city", "door", "road", "plant", "cafe", "garage", "garden", "white", "loft", "studio", "xmas"] as const;
export type SetName = typeof SETS[number];
export const at3 = (s: SetName): V3 => [SETS.indexOf(s) * 1000, 0, 0];

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName; set: SetName };
const S = (id: number, a: number, b: number, set: SetName, light: LightName = "day"): ShotDef => ({ id, a, b, set, light });
export const SHOTS: ShotDef[] = [
  S(1, 0, wf(12), "town"),               // HOOK: he holds up a tiny red paperclip in front of a real house
  S(2, wf(12), wf(25), "room", "home"),  // he posts the paperclip online (laptop at his desk; insert on the screen)
  S(3, wf(25), wf(37), "city"),          // two strangers bring a fish-shaped pen: "Deal."
  S(4, wf(37), wf(43), "door", "home"),  // the fish pen becomes a doorknob
  S(5, wf(43), wf(48), "road"),          // the doorknob, a camping stove
  S(6, wf(48), wf(57), "plant", "grey"), // the stove, a generator... a firefighter takes it away
  S(7, wf(57), wf(79), "cafe", "home"),  // he gets it back: a party kit (empty keg + a paper promising beer)
  S(8, wf(79), wf(90), "garage", "grey"), // a comedian gives his snowmobile
  S(9, wf(90), wf(96), "garden"),        // the trip
  S(10, wf(96), wf(100), "road"),        // the truck
  S(11, wf(100), wf(105), "white", "home"), // the record deal
  S(12, wf(105), wf(113), "loft", "home"),  // a year of free rent
  S(13, wf(113), wf(121), "studio", "night"), // an afternoon with a rock star
  S(14, wf(121), wf(128), "studio", "night"), // ...traded for a snow globe
  S(15, wf(128), wf(134), "city"),       // everyone thinks he has lost his mind
  S(16, wf(134), wf(152), "xmas", "home"), // the director who collects snow globes: a role in his movie
  S(17, wf(152), wf(172), "town"),       // the tiny town: a real house, and one of its people gets the role
  S(18, wf(172), wf(176), "town"),       // fourteen trades: every item in a row
  S(19, wf(176), TOTAL, "town"),         // the giant red paperclip statue (= frame 1: the loop)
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
/** a standard two-shot: camera in front of the pair at height h, distance d, looking at y ly */
const two = (s: SetName, f0: number, x = 0, d = 3.9, h = 1.45, ly = 1.05, fov = 50, push = 0.0012, lx = x) => at(P(s), [x, h, d], [lx, ly, 0], fov, f0, push, 0);
const KEYS: Record<number, Key[]> = {
  1: [{ f: 0, s: at(P("town"), [0.1, 1.0, 3.2], [0, 1.35, 0], 54, 0, 0.0022, 0) }],
  2: [{ f: wf(12), s: at(P("room"), [0.1, 1.4, 2.6], [0, 1.05, 0], 50, wf(12), 0.0012, 0) },
      { f: wf(18), cut: true, s: at(P("room"), [0.0, 1.0, 1.05], [0, 0.92, 0.12], 34, wf(18), 0.0008, 0) }],
  3: [{ f: wf(25), s: two("city", wf(25), 0, 4.4) }],
  4: [{ f: wf(37), s: two("door", wf(37), 0, 3.9) }],
  5: [{ f: wf(43), s: two("road", wf(43), 0, 3.9) }],
  6: [{ f: wf(48), s: two("plant", wf(48), 0.2, 4.6) }],
  7: [{ f: wf(57), s: two("cafe", wf(57), 0, 5.0) }],
  8: [{ f: wf(79), s: two("garage", wf(79), 0, 5.4) }],
  9: [{ f: wf(90), s: two("garden", wf(90), 0, 3.6) }],
  10: [{ f: wf(96), s: at(P("road"), [-0.4, 1.4, 4.8], [0.1, 1.1, 0], 52, wf(96), 0.0012, 0) }],
  11: [{ f: wf(100), s: two("white", wf(100), 0, 3.6) }],
  12: [{ f: wf(105), s: two("loft", wf(105), 0, 3.6) }],
  13: [{ f: wf(113), s: two("studio", wf(113), 0, 4.0, 1.3, 1.15, 46) }],
  14: [{ f: wf(121), s: at(P("studio"), [-0.45, 1.4, 2.4], [-0.45, 1.2, 0], 46, wf(121), 0.0014, 0) }],
  15: [{ f: wf(128), s: two("city", wf(128), 0.2, 4.6, 1.5) }],
  16: [{ f: wf(134), s: two("xmas", wf(134), 0, 4.3) }],
  17: [{ f: wf(152), s: at(P("town"), [0.0, 1.3, 3.6], [0, 1.15, 0], 50, wf(152), 0.0008, 0) },
       { f: wf(160), dur: 40, s: at(P("town"), [0.0, 2.4, 8.2], [0, 1.5, -2.0], 54, wf(160), 0.0006, 0) }],
  18: [{ f: wf(172), s: at(P("town"), [-1.3, 0.7, 3.4], [0.6, 0.55, -3.0], 52, wf(172), 0.0, 0) }],
  19: [{ f: wf(176), s: at(P("town"), [0.2, 1.3, 6.2], [0.6, 2.0, -0.6], 56, wf(176), 0.0016, 0) }],
};
const PUNCH: [number, number][] = [[wf(7), 0.1], [wf(36), 0.08], [wf(40), 0.06], [wf(45), 0.06], [wf(50), 0.06], [wf(54), 0.1], [wf(65), 0.07], [wf(85), 0.07], [wf(119), 0.08], [wf(127), 0.1], [wf(139), 0.08], [wf(144), 0.06], [wf(158), 0.08], [wf(184), 0.08]];
const punchK = (id: number, f: number) => { const s = shotById(id); let k = 1; for (const [p, a] of PUNCH) if (p >= s.a && p < s.b && f >= p) k *= 1 - a * Math.min(1, ((f - p) / 5) ** 0.7); return k; };
const run2 = (id: number, f: number) => { const c = run(KEYS[id], f); return { ...c, fov: c.fov * punchK(id, f) }; };
const nz = (f: number, s: number) => Math.sin(f * 2.1 + s) * 0.6 + Math.sin(f * 3.7 + s * 2.3) * 0.4;
const shake = (f: number) => { let a = 0; for (const k of [] as number[]) if (f >= k && f < k + 12) a += 0.9 * Math.exp(-(f - k) / 3); return a; };
export const WHIPS: [number, number][] = [wf(37), wf(43), wf(48), wf(90), wf(96), wf(100), wf(105), wf(113)].map((c) => [c - 3, 6] as [number, number]);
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
