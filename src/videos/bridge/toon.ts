// Our own flat 2D cartoon cast (riflemen, officer, townsfolk, kid, parent) + 2D effects, drawn on a canvas.
// Construction v2 (characters.md, our own cast): superellipse heads (pointed crown 1.75 / full jaw 2.3, chin taper,
// seeded side bulge + tilt), bean torsos, single-stroke limbs with ink-dot hands, a thick-thin plum outline weighted
// away from the light, soft painted crescents, deadpan lidded eyes, no blush, no catchlights.
// Design space 600 x 1000 units (soles at y = 975); the canvas transform scales it.
export const INK = "#0c0a0b";
const rect2 = (p: { poly: (pts: [number, number][], fill: string | null, ol?: number) => void }, x0: number, y0: number, x1: number, y1: number, fill: string, ol: number) => p.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], fill, ol);
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.96, 0.86, 0.84]; // measured shadow/lit ratio on skin heads
const SH_CLOTH: C3 = [0.64, 0.66, 0.74]; // torsos: lit side -> far side ~0.65
const SH_FELT: C3 = [0.62, 0.62, 0.7];

export type Build = "adult" | "stout" | "kid" | "tall" | "thin";
export type Outfit = {
  jacket: string; pants: string; boots: string; hat?: string | null; belt?: string | null; buttons?: string; rifle?: boolean;
  sash?: string; sword?: boolean; moustache?: string; skin?: string; head?: number; cap?: string; hair?: string; dress?: string;
  build?: Build; medals?: number; pom?: string;
  /** clothing detail: zip jacket with collar, hoodie (hood + pocket + strings), flannel (plaid), cardigan (open over a shirt), uniform (pockets, badge) */
  top?: "zip" | "hoodie" | "flannel" | "cardigan" | "uniform"; shirt?: string; plaid?: string; pockets?: boolean;
  /** face detail */
  nose?: boolean; cheeks?: string; freckles?: boolean; wrinkles?: boolean; ears?: boolean; browK?: number; stubble?: string;
  /** face style, so no two people share a face: eye spacing / size / style ("white" = white eyes with pupils), mouth width + height, brow height */
  eyeGap?: number; eyeSz?: number; eyeStyle?: "white"; mouthW?: number; mouthY?: number; browY?: number;
  /** head shape: width x height multipliers + egg (+ = wider at the top, - = wider jaw); body shape: width, egg, boxiness */
  headW?: number; headH?: number; headEgg?: number; bodyW?: number; bodyEgg?: number; bodyBox?: number;
  /** accessories */
  bowtie?: string; suspenders?: string; whistle?: boolean;
  /** airport cast: round glasses, beard colour + length 0..1, hi-vis vest, tie, rolled luggage */
  glasses?: boolean; beard?: string; beardK?: number; vest?: string; tie?: string;
};
type P2 = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c: string, k: number) => mul(c, [k, k, k]);
export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
/** deterministic per-character random in [0, 1) */
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** smooth curve from a through (near) k to b, as a polyline */
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export const RIFLEMAN: Outfit = { jacket: "#357650", pants: "#3d4440", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true };
export const OFFICER: Outfit = { ...RIFLEMAN, hat: "shako_tall", buttons: "#e8c45a", sash: "#c0353a", sword: true, moustache: "#4a3020", rifle: false, belt: null, build: "stout" };
export const KID: Outfit = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" };
export const PARENT: Outfit = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a" };
export const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"];

export const soldier = (v = 0, extra: Partial<Outfit> = {}): Outfit => {
  const o: Outfit = { ...RIFLEMAN, skin: SKINS[v % 4] };
  if (v % 4 === 1) o.moustache = "#4a3426";
  if (v % 4 === 3) o.moustache = "#2a201a";
  return { ...o, ...extra };
};

export const townsfolk = (v = 0): Outfit => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o: Outfit = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : { ...o, hat: "tophat" };
};

export class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
  rot: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  /** filled shape with an ink outline; fill=null draws the outline only */
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  /** thick round-capped limb with an ink rim (effects, rope) */
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  /** draw with a closed shape as clip */
  clip(pts: P2[], fn: () => void) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  /** flat fill + soft crescent on the side away from the light (light = canvas angle the light comes FROM).
   *  Radial ramp centred `shift` R toward the light: flat out to ~0.6 R on the far side, full shadow by ~0.8 R. */
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** broad gradient across a shape along the light: lit edge = base, far edge = shadow (torsos, coats) */
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** thick-thin ink ring: w(θ) = w0 (1 + k cos(θ − thick)), θ from the contour centroid (canvas angles) */
  inkRing(pts: P2[], w0: number, thick: number, k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0]; // outward normal for clockwise-on-screen contours
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  /** flat strap with a thin ink rim (cross belts, sash, rifle, handles) */
  band(pts: P2[], fill: string, w: number, rim: number, cap: CanvasLineCap = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};

/** tapered stroke, thick end at a: brows, moustache halves */
const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};

// ---------------- contours ----------------
export type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number };

/** superellipse "bean": separate crown / jaw exponents, egg taper (neg = narrower chin), one-side bulge, soft noise.
 *  Points run right -> down -> left -> up (clockwise on screen). */
export const blobPts = (cx: number, cy: number, B: Blob, n = 72): P2[] => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};

/** measured head: H/W 0.94, slightly pointed crown (1.75), fuller jaw (2.3), chin taper -0.12, 8 % bulge to the facing side */
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});

/** thickest outline direction: away from the light, pulled toward the ground (64 deg measured for upper-left light) */
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

// ---------------- faces ----------------
export type Expr = "neutral" | "stern" | "grin" | "laugh" | "whistle" | "nervous" | "shock" | "relief" | "relief_open" | "dazed"
  | "pained" | "smile" | "smile_closed" | "lick" | "sad" | "cry" | "yawn" | "sleep"
  // acting variants (picked per beat inside a mood family, see cast.ts)
  | "skeptic" | "curious" | "blank" | "cheeky" | "uhoh" | "gasp" | "stunned" | "grumpy" | "gritted" | "smug" | "determined" | "sheepish" | "joy";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "shockHalf" | "spiral";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "smileWide" | "grin" | "laugh" | "o" | "O" | "wave" | "teeth" | "lick";
/** eyes [back, front], brows [inner, outer] offsets in u (+ = down), mouth kind; skew raises the facing-side brow (u) */
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK; skew?: number }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  yawn: { eye: ["dash", "dash"], brow: [-3, 2], mouth: "O" },
  sleep: { eye: ["dash", "dash"], brow: [1, 0], mouth: "dash" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
  sad: { eye: ["lid", "lid"], brow: [-5, 4], mouth: "frown" },
  cry: { eye: ["squeeze", "squeeze"], brow: [-6, 4], mouth: "wave" },
  skeptic: { eye: ["lid", "dot"], brow: [1, -1], mouth: "smirk", skew: 6 },
  curious: { eye: ["dot", "dot"], brow: [-4, -5], mouth: "o" },
  blank: { eye: ["dot", "dot"], brow: [0, 0], mouth: "dash" },
  cheeky: { eye: ["slit", "dot"], brow: [-1, -3], mouth: "smirk", skew: 4 },
  uhoh: { eye: ["small", "small"], brow: [-4, 3], mouth: "teeth" },
  gasp: { eye: ["shock", "shock"], brow: [-5, -4], mouth: "o" },
  stunned: { eye: ["small", "small"], brow: [-6, -5], mouth: "O" },
  grumpy: { eye: ["slit", "slit"], brow: [5, -3], mouth: "frown" },
  gritted: { eye: ["lid", "lid"], brow: [4, -2], mouth: "teeth" },
  smug: { eye: ["lid", "lid"], brow: [-2, -4], mouth: "smileWide", skew: 3 },
  determined: { eye: ["dot", "dot"], brow: [4, -1], mouth: "dash" },
  sheepish: { eye: ["happy", "happy"], brow: [-3, 3], mouth: "wave" },
  joy: { eye: ["dot", "dot"], brow: [-3, -3], mouth: "smileWide" },
};
const halfLid = (k: EyeK): EyeK => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k: EyeK, lid: number): EyeK =>
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b: boolean | number | undefined) => (b === true ? 1 : Number(b) || 0);

const eye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, look: number, skin: string, white = false) => {
  const lx = x + look * 3 * u, lw = 3.8 * u;
  if (white && (kind === "dot" || kind === "small")) { p.ell(x, ey, 8 * u, 9 * u, WHITE, 2.6 * u); p.ell(lx + look * u, ey + 1 * u, kind === "dot" ? 3.6 * u : 2.8 * u, kind === "dot" ? 4.4 * u : 3.4 * u, INK, 0); return; }
  switch (kind) {
    case "dot": p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0); break;
    case "small": p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw); break;
    case "slit": p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: {
      const s: P2[] = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};

/** open "D" mouth with a white teeth band (+ tongue) */
const dmouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const mouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number, k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u * k, 11 * u, u, true); break;
    case "o": p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
    case "lick": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u); break;
  }
};

/** face v2 (front / 3-4). u = 1 % of the head path width W. Eyes 26u apart on the centre line, brows 20u up, mouth 20u
 *  down, everything slid toward the facing side. No blush, no catchlights. */
const talkMouth = (p: Pen, mx: number, my: number, u: number, talk: number, k = 1) => {
  const ry = (2 + 9 * talk) * u, rx = (6.5 + 2.5 * talk) * u * k;
  p.ell(mx, my + 0.4 * ry, rx, ry, MOUTH, 3 * u);
  if (talk > 0.45) p.ell(mx, my + 1.05 * ry, 0.5 * rx, 0.3 * ry, TONGUE, 0);
};
const sweatDrop = (p: Pen, x: number, y: number, u: number) => {
  p.poly([[x, y - 9 * u], [x + 4.5 * u, y], [x + 3.2 * u, y + 4 * u], [x, y + 5.5 * u], [x - 3.2 * u, y + 4 * u], [x - 4.5 * u, y]], "#a9dcff", 2 * u);
  p.ell(x - 1.4 * u, y + 0.5 * u, 1.2 * u, 1.8 * u, "#ffffff", 0);
};
const faceFront = (p: Pen, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lid: number, brim: boolean,
  skin: string, moustache?: string, stout = false, o?: Outfit, talk = 0, sweat = 0) => {
  const u = W / 100, F = FACE[expr], fx = cx + 7 * u * facing, eu = u * (o?.eyeSz ?? 1);
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u * (o?.eyeGap ?? 1), ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    eye(p, kind, x, ey, eu, side, look, skin, o?.eyeStyle === "white");
    const [dI, dO] = F.brow, sk = F.skew ? (side === (facing || 1) ? -F.skew : 0.3 * F.skew) * u : 0, by = ey - (brim ? 17 : 20) * u * (o?.browY ?? 1) - (o?.eyeStyle === "white" ? 3 * u : 0) + sk;
    if (skin === "#a8968a") { /* singed by the lightning: no eyebrows left */ }
    else if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u * (o?.browK ?? 1), 2.5 * u * (o?.browK ?? 1));
  }
  const mx = cx + 8 * u * facing, my = cy + 20 * u * (o?.mouthY ?? 1);
  if (talk > 0.08) talkMouth(p, mx, my, u, talk); else mouth(p, F.mouth, mx, my, u, o?.mouthW ?? 1);
  if (moustache) for (const s of [-1, 1])
    taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * (stout ? 19 : 15) * u, cy + (stout ? 10.5 : 15) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous" || sweat > 0) sweatDrop(p, cx + 40 * u * (facing || 1), cy - 26 * u + 10 * u * sweat, u);
  if (o) { // face details: nose, cheeks, freckles, wrinkles, stubble
    const nx = fx + 2 * u * facing, ny = cy + 8 * u;
    if (o.stubble) for (let i = 0; i < 40; i++) { const a = Math.PI * (0.15 + 0.7 * ((i * 37) % 40) / 40), r = 30 + 8 * (((i * 13) % 7) / 7); p.dot(cx + Math.cos(a) * r * u * 1.05, cy + 4 * u + Math.sin(a) * r * 0.75 * u, 0.9 * u, o.stubble); }
    if (o.nose === true) { p.g.save(); p.g.strokeStyle = INK; p.g.lineWidth = 2.2 * u; p.g.lineCap = "round"; p.g.beginPath(); p.g.moveTo(nx + 1 * u, ny + 1 * u); p.g.quadraticCurveTo(nx + 4.5 * u, ny + 4 * u, nx, ny + 5.5 * u); p.g.stroke(); p.g.restore(); }
    if (o.cheeks) for (const s of [-1, 1]) { p.g.save(); p.g.globalAlpha = 0.35; p.ell(fx + s * 20 * u, cy + 12 * u, 7 * u, 4 * u, o.cheeks, 0); p.g.restore(); }
    if (o.freckles) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) p.dot(fx + s * (16 + 4 * (i % 2)) * u, cy + (8 + 3 * i) * u, 1.1 * u, "#9a5a3a");
    if (o.wrinkles) { for (const s of [-1, 1]) { p.stroke([[fx + s * 25 * u, cy - 3 * u], [fx + s * 30 * u, cy - 5 * u]], 1.2 * u); p.stroke([[fx + s * 25 * u, cy + 1 * u], [fx + s * 30 * u, cy + 1 * u]], 1.2 * u); }
      p.stroke([[fx - 9 * u, cy - 31 * u], [fx + 9 * u, cy - 31 * u]], 1.2 * u); p.stroke([[fx - 7 * u, cy - 35 * u], [fx + 7 * u, cy - 35 * u]], 1.2 * u); }
  }
};

/** profile face (facing screen-right): one eye, brow, nose tick, mouth near the front edge; no skin bump nose, no ear */
const faceSide = (p: Pen, hx: number, hy: number, W: number, expr: Expr, lid: number, brim: boolean, skin: string, moustache?: string, stout = false, talk = 0, sweat = 0) => {
  const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
  const kind = eyeKind(F.eye[1], lid);
  eye(p, kind, ex, ey, u, 1, 0.6, skin);
  const by = ey - (brim ? 17 : 20) * u - (F.skew ?? 0) * u, [dI, dO] = F.brow;
  if (skin === "#a8968a") { /* singed: no eyebrows */ }
  else if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7 * u, by - u + dO * u], 5 * u, 2.5 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  if (talk > 0.08) talkMouth(p, hx + 34 * u, hy + 20 * u, u, talk, 0.62); else mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
  if (moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (stout ? 11.5 : 16) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous" || sweat > 0) sweatDrop(p, hx - 30 * u, hy - 28 * u + 10 * u * sweat, u);
};

// ---------------- hats ----------------
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
/** parts of a hat that sit behind the head (bonnet) */
const hatBehind = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number, side: boolean) => {
  if (o.hat === "long") { // long hair falling behind the head to the shoulders
    const col = o.hair!, pts: P2[] = [];
    // a shoulder-length bob: behind the head, a little wider than it, ending just below the jaw with soft rounded tips (it must not wrap under the chin)
    for (let i = 0; i <= 20; i++) { const a = Math.PI * (0.95 + 1.1 * i / 20); pts.push([cx + Math.cos(a) * H.a * 1.08, hc + Math.sin(a) * H.b * 1.06]); }
    pts.push([cx + 1.1 * H.a, hc + 0.55 * H.b], [cx + 1.02 * H.a, hc + 0.92 * H.b], [cx + 0.82 * H.a, hc + 0.98 * H.b], [cx + 0.86 * H.a, hc + 0.3 * H.b],
      [cx - 0.86 * H.a, hc + 0.3 * H.b], [cx - 0.82 * H.a, hc + 0.98 * H.b], [cx - 1.02 * H.a, hc + 0.92 * H.b], [cx - 1.1 * H.a, hc + 0.55 * H.b]);
    p.shadedFill(pts, col, mul(col, SH_FELT), light, H.a, 0.35); p.inkRing(pts, ow * 0.85, thick); return;
  }
  if (o.hat === "bun") { // a low bun at the back of the head (seen above the crown from the front, behind from the side)
    const u = H.a / 50, bx = cx - (side ? 0.78 * H.a : 0), by = hc - (side ? 0.55 : 0.88) * H.b, r = 0.36 * H.a;
    const bp = blobPts(bx, by, { ...H, a: r, b: r * 0.9, asym: 0, egg: 0, seed: H.seed + 5 });
    p.shadedFill(bp, o.hair!, mul(o.hair!, SH_FELT), light, r, 0.35); p.inkRing(bp, ow * 0.85, thick);
    p.stroke([[bx - 0.5 * r, by - 0.2 * r], [bx + 0.4 * r, by + 0.1 * r]], 1.4 * u);
    if (!side) for (const sd of [-1, 1]) { // side locks framing the face down to the jaw
      const lp: P2[] = [[cx + sd * 0.98 * H.a, hc - 0.35 * H.b], [cx + sd * 1.1 * H.a, hc + 0.1 * H.b], [cx + sd * 1.02 * H.a, hc + 0.55 * H.b], [cx + sd * 0.78 * H.a, hc + 0.5 * H.b], [cx + sd * 0.8 * H.a, hc - 0.2 * H.b]];
      p.shadedFill(lp, o.hair!, mul(o.hair!, SH_FELT), light, H.a, 0.35); p.poly(lp, null, ow * 0.8);
    }
    return;
  }
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};

