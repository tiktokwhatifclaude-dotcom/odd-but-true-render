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
/** shots that come in with a soft crossfade (the reference joins its scenes with 4-6 frame dissolves) */
export const DISSOLVE = new Set([3, 5, 7, 9, 10, 11, 12, 15, 16, 19, 20]);
const DIS = 6;
export const SHOTS: ShotDef[] = [
  // HOOK: "This man got struck by lightning seven times": seven strikes in seven places, one every ~0.45 s
  ...(["hills", "road", "yard", "station", "field", "pond", "kitchen"] as SetName[]).map((st, k) => S(101 + k, Math.round(k * wf(8) / 7), Math.round((k + 1) * wf(8) / 7), st, st === "station" || st === "kitchen" ? "warm" : "cool")),
  S(2, wf(8), wf(22), "field"),        // "the sky had a personal problem with him": the storm cloud CHASES him across the field, bolts at his heels
  S(3, wf(22), wf(36), "hills"),       // "He was a park ranger. His whole job was standing outside in the mountains": ONE continuous move:
                                       // low on his boots as he hikes up toward us, tilt up to his face, he walks past, the camera swings
                                       // round behind him and cranes up as he stops on the ridge looking out at the tower and the forest
  S(4, wf(36), wf(40), "hills"),       // "under the clouds. Genius.": tilt up to the black clouds, back down to his grin
  S(5, wf(40), wf(50), "hills"),       // STRIKE ONE: he runs out of the burning tower... ZAP
  S(6, wf(50), wf(56), "hills"),       // "His shoe now has a sunroof": close on the smoking shoe
  S(7, wf(56), wf(63), "road"),        // STRIKE TWO: the jeep on the mountain road at night... ZAP
  S(8, wf(63), wf(68), "road"),        // "Eyebrows: gone.": close on his face, smoking
  S(9, wf(68), wf(79), "yard"),        // STRIKE THREE: gardening at home... "found his address" ZAP
  S(10, wf(79), wf(90), "station", "warm"),  // STRIKE FOUR: indoors, smug... ZAP through the roof, hair on fire
  S(11, wf(90), wf(105), "hills"),     // "he starts carrying a bucket of water. Everywhere.": walking in profile with the bucket, tracking shot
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
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  const cur = shotAt(f), i = SHOTS.indexOf(cur);
  if (DISSOLVE.has(cur.id) && i > 0 && f < cur.a + DIS) return [{ id: SHOTS[i - 1].id, alpha: 1 }, { id: cur.id, alpha: smooth((f - cur.a + 1) / DIS) }];
  return [{ id: cur.id, alpha: 1 }];
};

