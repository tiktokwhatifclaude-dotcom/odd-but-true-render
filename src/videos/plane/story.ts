// "The man who ate an airplane" (Michel Lotito): shot timeline timed to the narration (words.json) and camera keys.
// Rick's grammar: frame 1 is the strangest moment (mid-bite on the plane), a new set-up on almost every clause.
import WORDS from "./words.json";
import type { LightName } from "./lights";
export const FPS = 30;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export type Word = { w: string; s: number; e: number };
export const W = WORDS as Word[];
/** start frame of word i */
export const wf = (i: number) => Math.round(W[i].s * FPS);
export const TOTAL = Math.round(W[W.length - 1].e * FPS) + 8;

// ---------------- places (metres; each set far from the others) ----------------
export const HANGAR: V3 = [0, 0, 0];      // the hangar (photo dome), the Cessna at the origin, nose toward +z
export const KITCHEN: V3 = [1000, 0, 0];  // the family kitchen (Lotito at nine)
export const LAB: V3 = [2000, 0, 0];      // the doctor's room (photo dome)
export const SHOW: V3 = [3000, 0, 0];     // the show hall (photo dome)
export const BED: V3 = [4000, 0, 0];      // a bedroom
export const HTAB: V3 = [-7, 0, 7];       // the eating table in the hangar (plate, oil, water)
export const PILE: V3 = [7, 0, -6];       // the metal heap in the hangar

