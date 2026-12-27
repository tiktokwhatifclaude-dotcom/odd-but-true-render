// "The man who spent 18 years proving he wasn't dead" (Lal Bihari): shots timed to the narration (words.json),
// continuous cameras, zoom-through dissolves between places. Every place is a real 3D set.
import WORDS from "./words.json";
import type { LightName } from "./lights";
export const FPS = 30;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export type Word = { w: string; s: number; e: number };
export const W = WORDS as Word[];
export const wf = (i: number) => Math.round(W[i].s * FPS);
export const wfe = (i: number) => Math.round(W[i].e * FPS);
export const TOTAL = Math.round(W[W.length - 1].e * FPS) + 4;

// ---------------- places ----------------
export const OFFICE: V3 = [0, 0, 0];       // the land-records office: plaster room, file racks, almirahs, barred window, fan
export const FIELD: V3 = [1000, 0, 0];     // his village: dirt lanes, mud-brick houses, trees, his tiny plot / his funeral / his porch
export const JAIL: V3 = [2000, 0, 0];      // a stone cell with bars, a corridor outside
export const HALL: V3 = [3000, 0, 0];      // a community hall: stage, banner, rows of chairs, garlands

// ---------------- shots ----------------
export type SetName = "office" | "field" | "jail" | "hall";
export type ShotDef = { id: number; a: number; b: number; light: LightName; set: SetName };
const S = (id: number, a: number, b: number, set: SetName, light: LightName = "warm"): ShotDef => ({ id, a, b, set, light });
export const SHOTS: ShotDef[] = [
  S(1, 0, wf(11), "office"),            // HOOK: the stamp slams DEAD at frame 3; the camera tears up off the page to him, shouting across the desk
  S(2, wf(11), wf(20), "office"),       // "alive the whole time. The paperwork disagreed.": down onto the record, DEAD; up to his face
  S(3, wf(20), wf(32), "office"),       // his cousins slide the official an envelope of cash across the desk
  S(4, wf(32), wf(37), "field", "day"), // "to steal his tiny piece of land": the cousins hammer their stakes into his plot
  S(5, wf(37), wf(38), "field", "day"), // "Family.": he watches from the lane, deadpan
  S(6, wf(38), wf(55), "office"),       // he walks in: "Hi, I'm alive." "Sir, you're dead." stamp. "It says so right here."
  S(7, wf(55), wf(60), "office"),       // Step one: he slaps down a lawsuit. The official yawns.
  S(8, wf(60), wf(75), "jail", "cool"), // Step two: arrested on purpose, grinning at the bars; the guard stares
  S(9, wf(75), wf(100), "hall"),        // Step three: the rally... he loses... two people cheer
  S(10, wf(100), wf(117), "office"),    // Step four: his wife asks for a widow's pension
  S(11, wf(117), wf(127), "field", "day"), // Step five: his own funeral... and he walks up
  S(12, wf(127), wf(145), "field", "day"), // on his porch, typing letters signed "the late Lal Bihari"
  S(13, wf(145), wf(159), "office"),    // eighteen years later (grey hair): "Yeah. You're alive." stamp ALIVE
  S(14, wf(159), wf(172), "hall"),      // the Association of Dead People on stage
  S(15, wf(172), TOTAL, "hall"),        // a prize... not bad for a dead guy
];
SHOTS.sort((a, b) => a.a - b.a);
export const SCENE_START = 0;
export const SCENE_END = TOTAL;
export const shotById = (id: number) => SHOTS.find((s) => s.id === id)!;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const DISSOLVE = new Set([3, 4, 6, 8, 9, 10, 11, 12, 13, 14]);
export const CONT = new Set([2, 5, 7, 15]);
const DIS = 8;
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  const cur = shotAt(f), i = SHOTS.indexOf(cur);
  if (DISSOLVE.has(cur.id) && i > 0 && f < cur.a + DIS) return [{ id: SHOTS[i - 1].id, alpha: 1 }, { id: cur.id, alpha: smooth((f - cur.a + 1) / DIS) }];
  return [{ id: cur.id, alpha: 1 }];
};

