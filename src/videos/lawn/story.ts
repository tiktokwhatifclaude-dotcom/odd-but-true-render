// "The lawn chair pilot" (Larry Walters, 1982): shot timeline timed to the narration (words.json, pocketsphinx forced
// alignment) and camera keys per shot. Rick's grammar: frame 1 is the strangest moment (the pilot's spit-take), a new
// camera set-up on almost every clause, holds only while faces act the comedy, one motif (the balloon chair).
import WORDS from "./words.json";
import type { LightName } from "./lights";
export const FPS = 30;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const easeIn = (u: number) => clamp01(u) ** 3;
export type Word = { w: string; s: number; e: number };
export const W = WORDS as Word[];
/** start frame of word i */
export const wf = (i: number) => Math.round(W[i].s * FPS);
export const TOTAL = Math.round(W[W.length - 1].e * FPS) + 8;

// ---------------- places (metres; each set far from the others) ----------------
export const YARD: V3 = [0, 0, 0];          // Larry's back yard (house behind at -z, fence at +z, the jeep on the right)
export const STREET: V3 = [0, 0, 400];      // the street with the power lines (road along x)
export const OFFICE: V3 = [-700, 0, 0];     // the recruiting office / the government office
export const TOWER: V3 = [-1600, 0, 0];     // the control tower cab (its floor at y 0; the airfield 40 m below)
export const COCK: V3 = [1600, 0, 0];       // the jet's flight deck (alone in the sky: no ground)
export const SKY: V3 = [1600, 0, -600];     // open sky three miles up (cloud sea below)
export const CITY: V3 = [8000, 0, 0];       // Los Angeles from above (city + airport)
export const LIVING: V3 = [0, 0, 800];      // a neighbour's living room (the TV)
export const JEEP: V3 = [3.6, 0, -0.4];     // the jeep in the yard (the rope runs from its bumper)
export const TABLE: V3 = [-3.2, 0, 1.6];    // garden table (sandwiches)
/** the flight deck, in cockpit-model coordinates measured on stills: the left seat and the windshield */
/** the cockpit model is ~half real size: scale it up so people fit inside */
export const CKS = 1;
export const SEAT: V3 = [COCK[0] - 0.45 * CKS, 0, COCK[2] + 4.35 * CKS];   // the nose points to +z

