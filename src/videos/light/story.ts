// "The man struck by lightning seven times" (Roy Sullivan): shot timeline timed to the narration (words.json,
// pocketsphinx forced alignment), camera keys, and the strikes. Frame 1 is mid-strike.
import WORDS from "./words.json";
import type { LightName } from "./lights";
export const FPS = 30;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export type Word = { w: string; s: number; e: number };
export const W = WORDS as Word[];
export const wf = (i: number) => Math.round(W[i].s * FPS);
/** the video cuts 3 frames after the last bolt's flash, so it loops straight into frame 1 (the bolt in him) */
export const TOTAL = Math.round(W[W.length - 1].e * FPS) + 3;
export const LOOPZAP = TOTAL - 4;

// ---------------- places (metres; each set far from the others) ----------------
export const FIELD: V3 = [0, 0, 0];        // open grass field under the storm (photo dome)
export const HILLS: V3 = [1000, 0, 0];     // the ranger's hills + the fire tower (photo dome)
export const ROAD: V3 = [2000, 0, 0];      // the mountain road at night (photo dome) + the ranger's jeep
export const YARD: V3 = [3000, 0, 0];      // his house and garden (photo dome + house)
export const STATION: V3 = [4000, 0, 0];   // the ranger station, inside (photo dome)
export const POND: V3 = [5000, 0, 0];      // the fishing pond in the forest (photo dome + water)
export const KITCHEN: V3 = [6000, 0, 0];   // his kitchen at the end (3D room)
export const TOWER: V3 = [HILLS[0] - 9, 0, HILLS[2] - 24];

