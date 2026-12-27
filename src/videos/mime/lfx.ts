// Effects drawn for the lawn-chair short (ink cartoon cards, same Pen as the cast).
import { Pen, INK } from "./toon";
type P2 = [number, number];
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

/** coffee spat at the lens (600 x 600): a brown fan of spray + droplets flying outward; t 0..1 */
export const fxSpray = (p: Pen, t: number) => {
  const c: P2 = [300, 330], g = p.g, e = Math.min(1, 0.35 + t * 1.2);
  // the fan
  const pts: P2[] = [c];
  for (let i = 0; i <= 12; i++) { const a = -2.6 + (i / 12) * 2.2, r = (150 + 70 * hh(i, 2)) * e; pts.push([c[0] + r * Math.cos(a) * 1.25, c[1] + r * Math.sin(a) * 0.55 + 60 * e]); }
  if (t < 0.7) p.poly(pts.map(([x, y]) => [x, y]), `rgba(122,74,38,${(0.9 * (1 - t)).toFixed(3)})`, 6 * (1 - t));
  // droplets
  for (let i = 0; i < 26; i++) {
    const a = -2.9 + 2.9 * hh(i, 1), d = (60 + 230 * hh(i, 3)) * (0.3 + 1.1 * t), r = (6 + 16 * hh(i, 4)) * (1 - 0.4 * t);
    const x = c[0] + d * Math.cos(a) * 1.15, y = c[1] + d * Math.sin(a) * 0.7 + 260 * t * t * hh(i, 5);
    p.ell(x, y, r, r * 1.15, i % 3 ? "#7a4a26" : "#a86a3a", 4);
  }
  g.globalAlpha = 1;
};
/** a white coffee mug held up (200 x 200) */
export const fxMug = (p: Pen) => {
  p.poly([[50, 50], [130, 50], [124, 170], [56, 170]], "#f4f1ea", 8);
  p.ell(90, 50, 40, 10, "#5a3418", 6);
  p.ell(146, 108, 26, 30, null, 10);
};
/** rope snapping (400 x 400): two frayed ends flying apart + a white pop */
export const fxSnap = (p: Pen, t: number) => {
  const c = 200, d = 40 + 140 * t;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2, r0 = 30 + 10 * t, r1 = r0 + 70 * (1 - t);
    p.line([[c + r0 * Math.cos(a), c + r0 * Math.sin(a)], [c + r1 * Math.cos(a), c + r1 * Math.sin(a)]], "#fff6c8", 10 * (1 - t) + 2); }
  for (const s of [-1, 1]) { const x = c + s * d; p.line([[x, c], [x + s * 30, c - 18 * s]], "#c9b48a", 14); for (let k = 0; k < 3; k++) p.line([[x, c], [x - s * 16, c - 18 + 18 * k]], "#c9b48a", 5); }
};
/** speed streaks (400 x 800): vertical lines rushing (k = scroll phase) */
export const fxSpeed = (p: Pen, k: number) => {
  for (let i = 0; i < 14; i++) { const x = 20 + 360 * hh(i, 1), l = 120 + 260 * hh(i, 2), y = (((hh(i, 3) * 800 + k * 2400) % 1100) + 1100) % 1100 - 200;
    p.g.strokeStyle = `rgba(255,255,255,${(0.35 + 0.5 * hh(i, 4)).toFixed(2)})`; p.g.lineWidth = 3 + 6 * hh(i, 5); p.g.lineCap = "round";
    p.g.beginPath(); p.g.moveTo(x, y); p.g.lineTo(x, y + l); p.g.stroke(); }
};
/** his glasses tumbling away (300 x 160), rotated by rot (turns) */
export const fxGlasses = (p: Pen, rot: number) => {
  p.rot = [rot * Math.PI * 2, 150, 80];
  p.ell(90, 80, 46, 40, "rgba(220,235,255,0.35)", 10); p.ell(210, 80, 46, 40, "rgba(220,235,255,0.35)", 10);
  p.line([[134, 72], [166, 72]], INK, 8, false); p.line([[44, 72], [12, 60]], INK, 7, false); p.line([[256, 72], [288, 60]], INK, 7, false);
  p.rot = null;
};
/** frost (400 x 400): icicles on a bar + snow sparkles (k = shimmer) */
export const fxFrost = (p: Pen, k: number) => {
  for (let i = 0; i < 9; i++) { const x = 30 + 340 * hh(i, 7), y = 30 + 340 * hh(i, 8), r = 10 + 8 * Math.sin(k * 6 + i);
    p.line([[x - r, y], [x + r, y]], "#ffffff", 5, false); p.line([[x, y - r], [x, y + r]], "#ffffff", 5, false); }
};
/** electric arcs (500 x 300, soft card): crackling cyan-white bolts along a wire + sparks flying off (seed = frame) */
export const fxZap = (p: Pen, seed: number) => {
  const g = p.g, bolt = (x0: number, y0: number, x1: number, y1: number, k: number, w: number) => {
    const pts: P2[] = []; const n = 9;
    for (let i = 0; i <= n; i++) { const u = i / n, j = i === 0 || i === n ? 0 : (hh(seed * 13 + k, i) - 0.5) * 70; pts.push([x0 + (x1 - x0) * u + j * 0.3, y0 + (y1 - y0) * u + j]); }
    g.lineCap = "round"; g.lineJoin = "round";
    for (const [col, lw, blur] of [["rgba(120,210,255,0.55)", w * 3.2, 18], ["#bfefff", w * 1.5, 8], ["#ffffff", w * 0.6, 0]] as const) {
      g.shadowColor = "#7fd8ff"; g.shadowBlur = blur; g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
    g.shadowBlur = 0;
  };
  bolt(20, 150, 250, 140 + 40 * (hh(seed, 1) - 0.5), 1, 5); bolt(250, 140, 480, 150, 2, 5);
  bolt(250, 140, 180 + 140 * hh(seed, 3), 40, 3, 3); bolt(250, 140, 150 + 200 * hh(seed, 4), 270, 4, 3);
  // the hot spot + sparks
  const gr = g.createRadialGradient(250, 140, 0, 250, 140, 70); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(170,230,255,0.8)"); gr.addColorStop(1, "rgba(120,200,255,0)");
  g.fillStyle = gr; g.beginPath(); g.arc(250, 140, 70, 0, 7); g.fill();
  for (let i = 0; i < 14; i++) { const a = hh(seed * 7, i) * Math.PI * 2, d = 40 + 160 * hh(seed * 3, i), x = 250 + d * Math.cos(a), y = 140 + d * 0.6 * Math.sin(a) + 30 * hh(seed, i + 20);
    g.fillStyle = i % 3 ? "#fff3a0" : "#ffffff"; g.beginPath(); g.arc(x, y, 3 + 4 * hh(seed, i + 40), 0, 7); g.fill(); }
};
/** a balloon bursting (600 x 600): burst star + latex shreds flying out */
export const fxPop = (p: Pen, t: number) => {
  const c = 300, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.13 * (i % 2), r0 = 50, r1 = 90 + 200 * e * (0.7 + 0.3 * (i % 2));
    p.poly([[c + r0 * Math.cos(a + 0.24), c + r0 * Math.sin(a + 0.24)], [c + r1 * Math.cos(a), c + r1 * Math.sin(a)], [c + r0 * Math.cos(a - 0.24), c + r0 * Math.sin(a - 0.24)]], i % 2 ? "#ffd84a" : "#fff3b0", Math.max(4, 9 * (1 - t))); }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.5, d = 60 + 220 * e, x = c + d * Math.cos(a), y = c + d * Math.sin(a) + 120 * t * t;
    p.poly([[x - 18, y - 6], [x + 6, y - 14], [x + 20, y + 4], [x - 4, y + 16]], "#e8d6b0", 5); }
  if (t < 0.6) p.ell(c, c, 95 * (1.3 - t), 95 * (1.3 - t), "#ffffff", 9);
};
/** a jet far off with its contrail (600 x 200): flying right to left */
export const fxJetFar = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(120, 0, 600, 0); gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(120, 92, 480, 9); g.fillRect(120, 104, 480, 7);
  p.poly([[40, 100], [70, 92], [140, 94], [150, 100], [140, 106], [70, 108]], "#f4f6fa", 4);
  p.poly([[90, 100], [118, 70], [128, 70], [112, 100]], "#e4e8f0", 3); p.poly([[90, 100], [118, 130], [128, 130], [112, 100]], "#e4e8f0", 3);
  p.poly([[136, 96], [150, 78], [156, 78], [150, 98]], "#e4e8f0", 3);
};
/** a gull / bird silhouette (200 x 120), flap 0..1 */
export const fxBird = (p: Pen, t: number) => {
  const a = 20 * Math.sin(t * Math.PI * 2);
  p.line([[20, 66 - a], [70, 48 + a * 0.3], [100, 64]], INK, 9, false);
  p.line([[180, 66 - a], [130, 48 + a * 0.3], [100, 64]], INK, 9, false);
};
/** breath fog (300 x 300), t 0..1 */
export const fxBreath = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) { const a = -0.4 + i * 0.25, d = 30 + 120 * t, r = (26 + 12 * (i % 2)) * (0.6 + 0.8 * t);
    p.ell(80 + d * Math.cos(a), 150 + d * 0.5 * Math.sin(a), r, r * 0.8, `rgba(240,248,255,${(0.75 * (1 - t)).toFixed(3)})`, 0); }
};
/** wind lines streaming past (500 x 300) */
export const fxWind = (p: Pen, k: number) => {
  p.g.strokeStyle = "rgba(255,255,255,0.8)"; p.g.lineCap = "round";
  for (let i = 0; i < 5; i++) { const y = 40 + 55 * i, x = ((k * 900 + 220 * hh(i, 1)) % 700) - 200; p.g.lineWidth = 5; p.g.beginPath(); p.g.moveTo(x, y); p.g.bezierCurveTo(x + 80, y - 20, x + 160, y + 20, x + 240, y); p.g.stroke(); }
};
/** "!" over a head (160 x 240) */
export const fxBang = (p: Pen, t: number) => {
  const s = t < 0.3 ? 0.6 + 1.6 * t : 1;
  p.poly([[80 - 22 * s, 30], [80 + 22 * s, 30], [80 + 12 * s, 30 + 130 * s], [80 - 12 * s, 30 + 130 * s]], "#ffd84a", 8);
  p.ell(80, 30 + 160 * s + 14, 18 * s, 18 * s, "#ffd84a", 8);
};
/** a muzzle flash (400 x 400) */
export const fxMuzzle = (p: Pen, k: number) => {
  const g = p.g, c = 200, R = 170 - k * 30;
  for (const [col, s] of [["#ff9a2a", 1], ["#ffd84a", 0.72], ["#fffbe6", 0.4]] as const) {
    g.fillStyle = col; g.beginPath();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + k, rr = (i % 4 === 0 ? R : i % 2 === 0 ? R * 0.5 : 40) * s; const x = c + Math.cos(a) * rr, y = c + Math.sin(a) * rr; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath(); g.fill();
  }
};