// ---------------- shots ----------------
export type SetName = "cockpit" | "sky" | "yard" | "office" | "air" | "tower" | "street" | "city" | "living";
export type ShotDef = { id: number; a: number; b: number; light: LightName; set: SetName };
const S = (id: number, a: number, b: number, set: SetName, light: LightName): ShotDef => ({ id, a, b, set, light });
export const SHOTS: ShotDef[] = [
  S(1, 0, wf(6), "cockpit", "day"),     // HOOK: sipping coffee, Larry already in view outside -> he sees him -> spit-take
  S(2, wf(6), wf(9), "sky", "day"),         // "three miles up": the jet cruising over a sea of clouds
  S(3, wf(9), wf(15), "cockpit", "day"),    // over the pilot's shoulder: a balloon cluster drifts into the windshield
  S(4, wf(15), wf(17), "sky", "day"),       // "...in a lawn chair.": Larry outside, waving a sandwich at the jet
  S(5, wf(17), wf(22), "yard", "golden"),   // "always dreamed of flying": Larry in his chair, a jet trail overhead, dreamy
  S(6, wf(22), wf(28), "office", "cool"),   // the recruiter: REJECTED slams on the form
  S(7, wf(28), wf(30), "office", "cool"),   // "Bad eyes.": Larry squints at the eye chart through bottle-bottom glasses
  S(8, wf(30), wf(34), "yard", "day"),      // "So he went shopping": Larry marches across the yard, rubbing his hands
  S(9, wf(34), wf(37), "yard", "day"),      // the lawn chair drops onto the grass
  S(10, wf(37), wf(40), "yard", "day"),     // forty-two weather balloons inflate one after another (counter)
  S(11, wf(40), wf(45), "yard", "day"),     // jugs of water thump down round the chair; Larry ties one on
  S(12, wf(45), wf(46), "yard", "day"),     // sandwiches stacked on the garden table
  S(13, wf(46), wf(48), "yard", "day"),     // the CB radio lands on the chair arm
  S(14, wf(48), wf(52), "yard", "day"),     // "and a pellet gun": Larry shows it off
  S(15, wf(52), wf(61), "yard", "day"),     // the plan to come down: aim, POP, the chair dips, he grins
  S(16, wf(61), wf(63), "yard", "day"),     // "The plan?": a finger up
  S(17, wf(63), wf(68), "yard", "day"),     // "Float gently over the neighbourhood": the dream, a few metres over the roofs
  S(18, wf(68), wf(74), "yard", "day"),     // "You see, forty-two balloons": low angle up the towering cluster
  S(19, wf(74), wf(77), "yard", "day"),     // "a LOT of helium": the rope goes taut, the jeep's back end lifts
  S(20, wf(77), wf(80), "yard", "day"),     // the rope snaps at the bumper
  S(21, wf(80), wf(86), "yard", "day"),     // he rockets up out of frame; his friend gapes
  S(22, wf(86), wf(90), "air", "day"),      // wind-blasted climb: the glasses fly off
  S(23, wf(90), wf(92), "air", "cold"),     // "Freezing": frost, chattering, breath puffs
  S(24, wf(92), wf(98), "city", "day"),     // drifting high over the city into the airport's airspace; a jet passes
  S(25, wf(98), wf(104), "cockpit", "day"), // the pilot grabs the radio
  S(26, wf(104), wf(107), "tower", "day"),  // the tower: a controller sipping coffee, listening
  S(27, wf(107), wf(112), "tower", "day"),  // the radar: a blip... shaped like a chair
  S(28, wf(112), wf(115), "tower", "day"),  // "with a gun.": both controllers jump, the mug flies
  S(29, wf(115), wf(119), "air", "day"),    // Larry aims up and starts shooting
  S(30, wf(119), wf(120), "air", "day"),    // POP
  S(31, wf(120), wf(121), "air", "day"),    // POP
  S(32, wf(121), wf(126), "air", "day"),    // the gun slips and tumbles down at the lens
  S(33, wf(126), wf(128), "street", "day"), // "He sinks...": the chair comes down over the street
  S(34, wf(128), wf(133), "street", "day"), // into the power lines: sparks, Larry zapped
  S(35, wf(133), wf(137), "street", "dusk"),// "blacks out": the windows go dark one by one
  S(36, wf(137), wf(139), "living", "warm"),// "the whole neighbourhood": a TV clicks off in a living room
  S(37, wf(139), wf(142), "street", "dusk"),// "Police are waiting": arms crossed by the patrol car, looking up
  S(38, wf(142), wf(149), "office", "cool"),// "The government fines him": FINED + $1,500
  S(39, wf(149), wf(157), "street", "dusk"),// the camera hanging off the chair, lens cap still on
  S(40, wf(157), TOTAL, "street", "dusk"),  // on the ground: he looks at the camera... never took a single photo
];
SHOTS.sort((a, b) => a.a - b.a);
export const SCENE_START = 0;
export const SCENE_END = TOTAL;
export const shotById = (id: number) => SHOTS.find((s) => s.id === id)!;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- the balloon chair (shared by the set and the cast) ----------------
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** a weather balloon cluster: 42 latex spheres packed in a tall teardrop above the chair, each on its own line */
export const BAL_N = 42;
export const balloonLayout = () => {
  const out: { p: { x: number; y: number; z: number }; r: number; c: string }[] = [];
  for (let i = 0; i < BAL_N; i++) {
    const u = (i + 0.5) / BAL_N, y = 5.2 + 8.4 * u, rad = 3.4 * Math.sin(Math.PI * Math.min(1, 0.15 + 0.95 * u)) + 0.6, a = i * 2.39996;
    out.push({ p: { x: rad * Math.cos(a) * (0.75 + 0.25 * hh(i, 1)), y: y + 0.6 * (hh(i, 2) - 0.5), z: rad * Math.sin(a) * (0.75 + 0.25 * hh(i, 3)) },
      r: 0.95 + 0.25 * hh(i, 4), c: ["#efe4cc", "#e8d6b0", "#f4ecdc", "#dcc8a0"][i % 4] });
  }
  return out;
};


