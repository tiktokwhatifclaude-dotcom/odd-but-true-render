// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Field names follow lighting.md 9.1 exactly (the CHAR and POST agents read them); values are tuned on renders.
type C3 = [number, number, number];
export type LightName = "day" | "golden" | "grey" | "night" | "warm" | "cool" | "home" | "dusk" | "cold" | "dawn";
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
};
const BASE: Record<"day" | "golden", LightPreset> = {
  day: {
    az: 75, el: 48,
    lit: [1.58, 1.5, 1.33], shade: [0.3, 0.29, 0.36], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 25, fogFar: 300, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 6, el: 7,
    lit: [1.5, 0.68, 0.24], shade: [0.15, 0.15, 0.3], lift: [0.04, 0.06, 0.17], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [1.0, 0.78, 0.56], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.85, 0.80, 0.95],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 50, fogFar: 380, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.5, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
};

/** canoe-man lights, built on the two tuned bases */
export const LIGHTS: Record<LightName, LightPreset> = {
  ...BASE,
  // overcast North Sea: soft high sun, low contrast, cool lit, lifted shade, grey-blue haze close in
  grey: { ...BASE.day, az: 60, el: 55, lit: [1.18, 1.2, 1.24], shade: [0.46, 0.5, 0.58], lift: [0.08, 0.1, 0.14], term: 0.35,
    charTint: [0.94, 0.95, 1.0], top: "#6f7f93", hor: "#b9c2cc", fog: "#aeb8c4", fogNear: 20, fogFar: 260, sunCol: "#e8eef6", sunI: 1.6, sky: "#c9d2dd", ground: "#8a8478", hemiI: 0.9 },
  // night outside: blue moonlight key from the side, deep violet shade; warm windows + street lamps are emissive
  night: { ...BASE.day, az: 100, el: 40, lit: [0.56, 0.68, 0.86], shade: [0.11, 0.15, 0.21], lift: [0.03, 0.045, 0.065], term: 0.18,
    charTint: [0.84, 0.92, 1.0], charShade: 0.8, top: "#0c1230", hor: "#2a3466", fog: "#1c2448", fogNear: 25, fogFar: 220, sunCol: "#a9bfff", sunI: 1.4, sky: "#3a4680", ground: "#2a2440", hemiI: 0.35 },
  // lamp-lit interior at night: warm key from the room lamps (low, from the side), warm shade, golden characters
  warm: { ...BASE.day, az: 70, el: 30, lit: [1.62, 1.22, 0.82], shade: [0.3, 0.22, 0.24], lift: [0.06, 0.04, 0.06], term: 0.16,
    charTint: [1.0, 0.86, 0.7], charShade: 0.84, top: "#1a1f3a", hor: "#2e3560", fog: "#2a2030", fogNear: 40, fogFar: 300, sunCol: "#ffc27a", sunI: 2.4, sky: "#e8b98a", ground: "#5a3a2a", hemiI: 0.45 },
  // police station: flat cold fluorescent from above
  // a Japanese house by day: soft sun through the windows, warm wood bounce, blue sky outside
  home: { ...BASE.day, az: 65, el: 38, lit: [1.5, 1.38, 1.18], shade: [0.36, 0.31, 0.34], lift: [0.07, 0.06, 0.08], term: 0.22,
    charTint: [1.0, 0.95, 0.9], charShade: 0.86, fog: "#cfe0f2", fogNear: 40, fogFar: 320, sunCol: "#fff0d8", sunI: 2.5, sky: "#e4efff", ground: "#a88a68", hemiI: 0.6 },
  // the flashback: violet-orange dusk, low sun, desaturated, long shadows
  dusk: { ...BASE.golden, az: 30, el: 9, lit: [1.2, 0.78, 0.62], shade: [0.2, 0.2, 0.32], lift: [0.06, 0.06, 0.14], term: 0.12,
    charTint: [0.95, 0.82, 0.78], charShade: 0.84, fog: "#a98fa8", fogNear: 30, fogFar: 260, sunCol: "#ffb98a", sunI: 3.2, sky: "#b49ab8", ground: "#6a5a62", hemiI: 0.5, actorShadow: true },
  // the reveal: the safe home turns cold blue
  cold: { ...BASE.day, az: 40, el: 60, lit: [0.95, 1.1, 1.42], shade: [0.2, 0.26, 0.42], lift: [0.04, 0.06, 0.14], term: 0.26,
    charTint: [0.84, 0.92, 1.04], charShade: 0.82, fog: "#8fa4c4", fogNear: 30, fogFar: 260, sunCol: "#cfe0ff", sunI: 2.0, sky: "#bcd0ec", ground: "#5a6478", hemiI: 0.7 },
  // 5 a.m. in the forest, before sunrise: cool blue half-light, soft and low contrast; flashlights glow
  dawn: { ...BASE.day, az: 60, el: 25, lit: [0.86, 0.96, 1.18], shade: [0.26, 0.31, 0.42], lift: [0.05, 0.07, 0.11], term: 0.3,
    charTint: [0.8, 0.86, 1.0], charShade: 0.82, fog: "#5a6680", fogNear: 20, fogFar: 200, sunCol: "#a8bce6", sunI: 1.0, sky: "#7a88a8", ground: "#3a3a44", hemiI: 0.4 },
  cool: { ...BASE.day, az: 20, el: 72, lit: [1.4, 1.48, 1.42], shade: [0.36, 0.4, 0.44], lift: [0.06, 0.08, 0.1], term: 0.3,
    charTint: [0.96, 1.0, 0.98], top: "#5d7d9e", hor: "#b9c8d4", fog: "#b9c8d4", sunCol: "#f0fff6", sunI: 2.2, sky: "#e2f0ee", ground: "#8a9088", hemiI: 0.7 },
};

