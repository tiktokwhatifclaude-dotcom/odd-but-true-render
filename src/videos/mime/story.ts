// "The city that replaced its traffic police with mimes" (Bogotá, 1995): shots timed to the narration (words.json),
// cameras that never stop moving, quick dissolves between shots, hard cuts only on the jokes. One real 3D Bogotá
// street (an intersection with zebra crossings, brick and colonial facades, traffic) and the mayor's office.
import WORDS from "./words.json";
import type { LightName } from "./lights";
export const FPS = 30;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export type Word = { w: string; s: number; e: number };
export const W = WORDS as Word[];
export const wf = (i: number) => Math.round(W[i].s * FPS);
export const TOTAL = Math.round(W[W.length - 1].e * FPS) + 12;

// ---------------- places ----------------
export const STREET: V3 = [0, 0, 0];    // the intersection: main road along x (z -5..5), cross street along z (x -5..5), sidewalks, zebras
export const OFFICE: V3 = [1000, 0, 0]; // the mayor's office
/** main-road zebra (across the road, x 6..8.6) and the cross-street zebra (z 6..8.6) */
export const ZX = 7.3, ZZ = 7.3;
export const LANE_E = -2.5, LANE_W = 2.5;      // eastbound (+x) and westbound (-x) lanes of the main road
export const LANE_N = 2.5, LANE_S = -2.5;      // northbound (+z) / southbound lanes of the cross street

// ---------------- shots ----------------
export type SetName = "street" | "office";
export type ShotDef = { id: number; a: number; b: number; light: LightName; set: SetName };
const S = (id: number, a: number, b: number, set: SetName, light: LightName = "day"): ShotDef => ({ id, a, b, set, light });
export const SHOTS: ShotDef[] = [
  S(1, 0, wf(8), "street"),             // HOOK "What if the police were replaced... by mimes?": a mime on the zebra mimics a furious driver
  S(2, wf(8), wf(22), "street"),        // "In the 1990s, Bogotá had some of the most dangerous streets in the world.": crane down over the city into the traffic
  S(3, wf(22), wf(26), "street"),       // "Drivers ran red lights,": a taxi blasts through the red light; a pedestrian jumps back
  S(4, wf(26), wf(28), "street"),       // "honked non-stop,": close on a driver leaning on his horn
  S(5, wf(28), wf(34), "street"),       // "and parked right on the crosswalks.": a car parked across the zebra; a mother and her kid squeeze round it
  S(6, wf(34), wf(37), "street"),       // "Fines didn't work.": the cop hands a ticket through the window; the driver laughs
  S(7, wf(37), wf(42), "street"),       // "The traffic police took bribes.": the cop pockets a fan of banknotes, winks
  S(8, wf(42), wf(51), "office"),       // "So the new mayor, Antanas Mockus, did something crazy.": push in on the mayor's grin
  S(9, wf(51), wf(57), "office"),       // "He fired the corrupt traffic police...": thumb over the shoulder; the cops slump
  S(10, wf(57), wf(60), "office"),      // "and hired mimes." (hard cut): three mimes in the same spot, posing
  S(11, wf(60), wf(63), "street"),      // "Silent, white-faced mimes.": a slow slide along the mimes on the corner
  S(12, wf(63), wf(69), "street"),      // "When a driver blocked a crosswalk,": the red car rolls onto the zebra and stops
  S(13, wf(69), wf(74), "street"),      // "a mime would copy him.": the mime steps in front of the car and copies him
  S(14, wf(74), wf(75), "street"),      // "Exaggerated." (hard cut): low and close, the mime goes over the top
  S(15, wf(75), wf(79), "street"),      // "In front of everyone.": pull back, both sidewalks full of people watching
  S(16, wf(79), wf(81), "street"),      // "People laughed.": the crowd laughing
  S(17, wf(81), wf(88), "street"),      // "The driver turned red, and backed up.": his face goes red; the car reverses off the zebra
  S(18, wf(88), wf(97), "street"),      // "Because it turns out people are more afraid of": the driver, sheepish, sinks in his seat
  S(19, wf(97), wf(104), "street"),     // "looking stupid than of paying a fine.": the mime bows to the applause
  S(20, wf(104), wf(109), "street"),    // "He started with twenty mimes.": trucking along a line of mimes
  S(21, wf(109), wf(114), "street"),    // "Soon there were four hundred.": crane up, mimes on every corner
  S(22, wf(114), wf(129), "street"),    // the thumbs-up / thumbs-down cards held up at the drivers
  S(23, wf(129), wf(134), "street", "golden"), // "And traffic deaths in Bogotá?": the calm street, cars stopping at the zebra
  S(24, wf(134), TOTAL, "street", "golden"),   // "They dropped by more than half.": the mime turns to us, thumbs up
];
SHOTS.sort((a, b) => a.a - b.a);
export const SCENE_START = 0;
export const SCENE_END = TOTAL;
export const shotById = (id: number) => SHOTS.find((s) => s.id === id)!;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
// one moving camera on the street: each new moment is reached by a camera move, not a cut; a soft dissolve only to the office, back out, and into the golden evening
export const DISSOLVE = new Set([8, 11, 23]);
export const CONT = new Set([2, 3, 4, 5, 6, 7, 9, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 24]);
// shots that share the same people and cars (no whip needed between them)
const SAME = new Set(["6-7", "13-14", "15-16", "17-18"]);
const DIS = 7;
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  const cur = shotAt(f), i = SHOTS.indexOf(cur);
  if (DISSOLVE.has(cur.id) && i > 0 && f < cur.a + DIS) return [{ id: SHOTS[i - 1].id, alpha: 1 }, { id: cur.id, alpha: smooth((f - cur.a + 1) / DIS) }];
  return [{ id: cur.id, alpha: 1 }];
};