// ---------------- shots ----------------
export type SetName = "field" | "hills" | "road" | "yard" | "station" | "pond" | "kitchen";
export type ShotDef = { id: number; a: number; b: number; light: LightName; set: SetName };
const S = (id: number, a: number, b: number, set: SetName, light: LightName = "cool"): ShotDef => ({ id, a, b, set, light });
export const SHOTS: ShotDef[] = [
  S(1, 0, wf(8), "field"),             // HOOK: frame 1, the bolt is IN him
  S(2, wf(8), wf(22), "field"),        // "the sky had a personal problem with him": low angle, the storm cloud over him
  S(3, wf(22), wf(36), "hills"),       // "He was a park ranger... standing outside, in the mountains"
  S(4, wf(36), wf(40), "hills"),       // "under the clouds. Genius.": tilt up to the black clouds, back down to his grin
  S(5, wf(40), wf(50), "hills"),       // STRIKE ONE: he runs out of the burning tower... ZAP
  S(6, wf(50), wf(56), "hills"),       // "His shoe now has a sunroof": close on the smoking shoe
  S(7, wf(56), wf(63), "road"),        // STRIKE TWO: the jeep on the mountain road at night... ZAP
  S(8, wf(63), wf(68), "road"),        // "Eyebrows: gone.": close on his face, smoking
  S(9, wf(68), wf(79), "yard"),        // STRIKE THREE: gardening at home... "found his address" ZAP
  S(10, wf(79), wf(90), "station", "warm"),  // STRIKE FOUR: indoors, smug... ZAP through the roof, hair on fire
  S(11, wf(90), wf(105), "station", "warm"), // "he starts carrying a bucket of water. Everywhere."
  S(12, wf(105), wf(116), "field"),    // STRIKE FIVE: the cloud follows him; he runs
  S(13, wf(116), wf(120), "field"),    // "The cloud is faster." ZAP
  S(14, wf(120), wf(130), "field"),    // hair on fire again: the bucket over his head
  S(15, wf(130), wf(142), "field"),    // STRIKE SIX: the cloud is back. ZAP. "a relationship"
  S(16, wf(142), wf(154), "pond"),     // STRIKE SEVEN: fishing... ZAP, hair on fire
  S(17, wf(154), wf(166), "pond"),     // a bear walks up and steals his fish
  S(18, wf(166), wf(177), "pond"),     // he fights the bear with a stick, on fire
  S(19, wf(177), wf(183), "hills"),    // the world record
  S(20, wf(183), TOTAL, "kitchen", "warm"),  // every storm: alone in the kitchen. Just in case.
];
SHOTS.sort((a, b) => a.a - b.a);
export const SCENE_START = 0;
export const SCENE_END = TOTAL;
export const shotById = (id: number) => SHOTS.find((s) => s.id === id)!;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- the strikes ----------------
/** [frame the bolt lands, shot, strike number (0 = a bolt that is not one of the seven)] */
export const ZAPS: [number, number, number][] = [
  [0, 1, 0], [wf(6) - 2, 1, 0],
  [LOOPZAP, 20, 0],
  [wf(49) - 1, 5, 1], [wf(62) - 1, 7, 2], [wf(76) - 1, 9, 3], [wf(86) - 1, 10, 4], [wf(119) - 1, 13, 5], [wf(135) - 2, 15, 6], [wf(150) - 1, 16, 7],
];
/** sheet lightning inside the clouds (no ground strike), for the storm shots */
export const SHEETS: [number, number][] = [[wf(18), 2], [wf(37), 4], [wf(109), 12], [wf(137), 15], [wf(190), 20], [wf(196), 20]];
export const zapIn = (id: number, f: number) => { for (const [z, s] of ZAPS) if (s === id && f >= z && f < z + 9) return { q: f - z, z }; return null; };
/** strikes so far (for the counter) */
export const strikeNo = (f: number) => { let n = 0; for (const [z, , k] of ZAPS) if (k && f >= z) n = Math.max(n, k); return n; };
/** "Strike N:" words: the counter slams in on them */
export const STRIKE_WORDS = [40, 56, 68, 79, 105, 130, 142].map((i, k) => [wf(i), k + 1] as [number, number]);
/** his hair is burning between these frames */
export const FIRE: [number, number][] = [[wf(87), wf(90) + 6], [wf(120) - 6, wf(124) + 2], [wf(151), TOTAL]];
export const hairFire = (f: number, id: number) => (id === 19 || id === 20 ? false : FIRE.some(([a, b]) => f >= a && f < b));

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
/** never static: a push toward the look point plus a slow sideways drift (alternating sides shot to shot) */
const at = (set: V3, pos: V3, look: V3, fov: number, f0 = 0, push = 0.0014, drift = 0.004) => (f: number): Shot => {
  const P = add(set, pos), L = add(set, look), u = Math.max(0, f - f0), k = Math.min(0.3, u * push * 1.8);
  const dx = L[0] - P[0], dz = L[2] - P[2], dl = Math.hypot(dx, dz) || 1, sd = (Math.floor(f0 / 7) % 2 ? 1 : -1) * Math.min(0.45, u * drift);
  return { pos: [P[0] + (L[0] - P[0]) * k - sd * dz / dl, P[1] + (L[1] - P[1]) * k, P[2] + (L[2] - P[2]) * k + sd * dx / dl], look: L, fov, roll: 0 };
};
/** where Roy stands in each set (feet) */
export const ROY: Record<number, V3> = {
  1: [0, 0, 0], 2: [0, 0, 0], 3: [0, 0, 0], 4: [0, 0, 0], 6: [0, 0, 0], 8: [0, 0, 0], 9: [0.4, 0, 1.0], 10: [0, 0, -0.55], 11: [0, 0, -0.55], 13: [1.5, 0, 0], 14: [1.5, 0, 0], 15: [0, 0, 0],
  16: [0, 0, 1.6], 17: [0, 0, 1.6], 18: [0, 0, 1.6], 19: [0, 0, 0], 20: [0, 0, -0.55],
};
/** the running shots: [from, to] path in set space */
export const RUN5: [V3, V3] = [[-4.5, 0, -12], [0.2, 0, -0.5]];
export const RUN12: [V3, V3] = [[-2.2, 0, 0], [1.5, 0, 0]];
const F = FIELD, Hh = HILLS, R = ROAD, Y = YARD, St = STATION, P = POND, K = KITCHEN;
const KEYS: Record<number, Key[]> = {
  1: [{ f: 0, s: at(F, [1.3, 1.1, 3.6], [0, 1.4, 0], 50, 0, 0.002, 0.006) }],
  2: [{ f: wf(8), s: at(F, [0.35, 0.45, 2.6], [0, 2.3, -1], 56, wf(8), 0.0012) }],
  3: [{ f: wf(22), s: (f) => { const u = glide((f - wf(22)) / (wf(36) - wf(22))); return { pos: add(Hh, [2.6 - 1.4 * u, 1.3, 4.6 - 1.6 * u]), look: add(Hh, [0, 1.25, 0]), fov: 44, roll: 0 }; } }],
  4: [{ f: wf(36), s: at(Hh, [0.8, 1.2, 2.6], [0, 1.4, 0], 44, wf(36), 0) },
    { f: wf(36) + 2, dur: 14, s: at(Hh, [0.8, 1.0, 2.6], [0, 9, -6], 60, wf(36), 0) },
    { f: wf(39) - 3, dur: 6, s: at(Hh, [0.5, 1.45, 1.6], [0, 1.5, 0], 40, wf(39), 0.002) }],
  5: [{ f: wf(40), s: (f) => ({ pos: add(Hh, [1.4, 1.0, 3.2]), look: add(Hh, [-0.8, 1.6, -8]), fov: 46, roll: 0 }) },
    { f: wf(46), dur: 30, s: () => ({ pos: add(Hh, [1.0, 1.1, 2.6]), look: add(Hh, [0, 1.2, 0]), fov: 46, roll: 0 }) }],
  6: [{ f: wf(50), s: at(Hh, [0.55, 0.3, 1.0], [0, 0.12, 0], 40, wf(50), 0.002) }],
  7: [{ f: wf(56), s: (f) => { const u = (f - wf(56)) / 30; return { pos: add(R, [3.2 + 0.0 * u, 1.3, 5.5]), look: add(R, [0, 1.0, 0]), fov: 48, roll: 0 }; } }],
  8: [{ f: wf(63), s: at(R, [1.35, 1.35, 0.9], [0, 1.45, 0], 38, wf(63), 0.0015) }],
  9: [{ f: wf(68), s: at(Y, [2.6, 1.4, 5.4], [0.4, 1.1, 0.5], 46, wf(68), 0.0014) }],
  10: [{ f: wf(79), s: at(St, [0.5, 1.4, 1.9], [0, 1.25, -0.55], 44, wf(79), 0.0016) },
    { f: wf(86) + 2, dur: 7, s: at(St, [0.45, 1.55, 2.6], [0, 1.6, -0.55], 46, wf(86) + 8, 0.0012) }],
  11: [{ f: wf(90), s: at(St, [-0.6, 1.35, 1.8], [0, 1.1, -0.55], 44, wf(90), 0.0016) }],
  12: [{ f: wf(105), s: at(F, [-0.8, 1.3, 7.0], [-1.1, 1.9, 0], 52, wf(105), 0.0008) },
    { f: wf(114), dur: 30, s: at(F, [0.4, 1.3, 7.0], [0.6, 1.9, 0], 52, wf(114), 0.0006) }],
  13: [{ f: wf(116), s: at(F, [2.6, 1.2, 5.0], [1.5, 2.2, 0], 54, wf(116), 0.001) }],
  14: [{ f: wf(120), s: at(F, [2.1, 1.45, 2.4], [1.5, 1.45, 0], 42, wf(120), 0.0016) }],
  15: [{ f: wf(130), s: at(F, [0.6, 0.9, 4.4], [0, 2.3, 0], 58, wf(130), 0.0012) },
    { f: wf(136) - 2, dur: 8, s: at(F, [0.4, 1.45, 1.8], [0, 1.45, 0], 40, wf(136), 0.0015) }],
  16: [{ f: wf(142), s: at(P, [2.0, 1.3, 4.6], [0, 1.0, 1.0], 46, wf(142), 0.0012) }],
  17: [{ f: wf(154), s: at(P, [1.6, 1.4, 5.2], [-0.6, 1.1, 1.3], 48, wf(154), 0.0012) }],
  18: [{ f: wf(166), s: at(P, [1.2, 1.3, 4.6], [-0.4, 1.2, 1.3], 46, wf(166), 0.0018) }],
  19: [{ f: wf(177), s: at(Hh, [0.4, 1.3, 3.2], [0, 1.6, 0], 46, wf(177), 0.0016) }],
  20: [{ f: wf(183), s: at(K, [0.3, 1.35, 3.4], [0.1, 1.05, -0.3], 48, wf(183), 0.0006) }],
};
/** punch-in zooms on the big words */
const PUNCH: [number, number][] = [[wf(6), 0.12], [wf(19), 0.1], [wf(39), 0.14], [wf(55), 0.12], [wf(64), 0.14], [wf(67), 0.1], [wf(78), 0.12], [wf(85), 0.12],
  [wf(104), 0.12], [wf(119), 0.1], [wf(124), 0.1], [wf(141), 0.14], [wf(157), 0.12], [wf(173), 0.12], [wf(176), 0.12], [wf(182), 0.12], [wf(188), 0.06], [wf(201), 0.06]];
const punchK = (id: number, f: number) => { const s = shotById(id); let k = 1; for (const [p, a] of PUNCH) if (p >= s.a && p < s.b && f >= p) k *= 1 - a * Math.min(1, ((f - p) / 5) ** 0.7); return k; };
const run2 = (id: number, f: number) => { const c = run(KEYS[id], f); return { ...c, fov: c.fov * punchK(id, f) }; };
/** every strike kicks the camera hard */
const nz = (f: number, s: number) => Math.sin(f * 2.1 + s) * 0.6 + Math.sin(f * 3.7 + s * 2.3) * 0.4;
const shake = (f: number) => { let a = 0; for (const [k] of ZAPS) if (f >= k && f < k + 16) a += 1.6 * Math.exp(-(f - k) / 4); for (const [k] of SHEETS) if (f >= k && f < k + 10) a += 0.25 * Math.exp(-(f - k) / 3); return a; };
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
export const dofAt = (_f: number, shot?: number): Dof => (shot === 12 || shot === 7 || shot === 5 || shot === 9 ? { cInf: 0 } : shot === 6 ? { cInf: 7 } : { cInf: 3 });
