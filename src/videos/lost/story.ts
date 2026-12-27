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
/** scene changes: zoom-through crossfades between places; in the same place no cut, the camera carries on (CONT) */
export const DISSOLVE = new Set([3, 4, 5, 7]);
export const CONT = new Set([2, 6, 8, 9, 10, 11]);
const DIS = 8;
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  const cur = shotAt(f), i = SHOTS.indexOf(cur);
  if (DISSOLVE.has(cur.id) && i > 0 && f < cur.a + DIS) return [{ id: SHOTS[i - 1].id, alpha: 1 }, { id: cur.id, alpha: smooth((f - cur.a + 1) / DIS) }];
  return [{ id: cur.id, alpha: 1 }];
};
/** where he walks in the opening (to the pine with his own poster on it) */
export const HIM1: [V3, V3] = [[1.2, 0, -2.6], [2.35, 0, -0.25]];
export const him1At = (f: number): V3 => { const u = clamp01(f / (wf(9) + 4)); return [HIM1[0][0] + (HIM1[1][0] - HIM1[0][0]) * u, 0, HIM1[0][2] + (HIM1[1][2] - HIM1[0][2]) * u]; };
/** shot 6: he stumbles out of the trees (left) to the back of the crowd at the base */
export const STUMBLE: [V3, V3] = [[-4.6, 0, -0.6], [-2.7, 0, 3.7]];
export const stumbleAt = (f: number): V3 => { const u = clamp01((f - wf(45)) / (wf(52) - wf(45))); return [STUMBLE[0][0] + (STUMBLE[1][0] - STUMBLE[0][0]) * u, 0, STUMBLE[0][2] + (STUMBLE[1][2] - STUMBLE[0][2]) * u]; };
/** shot 7: his search route: out of the crowd -> the pine he peeks behind -> the ferns he checks -> next to a volunteer */
export const ROUTE7: [number, V3][] = [[0, [-0.8, 0, 0.6]], [0, [-1.7, 0, -0.6]], [0, [-1.95, 0, -1.05]], [0, [-0.2, 0, 0.3]], [0, [0.95, 0, 0.75]], [0, [0.4, 0, 0.2]]];
export const SHOUT = { him: [0.15, 0, -0.2] as V3, lead: [-0.9, 0, -0.35] as V3, friendFrom: [2.6, 0, -1.6] as V3, friendTo: [0.95, 0, -0.45] as V3 };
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
const c = (set: V3, pos: V3, look: V3, fov: number) => (): Shot => ({ pos: add(set, pos), look: add(set, look), fov, roll: 0 });
const H1 = (f: number) => him1At(f);
const KEYS: Record<number, Key[]> = {
  // HOOK: low behind searchers sweeping the misty forest with flashlights; the camera glides forward past them to the one walking toward
  // us... and settles on his face as he reaches a pine
  1: [{ f: 0, s: c(W0, [-1.6, 1.05, 2.4], [-0.6, 1.25, -3.0], 54) },
    { f: 6, dur: 70, s: (f) => { const p = H1(f); return { pos: add(W0, [p[0] - 0.35, 1.5, p[2] + 1.7]), look: add(W0, [p[0], 1.45, p[2]]), fov: 44, roll: 0 }; } }],
  // "The missing guy was him.": the camera drifts right onto the MISSING poster on the pine beside him (his face), and back to him
  2: [{ f: wf(10), s: c(W0, [2.0, 1.55, 2.2], [2.05, 1.45, -0.35], 46) }, { f: wf(10) + 2, dur: 40, s: c(W0, [2.0, 1.55, 1.6], [2.05, 1.48, -0.35], 44) }],
  // the night before: the campfire, a slow push; he gets up and wanders off into the dark, the camera follows a little
  3: [{ f: wf(15), s: c(Cp, [0.15, 1.45, 4.0], [0.0, 0.85, -0.2], 54) }, { f: wf(15) + 2, dur: 70, s: c(Cp, [0.0, 1.35, 3.0], [-0.1, 0.9, -0.2], 50) },
    { f: wf(24), dur: 30, s: c(Cp, [-0.4, 1.4, 2.8], [-1.2, 1.0, -1.6], 50) }],
  // his wife on the phone at home, slow push
  4: [{ f: wf(29), s: c(H, [0.9, 1.5, 2.6], [0.4, 1.3, 0.3], 46) }, { f: wf(29) + 2, dur: 50, s: c(H, [0.7, 1.45, 1.8], [0.4, 1.4, 0.4], 42) }],
  // the base: from high behind the crowd, gathered round the leader at the map table; a slow crane down
  5: [{ f: wf(34), s: c(B, [-0.6, 2.9, 4.6], [0.5, 1.0, -0.6], 56) }, { f: wf(34) + 2, dur: 66, s: c(B, [-0.9, 1.8, 3.9], [0.4, 1.2, -0.6], 52) }],
  // meanwhile: the camera swings left to the trees as he stumbles out, follows him to the back of the crowd
  6: [{ f: wf(44), s: (f) => { const p = stumbleAt(f); return { pos: add(W0, [p[0] - 1.2, 1.5, p[2] + 3.4]), look: add(W0, [p[0] + 0.4, 1.2, p[2]]), fov: 50, roll: 0 }; } },
    { f: wf(52), dur: 34, s: c(W0, [-4.4, 1.55, 6.6], [-2.2, 1.3, 3.0], 48) }],
  // he searches: following him from the crowd to the pine he peeks behind, then to the ferns he checks, then helping out
  7: [{ f: wf(60), s: c(W0, [0.2, 1.5, 3.4], [-0.8, 1.2, 0.4], 50) }, { f: wf(63) - 6, dur: 24, s: c(W0, [-0.9, 1.45, 1.4], [-2.0, 1.35, -1.1], 46) },
    { f: wf(66) - 4, dur: 26, s: c(W0, [1.6, 1.15, 2.8], [0.95, 0.75, 0.7], 48) }, { f: wf(68) - 2, dur: 22, s: c(W0, [0.9, 1.5, 2.8], [0.55, 1.3, 0.2], 48) }],
  // the shouting: wide among the searchers all calling out in different directions -> a slow push into his face: it's HIS name
  8: [{ f: wf(70), s: c(W0, [0.9, 1.7, 3.6], [0.1, 1.3, -0.6], 54) }, { f: wf(72), dur: 70, s: c(W0, [0.4, 1.5, 1.6], [0.15, 1.45, -0.2], 42) }, { f: wf(79) - 4, dur: 16, s: c(W0, [0.25, 1.5, 0.9], [0.15, 1.5, -0.2], 38) }],
  // cold sweat; he turns to the leader: "I'm right here! It's me!"; pull back to a two-shot; nobody believes him
  9: [{ f: wf(82), s: c(W0, [0.25, 1.5, 0.9], [0.15, 1.5, -0.2], 38) }, { f: wf(88) - 6, dur: 24, s: c(W0, [0.1, 1.5, 2.0], [-0.35, 1.4, -0.3], 46) }, { f: wf(94), dur: 30, s: c(W0, [0.2, 1.6, 3.2], [-0.2, 1.3, -0.5], 52) }],
  // his friend comes through the crowd and points: that's him!; everyone turns
  10: [{ f: wf(97), s: c(W0, [0.2, 1.6, 3.2], [-0.2, 1.3, -0.5], 52) }, { f: wf(98), dur: 50, s: c(W0, [1.4, 1.55, 2.4], [0.5, 1.35, -0.4], 50) }, { f: wf(104), dur: 40, s: c(W0, [0.5, 1.6, 2.9], [0.1, 1.35, -0.4], 50) }],
  // the man who was searching with them the whole time: crane up and back over everyone gathered round him
  11: [{ f: wf(111), s: c(W0, [0.5, 1.6, 2.9], [0.1, 1.35, -0.4], 50) }, { f: wf(111) + 2, dur: 60, s: c(W0, [0.4, 3.2, 4.4], [0.0, 0.9, -0.6], 56) }],
};
const push = (c: Cam, k: number): Cam => ({ ...c, pos: [c.pos[0] + (c.look[0] - c.pos[0]) * k, c.pos[1] + (c.look[1] - c.pos[1]) * k, c.pos[2] + (c.look[2] - c.pos[2]) * k] as V3, fov: c.fov * (1 - 0.35 * k) });
const run2 = (id: number, f: number): Cam => {
  const sh = shotById(id), i = SHOTS.indexOf(sh), next = SHOTS[i + 1], prev = SHOTS[i - 1];
  let c = run(KEYS[id], f);
  if (CONT.has(id) && prev) { const p0 = run2(prev.id, sh.a - 1), u = glide((f - sh.a) / 30); if (u < 1) c = mixC(p0, c, u); }
  if (next && DISSOLVE.has(next.id) && f >= next.a - 10) { const u = clamp01((f - (next.a - 10)) / (10 + DIS)); c = push(c, 0.45 * u * u); }
  if (DISSOLVE.has(id) && f < sh.a + 20) { const u = clamp01((f - sh.a) / 20); c = push(c, 0.4 * (1 - u) * (1 - u)); }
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
export const dofAt = (_f: number, shot?: number): Dof => (shot === 2 ? { cInf: 6 } : { cInf: 3 });
