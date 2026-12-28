// "The day Switzerland invaded Liechtenstein by accident" (2007) as ONE continuous take: a single camera path that never
// stops (a C1 spline through keyframes timed to the narration), one world where every person exists for the whole
// video (no per-shot casts, nothing pops), and one time-lapse inside the clouds for "the next day".
import WORDS from "./words.json";
import type { LightName } from "./lights";
export const FPS = 30;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export type Word = { w: string; s: number; e: number };
export const W = WORDS as Word[];
export const wf = (i: number) => Math.round(W[i].s * FPS);
export const TOTAL = Math.round(W[W.length - 1].e * FPS) + 14;

// ---------------- the geography ----------------
// x runs east along the trail (Switzerland x < 0, Liechtenstein x > 0), +z is downhill (south-east, toward the valley).
/** the forest trail: gently winding, flat */
export const trailZ = (x: number) => 2.2 * Math.sin(x / 11) + 0.6 * Math.sin(x / 4.3 + 1.0) * 0.3;
/** the unmarked border: a small mossy stone beside the trail */
export const BORDER: V3 = [0.2, 0, trailZ(0.2) + 1.25];
/** where the forest ends and the meadow begins (the head of the column stops just past it) */
export const EDGE_X = 18;
/** ground height anywhere: the trail is flat, the hill rises to the north, falls toward the valley in the south and east */
const groundRaw = (x: number, z: number) => {
  const dz = z - trailZ(x);
  let y = dz < 0 ? -dz * 0.22 : -dz * 0.1;
  if (x > EDGE_X + 2) y -= 0.018 * (x - EDGE_X - 2) ** 1.6;
  y += 0.15 * Math.sin(x * 0.7) * Math.sin(z * 0.9) * clamp01(Math.abs(dz) - 1.5);
  return y;
};
const VX = 150, VZ = 95, VY = groundRaw(VX, VZ);
export const groundY = (x: number, z: number) => {
  const y = groundRaw(x, z), d = Math.hypot(x - VX, (z - VZ) * 1.1), k = 1 - smooth((d - 40) / 40);
  return y + (VY - y) * k;
};
/** the farmhouse at the edge of the meadow (Liechtenstein) */
export const FARM: V3 = [31, groundY(31, 11), 11];
/** the village in the valley below, and the official's office (a ground-floor window) */
export const VILLAGE: V3 = [VX, VY, VZ];
export const OFFICE: V3 = [VILLAGE[0] + 4, VILLAGE[1], VILLAGE[2] - 6];

// ---------------- the timeline (frames) ----------------
export const T_STOP = wf(68);            // "stops": the head of the column stops at the forest edge
export const T_HEY = wf(71);             // "Hey… this isn't Switzerland."
export const T_LOOK = wf(75) + 8;        // they all turn their heads toward the valley
export const T_TURN = wf(89) + 4;        // "turned around"
export const T_DAY = wf(97) - 34;        // time-lapse over the forest: night becomes the next morning
export const T_SHRUG = wf(104) + 6;      // "They hadn't even noticed."
export const T_AGAIN = wf(108);          // "Oh, and it wasn't the first time."

