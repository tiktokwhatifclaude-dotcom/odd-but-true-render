// A black bear in the cast's ink style (600 x 900 canvas, feet at the bottom). reach 0..1 lifts the front paws
// toward the fish; hit > 0 squints it and tips the head back (bonked by the stick).
import { Pen } from "./toon";
const FUR = "#3b2a20", FUR2 = "#2c1f17", MUZ = "#b08a62", INKC = "#14100e";
export const fxBear = (p: Pen, reach: number, hit: number, walk: number) => {
  const sw = 6, step = Math.sin(walk * Math.PI * 2);
  // hind legs
  p.poly([[205, 600], [275, 600], [285, 860 - 12 * Math.max(0, step)], [195, 860 - 12 * Math.max(0, step)]], FUR2, sw);
  p.poly([[325, 600], [395, 600], [405, 860 - 12 * Math.max(0, -step)], [315, 860 - 12 * Math.max(0, -step)]], FUR2, sw);
  p.ell(240, 865, 55, 22, FUR2, sw); p.ell(360, 865, 55, 22, FUR2, sw);
  // body: a big pear shape, belly patch
  p.poly([[300, 260], [400, 300], [440, 430], [430, 600], [370, 660], [230, 660], [170, 600], [160, 430], [200, 300]], FUR, sw);
  p.ell(300, 520, 85, 110, "#4a3628", 0);
  // front legs: from the shoulders, reaching forward-up with reach
  const ay = 470 - 190 * reach, ax = 150 - 30 * reach, bx = 450 + 30 * reach;
  p.line([[200, 340], [ax + 20, (340 + ay) / 2], [ax, ay]], FUR, 48);
  p.line([[400, 340], [bx - 20, (340 + ay) / 2], [bx, ay]], FUR, 48);
  for (const x of [ax, bx]) { p.ell(x, ay, 34, 30, FUR2, sw); for (let c = -1; c <= 1; c++) p.stroke([[x + 16 * c, ay - 26], [x + 20 * c, ay - 44]], 6, "#e8e0d0"); }
  // head (tips back when hit)
  const hx = 300, hy = 200 - 10 * hit, tilt = -0.25 * hit;
  const R = (x: number, y: number): [number, number] => [hx + (x - hx) * Math.cos(tilt) - (y - hy) * Math.sin(tilt), hy + (x - hx) * Math.sin(tilt) + (y - hy) * Math.cos(tilt)];
  p.ell(...R(215, 110), 38, 38, FUR, sw); p.ell(...R(385, 110), 38, 38, FUR, sw);
  p.ell(...R(215, 112), 18, 18, "#6a4a38", 0); p.ell(...R(385, 112), 18, 18, "#6a4a38", 0);
  p.ell(hx, hy, 120, 105, FUR, sw);
  p.ell(...R(300, 245), 62, 48, MUZ, sw);
  p.ell(...R(300, 222), 24, 16, INKC, 0);
  if (hit > 0.3) { p.stroke([R(240, 170), R(270, 182)], 8, INKC); p.stroke([R(360, 170), R(330, 182)], 8, INKC); }
  else { p.dot(...R(255, 175), 11, INKC); p.dot(...R(345, 175), 11, INKC); p.dot(...R(258, 171), 3.5, "#ffffff"); p.dot(...R(348, 171), 3.5, "#ffffff"); }
  p.stroke([R(300, 238), R(300, 262)], 5, INKC); p.arc(...R(300, 255), 26, 14, 20, 160, 5, INKC);
};