// ---------------- key moments ----------------
export const HONK = wf(26) + 2;
export const STOP = wf(68) + 2;        // the red car stops on the zebra
export const BACK = wf(86) - 2;        // it backs up
export const RED = wf(84);             // his face turns red

// ---------------- the cars: where each one is (x, z, heading) in a shot; null = not on the street ----------------
export type CarName = "red" | "taxi" | "honk" | "blue" | "grey" | "bus" | "t1" | "t2" | "t3" | "t4" | "polite";
export type CarPose = { x: number; z: number; yaw: number; wheel: number };
const E = 0, Wd = Math.PI, N = -Math.PI / 2, Sd = Math.PI / 2; // yaw for heading +x, -x, +z, -z (three.js: rotation.y)
const drive = (x0: number, x1: number, z: number, f0: number, f1: number, f: number, yaw: number, ease: "in" | "out" | "lin" = "lin"): CarPose => {
  const u0 = clamp01((f - f0) / (f1 - f0)), u = ease === "out" ? 1 - (1 - u0) * (1 - u0) : ease === "in" ? u0 * u0 : u0, x = x0 + (x1 - x0) * u;
  return { x, z, yaw, wheel: x / 0.33 };
};
const driveZ = (z0: number, z1: number, x: number, f0: number, f1: number, f: number, yaw: number, ease: "in" | "out" | "lin" = "lin"): CarPose => {
  const u0 = clamp01((f - f0) / (f1 - f0)), u = ease === "out" ? 1 - (1 - u0) * (1 - u0) : ease === "in" ? u0 * u0 : u0, z = z0 + (z1 - z0) * u;
  return { x, z, yaw, wheel: z / 0.33 };
};
const at = (x: number, z: number, yaw: number): CarPose => ({ x, z, yaw, wheel: 0 });
/** the traffic that streams through in the wide shots */
const flow = (name: CarName, f: number): CarPose | null => {
  const k = { t1: 0, t2: 1, t3: 2, t4: 3, bus: 4 }[name as "t1"]; if (k === undefined) return null;
  const sp = [0.4, 0.36, 0.4, 0.36, 0.4][k], off = [0, 0, 40, 60, 80][k], east = k % 2 === 0, L = 120;
  const d = ((f * sp + off * 1.7) % L + L) % L - 60;
  return east ? { x: d, z: LANE_E, yaw: E, wheel: d / 0.33 } : { x: -d, z: LANE_W, yaw: Wd, wheel: -d / 0.33 };
};
export const carPose = (name: CarName, id: number, f: number): CarPose | null => {
  const wide = id === 2 || (id === 21 && name !== "bus");
  if (wide && ["t1", "t2", "t3", "t4", "bus"].includes(name)) return flow(name, f);
  switch (name) {
    case "red":
      if (id === 1 || id === 13 || id === 14 || id === 15 || id === 16) return at(ZX, LANE_E, E);
      if (id === 12) return drive(-14, ZX, LANE_E, wf(63) - 6, STOP, f, E, "out");
      if (id === 17 || id === 18) return f < BACK ? at(ZX, LANE_E, E) : drive(ZX, 2.4, LANE_E, BACK, BACK + 34, f, E, "out");
      if (id === 19) return at(2.4, LANE_E, E);
      return null;
    case "taxi": return id === 3 ? drive(26, -30, LANE_W, wf(22) - 10, wf(26), f, Wd) : null;
    case "honk": return id === 4 ? at(-12, LANE_W, Wd) : null;
    case "blue": return id === 5 ? at(LANE_N, ZZ, N) : null;
    case "grey": return id === 6 || id === 7 ? at(-12.6, 3.5, Wd) : null;
    case "polite": return id === 22 ? drive(-22, ZX - 4.4, LANE_E, wf(114) - 10, wf(119), f, E, "out") : id === 23 || id === 24 ? at(ZX - 4.4, LANE_E, E) : null;
    default: return null;
  }
};
/** the main road's traffic light (for drivers on the main road): red in shot 3 (they run it) and while people cross at the end */
export const lightState = (id: number, _f: number): "red" | "amber" | "green" => (id === 3 || id === 22 || id === 23 || id === 24 || id === 12 || id === 13 ? "red" : "green");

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
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) { const k = keys[i]; if (f < k.f) break; cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24))); }
  return cur;
};
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
/** a camera that is always moving: position and aim both travel over frames a..b (smoothstep) */
const mv = (set: V3, p0: V3, p1: V3, l0: V3, l1: V3, fov0: number, fov1: number, a: number, b: number, ease = true) => (f: number): Shot => {
  const u = ease ? smooth((f - a) / (b - a)) : clamp01((f - a) / (b - a)); return { pos: add(set, lerp3(p0, p1, u)), look: add(set, lerp3(l0, l1, u)), fov: fov0 + (fov1 - fov0) * u, roll: 0 }; };