/** icicles hanging from a moustache (300 x 160): pale blue, glassy highlight */
export const fxIcicles = (p: Pen) => {
  const xs = [70, 105, 140, 165, 195, 228], hs = [70, 120, 95, 140, 85, 60];
  xs.forEach((x, i) => { p.poly([[x - 14, 8], [x + 14, 8], [x + 1, 8 + hs[i]]], "#dff2ff", 4); p.line([[x - 4, 14], [x - 1, 8 + hs[i] * 0.6]], "#ffffff", 4, false); });
};
/** coffee splattered on a window (600 x 600, seen through the glass): blobs burst out over ~4 frames, then drips crawl down */
export const fxSplat = (p: Pen, t: number) => {
  const g = p.g, hh2 = (i: number, s: number) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
  const burst = Math.min(1, t * 6), run = Math.max(0, t - 0.12);
  g.save(); g.globalAlpha = 0.92;
  // the main splat
  g.fillStyle = "#6b3f1d"; g.beginPath();
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, r = (70 + 55 * hh2(i, 1)) * burst; const x = 300 + Math.cos(a) * r * 1.15, y = 250 + Math.sin(a) * r * 0.85; i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.closePath(); g.fill();
  // flung droplets
  for (let i = 0; i < 22; i++) { const a = hh2(i, 2) * Math.PI * 2, d = (110 + 150 * hh2(i, 3)) * burst, s = 6 + 16 * hh2(i, 4);
    g.beginPath(); g.ellipse(300 + Math.cos(a) * d * 1.1, 250 + Math.sin(a) * d * 0.8, s, s * 0.9, 0, 0, 7); g.fill(); }
  // drips running down the glass
  for (let i = 0; i < 7; i++) { const x = 220 + 160 * hh2(i, 5), len = run * (120 + 160 * hh2(i, 6)), w = 7 + 7 * hh2(i, 7);
    g.fillRect(x - w / 2, 270, w, len); g.beginPath(); g.ellipse(x, 270 + len, w * 0.8, w, 0, 0, 7); g.fill(); }
  // a lighter sheen so it reads as liquid on glass
  g.fillStyle = "rgba(200,150,100,0.45)"; g.beginPath(); g.ellipse(270, 220, 40 * burst, 16 * burst, -0.4, 0, 7); g.fill();
  g.restore();
};
/** the pilot's near arm (navy sleeve) holding a coffee mug BY ITS HANDLE, profile facing LEFT (400 x 400 canvas).
 *  Elbow down, forearm up, fingers through the handle (the mug itself is the 3D model in world.ts).
 *  k = 0: mug held just under the chin; k = 1: rim on the lips. */
export const fxSip = (p: Pen, k: number) => {
  const e = k * k * (3 - 2 * k);
  const mx = 150 - 38 * e, my = 300 - 150 * e;          // the 3D mug's anchor (matches world.ts)
  const hx = mx + 92, hy = my - 68 + 100 * e;                      // the handle side of the 3D mug: the hand wraps it
  const sh: P2 = [380, 470], el: P2 = [322 - 10 * e, 438 - 14 * e];
  p.line([sh, el, [hx + 16, hy + 18]], "#1f2a44", 46);
  p.ell(hx + 8, hy + 6, 24, 21, "#e9c9a6", 6);             // the fist around the handle
  p.ell(hx - 8, hy - 6, 9, 7, "#e9c9a6", 5);               // the index finger hooked through it
};