// ---------------- the column: 28 soldiers in single file ----------------
export const NSOL = 28, GAP = 1.35, SPEED = 1.25 / FPS, BACKSPEED = 1.45 / FPS;
const S0 = -14;                           // the head's position on the trail at frame 0
export const headS = (f: number) => S0 + SPEED * Math.min(f, T_STOP);
/** the frame soldier k reaches his stop (they concertina into each other one after another, ~5 f apart) */
export const stopF = (k: number) => Math.round((headS(T_STOP) - GAP * 0.85 * k - S0 + GAP * k) / SPEED);
/** everyone turns round together on "turned around" (a 0-2 frame ripple, like a drill) */
export const turnF = (k: number) => T_TURN + (k * 7) % 3;
/** soldier k (0 = the captain at the head, 2 = the one who notices): trail coordinate, heading (+1 east / -1 west), moving? bump 0..1 */
export const soldier = (k: number, f: number): { s: number; dir: 1 | -1; walking: boolean; dist: number; bump: number } => {
  const sStop = headS(T_STOP) - GAP * 0.85 * k;      // the column bunches up as it stops
  const turnK = turnF(k), fs = stopF(k);
  if (f < turnK) {
    const s0 = Math.min(S0 + SPEED * f - GAP * k, sStop);
    // bumping into the man in front: a lurch forward and a recoil (k >= 3 walk into the ones who stopped)
    const n = f - fs, bump = k >= 3 && n >= 0 && n < 30 ? Math.exp(-n / 6) * Math.sin(n * 0.55) : 0;
    return { s: s0 + 0.3 * bump, dir: 1, walking: s0 < sStop - 1e-4, dist: s0, bump: k >= 3 && n >= 0 && n < 24 ? 1 - n / 24 : 0 };
  }
  const s = sStop - BACKSPEED * (f - turnK); return { s, dir: -1, walking: true, dist: 2 * sStop - s, bump: 0 };
};
export const trailPt = (s: number, lane = 0): V3 => [s, groundY(s, trailZ(s) + lane), trailZ(s) + lane];
/** the morning squad that wanders into the village at the end (four soldiers and a map) */
export const SQUAD_N = 4;
export const squadPt = (k: number, f: number): V3 => {
  const u = (f - 1405) * (1.25 / FPS), x = OFFICE[0] - 2.2 + u - 1.2 * k;
  return [x, VILLAGE[1], VILLAGE[2] - 2.6 + 0.35 * (k % 2)];
};