const one = (id: number, fn: (a: number, b: number) => (f: number) => Shot): Key[] => { const s = shotById(id); return [{ f: s.a, s: fn(s.a, s.b) }]; };
const St = STREET, Of = OFFICE;
const KEYS: Record<number, Key[]> = {
  // HOOK: fast push in from across the road onto the mime copying the furious driver
  1: one(1, (a, b) => mv(St, [14.8, 1.6, 5.4], [12.8, 1.3, 2.2], [10.0, 1.2, -2.4], [10.2, 1.1, -2.5], 46, 40, a, b)),
  // crane down from high over the city into the traffic at the intersection
  2: one(2, (a, b) => mv(St, [-34, 30, 2.5], [-15, 1.7, 3.2], [0, 0, -2], [6, 1.6, -1.0], 50, 44, a, b)),
  // low on the corner: the taxi blasts through on red; the camera whips with it
  3: one(3, (a, b) => (f) => { const t = carPose("taxi", 3, f)!; const u = smooth((f - a) / (b - a));
    return { pos: add(St, [-5.6 + 1.0 * u, 0.8, -4.4]), look: add(St, [Math.max(-8, Math.min(10, t.x)), 0.9, LANE_W]), fov: 46, roll: 0 }; }),
  // close on the honker at his window
  4: one(4, (a, b) => mv(St, [-8.4, 1.8, 8.2], [-9.2, 1.75, 7.6], [-12.2, 1.35, 3.0], [-12.2, 1.32, 3.0], 42, 38, a, b)),
  // from the far corner: the car parked across the zebra, mother and kid squeezing round it
  5: one(5, (a, b) => mv(St, [-7.6, 1.6, 13.0], [-6.6, 1.45, 12.2], [-1.6, 0.9, 7.4], [-0.2, 0.9, 7.2], 46, 44, a, b)),
  // the cop at the grey car's window, the driver laughing; push in
  6: one(6, (a, b) => mv(St, [-9.4, 1.45, 8.6], [-9.8, 1.42, 8.2], [-13.2, 1.35, 4.6], [-13.2, 1.35, 4.6], 44, 40, a, b)),
  7: one(7, (a, b) => mv(St, [-10.8, 1.42, 7.9], [-11.2, 1.4, 7.6], [-13.4, 1.4, 5.0], [-13.4, 1.4, 5.0], 40, 36, a, b)),
  // the office: push in on the mayor behind his desk
  8: one(8, (a, b) => mv(Of, [0.4, 1.6, 4.4], [0.2, 1.5, 2.6], [0.0, 1.3, -0.9], [0.0, 1.35, -0.9], 44, 40, a, b)),
  // the cops lined up in front of the desk; drift round
  9: one(9, (a, b) => mv(Of, [1.4, 1.75, 5.4], [0.6, 1.7, 5.0], [-0.1, 1.1, -0.4], [-0.2, 1.1, -0.4], 50, 48, a, b)),
  // the same framing: now three mimes
  10: one(10, (a, b) => mv(Of, [0.6, 1.7, 5.0], [0.4, 1.65, 4.4], [-0.2, 1.1, -0.4], [-0.2, 1.1, -0.4], 48, 46, a, b)),
  // a slow slide along the mimes on the corner
  11: one(11, (a, b) => mv(St, [10.0, 1.5, -1.6], [6.6, 1.45, -1.8], [9.4, 1.3, -7.4], [6.4, 1.3, -7.4], 40, 38, a, b)),
  // wide from the north sidewalk: the red car rolls up and stops right on the zebra; people waiting
  12: one(12, (a, b) => mv(St, [3.0, 1.6, 8.6], [5.0, 1.5, 8.2], [2.0, 0.9, -3.0], [7.6, 0.9, -3.0], 46, 44, a, b)),
  // the mime steps in front of the bonnet and copies him: from the side, driver and mime in profile
  13: one(13, (a, b) => mv(St, [10.6, 1.4, 4.0], [10.2, 1.35, 3.2], [10.2, 1.1, -2.6], [10.2, 1.05, -2.6], 42, 38, a, b)),
  // low and close on the mime going over the top
  14: one(14, (a, b) => mv(St, [10.0, 0.5, 0.6], [10.2, 0.55, 0.3], [11.0, 1.35, -2.6], [11.0, 1.4, -2.6], 46, 44, a, b)),
  // pull back: both sidewalks full of people watching
  15: one(15, (a, b) => mv(St, [9.6, 1.5, 0.6], [11.6, 2.8, 4.4], [9.6, 1.0, -2.8], [9.2, 0.9, -2.6], 44, 50, a, b)),
  // the crowd laughing on the south sidewalk
  16: one(16, (a, b) => mv(St, [12.0, 1.5, -1.4], [13.0, 1.45, -1.6], [9.0, 1.2, -6.4], [10.0, 1.2, -6.4], 46, 44, a, b)),
  // close on the driver through his window as he goes red; then the car reverses out of frame
  17: one(17, (a, b) => (f) => { const p = carPose("red", 17, f)!, u = smooth((f - a) / (b - a));
    return { pos: add(St, [p.x + 0.6 - 0.4 * u, 1.42, 0.9 - 0.4 * u]), look: add(St, [p.x + 0.14, 1.36, -2.96]), fov: 36 + 6 * u, roll: 0 }; }),
  18: one(18, (a, b) => mv(St, [3.4, 1.4, 0.8], [3.1, 1.38, 0.2], [2.54, 1.42, -2.96], [2.54, 1.42, -2.96], 36, 32, a, b)),
  // the mime bows to the applause on the zebra
  19: one(19, (a, b) => mv(St, [14.6, 1.35, -1.6], [13.8, 1.3, -1.4], [10.6, 1.15, -2.8], [10.6, 1.1, -2.8], 42, 38, a, b)),
  // trucking along a line of twenty mimes on the south sidewalk
  20: one(20, (a, b) => mv(St, [-9, 2.2, 3.0], [5, 2.2, 3.0], [-6, 1.0, -6.6], [8, 1.0, -6.6], 46, 46, a, b, false)),
  // crane up: mimes on every corner
  21: one(21, (a, b) => mv(St, [12, 4.0, -2.4], [24, 26, -4], [8, 0.8, -7], [0, 0, 0], 46, 54, a, b)),
  // the cards: along the north sidewalk, people flashing thumbs up / down at the drivers
  22: one(22, (a, b) => mv(St, [-1.0, 1.5, -0.8], [4.4, 1.45, -1.0], [0.6, 1.3, 6.6], [4.8, 1.3, 6.6], 46, 44, a, b, false)),
  // the calm street at golden hour: cars wait at the zebra, people cross
  23: one(23, (a, b) => mv(St, [18, 3.2, 7.6], [15, 2.4, 6.4], [6, 0.8, -1], [6, 0.9, -1], 46, 44, a, b)),
  // the mime turns to us
  24: one(24, (a, b) => mv(St, [11.6, 1.4, 1.2], [11.2, 1.35, 0.6], [9.0, 1.3, -1.6], [9.0, 1.3, -1.6], 38, 34, a, b)),
};
const push = (c: Cam, k: number): Cam => ({ ...c, pos: [c.pos[0] + (c.look[0] - c.pos[0]) * k, c.pos[1] + (c.look[1] - c.pos[1]) * k, c.pos[2] + (c.look[2] - c.pos[2]) * k] as V3, fov: c.fov * (1 - 0.35 * k) });
// a camera move centred on the boundary: it starts in the last frames of one shot and lands in the first frames of the next
const half = (i: number) => Math.max(4, Math.min(15, Math.floor((SHOTS[i - 1].b - SHOTS[i - 1].a) / 2), Math.floor((SHOTS[i].b - SHOTS[i].a) / 2)));
const glideAcross = (i: number, f: number): Cam | null => {
  const sh = SHOTS[i]; if (!sh || i === 0 || !CONT.has(sh.id)) return null;
  const H = half(i); if (f < sh.a - H || f >= sh.a + H) return null;
  const u = glide((f - (sh.a - H)) / (2 * H)); return mixC(run(KEYS[SHOTS[i - 1].id], f), run(KEYS[sh.id], f), u);
};
const run2 = (id: number, f: number): Cam => {
  const sh = shotById(id), i = SHOTS.indexOf(sh), next = SHOTS[i + 1];
  let c = glideAcross(i, f) ?? glideAcross(i + 1, f) ?? run(KEYS[id], f);
  if (next && DISSOLVE.has(next.id) && f >= next.a - 8) { const u = clamp01((f - (next.a - 8)) / (8 + DIS)); c = push(c, 0.3 * u * u); }
  if (DISSOLVE.has(id) && f < sh.a + 16) { const u = clamp01((f - sh.a) / 16); c = push(c, 0.25 * (1 - u) * (1 - u)); }
  return c;
};
const nz = (f: number, s: number) => Math.sin(f * 2.1 + s) * 0.6 + Math.sin(f * 3.7 + s * 2.3) * 0.4;
const HITS: [number, number][] = [[HONK, 0.4], [STOP, 0.5], [wf(74), 0.5]];
const shake = (f: number) => { let a = 0; for (const [k, s] of HITS) if (f >= k && f < k + 12) a += s * Math.exp(-(f - k) / 3); return a; };
export const WHIPS: [number, number][] = SHOTS.flatMap((sh, i) => i > 0 && CONT.has(sh.id) && !SAME.has(SHOTS[i - 1].id + "-" + sh.id) ? [[sh.a - 4, 8] as [number, number]] : []);
export const whipAt = (f: number) => { for (const [a, n] of WHIPS) if (f >= a && f < a + n) return Math.sin(Math.PI * (f - a + 0.5) / n); return 0; };
export const baseCam = (id: number, f: number): Cam => run2(id, f);
export const camAt = (id: number, f: number): Cam => {
  const c = run2(id, f), a = shake(f);
  if (a < 0.001) return c;
  const d = 0.03 * a;
  return { ...c, pos: [c.pos[0] + d * nz(f, 1), c.pos[1] + d * nz(f, 2), c.pos[2] + d * nz(f, 3)], look: [c.look[0] + d * nz(f, 4), c.look[1] + d * nz(f, 5), c.look[2] + d * nz(f, 6)], roll: c.roll + 0.025 * a * nz(f, 7) };
};
export type Dof = { cInf: number; focus?: (f: number) => V3 };
export const dofAt = (_f: number, shot?: number): Dof => (shot === 2 || shot === 3 || shot === 15 || shot === 20 || shot === 21 || shot === 23 ? { cInf: 0 } : { cInf: 2.5 });