/** where the chair stands (its feet) per shot, a roll (sway) and how many balloons are up (inflation / pops) */
export type Rig = { p: V3; roll: number; pitch: number; inflate: number; vis: boolean; snap: number; popped: number[] };
export const POP1 = wf(119) - 2, POP2 = wf(120) - 2, POP_DEMO = wf(53) + 2;
export const GUN_DROP = wf(123) - 4;
export const SNAP = wf(79) + 1;             // the rope snaps on "snaps"
export const SNAG = wf(131) + 2;            // the chair hits the wires on "power"
export const BLACK = [wf(134), wf(134) + 6, wf(135), wf(135) + 5, wf(136), wf(137) + 4];
const sway = (f: number, k = 1) => k * (0.05 * Math.sin(f * 0.09) + 0.025 * Math.sin(f * 0.23 + 1));
const bob = (f: number, k = 1) => k * (0.12 * Math.sin(f * 0.07) + 0.05 * Math.sin(f * 0.19));
/** the street's power line: the wire span the chair snags (x along the road) */
export const WIRE_Y = 8.6, WIRE_Z = STREET[2] - 5.2;
export const rigAt = (id: number, f: number): Rig => {
  const r: Rig = { p: [0, -200, 0], roll: 0, pitch: 0, inflate: 1, vis: true, snap: 0, popped: [] };
  const [yx, , yz] = YARD;
  if (id >= 29 || id === 22 || id === 23) r.popped = f >= POP2 && id >= 31 ? [3, 11] : f >= POP1 && id >= 30 ? [3] : [];
  if (id >= 33) r.popped = [3, 11, 17, 24, 30];
  switch (id) {
    case 1: r.p = [COCK[0] - 2.7, 0.45 + bob(f), SEAT[2] + 3.1]; r.roll = sway(f); break; // outside the side window, ahead of the pilot
    case 3: case 25: { // outside the windshield: drifting right to left across the glass, ~14 m ahead
      const k = id === 3 ? (f - wf(9)) / (wf(15) - wf(9)) : 0.85;
      r.p = [COCK[0] - 5 + 7 * k, 0.9 + bob(f), COCK[2] + 17]; r.roll = sway(f); break; }
    case 2: r.p = [SKY[0] - 26, -3 + bob(f), SKY[2] + 18]; r.roll = sway(f); break;
    case 4: r.p = [SKY[0], bob(f, 0.5), SKY[2]]; r.roll = sway(f, 0.6); break;
    case 5: r.p = [yx - 1.4, 0, yz + 1.2]; r.vis = false; break; // just the chair, no balloons (years before)
    case 9: { const k = (f - (wf(35) - 8)) / 10; // falls in from above, bounces
      const y = k < 1 ? 2.4 * (1 - clamp01(k)) ** 2 : 0.18 * Math.abs(Math.sin((k - 1) * 3.2)) * Math.exp(-(k - 1) * 1.6);
      r.p = [yx, y, yz]; r.vis = false; r.roll = k > 1 ? 0.08 * Math.sin((k - 1) * 4) * Math.exp(-(k - 1) * 2) : 0; break; }
    case 10: r.p = [yx, 0, yz]; r.inflate = clamp01((f - wf(37)) / (wf(40) - 4 - wf(37))); break;
    case 11: case 12: case 13: case 14: case 16: case 18: r.p = [yx, 0, yz]; r.roll = 0.01 * Math.sin(f * 0.2); break;
    case 15: { const d = f - POP_DEMO, dip = d > 0 ? 0.25 * smooth(d / 6) - 0.25 * smooth((d - 16) / 20) : 0; // the demo: one pop, the chair sinks a touch
      r.p = [yx, 0.6 + 0.05 * Math.sin(f * 0.15) - dip, yz]; r.popped = f >= POP_DEMO ? [5] : []; break; }
    case 17: { const k = smooth((f - wf(63)) / 40); r.p = [yx + 2 * k, 4.5 * k + bob(f, 0.6), yz - 3 * k]; r.roll = sway(f, 0.8); break; } // the dream: gently up
    case 19: { const k = smooth((f - wf(74)) / 12); r.p = [yx, 0.85 * k + 0.03 * Math.sin(f * 1.7) * k, yz]; r.roll = 0.03 * Math.sin(f * 1.3) * k; break; }
    case 20: { const q = f - SNAP; r.p = [yx, 0.9 + (q < 0 ? 0.03 * Math.sin(f * 1.7) : 1.6 * (q / 10) ** 2), yz]; r.roll = q < 0 ? 0.02 * Math.sin(f * 1.3) : 0.05 * Math.sin(q * 0.7); r.snap = q >= 0 ? 1 : 0; break; }
    case 21: { const u = (f - wf(80) + 3) / 30; r.p = [yx, 0.9 + 60 * clamp01(u) ** 2.2, yz]; r.snap = 1; r.roll = 0.04 * Math.sin(f * 0.8); break; }
    case 22: case 23: case 29: case 30: case 31: case 32: { r.p = [CITY[0] - 300, 320 + (id === 22 ? 1.6 * (f - wf(86)) : 0) + bob(f), CITY[2] + 300]; r.roll = sway(f); r.snap = 1; break; }
    case 24: { const k = (f - wf(92)) / (wf(98) - wf(92)); r.p = [CITY[0] - 60 + 90 * k, 330 + bob(f), CITY[2] + 40 - 30 * k]; r.roll = sway(f); r.snap = 1; break; }
    case 33: { const k = smooth((f - wf(126)) / (wf(128) - wf(126))); r.p = [STREET[0] - 1.5, WIRE_Y + 9 - 5.5 * k + bob(f, 0.4), WIRE_Z + 0.2]; r.roll = sway(f); r.snap = 1; break; }
    case 34: { const k = smooth((f - wf(128)) / (SNAG - wf(128))), j = f >= SNAG ? 0.06 * Math.sin((f - SNAG) * 2.6) * Math.exp(-(f - SNAG) / 9) : 0;
      r.p = [STREET[0] - 1.5, WIRE_Y + 3.5 - 4.3 * k + j, WIRE_Z + 0.2]; r.roll = sway(f) + j * 3; r.snap = 1; break; }
    case 35: case 37: case 39: r.p = [STREET[0] - 1.5, WIRE_Y - 0.8, WIRE_Z + 0.2]; r.roll = 0.12 + sway(f, 0.4); r.snap = 1; break;
    default: r.vis = false; r.p = [0, -200, 0];
  }
  if (id === 6 || id === 7 || id === 8 || id === 26 || id === 27 || id === 28 || id === 36 || id === 38 || id === 40) { r.vis = false; r.p = [0, -200, 0]; }
  return r;
};
/** the chair is visible on its own (no balloons) in these shots */
export const chairOnly = (id: number) => id === 5 || id === 9;
/** Larry sits in the chair in these shots */
export const larryInChair = (id: number) => [1, 2, 3, 4, 5, 15, 17, 19, 20, 21, 22, 23, 24, 25, 29, 30, 31, 32, 33, 34, 35, 37, 39].includes(id);
/** the glasses fly off on "fly" */
export const GLASSES_OFF = wf(88) - 1;

