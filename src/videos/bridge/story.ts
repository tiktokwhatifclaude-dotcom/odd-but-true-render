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
  S(10, wf(117), wf(127), "scrap", "day"), // worth about $6,000 in scrap
  S(11, wf(127), wf(130), "line"),       // replacing it? millions: the officials stare at the empty gap
  S(12, wf(130), TOTAL, "line"),         // it wasn't even the first bridge stolen there (= frame 1: the loop)
];
SHOTS.sort((a, b) => a.a - b.a);
export const SCENE_START = 0;
export const SCENE_END = TOTAL;
export const shotById = (id: number) => SHOTS.find((s) => s.id === id)!;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** scenes joined by a soft crossfade, as in the reference */
/** scene changes: a zoom-through crossfade (the outgoing camera pushes in, the incoming one starts pushed in and eases back, 8-frame
 *  dissolve, like the reference at 408 and 1100). Same-place changes have NO cut at all: the camera just carries on (CONT). */
export const DISSOLVE = new Set([2, 4, 5, 9, 10, 11, 12]);
export const CONT = new Set([3, 6, 7, 8]);
const DIS = 8;
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  const cur = shotAt(f), i = SHOTS.indexOf(cur);
  if (DISSOLVE.has(cur.id) && i > 0 && f < cur.a + DIS) return [{ id: SHOTS[i - 1].id, alpha: 1 }, { id: cur.id, alpha: smooth((f - cur.a + 1) / DIS) }];
  return [{ id: cur.id, alpha: 1 }];
};
/** the three walk in (shot 3): left along z = 5, from x 4.2 to their stop marks, between "showed" and "a truck" */
export const WALK3 = { a: 4.2, b: -1.2, z: 5.0, f0: 0, f1: 0 };
export const walk3Z = (f: number) => { const f0 = wf(16), f1 = wf(24) + 6, u = clamp01((f - f0) / (f1 - f0)); return 12.0 + (4.6 - 12.0) * u; };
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
const L = P("line"), O = P("office"), Sc = P("scrap");
const c = (set: V3, pos: V3, look: V3, fov: number) => (): Shot => ({ pos: add(set, pos), look: add(set, look), fov, roll: 0 });
const KEYS: Record<number, Key[]> = {
  // HOOK: low and close on the truck bed loaded with the bridge -> one move up and back: the three beside it, and behind them the
  // stairs that now lead to nothing -> settles on the trio
  1: [{ f: 0, s: c(L, [2.6, 2.7, 20.2], [4.5, 1.5, 15.0], 46) }, { f: 4, dur: 52, s: c(L, [-0.4, 2.3, 29.0], [0.6, 2.6, 8.0], 50) }, { f: wf(6), dur: 40, s: c(L, [-0.2, 1.75, 26.4], [0.1, 1.9, 21.6], 46) }],
  // ten tons of steel in broad daylight: a slow low dolly along the track toward and under the bridge, looking up at the truss
  2: [{ f: wf(8), s: c(L, [1.6, 1.2, 13.0], [0, 4.6, 0], 54) }, { f: wf(8) + 2, dur: 82, s: c(L, [0.9, 1.5, 5.4], [0, 5.0, -1], 58) }],
  // they show up: low by the track as the trucks roll in -> tracking sideways with the three walking in profile -> push in on the boss and his papers
  3: [{ f: wf(15), s: c(L, [1.6, 0.8, 15.5], [-1.5, 1.4, 3.5], 50) },
    { f: wf(16), dur: 20, s: (f) => { const z = walk3Z(f); return { pos: add(L, [2.0, 1.35, z + 0.4]), look: add(L, [-1.2, 1.3, z - 0.4]), fov: 50, roll: 0 }; } },
    { f: wf(26), dur: 34, s: c(L, [-0.8, 1.5, 6.7], [-1.2, 1.45, 4.8], 42) }],
  // the office: a two-shot of the clerk reading at his desk and the boss waiting across from him; slow push toward the clerk
  4: [{ f: wf(30), s: c(O, [0.25, 1.5, 3.4], [0.37, 1.2, 0.45], 48) }, { f: wf(30) + 2, dur: 110, s: c(O, [0.1, 1.45, 2.6], [0.25, 1.25, 0.4], 44) }],
  // piece by piece: close on the lanky one at a bolt with his wrench -> pull back and up as the crane lifts the sections away one by one
  5: [{ f: wf(48), s: c(L, [1.9, 1.5, 5.6], [1.2, 1.7, 3.6], 42) }, { f: wf(50), dur: 70, s: c(L, [-2.4, 1.6, 13.0], [0.3, 3.8, 0], 56) }],
  // the police: low by the road as the patrol car rolls up -> the camera swings round to a two-shot: thieves on one side, the officers on the other
  6: [{ f: wf(58), s: c(L, [9.9, 1.5, 9.8], [8.2, 1.0, 0.0], 48) }, { f: wf(63), dur: 36, s: c(L, [0.7, 1.5, 8.8], [0.6, 1.35, 4.3], 50) },
    { f: wf(70), dur: 60, s: c(L, [0.5, 1.45, 7.4], [0.5, 1.35, 4.3], 46) }],
  // the officers read it: over the shoulder onto the officer reading -> drift wide to include the boss as he is waved back to work
  7: [{ f: wf(75), s: c(L, [1.9, 1.5, 6.2], [1.05, 1.35, 4.5], 40) }, { f: wf(79), dur: 30, s: c(L, [0.8, 1.5, 7.2], [0.5, 1.35, 4.4], 46) }],
  // the tracks too: low on the rails -> rising as the segments disappear one after another down the line
  8: [{ f: wf(86), s: c(L, [0.7, 0.4, 7.5], [0.2, 0.4, -20], 52) }, { f: wf(88), dur: 100, s: c(L, [2.4, 4.4, 9.0], [0, 0.0, -30], 52) }],
  // later, alone, the clerk checks the papers: one slow push from medium to his face; "fake": he freezes
  9: [{ f: wf(103), s: c(O, [0.5, 1.4, 2.6], [-0.1, 1.15, 0.05], 46) }, { f: wf(103) + 2, dur: 95, s: c(O, [0.1, 1.45, 0.95], [-0.1, 1.4, 0.05], 38) }],
  // the scrapyard: a slow arc round the three counting the money
  10: [{ f: wf(117), s: c(Sc, [2.2, 1.4, 4.6], [0, 1.25, 0.3], 48) }, { f: wf(117) + 2, dur: 90, s: c(Sc, [-1.2, 1.35, 4.2], [0, 1.25, 0.3], 46) }],
  // replacing it: low behind the two officials looking up at the stairs to nowhere
  11: [{ f: wf(127), s: c(L, [0.3, 0.9, 24.6], [0, 3.6, 0], 52) }, { f: wf(127) + 2, dur: 60, s: c(L, [0.2, 1.1, 23.8], [0, 3.0, 0], 50) }],
  // the loop: back on the three by the loaded truck, slow push; it ends where frame 1 begins
  12: [{ f: wf(130), s: c(L, [-0.2, 1.75, 27.6], [0.1, 1.9, 21.6], 48) }, { f: wf(130) + 2, dur: 100, s: c(L, [1.4, 1.4, 22.0], [3.6, 1.8, 16.5], 46) }],
};
const push = (c: Cam, k: number): Cam => ({ ...c, pos: [c.pos[0] + (c.look[0] - c.pos[0]) * k, c.pos[1] + (c.look[1] - c.pos[1]) * k, c.pos[2] + (c.look[2] - c.pos[2]) * k] as V3, fov: c.fov * (1 - 0.35 * k) });
const run2 = (id: number, f: number): Cam => {
  const sh = shotById(id), i = SHOTS.indexOf(sh), next = SHOTS[i + 1], prev = SHOTS[i - 1];
  let c = run(KEYS[id], f);
  // the same place, no cut: start exactly where the previous shot's camera was, and glide into this shot's move over 1.2 s
  if (CONT.has(id) && prev) { const p0 = run2(prev.id, sh.a - 1), u = glide((f - sh.a) / 36); if (u < 1) c = mixC(p0, c, u); }
  // zoom-through out of this shot (accelerating push-in over its last frames + the dissolve)
  if (next && DISSOLVE.has(next.id) && next.id !== 11 && f >= next.a - 10) { const u = clamp01((f - (next.a - 10)) / (10 + DIS)); c = push(c, 0.45 * u * u); }
  // ...and into it: starts pushed in, eases back out
  if (DISSOLVE.has(id) && id !== 11 && f < sh.a + 20) { const u = clamp01((f - sh.a) / 20); c = push(c, 0.4 * (1 - u) * (1 - u)); }
  return c;
};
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
export const dofAt = (_f: number, shot?: number): Dof => (shot === 2 ? { cInf: 6 } : shot === 11 ? { cInf: 0 } : { cInf: 3 });