// ---------------- shots ----------------
export type SetName = "hangar" | "kitchen" | "lab" | "show" | "bed" | "paper";
export type ShotDef = { id: number; a: number; b: number; light: LightName; set: SetName };
const S = (id: number, a: number, b: number, set: SetName, light: LightName = "day"): ShotDef => ({ id, a, b, set, light });
export const SHOTS: ShotDef[] = [
  S(1, 0, wf(6), "hangar"),            // HOOK: mid-bite on the propeller, a wing already gone
  S(2, wf(6), wf(10), "paper"),        // "Not the airplane food.": a drawn airline meal tray, crossed out
  S(3, wf(10), wf(12), "hangar"),      // "The airplane.": wide, the half-eaten plane, him chewing beside it
  S(4, wf(12), wf(18), "kitchen", "warm"),  // "It started when he was nine.": the kid at the kitchen table
  S(5, wf(18), wf(22), "kitchen", "warm"),  // "Other kids wanted candy...": two kids with ice creams
  S(6, wf(22), wf(27), "kitchen", "warm"),  // "he wanted glass. And metal.": the kid crunches a glass, then a fork
  S(7, wf(27), wf(30), "lab", "cool"), // "Doctors X-rayed him.": the doctor with the film, the kid beside him
  S(8, wf(30), wf(41), "lab", "cool"), // "twice as thick": the doctor's shocked face, 2x THICKER
  S(9, wf(41), wf(47), "show", "warm"),     // "So he made it a show.": on stage under the spotlight
  S(10, wf(47), wf(54), "show", "warm"),    // "Monsieur Mangetout": the poster
  S(11, wf(54), wf(56), "show", "warm"),    // "Mister Eats-Everything": the crowd gasps
  S(12, wf(56), wf(57), "paper"),      // "Bicycles."
  S(13, wf(57), wf(59), "paper"),      // "Shopping carts."
  S(14, wf(59), wf(61), "show", "warm"),    // "Seven TVs.": a stack of TVs, he takes a bite
  S(15, wf(61), wf(63), "bed", "warm"),     // "A bed.": he chews on the bed frame
  S(16, wf(63), wf(67), "paper"),      // "A coffin... handles included."
  S(17, wf(67), wf(72), "hangar"),     // "Then he wanted something bigger.": he looks up, eyes widening
  S(18, wf(72), wf(75), "hangar"),     // "A real airplane.": the whole Cessna, hero angle
  S(19, wf(75), wf(81), "hangar"),     // "He sawed it into tiny pieces.": the plane in parts, sparks
  S(20, wf(81), wf(93), "hangar"),     // "Every bite... oil and a glass of water": at the table
  S(21, wf(93), wf(100), "hangar"),    // "Almost a kilo of metal a day.": 900 g / DAY
  S(22, wf(100), wf(106), "hangar"),   // "Bolt by bolt. Wing by wing.": parts vanish one by one
  S(23, wf(106), wf(113), "hangar"),   // "Two years later... the plane was gone.": one wheel left, belly pat
  S(24, wf(113), wf(123), "hangar"),   // "nine tons of metal": the heap, 9 TONS
  S(25, wf(123), wf(133), "show", "warm"),  // "Guinness... a brass plaque": the presentation
  S(26, wf(133), TOTAL, "show", "warm"),    // "He ate the plaque.": CRUNCH
];
SHOTS.sort((a, b) => a.a - b.a);
export const SCENE_START = 0;
export const SCENE_END = TOTAL;
export const shotById = (id: number) => SHOTS.find((s) => s.id === id)!;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- the plane's parts over the story ----------------
export type PartName = "lwing" | "rwing" | "htail" | "vtail" | "prop" | "lwheel" | "rwheel" | "nwheel" | "ldoor" | "rdoor" | "body";
/** the beats of "bolt by bolt, wing by wing": a part goes on each */
export const GONE22: [PartName, number][] = [["nwheel", wf(100) + 2], ["prop", wf(102) + 2], ["lwing", wf(103) + 2], ["rwing", wf(105) + 2], ["htail", wf(105) + 14]];
/** parts present (in place) per shot: whole plane, or with its left wing eaten (the hook) */
export const planeParts = (id: number, f: number): PartName[] | null => {
  const ALL: PartName[] = ["lwing", "rwing", "htail", "vtail", "prop", "lwheel", "rwheel", "nwheel", "ldoor", "rdoor", "body"];
  if (id === 1 || id === 3) return ALL.filter((p) => p !== "lwing");
  if (id === 17 || id === 18 || id === 20 || id === 21) return id === 20 || id === 21 ? null : ALL;
  if (id === 22) return ALL.filter((p) => p !== "lwheel" && p !== "rdoor" && p !== "ldoor" && !GONE22.some(([q, g]) => q === p && f >= g));
  if (id === 23) return ["rwheel"];
  return null;
};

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
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), (k.dur ?? 24) <= 8 ? easeQ((f - k.f) / (k.dur ?? 24)) : glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** a held framing that never stands dead still: a slow push toward the look point (positions relative to a set) */
/** never static: a push toward the look point plus a slow sideways drift (alternating sides shot to shot) */
const at = (set: V3, pos: V3, look: V3, fov: number, f0 = 0, push = 0.0014, drift = 0.004) => (f: number): Shot => {
  const P = add(set, pos), L = add(set, look), u = Math.max(0, f - f0), k = Math.min(0.3, u * push * 1.8);
  const dx = L[0] - P[0], dz = L[2] - P[2], dl = Math.hypot(dx, dz) || 1, sd = (Math.floor(f0 / 7) % 2 ? 1 : -1) * Math.min(0.45, u * drift);
  return { pos: [P[0] + (L[0] - P[0]) * k - sd * dz / dl, P[1] + (L[1] - P[1]) * k, P[2] + (L[2] - P[2]) * k + sd * dx / dl], look: L, fov, roll: 0 };
};
// The plane sits nose +z at the hangar origin: the propeller ~ (0, 1.1, 3.3), the wings 2.2 m up, tail at -z.
export const PROP: V3 = [0, 1.05, 3.45];
/** where Lotito stands in the hangar shots */
export const LOT_HOOK: V3 = [0.55, 0, 3.75];
const H = HANGAR, K = KITCHEN, L = LAB, Sh = SHOW, B = BED;
const KEYS: Record<number, Key[]> = {
  1: [{ f: 0, s: at(H, [1.9, 1.38, 6.1], [0.4, 1.25, 3.5], 42, 0, 0.0016, 0.006) }],
  3: [{ f: wf(10), s: at(H, [6.2, 1.6, 8.4], [0.3, 1.0, 0.6], 46, wf(10), 0.0012) }],
  4: [{ f: wf(12), s: at(K, [0.5, 1.3, 3.15], [0.15, 0.85, 0.8], 46, wf(12), 0.0015) }],
  5: [{ f: wf(18), s: at(K, [0.2, 1.3, 3.3], [0.15, 0.8, 0.9], 64, wf(18), 0.0012) }],
  6: [{ f: wf(22), s: at(K, [0.35, 1.25, 2.95], [0.15, 0.95, 0.9], 40, wf(22), 0.0018) }],
  7: [{ f: wf(27), s: at(L, [0.4, 1.5, 3.2], [0, 1.25, 0], 44, wf(27), 0.0015) }],
  8: [{ f: wf(30), s: at(L, [0.0, 1.5, 2.6], [-0.35, 1.35, 0], 40, wf(30), 0.0012) },
    { f: wf(36) - 3, dur: 6, s: at(L, [-0.15, 1.5, 1.9], [-0.35, 1.42, 0], 38, wf(36), 0.001) }],
  9: [{ f: wf(41), s: at(Sh, [0.4, 2.0, 6.4], [0, 1.0, 0], 44, wf(41), 0.0015) }],
  10: [{ f: wf(47), s: at(Sh, [0.4, 2.0, 6.4], [0, 1.0, 0], 44, wf(41), 0.0015) }],
  11: [{ f: wf(54), s: at(Sh, [0.3, 1.5, 4.4], [0.2, 1.3, 9.0], 44, wf(54), 0.0015) }],
  14: [{ f: wf(59), s: at(Sh, [0.9, 1.35, 3.8], [-0.25, 1.0, 0], 46, wf(59), 0.002) }],
  15: [{ f: wf(61), s: at(B, [0.9, 1.3, 3.7], [0.85, 0.9, 0.3], 48, wf(61), 0.002) }],
  17: [{ f: wf(67), s: at(H, [1.4, 1.35, 6.9], [0.6, 1.55, 4.6], 40, wf(67), 0.0016) }],
  18: [{ f: wf(72), s: (f) => { const u = glide((f - wf(72)) / (wf(75) - wf(72))); return { pos: add(H, [5.5 - 1.5 * u, 0.45, 8.2 - 0.6 * u]), look: add(H, [0, 1.35, 0]), fov: 50, roll: 0 }; } }],
  19: [{ f: wf(75), s: at(H, [0.5, 8.5, 12], [0, 0.2, 0.5], 50, wf(75), 0.001) }],
  20: [{ f: wf(81), s: at(H, [HTAB[0] + 0.25, 1.3, HTAB[2] + 2.1], [HTAB[0], 1.0, HTAB[2]], 40, wf(81), 0.0015) }],
  21: [{ f: wf(93), s: at(H, [HTAB[0] + 0.15, 1.45, HTAB[2] + 2.2], [HTAB[0], 1.3, HTAB[2]], 42, wf(93), 0.0015) }],
  22: [{ f: wf(100), s: at(H, [8.5, 2.6, 10.5], [0, 1.0, 0.4], 46, wf(100), 0.0008) }],
  23: [{ f: wf(106), s: at(H, [5.5, 1.6, 9], [0, 0.9, 0.6], 46, wf(106), 0.0012) }],
  24: [{ f: wf(113), s: at(H, [PILE[0] + 3.5, 1.3, PILE[2] + 8], [PILE[0], 1.6, PILE[2]], 48, wf(113), 0.0012) }],
  25: [{ f: wf(123), s: at(Sh, [0.3, 1.5, 4.4], [-0.1, 1.3, 0], 44, wf(123), 0.0015) }],
  26: [{ f: wf(133), s: at(Sh, [0.15, 1.5, 2.0], [0, 1.4, 0], 36, wf(133), 0.0015) }],
};
for (const id of [2, 12, 13, 16]) KEYS[id] = [{ f: 0, s: at(H, [8, 2, 10], [0, 1, 0], 46) }]; // paper shots: the 3D is hidden under the page
/** camera kicks (frame, strength): a decaying hand-held jolt on the beats */
const KICKS: [number, number][] = [[2, 1.0], [wf(24) + 1, 0.6], [wf(26) + 1, 0.6], [wf(36), 0.6], [wf(56), 0.5], [wf(57), 0.5], [wf(64), 0.5], [wf(72), 0.6], [wf(136) + 2, 1.2]];
const nz = (f: number, s: number) => Math.sin(f * 2.1 + s) * 0.6 + Math.sin(f * 3.7 + s * 2.3) * 0.4;
const shake = (f: number) => { let a = 0; for (const [k, s] of KICKS) if (f >= k && f < k + 14) a += s * Math.exp(-(f - k) / 3.2); return a; };
export const WHIPS: [number, number][] = [];
export const whipAt = (f: number) => { for (const [a, n] of WHIPS) if (f >= a && f < a + n) return Math.sin(Math.PI * (f - a + 0.5) / n); return 0; };
/** punch-in zooms on the big words: [frame, strength]: fov narrows fast and holds until the shot ends */
const PUNCH: [number, number][] = [[wf(11), 0.14], [wf(17), 0.1], [wf(24), 0.12], [wf(26), 0.1], [wf(46), 0.12], [wf(55), 0.14], [wf(60), 0.14], [wf(66), 0.12],
  [wf(71), 0.16], [wf(74), 0.12], [wf(80), 0.1], [wf(92), 0.1], [wf(99), 0.12], [wf(105), 0.12], [wf(112), 0.12], [wf(120), 0.16], [wf(130), 0.12], [wf(136) - 2, 0.2]];