const hatOn = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, seed: number, facing: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5)); // tilt with the head, +-2 deg extra
  const R = (pts: P2[]) => rotPts(pts, a, cx, hc);
  const sag = (yb: number, wb: number): P2[] => {
    const base: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg); // peak
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg); // badge plate
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u); // green tuft
    }
  } else if (o.hat === "long") { // the front of the bob drawn OVER the head: one hair shape with a face opening, so no head outline shows through the hair
    const col = o.hair!, pts: P2[] = [];
    for (let i = 0; i <= 24; i++) { const a = Math.PI * (0.82 + 1.36 * i / 24); pts.push([cx + Math.cos(a) * H.a * 1.1, hc + Math.sin(a) * H.b * 1.08]); }
    const fr = crown + 0.36 * HH; // fringe line
    pts.push([cx + 0.98 * H.a, hc + 0.62 * H.b], [cx + 0.8 * H.a, hc + 0.6 * H.b], [cx + 0.8 * H.a, hc + 0.05 * H.b], [cx + 0.62 * H.a, fr + 0.02 * HH]);
    for (let i = 0; i <= 6; i++) { const x = cx + H.a * (0.62 - 1.24 * i / 6); pts.push([x, fr + (i % 2 ? 0.035 * HH : 0)]); }
    pts.push([cx - 0.8 * H.a, hc + 0.05 * H.b], [cx - 0.8 * H.a, hc + 0.6 * H.b], [cx - 0.98 * H.a, hc + 0.62 * H.b]);
    p.shadedFill(R(pts), col, mul(col, SH_FELT), light, H.a, 0.35); p.poly(R(pts), null, ow);
  } else if (o.hat === "cap" || o.hat === "hair" || o.hat === "bun") {
    const cut = crown + (o.hat === "cap" ? 0.3 : 0.42) * HH;
    const keep = (x: number, y: number) => y < cut || (side && (o.hat === "hair" || o.hat === "bun" || o.hat === "long") && x < cx - 6 * u && y < hc + 0.42 * H.b);
    // start the arc at the first kept point after a dropped one, so the kept run is contiguous and the cut closes it
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length < 3) return;
    if (o.hat === "hair" || o.hat === "bun" || o.hat === "long") { // scalloped lower edge
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "cap" ? o.cap! : o.hair!;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (o.hat === "hair") {
      const s = side ? -1 : facing || 1;
      p.stroke([[cx + s * 10 * u, cut - 30 * u], [cx + s * 2 * u, cut - 12 * u]], 1.2 * u);
    }
    if (o.hat === "cap") {
      const deg = (a * 180) / Math.PI;
      if (side) { const deg2 = (a * 180) / Math.PI, [px, py] = R([[cx + 44 * u, cut + 1 * u]])[0]; p.ell(px, py, 28 * u, 0.05 * HH, shade(col, 0.8), ow, 0, 180, deg2); } // a rounded peak, not a spike
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "bald") { // a shiny bald crown with two tufts above the ears
    const u2 = W / 100, col = o.hair ?? "#9a9a9a";
    for (const sd of side ? [-1] : [-1, 1]) { const tp: P2[] = [[cx + sd * 0.86 * H.a, hc - 0.32 * H.b], [cx + sd * 1.06 * H.a, hc - 0.12 * H.b], [cx + sd * 1.04 * H.a, hc + 0.18 * H.b], [cx + sd * 0.9 * H.a, hc + 0.1 * H.b]];
      p.shadedFill(R(tp), col, mul(col, SH_FELT), light, H.a, 0.35); p.poly(R(tp), null, ow * 0.8); }
    p.arc(cx - 0.3 * H.a, crown + 0.22 * HH, 10 * u2, 5 * u2, 200, 300, 3 * u2, "#ffffff");
  } else if (o.hat === "curly" || o.hat === "spiky") { // a big curly puff, or messy spikes
    const col = o.hair!, n = 22, pts: P2[] = [];
    for (let i = 0; i <= n; i++) { const th = Math.PI * (1.05 + 0.9 * i / n), k = o.hat === "curly" ? 1.18 + 0.07 * Math.sin(i * 2.7) : (i % 2 ? 1.06 : 1.3 + 0.08 * rnd(seed, 40 + i));
      pts.push([cx + Math.cos(th) * H.a * k, hc + Math.sin(th) * H.b * k * 0.95]); }
    const cut = crown + 0.4 * HH; pts.push([cx + 0.98 * H.a, cut]); for (let i = 1; i < 6; i++) pts.push([cx + H.a * (0.98 - 1.96 * i / 6), cut + (i % 2 ? 4 * u : 0)]); pts.push([cx - 0.98 * H.a, cut]);
    p.shadedFill(R(pts), col, mul(col, SH_FELT), light, H.a, 0.35); p.poly(R(pts), null, ow);
    if (o.hat === "curly") for (let i = 0; i < 7; i++) { const [x, y] = R([[cx + H.a * (-0.7 + 0.23 * i), crown + 0.08 * HH + 0.06 * HH * ((i * 7) % 3)]])[0]; p.arc(x, y, 5 * u, 4 * u, 30, 300, 1.2 * u); }
  } else if (o.hat === "beanie") { // a knit beanie with a folded cuff and a pompom
    const col = o.cap!, yb = crown + 0.34 * HH, pts: P2[] = [];
    for (let i = 0; i <= 16; i++) { const th = Math.PI * (1 + i / 16); pts.push([cx + Math.cos(th) * H.a * 1.05, yb + Math.sin(th) * (yb - crown + 0.06 * HH)]); }
    p.shadedFill(R(pts), col, mul(col, SH_FELT), light, H.a, 0.35); p.poly(R(pts), null, ow);
    for (let i = 1; i < 6; i++) { const x = cx + H.a * (-0.8 + 0.32 * i); p.stroke(R([[x, yb - 0.02 * HH], [x, crown + 0.06 * HH]]), 1.2 * u, shade(col, 0.7)); }
    const cuff = R([[cx - 1.08 * H.a, yb - 0.1 * HH], [cx + 1.08 * H.a, yb - 0.1 * HH], [cx + 1.06 * H.a, yb + 0.03 * HH], [cx - 1.06 * H.a, yb + 0.03 * HH]]);
    p.shadedFill(cuff, shade(col, 0.85), mul(col, SH_FELT), light, H.a, 0.35); p.poly(cuff, null, ow);
    const [px, py] = R([[cx, crown - 0.05 * HH]])[0]; p.ell(px, py, 11 * u, 10 * u, o.pom ?? "#f4f0e8", ow * 0.8);
  } else if (o.hat === "scarf") { // a headscarf covering the hair, framing the face, knotted under the chin
    const col = o.cap!, pts: P2[] = [];
    for (let i = 0; i <= 20; i++) { const th = Math.PI * (0.92 + 1.16 * i / 20); pts.push([cx + Math.cos(th) * H.a * 1.12, hc + Math.sin(th) * H.b * 1.1]); }
    pts.push([cx + 0.95 * H.a, hc + 0.55 * H.b], [cx + 0.7 * H.a, hc + 0.2 * H.b], [cx + 0.78 * H.a, hc - 0.35 * H.b], [cx, hc - 0.62 * H.b], [cx - 0.78 * H.a, hc - 0.35 * H.b], [cx - 0.7 * H.a, hc + 0.2 * H.b], [cx - 0.95 * H.a, hc + 0.55 * H.b]);
    p.shadedFill(R(pts), col, mul(col, SH_CLOTH), light, H.a, 0.35); p.poly(R(pts), null, ow);
    const [kx, ky] = R([[cx + 0.2 * H.a, hc + 0.98 * H.b]])[0]; p.ell(kx, ky, 9 * u, 7 * u, shade(col, 0.85), ow * 0.8);
  } else if (o.hat === "tophat") {
    const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "beret") { // a flat round beret tilted to one side, with a little stalk on top
    const col = o.cap ?? "#2a2a30", yb = crown + 0.16 * HH; const [bx, by] = R([[cx + 0.08 * W, yb - 0.06 * HH]])[0];
    p.ell(bx, by, 0.5 * W, 0.15 * HH, col, ow, 0, 360, (a * 180) / Math.PI - 8); const [sx, sy] = R([[cx + 0.1 * W, yb - 0.22 * HH]])[0]; p.ell(sx, sy, 4 * u, 6 * u, col, ow * 0.6);
  } else if (o.hat === "slouch" || o.hat === "straw" || o.hat === "helmet" || o.hat === "hardhat") {
    // low rounded crown + wide brim; slouch: khaki felt, dark band, left brim pinned up with a bronze badge; straw: woven tan; helmet: a red firefighter helmet
    const hard = o.hat === "hardhat", straw = o.hat === "straw" || o.hat === "helmet" || hard, helm = o.hat === "helmet" || hard, col = hard ? "#f2c21a" : helm ? "#c8281e" : straw ? "#e2c47a" : "#a58c5c", band = hard ? "#d8a810" : helm ? "#a01810" : straw ? "#9c3b2e" : "#4a3a2a";
    const yb = crown + 0.2 * HH, ht = 0.34 * HH, wb = 0.36 * W, wt = 0.27 * W, deg = (a * 180) / Math.PI;
    const crownPts: P2[] = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16, x = -wb + 2 * wb * t, k = 1 - (2 * t - 1) ** 2; crownPts.push([cx + x * (wt / wb + (1 - wt / wb) * (1 - k)), yb - ht * Math.pow(k, 0.45) + (straw ? 0 : 0.06 * HH * Math.exp(-((t - 0.5) ** 2) / 0.01))]); }
    const body = R([...sag(yb, wb), ...crownPts.reverse()]);
    // brim first (behind the crown); slouch: near-side brim turned up when seen from the front
    const bw = (hard ? 0.43 : straw ? 0.62 : 0.58) * W;
    const [bx, by] = R([[cx, yb + 1.5 * u]])[0];
    p.ell(bx, by, bw, 0.085 * HH, shade(col, 0.82), ow, 0, 360, deg);
    if (straw) p.arc(bx, by, bw * 0.8, 0.06 * HH, 0, 180, 1.1 * u, shade(col, 0.6));
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wb - 4 * u, yb - 0.07 * HH], [cx + wb + 4 * u, yb - 0.07 * HH]]), band, 0.1 * HH, 0.8 * u));
    if (straw && !helm) p.clip(body, () => { for (let k = -6; k <= 6; k++) p.stroke(R([[cx + k * 7 * u, yb - ht], [cx + k * 7.5 * u, yb - 0.12 * HH]]), 0.9 * u, shade(col, 0.72)); });
    p.poly(body, null, ow);
    if (helm && !hard) { const sh: P2[] = [[cx - 0.12 * W, yb - 0.05 * HH], [cx - 0.13 * W, yb - 0.3 * HH], [cx, yb - 0.38 * HH], [cx + 0.13 * W, yb - 0.3 * HH], [cx + 0.12 * W, yb - 0.05 * HH], [cx, yb + 0.02 * HH]]; p.poly(R(sh), "#e8c040", ow * 0.7); }
    if (!straw && !side) {
      const s = facing || 1;
      const flap: P2[] = [];
      for (let i = 0; i <= 14; i++) { const t = i / 14; flap.push([cx - s * (0.26 * W + (bw - 0.26 * W) * t), yb + 2 * u - 0.05 * HH * t - 0.24 * HH * Math.sin(t * Math.PI * 0.5) ** 2]); }
      for (let i = 14; i >= 0; i--) { const t = i / 14; flap.push([cx - s * (0.26 * W + (bw * 0.96 - 0.26 * W) * t), yb - 0.13 * HH * Math.sin(t * Math.PI * 0.5) - 0.02 * HH]); }
      const up = R(flap);
      p.shadedFill(up, shade(col, 0.95), mul(col, SH_FELT), light, wt, 0.4);
      p.poly(up, null, ow);
      const [gx, gy] = R([[cx - s * 0.42 * W, yb - 0.1 * HH]])[0];
      p.ell(gx, gy, 5 * u, 5 * u, "#c9973f", 1.6 * u);
    }
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BONNET_BRIM);
  }
};

// ---------------- bodies ----------------
export type Arms = [P2[], P2[]];
/** held prop; for the hammer the number is the strike 0 (raised) .. 1 (struck) */
export type Prop = null | "icecream" | "shako" | ["hammer", number];

const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 },
  tall: { a: 118, torso: 1.22, legs: 1.62, tw: 0.7 },
  thin: { a: 114, torso: 1.06, legs: 1.46, tw: 0.64 },
};

/** things held in front of the body (each sets both arms) */
export type FrontProp = "peace" | "bunny" | "hooray" | "thumbsup" | "selfie" | "selfiecam" | "selfieOut" | "paper" | "diary" | "eat" | "phone" | "brush" | "clip" | "mic" | "popcorn" | "cheque" | "camera" | "relax" | "pockets" | "point" | "tray" | "offer" | "sign"
  | "mug" | "tissue" | "cane" | "type" | "remote" | "roller" | "brochure" | "ear" | "photo" | "paddle" | "eatMetal" | "eatGlass" | "eatPlaque" | "torch" | "megaphone" | "bottle" | "give" | "raise";
/** secondary motion from the physics springs (see phys.ts): head offset (u), belly bulge (fraction), hands trailing (u), extra lean (deg) */
export type Phys = { hdx?: number; hdy?: number; belly?: number; arm?: number; lean?: number };
export type FrontOpts = {
  phys?: Phys;
  phase?: number; expr?: Expr; mode?: "march" | "stroll" | "stand" | "sit" | "fall" | "chair"; look?: number; blink?: boolean | number; lift?: number;
  prop?: Prop; tilt?: number; headTilt?: number; wave?: number;
  /** gestures blended in by poseK 0..1: arms crossed (smug), thumb over the shoulder, hands forward rubbing (polish) */
  pose?: "cross" | "thumb" | "rub" | "grip" | "hold" | "flail" | FrontProp; poseK?: number; rub?: number;
  /** prop animation 0..1 (writing wiggle, bite, scrub, page turn) */
  act?: number;
  /** front walk / stand with a rolling suitcase at the right hand */
  roll?: boolean;
  /** seen from BEHIND: no face, no buttons/medals, hair at the nape, reaching arms go behind the torso */
  back?: boolean;
  /** canvas angle the key light comes FROM (painted crescent + thick outline side) */
  light?: number; facing?: -1 | 0 | 1; seed?: number;
  /** 3/4 walk (Rick's walks): the feet stride toward this screen side (+1 right, -1 left), knees bend that way */
  walk3q?: number;
  /** knee bend (design units, + = down): the body drops, the feet stay planted, the knees bow out */
  crouch?: number;
  /** mouth open 0..1 while this character speaks */
  talk?: number;
  /** sweat drop slide 0..1 */
  sweat?: number;
};

const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string) => {
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};

