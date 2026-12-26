// The trade items, drawn in the same toon style as the people: flat colours, a soft shade, thick black outlines.
// Each item is a card: small ones are held in the hands, big ones stand on the ground. No text anywhere.
import type { Pen } from "./toon";

export type ItemName = "clip" | "fishpen" | "doorknob" | "stove" | "generator" | "keg" | "beerpaper" | "snowmobile" | "suitcase"
  | "truck" | "record" | "keys" | "guitar" | "globe" | "clapper" | "housekey" | "laptop" | "laptopback" | "snowmobileR";
const INK = "#0c0a0b", LW = 7;
type G = CanvasRenderingContext2D;
const shape = (g: G, path: () => void, fill: string, lw = LW) => { g.beginPath(); path(); g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.lineJoin = "round"; g.lineCap = "round"; g.stroke(); };
const rr = (g: G, x: number, y: number, w: number, h: number, r: number) => { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const ell = (g: G, x: number, y: number, rx: number, ry: number) => g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
const hi = (g: G, x: number, y: number, w: number, h: number, a = 0.35) => { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); rr(g, x, y, w, h, Math.min(w, h) / 2); g.fill(); };

/** the red paperclip: a wire bent in two nested loops (black outline under a red wire) */
const clipPath = (g: G, s: number, ox: number, oy: number) => { const p = (x: number, y: number) => [ox + x * s, oy + y * s];
  g.beginPath(); const pts = [[0.62, 0.78], [0.62, 0.22], [0.5, 0.1], [0.38, 0.22], [0.38, 0.86], [0.5, 0.95], [0.66, 0.86], [0.66, 0.16], [0.5, 0.03], [0.34, 0.16], [0.34, 0.7]];
  const q = pts.map(([x, y]) => p(x, y)); g.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) g.lineTo(q[i][0], q[i][1]); };
const drawClip = (g: G, W: number, H: number) => { const s = Math.min(W, H) * 1.05, ox = (W - s) / 2, oy = (H - s) / 2;
  g.lineJoin = "round"; g.lineCap = "round"; clipPath(g, s, ox, oy); g.strokeStyle = INK; g.lineWidth = s * 0.1; g.stroke(); clipPath(g, s, ox, oy); g.strokeStyle = "#e0201a"; g.lineWidth = s * 0.055; g.stroke();
  clipPath(g, s, ox - s * 0.012, oy - s * 0.012); g.strokeStyle = "rgba(255,190,180,0.55)"; g.lineWidth = s * 0.015; g.stroke(); };

export const ITEM_SIZE: Record<ItemName, [number, number]> = {
  clip: [256, 256], fishpen: [320, 160], doorknob: [256, 256], stove: [320, 256], generator: [360, 300], keg: [280, 360], beerpaper: [220, 280],
  snowmobile: [560, 320], suitcase: [300, 300], truck: [620, 400], record: [280, 280], keys: [240, 240], guitar: [260, 560], globe: [280, 320],
  clapper: [300, 280], housekey: [300, 200], laptop: [400, 300], laptopback: [400, 260], snowmobileR: [560, 320],
};