// ---------------- staging (set space) ----------------
/** the official's desk (centre) and where everyone stands / sits in the office */
export const DESK: V3 = [0, 0, -0.35];
export const OFFICIAL: V3 = [0, 0, -1.0];   // sits behind the desk
export const LAL_OFF: V3 = [0.2, 0, 0.42];  // stands in front of it
export const WIFE_OFF: V3 = [-0.35, 0, 0.45];
export const COUS_OFF: V3[] = [[-0.3, 0, 0.42], [0.42, 0, 0.55]];
/** the stamp hits: [frame, shot, word] */
export const STAMPS: [number, number, "DEAD" | "ALIVE"][] = [[3, 1, "DEAD"], [wf(49) - 2, 6, "DEAD"], [wf(156) - 3, 13, "ALIVE"]];
/** the lawsuit file lands on the desk */
export const SUIT = wf(57);
/** his walk into the office (shot 6) and up to the funeral (shot 11) */
export const WALKIN: [V3, V3] = [[1.9, 0, 2.2], [0.2, 0, 0.42]];
export const FUNWALK: [V3, V3] = [[-3.3, 0, 1.9], [-1.55, 0, 1.15]];
/** the village: his plot (centre of the set), the funeral table, his porch */
export const PORCH: V3 = [3.2, 0, -2.2];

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
const O = OFFICE, Fd = FIELD, J = JAIL, H = HALL;
const c = (set: V3, pos: V3, look: V3, fov: number) => (): Shot => ({ pos: add(set, pos), look: add(set, look), fov, roll: 0 });
/** a slow drift from pos0 to pos1 between frames a and b (look fixed) */
const drift = (set: V3, p0: V3, p1: V3, look: V3, fov: number, a: number, b: number) => (f: number): Shot => {
  const u = clamp01((f - a) / (b - a)); return { pos: add(set, [p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u, p0[2] + (p1[2] - p0[2]) * u]), look: add(set, look), fov, roll: 0 };
};
const KEYS: Record<number, Key[]> = {
  // HOOK: tight on the register as the stamp slams (frame 3), the camera tears up and back off the page over the official's shoulder
  // onto Lal shouting across the desk; then settles on the two of them
  1: [{ f: 0, s: c(O, [0.05, 1.18, 0.0], [0.05, 0.78, -0.3], 40) },
    { f: 7, dur: 16, s: c(O, [-1.05, 1.62, -2.25], [0.25, 1.2, 0.42], 40) },
    { f: 30, dur: 70, s: c(O, [-1.15, 1.65, -2.4], [0.25, 1.2, 0.42], 36) },
    { f: wf(8), dur: 30, s: c(O, [1.6, 1.4, 1.6], [0.0, 1.05, -0.5], 46) }],
  // the record: down onto the page (DEAD), then up to his face at "disagreed"
  2: [{ f: wf(11), dur: 26, s: c(O, [0.3, 1.25, 0.15], [0.05, 0.78, -0.3], 38) },
    { f: wf(18) - 4, dur: 18, s: c(O, [-0.9, 1.5, -1.6], [0.22, 1.3, 0.42], 30) }],
  // the cousins pay: low across the desk from the side, the envelope travels between them
  3: [{ f: wf(20), s: drift(O, [-1.25, 1.75, -2.45], [-1.0, 1.62, -2.2], [0.1, 1.0, 0.35], 40, wf(20), wf(32)) }],
  // the plot: craning down from above the lane onto the cousins hammering stakes
  4: [{ f: wf(32), s: c(Fd, [0.6, 3.6, 5.4], [0, 0.6, 0], 46) }, { f: wf(32) + 2, dur: 120, s: c(Fd, [0.5, 1.6, 3.6], [0, 0.7, 0], 46) }],
  // "Family.": the camera swings to him standing in the lane, close
  5: [{ f: wf(37), dur: 18, s: c(Fd, [2.3, 1.5, 2.6], [1.5, 1.35, 1.2], 38) }],
  // he walks in (camera tracks him from the side), then over the official's shoulder for "Hi, I'm alive", then over his for "Sir, you're dead"
  6: [{ f: wf(38), s: (f) => { const u = smooth((f - wf(38)) / (wf(44) - 6 - wf(38))), x = 1.9 - 1.7 * u, z = 2.2 - 1.78 * u; return { pos: add(O, [x + 1.4, 1.45, z + 1.0]), look: add(O, [x - 0.2, 1.15, z - 0.5]), fov: 46, roll: 0 }; } },
    { f: wf(44) - 6, dur: 22, s: c(O, [-1.1, 1.62, -2.3], [0.25, 1.22, 0.42], 38) },
    { f: wf(47) - 2, dur: 20, s: c(O, [1.35, 1.6, 2.05], [-0.05, 0.95, -0.95], 38) },
    { f: wf(50) + 2, dur: 20, s: c(O, [0.85, 1.4, 0.15], [0.0, 0.85, -0.3], 40) }],
  // Step one: the file slaps down; pull back to the yawning official
  7: [{ f: wf(55), dur: 20, s: c(O, [1.3, 1.35, 1.2], [0.0, 1.0, -0.6], 44) }, { f: wf(59) - 4, dur: 20, s: c(O, [0.55, 1.4, 0.6], [0.0, 1.15, -1.0], 38) }],
  // the cell: from the corridor, pushing in through the bars to him
  8: [{ f: wf(60), s: drift(J, [0.9, 1.45, 2.6], [0.3, 1.42, 1.25], [0.0, 1.3, 0.1], 44, wf(60), wf(68)) },
    { f: wf(68), dur: 24, s: c(J, [0.15, 1.4, 0.95], [0.0, 1.35, 0.1], 40) }],
  // the rally: from the back of the crowd, craning up to the stage; close on him when he loses; out to the two cheering
  9: [{ f: wf(75), s: c(H, [0.5, 2.6, 7.6], [0, 1.5, 0], 46) }, { f: wf(75) + 2, dur: 90, s: c(H, [0.3, 1.9, 4.6], [0, 1.7, -0.3], 44) },
    { f: wf(91) - 4, dur: 18, s: c(H, [0.25, 1.65, 1.9], [0, 1.65, -0.3], 38) },
    { f: wf(93), dur: 24, s: c(H, [-1.8, 1.4, 5.6], [0.2, 1.1, 2.6], 46) }],
  // the pension: wide on the three of them, then on the official's face
  10: [{ f: wf(100), s: drift(O, [1.9, 1.45, 1.7], [1.6, 1.42, 1.45], [-0.1, 1.05, -0.4], 46, wf(100), wf(108)) },
    { f: wf(108), dur: 20, s: c(O, [1.3, 1.45, 1.1], [0.0, 1.05, -1.0], 36) },
    { f: wf(113) - 2, dur: 20, s: c(O, [-1.3, 1.6, -2.0], [0.0, 1.2, 0.45], 40) }],
  // the funeral: mourners at the portrait; he walks up behind; everyone turns
  11: [{ f: wf(117), s: drift(Fd, [2.0, 1.95, 3.7], [1.7, 1.85, 3.2], [-0.35, 0.95, -0.3], 44, wf(117), wf(124)) },
    { f: wf(124) - 6, dur: 24, s: c(Fd, [1.7, 1.95, 4.3], [-1.0, 0.9, 0.6], 48) }],
  // his porch: low in front of the little table, pushing in as he types and signs
  12: [{ f: wf(127), s: drift(Fd, [3.0, 1.3, 0.2], [3.1, 1.25, -0.5], [3.2, 0.95, -2.2], 42, wf(127), wf(145)) }],
  // eighteen years later: over his shoulder to the official, stamp ALIVE, around to his face
  13: [{ f: wf(145), s: c(O, [1.35, 1.6, 2.05], [-0.05, 0.95, -0.95], 38) },
    { f: wf(155) - 8, dur: 12, s: c(O, [0.3, 1.25, 0.15], [0.05, 0.8, -0.3], 38) },
    { f: wf(157), dur: 18, s: c(O, [-1.1, 1.62, -2.3], [0.25, 1.22, 0.42], 38) }],
  // the club on stage: from the seats, craning up
  14: [{ f: wf(159), s: c(H, [0.4, 1.4, 6.2], [0, 1.4, 0], 46) }, { f: wf(159) + 2, dur: 100, s: c(H, [0.2, 1.75, 3.9], [0, 1.6, -0.4], 44) }],
  // the prize: in on him and the trophy; he turns to us at "dead guy"
  15: [{ f: wf(172), dur: 30, s: c(H, [0.55, 1.75, 2.1], [0.15, 1.55, -0.3], 38) }, { f: wf(179), dur: 30, s: c(H, [0.25, 1.7, 1.4], [0.05, 1.6, -0.3], 34) }],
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
const shake = (f: number) => { let a = 0; for (const [k] of STAMPS) if (f >= k && f < k + 12) a += 0.9 * Math.exp(-(f - k) / 3); if (f >= SUIT && f < SUIT + 10) a += 0.5 * Math.exp(-(f - SUIT) / 3); return a; };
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
export const dofAt = (_f: number, shot?: number): Dof => (shot === 4 || shot === 9 || shot === 11 || shot === 14 ? { cInf: 0 } : { cInf: 2.5 });