const smoothstep = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, lift = 60, prop = null, tilt = 0, headTilt = 0, wave, pose, poseK = 1, rub = 0, back = false,
    light = DEF_LIGHT, facing = 0, seed = 1, act = 0, roll = false } = opts;
  const ph = opts.phys ?? {};
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  // body bob 5 % (march) / 3 % (stroll) of the height, lowest at contact (phase 0 and 0.5)
  const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
  // chair: seat 0.46 m (213 units) above the soles, bottom resting on it
  const crouch = mode === "sit" || mode === "chair" ? 0 : (opts.crouch ?? 0);
  const torsoBot = mode === "sit" ? sole - 0.2 * HH : mode === "chair" ? sole - 201 : sole - Bd.legs * HH + bob + crouch;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 6.2 * u;
  const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.jacket, INK, 0.5), footCol = o.boots;
  const legW = 5.8 * u, footW = 7.5 * u;
  // ---- legs + feet (not rotated) ----
  p.rot = null;
  if (roll) { // rolling suitcase standing at his right side (behind the leg), handle up to the hand
    const bx0 = 300 + 0.62 * W, bx1 = 300 + 1.08 * W, by0 = sole - 0.95 * HH, by1 = sole - 7 * u;
    p.stroke([[bx0 + 8 * u, by0], [bx0 + 8 * u, chin + 0.92 * HH]], 2.4 * u, "#3a3d47");
    p.stroke([[bx1 - 8 * u, by0], [bx1 - 8 * u, chin + 0.92 * HH]], 2.4 * u, "#3a3d47");
    p.stroke([[bx0 + 6 * u, chin + 0.92 * HH], [bx1 - 6 * u, chin + 0.92 * HH]], 3.2 * u, "#3a3d47");
    const box: P2[] = [[bx0, by0], [bx1, by0], [bx1, by1], [bx0, by1]];
    p.gradFill(box, o.cap ?? "#7a3b3b", mul(o.cap ?? "#7a3b3b", SH_CLOTH), light);
    p.stroke([[bx0 + 6 * u, (by0 + by1) / 2], [bx1 - 6 * u, (by0 + by1) / 2]], 1.6 * u, shade(o.cap ?? "#7a3b3b", 0.7));
    p.poly(box, null, 3.5 * u);
    for (const wx of [bx0 + 7 * u, bx1 - 7 * u]) p.ell(wx, sole - 4 * u, 4 * u, 4 * u, INK, 0);
  }
  if (mode === "chair") {
    // seated on a bench: thighs come at the lens (short), shins straight down to the floor
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 15 * u, hipY], k: P2 = [300 + side * 34 * u, hipY + 0.06 * HH], f: P2 = [300 + side * 30 * u, sole - 4 * u];
      p.stroke([h, k], legW * 1.3, legCol); p.ell(k[0], k[1], legW * 0.75, legW * 0.75, legCol, 0);
      p.stroke([k, f], legW, legCol);
      footStroke(p, [f[0] - side * 3 * u, f[1]], [f[0] + side * 12 * u, f[1] + 0.5 * u], footW, footCol);
    }
  } else if (mode === "sit") {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 15 * u, hipY], k: P2 = [300 + side * 36 * u, hipY + 0.2 * HH], f: P2 = [300 + side * 44 * u, sole - 8 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] - 5 * u], footW, footCol);
    }
  } else if (mode === "fall") {
    const legs: [P2, P2, P2][] = [
      [[300 - 15 * u, hipY], [300 - 46 * u, hipY + 0.5 * HH], [300 - 70 * u, hipY + 0.72 * HH]],
      [[300 + 15 * u, hipY], [300 + 50 * u, hipY + 0.45 * HH], [300 + 76 * u, hipY + 0.22 * HH]],
    ];
    legs.forEach(([h, k, f], i) => {
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 4) * u], footW, footCol);
    });
  } else if (o.dress) {
    for (const side of [-1, 1]) {
      const fx = 300 + side * 12 * u, fy = sole - 4 * u;
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol);
    }
  } else {
    const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
    const q3 = mode === "march" || mode === "stroll" ? (opts.walk3q ?? 0) : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      const c = (((phase + ph) % 1) + 1) % 1;
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L * (q3 ? 0.8 : 1);
      // 3/4 stride: the swing foot travels forward (lifted), the stance foot slides back under the body
      const SS = 46 * u, dx = !q3 ? 0 : c < 0.5 ? q3 * (-SS / 2 + SS * smoothstep(c / 0.5)) : q3 * (SS / 2 - SS * ((c - 0.5) / 0.5));
      const hx = 300 + side * (q3 ? 10 : 15) * u, fx = 300 + side * (q3 ? 12 : 22) * u + dx, fy = sole - 4 * u - up;
      const k: P2 = [(hx + fx) / 2 + side * (q3 ? 0.5 * u : 1.5 * u + up * 0.16 + Math.max(0, crouch) * 0.55) + q3 * (5 * u + up * 0.32), (hipY + fy) / 2 - up * 0.12];
      p.stroke(curve([hx, hipY], k, [fx, fy]), legW, legCol);
      if (q3) footStroke(p, [fx - q3 * 4 * u, fy], [fx + q3 * 14 * u, fy + 0.5 * u], footW, footCol);
      else footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, footCol);
    }
  }
  // ---- upper body: rotates about the hips (tilt + a small weight-shift sway on every step) ----
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
  const A = tilt + sway + (ph.lean ?? 0);
  p.rot = A ? [rad(A), 300, hipY] : null;
  const dress = !!o.dress && mode !== "sit" && mode !== "fall";
  const T: Blob = { a: (((Bd.tw / 2) * W) / 1.06) * (1 + (ph.belly ?? 0)) * (o.bodyW ?? 1), b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2 + (o.bodyBox ?? 0), nBot: 2.6 + (o.bodyBox ?? 0), egg: o.bodyEgg ?? (o.build === "stout" ? 0.17 : 0.12),
    asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side: number, fwd: number): [P2, P2, P2] => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    const lag = (ph.arm ?? 0) * u;
    return [S, [ex + 0.45 * lag, S[1] + 0.48 * HH], [hx + lag, chin + 1.04 * HH - Math.abs(fwd) * 9 * u - Math.abs(lag) * 0.25]];
  };
  const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
  // rifle at the order: butt by the right hip, held by the hanging right hand, muzzle past the crown
  const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
  type Arm = { pts: [P2, P2, P2]; front: boolean };
  const arms: Arm[] = [];
  if (mode === "chair") for (const side of [-1, 1]) {
    if (side === 1 && wave !== undefined) { const S = sh(1); arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false }); continue; }
    arms.push({ pts: [sh(side), [tcx + side * (1.12 * T.a + 5 * u), sh(side)[1] + 0.42 * HH], [tcx + side * (0.9 * T.a + 6 * u), torsoBot + 0.02 * HH]], front: false });
  }
  else if (mode === "sit") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.4 * HH], [tcx + side * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
  else if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], front: false });
  else {
    arms.push({ pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw), front: false });
    if (rifle) {
      const G = lerp2(R0, R1, 0.1);
      arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], G], front: false });
    } else if (roll && wave === undefined) {
      // holding the rolling suitcase's handle: the hand stays on the grip (no swing), elbow slightly out
      const S = sh(1), G: P2 = [300 + 0.85 * W, torsoBot - Bd.torso * HH + 0.92 * HH - 2 * u];
      arms.push({ pts: [S, [(S[0] + G[0]) / 2 + 6 * u, (S[1] + G[1]) / 2], G], front: false });
    } else if (wave !== undefined) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false });
    } else if (prop === "icecream") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.5 * T.a, S[1] + 0.4 * HH]], front: true });
    } else if (Array.isArray(prop)) {
      const S = sh(1), k = clamp(prop[1], 0, 1);
      const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], k);
      const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], k);
      arms.push({ pts: [S, E, Hd], front: true });
    } else arms.push({ pts: hang(1, sw), front: false });
  }
  if (pose && poseK > 0) {
    const L = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const target = (side: number): [P2, P2, P2] | null => {
      const S = sh(side), cy = chin + 0.42 * HH;
      if (pose === "cross") return [S, [tcx + side * (1.05 * T.a + 6 * u), S[1] + 0.32 * HH], [tcx - side * 0.42 * T.a, cy + side * 3 * u]];
      if (pose === "thumb" && side === 1) return [S, [tcx + 1.2 * T.a + 12 * u, S[1] + 0.05 * HH], [tcx + 0.95 * T.a, S[1] - 0.3 * HH]];
      if (pose === "rub") return [S, [tcx + side * (1.0 * T.a + 6 * u), S[1] + 0.3 * HH], [tcx + side * 0.25 * T.a + 10 * u * Math.sin(rub * Math.PI * 2 + side), torsoBot - 0.02 * HH]];
      // grip (seen from behind): the gun-side arm reaches out sideways to the grip at hip height, the other to the stock
      if (pose === "grip") return side === 1 ? [S, [tcx + 1.35 * T.a + 8 * u, S[1] + 0.3 * HH], [tcx + 1.95 * T.a + 6 * u, torsoBot - 0.14 * HH]]
        : [S, [tcx - 0.9 * T.a, S[1] + 0.35 * HH], [tcx + 0.9 * T.a, torsoBot - 0.1 * HH]];
      const cxh = tcx, top = chin + 0.36 * HH, mid = chin + 0.62 * HH, lap = torsoBot - 0.06 * HH, a1 = Math.sin(act * Math.PI * 2);
      const T2 = (e: P2, h: P2): [P2, P2, P2] => [S, e, h];
      if (pose === "paper") return T2([cxh + side * (1.2 * T.a + 8 * u), S[1] + (0.3 + 0.35 * act) * HH], [cxh + side * 0.95 * T.a, top + (0.06 + 0.62 * act) * HH]);
      if (pose === "diary") return side < 0 ? T2([cxh - (1.1 * T.a + 4 * u), S[1] + 0.4 * HH], [cxh - 0.35 * T.a, lap - 0.08 * HH])
        : T2([cxh + (1.05 * T.a + 4 * u), S[1] + 0.4 * HH], [cxh + 0.25 * T.a + 6 * u * a1, lap - 0.12 * HH + 2 * u * Math.cos(act * Math.PI * 4)]);
      if ((pose === "eat" || pose === "eatMetal" || pose === "eatGlass" || pose === "eatPlaque") || pose === "brush" || pose === "phone") {
        if (side < 0) return (pose === "eat" || pose === "eatMetal" || pose === "eatGlass" || pose === "eatPlaque") ? T2([cxh - (1.1 * T.a + 4 * u), S[1] + 0.4 * HH], [cxh - 0.4 * T.a, lap - 0.05 * HH])
          : pose === "phone" ? T2([cxh - (1.15 * T.a + 6 * u), S[1] + 0.36 * HH], [cxh + 0.1 * T.a, mid + 0.1 * HH]) : null; // phone: the free hand holds the waist (worried)
        const k = (pose === "eat" || pose === "eatMetal" || pose === "eatGlass" || pose === "eatPlaque") ? 0.5 + 0.5 * Math.cos(act * Math.PI * 2) : 1;  // eat: hand travels lap -> mouth
        const hand: P2 = pose === "phone" ? [300 + 0.92 * H.a, hc + 0.25 * H.b] : pose === "brush" ? [300 + 44 * u + 7 * u * a1, hc + 24 * u] : lerp2([cxh + 0.5 * T.a, mid], [cxh + 0.12 * T.a + (pose === "brush" ? 9 * u * a1 : 0), hc + 0.42 * H.b], k);
        return T2([cxh + (1.3 * T.a + 10 * u), S[1] + 0.22 * HH], hand);
      }
      if (pose === "clip" || pose === "offer") return side < 0 ? T2([cxh - (1.1 * T.a + 6 * u), S[1] + 0.35 * HH], [cxh - 0.2 * T.a, mid])
        : T2([cxh + (1.25 * T.a + 12 * u), S[1] + 0.2 * HH], pose === "offer" ? [cxh + 1.55 * T.a + 18 * u, S[1] + 0.32 * HH] : [cxh + 0.45 * T.a, mid + 0.05 * HH]);
      if (pose === "selfieOut") return side < 0 ? null : T2([cxh + (1.6 * T.a + 60 * u), S[1] + 0.55 * HH], [cxh + 1.6 * T.a + 520 * u, S[1] + 2.4 * HH]); // arm out of frame towards the lens: this picture is the selfie
      if (pose === "peace") return side < 0 ? null : T2([cxh + (1.35 * T.a + 16 * u), S[1] + 0.05 * HH], [cxh + 1.2 * T.a + 26 * u, chin - 0.55 * HH]); // V sign beside his face
      if (pose === "bunny") return side < 0 ? null : T2([cxh + (1.35 * T.a + 20 * u), S[1] - 0.1 * HH], [508, 272]); // bunny ears behind the neighbour's head (neighbour ~200 units to the right)
      if (pose === "hooray") return T2([cxh + side * (1.3 * T.a + 16 * u), S[1] - 0.12 * HH], [cxh + side * (1.0 * T.a + 22 * u), chin - 0.9 * HH]); // both hands up
      if (pose === "thumbsup") return side < 0 ? null : T2([cxh + (1.25 * T.a + 10 * u), S[1] + 0.3 * HH], [cxh + (1.2 * T.a + 14 * u), S[1] + 0.02 * HH]);
      if (pose === "selfiecam") return side < 0 ? null : T2([S[0] - 2 * u, S[1] + 2 * u], [S[0] - 4 * u, S[1] + 4 * u]); // arm tucked behind the torso (the selfie arm is drawn by the caller)
      if (pose === "selfie") return side < 0 ? null : T2([cxh + (1.75 * T.a + 26 * u), S[1] - 0.3 * HH], [cxh + 2.25 * T.a + 42 * u, chin - 0.95 * HH]); // phone held up at arm's length
      if (pose === "mic") return side < 0 ? null : T2([cxh + (1.3 * T.a + 12 * u), S[1] + 0.25 * HH], [cxh + 1.25 * T.a + 22 * u, S[1] + 0.1 * HH]);
      if (pose === "give") return T2([cxh + side * (1.15 * T.a + 6 * u), S[1] + 0.4 * HH], [cxh + side * 0.2 * T.a, mid - 0.04 * HH]); // both hands hold something in front of the chest
      if (pose === "raise") return side < 0 ? T2([cxh - (1.12 * T.a + 4 * u), S[1] + 0.48 * HH], [cxh - 1.08 * T.a, torsoBot - 0.04 * HH]) : T2([cxh + (1.35 * T.a + 18 * u), S[1] + 0.02 * HH], [cxh + 1.2 * T.a + 22 * u, chin - 0.5 * HH]); // one hand holds a small thing up beside the head
      if (pose === "torch") return side < 0 ? null : T2([cxh + (1.3 * T.a + 12 * u), S[1] + 0.32 * HH], [cxh + 1.35 * T.a + 30 * u, S[1] + 0.32 * HH]); // a flashlight held out at chest height
      if (pose === "megaphone") return side < 0 ? T2([cxh - (1.1 * T.a + 4 * u), S[1] + 0.35 * HH], [cxh - 0.1 * T.a, hc + 0.75 * H.b]) : T2([cxh + (1.3 * T.a + 10 * u), S[1] + 0.2 * HH], [300 + 0.55 * H.a, hc + 0.55 * H.b]);
      if (pose === "popcorn") return side < 0 ? T2([cxh - (1.1 * T.a + 4 * u), S[1] + 0.4 * HH], [cxh - 0.15 * T.a, lap - 0.1 * HH])
        : T2([cxh + (1.25 * T.a + 8 * u), S[1] + 0.25 * HH], lerp2([cxh + 0.1 * T.a, lap - 0.22 * HH], [cxh + 0.1 * T.a, hc + 0.45 * H.b], 0.5 - 0.5 * Math.cos(act * Math.PI * 2)));
      // ---- canoe-man props ----
      if (pose === "mug" || pose === "bottle") { // tea: left hand under the mug at the chest, right hand lifts it to the mouth and back (act = sip)
        if (side < 0) return T2([cxh - (1.1 * T.a + 4 * u), S[1] + 0.4 * HH], [cxh - 0.3 * T.a, mid + 0.04 * HH]);
        const k = 0.5 - 0.5 * Math.cos(act * Math.PI * 2);
        return T2([cxh + (1.3 * T.a + 10 * u), S[1] + 0.24 * HH], lerp2([cxh + 0.4 * T.a, mid - 0.02 * HH], [300 + 0.42 * H.a, hc + 0.58 * H.b], k));
      }
      if (pose === "tissue") { // crying: the right hand dabs the eye with a tissue, the left hand hugs the waist
        if (side < 0) return T2([cxh - (1.15 * T.a + 6 * u), S[1] + 0.36 * HH], [cxh + 0.1 * T.a, mid + 0.1 * HH]);
        return T2([cxh + (1.25 * T.a + 10 * u), S[1] + 0.2 * HH], [300 + 0.34 * H.a + 3 * u * Math.sin(act * Math.PI * 4), hc + 0.22 * H.b]);
      }
      if (pose === "ear") return side < 0 ? null : T2([cxh + (1.35 * T.a + 14 * u), S[1] + 0.05 * HH], [300 + 0.98 * H.a, hc + 0.05 * H.b]);
      if (pose === "cane") return side < 0 ? null : T2([cxh + (1.3 * T.a + 12 * u), S[1] + 0.36 * HH], [cxh + 1.45 * T.a + 20 * u, torsoBot + 0.02 * HH]);
      if (pose === "type") return T2([cxh + side * (1.15 * T.a + 6 * u), S[1] + 0.4 * HH], [cxh + side * 0.55 * T.a, mid + 0.2 * HH + 3 * u * Math.sin(act * Math.PI * 2 * 3 + side)]);
      if (pose === "remote") return side < 0 ? null : T2([cxh + (1.25 * T.a + 8 * u), S[1] + 0.32 * HH], [cxh + 1.0 * T.a + 12 * u, mid - 0.02 * HH]);
      if (pose === "paddle") { // kayak paddle seen from behind: both hands grip the shaft in front of him, shoulder-width apart
        const pa = 0.32 * Math.sin(act * Math.PI * 2), d = side * (1.2 * T.a + 12 * u), y0 = chin + 0.5 * HH;
        const hand: P2 = [cxh + d * Math.cos(pa), y0 - d * Math.sin(pa)];
        return T2([(S[0] + hand[0]) / 2 + side * 7 * u, (S[1] + hand[1]) / 2 + 6 * u], hand);
      }
      if (pose === "roller") return side < 0 ? null : T2([cxh + (1.4 * T.a + 18 * u), S[1] - 0.08 * HH], [cxh + 1.25 * T.a + 26 * u, S[1] - (0.3 + 0.25 * Math.sin(act * Math.PI * 2)) * HH]);
      if (pose === "brochure" || pose === "photo") return T2([cxh + side * (1.2 * T.a + 8 * u), S[1] + 0.3 * HH], [cxh + side * 0.62 * T.a, top + 0.12 * HH]);
      if (pose === "sign") return T2([cxh + side * (1.25 * T.a + 10 * u), S[1] + (0.32 - 0.25 * act) * HH], [cxh + side * 0.8 * T.a, top + (0.2 - 0.32 * act) * HH]);
      if (pose === "cheque") return T2([cxh + side * (1.25 * T.a + 10 * u), S[1] + 0.25 * HH], [cxh + side * 0.9 * T.a, top + 0.1 * HH]);
      if (pose === "camera") return T2([cxh + side * (1.35 * T.a + 10 * u), S[1] + 0.12 * HH], [cxh + side * 0.32 * T.a, hc + 0.2 * H.b]);
      if (pose === "relax") return T2([cxh + side * (1.5 * T.a + 22 * u), hc - 0.1 * H.b], [cxh + side * 0.55 * H.a, hc - 0.35 * H.b]);
      if (pose === "pockets") return T2([cxh + side * (1.25 * T.a + 10 * u), S[1] + 0.35 * HH], [cxh + side * (1.3 * T.a + 16 * u), torsoBot - 0.02 * HH]);
      if (pose === "point") return side < 0 ? null : T2([cxh + (1.3 * T.a + 16 * u), S[1] - 0.05 * HH], [cxh + 1.5 * T.a + 40 * u, S[1] - 0.12 * HH]);
      if (pose === "tray") return T2([cxh + side * (1.15 * T.a + 6 * u), S[1] + 0.38 * HH], [cxh + side * 0.62 * T.a, mid + 0.06 * HH]);
      // hold (facing us): both hands forward on the gun's spade grips / the steering wheel, in front of the chest
      if (pose === "hold") return [S, [tcx + side * (1.15 * T.a + 6 * u), S[1] + 0.34 * HH], [tcx + side * 0.48 * T.a, chin + 0.5 * HH]];
      // flail: both arms thrown up (bounced off his feet)
      if (pose === "flail") return [S, [tcx + side * (1.25 * T.a + 14 * u), S[1] - 0.2 * HH], [tcx + side * (1.45 * T.a + 22 * u), S[1] - 0.62 * HH]];
      return null;
    };
    for (const side of [-1, 1]) {
      const tg = target(side); if (!tg) continue;
      const ai = side < 0 ? 0 : 1, cur = arms[ai]; if (!cur) continue;
      arms[ai] = { pts: [L(cur.pts[0], tg[0], poseK), L(cur.pts[1], tg[1], poseK), L(cur.pts[2], tg[2], poseK)], front: poseK > 0.5 && (!back || (pose === "grip" && side === 1)) && pose !== "pockets" };
    }
  }
  const drawArm = (a: Arm) => { p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol); p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u); };
  // behind the body: rifle, sword, arms
  if (rifle) {
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0: P2 = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  if (pose === "paddle" && poseK > 0.5) { // shaft + blades (behind the torso: the shaft is in front of him, we see him from behind)
    const pa = 0.32 * Math.sin(act * Math.PI * 2), c = Math.cos(pa), s = Math.sin(pa), y0 = chin + 0.5 * HH;
    const room = Math.min(tcx, 600 - tcx) - 10 - 13 * u * Math.abs(s), Lh = Math.min(1.75 * T.a + 22 * u, room / Math.max(0.5, c) - 48 * u); // keep both blades inside the 600-wide card
    const Pp = (d: number): P2 => [tcx + d * c, y0 - d * s];
    p.band([Pp(-Lh), Pp(Lh)], "#2a2c33", 3.6 * u, 1.2 * u, "round");
    for (const sd of [-1, 1]) {
      const b0 = sd * (Lh - 4 * u), b1 = sd * (Lh + 48 * u), w = 13 * u, n: P2 = [s * w, c * w];
      const A0 = Pp(b0), A1 = Pp(b1);
      p.poly([[A0[0] - n[0] * 0.6, A0[1] - n[1] * 0.6], [A1[0] - n[0], A1[1] - n[1]], [A1[0] + n[0], A1[1] + n[1]], [A0[0] + n[0] * 0.6, A0[1] + n[1] * 0.6]], "#d8c48a", 2 * u);
    }
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso / dress: shaded fill -> clothing clipped to it -> thick-thin ink ring
  if (dress) {
    const D: Blob = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress!, mul(o.dress!, SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
    const Sw: Blob = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.inkRing(sp, ow * 0.9, thick);
  } else {
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      const top = o.top, dk = shade(o.jacket, 0.62), torsoH = torsoBot - chin;
      if (o.suspenders && !back) for (const s of [-1, 1]) { p.band([[tcx + s * 0.45 * T.a, chin - 0.1 * HH], [tcx + s * 0.4 * T.a, torsoBot + 0.1 * HH]], o.suspenders, 0.1 * T.a, 1.4 * u); p.poly([[tcx + s * 0.4 * T.a - 3.5 * u, torsoBot - 0.22 * torsoH], [tcx + s * 0.4 * T.a + 3.5 * u, torsoBot - 0.22 * torsoH], [tcx + s * 0.4 * T.a + 3.5 * u, torsoBot - 0.16 * torsoH], [tcx + s * 0.4 * T.a - 3.5 * u, torsoBot - 0.16 * torsoH]], "#e8c45a", 1.2 * u); }
      if (top === "flannel") { // plaid: wide dark bands + thin light lines, both ways
        for (let i = -4; i <= 4; i++) { const x = tcx + i * 0.32 * T.a; p.band([[x, chin - 0.2 * HH], [x, torsoBot + 0.2 * HH]], o.plaid ?? dk, 0.09 * T.a, 0); p.band([[x + 0.13 * T.a, chin - 0.2 * HH], [x + 0.13 * T.a, torsoBot + 0.2 * HH]], "rgba(255,240,220,0.35)", 0.025 * T.a, 0); }
        for (let i = 0; i < 9; i++) { const y = chin - 0.1 * HH + i * 0.14 * torsoH * 1.1; p.band([[tcx - 1.5 * T.a, y], [tcx + 1.5 * T.a, y]], o.plaid ?? dk, 0.045 * HH, 0); }
      }
      if (top === "cardigan" && !back) { p.poly([[tcx - 0.3 * T.a, chin - 0.1 * HH], [tcx + 0.3 * T.a, chin - 0.1 * HH], [tcx + 0.22 * T.a, torsoBot + 0.1 * HH], [tcx - 0.22 * T.a, torsoBot + 0.1 * HH]], o.shirt ?? "#f2ece0", 0); for (const s of [-1, 1]) p.stroke([[tcx + s * 0.3 * T.a, chin - 0.05 * HH], [tcx + s * 0.22 * T.a, torsoBot]], 1.8 * u); }
      if ((top === "zip" || top === "hoodie" || top === "uniform") && !back) { p.stroke([[tcx + 1 * u * facing, chin + 0.02 * HH], [tcx + 1 * u * facing, torsoBot]], 1.6 * u, dk); for (let y = chin + 0.05 * HH; y < torsoBot; y += 3.2 * u) p.stroke([[tcx + 1 * u * facing - 1.8 * u, y], [tcx + 1 * u * facing + 1.8 * u, y]], 0.9 * u, shade(o.jacket, 0.45)); p.ell(tcx + 1 * u * facing, chin + 0.12 * HH, 2 * u, 3.2 * u, "#c9ccd2", 1 * u); }
      if (top === "hoodie" && !back) { p.poly([[tcx - 0.62 * T.a, torsoBot - 0.36 * torsoH], [tcx + 0.62 * T.a, torsoBot - 0.36 * torsoH], [tcx + 0.72 * T.a, torsoBot - 0.08 * torsoH], [tcx - 0.72 * T.a, torsoBot - 0.08 * torsoH]], shade(o.jacket, 0.88), 1.6 * u); for (const s of [-1, 1]) { p.stroke([[tcx + s * 0.18 * T.a, chin + 0.02 * HH], [tcx + s * 0.2 * T.a, chin + 0.3 * HH]], 1.6 * u, "#f2f0e8"); p.dot(tcx + s * 0.2 * T.a, chin + 0.31 * HH, 1.8 * u, "#f2f0e8"); } }
      if ((o.pockets || top === "uniform" || top === "flannel") && !back) for (const s of [-1, 1]) { const px = tcx + s * 0.48 * T.a, py = chin + 0.3 * HH; p.poly([[px - 0.2 * T.a, py], [px + 0.2 * T.a, py], [px + 0.2 * T.a, py + 0.2 * HH], [px - 0.2 * T.a, py + 0.2 * HH]], null, 1.3 * u); p.poly([[px - 0.21 * T.a, py - 0.02 * HH], [px + 0.21 * T.a, py - 0.02 * HH], [px + 0.18 * T.a, py + 0.06 * HH], [px - 0.18 * T.a, py + 0.06 * HH]], shade(o.jacket, 0.85), 1.3 * u); }
      if (top === "uniform" && !back) { const bx = tcx - 0.48 * T.a, by = chin + 0.18 * HH; p.poly([[bx, by - 7 * u], [bx + 6 * u, by - 3 * u], [bx + 5 * u, by + 5 * u], [bx, by + 8 * u], [bx - 5 * u, by + 5 * u], [bx - 6 * u, by - 3 * u]], "#e2b44f", 1.3 * u); }
      for (let i = 0; i < (back || top === "zip" || top === "hoodie" || top === "uniform" || top === "cardigan" ? 0 : 4); i++) {
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK); p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
    });
    if (o.vest) p.clip(tp, () => {
      for (const sd of [-1, 1]) p.poly([[tcx + sd * 0.18 * T.a, chin - 0.1 * HH], [tcx + sd * 1.2 * T.a, chin - 0.1 * HH], [tcx + sd * 1.2 * T.a, torsoBot + 0.1 * HH], [tcx + sd * 0.3 * T.a, torsoBot + 0.1 * HH]], o.vest!, 0);
      for (const yy of [chin + 0.55 * HH, chin + 0.8 * HH]) p.band([[tcx - 1.3 * T.a, yy], [tcx + 1.3 * T.a, yy]], "#d9dde0", 0.06 * HH, 0);
    });
    if (o.tie && !back) p.poly([[tcx - 4 * u, chin + 0.05 * HH], [tcx + 4 * u, chin + 0.05 * HH], [tcx + 6 * u, chin + 0.55 * HH], [tcx, chin + 0.65 * HH], [tcx - 6 * u, chin + 0.55 * HH]], o.tie, 1.4 * u);
    if (o.medals && !back) for (let k = 0; k < o.medals; k++) { // WWI service medals on the chest (veterans)
      const mx = tcx - 0.42 * T.a + k * 9 * u, my = chin + 0.18 * HH, rib = ["#c0353a", "#3b6fb6", "#e8c45a"][k % 3];
      p.poly([[mx - 3.2 * u, my - 6 * u], [mx + 3.2 * u, my - 6 * u], [mx + 3.2 * u, my + 2 * u], [mx - 3.2 * u, my + 2 * u]], rib, 1.2 * u);
      p.ell(mx, my + 6 * u, 3.6 * u, 3.6 * u, k % 2 ? "#c9ccd2" : "#e2b44f", 1.3 * u);
    }
    if (o.sash) { const s = facing || 1; p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u); }
    p.inkRing(tp, ow, thick);
    if (!back && o.top) { // a collar at the neck (shirt points for flannel/uniform/cardigan, a stand-up zip collar, a hood bunched behind the neck)
      const nc = chin + 0.02 * HH, cw = 0.42 * T.a;
      if (o.top === "hoodie") { p.poly([[tcx - 0.85 * T.a, nc + 0.04 * HH], [tcx - 0.5 * T.a, nc - 0.08 * HH], [tcx + 0.5 * T.a, nc - 0.08 * HH], [tcx + 0.85 * T.a, nc + 0.04 * HH], [tcx + 0.4 * T.a, nc + 0.12 * HH], [tcx - 0.4 * T.a, nc + 0.12 * HH]], shade(o.jacket, 0.82), 2.2 * u); }
      else if (o.top === "zip") { for (const s of [-1, 1]) p.poly([[tcx, nc + 0.02 * HH], [tcx + s * cw, nc - 0.05 * HH], [tcx + s * cw * 1.1, nc + 0.08 * HH], [tcx + s * 0.1 * T.a, nc + 0.12 * HH]], shade(o.jacket, 0.9), 1.8 * u); }
      else { const col = o.top === "flannel" || o.top === "uniform" ? shade(o.jacket, 1.12) : o.shirt ?? "#f2ece0"; for (const s of [-1, 1]) p.poly([[tcx, nc + 0.1 * HH], [tcx + s * cw, nc - 0.03 * HH], [tcx + s * cw * 0.7, nc + 0.14 * HH]], col, 1.8 * u); }
    }
  }
  if (!back && o.whistle && !dress) { const wx = tcx + 1 * u * facing, wy = chin + 0.42 * HH; p.stroke([[tcx - 0.35 * T.a, chin + 0.02 * HH], [wx, wy - 4 * u], [tcx + 0.35 * T.a, chin + 0.02 * HH]], 1.6 * u, "#c8281e"); rect2(p, wx - 6 * u, wy - 4 * u, wx + 6 * u, wy + 4 * u, "#d8dce2", 1.5 * u); p.ell(wx + 6 * u, wy, 3 * u, 3 * u, "#d8dce2", 1.5 * u); }
  if (!back && o.bowtie && !dress) { const bx = tcx + 1 * u * facing, by = chin + 0.06 * HH;
    for (const s of [-1, 1]) { const wing: P2[] = [[bx, by], [bx + s * 16 * u, by - 8 * u], [bx + s * 17 * u, by + 9 * u]]; p.poly(wing, o.bowtie, 2 * u); for (const [dx, dy] of [[9, -2], [13, 4], [7, 4]]) p.dot(bx + s * dx * u, by + dy * u, 1.8 * u, "#ffffff"); }
    p.ell(bx, by + 0.5 * u, 4 * u, 4.5 * u, shade(o.bowtie, 0.8), 1.8 * u); }
  // in front of the body: hands holding props
  for (const a of arms) if (a.front) {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (prop === "icecream") {
      p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u);
      p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop)) {
      const ang = rad(-70 + 105 * clamp(prop[1], 0, 1));
      const Rh = (pts: P2[]) => rotPts(pts, ang, hx, hy);
      p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
      p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    }
  }
  const FACEPROP = pose === "selfiecam" || pose === "phone" || pose === "brush" || (pose === "eat" || pose === "eatMetal" || pose === "eatGlass" || pose === "eatPlaque") || pose === "camera" || pose === "popcorn" || pose === "mug" || pose === "bottle" || pose === "tissue" || pose === "ear";
  if (pose && poseK > 0.5 && (!back || pose === "roller") && !FACEPROP) frontProp(p, pose, arms, u, HH, tcx, T.a, chin, torsoBot, hc, H, act, light);
  if (prop === "shako") { // carried by the left hand
    const [hx, hy] = arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, 5.5 * u);
  }
  // ---- head: rotates with the body, plus its own tilt about the chin ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  const hdx = (ph.hdx ?? 0) * u, hdy = (ph.hdy ?? 0) * u;
  p.rot = Ah || hdx || hdy ? [rad(Ah), 300, chin, cpx - 300 + hdx, cpy - chin + hdy] : null;
  const Hs: Blob = { ...H, a: H.a * (o.headW ?? 1), b: H.b * (o.headH ?? 1), egg: H.egg + (o.headEgg ?? 0) };
  hatBehind(p, o, Hs, 300, hc, light, thick, ow, false);
  const hp = blobPts(300, hc, Hs);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  if (back) { // back of the head: short hair from the crown down to the nape, ears as two small bumps
    p.clip(hp, () => p.poly([[300 - H.a - 4, hc - H.b], [300 + H.a + 4, hc - H.b], [300 + H.a + 4, hc + 0.5 * H.b], [300 + 0.45 * H.a, hc + 0.66 * H.b], [300, hc + 0.74 * H.b], [300 - 0.45 * H.a, hc + 0.66 * H.b], [300 - H.a - 4, hc + 0.5 * H.b]], o.hair ?? "#5a3b22", 0));
    p.inkRing(hp, ow, thick);
    for (const sd of [-1, 1]) p.ell(300 + sd * (H.a + 2 * u), hc + 0.1 * H.b, 5 * u, 8 * u, skin, ow * 0.6);
  }
  hatOn(p, o, hp, Hs, 300, hc, light, seed, back ? -(facing || 1) : facing, false);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bun" && o.hat !== "bonnet" && o.hat !== "cap" && o.hat !== "straw" && o.hat !== "slouch";
  if (!back && o.beard) beardFront(p, 300 + 5 * u * facing, hc, Hs, u, o.beard, o.beardK ?? 0.4, ow, light);
  if (!back) faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout", o, opts.talk ?? 0, opts.sweat ?? 0);
  if (!back && o.glasses) glassesFront(p, 300, hc, u, facing);
  p.rot = null;
  if (pose && poseK > 0.5 && !back && FACEPROP) {
    // the arm reaching to the face is redrawn over the head so the hand (and the prop) sit in front of it
    p.rot = A ? [rad(A), 300, hipY] : null;
    for (const a of arms) if (a.front && a.pts[2][1] < chin + 0.2 * HH) drawArm(a);
    frontProp(p, pose, arms, u, HH, tcx, T.a, chin, torsoBot, hc, H, act, light);
    p.rot = null;
  }
};