/** world-only look per light (sky stops by elevation in degrees, river colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
};
const LOOKB: Record<"day" | "golden", WorldLook> = {
  day: {
    // depth.md 2.2: horizon #9fb6e6 just above the skyline, upper sky #5e93d9 at ~20 deg (grade: frame top #5997e2)
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {
    // sunset, not dusk: #ffd08a horizon, peach/orange through ~10 deg, warm rose at 20, muted warm mauve only near the top
    // (the golden grade adds ~+11/255 blue to shadows/mids, so these lean warm)
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
};

export const LOOK: Record<LightName, WorldLook> = {
  ...LOOKB,
  grey: { ...LOOKB.day, sky: { c: ["#c3cbd4", "#b4bdc8", "#a2acb9", "#8f9aa8", "#7a8696"], e: [0, 3, 8, 16, 40] },
    water: { near: "#5d7480", mid: "#4f6672", far: "#7f8f9a", crest: "#d7e0e4", trough: "#3a4e5a", glint: "#e8eef0", shade: [0.6, 0.64, 0.72] },
    cloud: { lit: "#e4e8ec", mid: "#c4cad2", shade: "#9aa2ae" }, sat: 0.92 },
  night: { ...LOOKB.day, sky: { c: ["#2c3668", "#232c5a", "#1a2149", "#121839", "#0b0f28"], e: [0, 4, 10, 20, 40] },
    water: { near: "#16234a", mid: "#141f42", far: "#2a3566", crest: "#6d7fc0", trough: "#0c1430", glint: "#c9d4ff", shade: [0.4, 0.44, 0.7] },
    cloud: { lit: "#4a5590", mid: "#323c70", shade: "#202850" }, sat: 1.0 },
  warm: { ...LOOKB.day, sky: { c: ["#2e3560", "#262d55", "#1f2548", "#181d3c", "#10142e"], e: [0, 4, 10, 20, 40] },
    cloud: { lit: "#4a5590", mid: "#323c70", shade: "#202850" }, bounce: [0.05, 0.02, 0.0], sat: 1.1 },
  cool: { ...LOOKB.day, sat: 0.98 },
  home: { ...LOOKB.day, sat: 1.06, bounce: [0.03, 0.015, 0.0] },
  dusk: { ...LOOKB.golden, sky: { c: ["#f2a888", "#d9939a", "#a884a8", "#7a6f9a", "#4f4f7a"], e: [0, 4, 10, 20, 40] }, sat: 0.82 },
  dawn: { ...LOOKB.day, sat: 0.92 },
  cold: { ...LOOKB.day, sky: { c: ["#b9c8e0", "#a4b8d8", "#8aa4cc", "#6f8fc0", "#4f74b0"], e: [0, 3, 8, 16, 40] }, sat: 0.8 },
};