// ---------------- "shots": only two, night and morning, joined inside the clouds ----------------
export type SetName = "world";
export type ShotDef = { id: number; a: number; b: number; light: LightName; set: SetName };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: T_DAY, light: "night", set: "world" },
  { id: 2, a: T_DAY, b: TOTAL, light: "golden", set: "world" },
];
export const SCENE_START = 0, SCENE_END = TOTAL;
export const shotById = (id: number) => SHOTS.find((s) => s.id === id)!;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const DIS = 36;
/** the time-lapse: the morning fades in while the camera is inside the clouds */
export const layersAt = (f: number): { id: number; alpha: number }[] =>
  f >= T_DAY && f < T_DAY + DIS ? [{ id: 1, alpha: 1 }, { id: 2, alpha: smooth((f - T_DAY + 1) / DIS) }] : [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- the camera: one path, C1 continuous (Catmull-Rom through keys) ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type K = { f: number; p: V3; l: V3; fov?: number };
const tz = trailZ;
const hd = (f: number) => trailPt(soldier(0, f).s);
const sk = (k: number, f: number) => soldier(k, f).s;
const Bz = BORDER[2], Fx = FARM[0], Fy = FARM[1], Fz = FARM[2];
const at = (k: number, f: number, dx: number, y: number, dz: number, ldx: number, ly: number, ldz = 0, fov?: number): K => {
  const s = sk(k, f); return { f, p: [s + dx, y, tz(s + dx) + dz], l: [s + ldx, ly, tz(s + ldx) + ldz], fov };
};
const KEYS: K[] = [
  // HOOK "What if an army invaded a country by accident?": nose to nose with the captain marching at us, reading his
  // soggy map by flashlight; lightning on "accident?" and the camera rips back to reveal the column behind him
  at(0, 0, 1.9, 1.6, -0.6, 0, 1.4, 0, 38),
  at(0, 40, 2.4, 1.7, 0.6, 0, 1.35, 0, 40),
  at(0, 84, 2.2, 1.55, 1.6, 0, 1.3, 0, 38),
  at(0, 116, 5.5, 2.2, 2.0, -4, 1.1, 0, 44),
  // "March 2007. A dark, rainy night in the Swiss Alps.": whoosh up through the branches, drift over the peaks
  at(4, 152, -2.5, 4.2, 2.2, 3.5, 1.0, 0, 44),
  at(6, wf(18) - 2, 1.0, 3.6, 2.0, 6.0, 0.9, 0, 44),
  // "170 Swiss soldiers are on a night training march.": dive down beside the file, track along it at eye level
  { f: 292, p: [-6.5, 1.35, tz(-6.5) + 3.6], l: [-5.9, 1.15, tz(-5.9)], fov: 40 },
  { f: 382, p: [-1.6, 1.4, tz(-1.6) + 3.4], l: [-1.0, 1.15, tz(-1.0)], fov: 40 },
  // "Rifles on their backs.": swing in behind one of them, rifle and pack fill the frame
  at(4, 400, -2.3, 1.75, 1.5, 0.3, 1.35, 0, 40),
  at(4, 422, -1.8, 1.65, 1.35, 0.4, 1.4, 0, 38),
  // "No ammunition.": orbit round to his front as he checks his empty pouch (a moth flies out)
  at(4, 436, 0.2, 1.6, 2.2, 0, 1.35, 0, 38),
  at(4, 448, 1.6, 1.5, 1.6, 0, 1.25, 0, 36),
  at(4, 466, 1.45, 1.45, 1.45, 0, 1.15, 0, 36),
  // "Just a long walk in the rain.": drop to the boots splashing through the puddles
  { f: 484, p: [-2.4, 1.45, tz(-2.4) + 2.7], l: [-1.4, 1.2, tz(-1.4)], fov: 40 },
  { f: 530, p: [-2.0, 1.2, tz(-2.0) + 2.3], l: [-0.6, 0.9, tz(-0.6)], fov: 40 },
  // "But in the dark, nobody sees the border.": the mossy stone in the foreground, boots stamping past it, slow push
  { f: 550, p: [1.7, 0.5, Bz + 1.35], l: [-0.4, 0.42, Bz - 0.95], fov: 40 },
  { f: 618, p: [1.35, 0.48, Bz + 1.05], l: [-0.4, 0.42, Bz - 0.95], fov: 36 },
  // "Because there's no fence. No sign. Nothing.": snap left, snap right, then shoot up — empty forest each way
  { f: 628, p: [1.1, 0.7, Bz + 1.1], l: [-0.2, 0.45, Bz - 0.6], fov: 36 },
  { f: 640, p: [0.0, 1.1, Bz + 1.7], l: [-5, 0.7, Bz + 7], fov: 40 },
  { f: 662, p: [0.1, 1.15, Bz + 1.75], l: [-4.4, 0.7, Bz + 7.6], fov: 40 },
  { f: 673, p: [0.4, 1.15, Bz + 1.75], l: [6, 0.7, Bz + 7], fov: 40 },
  { f: 692, p: [0.5, 1.2, Bz + 1.8], l: [5.5, 0.7, Bz + 7.6], fov: 40 },
  { f: 708, p: [0.6, 5.2, Bz + 4.5], l: [0.6, 0.4, Bz - 0.6], fov: 44 },
  // "They keep marching. One kilometre. One and a half…": race east over the column toward the forest edge
  at(1, 730, -4.5, 4.2, 2.4, 2.5, 0.9, 0, 44),
  at(1, 836, -4.0, 3.8, 2.2, 3.0, 0.9, 0, 42),
  // "Until one soldier stops and says:": swoop down in front of the head — they pile into each other one by one
  { f: 872, p: [22.4, 1.7, tz(22.4) + 2.7], l: [18.8, 1.25, tz(18.8)], fov: 40 },
  { f: 912, p: [21.4, 1.6, tz(21.4) + 2.1], l: [19.0, 1.3, tz(19.0)], fov: 36 },
  // "Hey… this isn't Switzerland.": push right into his face
  { f: 930, p: [21.0, 1.6, tz(21.0) + 2.4], l: [20.0, 1.42, tz(20.0)], fov: 36 },
  { f: 996, p: [20.65, 1.6, tz(20.65) + 1.75], l: [20.0, 1.45, tz(20.0)], fov: 32 },
  // "They had just invaded Liechtenstein.": whip round over their shoulders, the valley and its village below (lightning)
  { f: 1022, p: [19.8, 2.9, tz(19.8) - 2.4], l: [Fx - 0.4, Fy + 2.2, Fz + 1.9], fov: 44 },
  { f: 1066, p: [20.8, 2.9, tz(20.8) - 2.0], l: [Fx - 0.4, Fy + 2.0, Fz + 1.9], fov: 40 },
  // "A country with no army at all.": fly to the farmer in his doorway, push in as he sips
  { f: 1090, p: [Fx - 4.2, Fy + 1.9, Fz + 7.5], l: [Fx - 0.4, Fy + 1.4, Fz + 1.9], fov: 38 },
  { f: 1134, p: [Fx - 2.7, Fy + 1.75, Fz + 5.6], l: [Fx - 0.4, Fy + 1.35, Fz + 1.9], fov: 32 },
  // "So the Swiss turned around, and marched straight back home.": back to the file as they all spin round at once
  { f: 1152, p: [19.4, 1.75, tz(19.4) + 2.6], l: [15.5, 1.25, tz(15.5)], fov: 40 },
  { f: 1182, p: [19.8, 2.4, tz(19.8) + 3.0], l: [12, 1.2, tz(12)], fov: 42 },
  // time-lapse: rise above the treetops, the night turns into a golden morning over the valley and its village
  { f: T_DAY - 2, p: [OFFICE[0] - 20, OFFICE[1] + 58, OFFICE[2] + 26], l: [OFFICE[0] - 4, OFFICE[1], OFFICE[2] + 2], fov: 44 },
  { f: T_DAY + DIS, p: [OFFICE[0] - 15, OFFICE[1] + 48, OFFICE[2] + 22], l: [OFFICE[0] - 3, OFFICE[1], OFFICE[2] + 2], fov: 44 },
  // "The next day, Switzerland apologized.": dive down over the village straight to the office window
  { f: 1272, p: [OFFICE[0] - 7, OFFICE[1] + 16, OFFICE[2] + 15], l: [OFFICE[0] - 0.5, OFFICE[1] + 2, OFFICE[2]], fov: 44 },
  { f: 1290, p: [OFFICE[0] - 2, OFFICE[1] + 2.6, OFFICE[2] + 6.5], l: [OFFICE[0] + 0.2, OFFICE[1] + 1.8, OFFICE[2]], fov: 40 },
  { f: 1312, p: [OFFICE[0] + 0.45, OFFICE[1] + 1.85, OFFICE[2] + 3.1], l: [OFFICE[0], OFFICE[1] + 1.5, OFFICE[2] - 1.6], fov: 34 },
  // "And Liechtenstein? They hadn't even noticed.": through the glass, the official shrugs, yawns, sips
  { f: 1392, p: [OFFICE[0] - 0.25, OFFICE[1] + 1.7, OFFICE[2] + 2.2], l: [OFFICE[0], OFFICE[1] + 1.4, OFFICE[2] - 1.6], fov: 28 },
  // "Oh, and it wasn't the first time.": rip back into the street, a lost squad wanders past again
  { f: 1424, p: [OFFICE[0] + 0.7, OFFICE[1] + 2.6, OFFICE[2] + 6.6], l: [OFFICE[0] - 0.2, OFFICE[1] + 1.45, OFFICE[2]], fov: 40 },
  { f: TOTAL - 1, p: [OFFICE[0] + 1.0, OFFICE[1] + 2.75, OFFICE[2] + 7.4], l: [OFFICE[0] - 0.1, OFFICE[1] + 1.4, OFFICE[2]], fov: 40 },
];
/** cubic Hermite through the keys with monotone (Fritsch-Carlson style) tangents: smooth velocity, no overshoot when a
 *  slow push meets a fast whoosh, so the camera lands, settles, and rips on to the next beat */
const cr = (P: number[][], T: number[], i: number, f: number) => {
  const n = P.length, i2 = Math.min(n - 1, i + 1);
  const t1 = T[i], t2 = T[i2], h = t2 - t1 || 1, u = clamp01((f - t1) / h);
  const sec = (a: number, j: number) => (a < 0 || a + 1 >= n ? NaN : (P[a + 1][j] - P[a][j]) / ((T[a + 1] - T[a]) || 1));
  const tan = (a: number, j: number) => {
    const s0 = sec(a - 1, j), s1 = sec(a, j);
    if (isNaN(s0) || isNaN(s1) || s0 * s1 <= 0) return 0;
    const h0 = T[a] - T[a - 1], h1 = T[a + 1] - T[a], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
    return (w1 + w2) / (w1 / s0 + w2 / s1);
  };
  return P[i].map((_, j) => {
    const p1 = P[i][j], p2 = P[i2][j], m1 = tan(i, j) * h, m2 = tan(i2, j) * h;
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * p1 + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2 + (u3 - u2) * m2;
  });
};
const T = KEYS.map((k) => k.f), PP = KEYS.map((k) => k.p as number[]), LL = KEYS.map((k) => k.l as number[]), FF = KEYS.map((k) => [k.fov ?? 42]);
export const camAt = (_id: number, f: number): Cam => {
  let i = 0; while (i < KEYS.length - 2 && f >= T[i + 1]) i++;
  const p = cr(PP, T, i, f), l = cr(LL, T, i, f), fov = cr(FF, T, i, f)[0];
  // a whisper of hand-held drift so it never feels robotic
  const n = (s: number) => 0.012 * Math.sin(f * 0.071 + s) + 0.008 * Math.sin(f * 0.153 + 2 * s);
  return { pos: [p[0] + n(1), p[1] + n(2), p[2] + n(3)] as V3, look: [l[0], l[1], l[2]] as V3, fov, roll: 0.004 * Math.sin(f * 0.05) };
};
export const baseCam = camAt;
/** how deep in the clouds the camera is (0..1): the sky closes in above y 14 */
export const cloudAt = (_f: number) => 0;
/** motion blur from the camera's own rotation (px per frame on the 1080 x 1920 frame): the whooshes smear, settles stay sharp */
const dirOf = (f: number) => { const c = camAt(0, f), d = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]], L = Math.hypot(d[0], d[1], d[2]) || 1;
  return { yaw: Math.atan2(d[0], d[2]), pitch: Math.asin(d[1] / L), fov: c.fov, pos: c.pos, L }; };
