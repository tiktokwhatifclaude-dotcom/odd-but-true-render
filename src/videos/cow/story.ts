// "Germany's most wanted cow" (Yvonne, Bavaria 2011): shots timed to the narration (words.json), continuous cameras,
// zoom-through dissolves between places. Every place is a real 3D set; only the people and the cows are drawn.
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
export const FARM: V3 = [0, 0, 0];         // her farm: pasture, electric fence, barn, farmhouse, cattle trailer; the herd's field; the sanctuary
export const FOREST: V3 = [1000, 0, 0];    // the Bavarian forest: pines, undergrowth, a clearing, a forest road
export const ROOM: V3 = [2000, 0, 0];      // a living room watching the news
export const NEWS: V3 = [3000, 0, 0];      // the newspaper office
export const FIELD: V3 = [0, 0, -60];      // (in the farm set) the neighbour's field with the herd
export const SANCT: V3 = [70, 0, 0];       // (in the farm set) the animal sanctuary

// ---------------- shots ----------------
export type SetName = "farm" | "forest" | "room" | "news";
export type ShotDef = { id: number; a: number; b: number; light: LightName; set: SetName };
const S = (id: number, a: number, b: number, set: SetName, light: LightName = "day"): ShotDef => ({ id, a, b, set, light });
export const SHOTS: ShotDef[] = [
  S(1, 0, wf(6), "farm"),                 // HOOK "This cow was Germany's most wanted.": she charges straight at the camera, which backs away in front of her
  S(2, wf(6), wf(12), "farm"),            // "Yvonne was days away from the": close on her grazing; she looks up, worried
  S(3, wf(12), wf(13), "farm"),           // "slaughterhouse.": the cattle trailer, ramp down; the trucker waits, the farmer points at her
  S(4, wf(13), wf(20), "farm"),           // "So she smashed through an electric fence": low by the fence, she bursts through, sparks
  S(5, wf(20), wf(26), "farm"),           // "and ran straight into the forest.": tracking with her into the trees
  S(6, wf(26), wf(30), "forest"),         // "Farmers couldn't catch her.": the farmer and the trucker chase, trip
  S(7, wf(30), wf(34), "forest"),         // "Police couldn't catch her.": two policemen run at us, one face-plants
  S(8, wf(34), wf(42), "forest"),         // "Then she almost crashed into a police car,": the car brakes hard as she crosses the road
  S(9, wf(42), wf(51), "forest"),         // "and hunters got permission to shoot her on sight.": low on the hunters by their high seat and jeep
  S(10, wf(51), wf(59), "room", "home"),  // "the whole country picked a side": a family cheering at the TV
  S(11, wf(59), wf(68), "news", "home"),  // "A newspaper offered ten thousand euros": the front page slams down
  S(12, wf(68), wf(72), "forest"),        // "They tried a helicopter.": tilt up through the pines to the helicopter
  S(13, wf(72), wf(74), "forest", "night"), // "Infrared cameras.": night, the infrared man at his glowing camera
  S(14, wf(74), wf(79), "forest"),        // "Her own calf as bait.": the calf tied to a post, calling for her
  S(15, wf(79), wf(85), "forest"),        // "They even called an animal psychic.": the psychic over her glowing crystal ball
  S(16, wf(85), wf(86), "forest"),        // "Nothing." (hard cut): the search party in an empty clearing; she chews in the bushes behind them
  S(17, wf(86), wf(90), "forest"),        // "Yvonne stayed free": grazing happily in her clearing
  S(18, wf(90), wf(93), "forest", "golden"), // "for three whole months.": the same clearing, golden, time has passed
  S(19, wf(93), wf(100), "farm"),         // "In the end, she just got lonely.": close on her, sad, the herd far off across the field
  S(20, wf(100), wf(104), "farm"),        // "She jumped a fence,": low angle, she sails over the rails
  S(21, wf(104), wf(112), "farm"),        // "joined a herd of cows in a field,": crane up over her among the herd
  S(22, wf(112), wf(118), "farm"),        // "and they caught her right there.": the farmer and the keeper walk up with a rope
  S(23, wf(118), wf(123), "farm"),        // "And instead of the slaughterhouse,": the empty cattle trailer; the trucker shrugs
  S(24, wf(123), wf(134), "farm", "golden"), // "she spent the rest of her life at an animal sanctuary.": the sanctuary, golden
  S(25, wf(134), TOTAL, "farm", "golden"),   // "Not bad for Germany's most wanted.": she turns to us, chewing, smug
];
SHOTS.sort((a, b) => a.a - b.a);
export const SCENE_START = 0;
export const SCENE_END = TOTAL;
export const shotById = (id: number) => SHOTS.find((s) => s.id === id)!;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
// one continuous camera inside each place; a dissolve only when the story changes place or time; a hard cut on "Nothing."
export const DISSOLVE = new Set([2, 6, 10, 11, 12, 13, 14, 17, 18, 19, 23, 24]);
export const CONT = new Set([3, 4, 5, 7, 8, 9, 15, 20, 21, 22, 25]);
const DIS = 8;
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  const cur = shotAt(f), i = SHOTS.indexOf(cur);
  if (DISSOLVE.has(cur.id) && i > 0 && f < cur.a + DIS) return [{ id: SHOTS[i - 1].id, alpha: 1 }, { id: cur.id, alpha: smooth((f - cur.a + 1) / DIS) }];
  return [{ id: cur.id, alpha: 1 }];
};

