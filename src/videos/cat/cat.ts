// Stubbs, the ginger cat mayor, and the dog, drawn in the cast's ink style.
// fxCat: 600 x 700 canvas, front view, paws at the bottom. Stubbs was part Manx, so only a stub of a tail.
// fxDog: 700 x 500 canvas, side view facing right, feet at the bottom; run 0..1 is the gallop phase.
import { Pen } from "./toon";
const FUR = "#e8973a", FUR2 = "#c9762a", STRIPE = "#b8621e", CREAM = "#f6dcb0", NOSE = "#e8828a", INKC = "#14100e";
export type CatLook = {
  pose?: "sit" | "loaf" | "stretch";
  eyes?: "open" | "half" | "closed" | "wide";
  mouth?: "flat" | "smile" | "open" | "frown";
  bandage?: boolean; tie?: boolean; look?: number; blink?: number; ear?: number;
};
export const fxCat = (p: Pen, o: CatLook = {}) => {
  const sw = 6, pose = o.pose ?? "sit", look = o.look ?? 0;
  if (pose === "loaf") { // curled up asleep: a round loaf, head resting on the paws, tail stub
    p.ell(300, 560, 230, 120, FUR, sw);
    for (const x of [200, 260, 330, 390]) p.arc(x, 520, 26, 60, 200, 340, 7, STRIPE);
    p.ell(470, 590, 40, 26, FUR2, sw);
    // head lying on the front paws
    p.ell(210, 600, 48, 26, CREAM, sw); p.ell(300, 606, 48, 26, CREAM, sw);
    p.poly([[150, 480], [178, 390], [222, 462]], FUR, sw); p.poly([[290, 462], [334, 390], [356, 480]], FUR, sw);
    p.poly([[172, 470], [184, 420], [206, 462]], NOSE, 0); p.poly([[306, 462], [328, 420], [340, 470]], NOSE, 0);
    p.ell(255, 520, 112, 92, FUR, sw);
    for (const x of [225, 255, 285]) p.stroke([[x, 440], [x + (x - 255) * 0.2, 470]], 7, STRIPE);
    p.arc(215, 530, 22, 10, 10, 170, 6, INKC); p.arc(295, 530, 22, 10, 10, 170, 6, INKC);
    p.ell(255, 562, 12, 8, NOSE, 3);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) p.stroke([[255 + s * 40, 566 + k * 9], [255 + s * 110, 556 + k * 16]], 3, INKC);
    return;
  }
  const st = pose === "stretch" ? 1 : 0;
  // body: a sitting pear (taller when stretched mid-jump)
  const by = 480 - 60 * st;
  p.poly([[300, 300 - 40 * st], [392, 360], [430, 520], [420, 660], [180, 660], [170, 520], [208, 360]], FUR, sw);
  p.poly([[300, 380], [350, 430], [360, 560], [300, 640], [240, 560], [250, 430]], CREAM, 0);
  for (const [x, s] of [[200, 1], [400, -1]] as const) for (let k = 0; k < 3; k++) p.stroke([[x, by + k * 46], [x + s * 46, by + 10 + k * 46]], 8, STRIPE);
  // tail stub
  p.ell(436, 640, 34, 22, FUR2, sw);
  // front paws (+ a cast on one leg after the dog)
  p.poly([[238, 560], [270, 560], [272, 660], [236, 660]], FUR, sw); p.poly([[330, 560], [362, 560], [364, 660], [328, 660]], o.bandage ? "#f4f4f0" : FUR, sw);
  p.ell(252, 664, 34, 20, CREAM, sw); p.ell(348, 664, 34, 20, o.bandage ? "#f4f4f0" : CREAM, sw);
  if (o.bandage) for (const y of [585, 615, 640]) p.stroke([[330, y], [362, y - 6]], 3, "#c8c8c0");
  if (o.tie) { p.poly([[284, 330], [316, 330], [306, 350], [294, 350]], "#2a4a9a", 4); p.poly([[294, 350], [306, 350], [318, 440], [300, 462], [282, 440]], "#2a4a9a", 4); }
  // head
  const hx = 300 + 18 * look, hy = 230 - 50 * st;
  const ear = (o.ear ?? 0) * 0.3;
  p.poly([[hx - 128, hy - 20], [hx - 112 - 10 * ear, hy - 150], [hx - 40, hy - 92]], FUR, sw); p.poly([[hx + 40, hy - 92], [hx + 112, hy - 150], [hx + 128, hy - 20]], FUR, sw);
  p.poly([[hx - 106, hy - 40], [hx - 100, hy - 118], [hx - 60, hy - 88]], NOSE, 0); p.poly([[hx + 60, hy - 88], [hx + 100, hy - 118], [hx + 106, hy - 40]], NOSE, 0);
  p.ell(hx, hy, 140, 118, FUR, sw);
  for (const x of [-30, 0, 30]) p.stroke([[hx + x, hy - 112], [hx + x * 1.2, hy - 76]], 8, STRIPE);
  p.stroke([[hx - 138, hy + 10], [hx - 104, hy + 4]], 7, STRIPE); p.stroke([[hx + 138, hy + 10], [hx + 104, hy + 4]], 7, STRIPE);
  p.ell(hx, hy + 50, 70, 46, CREAM, 0);
  // eyes
  const ex = 52, ey = hy - 8, eyes = (o.blink ?? 0) > 0.5 ? "closed" : o.eyes ?? "open";
  if (eyes === "closed") { p.arc(hx - ex, ey + 4, 24, 12, 10, 170, 6, INKC); p.arc(hx + ex, ey + 4, 24, 12, 10, 170, 6, INKC); }
  else {
    const r = eyes === "wide" ? 34 : 28;
    for (const s of [-1, 1]) {
      p.ell(hx + s * ex, ey, r, eyes === "half" ? r * 0.55 : r, "#d8e86a", 5);
      p.ell(hx + s * ex + 4 * look, ey + (eyes === "half" ? 2 : 0), eyes === "wide" ? 7 : 9, eyes === "half" ? 11 : 20, INKC, 0);
      p.dot(hx + s * ex + 6 + 4 * look, ey - (eyes === "half" ? 3 : 8), 4, "#ffffff");
      if (eyes === "half") p.stroke([[hx + s * ex - r, ey - r * 0.35], [hx + s * ex + r, ey - r * 0.35]], 7, INKC);
    }
  }
  // nose, mouth, whiskers
  p.poly([[hx - 14, hy + 30], [hx + 14, hy + 30], [hx, hy + 44]], NOSE, 3);
  const m = o.mouth ?? "flat";
  if (m === "open") { p.ell(hx, hy + 70, 22, 20, "#7a2a2a", 5); p.ell(hx, hy + 78, 12, 7, "#e8828a", 0); }
  else if (m === "smile") { p.arc(hx - 16, hy + 50, 16, 12, 10, 170, 5, INKC); p.arc(hx + 16, hy + 50, 16, 12, 10, 170, 5, INKC); }
  else if (m === "frown") { p.arc(hx, hy + 74, 22, 12, 200, 340, 5, INKC); }
  else { p.stroke([[hx, hy + 44], [hx, hy + 56]], 5, INKC); p.stroke([[hx - 18, hy + 60], [hx, hy + 56], [hx + 18, hy + 60]], 5, INKC); }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) p.stroke([[hx + s * 46, hy + 44 + k * 10], [hx + s * 132, hy + 30 + k * 18]], 3, INKC);
  if (o.bandage) { p.poly([[hx - 140, hy - 64], [hx + 140, hy - 64], [hx + 136, hy - 30], [hx - 136, hy - 30]], "#f4f4f0", 4); p.poly([[hx + 96, hy - 70], [hx + 136, hy - 96], [hx + 146, hy - 60]], "#f4f4f0", 4); }
};