// ---------------- the strikes ----------------
/** [frame the bolt lands, shot, strike number (0 = a bolt that is not one of the seven)] */
export const ZAPS: [number, number, number][] = [
  ...[101, 102, 103, 104, 105, 106, 107].map((id, k) => [k === 0 ? 2 : Math.round(k * wf(8) / 7) + 6, id, 0] as [number, number, number]), // each place: a beat of what he was doing, then ZAP
  [wf(13), 2, 0], [wf(19), 2, 0],
  [LOOPZAP, 20, 0],
  [wf(49) - 1, 5, 1], [wf(62) - 1, 7, 2], [wf(76) - 1, 9, 3], [wf(86) - 1, 10, 4], [wf(119) - 1, 13, 5], [wf(135) - 2, 15, 6], [wf(150) - 1, 16, 7],
];
/** sheet lightning inside the clouds (no ground strike), for the storm shots */
export const SHEETS: [number, number][] = [[wf(16), 2], [wf(33), 3], [wf(37), 4], [wf(109), 12], [wf(137), 15], [wf(190), 20], [wf(196), 20]];
export const zapIn = (id: number, f: number) => { for (const [z, s] of ZAPS) if (s === id && f >= z && f < z + 9) return { q: f - z, z }; return null; };
/** strikes so far (for the counter) */
export const strikeNo = (f: number) => { let n = 0; for (const [z, , k] of ZAPS) if (k && f >= z) n = Math.max(n, k); return n; };
/** "Strike N:" words: the counter slams in on them */
export const STRIKE_WORDS: [number, number][] = []; // no text on screen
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
  101: [0.2, 0, -0.5], 102: [-3.6, 0, 1.4], 103: [0.4, 0, 1.0], 104: [0, 0, -0.55], 105: [1.5, 0, 0], 106: [0, 0, 1.6], 107: [0.1, 0, -0.15],
  1: [0, 0, 0], 2: [0, 0, 0], 3: [0, 0, 0], 4: [0, 0, 0], 6: [0.2, 0, -0.5], 8: [0, 0, 0], 9: [0.4, 0, 1.0], 10: [0, 0, -0.55], 11: [0, 0, 0], 13: [1.5, 0, 0], 14: [1.5, 0, 0], 15: [0, 0, 0],
  16: [0, 0, 1.6], 17: [0, 0, 1.6], 18: [0, 0, 1.6], 19: [0, 0, 0], 20: [0, 0, -0.55],
};
/** the running shots: [from, to] path in set space */
export const RUN5: [V3, V3] = [[-4.5, 0, -12], [0.2, 0, -0.5]];
export const RUN12: [V3, V3] = [[-2.2, 0, 0], [1.5, 0, 0]];
/** shot 2: he runs right-to-left across the field, the storm cloud close behind */
export const RUN2: [V3, V3] = [[4.5, 0, 0.6], [-4.5, 0, 0.6]];
export const run2At = (f: number): V3 => { const u = clamp01((f - wf(8)) / (wf(22) - wf(8))); return [RUN2[0][0] + (RUN2[1][0] - RUN2[0][0]) * u, 0, RUN2[0][2]]; };
/** shot 3: up the trail toward the camera */
export const HIKE: [V3, V3] = [[0.6, 0, 4.0], [-0.4, 0, -3.2]]; // walks AWAY from the start camera toward the ridge edge, tower ahead-left
/** strike one: running out of the burning tower toward us (stops where the bolt hits) */
export const run5At = (f: number): V3 => { const zf = wf(49) - 1, u = clamp01((f - wf(42)) / (zf - wf(42))); return [RUN5[0][0] + (RUN5[1][0] - RUN5[0][0]) * u, 0, RUN5[0][2] + (RUN5[1][2] - RUN5[0][2]) * u]; };
/** the bucket walk (shot 11): left to right across the hills, stops on "Everywhere" */
export const WALK11: [V3, V3] = [[-3.6, 0, 0], [2.4, 0, 0]];
export const walk11At = (f: number): V3 => { const u = clamp01((f - wf(90)) / (wf(104) - wf(90))); return [WALK11[0][0] + (WALK11[1][0] - WALK11[0][0]) * u, 0, 0]; };
/** the jeep (same formula as World.jeepAt): drives +x at 2.6 m/s, stops at the strike */
export const jeepX = (f: number) => { const u = (f - wf(56)) / FPS, stop = wf(62) - 1; const t = Math.min(u, (stop - wf(56)) / FPS + 0.25 * (1 - Math.exp(-Math.max(0, (f - stop) / FPS) * 4))); return -5 + 2.6 * t; };
const F = FIELD, Hh = HILLS, R = ROAD, Y = YARD, St = STATION, P = POND, K = KITCHEN;
const HOOKSET: Record<number, V3> = { 101: Hh, 102: R, 103: Y, 104: St, 105: F, 106: P, 107: K };
/** hook: each place is framed on what he is doing (3/4, his activity in frame), a quick push toward him; the bolt lands mid-push */
const HOOKCAM: Record<number, [V3, V3, number]> = { // camera offset from him, look offset, fov
  101: [[-1.9, 1.0, 2.6], [0.3, 1.45, 0], 46], 102: [[1.9, 1.2, 2.6], [-0.2, 1.2, 0], 44], 103: [[1.7, 0.75, 2.4], [-0.2, 0.9, 0], 48],
  104: [[-1.2, 1.25, 1.9], [0.2, 1.1, 0], 46], 105: [[0.2, 0.5, 3.6], [0, 1.6, 0], 54], 106: [[2.0, 1.0, 2.2], [-0.5, 1.0, -0.4], 46], 107: [[0.9, 1.35, 2.0], [0, 1.25, 0], 44] };