// ---------------- walks ----------------
export type Walk = { pos: (t: number) => V3; dist: (t: number) => number; dir: (t: number) => [number, number]; moving: (t: number) => boolean; t1: number };
export const walk = (pts: V3[], t0: number, speed = 1.25, acc = 0.25): Walk => {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[2] - pts[i][2])), L = seg.reduce((a, b) => a + b, 0);
  const ta = acc, T = L / speed + ta;
  const s = (t: number) => { const u = t - t0; if (u <= 0) return 0; if (u >= T) return L;
    if (u < ta) return speed * u * u / (2 * ta); if (u > T - ta) { const r = T - u; return L - speed * r * r / (2 * ta); } return speed * (u - ta / 2); };
  const at = (d: number): { p: V3; d: [number, number] } => { let r = d;
    for (let i = 0; i < seg.length; i++) { if (r <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, r / seg[i]) : 0, a = pts[i], b = pts[i + 1];
      return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], d: [(b[0] - a[0]) / (seg[i] || 1), (b[2] - a[2]) / (seg[i] || 1)] }; } r -= seg[i]; }
    return { p: pts[pts.length - 1], d: [1, 0] }; };
  return { pos: (t) => at(s(t)).p, dist: s, dir: (t) => at(s(t)).d, moving: (t) => t > t0 && t < t0 + T, t1: t0 + T };
};
/** shot 8: Larry marches across the yard, left to right, in front of the chair spot */
export const WALK8 = () => walk([[YARD[0] - 3.2, 0, YARD[2] + 1.6], [YARD[0] + 0.9, 0, YARD[2] + 1.6]], wf(30) / FPS - 0.05, 1.45);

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
/** a held framing that never stands dead still: a slow push toward the look point */
const at = (pos: V3, look: V3, fov: number, f0 = 0, push = 0.0014, roll = 0) => (f: number): Shot => {
  const k = Math.min(0.25, Math.max(0, f - f0) * push);
  return { pos: pos.map((v, i) => v + (look[i] - v) * k) as V3, look, fov, roll };
};
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** a framing locked onto the floating chair (rel = camera offset from the chair's feet, look offset likewise) */
const onRig = (id: number, rel: V3, lk: V3, fov: number, f0 = 0, push = 0.0012) => (f: number): Shot => {
  const p = rigAt(id, f).p, s = at(add(p, rel), add(p, lk), fov, f0, push)(f);
  return s;
};
const [yx, , yz] = YARD, [ox, , oz] = OFFICE, [tx, , tz] = TOWER, [sx] = STREET;
const KEYS: Record<number, Key[]> = {
  // HOOK: in front of the pilot, just behind the glass: his face, mid-spray, coffee at the lens; a jolt on frame 0
  1: [{ f: 0, s: at([COCK[0] + 0.55, 1.75, SEAT[2] - 0.45], [COCK[0] - 0.75, 1.5, SEAT[2] + 0.5], 68, 0, 0.0015) }], // one shot, like a real cockpit photo: pilot + his side window + Larry outside it
  // over the pilot's left shoulder through the windshield: the balloons drift in; a push closer on "lawn chair"
  3: [{ f: wf(9), s: at([COCK[0] + 0.1, 1.5, SEAT[2] - 0.05], [COCK[0] - 0.6, 0.7, SEAT[2] + 10], 52, wf(9), 0.0006) },],
  // Larry outside, close, the jet's nose behind him
  4: [{ f: wf(15), s: onRig(4, [0.15, 1.35, 2.3], [0.0, 1.05, 0], 40, wf(15), 0.0015) }],
  // the back yard, late afternoon: Larry lying back in the chair, gazing up; we look past him at the sky
  5: [{ f: wf(17), s: at([yx - 0.3, 0.85, yz + 4.4], [yx - 1.7, 1.65, yz - 2], 44, wf(17), 0.0016) }],
  // the recruiter's desk: the form, the stamp coming down (a jolt on the hit)
  6: [{ f: wf(22), s: at([ox + 0.3, 1.85, oz + 1.0], [ox, 1.25, oz - 2.0], 50, wf(22), 0.0018) },
    { f: wf(26) - 4, dur: 5, s: at([ox + 0.05, 1.42, oz - 0.45], [ox, 0.78, oz - 1.15], 40, wf(26), 0.0012) }],
  // Larry squinting at the chart, close
  7: [{ f: wf(28), s: at([ox - 1.0, 1.45, oz + 1.55], [ox - 1.55, 1.25, oz - 0.1], 38, wf(28), 0.002) }],
  // the yard: he marches across left to right; the camera pans with him
  8: [{ f: wf(30), s: (f) => { const p = WALK8().pos(f / FPS); return { pos: [p[0] * 0.6 - 0.4, 1.3, p[2] + 4.4], look: [p[0] * 0.8, 1.05, p[2]], fov: 44 }; } }],
  // the empty spot of grass: the chair drops in
  9: [{ f: wf(34), s: at([yx + 0.6, 0.85, yz + 2.6], [yx, 0.35, yz], 42, wf(34), 0.002) }],
  // wider and low: the balloons pop up behind the chair (the cluster grows up out of frame)
  10: [{ f: wf(37), s: (f) => { const k = smooth((f - wf(37)) / (wf(40) - wf(37))); return { pos: [yx + 1.2, 1.2 + 1.5 * k, yz + 9 + 6 * k], look: [yx, 3.5 + 4.5 * k, yz], fov: 52 }; } }],
  // the chair, jugs round it; Larry crouched tying one on
  11: [{ f: wf(40), s: at([yx - 0.9, 1.2, yz + 3.4], [yx + 0.45, 0.6, yz + 0.2], 46, wf(40), 0.0016) }],
  // the garden table close: the sandwich stack
  12: [{ f: wf(45), s: at([TABLE[0] + 0.15, 1.15, TABLE[2] + 0.95], [TABLE[0], 0.8, TABLE[2]], 38, wf(45), 0.003) }],
  // the chair arm close: the radio lands, the aerial whips
  13: [{ f: wf(46), s: at([yx + 0.9, 0.95, yz + 1.25], [yx + 0.3, 0.55, yz], 38, wf(46), 0.0025) }],
  // Larry with the pellet gun, medium, the balloons behind
  14: [{ f: wf(48), s: at([yx + 1.3, 1.35, yz + 3.6], [yx + 1.05, 1.15, yz + 1.2], 42, wf(48), 0.0018) }],
  // Larry in the hovering chair aims up; a balloon pops; tilt up on the pop, back down to his grin
  15: [{ f: wf(52), s: at([yx + 0.4, 1.6, yz + 3.9], [yx, 1.7, yz], 46, wf(52), 0.001) },
    { f: POP_DEMO - 3, dur: 6, s: at([yx + 0.4, 1.9, yz + 4.4], [yx, 6.5, yz], 52, POP_DEMO, 0.0) },
    { f: POP_DEMO + 20, dur: 14, s: at([yx + 0.3, 1.5, yz + 2.7], [yx, 1.55, yz], 40, POP_DEMO + 34, 0.0015) }],
  // Larry beside the chair, finger up, to us
  16: [{ f: wf(61), s: at([yx + 1.25, 1.5, yz + 3.1], [yx + 1.05, 1.35, yz + 1.15], 40, wf(61), 0.002) }],
  // the dream: wide over the yard, the chair drifts up gently above the roof
  17: [{ f: wf(63), s: at([yx + 9, 2.2, yz + 16], [yx + 1, 4.5, yz - 4], 52, wf(63), 0.0008) }],
  // low angle at Larry's feet: up the towering cluster (a slow tilt up)
  18: [{ f: wf(68), s: (f) => { const k = glide((f - wf(68)) / (wf(74) - wf(68))); return { pos: [yx + 1.8, 0.35, yz + 3.4], look: [yx, 1.2 + 12 * k, yz - 0.5], fov: 60 }; } }],
  // the jeep and the chair: the rope taut, the jeep's tail lifting
  19: [{ f: wf(74), s: at([yx + 0.6, 1.25, yz + 8.2], [yx + 1.9, 1.1, yz], 56, wf(74), 0.0015) }],
  // the bumper close: the knot, the rope snaps
  20: [{ f: wf(77), s: at([yx + 2.3, 1.0, yz + 4.8], [yx + 0.9, 0.85, yz - 0.2], 48, wf(77), 0.002) }],
  // flat on the grass looking up: whoosh, gone; the friend gapes
  21: [{ f: wf(80), s: at([yx + 0.4, 0.5, yz + 6.2], [yx + 0.4, 2.4, yz], 60, wf(80), 0.0) }],
  // in the climb: locked on Larry, a touch below him (the sky rushes)
  22: [{ f: wf(86), s: onRig(22, [0.35, 1.0, 2.2], [0, 1.2, 0], 44, wf(86), 0.001) }],
  23: [{ f: wf(90), s: onRig(23, [-0.35, 0.85, 2.9], [0, 1.2, 0], 42, wf(90), 0.002) }],
  // high over the city: the chair small and close-ish in front of us, the airport beyond
  24: [{ f: wf(92), s: (f) => { const p = rigAt(24, f).p; return { pos: [p[0] + 0.5, p[1] + 5, p[2] + 12], look: [p[0], p[1] - 30, p[2] - 85], fov: 58 }; } }],
  // the pilot on the radio: side-on from the right seat, the window behind him
  25: [{ f: wf(98), s: at([COCK[0] + 0.3, 1.5, SEAT[2] + 0.5], [SEAT[0], 1.4, SEAT[2]], 60, wf(98), 0.0015) }],
  // the tower cab: the controller at his console, the glass behind
  26: [{ f: wf(104), s: at([tx + 0.35, 1.55, tz + 0.6], [tx - 0.2, 1.38, tz - 2.3], 44, wf(104), 0.0015) }],
  // the radar screen straight on: the blip
  27: [{ f: wf(107), s: at([tx - 0.55, 1.45, tz - 1.05], [tx - 0.55, 0.92, tz - 1.62], 40, wf(107), 0.002) }],
  // both controllers jump: a wider set-up
  28: [{ f: wf(112), s: at([tx + 0.5, 1.6, tz + 1.6], [tx + 0.2, 1.3, tz - 2.3], 50, wf(112), 0.0012) }],
  // Larry in the sky: aiming up, a bit below and in front
  29: [{ f: wf(115), s: onRig(29, [0.6, 0.6, 2.4], [0, 1.6, 0], 46, wf(115), 0.0012) }],
  // the pops: close up the cluster
  30: [{ f: wf(119), s: onRig(30, [1.4, 3.0, 4.2], [-0.4, 9.0, -1.2], 48, wf(119), 0.0) }],
  31: [{ f: wf(120), s: onRig(31, [-2.0, 4.0, 3.2], [1.2, 9.5, -0.5], 48, wf(120), 0.0) }],
  // under the chair looking up: the gun tumbles at the lens; Larry peers over the edge
  32: [{ f: wf(121), s: onRig(32, [0.95, 0.15, 2.7], [0.05, 0.75, 0], 48, wf(121), 0.0015) }],
  // the street: the chair comes down from above, the poles and wires in front
  33: [{ f: wf(126), s: at([sx + 2, 1.7, STREET[2] + 9], [sx - 1, 8.5, WIRE_Z], 50, wf(126), 0.0012) }],
  // closer on the wires: snag, sparks
  34: [{ f: wf(128), s: at([sx - 0.2, 6.6, WIRE_Z + 5.2], [sx - 1.5, 8.6, WIRE_Z], 46, wf(128), 0.0015) }],
  // the street at dusk, wide: the windows go dark
  35: [{ f: wf(133), s: at([sx + 14, 2.4, STREET[2] + 10], [sx - 4, 3.2, STREET[2] - 6], 46, wf(133), 0.0008) }],
  // a living room: the TV clicks off
  36: [{ f: wf(137), s: at([LIVING[0] + 0.5, 1.05, LIVING[2] + 2.0], [LIVING[0], 0.72, LIVING[2] - 0.6], 42, wf(137), 0.002) }],
  // the cops by the car, looking up; Larry in the wires above
  37: [{ f: wf(139), s: at([sx + 3.6, 1.1, STREET[2] + 8.5], [sx + 0.4, 3.2, STREET[2] - 3], 56, wf(139), 0.0012) }],
  // the government man at the desk: FINED
  38: [{ f: wf(142), s: at([ox + 0.3, 1.85, oz + 1.0], [ox, 1.25, oz - 2.0], 50, wf(142), 0.0018) },
    { f: wf(146) - 3, dur: 5, s: at([ox + 0.05, 1.42, oz - 0.45], [ox, 0.78, oz - 1.15], 40, wf(146) + 2, 0.001) }],
  // the camera on the chair arm, lens cap on
  39: [{ f: wf(149), s: onRig(39, [-0.15, 0.8, 2.5], [-0.4, 0.45, 0.9], 34, wf(149), 0.002) }],
  // on the ground by the patrol car: Larry and the camera
  40: [{ f: wf(157), s: at([sx + 0.6, 1.4, STREET[2] + 3.2], [sx + 0.3, 1.3, STREET[2] + 0.9], 42, wf(157), 0.002) },
    { f: wf(161), dur: 5, s: at([sx + 0.45, 1.42, STREET[2] + 2.5], [sx + 0.3, 1.36, STREET[2] + 0.9], 36, wf(161) + 5, 0.0015) }],
};
/** camera kicks (frame, strength): a decaying hand-held jolt on the beats */
const KICKS: [number, number][] = [[24, 1.2], [wf(26) + 2, 0.9], [wf(35) + 2, 0.5], [POP_DEMO, 0.5], [SNAP, 0.9], [wf(80) + 2, 0.8], [GLASSES_OFF, 0.5],
  [wf(114) - 2, 1.0], [POP1, 0.8], [POP2, 0.8], [SNAG, 1.1], [wf(146), 0.9], [wf(16) - 2, 0.4], [wf(74), 0.5]];
const nz = (f: number, s: number) => Math.sin(f * 2.1 + s) * 0.6 + Math.sin(f * 3.7 + s * 2.3) * 0.4;
const shake = (f: number, id: number) => {
  let a = 0;
  for (const [k, s] of KICKS) if (f >= k && f < k + 14) a += s * Math.exp(-(f - k) / 3.2);
  if (id === 22) a += 0.6;                    // the wind-blasted climb rattles the whole time
  if (id === 23) a += 0.25 * (0.5 + 0.5 * Math.sin(f * 2.9)); // teeth chattering
  return a;
};
export const WHIPS: [number, number][] = [];
export const whipAt = (f: number) => { for (const [a, n] of WHIPS) if (f >= a && f < a + n) return Math.sin(Math.PI * (f - a + 0.5) / n); return 0; };
/** the camera without its hand-held shake (for decisions that must not flicker frame to frame) */
export const baseCam = (id: number, f: number): Cam => run(KEYS[id], f);
export const camAt = (id: number, f: number): Cam => {
  const c = run(KEYS[id], f), a = shake(f, id);
  if (a < 0.001) return c;
  const d = 0.03 * a;
  return { ...c, pos: [c.pos[0] + d * nz(f, 1), c.pos[1] + d * nz(f, 2), c.pos[2] + d * nz(f, 3)], look: [c.look[0] + d * nz(f, 4), c.look[1] + d * nz(f, 5), c.look[2] + d * nz(f, 6)], roll: c.roll + 0.025 * a * nz(f, 7) };
};

// ---------------- depth of field ----------------
export type Dof = { cInf: number; focus?: (f: number) => V3 };
export const dofAt = (_f: number, shot?: number): Dof => {
  if (shot === 3) return { cInf: 6 };
  if (shot === 5) return { cInf: 3 };
  if (shot === 2 || shot === 17 || shot === 24 || shot === 35 || shot === 10 || shot === 21 || shot === 33 || shot === 37 || shot === 19) return { cInf: 0 };
  if (shot === 12 || shot === 13 || shot === 27 || shot === 39 || shot === 9) return { cInf: 9 };
  return { cInf: 5 };
};