// ---------------- staging (set space) ----------------
/** the electric fence runs along x at z = FENCE_Z; she breaks through it at x = 0 */
export const FENCE_Z = 2.0;
/** the charge: from the pasture through the fence (hook, toward the camera) */
export const CHARGE: [V3, V3] = [[-3.5, 0, -3.0], [6.5, 0, 9.5]];
/** shots 4-5: the run, from the pasture through the break in the fence (x 0) to the forest edge */
export const RUN = (f: number): V3 => { const A: V3 = [0.5, 0, -4.5], B: V3 = [0, 0, 2.0], C: V3 = [14.0, 0, 7.5], fb = wf(15) + 4;
  if (f < fb) { const u = (f - (fb - 37)) / 37; return [A[0] + (B[0] - A[0]) * u, 0, A[2] + (B[2] - A[2]) * u]; }
  const u = Math.min(1.1, (f - fb) / (wf(26) + 6 - fb)); return [B[0] + (C[0] - B[0]) * u, 0, B[2] + (C[2] - B[2]) * u]; };
/** the run across the meadow to the forest edge (shot 3, side-on) */
export const DASH: [V3, V3] = [[-1.0, 0, 3.0], [14.0, 0, 7.5]];
/** the forest: her dodge path round the trees (shot 4) and the road crossing (shot 5) */
export const DODGE: [V3, V3] = [[-4.0, 0, 1.0], [5.0, 0, -1.5]];
export const ROAD_Z = 6.0;
export const CROSS: [V3, V3] = [[5.0, 0, -1.5], [3.0, 0, 11.0]];
/** the stamp of key moments */
export const BREAK = 4;                 // frame she hits the fence in the hook
export const BREAK2 = wf(15) + 4;       // and again in shot 4 ("smashed")
export const BRAKE = wf(37) - 4;        // the police car's emergency stop
export const SLAM = wf(60) + 4;         // the newspaper hits the desk
export const JUMP = wf(102);            // she jumps the fence into the herd's field (over the rails on "fence")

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
const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const c = (set: V3, pos: V3, look: V3, fov: number) => (): Shot => ({ pos: add(set, pos), look: add(set, look), fov, roll: 0 });
const drift = (set: V3, p0: V3, p1: V3, look: V3, fov: number, a: number, b: number) => (f: number): Shot => ({ pos: add(set, lerp3(p0, p1, clamp01((f - a) / (b - a)))), look: add(set, look), fov, roll: 0 });
/** where a walker / runner is at frame f (smoothstep start, linear middle) */
export const along = (path: [V3, V3], f0: number, f1: number, f: number, ease = true): V3 => { const u = clamp01((f - f0) / (f1 - f0)); return lerp3(path[0], path[1], ease ? smooth(u) : u); };
const Fm = FARM, Fo = FOREST, Rm = ROOM, Nw = NEWS, Fi = FIELD, Sa = SANCT;
/** a camera that is always moving: position and aim both travel from 0 to 1 over frames a..b (smoothstep) */
const mv = (set: V3, p0: V3, p1: V3, l0: V3, l1: V3, fov0: number, fov1: number, a: number, b: number) => (f: number): Shot => {
  const u = smooth((f - a) / (b - a)); return { pos: add(set, lerp3(p0, p1, u)), look: add(set, lerp3(l0, l1, u)), fov: fov0 + (fov1 - fov0) * u, roll: 0 }; };