export const drawItem = (name: ItemName) => (p: Pen) => { const g = (p as unknown as { g: G }).g; const [W, H] = ITEM_SIZE[name];
  switch (name) {
    case "snowmobileR": g.save(); g.translate(W, 0); g.scale(-1, 1); drawItem("snowmobile")(p); g.restore(); break;
    case "clip": drawClip(g, W, H); break;
    case "fishpen": { // an orange fish with a pen nib for a mouth
      shape(g, () => { g.moveTo(60, 80); g.quadraticCurveTo(130, 20, 230, 70); g.lineTo(290, 80); g.lineTo(230, 92); g.quadraticCurveTo(130, 140, 60, 80); }, "#f08a2a");
      shape(g, () => { g.moveTo(64, 80); g.lineTo(18, 40); g.lineTo(30, 80); g.lineTo(18, 120); g.closePath(); }, "#e06a1a");
      shape(g, () => { g.moveTo(230, 70); g.lineTo(300, 80); g.lineTo(230, 92); }, "#c8c8d0", 5);
      for (const x of [110, 145, 180]) { g.strokeStyle = "rgba(160,60,10,0.7)"; g.lineWidth = 4; g.beginPath(); g.arc(x, 80, 18, -1.2, 1.2); g.stroke(); }
      shape(g, () => ell(g, 212, 74, 9, 9), "#ffffff", 4); g.fillStyle = INK; g.beginPath(); ell(g, 214, 74, 4, 4); g.fill(); hi(g, 100, 52, 90, 12); break; }
    case "doorknob": { // a brass knob on a little back plate
      shape(g, () => rr(g, 98, 40, 60, 176, 26), "#a8782a");
      shape(g, () => rr(g, 116, 104, 24, 50, 10), "#8a6020");
      shape(g, () => ell(g, 128, 128, 70, 70), "#d8a838"); g.fillStyle = "rgba(120,70,10,0.35)"; g.beginPath(); g.arc(128, 128, 64, 0.2, 2.6); g.fill(); hi(g, 92, 88, 50, 22, 0.55); break; }
    case "stove": { // a green two-burner camping stove, lid open, a red fuel can
      shape(g, () => rr(g, 30, 40, 220, 70, 8), "#3a7a3a");
      shape(g, () => rr(g, 30, 108, 220, 100, 8), "#2f6a32");
      for (const x of [85, 195]) { shape(g, () => ell(g, x, 150, 34, 14), "#3a3a3a", 5); g.strokeStyle = "#9a9a9a"; g.lineWidth = 3; g.beginPath(); ell(g, x, 150, 22, 8); g.stroke(); }
      shape(g, () => rr(g, 50, 210, 20, 30, 4), "#2a2a2a"); shape(g, () => rr(g, 210, 210, 20, 30, 4), "#2a2a2a");
      shape(g, () => rr(g, 258, 120, 48, 110, 10), "#d0281e"); shape(g, () => rr(g, 270, 104, 24, 18, 4), "#c8c8c8", 5); hi(g, 44, 52, 120, 10); break; }
    case "generator": { // a red portable generator in a black tube frame
      shape(g, () => rr(g, 40, 70, 280, 180, 24), "#d82a1e"); g.fillStyle = "rgba(0,0,0,0.18)"; g.beginPath(); rr(g, 40, 170, 280, 80, 24); g.fill();
      shape(g, () => rr(g, 80, 110, 90, 70, 10), "#2a2a2e", 5); for (let i = 0; i < 4; i++) { g.strokeStyle = "#6a6a70"; g.lineWidth = 4; g.beginPath(); g.moveTo(92, 124 + i * 14); g.lineTo(158, 124 + i * 14); g.stroke(); }
      shape(g, () => ell(g, 240, 150, 30, 30), "#c8c8c8", 5); shape(g, () => ell(g, 240, 150, 12, 12), "#3a3a3a", 4);
      g.lineWidth = 16; g.strokeStyle = INK; g.lineCap = "round"; g.beginPath(); g.moveTo(30, 260); g.lineTo(30, 50); g.lineTo(330, 50); g.lineTo(330, 260); g.stroke();
      g.lineWidth = 8; g.strokeStyle = "#3a3a3e"; g.beginPath(); g.moveTo(30, 260); g.lineTo(30, 50); g.lineTo(330, 50); g.lineTo(330, 260); g.stroke(); hi(g, 60, 80, 150, 14); break; }
    case "keg": { // a steel beer keg
      shape(g, () => rr(g, 50, 60, 180, 270, 30), "#b8bcc4"); g.fillStyle = "rgba(60,70,80,0.25)"; g.beginPath(); rr(g, 160, 60, 70, 270, 30); g.fill();
      for (const y of [120, 270]) { g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.moveTo(50, y); g.lineTo(230, y); g.stroke(); }
      shape(g, () => rr(g, 110, 30, 60, 34, 8), "#8a8e96", 5); hi(g, 70, 80, 22, 220, 0.5); break; }
    case "beerpaper": { // a hand-written promise: a paper with a drawing of a beer mug
      shape(g, () => { g.moveTo(30, 20); g.lineTo(190, 30); g.lineTo(186, 260); g.lineTo(26, 252); g.closePath(); }, "#f6f0dc");
      shape(g, () => rr(g, 62, 100, 70, 100, 8), "#f0b02a", 5); shape(g, () => rr(g, 56, 84, 82, 30, 14), "#ffffff", 5);
      g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.arc(140, 150, 22, -1.4, 1.4); g.stroke();
      g.strokeStyle = "#6a6a70"; g.lineWidth = 4; for (const y of [50, 66, 224, 238]) { g.beginPath(); g.moveTo(48, y); g.lineTo(170, y + 2); g.stroke(); } break; }
    case "snowmobile": { // a yellow and black snowmobile seen from the side
      shape(g, () => { g.moveTo(40, 250); g.lineTo(520, 250); g.quadraticCurveTo(548, 252, 540, 230); g.lineTo(500, 226); g.lineTo(60, 226); g.closePath(); }, "#2a2a2e");
      shape(g, () => { g.moveTo(70, 220); g.lineTo(150, 120); g.lineTo(330, 110); g.lineTo(470, 160); g.lineTo(500, 220); g.closePath(); }, "#f2c21a");
      shape(g, () => { g.moveTo(150, 120); g.lineTo(190, 70); g.lineTo(230, 72); g.lineTo(214, 116); g.closePath(); }, "#a8d4f0", 5);
      shape(g, () => rr(g, 250, 92, 190, 34, 16), "#2a2a2e"); shape(g, () => rr(g, 300, 222, 200, 54, 26), "#3a3a40");
      for (let i = 0; i < 6; i++) { g.fillStyle = "#6a6a70"; g.beginPath(); ell(g, 325 + i * 32, 249, 10, 10); g.fill(); }
      g.lineWidth = 8; g.strokeStyle = INK; g.beginPath(); g.moveTo(100, 220); g.lineTo(100, 268); g.lineTo(20, 270); g.stroke(); hi(g, 160, 136, 180, 12); break; }
    case "suitcase": { // a travel suitcase with stickers and two plane tickets tucked under the strap
      shape(g, () => rr(g, 40, 80, 220, 190, 22), "#b8562a"); shape(g, () => rr(g, 110, 46, 80, 42, 14), "#5a2a14", 6);
      g.fillStyle = "#5a2a14"; g.fillRect(40, 160, 220, 16); g.lineWidth = 5; g.strokeStyle = INK; g.strokeRect(40, 160, 220, 16);
      shape(g, () => ell(g, 90, 120, 22, 16), "#4ab0d8", 4); shape(g, () => rr(g, 170, 200, 54, 36, 8), "#e8d040", 4);
      shape(g, () => { g.moveTo(150, 140); g.lineTo(260, 120); g.lineTo(270, 160); g.lineTo(160, 180); g.closePath(); }, "#ffffff", 5);
      g.fillStyle = "#3a7ac8"; g.fillRect(232, 128, 18, 40); hi(g, 56, 96, 140, 12); break; }
    case "truck": { // a white box truck
      shape(g, () => rr(g, 40, 60, 380, 250, 14), "#f2f2ee"); g.fillStyle = "rgba(60,70,90,0.15)"; g.beginPath(); rr(g, 40, 230, 380, 80, 14); g.fill();
      shape(g, () => { g.moveTo(420, 130); g.lineTo(530, 130); g.lineTo(590, 210); g.lineTo(590, 310); g.lineTo(420, 310); g.closePath(); }, "#e8e8e4");
      shape(g, () => { g.moveTo(440, 148); g.lineTo(520, 148); g.lineTo(566, 210); g.lineTo(440, 210); g.closePath(); }, "#8ac0e0", 5);
      g.fillStyle = "#c8281e"; g.fillRect(40, 250, 380, 18); for (const x of [130, 500]) { shape(g, () => ell(g, x, 320, 46, 46), "#2a2a2e"); shape(g, () => ell(g, x, 320, 18, 18), "#a8a8b0", 5); } hi(g, 60, 80, 300, 14); break; }
    case "record": { // a framed gold record
      shape(g, () => rr(g, 20, 20, 240, 240, 10), "#2a2a30"); shape(g, () => ell(g, 140, 140, 96, 96), "#e8b830");
      for (const r of [80, 64, 48]) { g.strokeStyle = "rgba(140,90,10,0.6)"; g.lineWidth = 3; g.beginPath(); ell(g, 140, 140, r, r); g.stroke(); }
      shape(g, () => ell(g, 140, 140, 24, 24), "#c8281e", 5); g.fillStyle = INK; g.beginPath(); ell(g, 140, 140, 5, 5); g.fill(); hi(g, 80, 74, 60, 18, 0.6); break; }
    case "keys": { // apartment keys on a ring with a little house tag
      g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); ell(g, 90, 70, 34, 34); g.stroke(); g.strokeStyle = "#c8c8d0"; g.lineWidth = 4; g.beginPath(); ell(g, 90, 70, 34, 34); g.stroke();
      shape(g, () => { g.moveTo(120, 88); g.lineTo(200, 170); g.lineTo(186, 184); g.lineTo(172, 172); g.lineTo(160, 184); g.lineTo(106, 104); g.closePath(); }, "#d8b040");
      shape(g, () => { g.moveTo(40, 110); g.lineTo(80, 90); g.lineTo(120, 110); g.lineTo(120, 170); g.lineTo(40, 170); g.closePath(); }, "#4a8ad8"); break; }
    case "guitar": { // a black electric guitar
      shape(g, () => { g.moveTo(130, 300); g.bezierCurveTo(40, 290, 30, 380, 70, 420); g.bezierCurveTo(20, 470, 60, 540, 130, 530); g.bezierCurveTo(200, 540, 240, 470, 190, 420); g.bezierCurveTo(230, 380, 220, 290, 130, 300); }, "#1e1e24");
      shape(g, () => rr(g, 116, 40, 28, 300, 6), "#8a5a2a"); shape(g, () => rr(g, 104, 16, 52, 50, 10), "#1e1e24");
      shape(g, () => rr(g, 100, 400, 60, 22, 4), "#c8c8d0", 4); shape(g, () => rr(g, 100, 450, 60, 22, 4), "#c8c8d0", 4); hi(g, 70, 330, 40, 12, 0.3); break; }
    case "globe": { // a snow globe: a glass ball with a tiny house and snow, on a wooden base
      shape(g, () => { g.moveTo(50, 250); g.lineTo(230, 250); g.lineTo(210, 300); g.lineTo(70, 300); g.closePath(); }, "#7a4a2a");
      g.save(); g.beginPath(); ell(g, 140, 140, 110, 110); g.clip(); g.fillStyle = "#cfe8f8"; g.fillRect(0, 0, 280, 320); g.fillStyle = "#ffffff"; g.beginPath(); ell(g, 140, 230, 120, 40); g.fill();
      shape(g, () => rr(g, 104, 150, 72, 60, 4), "#c8402a", 5); shape(g, () => { g.moveTo(94, 154); g.lineTo(140, 112); g.lineTo(186, 154); g.closePath(); }, "#5a3a2a", 5);
      g.fillStyle = "#ffffff"; for (let i = 0; i < 26; i++) { const a = i * 2.39, r = 20 + (i * 37) % 80; g.beginPath(); ell(g, 140 + Math.cos(a) * r, 120 + Math.sin(a) * r * 0.8, 4, 4); g.fill(); } g.restore();
      g.lineWidth = LW; g.strokeStyle = INK; g.beginPath(); ell(g, 140, 140, 110, 110); g.stroke(); hi(g, 70, 70, 50, 18, 0.7); break; }
    case "clapper": { // a film clapperboard (no writing)
      shape(g, () => rr(g, 30, 100, 240, 160, 8), "#2a2a30"); g.fillStyle = "#f2f2ee"; for (const y of [140, 180, 220]) g.fillRect(50, y, 200, 6);
      g.save(); g.translate(30, 96); g.rotate(-0.28); shape(g, () => rr(g, 0, -40, 240, 40, 6), "#f2f2ee"); g.fillStyle = INK; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(10 + i * 40, -40); g.lineTo(34 + i * 40, -40); g.lineTo(14 + i * 40, 0); g.lineTo(-10 + i * 40, 0); g.closePath(); g.fill(); } g.restore(); break; }
    case "housekey": { // a big golden key with a red ribbon
      shape(g, () => ell(g, 80, 100, 54, 54), "#e8b830"); shape(g, () => ell(g, 80, 100, 22, 22), "#ffffff", 5);
      shape(g, () => { g.moveTo(130, 88); g.lineTo(280, 88); g.lineTo(280, 112); g.lineTo(250, 112); g.lineTo(250, 140); g.lineTo(228, 140); g.lineTo(228, 112); g.lineTo(200, 112); g.lineTo(200, 132); g.lineTo(180, 132); g.lineTo(180, 112); g.lineTo(130, 112); g.closePath(); }, "#e8b830");
      shape(g, () => { g.moveTo(40, 60); g.lineTo(20, 20); g.lineTo(56, 44); g.closePath(); }, "#c8281e", 5); hi(g, 50, 66, 40, 12, 0.55); break; }
    case "laptop": { // an open laptop seen from the front: screen with the paperclip photo
      shape(g, () => rr(g, 40, 20, 320, 210, 14), "#2a2a30"); g.fillStyle = "#f4f6fa"; g.fillRect(60, 40, 280, 170);
      g.fillStyle = "#dde3ee"; g.fillRect(60, 40, 280, 26); g.fillStyle = "#3a7ac8"; g.fillRect(70, 48, 40, 10);
      g.fillStyle = "#ffffff"; g.fillRect(80, 80, 120, 110); g.strokeStyle = "#b8c0cc"; g.lineWidth = 3; g.strokeRect(80, 80, 120, 110);
      g.save(); g.translate(100, 90); g.scale(0.36, 0.36); drawClip(g, 256, 256); g.restore();
      g.fillStyle = "#c8ced8"; for (const y of [92, 112, 132]) g.fillRect(216, y, 108, 10); g.fillStyle = "#e0201a"; g.fillRect(216, 162, 70, 22);
      shape(g, () => { g.moveTo(10, 236); g.lineTo(390, 236); g.lineTo(370, 266); g.lineTo(30, 266); g.closePath(); }, "#b8bcc4"); break; }
    case "laptopback": { // the laptop seen from behind: the grey lid with a red paperclip sticker
      shape(g, () => rr(g, 40, 20, 320, 210, 14), "#c8ccd4"); g.fillStyle = "rgba(60,70,90,0.15)"; g.beginPath(); rr(g, 220, 20, 140, 210, 14); g.fill();
      g.save(); g.translate(170, 95); g.scale(0.24, 0.24); drawClip(g, 256, 256); g.restore();
      shape(g, () => { g.moveTo(20, 230); g.lineTo(380, 230); g.lineTo(380, 246); g.lineTo(20, 246); g.closePath(); }, "#9aa0a8"); break; }
  }
};