/** grey/white beard: a soft shaggy lower-face shape from ear to ear, longer with k (grows over the years) */
const beardFront = (p: Pen, cx: number, hc: number, H: Blob, u: number, col: string, k: number, ow: number, light: number) => {
  const pts: P2[] = [];
  const top = hc + 0.44 * H.b, bot = hc + H.b * (0.98 + 0.7 * k);
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, a = Math.PI * t, x = cx - Math.cos(a) * H.a * 0.98, j = 1 + 0.05 * Math.sin(i * 2.7);
    pts.push([x, top + (bot - top) * Math.pow(Math.sin(a), 0.7) * j]);
  }
  pts.push([cx + H.a * 0.97, top - 0.22 * H.b], [cx + 0.45 * H.a, top + 0.02 * H.b], [cx - 0.45 * H.a, top + 0.02 * H.b], [cx - H.a * 0.97, top - 0.22 * H.b]);
  p.shadedFill(pts, col, mul(col, SH_FELT), light, H.a, 0.35);
  p.poly(pts, null, ow * 0.7);
  for (let i = -2; i <= 2; i++) p.stroke([[cx + i * 12 * u, top + (bot - top) * 0.55], [cx + i * 13 * u, top + (bot - top) * 0.85]], 1.1 * u, mul(col, [0.75, 0.75, 0.8]));
};
const glassesFront = (p: Pen, cx: number, hc: number, u: number, facing: number) => {
  const fx = cx + 7 * u * facing;
  for (const sd of [-1, 1]) p.ell(fx + sd * 13 * u, hc, 11.5 * u, 10 * u, "rgba(220,235,255,0.18)", 2.6 * u);
  p.stroke([[fx - 2 * u, hc - 2 * u], [fx + 2 * u, hc - 2 * u]], 2.2 * u);
};
/** a held prop drawn at the hands (front view) */
const frontProp = (p: Pen, pose: string, arms: { pts: [P2, P2, P2] }[], u: number, HH: number, tcx: number, Ta: number, chin: number, torsoBot: number, hc: number, H: Blob, act: number, light: number) => {
  const L = arms[0]?.pts[2], R = arms[1]?.pts[2];
  const rect = (x0: number, y0: number, x1: number, y1: number, fill: string, ol = 2.2 * u) => p.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], fill, ol);
  if (pose === "paper" && L && R) {
    const y0 = Math.min(L[1], R[1]) - 0.06 * HH, y1 = y0 + 0.62 * HH, x0 = L[0] - 10 * u, x1 = R[0] + 10 * u, xm = (x0 + x1) / 2;
    rect(x0, y0, x1, y1, "#f3efe4");
    p.stroke([[xm, y0], [xm, y1]], 1.2 * u, "#b9b2a2");
    for (const [xa, xb] of [[x0 + 5 * u, xm - 4 * u], [xm + 4 * u, x1 - 5 * u]]) {
      p.band([[xa, y0 + 0.07 * HH], [xb, y0 + 0.07 * HH]], "#3a3540", 0.05 * HH, 0);
      for (let k = 0; k < 5; k++) p.stroke([[xa, y0 + (0.18 + k * 0.08) * HH], [xb - (k % 2) * 6 * u, y0 + (0.18 + k * 0.08) * HH]], 1.3 * u, "#8f8a80");
    }
    p.dot(L[0], L[1], 5.5 * u); p.dot(R[0], R[1], 5.5 * u);
  } else if (pose === "diary" && L && R) {
    const bx = tcx - 0.55 * Ta, by = torsoBot - 0.28 * HH;
    p.poly([[bx - 30 * u, by], [bx + 30 * u, by - 2 * u], [bx + 34 * u, by + 0.2 * HH], [bx - 32 * u, by + 0.22 * HH]], "#7b3a2e", 2 * u);
    p.poly([[bx - 26 * u, by + 2 * u], [bx + 26 * u, by], [bx + 29 * u, by + 0.18 * HH], [bx - 28 * u, by + 0.2 * HH]], "#f6f1e3", 1.4 * u);
    for (let k = 0; k < 4; k++) p.stroke([[bx - 20 * u, by + (0.05 + k * 0.035) * HH], [bx + (6 + 10 * ((k + Math.floor(act * 8)) % 3)) * u, by + (0.05 + k * 0.035) * HH]], 1 * u, "#6a6f8a");
    p.stroke([[R[0], R[1]], [R[0] - 8 * u, R[1] + 16 * u]], 2.6 * u, "#2a4f9a");
    p.dot(R[0], R[1], 5.5 * u); p.dot(L[0], L[1], 5.5 * u);
  } else if (pose === "eatMetal" && R) { // a jagged chunk of aluminium with two rivets
    p.poly([[R[0] - 16 * u, R[1] - 12 * u], [R[0] + 6 * u, R[1] - 15 * u], [R[0] + 17 * u, R[1] - 6 * u], [R[0] + 13 * u, R[1] + 5 * u], [R[0] - 4 * u, R[1] + 2 * u], [R[0] - 14 * u, R[1] + 6 * u]], "#b9c0c8", 2 * u);
    p.stroke([[R[0] - 10 * u, R[1] - 9 * u], [R[0] + 8 * u, R[1] - 11 * u]], 2 * u, "#eef2f6");
    p.dot(R[0] - 6 * u, R[1] - 4 * u, 1.8 * u, "#6a7078"); p.dot(R[0] + 7 * u, R[1] - 6 * u, 1.8 * u, "#6a7078");
    p.dot(R[0], R[1] + 2 * u, 5.5 * u);
  } else if (pose === "eatGlass" && R) { // a drinking glass, bitten at the rim
    p.poly([[R[0] - 11 * u, R[1] - 24 * u], [R[0] - 2 * u, R[1] - 20 * u], [R[0] + 4 * u, R[1] - 25 * u], [R[0] + 11 * u, R[1] - 24 * u], [R[0] + 9 * u, R[1] + 6 * u], [R[0] - 9 * u, R[1] + 6 * u]], "#8cc8e6", 2 * u);
    p.stroke([[R[0] + 6 * u, R[1] - 18 * u], [R[0] + 5 * u, R[1] + 1 * u]], 2.4 * u, "#ffffff");
    p.dot(R[0], R[1] + 2 * u, 5.5 * u);
  } else if (pose === "eatPlaque" && R) { // the brass plaque, a bite out of its corner
    p.poly([[R[0] - 30 * u, R[1] - 22 * u], [R[0] + 14 * u, R[1] - 22 * u], [R[0] + 16 * u, R[1] - 14 * u], [R[0] + 24 * u, R[1] - 12 * u], [R[0] + 26 * u, R[1] + 8 * u], [R[0] - 30 * u, R[1] + 8 * u]], "#5a3a22", 2 * u);
    p.poly([[R[0] - 24 * u, R[1] - 16 * u], [R[0] + 10 * u, R[1] - 16 * u], [R[0] + 12 * u, R[1] - 9 * u], [R[0] + 19 * u, R[1] - 7 * u], [R[0] + 20 * u, R[1] + 3 * u], [R[0] - 24 * u, R[1] + 3 * u]], "#d9b45a", 1.4 * u);
    p.dot(R[0], R[1] + 2 * u, 5.5 * u);
  } else if (pose === "eat" && R) {
    p.poly([[R[0] - 14 * u, R[1] - 9 * u], [R[0] + 14 * u, R[1] - 9 * u], [R[0] + 12 * u, R[1] + 3 * u], [R[0] - 12 * u, R[1] + 3 * u]], "#e8c27a", 2 * u);
    p.band([[R[0] - 13 * u, R[1] - 3 * u], [R[0] + 13 * u, R[1] - 3 * u]], "#6cab4f", 3 * u, 0);
    p.dot(R[0], R[1] + 2 * u, 5.5 * u);
  } else if (pose === "brush" && R) {
    // a real toothbrush held sideways: handle from the fist out to the right, neck into the mouth, white bristles on the head
    const hx = R[0] - 40 * u, hy = R[1] - 4 * u, ex = R[0] + 24 * u, ey = R[1] + 5 * u;
    p.stroke([[hx + 8 * u, hy], [ex, ey]], 7 * u, INK);
    p.stroke([[hx + 8 * u, hy], [ex, ey]], 4.2 * u, "#4aa3e8");
    p.stroke([[R[0] + 8 * u, R[1] + 2.2 * u], [ex - 2 * u, ey - 0.6 * u]], 1.4 * u, "#bfe3ff");
    p.poly([[hx - 9 * u, hy - 4 * u], [hx + 9 * u, hy - 4 * u], [hx + 9 * u, hy + 3.5 * u], [hx - 9 * u, hy + 3.5 * u]], "#4aa3e8", 1.8 * u);
    p.poly([[hx - 8 * u, hy - 11 * u], [hx + 8 * u, hy - 11 * u], [hx + 8 * u, hy - 4 * u], [hx - 8 * u, hy - 4 * u]], "#ffffff", 1.6 * u);
    for (let k = -1; k <= 1; k++) p.stroke([[hx + k * 4.5 * u, hy - 10 * u], [hx + k * 4.5 * u, hy - 5 * u]], 0.9 * u, "#9fb4c8");
    for (const [fx, fy, fr] of [[-12, -8, 4.5], [11, -10, 3.5], [-4, 6, 3], [14, 3, 2.5]] as const) p.ell(hx + fx * u, hy + fy * u, fr * u, fr * u * 0.85, "#ffffff", 1.1 * u); // foam
    p.dot(R[0], R[1], 6 * u);
  } else if (pose === "phone" && R) {
    p.poly([[R[0] - 5 * u, R[1] - 22 * u], [R[0] + 6 * u, R[1] - 22 * u], [R[0] + 7 * u, R[1] + 20 * u], [R[0] - 4 * u, R[1] + 20 * u]], "#2f3340", 2 * u);
    p.dot(R[0] + u, R[1], 5.5 * u);
  } else if ((pose === "clip" || pose === "offer") && L && R) {
    rect(L[0] - 16 * u, L[1] - 0.22 * HH, L[0] + 20 * u, L[1] + 0.12 * HH, "#b88a52");
    rect(L[0] - 12 * u, L[1] - 0.19 * HH, L[0] + 16 * u, L[1] + 0.09 * HH, "#fbf8f0", 1.2 * u);
    for (let k = 0; k < 4; k++) p.stroke([[L[0] - 8 * u, L[1] - (0.13 - k * 0.05) * HH], [L[0] + 12 * u, L[1] - (0.13 - k * 0.05) * HH]], 1 * u, "#8f8a80");
    p.dot(L[0], L[1], 5.5 * u);
    if (pose === "offer") { p.stroke([[R[0] - 2 * u, R[1] + 4 * u], [R[0] + 16 * u, R[1] - 12 * u]], 2.8 * u, "#20242e"); }
    p.dot(R[0], R[1], 5.5 * u);
  } else if (pose === "thumbsup" && R) {
    p.stroke([[R[0] - 2 * u, R[1] - 6 * u], [R[0] - 2 * u, R[1] - 32 * u]], 9 * u, INK); p.stroke([[R[0] - 2 * u, R[1] - 6 * u], [R[0] - 2 * u, R[1] - 31 * u]], 5.5 * u, "#f3d2b3"); p.ell(R[0], R[1], 14 * u, 12 * u, "#f3d2b3", 2.4 * u);
  } else if ((pose === "peace" || pose === "bunny") && R) { // two fingers up in a V, from the hand dot
    for (const a of [-0.32, 0.32]) { const e: [number, number] = [R[0] + Math.sin(a) * 36 * u, R[1] - Math.cos(a) * 36 * u]; p.stroke([[R[0], R[1]], e], 8 * u, INK); p.stroke([[R[0], R[1]], e], 5 * u, "#f3d2b3"); }
    p.dot(R[0], R[1], 6.5 * u);
  } else if (pose === "selfie" && R) { // phone, back towards us (camera lens), held upright in the raised hand
    const pw = 27 * u, ph = 48 * u, x0 = R[0] - pw / 2 - 2 * u, y0 = R[1] - ph + 8 * u;
    p.g.save(); p.g.translate(R[0], R[1]); p.g.rotate(-0.12); p.g.translate(-R[0], -R[1]);
    p.g.fillStyle = INK; p.g.beginPath(); p.g.roundRect(x0 - 2.2 * u, y0 - 2.2 * u, pw + 4.4 * u, ph + 4.4 * u, 6 * u); p.g.fill();
    p.g.fillStyle = "#2e3442"; p.g.beginPath(); p.g.roundRect(x0, y0, pw, ph, 4.5 * u); p.g.fill();
    p.g.fillStyle = "#4a5266"; p.g.beginPath(); p.g.roundRect(x0 + 2.5 * u, y0 + 2.5 * u, 9 * u, 12 * u, 3 * u); p.g.fill();
    p.g.fillStyle = "#11141b"; p.g.beginPath(); p.g.arc(x0 + 7 * u, y0 + 6 * u, 2.4 * u, 0, Math.PI * 2); p.g.arc(x0 + 7 * u, y0 + 11.5 * u, 2.4 * u, 0, Math.PI * 2); p.g.fill();
    p.g.fillStyle = "#f2f0e6"; p.g.beginPath(); p.g.arc(x0 + 16 * u, y0 + 6 * u, 1.6 * u, 0, Math.PI * 2); p.g.fill();
    p.g.restore();
    p.dot(R[0], R[1], 5.5 * u);
  } else if (pose === "torch" && R) { // a black flashlight with a lit lens and a soft beam going out to the side
    const g = p.g, bx = R[0] + 4 * u, by = R[1] - 2 * u;
    const gr = g.createRadialGradient(bx + 30 * u, by, 2 * u, bx + 90 * u, by + 10 * u, 110 * u); gr.addColorStop(0, "rgba(255,246,210,0.75)"); gr.addColorStop(1, "rgba(255,246,210,0)");
    g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = gr; g.beginPath(); g.moveTo(bx + 26 * u, by - 6 * u); g.lineTo(bx + 190 * u, by - 46 * u); g.lineTo(bx + 190 * u, by + 66 * u); g.lineTo(bx + 26 * u, by + 6 * u); g.closePath(); g.fill(); g.restore();
    rect(bx - 6 * u, by - 5 * u, bx + 20 * u, by + 5 * u, "#2a2c30", 1.6 * u); rect(bx + 18 * u, by - 7.5 * u, bx + 27 * u, by + 7.5 * u, "#3a3d44", 1.6 * u);
    p.ell(bx + 27 * u, by, 2.5 * u, 6.5 * u, "#fff6c8", 1 * u);
    p.dot(R[0], R[1], 5.5 * u);
  } else if (pose === "megaphone" && R) { // a red-and-white megaphone held at the mouth, the bell pointing out to the side
    const mx = R[0] + 6 * u, my = R[1] - 2 * u;
    p.poly([[mx - 4 * u, my - 7 * u], [mx + 40 * u, my - 22 * u], [mx + 40 * u, my + 22 * u], [mx - 4 * u, my + 7 * u]], "#e8e4dc", 2 * u);
    p.band([[mx + 30 * u, my - 19 * u], [mx + 30 * u, my + 19 * u]], "#c8281e", 7 * u, 0);
    p.ell(mx + 40 * u, my, 5 * u, 22 * u, "#c8c4bc", 2 * u);
    rect(mx + 4 * u, my + 6 * u, mx + 10 * u, my + 20 * u, "#2a2c30", 1.2 * u);
    p.dot(R[0], R[1], 5.5 * u);
  } else if (pose === "mic" && R) {
    p.stroke([[R[0], R[1]], [R[0] + 4 * u, R[1] - 18 * u]], 4 * u, "#2b2d33");
    p.ell(R[0] + 5 * u, R[1] - 24 * u, 8 * u, 8 * u, "#4a4d55", 2 * u);
    rect(R[0] - 6 * u, R[1] - 12 * u, R[0] + 10 * u, R[1] - 3 * u, "#c0353a", 1.2 * u);
    p.dot(R[0], R[1], 5.5 * u);
  } else if (pose === "popcorn" && L && R) {
    const bx = L[0] + 6 * u, by = L[1] - 0.1 * HH;
    p.poly([[bx - 22 * u, by - 0.12 * HH], [bx + 22 * u, by - 0.12 * HH], [bx + 16 * u, by + 0.16 * HH], [bx - 16 * u, by + 0.16 * HH]], "#ffffff", 2 * u);
    for (let k = -1; k <= 1; k++) p.band([[bx + k * 12 * u, by - 0.12 * HH], [bx + k * 9 * u, by + 0.16 * HH]], "#d6453c", 5 * u, 0);
    for (let k = 0; k < 7; k++) p.ell(bx - 18 * u + k * 6 * u, by - 0.13 * HH - (k % 2) * 4 * u, 5 * u, 4.5 * u, "#fff3c4", 1.2 * u);
    p.dot(L[0], L[1], 5.5 * u); p.dot(R[0], R[1], 5.5 * u);
  } else if (pose === "cheque" && L && R) {
    rect(L[0] - 8 * u, L[1] - 0.16 * HH, R[0] + 8 * u, L[1] + 0.16 * HH, "#e6f2df");
    p.dot(L[0], L[1], 5.5 * u); p.dot(R[0], R[1], 5.5 * u);
  } else if (pose === "camera" && L && R) {
    const cx = (L[0] + R[0]) / 2, cy = (L[1] + R[1]) / 2;
    rect(cx - 26 * u, cy - 15 * u, cx + 26 * u, cy + 15 * u, "#2b2d33");
    p.ell(cx, cy, 11 * u, 11 * u, "#5b6f8a", 2 * u); p.ell(cx, cy, 5 * u, 5 * u, "#16171b", 0);
    rect(cx - 22 * u, cy - 22 * u, cx - 8 * u, cy - 15 * u, "#c9ccd2", 1.2 * u);
    p.dot(L[0], L[1], 5.5 * u); p.dot(R[0], R[1], 5.5 * u);
  } else if (pose === "tray" && L && R) {
    const y = Math.min(L[1], R[1]) - 3 * u;
    p.poly([[L[0] - 10 * u, y], [R[0] + 10 * u, y], [R[0] + 6 * u, y + 7 * u], [L[0] - 6 * u, y + 7 * u]], "#9aa3ad", 2 * u);
    p.poly([[tcx - 22 * u, y - 2 * u], [tcx - 2 * u, y - 2 * u], [tcx - 4 * u, y - 14 * u], [tcx - 20 * u, y - 14 * u]], "#e8c27a", 1.6 * u); // sandwich
    p.band([[tcx - 21 * u, y - 7 * u], [tcx - 3 * u, y - 7 * u]], "#6cab4f", 2.5 * u, 0);
    p.poly([[tcx + 8 * u, y - 2 * u], [tcx + 22 * u, y - 2 * u], [tcx + 24 * u, y - 22 * u], [tcx + 6 * u, y - 22 * u]], "#f4f1ea", 1.6 * u); // cup
    p.dot(L[0], L[1], 5.5 * u); p.dot(R[0], R[1], 5.5 * u);
  } else if (pose === "sign" && L && R) {
    // a cardboard sign, hand-lettered: SIR ALFRED
    const x0 = L[0] - 34 * u, x1 = R[0] + 34 * u, yc = (L[1] + R[1]) / 2, hh = 0.3 * HH;
    p.poly([[x0, yc - hh], [x1, yc - hh - 2 * u], [x1 + 2 * u, yc + hh], [x0 - u, yc + hh + u]], "#c9a26b", 2.4 * u);
    const g = p.g; g.save(); g.fillStyle = "#1f2433"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `900 ${Math.round(0.2 * HH)}px "Inter", "Helvetica Neue", Arial, sans-serif`;
    g.translate((x0 + x1) / 2, yc); g.rotate(-0.03); g.fillText("SIR ALFRED", 0, 0); g.restore();
    p.dot(L[0], L[1], 5.5 * u); p.dot(R[0], R[1], 5.5 * u);
  } else if (pose === "mug" && L && R) {
    const k = 0.5 - 0.5 * Math.cos(act * Math.PI * 2), mx = R[0] - 4 * u, my = R[1] - 2 * u;
    if (k < 0.5) p.dot(L[0], L[1], 5.5 * u);
    p.poly([[mx - 13 * u, my - 15 * u], [mx + 11 * u, my - 15 * u], [mx + 10 * u, my + 13 * u], [mx - 12 * u, my + 13 * u]], "#e9e3d3", 2.2 * u);
    p.band([[mx - 12 * u, my - 2 * u], [mx + 10 * u, my - 2 * u]], "#c0453a", 4 * u, 0);
    p.arc(mx + 13 * u, my - 1 * u, 6 * u, 7 * u, -80, 80, 2.4 * u);
    if (k < 0.3) for (const dx of [-5, 4]) p.stroke([[mx + dx * u, my - 19 * u], [mx + (dx + 3) * u, my - 27 * u], [mx + (dx - 1) * u, my - 35 * u]], 1.6 * u, "rgba(255,255,255,0.7)");
    p.dot(R[0], R[1], 5.5 * u);
  } else if (pose === "bottle" && L && R) { // a brown beer bottle, lifted to the mouth and back
    const k = 0.5 - 0.5 * Math.cos(act * Math.PI * 2), mx = R[0] - 2 * u, my = R[1] - 4 * u;
    if (k < 0.5) p.dot(L[0], L[1], 5.5 * u);
    p.poly([[mx - 8 * u, my - 6 * u], [mx + 8 * u, my - 6 * u], [mx + 8 * u, my + 20 * u], [mx - 8 * u, my + 20 * u]], "#6a3a14", 2.2 * u);
    p.poly([[mx - 4 * u, my - 22 * u], [mx + 4 * u, my - 22 * u], [mx + 7 * u, my - 6 * u], [mx - 7 * u, my - 6 * u]], "#6a3a14", 2.2 * u);
    rect(mx - 7 * u, my + 2 * u, mx + 7 * u, my + 12 * u, "#e8d8a8", 1 * u); p.stroke([[mx - 4 * u, my - 4 * u], [mx - 4 * u, my + 16 * u]], 2 * u, "rgba(255,230,180,0.55)");
    p.dot(R[0], R[1], 5.5 * u);
  } else if (pose === "tissue" && L && R) {
    // tears down both cheeks + a white crumpled tissue in the right hand
    for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) {
      const ty = hc + (0.25 + 0.28 * (((act * 2 + k * 0.5 + (sd > 0 ? 0.25 : 0)) % 1))) * H.b, tx = 300 + sd * 0.36 * H.a;
      p.ell(tx, ty, 3.6 * u, 5.4 * u, "#8fd0ff", 1.2 * u);
    }
    p.poly([[R[0] - 12 * u, R[1] - 8 * u], [R[0] + 2 * u, R[1] - 13 * u], [R[0] + 13 * u, R[1] - 5 * u], [R[0] + 9 * u, R[1] + 9 * u], [R[0] - 8 * u, R[1] + 8 * u]], "#ffffff", 1.6 * u);
    p.dot(R[0], R[1] + 3 * u, 5.5 * u); p.dot(L[0], L[1], 5.5 * u);
  } else if (pose === "ear" && R) {
    p.dot(R[0], R[1], 6 * u);
  } else if (pose === "cane" && R) {
    p.band([[R[0], R[1] - 4 * u], [R[0] + 6 * u, 975]], "#6b4a2e", 4.5 * u, 1.6 * u, "round");
    p.arc(R[0] - 7 * u, R[1] - 4 * u, 8 * u, 7 * u, 180, 360, 4.5 * u, "#6b4a2e");
    p.dot(R[0], R[1], 5.5 * u);
  } else if (pose === "type" && L && R) {
    p.dot(L[0], L[1], 5.5 * u); p.dot(R[0], R[1], 5.5 * u);
  } else if (pose === "remote" && R) {
    p.poly([[R[0] - 4 * u, R[1] - 20 * u], [R[0] + 5 * u, R[1] - 20 * u], [R[0] + 5 * u, R[1] + 6 * u], [R[0] - 4 * u, R[1] + 6 * u]], "#22242b", 1.6 * u);
    p.dot(R[0] + 0.5 * u, R[1] - 15 * u, 1.8 * u, "#e24a3a");
    p.dot(R[0], R[1], 5.5 * u);
  } else if (pose === "roller" && R) {
    p.stroke([[R[0], R[1]], [R[0] - 2 * u, R[1] - 34 * u]], 3.4 * u, "#3a3d47");
    p.poly([[R[0] - 26 * u, R[1] - 46 * u], [R[0] + 22 * u, R[1] - 46 * u], [R[0] + 22 * u, R[1] - 32 * u], [R[0] - 26 * u, R[1] - 32 * u]], "#f2efe6", 2 * u);
    p.band([[R[0] - 25 * u, R[1] - 34 * u], [R[0] + 21 * u, R[1] - 34 * u]], "#8fbf9a", 3 * u, 0);
    p.dot(R[0], R[1], 5.5 * u);
  } else if ((pose === "brochure" || pose === "photo") && L && R) {
    const x0 = L[0] - 10 * u, x1 = R[0] + 10 * u, y0 = Math.min(L[1], R[1]) - 0.3 * HH, y1 = y0 + 0.4 * HH;
    if (pose === "brochure") {
      rect(x0, y0, x1, y1, "#5fc3e8");
      p.poly([[x0, y1 - 0.12 * HH], [x1, y1 - 0.15 * HH], [x1, y1], [x0, y1]], "#f2dc9a", 0);
      const px = x0 + 0.3 * (x1 - x0);
      p.band([[px, y1 - 0.12 * HH], [px + 4 * u, y0 + 0.12 * HH]], "#8a5a34", 3 * u, 0);
      for (const a of [-140, -100, -60, -20]) p.band([[px + 4 * u, y0 + 0.12 * HH], [px + 4 * u + Math.cos(rad(a)) * 22 * u, y0 + 0.12 * HH + Math.sin(rad(a)) * 10 * u + 10 * u]], "#3f9a4a", 4 * u, 0);
      const g = p.g; g.save(); g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = `900 ${Math.round(0.085 * HH)}px "Inter", "Helvetica Neue", Arial, sans-serif`; g.fillText("PANAMA", (x0 + x1) / 2 + 8 * u, y0 + 0.08 * HH); g.restore();
      p.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], null, 2.2 * u);
    } else rect(x0, y0, x1, y1, "#f6f1e3");
    p.dot(L[0], L[1], 5.5 * u); p.dot(R[0], R[1], 5.5 * u);
  } else if (pose === "pockets") {
    for (const a of [L, R]) if (a) p.poly([[a[0] - 7 * u, a[1] - 4 * u], [a[0] + 7 * u, a[1] - 4 * u], [a[0] + 5 * u, a[1] + 12 * u], [a[0] - 5 * u, a[1] + 12 * u]], "#f6f1e3", 1.6 * u);
  }
  void hc; void H; void light; void chin;
};