const hookCam = (id: number) => { const r = ROY[id], o = HOOKSET[id], [cp, lp, fov] = HOOKCAM[id], f0 = Math.round((id - 101) * wf(8) / 7);
  return (f: number): Shot => { const u = clamp01((f - f0) / 14), k = 0.22 * (1 - (1 - u) ** 2);
    const P0 = add(o, add(r, cp)), L = add(o, add(r, lp)); return { pos: [P0[0] + (L[0] - P0[0]) * k, P0[1] + (L[1] - P0[1]) * k, P0[2] + (L[2] - P0[2]) * k], look: L, fov, roll: 0 }; }; };
/** the ranger walk: where he is at frame f (walks until wf(30), then stands at the ridge edge) */
export const hikeAt = (f: number): V3 => { const u = clamp01((f - wf(22)) / (wf(30) - wf(22))); return [HIKE[0][0] + (HIKE[1][0] - HIKE[0][0]) * u, 0, HIKE[0][2] + (HIKE[1][2] - HIKE[0][2]) * u]; };
const KEYS: Record<number, Key[]> = {
  ...Object.fromEntries([101, 102, 103, 104, 105, 106, 107].map((id) => [id, [{ f: Math.round((id - 101) * wf(8) / 7), s: hookCam(id) }]])),
  // the chase: ONE tracking shot. The camera dollies sideways with him (like the reference's walk to the saloon), slowly swinging
  // round in front of him and down low as the cloud closes in, ending close on his panicked face
  2: [{ f: wf(8), s: (f) => { const p = run2At(f); return { pos: add(F, [p[0] - 0.4, 1.2, 6.2]), look: add(F, [p[0] - 0.3, 1.8, 0.4]), fov: 50, roll: 0 }; } },
    { f: wf(13), dur: 60, s: (f) => { const p = run2At(f); return { pos: add(F, [p[0] - 2.6, 0.55, 3.6]), look: add(F, [p[0] + 0.2, 2.1, 0.6]), fov: 56, roll: 0 }; } },
    { f: wf(19), dur: 22, s: (f) => { const p = run2At(f); return { pos: add(F, [p[0] - 1.3, 1.45, 1.9]), look: add(F, [p[0], 1.5, 0.6]), fov: 40, roll: 0 }; } }],
  // the ranger: low on his boots coming up the trail toward us -> tilt up to his face as he walks past -> the camera swings round
  // behind him and cranes up while he stops at the ridge edge, looking out at the fire tower and the forest (we see him from behind)
  3: [{ f: wf(22), s: (f) => { const p = hikeAt(f); return { pos: add(Hh, [p[0] + 0.6, 0.45, p[2] - 3.4]), look: add(Hh, [p[0], 0.9, p[2]]), fov: 50, roll: 0 }; } },
    { f: wf(24), dur: 26, s: (f) => { const p = hikeAt(f); return { pos: add(Hh, [p[0] + 0.7, 1.2, p[2] - 2.0]), look: add(Hh, [p[0], 1.5, p[2]]), fov: 44, roll: 0 }; } },
    { f: wf(27) - 4, dur: 46, s: (f) => { const p = hikeAt(f); return { pos: add(Hh, [p[0] + 1.6, 1.4, p[2] + 2.6]), look: add(Hh, [p[0] - 1.0, 1.6, p[2] - 6]), fov: 52, roll: 0 }; } },
    { f: wf(31), dur: 70, s: () => { const p = HIKE[1]; return { pos: add(Hh, [p[0] + 1.5, 1.9, p[2] + 3.4]), look: add(Hh, [p[0] - 1.8, 2.3, p[2] - 9]), fov: 56, roll: 0 }; } }],
  4: [{ f: wf(36), s: () => ({ pos: add(Hh, [HIKE[1][0] + 1.2, 1.3, HIKE[1][2] + 3.0]), look: add(Hh, [HIKE[1][0] - 0.6, 3.5, HIKE[1][2] - 6]), fov: 52, roll: 0 }) },
    { f: wf(36) + 2, dur: 26, s: () => ({ pos: add(Hh, [HIKE[1][0] + 1.0, 1.0, HIKE[1][2] + 3.0]), look: add(Hh, [HIKE[1][0] - 1, 14, HIKE[1][2] - 10]), fov: 62, roll: 0 }) },
    { f: wf(39) - 4, dur: 10, s: (f) => ({ pos: add(Hh, [HIKE[1][0] + 0.5, 1.4, HIKE[1][2] + 2.1 - 0.006 * (f - wf(39))]), look: add(Hh, [HIKE[1][0], 1.35, HIKE[1][2]]), fov: 40, roll: 0 }) }],
  // strike one: low, tracking backward in front of him as he runs out of the burning tower (smoke behind him) -> the bolt -> the camera
  // settles on him standing there, then (shot 6) tilts down his body to the smoking shoe
  5: [{ f: wf(40), s: (f) => { const p = run5At(f); return { pos: add(Hh, [p[0] + 1.2, 0.6, p[2] + 3.6]), look: add(Hh, [p[0] - 0.3, 1.6, p[2] - 3]), fov: 52, roll: 0 }; } },
    { f: wf(46), dur: 40, s: () => { const p = RUN5[1]; return { pos: add(Hh, [p[0] + 0.9, 1.2, p[2] + 2.6]), look: add(Hh, [p[0], 1.25, p[2]]), fov: 46, roll: 0 }; } }],
  6: [{ f: wf(50), s: () => { const p = RUN5[1]; return { pos: add(Hh, [p[0] + 0.8, 1.35, p[2] + 2.2]), look: add(Hh, [p[0], 1.35, p[2]]), fov: 44, roll: 0 }; } },
    { f: wf(51) - 4, dur: 18, s: (f) => { const p = RUN5[1]; return { pos: add(Hh, [p[0] + 0.55, 0.45, p[2] + 1.7 - 0.004 * (f - wf(51))]), look: add(Hh, [p[0], 0.3, p[2]]), fov: 42, roll: 0 }; } }],
  // strike two: the camera rides ahead of the jeep looking back through the windshield at him driving; the bolt hits the jeep;
  // (8) the camera creeps in through the windshield to his singed face
  7: [{ f: wf(56), s: (f) => ({ pos: add(R, [jeepX(f) + 6.0, 1.6, -0.9]), look: add(R, [jeepX(f) + 0.2, 1.1, -0.42]), fov: 44, roll: 0 }) },
    { f: wf(60), dur: 40, s: (f) => ({ pos: add(R, [jeepX(f) + 2.2, 1.45, -2.6]), look: add(R, [jeepX(f), 1.25, -0.42]), fov: 44, roll: 0 }) }],
  8: [{ f: wf(63), s: (f) => { const x = jeepX(f), u = clamp01((f - wf(63)) / 70); return { pos: add(R, [x + 2.2 - 1.0 * glide(u), 1.45, -2.6 + 1.0 * glide(u)]), look: add(R, [x, 1.4, -0.42]), fov: 40, roll: 0 }; } }],
  // strike three: wide on the house and garden, a slow arc in to him kneeling at his plants; he looks up; ZAP
  9: [{ f: wf(68), s: () => ({ pos: add(Y, [4.2, 1.7, 6.4]), look: add(Y, [0.1, 1.0, 0.5]), fov: 46, roll: 0 }) },
    { f: wf(68) + 4, dur: 70, s: () => ({ pos: add(Y, [2.0, 1.0, 3.0]), look: add(Y, [0.2, 0.9, 0.8]), fov: 44, roll: 0 }) }],
  // strike four: close on him typing at his desk, the camera slowly pulling back to show the room; ZAP through the roof; he jumps up
  10: [{ f: wf(79), s: () => ({ pos: add(St, [0.45, 1.25, 1.3]), look: add(St, [0, 1.05, -0.55]), fov: 44, roll: 0 }) },
    { f: wf(79) + 4, dur: 80, s: () => ({ pos: add(St, [0.9, 1.5, 2.5]), look: add(St, [0, 1.2, -0.55]), fov: 46, roll: 0 }) },
    { f: wf(87), dur: 20, s: () => ({ pos: add(St, [0.6, 1.5, 2.1]), look: add(St, [0, 1.55, -0.55]), fov: 46, roll: 0 }) }],
  // the bucket: a sideways tracking shot as he walks with it (like the walk to the saloon), ending as he stops and looks at us
  11: [{ f: wf(90), s: (f) => { const p = walk11At(f); return { pos: add(Hh, [p[0] + 0.3, 1.15, 3.4]), look: add(Hh, [p[0] + 0.3, 1.1, 0]), fov: 46, roll: 0 }; } },
    { f: wf(103), dur: 24, s: () => { const p = WALK11[1]; return { pos: add(Hh, [p[0] + 0.4, 1.3, 2.4]), look: add(Hh, [p[0], 1.3, 0]), fov: 44, roll: 0 }; } }],
  // strike five: medium on him with the bucket; he spots the cloud (tilt up to it); he runs, the camera tracks; the cloud wins
  12: [{ f: wf(105), s: () => ({ pos: add(F, [-1.0, 1.3, 4.6]), look: add(F, [-1.8, 1.6, 0]), fov: 48, roll: 0 }) },
    { f: wf(108), dur: 20, s: () => ({ pos: add(F, [-1.2, 0.9, 4.2]), look: add(F, [-1.5, 4.2, -1]), fov: 56, roll: 0 }) },
    { f: wf(114) - 2, dur: 10, s: (f) => { const u = clamp01((f - wf(114)) / (wf(116) - wf(114) + 6)), x = -2.2 + 3.7 * u; return { pos: add(F, [x - 0.3, 1.15, 5.6]), look: add(F, [x + 0.3, 1.4, 0]), fov: 52, roll: 0 }; } }],
  13: [{ f: wf(116), s: () => ({ pos: add(F, [0.9, 1.3, 5.2]), look: add(F, [1.5, 2.0, 0]), fov: 52, roll: 0 }) },
    { f: wf(116) + 2, dur: 30, s: () => ({ pos: add(F, [2.2, 1.25, 3.4]), look: add(F, [1.5, 1.6, 0]), fov: 46, roll: 0 }) }],
  14: [{ f: wf(120), s: (f) => ({ pos: add(F, [2.1, 1.45, 2.6 - 0.006 * (f - wf(120))]), look: add(F, [1.5, 1.55, 0]), fov: 44, roll: 0 }) }],
  // strike six + "a relationship": a two-shot of him and the cloud facing each other, like the reference's two-shots, slow push
  15: [{ f: wf(130), s: (f) => ({ pos: add(F, [0.8, 1.45, 6.0 - 0.008 * (f - wf(130))]), look: add(F, [0.8, 1.6, 0]), fov: 50, roll: 0 }) }],
  // strike seven: from behind him on the dock, over his shoulder to the water (the reference's view from behind) -> ZAP -> he turns
  16: [{ f: wf(142), s: (f) => ({ pos: add(P, [0.7, 1.45, 4.2 - 0.006 * (f - wf(142))]), look: add(P, [-0.2, 0.9, -1.5]), fov: 48, roll: 0 }) },
    { f: wf(150) + 6, dur: 26, s: () => ({ pos: add(P, [1.4, 1.3, 3.8]), look: add(P, [0, 1.25, 1.6]), fov: 44, roll: 0 }) }],
  17: [{ f: wf(154), s: (f) => ({ pos: add(P, [0.4, 1.3, 5.6 - 0.004 * (f - wf(154))]), look: add(P, [-0.45, 1.1, 1.3]), fov: 52, roll: 0 }) }],
  18: [{ f: wf(166), s: (f) => ({ pos: add(P, [-0.2 + 0.006 * (f - wf(166)), 1.0, 4.4]), look: add(P, [-0.5, 1.3, 1.3]), fov: 52, roll: 0 }) }],
  // the world record: a low hero shot pushing in slowly
  19: [{ f: wf(177), s: (f) => ({ pos: add(Hh, [0.5, 0.55, 3.0 - 0.01 * (f - wf(177))]), look: add(Hh, [0, 1.6, 0]), fov: 46, roll: 0 }) }],
  // the kitchen: start on the family in the doorway looking at him, pan across to him alone at the table, slow push to his face
  20: [{ f: wf(183), s: () => ({ pos: add(K, [0.2, 1.3, 4.0]), look: add(K, [1.8, 1.0, 0.9]), fov: 48, roll: 0 }) },
    { f: wf(189), dur: 60, s: () => ({ pos: add(K, [0.5, 1.3, 2.9]), look: add(K, [0.1, 1.05, -0.2]), fov: 44, roll: 0 }) },
    { f: wf(197), dur: 120, s: () => ({ pos: add(K, [0.35, 1.25, 1.9]), look: add(K, [0.1, 1.15, -0.2]), fov: 40, roll: 0 }) }],
};
/** no snap zooms: the reference only ever pushes in slowly */
const run2 = (id: number, f: number) => run(KEYS[id], f);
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
