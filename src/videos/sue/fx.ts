// small drawn props for the lawsuit story, in the cast's ink style
import { Pen } from "./toon";
/** handcuffs (220 x 120) */
export const fxCuffs = (p: Pen) => { p.ell(60, 60, 42, 40, null, 12); p.ell(160, 60, 42, 40, null, 12); p.g.strokeStyle = "#c8ccd2"; p.g.lineWidth = 7; p.g.beginPath(); p.g.arc(60, 60, 42, 0, 7); p.g.stroke(); p.g.beginPath(); p.g.arc(160, 60, 42, 0, 7); p.g.stroke(); p.stroke([[100, 60], [120, 60]], 10, "#c8ccd2"); };
/** a page of handwriting (160 x 210) */
export const fxPage = (p: Pen, i: number) => { p.poly([[8, 8], [152, 8], [152, 202], [8, 202]], "#f6f2e4", 5); for (let k = 0; k < 9; k++) { const w = 90 + ((i * 37 + k * 23) % 40); p.stroke([[22, 34 + k * 19], [22 + w, 32 + k * 19 + ((k + i) % 3) - 1]], 4, "#3a4a8a"); } };
/** a dollar bill (220 x 100) */
export const fxBill = (p: Pen) => { p.poly([[6, 6], [214, 6], [214, 94], [6, 94]], "#8fc48a", 5); p.ell(110, 50, 30, 30, "#b8e0b0", 4); p.g.fillStyle = "#2a5a2a"; p.g.font = "bold 40px Georgia"; p.g.textAlign = "center"; p.g.textBaseline = "middle"; p.g.fillText("$", 110, 52); p.g.font = "bold 24px Georgia"; p.g.fillText("1", 30, 26); p.g.fillText("1", 190, 74); };
/** a little moth (160 x 120), flap 0..1 */
export const fxMoth = (p: Pen, flap: number) => { const a = 20 + 30 * flap; p.poly([[80, 60], [80 - a * 1.6, 20], [80 - a * 1.8, 80]], "#cbbf9e", 4); p.poly([[80, 60], [80 + a * 1.6, 20], [80 + a * 1.8, 80]], "#cbbf9e", 4); p.ell(80, 62, 10, 26, "#8a7a5a", 4); p.stroke([[76, 38], [64, 20]], 3); p.stroke([[84, 38], [96, 20]], 3); };
/** tally marks scratched on a wall (400 x 260): n marks */
export const fxTally = (p: Pen, n: number) => { const g = p.g; g.strokeStyle = "rgba(40,36,30,0.85)"; g.lineWidth = 7; g.lineCap = "round";
  for (let i = 0; i < n; i++) { const grp = Math.floor(i / 5), k = i % 5, row = Math.floor(grp / 4), col = grp % 4, x0 = 20 + col * 95, y0 = 20 + row * 80;
    g.beginPath(); if (k < 4) { g.moveTo(x0 + k * 16, y0); g.lineTo(x0 + k * 16 + 3, y0 + 62); } else { g.moveTo(x0 - 6, y0 + 50); g.lineTo(x0 + 62, y0 + 10); } g.stroke(); } };