const one = (id: number, fn: (a: number, b: number) => (f: number) => Shot): Key[] => { const s = shotById(id); return [{ f: s.a, s: fn(s.a, s.b) }]; };
const KEYS: Record<number, Key[]> = {
  // HOOK: the camera backs away low in front of her as she charges at it; she gains on it (fills more of the frame)
  1: one(1, (a, b) => (f) => { const p = along(CHARGE, -53, 89, f, false), dx = 0.625, dz = 0.781, D = 7.4 - 3.6 * smooth((f - a) / (b - a)), s = 1.1;
    return { pos: add(Fm, [p[0] + dx * D + dz * s, 0.75 + 0.004 * f, p[2] + dz * D - dx * s]), look: add(Fm, [p[0] + 0.2, 1.05, p[2]]), fov: 46, roll: 0 }; }),
  // close on her grazing; slow push to her face as she looks up
  2: one(2, (a, b) => mv(Fm, [3.6, 1.0, -1.6], [3.0, 1.15, -2.3], [1.4, 0.55, -4.5], [1.3, 1.1, -4.6], 38, 34, a, b)),
  // the trailer, ramp down: push in past the trucker and the farmer
  3: one(3, (a, b) => mv(Fm, [-1.4, 2.0, -0.2], [-1.9, 1.6, -0.6], [-3.0, 1.0, -5.4], [-2.9, 1.0, -5.3], 48, 46, a, b)),
  // low by the fence, outside the pasture: she comes at the break and bursts through; the camera pans to follow her out
  4: one(4, (a, b) => (f) => { const p = RUN(f), u = smooth((f - a) / (b - a)); return { pos: add(Fm, [-5.6 + 0.8 * u, 0.8, 8.2 - 0.6 * u]), look: add(Fm, [p[0] * 0.75 - 0.3, 0.9, p[2] * 0.75 + 0.3]), fov: 44, roll: 0 }; }),
  // tracking alongside her across the meadow and in under the first pines
  5: one(5, () => (f) => { const p = RUN(f); return { pos: add(Fm, [Math.min(p[0] - 0.2, 12.0), 1.15, Math.min(p[2] + 8.4, 14.0)]), look: add(Fm, [p[0] - 0.2, 0.95, p[2]]), fov: 44, roll: 0 }; }),
  // the forest: low beside the path, the farmer and the trucker run in and trip; the camera drifts with them
  6: one(6, (a, b) => mv(Fo, [7.5, 0.9, -1.4], [6.9, 0.85, -1.2], [-5.0, 0.9, 0.8], [-4.0, 0.8, 0.8], 40, 38, a, b)),
  // ahead of the policemen: they run at us, one goes down face first; she flashes past the side
  7: one(7, (a, b) => mv(Fo, [3.6, 0.55, 3.4], [3.2, 0.6, 2.8], [-2.8, 0.9, -0.2], [-2.2, 0.75, -0.4], 38, 34, a, b)),
  // low on the road shoulder: the police car slams on its brakes as she crosses; push in
  8: one(8, (a, b) => mv(Fo, [7.0, 0.7, 1.6], [5.6, 0.8, 2.4], [-1.0, 0.8, 7.2], [1.6, 0.9, 6.4], 44, 40, a, b)),
  // low angle on the hunters, a slow orbit round to the chief as he gives the order
  9: one(9, (a, b) => mv(Fo, [3.8, 0.75, 5.6], [4.8, 0.85, 4.9], [8.8, 1.4, 2.6], [8.7, 1.35, 2.6], 50, 46, a, b)),
  // the living room: from behind the TV onto the family, then over their shoulders to the screen
  10: [{ f: wf(51), s: drift(Rm, [0.62, 1.3, -1.0], [0.55, 1.25, -0.7], [0.1, 1.0, 2.6], 50, wf(51), wf(56)) },
    { f: wf(56), dur: 20, s: drift(Rm, [0.3, 2.45, 4.3], [0.3, 2.35, 4.0], [0.0, 0.8, -0.9], 46, wf(56), wf(59)) }],
  // the newspaper office: down on the desk as the front page slams down, up to the editor
  11: [{ f: wf(59), s: drift(Nw, [0.25, 1.35, 0.55], [0.25, 1.25, 0.45], [0.0, 0.78, -0.2], 40, wf(59), wf(64)) }, { f: wf(64), dur: 26, s: drift(Nw, [0.9, 1.35, 1.6], [0.7, 1.3, 1.2], [0.0, 1.2, -0.5], 42, wf(64), wf(68)) }],
  // tilt up through the pines to the helicopter
  12: one(12, (a, b) => mv(Fo, [-1.8, 1.3, -7.4], [-1.4, 1.1, -7.9], [-0.4, 2.2, -11.5], [-0.2, 13.5, -10.6], 46, 44, a, b)),
  // night: the infrared man at his glowing camera; push in
  13: one(13, (a, b) => mv(Fo, [-3.0, 1.45, -8.4], [-3.6, 1.35, -9.2], [-5.2, 1.15, -10.7], [-5.2, 1.1, -10.7], 42, 36, a, b)),
  // the calf tied to the post, calling; a slow slide past
  14: one(14, (a, b) => mv(Fo, [-1.2, 0.9, -7.2], [-0.3, 0.8, -7.6], [0.7, 0.65, -10.4], [0.9, 0.6, -10.4], 40, 36, a, b)),
  // the psychic over her glowing ball: push in from the side
  15: one(15, (a, b) => mv(Fo, [2.6, 1.4, -6.8], [3.3, 1.3, -7.8], [4.7, 1.15, -10.0], [4.75, 1.1, -10.0], 42, 36, a, b)),
  // "Nothing.": wide on the search party in the empty clearing, a slow pull back
  16: one(16, (a, b) => mv(Fo, [0.1, 1.7, -2.0], [0.1, 2.0, -1.2], [0.1, 1.0, -10.2], [0.1, 0.9, -10.2], 48, 50, a, b)),
  // free: grazing in her clearing; a slow crane round
  17: one(17, (a, b) => mv(Fo, [-3.2, 1.3, 6.2], [-4.0, 1.5, 6.6], [-8.0, 0.8, 12.4], [-8.2, 0.8, 12.4], 42, 40, a, b)),
  18: one(18, (a, b) => mv(Fo, [-3.6, 2.0, 6.8], [-4.0, 1.6, 7.4], [-8.2, 0.9, 12.4], [-8.3, 0.9, 12.4], 44, 40, a, b)),
  // lonely: close on her at the edge of the woods, the herd small across the field; push in
  19: one(19, (a, b) => mv(Fi, [0.2, 1.35, 9.8], [-0.2, 1.3, 9.0], [-2.0, 0.9, 4.2], [-2.1, 0.9, 4.0], 46, 42, a, b)),
  // the jump: low on the far side of the rails, looking up as she sails over
  20: one(20, (a, b) => mv(Fi, [3.2, 0.5, -0.8], [2.9, 0.5, -1.0], [-1.0, 1.3, 2.4], [-0.8, 1.0, 1.6], 50, 48, a, b)),
  // crane up over her among the herd
  21: one(21, (a, b) => mv(Fi, [4.2, 1.1, -6.2], [3.4, 3.4, -7.6], [-0.4, 0.9, -0.2], [-0.8, 0.6, -0.6], 44, 46, a, b)),
  // caught: low behind her as the farmer and the keeper walk up with the rope; push in
  22: one(22, (a, b) => mv(Fi, [-1.2, 1.3, -6.2], [-0.9, 1.25, -5.6], [1.2, 1.0, 0.4], [0.8, 1.0, 0.2], 46, 42, a, b)),
  // the empty cattle trailer: pull back past the trucker
  23: one(23, (a, b) => mv(Fm, [0.4, 1.5, -0.4], [1.4, 1.6, 0.8], [-2.8, 1.0, -5.3], [-2.8, 1.0, -5.3], 42, 46, a, b)),
  // the sanctuary: low and warm in the straw, pushing in
  24: one(24, (a, b) => mv(Sa, [4.6, 1.5, 7.6], [3.6, 1.35, 5.4], [0.9, 0.9, -0.1], [0.9, 0.95, -0.1], 46, 42, a, b)),
  // she turns to us
  25: [{ f: wf(134), dur: 26, s: drift(Sa, [0.3, 1.35, 3.4], [0.3, 1.3, 3.1], [0.0, 1.0, 0.0], 38, wf(134), TOTAL) }],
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
const HITS: [number, number][] = [[BREAK, 1.0], [BREAK2, 0.8], [BRAKE, 0.7], [SLAM, 0.6], [JUMP + 10, 0.4]];
const shake = (f: number) => { let a = 0; for (const [k, s] of HITS) if (f >= k && f < k + 12) a += s * Math.exp(-(f - k) / 3); return a; };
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
export const dofAt = (_f: number, shot?: number): Dof => (shot === 1 || shot === 5 || shot === 7 || shot === 8 || shot === 16 || shot === 21 ? { cInf: 0 } : { cInf: 2.5 });