const DFUR = "#8a5a32", DFUR2 = "#6a4224", DBELLY = "#d8b88a";
export const fxDog = (p: Pen, run: number, mad = 1) => {
  const sw = 6, ph = run * Math.PI * 2, a = Math.sin(ph), b = Math.cos(ph);
  // legs: gallop (front pair and back pair swing opposite)
  const leg = (x: number, sw0: number, col: string) => p.line([[x, 300], [x + 40 * sw0, 410], [x + 55 * sw0, 470]], col, 30);
  leg(200, -a, DFUR2); leg(470, a, DFUR2); leg(230, -b * 0.8, DFUR); leg(500, b * 0.8, DFUR);
  // tail up
  p.line([[150, 240], [100, 180 - 20 * a], [90, 130 - 30 * a]], DFUR, 26);
  // body
  p.ell(340, 280, 210, 90, DFUR, sw); p.ell(350, 320, 150, 45, DBELLY, 0);
  // head with snout, ear back, angry brow, teeth
  p.ell(560, 200, 80, 70, DFUR, sw);
  p.poly([[600, 190], [690, 210], [688, 262], [600, 260]], DFUR, sw);
  p.ell(688, 214, 16, 12, INKC, 0);
  p.poly([[520, 150], [480, 110], [470, 200]], DFUR2, sw);
  p.dot(585, 180, 10, INKC); p.dot(588, 176, 3.5, "#ffffff");
  if (mad) { p.stroke([[560, 158], [610, 172]], 8, INKC); p.poly([[620, 250], [684, 248], [680, 266], [624, 268]], "#ffffff", 4); p.stroke([[636, 250], [636, 266]], 3, INKC); p.stroke([[652, 249], [652, 266]], 3, INKC); p.stroke([[668, 249], [668, 266]], 3, INKC); }
  p.poly([[500, 240], [560, 250], [556, 270], [498, 262]], "#c8283a", 4);
};