export const whipAt = (f: number): [number, number] => {
  if (cloudAt(f) > 0.3) return [0, 0];
  const a = dirOf(f - 0.5), b = dirOf(f + 0.5);
  let dy = b.yaw - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  const vf = (a.fov * Math.PI) / 180, pxV = 1920 / vf, pxH = 1080 / (2 * Math.atan(Math.tan(vf / 2) * 0.5625));
  // a fast fly-through smears too (tracking a walker at walking pace does not)
  const sp = Math.hypot(b.pos[0] - a.pos[0], b.pos[1] - a.pos[1], b.pos[2] - a.pos[2]) * FPS, mv = Math.max(0, sp - 4) * 2.2;
  // orbiting / tracking a character close to the lens keeps him sharp (the eye follows him, like the references)
  const near = clamp01((a.L - 3.5) / 5);
  const fx = (Math.abs(dy) * pxH + mv) * near, fy = (Math.abs(b.pitch - a.pitch) * pxV + mv * 0.6) * near;
  const k = (v: number) => (v < 10 ? 0 : Math.min(11, (v - 10) * 0.22));
  return [k(fx), k(fy)];
};
/** lightning: a double flicker on "accident?" and on "Liechtenstein." (0..1) */
export const flashAt = (f: number) => { let v = 0; for (const c of [86, 1030]) { const n = f - c; if (n >= 0 && n < 14) v = Math.max(v, n < 2 ? 1 : n < 4 ? 0.25 : n < 6 ? 0.8 : Math.exp(-(n - 6) / 2.5) * 0.6); } return v; };
export type Dof = { focus?: (f: number) => V3; cInf: number };
/** a soft background everywhere except the wide flights over the hill / valley */
export const dofAt = (f: number, _shot?: number): Dof => ({ cInf: (f > 120 && f < 290) || (f > 700 && f < 850) || (f > 1185 && f < 1285) ? 0.4 : 3.2 });
void hd;
