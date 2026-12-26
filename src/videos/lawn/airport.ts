// A big-city airport built from scratch for the aerial shots (the downloadable airport models were toy-like):
// two long runways with real markings, parallel taxiways, a concrete apron with terminals, piers and parked jets,
// dry-grass infield; and LA-style neighbourhoods (street grid, roofs, pools, trees) as the ground around the city.
import * as THREE from "three";
import { inst } from "./assets";

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const cv = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, aniso = 16) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
};
const grain = (g: CanvasRenderingContext2D, w: number, h: number, n: number, a: number, seed = 1) => {
  for (let i = 0; i < n; i++) { const v = hh(i, seed); g.fillStyle = v < 0.5 ? `rgba(0,0,0,${a * hh(i, seed + 1)})` : `rgba(255,255,255,${a * hh(i, seed + 2)})`;
    g.fillRect(hh(i, seed + 3) * w, hh(i, seed + 4) * h, 1 + 2 * hh(i, seed + 5), 1 + 2 * hh(i, seed + 6)); }
};

/** LA from 300 m up: a street grid with houses, pools and trees. One tile = 800 m. */
export const suburbTex = () => {
  const t = cv(2048, 2048, (g) => {
    g.fillStyle = "#8f8a74"; g.fillRect(0, 0, 2048, 2048);
    const B = 256; // a block every 100 m
    for (let bx = 0; bx < 8; bx++) for (let by = 0; by < 8; by++) {
      const x0 = bx * B + 9, y0 = by * B + 9, s = B - 18, k = bx * 8 + by;
      if (hh(k, 7) < 0.08) { g.fillStyle = "#7a8a52"; g.fillRect(x0, y0, s, s); continue; }           // a park
      if (hh(k, 8) < 0.1) { g.fillStyle = "#9a9a96"; g.fillRect(x0, y0, s, s);                          // a parking lot + a big box store
        g.fillStyle = "#c9c6bc"; g.fillRect(x0 + 20, y0 + 20, s * 0.55, s * 0.45); g.strokeStyle = "rgba(240,240,240,0.6)"; g.lineWidth = 1;
        for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(x0 + 10 + i * 16, y0 + s * 0.6); g.lineTo(x0 + 10 + i * 16, y0 + s - 10); g.stroke(); } continue; }
      // houses: two rows of lots along the alley
      const lots = 9, lw = s / lots;
      for (const row of [0, 1]) for (let i = 0; i < lots; i++) {
        const lx = x0 + i * lw, ly = y0 + row * s / 2, q = k * 40 + row * 20 + i;
        g.fillStyle = hh(q, 1) < 0.5 ? "#7f8a5a" : "#958e6c"; g.fillRect(lx + 1, ly + 1, lw - 2, s / 2 - 2);       // yard
        const rw = lw * (0.55 + 0.25 * hh(q, 2)), rh = s / 2 * (0.32 + 0.12 * hh(q, 3)), ry = row ? ly + 8 : ly + s / 2 - rh - 8;
        g.fillStyle = ["#b4644a", "#9c9c98", "#c4b496", "#7e6a5a", "#a8553e", "#d0cabc"][Math.floor(hh(q, 4) * 6)];
        g.fillRect(lx + (lw - rw) / 2, ry, rw, rh); g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(lx + (lw - rw) / 2, ry + rh / 2, rw, rh / 2); // roof + its shaded half
        if (hh(q, 5) < 0.22) { g.fillStyle = "#3fb3d6"; g.fillRect(lx + lw * 0.3, row ? ly + s / 2 - 22 : ly + 8, lw * 0.4, 12); }     // a pool
        for (let j = 0; j < 2; j++) if (hh(q, 6 + j) < 0.6) { const tx = lx + lw * hh(q, 9 + j), ty = ly + s / 2 * hh(q, 11 + j), r = 4 + 6 * hh(q, 13 + j);
          g.fillStyle = "rgba(30,40,20,0.35)"; g.beginPath(); g.arc(tx + 3, ty + 3, r, 0, 7); g.fill(); g.fillStyle = hh(q, 15) < 0.5 ? "#3d5a2a" : "#4f6a34"; g.beginPath(); g.arc(tx, ty, r, 0, 7); g.fill(); }
      }
      g.fillStyle = "#77766e"; g.fillRect(x0, y0 + s / 2 - 2, s, 4); // the alley
    }
    // streets (+ a wide boulevard every 4 blocks), centre lines
    for (let i = 0; i <= 8; i++) { const w = i % 4 === 0 ? 26 : 16; g.fillStyle = "#5e5e5c"; g.fillRect(i * B - w / 2, 0, w, 2048); g.fillRect(0, i * B - w / 2, 2048, w);
      if (i % 4 === 0) { g.fillStyle = "#c9b24a"; g.fillRect(i * B - 1, 0, 2, 2048); g.fillRect(0, i * B - 1, 2048, 2); } }
    grain(g, 2048, 2048, 60000, 0.12);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};

/** one runway, 3000 m x 60 m, markings along its whole length (texture u = along the runway) */
const runwayTex = (num: [string, string]) => cv(8192, 160, (g) => {
  const W = 8192, H = 160, m = W / 3000; // px per metre
  g.fillStyle = "#4b4c4e"; g.fillRect(0, 0, W, H); grain(g, W, H, 120000, 0.25, 3);
  // rubber on the touchdown zones
  for (const [a, b] of [[300, 900], [2100, 2700]]) { const gr = g.createLinearGradient(a * m, 0, b * m, 0); gr.addColorStop(0, "rgba(15,15,15,0)"); gr.addColorStop(0.3, "rgba(15,15,15,0.45)"); gr.addColorStop(1, "rgba(15,15,15,0)"); g.fillStyle = gr; g.fillRect(a * m, 40, (b - a) * m, 80); }
  g.fillStyle = "#e8e6de";
  g.fillRect(0, 6, W, 3); g.fillRect(0, H - 9, W, 3);                                     // edge lines
  for (let x = 120; x < 2880; x += 50) g.fillRect(x * m, H / 2 - 2, 30 * m, 4);            // centre line dashes
  for (const end of [0, 1]) {
    const xs = (x: number) => (end ? W - x * m : x * m), dir = end ? -1 : 1;
    for (let i = 0; i < 8; i++) { const y = 14 + i * 9 + (i >= 4 ? 36 : 0); g.fillRect(Math.min(xs(6), xs(36)), y, 30 * m, 6); }  // threshold piano keys
    g.save(); g.translate(xs(70), H / 2); g.rotate(dir * Math.PI / 2); g.font = "900 64px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(num[end], 0, 0); g.restore();
    for (const [d, n] of [[150, 3], [300, 2], [450, 2], [600, 1]] as const) for (const s of [-1, 1]) for (let k = 0; k < n; k++) g.fillRect(Math.min(xs(d), xs(d + 22)), H / 2 + s * (22 + k * 9) - 3, 22 * m, 6); // touchdown zone
    for (const s of [-1, 1]) g.fillRect(Math.min(xs(400), xs(445)), H / 2 + s * 40 - 7, 45 * m, 14);                      // aiming point
  }
});
const taxiTex = () => { const t = cv(1024, 64, (g) => { g.fillStyle = "#58595a"; g.fillRect(0, 0, 1024, 64); grain(g, 1024, 64, 6000, 0.25, 9);
  g.fillStyle = "#d8b232"; g.fillRect(0, 30, 1024, 4); g.fillRect(0, 3, 1024, 2); g.fillRect(0, 59, 1024, 2); }); t.wrapS = THREE.RepeatWrapping; return t; };
const apronTex = () => { const t = cv(1024, 1024, (g) => { g.fillStyle = "#a6a39c"; g.fillRect(0, 0, 1024, 1024); grain(g, 1024, 1024, 30000, 0.14, 11);
  g.strokeStyle = "rgba(70,70,70,0.35)"; g.lineWidth = 2; for (let i = 0; i <= 1024; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1024); g.moveTo(0, i); g.lineTo(1024, i); g.stroke(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(40,35,30,${0.15 * hh(i, 3)})`; g.beginPath(); g.ellipse(1024 * hh(i, 1), 1024 * hh(i, 2), 20 + 40 * hh(i, 4), 10 + 20 * hh(i, 5), 0, 0, 7); g.fill(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const fieldTex = () => { const t = cv(1024, 1024, (g) => { g.fillStyle = "#a49c6a"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "rgba(120,128,70,0.25)" : "rgba(190,175,120,0.2)"; g.fillRect(0, i * 64, 1024, 64); }   // mowing stripes
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${hh(i, 2) < 0.5 ? "110,120,60" : "200,185,140"},${0.25 * hh(i, 3)})`; g.beginPath(); g.ellipse(1024 * hh(i, 4), 1024 * hh(i, 5), 30 + 80 * hh(i, 6), 20 + 40 * hh(i, 7), hh(i, 8) * 3, 0, 7); g.fill(); }
  grain(g, 1024, 1024, 40000, 0.15, 13); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const glassTex = () => { const t = cv(512, 128, (g) => { g.fillStyle = "#d9d6cc"; g.fillRect(0, 0, 512, 128);
  const gr = g.createLinearGradient(0, 30, 0, 98); gr.addColorStop(0, "#2a4058"); gr.addColorStop(1, "#5d7a92"); g.fillStyle = gr; g.fillRect(0, 34, 512, 60);
  g.fillStyle = "rgba(220,230,240,0.5)"; for (let x = 0; x < 512; x += 32) g.fillRect(x, 34, 2, 60); g.fillStyle = "#b7b3a8"; g.fillRect(0, 0, 512, 10); });
  t.wrapS = THREE.RepeatWrapping; return t; };

const flat = (parent: THREE.Object3D, w: number, d: number, m: THREE.Material, x: number, y: number, z: number, ry = 0) => {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.set(-Math.PI / 2, 0, ry); p.position.set(x, y, z); p.receiveShadow = true; parent.add(p); return p;
};
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });

/** the whole airfield, centred on (x, y, z), runways along x */
export const buildAirport = (parent: THREE.Object3D, x: number, y: number, z: number, ry = 0) => {
  const A = new THREE.Group(); A.position.set(x, y, z); A.rotation.y = ry; parent.add(A);
  { const ft = fieldTex(); ft.repeat.set(9, 4); flat(A, 3600, 1500, std({ map: ft, roughness: 1 }), 0, 0, 0); }
  const rw = [runwayTex(["07L", "25R"]), runwayTex(["07R", "25L"])];
  for (const [i, rz] of [[0, -520], [1, 520]] as const) {
    flat(A, 3000, 60, std({ map: rw[i], roughness: 0.9 }), 0, 0.45, rz);
    const tw = taxiTex(); tw.repeat.set(100, 1); flat(A, 3000, 23, std({ map: tw }), 0, 0.3, rz + (rz < 0 ? 140 : -140));
    for (let k = -4; k <= 4; k++) { const cx = taxiTex(); cx.repeat.set(5, 1); flat(A, 140, 23, std({ map: cx }), k * 340, 0.36, rz + (rz < 0 ? 70 : -70), Math.PI / 2); }
  }
  // the apron, terminals with glass bands, piers out to the gates, parked jets
  const ap = apronTex(); ap.repeat.set(26, 8); flat(A, 2600, 640, std({ map: ap, roughness: 0.8 }), 0, 0.18, 0);
  const wall = std({ map: Object.assign(glassTex(), {}), roughness: 0.5, metalness: 0.15 }), roof = std({ color: "#cfcbc0", roughness: 0.7 });
  const box = (w: number, h: number, d: number, px: number, pz: number, m: THREE.Material | THREE.Material[]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(px, h / 2, pz); b.castShadow = true; b.receiveShadow = true; A.add(b); return b; };
  for (const tx of [-700, -150, 400, 900]) {
    const tm = [wall, wall, roof, roof, wall, wall]; (wall.map as THREE.Texture).repeat.set(8, 1);
    box(320, 22, 60, tx, 0, tm);
    for (const s of [-1, 1]) { box(18, 9, 220, tx - 80, s * 140, [wall, wall, roof, roof, wall, wall]); box(18, 9, 220, tx + 80, s * 140, [wall, wall, roof, roof, wall, wall]); }
    for (const s of [-1, 1]) for (const px of [-80, 80]) for (let g = 0; g < 4; g++) {
      const jet = inst("jet", { l: 46 }, tx + px + 38, 0.2, s * (70 + g * 55), s > 0 ? -Math.PI / 2 : Math.PI / 2, A);
      jet.traverse((o) => { o.castShadow = true; });
      if (hh(tx + g * 3 + px, s) < 0.15) jet.visible = false;     // an empty gate here and there
    }
  }
  // the control tower, hangars, a few service roads
  const tw = new THREE.Mesh(new THREE.CylinderGeometry(6, 8, 70, 20), std({ color: "#d9d4c8" })); tw.position.set(140, 35, -230); tw.castShadow = true; A.add(tw);
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(14, 11, 10, 8), std({ color: "#2d4256", roughness: 0.2, metalness: 0.4 })); cab.position.set(140, 75, -230); cab.castShadow = true; A.add(cab);
  for (let i = 0; i < 5; i++) box(90, 26, 70, -1500 + i * 110, -380, [roof, roof, std({ color: "#b9bcbe" }), roof, roof, roof]);
  for (let i = 0; i < 2; i++) { const rd = taxiTex(); rd.repeat.set(30, 1); flat(A, 3400, 16, std({ map: rd, color: "#9a9a9a" }), 0, 0.15, i ? 720 : -720); }
  return A;
};