export type SideOpts = {
  phys?: Phys;
  phase?: number; expr?: Expr; mode?: "march" | "stand" | "swing" | "push"; blink?: boolean | number; stomp?: number; pose?: number;
  /** step length as a multiple of 0.8 m (370 units): matches 1.6 m/s at 2 steps/s; scale by the view's foreshortening */
  stride?: number; light?: number; seed?: number;
  /** push mode: where the hands land at pose 1, in final canvas units (e.g. the swing kid's back) */
  hand?: [number, number];
  /** push mode: walk while pushing (legs from the march cycle, phase from the distance) */
  step?: boolean;
  /** luggage: a rolling suitcase pulled behind by the far hand, a briefcase in the near hand, a tray held in front */
  carry?: "suitcase" | "briefcase" | "tray" | "cane";
  /** suitcase colour */
  bag?: string;
  talk?: number; sweat?: number;
};

/** two-bone leg, knee bending forward (+x) */
const ik = (hip: P2, ank: P2, l1: number, l2: number): P2 => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

/** hip height of the seated kid in `swing` mode (design units); swingKid seats the torso bottom on the plank */
const SWING_HIP = 733;

/** side view facing screen-right; march footfalls land at phase 0 (near foot) and 0.5 (far foot), like the front view.
 *  The stance foot is planted: it slides back at exactly the walking speed while the hip rises and falls over it. */