const punchK = (id: number, f: number) => { const s = shotById(id); let k = 1; for (const [p, a] of PUNCH) if (p >= s.a && p < s.b && f >= p) k *= 1 - a * Math.min(1, ((f - p) / 5) ** 0.7); return k; };
const run2 = (id: number, f: number) => { const c = run(KEYS[id], f); return { ...c, fov: c.fov * punchK(id, f) }; };
export const baseCam = (id: number, f: number): Cam => run2(id, f);
export const camAt = (id: number, f: number): Cam => {
  const c = run2(id, f), a = shake(f);
  if (a < 0.001) return c;
  const d = 0.03 * a;
  return { ...c, pos: [c.pos[0] + d * nz(f, 1), c.pos[1] + d * nz(f, 2), c.pos[2] + d * nz(f, 3)], look: [c.look[0] + d * nz(f, 4), c.look[1] + d * nz(f, 5), c.look[2] + d * nz(f, 6)], roll: c.roll + 0.025 * a * nz(f, 7) };
};

// ---------------- depth of field ----------------
export type Dof = { cInf: number; focus?: (f: number) => V3 };
export const dofAt = (_f: number, shot?: number): Dof => {
  if (shot === 3 || shot === 18 || shot === 19 || shot === 22 || shot === 23 || shot === 24) return { cInf: 0 };
  if (shot === 2 || shot === 20 || shot === 21) return { cInf: 6 };
  return { cInf: 3 };
};
