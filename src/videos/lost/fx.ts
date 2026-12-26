// small drawn props for the search-party story, in the cast's ink style
import { Pen } from "./toon";
/** a shout bubble with text (520 x 200) */
export const fxShout = (p: Pen, text: string) => { const pts: [number, number][] = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r = i % 2 ? 1 : 1.16; pts.push([260 + Math.cos(a) * 240 * r, 96 + Math.sin(a) * 78 * r]); }
  p.poly(pts, "#ffffff", 6); p.g.fillStyle = "#1a1410"; p.g.font = "900 70px 'Arial Black', Impact, sans-serif"; p.g.textAlign = "center"; p.g.textBaseline = "middle"; p.g.fillText(text, 260, 100); };
/** cold-sweat drops (200 x 200), k = time */
export const fxSweat = (p: Pen, k: number) => { for (let i = 0; i < 4; i++) { const u = (k + i / 4) % 1, x = 30 + i * 46, y = 30 + 130 * u; p.g.globalAlpha = 1 - u; p.poly([[x, y - 26], [x + 14, y], [x, y + 10], [x - 14, y]], "#9fd4ff", 4); } p.g.globalAlpha = 1; };
/** a flashlight in a hand (120 x 60) with a soft beam cone (drawn soft) */
export const fxBeam = (p: Pen) => { const g = p.g, gr = g.createLinearGradient(0, 0, 400, 0); gr.addColorStop(0, "rgba(255,244,200,0.55)"); gr.addColorStop(1, "rgba(255,244,200,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(10, 60); g.lineTo(400, 0); g.lineTo(400, 120); g.closePath(); g.fill(); };
/** a "?" (140 x 200) */
export const fxQ = (p: Pen) => { p.g.font = "900 180px 'Arial Black', Impact, sans-serif"; p.g.textAlign = "center"; p.g.lineWidth = 12; p.g.strokeStyle = "#1a1410"; p.g.fillStyle = "#ffd84a"; p.g.strokeText("?", 70, 170); p.g.fillText("?", 70, 170); };
/** a "!" (140 x 200) */
export const fxBang = (p: Pen) => { p.g.font = "900 180px 'Arial Black', Impact, sans-serif"; p.g.textAlign = "center"; p.g.lineWidth = 12; p.g.strokeStyle = "#1a1410"; p.g.fillStyle = "#ff5a3a"; p.g.strokeText("!", 70, 170); p.g.fillText("!", 70, 170); };