export const bodySide = (p: Pen, o: Outfit, opts: SideOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1 } = opts;
  const ph = opts.phys ?? {};
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H: Blob = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
  type LegS = { ank: P2; pitch: number; near: boolean };
  const legs: LegS[] = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
  if (mode === "march" || (mode === "push" && opts.step)) {
    const S = 370 * stride, liftH = Math.max(22, 40 + 70 * (stomp - 1));
    const st = (ph: number) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
      const s = (c - 0.5) / 0.5; // swing: cycloid in world space, so the foot leaves and lands at zero ground speed
      return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
    for (const [L, near] of [[fL, false], [nL, true]] as const)
      legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
    lean = 4 + 3 * Math.cos(2 * two * phase); // 7 deg at contact, 1 deg at passing
    nearFwd = nL.x / (S / 2);
    if (mode === "push") lean = 14 * pose + 2 * Math.cos(2 * two * phase);
  } else if (mode === "push") {
    hipY = ankY - 0.87 * legLen;
    legs.push({ ank: [300 - 0.5 * legLen, ankY], pitch: rad(-8), near: false }, { ank: [300 + 0.32 * legLen, ankY], pitch: 0, near: true });
    lean = 14 * pose;
  } else if (mode === "swing") {
    hipY = SWING_HIP;
    const a = rad(60 * pose);
    for (const [dx, near] of [[-6, false], [0, true]] as const) {
      const knee: P2 = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
      legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near });
    }
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip: P2 = [300, hipY];
  p.rot = null;
  const bagCol = opts.bag ?? "#7a3b3b";
  // rolling suitcase behind him: wheels on the floor, tilted 20 deg toward the hand; the handle meets the far hand
  const SC = { w: 0.5 * HH, h: 0.82 * HH, tilt: rad(-22) };
  const scPivot: P2 = [300 - 0.62 * HH, sole - 6 * u];
  const scGrip: P2 = [300 - 0.42 * HH, sole - 1.55 * HH]; // far hand, a little behind and below the hip
  if (opts.carry === "suitcase") {
    const R = (q: P2) => rotAbout(q, -SC.tilt, scPivot);
    const box = [[scPivot[0] - SC.w / 2, scPivot[1] - 8 * u - SC.h], [scPivot[0] + SC.w / 2, scPivot[1] - 8 * u - SC.h], [scPivot[0] + SC.w / 2, scPivot[1] - 8 * u], [scPivot[0] - SC.w / 2, scPivot[1] - 8 * u]].map((q) => R(q as P2));
    const top = R([scPivot[0] + SC.w * 0.3, scPivot[1] - 8 * u - SC.h]);
    p.stroke([top, scGrip], 2.6 * u, "#3a3d47");
    p.gradFill(box, bagCol, mul(bagCol, SH_CLOTH), light);
    p.stroke([R([scPivot[0] - SC.w / 2 + 6 * u, scPivot[1] - 8 * u - SC.h / 2]), R([scPivot[0] + SC.w / 2 - 6 * u, scPivot[1] - 8 * u - SC.h / 2])], 1.6 * u, shade(bagCol, 0.7));
    p.poly(box, null, 4 * u);
    const wh = R([scPivot[0] + SC.w / 2 - 6 * u, scPivot[1] - 4 * u]);
    p.ell(wh[0], sole - 5 * u, 5 * u, 5 * u, INK, 0);
  }
  for (const L of legs) {
    const knee = mode === "swing" ? ([300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u] as P2) : ik(hip, L.ank, l1, l2);
    const hp0: P2 = [300 + (L.near ? 0 : -5 * u), hipY];
    p.stroke([hp0, knee, L.ank], 5.8 * u, L.near ? nearCol : farCol);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u],
      7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
  }
  // ---- upper body leans about the hip ----
  lean += ph.lean ?? 0;
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const T: Blob = { a: (o.build === "stout" ? 0.36 : 0.31) * W * (1 + 0.6 * (ph.belly ?? 0)), b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06,
    rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const armCol = mix(o.jacket, INK, 0.5), farArm = mix(o.jacket, INK, 0.68);
  const S: P2 = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang: number): [P2, P2, P2] => {
    const e: P2 = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(16) * Math.sign(ang || 1);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand");
  const B0: P2 = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1: P2 = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  let near: [P2, P2, P2], far: [P2, P2, P2] | null;
  if (mode === "swing") { near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]]; far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]]; }
  else if (mode === "push") {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN: P2 = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      // target is in final canvas units; the arm is drawn inside the lean rotation, so undo it
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg: P2 = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (rifle) { near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0); }
  else { near = swingArm(rad(-30) * nearFwd); far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  // the grip is in final canvas units; the arms are drawn inside the lean rotation, so undo it
  const unlean = (q: P2): P2 => rotAbout(q, -rad(lean), [300, hipY]);
  if (opts.carry === "suitcase") { const g = unlean(scGrip); far = [S, [(S[0] + g[0]) / 2 - 2 * u, (S[1] + g[1]) / 2 + 0.05 * HH], g]; }
  if (opts.carry === "briefcase") near = [S, [S[0] + 2 * u, S[1] + 0.45 * HH], [S[0] + 4 * u, S[1] + 0.9 * HH]];
  if (opts.carry === "tray") { const hN: P2 = [S[0] + 0.62 * HH, S[1] + 0.32 * HH]; near = [S, [S[0] + 0.3 * HH, S[1] + 0.42 * HH], hN]; far = [S, [S[0] + 0.26 * HH, S[1] + 0.38 * HH], [hN[0] - 6 * u, hN[1] - 3 * u]]; }
  if (opts.carry === "cane") { const g = unlean([300 + 0.42 * HH, sole - 1.32 * HH]); near = [S, [S[0] + 0.12 * HH, S[1] + 0.45 * HH], g]; }
  if (far) { p.stroke(curve(far[0], far[1], far[2]), 5.2 * u, farArm); p.dot(far[2][0], far[2][1], 5.5 * u); }
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
    if (o.vest) { p.poly([[tcx - 1.3 * T.a, chin - 0.1 * HH], [tcx + 0.55 * T.a, chin - 0.1 * HH], [tcx + 0.45 * T.a, torsoBot + 0.1 * HH], [tcx - 1.3 * T.a, torsoBot + 0.1 * HH]], o.vest, 0);
      for (const yy of [chin + 0.55 * HH, chin + 0.8 * HH]) p.band([[tcx - 1.3 * T.a, yy], [tcx + 0.5 * T.a, yy]], "#d9dde0", 0.06 * HH, 0); }
    if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (!o.dress) for (let i = 0; i < 3; i++) { const y = chin + 0.16 * HH + i * 0.24 * HH; p.dot(tcx + 0.8 * T.a, y, 3 * u, INK); p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
  });
  p.inkRing(tp, ow, thick);
  if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  p.stroke(curve(near[0], near[1], near[2]), 5.2 * u, armCol); p.dot(near[2][0], near[2][1], 5.5 * u);
  if (opts.carry === "cane") {
    p.rot = null;
    const g: P2 = [300 + 0.42 * HH, sole - 1.32 * HH], foot: P2 = [300 + 0.5 * HH + 0.12 * HH * Math.sin((opts.phase ?? 0) * Math.PI * 2), sole];
    p.band([g, foot], "#6b4a2e", 4.5 * u, 1.6 * u, "round");
    p.arc(g[0] - 8 * u, g[1], 8 * u, 7 * u, 180, 360, 4.5 * u, "#6b4a2e");
    p.dot(g[0], g[1], 5.5 * u);
    p.rot = lean ? [rad(lean), 300, hipY] : null;
  }
  if (opts.carry === "briefcase") {
    const [x, y] = near[2], bx = [[x - 0.26 * HH, y + 3 * u], [x + 0.26 * HH, y + 3 * u], [x + 0.26 * HH, y + 0.36 * HH], [x - 0.26 * HH, y + 0.36 * HH]] as P2[];
    p.gradFill(bx, "#5a3b2a", mul("#5a3b2a", SH_CLOTH), light); p.poly(bx, null, 3 * u);
    p.dot(x, y, 5.5 * u);
  }
  if (opts.carry === "tray") {
    const [x, y] = near[2];
    p.poly([[x - 0.36 * HH, y - 2 * u], [x + 0.12 * HH, y - 2 * u], [x + 0.1 * HH, y + 4 * u], [x - 0.34 * HH, y + 4 * u]], "#9aa3ad", 2 * u);
    p.poly([[x - 0.3 * HH, y - 3 * u], [x - 0.14 * HH, y - 3 * u], [x - 0.16 * HH, y - 13 * u], [x - 0.28 * HH, y - 13 * u]], "#e8c27a", 1.6 * u);
    p.poly([[x - 0.08 * HH, y - 3 * u], [x + 0.03 * HH, y - 3 * u], [x + 0.04 * HH, y - 22 * u], [x - 0.09 * HH, y - 22 * u]], "#f4f1ea", 1.6 * u);
    p.dot(x, y, 5.5 * u);
  }
  // ---- head ----
  if (ph.hdx || ph.hdy) p.rot = [rad(lean), 300, hipY, (ph.hdx ?? 0) * u, (ph.hdy ?? 0) * u];
  const hx = 300 + 4 * u;
  hatBehind(p, o, H, hx, hc, light, thick, ow, true);
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bun" && o.hat !== "bonnet" && o.hat !== "cap" && o.hat !== "straw" && o.hat !== "slouch";
  if (o.beard) {
    const k = o.beardK ?? 0.4, top = hc + 0.1 * H.b, bot = hc + H.b * (0.95 + 0.75 * k);
    const bp: P2[] = [[hx - 0.15 * H.a, top], [hx + 0.55 * H.a, hc + 0.25 * H.b], [hx + 0.9 * H.a, hc + 0.5 * H.b], [hx + 0.85 * H.a, bot - 0.1 * H.b], [hx + 0.4 * H.a, bot], [hx - 0.05 * H.a, bot - 0.25 * H.b]];
    p.shadedFill(bp, o.beard, mul(o.beard, SH_FELT), light, H.a, 0.35); p.poly(bp, null, ow * 0.7);
  }
  faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout", opts.talk ?? 0, opts.sweat ?? 0);
  if (o.glasses) { const ux = W / 100; p.ell(hx + 27 * ux, hc, 11 * ux, 10 * ux, "rgba(220,235,255,0.18)", 2.6 * ux); p.stroke([[hx + 16 * ux, hc - 2 * ux], [hx - 10 * ux, hc - 4 * ux]], 2.2 * ux); }
  p.rot = null;
};

/** rope + seat + seated kid on a 700 x 2300 canvas; the pivot is design (350, 20); kid drawn at 0.92 scale */
export const swingKid = (p: Pen, o: Outfit, kick: number, expr: Expr, light = DEF_LIGHT, blink: number = 0) => {
  const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
  // two ropes from the pivot to the ends of a wide plank, the kid framed between them: a single rope behind the kid
  // ended at the cap and read as a hanging. Far rope behind the kid, near rope drawn over (clear of the face).
  const seat = rope + 18, x0 = 150, x1 = 550;
  p.line([[350, 20], [x0 + 16, seat + 4]], "#a07a4c", 10);
  p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
  const g = p.g;
  g.save();
  g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
  g.scale(k, k);
  bodySide(new Pen(g), o, { expr, mode: "swing", pose: kick, light, seed: 5, blink });
  g.restore();
  p.line([[350, 20], [x1 - 16, seat + 4]], "#a07a4c", 10);
};

// ---------------- effects ----------------
export const fxNote = (p: Pen, kind: number, col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};

/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p: Pen, t: number, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p: Pen, t: number) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts: P2[] = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};

/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};