/** a cartoon poof of smoke (300 x 300), k 0..1 grows and fades */
export const fxPoof = (p: Pen, k: number) => {
  const g = p.g; g.globalAlpha = Math.max(0, 1 - k * k);
  for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 40 + 60 * k; p.ell(150 + Math.cos(a) * r, 150 + Math.sin(a) * r * 0.8, 46 + 30 * k, 40 + 26 * k, "#f2efe8", 5); }
  g.globalAlpha = 1;
};
/** a glowing light bulb (200 x 260) */
export const fxBulb = (p: Pen, on: number) => {
  if (on > 0.5) for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i - 3.5) * 0.36; p.stroke([[100 + Math.cos(a) * 92, 100 + Math.sin(a) * 92], [100 + Math.cos(a) * 118, 100 + Math.sin(a) * 118]], 9, "#ffd84a"); }
  p.ell(100, 100, 62, 66, on > 0.5 ? "#fff4a8" : "#e8e8e0", 7);
  p.poly([[74, 160], [126, 160], [122, 210], [78, 210]], "#9a9aa0", 6); p.stroke([[78, 176], [122, 176]], 5); p.stroke([[78, 192], [122, 192]], 5);
  p.stroke([[86, 150], [92, 112], [100, 124], [108, 112], [114, 150]], 5, "#b8862a");
};
/** sleeping Zzz (200 x 200) */
export const fxZzz = (p: Pen, t: number) => {
  const g = p.g; g.font = `900 70px "Inter", Arial, sans-serif`; g.textAlign = "center"; g.lineWidth = 10; g.strokeStyle = "#14100e"; g.fillStyle = "#ffffff";
  for (let i = 0; i < 3; i++) { const u = (t + i / 3) % 1; g.globalAlpha = Math.sin(u * Math.PI); const s = 0.6 + 0.6 * u; g.save(); g.translate(60 + 90 * u, 180 - 150 * u); g.scale(s, s); g.strokeText("Z", 0, 0); g.fillText("Z", 0, 0); g.restore(); }
  g.globalAlpha = 1;
};
/** a cartoon fight cloud (500 x 400): dust balls with a paw and stars poking out */
export const fxScuffle = (p: Pen, t: number) => {
  for (let i = 0; i < 11; i++) { const a = i * 0.57 + t * 3, r = 120 + 18 * Math.sin(t * 9 + i); p.ell(250 + Math.cos(a) * r, 210 + Math.sin(a) * r * 0.6, 70, 58, "#e8dcc6", 5); }
  p.ell(250, 210, 140, 110, "#efe6d2", 0);
  const g = p.g; g.font = `900 64px "Inter", Arial, sans-serif`; g.fillStyle = "#f6c21a"; g.strokeStyle = "#14100e"; g.lineWidth = 8;
  for (const [x, y] of [[150, 90], [370, 120], [300, 330]]) { g.strokeText("*", x, y + 10 * Math.sin(t * 12 + x)); g.fillText("*", x, y + 10 * Math.sin(t * 12 + x)); }
  p.line([[330, 200], [420, 180 + 20 * Math.sin(t * 20)]], "#e8973a", 26); p.line([[180, 230], [90, 250 + 20 * Math.cos(t * 18)]], "#8a5a32", 30);
};
/** a get-well letter / donation envelope (200 x 140) */
export const fxLetter = (p: Pen, i: number) => {
  const cols = ["#f4f0e4", "#ffe8ef", "#e8f2ff", "#f2ffe8"];
  p.poly([[10, 10], [190, 10], [190, 130], [10, 130]], cols[i % 4], 5); p.stroke([[10, 10], [100, 76], [190, 10]], 5);
  p.ell(100, 92, 16, 14, "#e8423a", 0); p.ell(88, 84, 10, 10, "#e8423a", 0); p.ell(112, 84, 10, 10, "#e8423a", 0); p.poly([[80, 90], [120, 90], [100, 112]], "#e8423a", 0);
};
