// Yvonne and the other cows, drawn in the cast's ink style (black outline, flat colours, soft shading).
// fxCow: 900 x 620 canvas, SIDE view facing right, hooves on y = 600. Gaits: stand, walk, run (gallop), graze (head down),
// jump (over a fence), lie (legs folded). The head keeps a cartoon face so she can act: eyes, brows, mouth, chewing.
// fxCowFront: 600 x 760 canvas, FRONT view (hooves on y = 740) for the moments she looks at us.
import { Pen, thickAngle } from "./toon";
type P2 = [number, number];
const INKC = "#16110f";
/** thick-thin outline like the people: heavier on the side away from the light, thin where the light hits */
const TH = thickAngle(-2.1);
let INKK = 1;
const ring = (p: Pen, pts: P2[], w: number) => p.inkRing(pts, w * INKK, TH, 0.85);
const shape = (p: Pen, pts: P2[], fill: string, w: number) => { p.poly(pts, fill, 0); ring(p, pts, w); };
/** coat colours + silhouette: ink = outline weight, bw / bh = barrel width / height, hs = head size, ll = leg length */
export type CowCoat = { body: string; patch: string; patch2: string; muzzle: string; hoof: string; horn: string; seed: number; ink?: number; bw?: number; bh?: number; hs?: number; ll?: number };
export const YVONNE: CowCoat = { body: "#f6f2ea", patch: "#9a5226", patch2: "#7a3c1a", muzzle: "#efb7ad", hoof: "#3a302c", horn: "#efe4c8", seed: 3, ink: 1.0 };
export const HERD: CowCoat[] = [
  { body: "#f4f0e8", patch: "#1e1a1a", patch2: "#2e2828", muzzle: "#e8a8a2", hoof: "#2e2826", horn: "#eee2c6", seed: 7, ink: 1.6, bw: 1.12, bh: 1.12, hs: 0.92, ll: 0.88 },   // big black-and-white, heavy line
  { body: "#b8743e", patch: "#8a4e24", patch2: "#f2ece0", muzzle: "#e0a090", hoof: "#2e2826", horn: "#eee2c6", seed: 11, ink: 0.7, bw: 0.88, bh: 0.9, hs: 1.08, ll: 1.08 },  // lean brown one, light line
  { body: "#f2eee4", patch: "#a86a3a", patch2: "#c88a52", muzzle: "#f0bcb2", hoof: "#3a302c", horn: "#eee2c6", seed: 5, ink: 1.25, bw: 1.0, bh: 1.2, hs: 0.86, ll: 0.8 },   // round, short-legged
];
export type CowLook = {
  gait?: "stand" | "walk" | "run" | "graze" | "jump" | "lie";
  phase?: number;                 // gait cycle 0..1 (walk / run), jump progress 0..1
  eyes?: "open" | "half" | "closed" | "wide" | "angry" | "sad" | "happy";
  mouth?: "flat" | "smile" | "open" | "frown" | "smug";
  chew?: number;                  // 0..1 jaw cycle while grazing / chewing
  blink?: number;                 // 0..1
  ear?: number;                   // -1 back (scared) .. 1 perked
  tail?: number;                  // swish phase
  look?: number;                  // eye looks back (-1) .. forward (1)
};
const rnd = (s: number, k: number) => { const x = Math.sin(s * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const lerp = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const rot = (p: P2, c: P2, a: number): P2 => { const s = Math.sin(a), co = Math.cos(a), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * co - y * s, c[1] + x * s + y * co]; };
/** superellipse outline (boxy-round cow barrel) */
const sup = (cx: number, cy: number, rx: number, ry: number, n: number, rotA = 0, sag = 0): P2[] => {
  const out: P2[] = [];
  for (let i = 0; i < 64; i++) { const t = (i / 64) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    let x = Math.sign(c) * Math.abs(c) ** (2 / n) * rx, y = Math.sign(s) * Math.abs(s) ** (2 / n) * ry;
    if (y > 0) y += sag * (1 - (x / rx) ** 2) * ry; // belly sags a little
    out.push(rot([cx + x, cy + y], [cx, cy], rotA)); }
  return out;
};
const blobAt = (cx: number, cy: number, r: number, seed: number): P2[] => {
  const out: P2[] = [];
  for (let i = 0; i < 18; i++) { const t = (i / 18) * Math.PI * 2, k = 0.75 + 0.5 * rnd(seed, i); out.push([cx + Math.cos(t) * r * k * 1.25, cy + Math.sin(t) * r * k]); }
  return out;
};
/** a tapered leg from the hip/shoulder: thigh + shin + hoof; swing = whole-leg angle (rad, + = forward), bend = knee fold */
const leg = (p: Pen, top: P2, len: number, swing: number, bend: number, col: string, hoof: string, far: boolean, front: boolean) => {
  const k: P2 = [top[0] + Math.sin(swing) * len * 0.52, top[1] + Math.cos(swing) * len * 0.52];
  const a2 = swing + (front ? -bend : bend);
  const h: P2 = [k[0] + Math.sin(a2) * len * 0.48, k[1] + Math.cos(a2) * len * 0.48];
  const c = far ? shadeCol(col, 0.8) : col;
  const side = (a: P2, b: P2, wa: number, wb: number): P2[] => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    return [[a[0] + nx * wa, a[1] + ny * wa], [b[0] + nx * wb, b[1] + ny * wb], [b[0] - nx * wb, b[1] - ny * wb], [a[0] - nx * wa, a[1] - ny * wa]]; };
  const s1 = side(top, k, 34, 22), s2 = side(k, h, 21, 17); shape(p, s1, c, 8); shape(p, s2, c, 8); p.ell(k[0], k[1], 22, 22, c, 0);
  const hp = [[-19, -10], [19, -10], [21, 14], [-21, 14]].map(([x, y]) => rot([h[0] + x, h[1] + y], h, -a2)) as P2[];
  shape(p, hp, far ? shadeCol(hoof, 0.8) : hoof, 8);
};
const shadeCol = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`; };

/** the face on the side of the head: eye, brow, mouth on the muzzle */
const faceSide = (p: Pen, hc: P2, a: number, o: CowLook, coat: CowCoat) => {
  const k = coat.hs ?? 1, R = (x: number, y: number) => rot([hc[0] + x * k, hc[1] + y * k], hc, a);
  const eyes = o.eyes ?? "open", bl = o.blink ?? 0, lk = (o.look ?? 0) * 5;
  const [ex, ey] = R(10, -22);
  const open = eyes === "closed" || bl > 0.6 ? 0 : eyes === "half" ? 0.45 : eyes === "wide" ? 1.25 : eyes === "happy" ? 0 : 1;
  if (open > 0) {
    p.ell(ex, ey, 22, 25 * open, "#ffffff", 5);
    p.dot(ex + 4 + lk, ey + 3 * open, 11 * Math.min(1, open + 0.2), INKC); p.dot(ex + 8 + lk, ey - 4 * open, 3.5, "#ffffff");
    if (eyes === "half") p.stroke([R(-12, -18), R(24, -18)], 5, INKC);
  } else if (eyes === "happy") { p.arc(ex, ey + 4, 15, 12, 200, 340, 6, INKC); }
  else p.stroke([R(-12, -14), R(22, -14)], 6, INKC);
  // brow: carries most of the acting
  const brow: Record<string, [number, number]> = { open: [-38, -38], wide: [-46, -46], half: [-33, -36], angry: [-30, -42], sad: [-42, -32], happy: [-40, -40], closed: [-34, -34] };
  const [b0, b1] = brow[eyes] ?? brow.open; p.stroke([R(-16, b0 - 10), R(34, b1 - 10)], 9, INKC);
  // mouth on the underside of the muzzle; chewing slides the jaw side to side
  const ch = Math.sin((o.chew ?? 0) * Math.PI * 2) * 6, m = o.mouth ?? "flat";
  const m0 = R(66 + ch, 52), m1 = R(104 + ch, 50);
  if (m === "open") p.ell(...R(86 + ch, 54), 17, 13, "#5a1a1a", 5);
  else if (m === "smile" || m === "smug") { const mid = R(84 + ch, m === "smug" ? 56 : 62); p.stroke([m0, mid, m1], 5, INKC); if (m === "smug") p.stroke([m1, R(112 + ch, 42)], 5, INKC); }
  else if (m === "frown") p.stroke([m0, R(84 + ch, 44), m1], 5, INKC);
  else p.stroke([m0, m1], 5, INKC);
  // nostrils
  p.ell(...R(104, 2), 8, 5, "#7a3a36", 0); void coat;
};

/** draw with the outline weight scaled by k (per-animal line weight) */
const withInk = (p: Pen, k: number, fn: () => void) => {
  const stroke = p.stroke.bind(p), ol = p.ol, k0 = INKK; INKK = k;
  p.stroke = (pts, w, fill) => stroke(pts, w * Math.sqrt(k), fill); p.ol = ol * k;
  try { fn(); } finally { p.stroke = stroke; p.ol = ol; INKK = k0; }
};
export const fxCow = (p: Pen, o: CowLook = {}, coat: CowCoat = YVONNE) => withInk(p, coat.ink ?? 1, () => drawCow(p, o, coat));
export const fxCowFront = (p: Pen, o: CowLook = {}, coat: CowCoat = YVONNE) => withInk(p, coat.ink ?? 1, () => drawCowFront(p, o, coat));
const drawCow = (p: Pen, o: CowLook, coat: CowCoat) => {
  const gait = o.gait ?? "stand", ph = o.phase ?? 0, T = Math.PI * 2;
  // ---- body pose by gait ----
  let cy = 318, pitch = 0, bob = 0, headA = -0.15, headDrop = 0, neckOut = 0;
  type L = { sw: number; bd: number };
  let legs: [L, L, L, L] = [{ sw: 0.02, bd: 0.04 }, { sw: -0.02, bd: 0.04 }, { sw: 0.02, bd: 0.04 }, { sw: -0.02, bd: 0.04 }]; // back far, back near, front far, front near
  if (gait === "walk") {
    const s = (q: number) => Math.sin(T * (ph + q));
    legs = [{ sw: 0.3 * s(0.5), bd: 0.25 * Math.max(0, s(0.75)) }, { sw: 0.3 * s(0), bd: 0.25 * Math.max(0, s(0.25)) }, { sw: 0.3 * s(0.25), bd: 0.35 * Math.max(0, s(0.5)) }, { sw: 0.3 * s(0.75), bd: 0.35 * Math.max(0, s(0)) }];
    bob = 5 * Math.cos(T * 2 * ph); headA = -0.12 + 0.05 * Math.sin(T * 2 * ph);
  } else if (gait === "run") { // rotary gallop: hind pair then fore pair, a suspension phase with legs gathered
    const g = (q: number) => Math.sin(T * (ph + q));
    // each leg swings sin(); the knee folds only while the leg travels forward (cos > 0), so planted legs stay straight
    const L = (q: number, A: number, K: number) => ({ sw: A * g(q), bd: K * Math.max(0, Math.cos(T * (ph + q))) });
    legs = [L(0.0, 0.7, 0.55), L(0.1, 0.7, 0.55), L(0.42, 0.75, 1.3), L(0.52, 0.75, 1.3)];
    bob = -18 * Math.max(0, Math.sin(T * ph)) + 6; pitch = 0.07 * Math.sin(T * ph + 1.2); headA = -0.32 + 0.1 * Math.sin(T * ph); neckOut = 18;
  } else if (gait === "graze") { headDrop = 1; headA = 0.55; }
  else if (gait === "jump") { // take-off -> tuck over the fence -> land
    const u = ph, up = Math.sin(Math.PI * u);
    cy -= 150 * up; pitch = -0.32 * Math.cos(Math.PI * u); neckOut = 14;
    const tuck = up; legs = [{ sw: -0.25 - 0.75 * tuck, bd: 0.25 * tuck }, { sw: -0.15 - 0.8 * tuck, bd: 0.3 * tuck }, { sw: 0.2 + 1.1 * tuck, bd: 2.3 * tuck }, { sw: 0.25 + 1.15 * tuck, bd: 2.4 * tuck }];
    headA = -0.35 + 0.3 * u;
  } else if (gait === "lie") { cy = 470; legs = [{ sw: -1.5, bd: -2.6 }, { sw: -1.45, bd: -2.6 }, { sw: 1.55, bd: 2.7 }, { sw: 1.5, bd: 2.7 }]; headA = -0.05; }
  cy += bob;
  const legLen = 250 * (coat.ll ?? 1), bw = coat.bw ?? 1, bh = coat.bh ?? 1, hs = coat.hs ?? 1;
  cy += 250 - legLen; // shorter legs: the barrel sits lower
  const BC: P2 = [380, cy], bodyR = (q: P2) => rot(q, BC, pitch);
  const hipB = bodyR([380 - 130 * bw, cy + 40 * bh]), hipF = bodyR([380 + 135 * bw, cy + 40 * bh]);
  // ---- tail (behind) ----
  const ts = Math.sin((o.tail ?? 0) * T) * 22 + (gait === "run" ? -40 : 0);
  const t0 = bodyR([158, cy - 58]), t1: P2 = [t0[0] - 26 + ts * 0.4, t0[1] + 95], t2: P2 = [t0[0] - 18 + ts, t0[1] + 175];
  p.line([t0, t1, t2], coat.body, 13, true); p.ell(t2[0], t2[1] + 14, 15, 26, coat.patch2, 5, 0, 360, ts * 0.01);
  // ---- legs (all behind the barrel, so the joints hide in the body) ----
  if (gait !== "lie") {
    leg(p, [hipB[0] + 26, hipB[1]], legLen, legs[0].sw, legs[0].bd, coat.body, coat.hoof, true, false);
    leg(p, [hipF[0] + 26, hipF[1]], legLen, legs[2].sw, legs[2].bd, coat.body, coat.hoof, true, true);
    leg(p, hipB, legLen, legs[1].sw, legs[1].bd, coat.body, coat.hoof, false, false);
    leg(p, hipF, legLen, legs[3].sw, legs[3].bd, coat.body, coat.hoof, false, true);
  }
  // ---- neck (an oval from the shoulders up to the back of the head) ----
  const graze = !!headDrop;
  const hc: P2 = graze ? [705, cy + 200] : gait === "run" ? [705, cy - 95] : [668, cy - 118];
  const n0 = bodyR([505, cy - 30]), nm: P2 = [(n0[0] + hc[0]) / 2 - 10, (n0[1] + hc[1]) / 2], na = Math.atan2(hc[1] - n0[1], hc[0] - n0[0]), nl = Math.hypot(hc[0] - n0[0], hc[1] - n0[1]);
  const neck = sup(nm[0], nm[1], nl / 2 + 40, 78, 2.3, na);
  p.shadedFill(neck, coat.body, shadeCol(coat.body, 0.82), -2.2, 120); ring(p, neck, 9);
  // ---- body barrel with patches ----
  const bp = sup(BC[0], BC[1], 232 * bw, 126 * bh, 3.2, pitch, 0.08);
  p.shadedFill(bp, coat.body, shadeCol(coat.body, 0.8), -2.2, 232);
  p.clip(bp, () => {
    p.poly(blobAt(BC[0] - 120, BC[1] - 40, 72, coat.seed), coat.patch, 0);
    p.poly(blobAt(BC[0] + 60, BC[1] - 70, 58, coat.seed + 1), coat.patch, 0);
    p.poly(blobAt(BC[0] - 10, BC[1] + 60, 40, coat.seed + 2), coat.patch2, 0);
  });
  ring(p, bp, 10);
  if (gait === "lie") { // folded legs: the near fore-leg tucked under the chest, a hoof peeking out behind
    p.ell(...bodyR([545, cy + 108]), 70, 28, shadeCol(coat.body, 0.92), 6); p.ell(...bodyR([612, cy + 116]), 22, 15, coat.hoof, 5);
    p.ell(...bodyR([210, cy + 112]), 60, 24, shadeCol(coat.body, 0.92), 6); p.ell(...bodyR([150, cy + 118]), 20, 14, coat.hoof, 5);
  } else { const u0 = bodyR([300, cy + 120]); p.ell(u0[0], u0[1], 34, 22, coat.muzzle, 5); for (const dx of [-14, 2, 18]) p.ell(u0[0] + dx, u0[1] + 24, 5, 9, coat.muzzle, 3); }
  // ---- head ----
  const a = headA;
  const R = (x: number, y: number) => rot([hc[0] + x * hs, hc[1] + y * hs], hc, a);
  const ea = (o.ear ?? 0) * 0.5, eb = R(-52, -48);
  shape(p, [eb, rot([eb[0] - 86, eb[1] - 18], eb, -0.25 - ea), rot([eb[0] - 82, eb[1] + 24], eb, -0.25 - ea), R(-44, -18)], coat.patch, 8);
  p.poly([R(-30, -72), R(-40, -122), R(-12, -128), R(-6, -76)], coat.horn, 5);
  const hp = sup(0, 0, 100, 76, 2.6).map(([x, y]) => { const sx = x > 0 ? 1 + 0.16 * (x / 100) : 1, sy = x > 0 ? 1 - 0.14 * (x / 100) : 1; return R(x * sx, y * sy + (x > 0 ? 8 * (x / 100) : 0)); }) as P2[];
  p.shadedFill(hp, coat.body, shadeCol(coat.body, 0.85), -2.2, 100);
  p.clip(hp, () => p.poly(blobAt(...R(-8, -30), 56, coat.seed + 5), coat.patch, 0));
  const mz = sup(0, 0, 56, 52, 2.4).map(([x, y]) => R(104 + x, 18 + y)) as P2[];
  p.clip(hp, () => p.poly(mz, coat.muzzle, 0)); ring(p, hp, 10);
  faceSide(p, hc, a, o, coat);
};

/** front view: the head big, the body behind it, front legs */
const drawCowFront = (p: Pen, o: CowLook, coat: CowCoat) => {
  const ch = Math.sin((o.chew ?? 0) * Math.PI * 2) * 7, eyes = o.eyes ?? "open", bl = o.blink ?? 0;
  // body behind + legs
  // running at us: the body bobs, each leg folds up in turn (front-on gallop)
  const run = o.gait === "run", ph = o.phase ?? 0, T2 = Math.PI * 2, bobF = run ? -26 * Math.abs(Math.sin(T2 * ph)) : 0;
  p.g.save(); p.g.translate(0, bobF);
  ([[205, true, 0.0], [395, true, 0.1], [235, false, 0.45], [365, false, 0.55]] as const).forEach(([x, far, q]) => { const lift = run ? 150 * Math.max(0, Math.sin(T2 * (ph + q))) : 0, yb = 700 - lift - bobF * 0;
    p.line([[x, 470], [x + (x < 300 ? -6 : 6), yb]], far ? shadeCol(coat.body, 0.8) : coat.body, 46, true); p.poly([[x - 24, yb - 10], [x + 24, yb - 10], [x + 26, yb + 40], [x - 26, yb + 40]], coat.hoof, 6); });
  const bp = sup(300, 440, 190, 120, 3);
  p.shadedFill(bp, coat.body, shadeCol(coat.body, 0.8), -2.2, 190); p.clip(bp, () => { p.poly(blobAt(170, 420, 60, coat.seed), coat.patch, 0); p.poly(blobAt(420, 470, 50, coat.seed + 1), coat.patch, 0); }); ring(p, bp, 10);
  // ears + horns
  for (const s of [-1, 1]) { const ea = (o.ear ?? 0) * 0.3; shape(p, [[300 + s * 95, 205], [300 + s * 190, 175 - 30 * ea], [300 + s * 185, 225 - 20 * ea], [300 + s * 100, 240]], coat.patch, 8);
    p.poly([[300 + s * 70, 150], [300 + s * 110, 95], [300 + s * 125, 105], [300 + s * 92, 168]], coat.horn, 5); }
  // head: wide on top, muzzle at the bottom
  const hp = sup(300, 250, 112, 130, 2.5).map(([x, y]) => [300 + (x - 300) * (1 - 0.12 * Math.max(0, (y - 250) / 130)), y] as P2);
  p.shadedFill(hp, coat.body, shadeCol(coat.body, 0.85), -2.2, 120);
  p.clip(hp, () => { p.poly(blobAt(235, 205, 52, coat.seed + 5), coat.patch, 0); p.poly(blobAt(360, 160, 38, coat.seed + 6), coat.patch, 0); });
  const mz = sup(300 + ch * 0.3, 330, 92, 58, 2.4);
  p.clip(hp, () => p.poly(mz, coat.muzzle, 0)); ring(p, hp, 10); ring(p, mz, 6);
  p.ell(262 + ch * 0.3, 322, 12, 8, "#7a3a36", 0); p.ell(338 + ch * 0.3, 322, 12, 8, "#7a3a36", 0);
  const open = eyes === "closed" || bl > 0.6 || eyes === "happy" ? 0 : eyes === "half" ? 0.45 : eyes === "wide" ? 1.25 : 1;
  for (const s of [-1, 1]) { const ex = 300 + s * 52, ey = 220;
    if (open > 0) { p.ell(ex, ey, 22, 24 * open, "#ffffff", 5); p.dot(ex + s * 2, ey + 3 * open, 11 * Math.min(1, open + 0.2), INKC); p.dot(ex + s * 2 + 4, ey - 3 * open, 3.5, "#ffffff"); if (eyes === "half") p.stroke([[ex - 22, ey - 2], [ex + 22, ey - 2]], 5, INKC); }
    else if (eyes === "happy") p.arc(ex, ey + 6, 18, 14, 200, 340, 6, INKC); else p.stroke([[ex - 18, ey + 2], [ex + 18, ey + 2]], 6, INKC);
    const by = eyes === "angry" ? [-30, -16] : eyes === "sad" ? [-18, -30] : eyes === "wide" ? [-42, -42] : eyes === "half" ? [-22, -26] : [-34, -34];
    p.stroke([[ex - s * 24, ey + by[s < 0 ? 1 : 0]], [ex + s * 24, ey + by[s < 0 ? 0 : 1]]], 8, INKC); }
  const m = o.mouth ?? "flat", my = 362;
  if (m === "open") p.ell(300 + ch, my, 22, 14, "#5a1a1a", 5);
  else if (m === "smile") p.stroke([[262 + ch, my - 4], [300 + ch, my + 8], [338 + ch, my - 4]], 5, INKC);
  else if (m === "smug") p.stroke([[266 + ch, my], [300 + ch, my + 4], [340 + ch, my - 10]], 5, INKC);
  else if (m === "frown") p.stroke([[266 + ch, my + 6], [300 + ch, my - 4], [334 + ch, my + 6]], 5, INKC);
  else p.stroke([[268 + ch, my], [332 + ch, my]], 5, INKC);
  p.g.restore();
};
export const lerpP = lerp;