/** paddock dust kicked up by the wheels (300 x 300 canvas): warm tan, grows and thins out */
export const fxDust = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 60 * t, r = (34 + 20 * (i % 2)) * (1 - 0.5 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(226,204,170,${(0.8 * (1 - t)).toFixed(3)})`, 0);
  }
};
/** a tracer round (400 x 40 canvas): hot white core, yellow glow, tapering tail to the left */
export const fxTracer = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 0, 400, 0);
  gr.addColorStop(0, "rgba(255,200,80,0)"); gr.addColorStop(0.6, "rgba(255,214,110,0.8)"); gr.addColorStop(1, "rgba(255,250,220,1)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, 20); g.lineTo(380, 9); g.arc(380, 20, 11, -Math.PI / 2, Math.PI / 2); g.lineTo(0, 20); g.fill();
};
/** circling stars on a 420 x 210 canvas */
export const fxStars = (p: Pen, t: number) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts: P2[] = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

/** three jittering strain ticks on a 300 x 300 canvas */
export const fxCreak = (p: Pen, t: number) => {
  const j = 6 * Math.sin(t * 40);
  for (const a of [-30, 0, 30]) {
    const b = rad(a - 90);
    p.stroke([[150 + 70 * Math.cos(b) + j, 230 + 70 * Math.sin(b)], [150 + 100 * Math.cos(b) + 10 + j, 230 + 100 * Math.sin(b)],
      [150 + 130 * Math.cos(b) + j, 230 + 130 * Math.sin(b)]], 10);
  }
};

/** flat water ring (drawn top-down) on a 600 x 600 canvas; t in 0..1 */
export const fxRing = (p: Pen, t: number) => {
  // thin light water rings (white crest, pale blue trailing rings), thinning as they spread
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};

/** text-free sign on a 700 x 520 canvas: "no marching in step on the bridge". A bridge (deck + arch + piers), four
 *  identical pairs of marching legs in the same stride (in step), a bold red X over all of it. */
export const fxSign = (p: Pen) => {
  const g = p.g, RED = "#d42f2f";
  p.poly(rrect(14, 14, 686, 506, 40), "#f6ecd2", 0);
  p.poly(rrect(14, 14, 686, 506, 40), null, 14);
  // bridge: deck, stone arch underneath, two piers
  p.poly(rrect(70, 352, 630, 384, 8), "#8a5a3a", 9);
  g.beginPath(); g.moveTo(112, 470); g.quadraticCurveTo(350, 300, 588, 470);
  g.strokeStyle = INK; g.lineWidth = 16; g.lineCap = "round"; g.stroke();
  for (const x of [88, 612]) p.poly(rrect(x - 16, 384, x + 16, 470, 4), "#8a5a3a", 9);
  // four identical soldiers' legs mid-stride: same leg forward on every one = in step
  for (const x of [150, 278, 406, 534]) {
    p.poly(rrect(x - 30, 150, x + 30, 214, 14), "#357650", 9);                  // coat hem
    p.stroke([[x - 8, 210], [x + 34, 262], [x + 46, 338]], 15, INK);           // front leg
    p.stroke([[x + 6, 210], [x - 12, 274], [x - 36, 336]], 15, INK);           // back leg
    p.poly(rrect(x + 30, 330, x + 74, 350, 9), INK, 0);                          // boots point forward
    p.poly(rrect(x - 52, 328, x - 8, 348, 9), INK, 0);
  }
  // big red X
  for (const [a, b] of [[[96, 70], [604, 452]], [[604, 70], [96, 452]]] as [[number, number], [number, number]][]) {
    p.stroke([a, b], 58, "#ffffff");
    p.stroke([a, b], 42, RED);
  }
};

/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p: Pen, seed: number) => {
  const blobs: [number, number, number][] = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};

/** cast shadow on a 128 x 256 canvas: dark soft contact pool at the feet (y 205) and a softer tail that runs up the
 *  canvas = away from the sun, fading with distance; multiply colour (sRGB-encoded linear ratio), white = no change */
export const fxShadow = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};

/** tight contact shadow right under the feet on a 128 x 128 canvas: dark core, short fall-off (multiply colour) */
export const fxContact = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** floating wooden plank, side-on, on a 320 x 110 canvas */
export const fxPlank = (p: Pen) => {
  p.poly(rrect(14, 30, 306, 78, 10), "#a8744a", 9);
  p.line([[40, 46], [150, 44], [270, 50]], "#7d5234", 4);
  p.line([[60, 62], [200, 64], [284, 60]], "#7d5234", 4);
  p.dot(36, 54, 5, INK); p.dot(284, 54, 5, INK);
};

/** floating marching drum (no text) on a 260 x 240 canvas: white shell, red hoops, ink zig-zag cord */
export const fxDrum = (p: Pen) => {
  p.poly(rrect(40, 70, 220, 190, 16), "#f1ece0", 9);
  p.poly(rrect(32, 58, 228, 86, 12), "#c9373a", 8);
  p.poly(rrect(32, 176, 228, 204, 12), "#c9373a", 8);
  p.line([[52, 88], [82, 172], [112, 88], [142, 172], [172, 88], [202, 172]], INK, 6);
  p.ell(130, 58, 98, 18, "#f7f3ea", 8);
};

/** soft ground contact blob on a 128 x 128 canvas, multiply colour (sRGB-encoded linear ratio) in the centre */
export const fxBlob = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  // soft contact shadow: flat core, then a long smooth (roughly gaussian) fall-off to white = no change
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.5, 0.04], [0.64, 0.18], [0.76, 0.42], [0.87, 0.72], [0.95, 0.92], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

// ======================= Emu War cast (our own designs) =======================
export const DIGGER: Outfit = { jacket: "#a8905c", pants: "#8a7450", boots: "#4a3527", hat: "slouch", belt: "#6b4f2e", buttons: "#c9973f" };
export const MAJOR: Outfit = { ...DIGGER, jacket: "#9c8556", moustache: "#5a3b22", build: "stout", buttons: "#d9b15a", belt: "#5a3b22" };
export const FARMER: Outfit = { jacket: "#5b80b0", pants: "#3e5d8c", boots: "#5a3b2a", hat: "straw", belt: null, buttons: "#d9dde0", medals: 2 };
export const FARMER2: Outfit = { jacket: "#b8553f", pants: "#4a5a74", boots: "#5a3b2a", hat: "straw", belt: null, buttons: "#d9dde0", moustache: "#8a6a4a", medals: 3 };
export const POLITICIAN: Outfit = { jacket: "#3a3f52", pants: "#2e3242", boots: INK, hat: "hair", hair: "#5a4a3a", belt: null, buttons: "#c9ccd2" };

export type EmuOpts = {
  /** "side" = profile facing right (mirror the card for left); "front" = staring at the lens */
  view?: "side" | "front"; phase?: number; mode?: "stand" | "walk" | "run" | "peck" | "chew";
  /** 0 open, 1 closed (half-lidded deadpan is the default lid of .45) */
  lid?: number; tilt?: number; hero?: boolean; seed?: number; light?: number; medal?: boolean;
};
const EMU_BODY = "#6e5c4c", EMU_DARK = "#4b3d33", EMU_NECK = "#8b9cb8", EMU_SKIN = "#9fb0c8", EMU_LEG = "#7c7068", BEAK = "#3a3236";
/** Emu on the 600 x 1000 design canvas, soles at y = 975, ~1.75 m tall (810 units). Shaggy feather skirt drawn as a
 *  jagged blob with streaks, blue-grey neck with a fluffy collar, small head with a deadpan half-lidded eye. */
export const emu = (p: Pen, o: EmuOpts = {}) => {
  const { view = "side", phase = 0, mode = "stand", tilt = 0, hero = false, seed = 1, light = DEF_LIGHT, medal = false } = o;
  const lid = o.lid ?? 0.45, two = Math.PI * 2, thick = thickAngle(light), ow = 6;
  const sole = 975;
  const gait = mode === "run" ? 1 : mode === "walk" ? 0.55 : 0;
  const bob = gait * (mode === "run" ? 26 : 16) * Math.cos(2 * two * phase);
  const hipY = sole - 330 + bob, bodyCy = hipY - 120;
  const leanRun = mode === "run" && view === "side" ? 1 : 0;
  const bodyCx = view === "side" ? (mode === "run" ? 235 : 270) : 300;
  // ---- legs: PLANTED gait. One cycle = two steps. Stance half: the foot stays on the ground and slides back exactly
  // as far as the body travels (L each side of the hip -> 4L design units per cycle; cast.ts derives phase from the
  // distance walked, so nothing skates). Swing half: the foot lifts and swings forward. ----
  const L = mode === "run" ? 240 : 150, liftH = mode === "run" ? 130 : 70;
  const leg = (s2: number) => {
    const ph = (phase + (s2 > 0 ? 0 : 0.5)) % 1;
    const hx = view === "side" ? bodyCx + 30 : 300 + s2 * 55;
    const hip: P2 = [hx, hipY];
    let foot: P2;
    if (view === "side" && gait > 0) {
      if (ph < 0.5) foot = [hx + 10 + L * (1 - 4 * ph), sole];
      else { const u = (ph - 0.5) / 0.5, e = u * u * (3 - 2 * u); foot = [hx + 10 - L + 2 * L * e, sole - Math.sin(Math.PI * u) * liftH]; }
    } else if (gait > 0) { // front view: alternate lifts, feet stay under the hips
      const lift = ph < 0.5 ? 0 : Math.sin(Math.PI * (ph - 0.5) / 0.5) * liftH * 0.75;
      foot = [hx + s2 * 15, sole - lift];
    } else foot = [hx + (view === "side" ? 10 : s2 * 15), sole];
    const mid: P2 = [(hip[0] + foot[0]) / 2, (hip[1] + foot[1]) / 2];
    const knee: P2 = view === "side" ? [mid[0] - 40 - (mode === "run" ? 20 : 0), mid[1] - 12] : [mid[0] + s2 * 10, mid[1]];
    const col = s2 > 0 ? EMU_LEG : shade(EMU_LEG, 0.78);
    p.stroke([hip, knee, foot], 34, INK); p.stroke([hip, knee, foot], 24, col);
    const toes: P2[] = view === "side" ? [[foot[0] + 70, foot[1] + 2], [foot[0] + 52, foot[1] + 8], [foot[0] - 30, foot[1] + 2]]
      : [[foot[0] - 42, foot[1] + 6], [foot[0], foot[1] + 12], [foot[0] + 42, foot[1] + 6]];
    for (const t of toes) { p.stroke([foot, t], 20, INK); p.stroke([foot, t], 12, col); }
  };
  leg(-1);
  // ---- body: shaggy drooping feather mass ----
  const B: Blob = { a: view === "side" ? 205 : 170, b: 150, nTop: 2.2, nBot: 1.7, egg: 0.08, asym: view === "side" ? -0.12 : 0, rot: view === "side" ? rad(-8 - 10 * leanRun + tilt * 0.3) : 0, noise: 0.012, seed };
  const raw = blobPts(bodyCx, bodyCy, B, 96);
  const pts: P2[] = raw.map(([x, y], i) => {
    const below = (y - bodyCy) / B.b; // shag: jagged tips grow toward the bottom and the tail
    const j = (i % 2 ? 1 : -0.4) * (8 + 26 * Math.max(0, below + 0.2)) * (0.7 + 0.6 * rnd(seed, i));
    return [x + (x - bodyCx) * 0.0, y + Math.max(0, j)];
  });
  p.shadedFill(pts, EMU_BODY, mul(EMU_BODY, SH_CLOTH), light, B.a, 0.45);
  p.clip(pts, () => {
    for (let k = 0; k < 34; k++) {
      const x = bodyCx - B.a + rnd(seed, 40 + k) * 2 * B.a, y = bodyCy - B.b * 0.6 + rnd(seed, 80 + k) * B.b * 1.5;
      p.stroke([[x, y], [x + (view === "side" ? -18 : 0) - 6 + 12 * rnd(seed, 120 + k), y + 46 + 30 * rnd(seed, 160 + k)]], 5, k % 3 ? EMU_DARK : shade(EMU_BODY, 1.25));
    }
  });
  p.inkRing(pts, ow, thick);
  leg(1);
  // ---- neck + head ----
  const nb: P2 = view === "side" ? [bodyCx + B.a * 0.62, bodyCy - B.b * 0.55] : [300, bodyCy - B.b * 0.75];
  const peck = mode === "peck" ? 0.5 - 0.5 * Math.cos(two * phase) : 0;
  const pump = gait * 26 * Math.sin(two * 2 * phase + 0.6);
  const hd: P2 = view === "side"
    ? [nb[0] + 60 + peck * 60 + gait * 18 + pump + leanRun * 30, nb[1] - 250 + peck * 430 + leanRun * 85 + Math.sin(tilt) * 10]
    : [300 + tilt * 40, nb[1] - 255];
  const mid: P2 = view === "side" ? [nb[0] + 10 + peck * 120, (nb[1] + hd[1]) / 2 + 20] : [300, (nb[1] + hd[1]) / 2];
  const neck = curve(nb, mid, hd, 14);
  p.stroke(neck, 66, INK); p.stroke(neck, 54, EMU_NECK);
  p.stroke(neck.slice(0, 9).map(([x, y]) => [x - 8, y] as P2), 10, shade(EMU_NECK, 1.12));
  // fluffy collar where neck meets body
  const col: P2[] = [];
  for (let i = 0; i < 30; i++) { const t = (i / 30) * two, r = 50 + (i % 2 ? 9 : 0) + 5 * Math.sin(3 * t + seed); col.push([nb[0] + Math.cos(t) * r, nb[1] + 10 + Math.sin(t) * r * 0.7]); }
  p.shadedFill(col, shade(EMU_BODY, 1.05), mul(EMU_BODY, SH_CLOTH), light, 60, 0.45);
  p.inkRing(col, ow * 0.8, thick);
  // head
  const hr = 54, s = view === "side" ? 1 : 0;
  const head = blobPts(hd[0], hd[1], { a: hr * (view === "side" ? 1.1 : 0.95), b: hr, nTop: 2.0, nBot: 2.0, egg: 0, asym: 0, rot: rad(tilt * 20), noise: 0.01, seed: seed + 5 }, 48);
  p.shadedFill(head, EMU_SKIN, mul(EMU_SKIN, SH_SKIN), light, hr, 0.45);
  // scruffy crest (hero: one tall feather sticking up)
  for (let k = -2; k <= 2; k++) p.stroke([[hd[0] + k * 12 - s * 10, hd[1] - hr + 6], [hd[0] + k * 16 - s * 18, hd[1] - hr - 18 - (k === 0 ? 6 : 0)]], 7, EMU_DARK);
  if (hero) { const f: P2[] = curve([hd[0] - s * 4, hd[1] - hr + 6], [hd[0] - s * 4 - 4, hd[1] - hr - 60], [hd[0] - s * 4 + 26, hd[1] - hr - 78], 10); p.stroke(f, 15, INK); p.stroke(f, 8, EMU_DARK); }
  p.inkRing(head, ow * 0.85, thick);
  // beak
  if (view === "side") {
    const chew = mode === "chew" ? 6 * Math.abs(Math.sin(two * 2 * phase)) : 0;
    p.poly([[hd[0] + hr * 0.85, hd[1] - 4], [hd[0] + hr * 1.95, hd[1] + 10], [hd[0] + hr * 0.85, hd[1] + 16]], BEAK, 4);
    p.poly([[hd[0] + hr * 0.85, hd[1] + 14], [hd[0] + hr * 1.7, hd[1] + 16 + chew], [hd[0] + hr * 0.85, hd[1] + 24 + chew]], shade(BEAK, 1.3), 4);
    if (mode === "chew") { // a wheat stalk hanging from the beak, wagging with the chew
      const bx = hd[0] + hr * 1.45, by = hd[1] + 14 + chew * 0.5, tip: P2 = [bx + 70, by + 46 - chew * 2];
      p.stroke([[bx - 10, by], tip], 9, INK); p.stroke([[bx - 10, by], tip], 5, "#e1b85a");
      p.ell(tip[0] + 6, tip[1] + 12, 9, 20, "#e7bf5c", 3.5, 0, 360, -30);
    }
  } else {
    p.poly([[hd[0] - 20, hd[1] + 14], [hd[0], hd[1] + 50], [hd[0] + 20, hd[1] + 14]], BEAK, 4);
  }
  // eyes: big round whites with a deadpan lid (Rick's half-lidded stare)
  const eye = (ex: number, ey: number, r: number) => {
    p.ell(ex, ey, r, r * 1.05, WHITE, 4.5);
    p.dot(ex + (view === "side" ? r * 0.25 : 0), ey + r * 0.15, r * 0.42);
    if (lid > 0) {
      const top = ey - r * 1.05, cut = top + 2 * r * 1.05 * lid;
      p.clip(ellPts(ex, ey, r, r * 1.05), () => p.poly([[ex - r - 4, top - 4], [ex + r + 4, top - 4], [ex + r + 4, cut], [ex - r - 4, cut]], EMU_SKIN, 0));
      p.stroke([[ex - r, cut], [ex + r, cut]], 4.5);
    }
  };
  if (view === "side") eye(hd[0] + 14, hd[1] - 12, 21);
  else { eye(hd[0] - 22, hd[1] - 10, 19); eye(hd[0] + 22, hd[1] - 10, 19); }
  if (medal) {
    const mx = view === "side" ? nb[0] + 20 : 300, my = nb[1] + 70;
    p.stroke([[mx - 30, my - 70], [mx, my - 10], [mx + 30, my - 70]], 14, "#c0353a");
    p.ell(mx, my + 14, 30, 30, "#e8c45a", 5); p.ell(mx, my + 14, 18, 18, null, 2.5);
  }
};
/** a slouch hat lying on the ground, seen from the side, 300 x 150 canvas */
export const fxHat = (p: Pen) => {
  const col = "#a58c5c";
  p.ell(150, 112, 128, 22, shade(col, 0.82), 7);
  const dome: P2[] = []; for (let i = 0; i <= 16; i++) { const t = i / 16; dome.push([62 + 176 * t, 108 - 64 * Math.sin(t * Math.PI) ** 0.6]); }
  p.poly(dome, col, 7);
  p.clip(dome, () => p.band([[50, 92], [250, 92]], "#4a3a2a", 16, 2));
  p.ell(214, 82, 9, 9, "#c9973f", 3);
};
/** one emu feather, 120 x 200 canvas */
export const fxFeather = (p: Pen) => {
  p.stroke([[60, 190], [60, 20]], 6, INK);
  const v: P2[] = []; for (let i = 0; i <= 12; i++) { const t = i / 12; v.push([60 + 34 * Math.sin(t * Math.PI) * (1 - 0.3 * t), 30 + 150 * t]); }
  for (let i = 12; i >= 0; i--) { const t = i / 12; v.push([60 - 30 * Math.sin(t * Math.PI) * (1 - 0.3 * t), 30 + 150 * t]); }
  p.poly(v, "#6e5c4c", 5);
  for (let k = 0; k < 6; k++) p.stroke([[60, 50 + k * 22], [60 + (k % 2 ? 24 : -22), 62 + k * 22]], 3, "#4b3d33");
};
/** stencilled crate counter "10,000 ROUNDS", 512 x 192 canvas */
export const fxCount = (p: Pen, n: number) => {
  const g = p.g;
  g.fillStyle = "#f3ead2"; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.roundRect(8, 8, 496, 176, 18); g.fill(); g.stroke();
  g.fillStyle = "#2a2228"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 96px 'Inter', sans-serif"; g.fillText(n.toLocaleString("en-US"), 256, 82);
  g.font = "bold 40px 'Inter', sans-serif"; g.fillText("ROUNDS", 256, 150);
};
/** an empty brass case, 60 x 120 canvas */
export const fxCase = (p: Pen) => { p.poly([[18, 10], [42, 10], [44, 110], [16, 110]], "#e0b04a", 5); p.stroke([[22, 30], [22, 100]], 4, "#fff0b8"); };
/** muzzle flash: a solid four-point star (no ink), hot white core, 400 x 400 canvas */
export const fxFlash = (p: Pen, k: number) => {
  const g = p.g, c = 200, R = 190 - k * 40, r = 46;
  for (const [col, s] of [["#ff9a2a", 1], ["#ffd84a", 0.78], ["#fffbe6", 0.45]] as const) {
    g.fillStyle = col; g.beginPath();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + k * 0.4, rr = (i % 4 === 0 ? R : i % 2 === 0 ? R * 0.5 : r) * s; const x = c + Math.cos(a) * rr, y = c + Math.sin(a) * rr; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath(); g.fill();
  }
};

// ---------------- airport cast ----------------
export const NASSERI: Outfit = { jacket: "#465779", pants: "#3b3540", boots: "#3a2a22", hat: "hair", hair: "#6b5d55", glasses: true, moustache: "#4a3a34", buttons: "#c9ccd2", tie: "#8c2b35" };
export const nasseri = (years: number): Outfit => {
  // greyer and more bearded with every year at the airport (1988 -> 2006), white by 2022
  const k = Math.max(0, Math.min(1, years / 18));
  const g = (a: string, b: string) => mix(a, b, k);
  return { ...NASSERI, hair: g("#6b5d55", "#bdb8b2"), moustache: g("#4a3a34", "#cfcac4"), beard: k > 0.15 ? g("#6b5d55", "#d8d4ce") : undefined, beardK: 0.1 + 0.7 * (k - 0.15) / 0.85 };
};
export const NASSERI_OLD: Outfit = { ...NASSERI, hair: "#e2e0dc", moustache: "#e6e4e0", beard: "#ecebe7", beardK: 0.85, jacket: "#5a5f6e" };
export const BORDER: Outfit = { jacket: "#2f3e5c", pants: "#27304a", boots: INK, hat: "cap", cap: "#25304c", buttons: "#e2c063", belt: "#1c2234", build: "stout" };
export const CLERK: Outfit = { jacket: "#2f6f9a", pants: "#2a3346", boots: INK, hat: "hair", hair: "#3a2a22", tie: "#e8c45a", buttons: "#e8e3d6" };
export const STAFF: Outfit = { jacket: "#3b4a5a", pants: "#2e3742", boots: "#2a2a2a", hat: "cap", cap: "#33404f", vest: "#f2d23a", belt: null };
export const OFFICIAL: Outfit = { jacket: "#2e3242", pants: "#262a38", boots: INK, hat: "hair", hair: "#5a4a3a", buttons: "#c9ccd2", tie: "#8c2b35", glasses: true };
export const REPORTER: Outfit = { jacket: "#b5653f", pants: "#3b3f52", boots: "#3a2a22", hat: "hair", hair: "#a5703a", dress: "#2f5f6a" };
export const CAMERAMAN: Outfit = { jacket: "#4a4f5a", pants: "#3a3d47", boots: "#2a2a2a", hat: "cap", cap: "#c0353a", vest: "#7a7f8a" };
export const PRODUCER: Outfit = { jacket: "#d9cbb0", pants: "#3a3d47", boots: "#2a2a2a", hat: "cap", cap: "#2b2d33", glasses: true };
export const MEDIC: Outfit = { jacket: "#f1efe6", pants: "#2f3e5c", boots: "#2a2a2a", hat: "hair", hair: "#3a2a22", vest: "#e05a3a" };
/** modern travellers: varied coats, hair or caps, some in dresses; v picks the variant */
export const traveller = (v: number): Outfit => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9", "#c79a3b", "#4a5560"];
  const hairs = ["#3a2a22", "#a5703a", "#1e1a1a", "#d9b56a", "#6b4a32", "#8a8580"];
  const o: Outfit = { jacket: coats[v % 8], pants: ["#3b3f52", "#2f3540", "#5a4a3a"][v % 3], boots: ["#4a3426", "#2a2a2a", "#f1efe6"][v % 3], skin: SKINS[(v * 3) % 4],
    hat: v % 5 === 2 ? "cap" : "hair", cap: ["#c0353a", "#2f6f9a", "#3a7a4a"][v % 3], hair: hairs[v % 6], glasses: v % 7 === 3 };
  if (v % 3 === 1) o.dress = ["#d9a441", "#c25a7a", "#5a8fc2", "#6aa36f"][v % 4];
  if (v % 4 === 0) o.tie = "#2a2f45";
  return o;
};

// ---------------- the canoe-man cast ----------------
/** John Darwin: greying hair, navy fleece; beard 0..1 grows over the years; disguise = flat cap */
export const john = (beard: number, cap = false, tan = false): Outfit => ({
  jacket: "#34506e", pants: "#3b3f52", boots: "#3a2a22", hat: cap ? "cap" : "hair", cap: "#6b5a44", hair: beard > 0.5 ? "#b9b2a8" : "#8a8078",
  buttons: "#c9ccd2", ...(beard > 0.02 ? { beard: beard > 0.5 ? "#c9c3b9" : "#a59a8e", beardK: beard } : {}), ...(tan ? { skin: "#f0c49a", jacket: "#e9e1cf" } : {}),
});
export const REPORTER_M: Outfit = { jacket: "#b5653f", pants: "#3b3f52", boots: "#3a2a22", hat: "hair", hair: "#a5703a", buttons: "#e8c45a", tie: "#2f5f6a" };
export const ANNE: Outfit = { jacket: "#7a3b5a", pants: "#3b3540", boots: "#3a2a22", hat: "hair", hair: "#d4b277", glasses: true, dress: "#6a3350", buttons: "#e8c45a" };
export const ANNE_SUN: Outfit = { ...ANNE, dress: "#e8a2b8", jacket: "#f2d8c8", skin: "#f5d0ae" };
export const SON1: Outfit = { jacket: "#3f6a9a", pants: "#2e3242", boots: "#2a2a2a", hat: "hair", hair: "#6b4a2e", buttons: "#d9dde0" };
export const SON2: Outfit = { jacket: "#4f7a4a", pants: "#3b3f52", boots: "#2a2a2a", hat: "hair", hair: "#3a2a22", buttons: "#d9dde0", glasses: true };
export const UKPOLICE: Outfit = { jacket: "#1d2230", pants: "#1d2230", boots: INK, hat: "cap", cap: "#14161c", vest: "#d8e83a", buttons: "#c9ccd2", build: "stout" };
export const WOMAN: Outfit = { jacket: "#5a8fc2", pants: "#3b3f52", boots: "#3a2a22", hat: "hair", hair: "#3a2a22", glasses: true, buttons: "#f4f1ea" };
export const AGENT: Outfit = { jacket: "#f4f1ea", pants: "#2e3242", boots: "#2a2a2a", hat: "hair", hair: "#1f1a18", skin: "#c99067", tie: "#2f6f9a", buttons: "#c9ccd2" };
export const CREW: Outfit = { jacket: "#f07a2a", pants: "#1f2f5a", boots: "#2a2a2a", hat: "cap", cap: "#f2c230", vest: "#f2c230" };
export const PRISON_M: Outfit = { jacket: "#8a8f98", pants: "#6f747d", boots: "#2a2a2a", hat: "hair", hair: "#b9b2a8", beard: "#c9c3b9", beardK: 0.3, buttons: "#c9ccd2" };
export const PRISON_F: Outfit = { ...ANNE, dress: "#8a8f98", jacket: "#9aa0a8" };

// ---------------- canoe-man effects ----------------
/** a hand-drawn "?" (200 x 300 canvas), wobbling with t */
export const fxQuestion = (p: Pen, t: number) => {
  const g = p.g; g.save(); g.translate(100, 160); g.rotate(0.12 * Math.sin(t * 6.28));
  g.font = `900 220px "Inter", "Helvetica Neue", Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 18; g.strokeStyle = INK; g.strokeText("?", 0, 0); g.fillStyle = "#ffe36a"; g.fillText("?", 0, 0); g.restore();
};
/** knock knock: three impact strokes + a jolt (300 x 300 canvas), t 0..1 */
export const fxKnock = (p: Pen, t: number) => {
  const e = Math.min(1, t * 3), j = 6 * Math.sin(t * 50) * (1 - t);
  for (const a of [-35, 0, 35]) { const b = rad(a); p.stroke([[150 + 50 * Math.cos(b) + j, 150 + 50 * Math.sin(b)], [150 + (60 + 70 * e) * Math.cos(b) + j, 150 + (60 + 70 * e) * Math.sin(b)]], 12); }
};
/** a candle flame (100 x 160 canvas), flickering with t */
export const fxFlame = (p: Pen, t: number) => {
  const g = p.g, s = 1 + 0.08 * Math.sin(t * 37) + 0.05 * Math.sin(t * 91);
  for (const [col, k] of [["rgba(255,170,60,0.35)", 1.9], ["#ffb53a", 1], ["#fff2b0", 0.55]] as const) {
    g.fillStyle = col; g.beginPath(); g.ellipse(50, 110 - 30 * k * s, 16 * k, 42 * k * s, 0.04 * Math.sin(t * 23), 0, Math.PI * 2); g.fill();
  }
};
/** steam curls (120 x 200 canvas) */
export const fxSteam = (p: Pen, t: number) => {
  const g = p.g; g.strokeStyle = "rgba(255,255,255,0.65)"; g.lineCap = "round";
  for (let k = 0; k < 2; k++) { const ph = t * 6.28 + k * 2; g.lineWidth = 8 - k * 2; g.beginPath();
    for (let i = 0; i <= 10; i++) { const y = 190 - i * 17, x = 60 + (k ? 18 : -14) + 14 * Math.sin(ph + i * 0.7); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
};

/** a gull gliding (200 x 120 canvas): two bent wings, flap 0..1 */
export const fxGull = (p: Pen, t: number) => {
  const a = 18 * Math.sin(t * Math.PI * 2);
  p.stroke([[20, 70 - a], [70, 50 + a * 0.3], [100, 66]], 9, INK);
  p.stroke([[180, 70 - a], [130, 50 + a * 0.3], [100, 66]], 9, INK);
  p.ell(100, 68, 12, 8, "#f4f4f2", 4);
};

/** kayak wake on a 600 x 600 flat card: apex at the bottom (the stern), two foam arms spreading to the top; ph scrolls the foam */
export const fxWake = (p: Pen, ph: number) => {
  const g = p.g; g.lineCap = "round";
  for (const sd of [-1, 1]) for (let i = 0; i < 14; i++) { // broken foam streaks along two faint diverging lines
    const k0 = ((i + ph) / 14) % 1, k1 = Math.min(1, k0 + 0.07), a = 0.55 * (1 - k0);
    g.strokeStyle = `rgba(240,249,255,${a.toFixed(3)})`; g.lineWidth = 7 * (1 - 0.6 * k0);
    g.beginPath(); g.moveTo(300 + sd * (30 + 200 * k0), 590 - 580 * k0); g.lineTo(300 + sd * (30 + 200 * k1), 590 - 580 * k1); g.stroke();
  }
};

/** bow wave on a 300 x 300 flat card: a small white crescent pushed ahead of the bow; ph wobbles it */
export const fxBow = (p: Pen, ph: number) => {
  const g = p.g, w = 1 + 0.12 * Math.sin(ph * Math.PI * 2);
  g.strokeStyle = "rgba(246,252,255,0.9)"; g.lineWidth = 12; g.lineCap = "round";
  g.beginPath(); g.ellipse(150, 230, 95 * w, 70, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
};

/** a soft steam cloud (300 x 300 canvas), t 0..1 drifts and thins */
export const fxSteamCloud = (p: Pen, t: number) => {
  const g = p.g;
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + t * 1.3, x = 150 + 70 * Math.cos(a) * (0.6 + 0.4 * t), y = 170 - 60 * t + 40 * Math.sin(a * 1.3), r = 60 + 25 * Math.sin(i + t * 3);
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,255,255,${0.42 * (1 - 0.5 * t)})`); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
};
/** a clean "ting" sparkle: three four-point stars (200 x 200 canvas), t 0..1 */
/** a cucumber slice on a 100 x 100 canvas: pale flesh, a darker rind, a ring of seeds */
export const fxCucumber = (p: Pen) => {
  p.ell(50, 50, 44, 44, "#3f7a3a", 5);
  p.ell(50, 50, 36, 36, "#cfe6a6", 0);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; p.ell(50 + 16 * Math.cos(a), 50 + 16 * Math.sin(a), 3.5, 6, "#eef6d2", 0, 0, 360, (a * 180) / Math.PI); }
};
export const fxSparkle = (p: Pen, t: number) => {
  const g = p.g, k = Math.sin(Math.PI * Math.min(1, t));
  for (const [x, y, s] of [[100, 100, 1], [52, 60, 0.5], [150, 140, 0.4]] as const) {
    const R = 80 * s * k, r = 12 * s * k;
    g.fillStyle = "#fffbe6"; g.strokeStyle = INK; g.lineWidth = 5 * s; g.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 - Math.PI / 2 + t * 0.6, rr = i % 2 ? r : R; const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
    g.closePath(); g.fill(); g.stroke();
  }
};
/** phone buzz: short zig-zag lines either side (200 x 200 canvas), t 0..1 */
export const fxBuzz = (p: Pen, t: number) => {
  const j = 5 * Math.sin(t * 80);
  for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) {
    const x = 100 + sd * (42 + k * 26) + j, pts: [number, number][] = [];
    for (let i = 0; i < 5; i++) pts.push([x + (i % 2 ? 8 : -8), 60 + i * 20]);
    p.stroke(pts, 7 - k * 2);
  }
};

/** two eyes peeking out of a dark slot between crate planks (256 x 96): look -1 / 0 / 1, blink */
export const fxEyes = (p: Pen, look: number, blink: boolean, up = 0) => {
  const g = p.g;
  g.fillStyle = "#120c0a"; g.beginPath(); g.roundRect(6, 22, 244, 52, 10); g.fill();
  for (const cx of [88, 168]) {
    if (blink) { p.stroke([[cx - 26, 50], [cx + 26, 50]], 7, "#f4efe6"); continue; }
    p.ell(cx, 49, 30, 21, "#fbf8f2", 0);
    p.ell(cx + 13 * look, 51 - 9 * up, 10, 12, "#140e0c", 0);
    p.ell(cx + 13 * look - 3, 46 - 9 * up, 3, 3, "#ffffff", 0);
  }
};
/** a little grey moth, wings up (k = 0) or down (k = 1); 128 x 96 */
export const fxMoth = (p: Pen, k: number) => {
  const g = p.g, up = k === 0;
  for (const s of [-1, 1]) p.poly(up ? [[64, 52], [64 + s * 18, 8], [64 + s * 52, 18], [64 + s * 30, 50]] : [[64, 50], [64 + s * 50, 60], [64 + s * 44, 86], [64 + s * 14, 66]], s < 0 ? "#b9ad98" : "#cfc4ae", 4);
  p.ell(64, 54, 8, 22, "#8a7d6a", 4);
  g.strokeStyle = INK; g.lineWidth = 3;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64, 34); g.quadraticCurveTo(64 + s * 8, 18, 64 + s * 18, 14); g.stroke(); }
};
/** an empty trouser pocket pulled inside out: a white cloth flap with a ragged bottom (k grows it); 128 x 128 */
export const fxPocket = (p: Pen, k: number) => {
  const h = 30 + 80 * k;
  p.poly([[34, 10], [94, 10], [98, 10 + h * 0.7], [86, 10 + h], [70, 10 + h * 0.86], [56, 10 + h], [40, 10 + h * 0.9], [30, 10 + h * 0.6]], "#f4efe4", 6);
  p.stroke([[44, 10 + h * 0.4], [84, 10 + h * 0.42]], 3, "#d9d2c2");
};

/** the photo of Reg's daughter: a little girl with pigtails and a big smile, sepia-warm print with a white border (256 x 192) */
export const fxDaughter = (p: Pen) => {
  const g = p.g;
  g.fillStyle = "#fbf7ee"; g.fillRect(0, 0, 256, 192);
  g.fillStyle = "#cfe0e8"; g.fillRect(14, 14, 228, 164);
  g.fillStyle = "#9cc08a"; g.fillRect(14, 128, 228, 50);
  p.poly([[96, 178], [100, 132], [128, 120], [156, 132], [160, 178]], "#e86a7a", 5); // dress
  for (const s of [-1, 1]) p.ell(128 + s * 52, 70, 16, 12, "#7a4a2a", 5); // pigtails
  p.ell(128, 78, 44, 42, "#ffe2c2", 6);
  p.poly([[86, 70], [96, 40], [128, 32], [160, 40], [170, 70], [150, 54], [106, 54]], "#7a4a2a", 5); // fringe
  p.ell(112, 80, 4, 6, "#241726", 0); p.ell(144, 80, 4, 6, "#241726", 0);
  g.strokeStyle = "#5a1e28"; g.lineWidth = 5; g.beginPath(); g.arc(128, 92, 13, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
};

/** a sleeping "z" (k = rise 0..1) */
export const fxZ = (p: Pen, k: number) => {
  const g = p.g; g.globalAlpha = Math.min(1, 2.5 * (1 - k)); g.font = "900 120px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 12; g.strokeStyle = INK; g.strokeText("z", 64, 64); g.fillStyle = "#f4efe6"; g.fillText("z", 64, 64); g.globalAlpha = 1;
};
/** a swearing bubble: #@$%! (k 0..1 pop) 256 x 160 */
export const fxGrawlix = (p: Pen, k: number, seed = 0) => {
  const g = p.g, s = 0.85 + 0.15 * Math.sin(Math.PI * Math.min(1, k * 2));
  g.save(); g.translate(128, 76); g.scale(s, s); g.translate(-128, -76);
  p.poly([[20, 20], [236, 14], [242, 112], [120, 118], [92, 150], [96, 118], [16, 116]], "#fffdf6", 7);
  const sy = ["#", "@", "$", "%", "&", "!"], cols = ["#d8302a", "#2a6ad8", "#e8a020", "#2a2a2a", "#8a3ad8", "#d8302a"];
  g.font = "900 52px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  for (let i = 0; i < 5; i++) { const ch = sy[(i + seed) % sy.length]; g.fillStyle = cols[(i + seed) % cols.length]; g.fillText(ch, 48 + i * 40, 66 + 6 * Math.sin(i * 2 + seed)); }
  g.restore();
};
/** flying clothes: 0 cap, 1 coat, 2 shirt, 3 tie, 4 sock, 5 boxers (hearts) - 192 x 192 */
export const fxCloth = (p: Pen, kind: number) => {
  const g = p.g;
  if (kind === 0) { p.ell(96, 110, 62, 40, "#4a5a6e", 7, 180, 360); p.poly([[96, 112], [170, 112], [176, 126], [96, 126]], "#3a4a5c", 6); }
  if (kind === 1) { p.poly([[56, 30], [136, 30], [170, 60], [156, 170], [36, 170], [22, 60]], "#8a6a46", 7); p.stroke([[96, 34], [96, 168]], 5, INK); for (const y of [70, 100, 130]) p.ell(104, y, 5, 5, "#d9c99a", 3); }
  if (kind === 2) { p.poly([[60, 34], [132, 34], [166, 64], [148, 82], [140, 74], [140, 168], [52, 168], [52, 74], [44, 82], [26, 64]], "#f2ede1", 7); }
  if (kind === 3) { p.poly([[90, 20], [104, 20], [112, 46], [118, 150], [96, 172], [76, 150], [82, 46]], "#2f4f7a", 6); }
  if (kind === 4) { p.poly([[70, 20], [110, 20], [112, 120], [150, 130], [156, 162], [92, 166], [72, 140]], "#e8e2d4", 6); p.stroke([[70, 34], [110, 34]], 8, "#b8302a"); }
  if (kind === 5) { p.poly([[34, 50], [158, 50], [166, 150], [110, 156], [96, 112], [82, 156], [26, 150]], "#fbf6ee", 7);
    for (const [x, y] of [[60, 80], [120, 78], [52, 128], [140, 126], [96, 70]] as const) { g.fillStyle = "#e8344a"; g.beginPath(); g.moveTo(x, y + 8); g.bezierCurveTo(x - 14, y - 4, x - 6, y - 14, x, y - 4); g.bezierCurveTo(x + 6, y - 14, x + 14, y - 4, x, y + 8); g.fill(); }
    p.poly([[34, 50], [158, 50], [158, 64], [34, 64]], "#e8344a", 5); }
};
