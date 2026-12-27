// "18 years proving he wasn't dead" as one three.js scene. Every place is a real 3D set (no photo domes):
// the land-records office (plaster walls, tiled floor, file racks, almirahs, barred window, fan, the official's desk with
// typewriter, register and the rubber stamp), his village (dirt lanes, mud-brick houses, trees, haystacks, his plot,
// his porch, the funeral table), a stone cell with bars and a corridor, and a community hall (stage, banner, garlands).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { V } from "./build";
import { LIGHTS } from "./lights";
import { CHAR } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { OFFICE, FIELD, JAIL, HALL, DESK, OFFICIAL, PORCH, wf, shotById, FPS, camAt, SetName, STAMPS, SUIT, smooth, clamp01 } from "./story";
import { inst, hdr, ModelName, HdrName } from "./assets";

export const NEED_MODELS: ModelName[] = ["table", "typewriter", "bench", "grass", "drygrass", "lantern"];
export const NEED_HDRS: HdrName[] = ["office", "field", "jail", "hall", "sky"];

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const cvTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const rep = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };
/** weathered wooden planks */
const planks = (base: string, n = 8) => cvTex(512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512); const w = 512 / n;
  for (let i = 0; i < n; i++) { const l = 0.85 + 0.3 * hh(i, 1); g.fillStyle = `rgba(${l > 1 ? 255 : 0},${l > 1 ? 240 : 0},${l > 1 ? 220 : 0},${Math.abs(l - 1) * 0.5})`; g.fillRect(i * w, 0, w, 512);
    g.fillStyle = "rgba(30,18,8,0.55)"; g.fillRect(i * w, 0, 3, 512);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(40,24,10,${0.05 + 0.08 * hh(i * 40 + k, 2)})`; g.fillRect(i * w + w * hh(k, i), 512 * hh(k, i + 3), 2, 30 + 80 * hh(k, i + 5)); } }
});
/** old government plaster: a painted dado below, cream above, damp stains and scuffs */
const plaster = (top: string, dado: string, dadoH = 0.35) => cvTex(1024, 1024, (g) => {
  g.fillStyle = top; g.fillRect(0, 0, 1024, 1024); g.fillStyle = dado; g.fillRect(0, 1024 * (1 - dadoH), 1024, 1024 * dadoH);
  g.fillStyle = "rgba(60,50,30,0.5)"; g.fillRect(0, 1024 * (1 - dadoH) - 6, 1024, 6);
  for (let i = 0; i < 60; i++) { const x = hh(i, 1) * 1024, y = hh(i, 2) * 1024, r = 20 + 90 * hh(i, 3); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(90,75,45,${0.06 + 0.08 * hh(i, 4)})`); gr.addColorStop(1, "rgba(90,75,45,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${hh(i, 5) < 0.5 ? "255,255,255" : "40,30,20"},${0.03 + 0.04 * hh(i, 6)})`; g.fillRect(hh(i, 7) * 1024, hh(i, 8) * 1024, 2, 2); }
  for (let i = 0; i < 14; i++) { const x = hh(i, 9) * 1024; g.fillStyle = "rgba(70,55,35,0.10)"; g.fillRect(x, 0, 3 + 8 * hh(i, 10), 200 + 500 * hh(i, 11)); }
});
/** square floor tiles, worn */
const tiles = (a: string, b: string) => cvTex(512, 512, (g) => {
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * 64, j * 64, 64, 64); g.fillStyle = `rgba(0,0,0,${0.04 + 0.08 * hh(i * 8 + j, 1)})`; g.fillRect(i * 64, j * 64, 64, 64); }
  g.strokeStyle = "rgba(40,34,26,0.6)"; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); }
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(30,25,20,${0.05 + 0.07 * hh(i, 4)})`; g.fillRect(hh(i, 2) * 512, hh(i, 3) * 512, 2, 2); }
});
/** rough stone blocks */
const stones = (base: string) => cvTex(1024, 1024, (g) => {
  g.fillStyle = "#3a3632"; g.fillRect(0, 0, 1024, 1024);
  for (let r = 0; r < 10; r++) { let x = -60 * hh(r, 1); while (x < 1024) { const w = 110 + 90 * hh(r * 31 + Math.round(x), 2), v = 0.75 + 0.35 * hh(r * 17 + Math.round(x), 3);
      const c = new THREE.Color(base).multiplyScalar(v); g.fillStyle = `#${c.getHexString()}`; g.beginPath(); g.roundRect(x + 4, r * 102.4 + 4, w - 8, 94, 10); g.fill();
      for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(0,0,0,${0.05 + 0.1 * hh(k, x)})`; g.fillRect(x + w * hh(k, r), r * 102.4 + 94 * hh(k, r + 5), 3, 3); }
      x += w; } }
});
/** sun-dried mud plaster for village houses */
const mud = (base: string) => cvTex(512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) { const v = hh(i, 1); g.fillStyle = `rgba(${v < 0.5 ? "70,45,25" : "245,225,190"},${0.04 + 0.06 * hh(i, 2)})`; g.beginPath(); g.ellipse(hh(i, 3) * 512, hh(i, 4) * 512, 2 + 6 * hh(i, 5), 1 + 3 * hh(i, 6), hh(i, 7) * 3, 0, 7); g.fill(); }
  g.fillStyle = "rgba(90,60,35,0.25)"; g.fillRect(0, 440, 512, 72);
});
const clayTiles = () => cvTex(512, 512, (g) => { g.fillStyle = "#8a4a2a"; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 16; r++) for (let i = 0; i < 12; i++) { const v = 0.8 + 0.35 * hh(r * 12 + i, 1); g.fillStyle = `rgb(${150 * v},${80 * v},${48 * v})`; g.beginPath(); g.ellipse(i * 44 + (r % 2) * 22, r * 32 + 16, 21, 18, 0, 0, Math.PI); g.fill(); }
});
/** an old typed register page */
const pageTex = () => cvTex(512, 680, (g) => {
  g.fillStyle = "#efe6cc"; g.fillRect(0, 0, 512, 680); g.fillStyle = "rgba(120,90,40,0.10)"; for (let i = 0; i < 200; i++) g.fillRect(hh(i, 1) * 512, hh(i, 2) * 680, 3, 3);
  g.fillStyle = "#2a2418"; g.font = "bold 34px Georgia"; g.textAlign = "center"; g.fillText("LAND RECORD", 256, 70);
  g.font = "22px Courier New"; g.textAlign = "left";
  ["Name: LAL BIHARI", "Village: AMILO", "Land: 1/5 acre", "Status: ________"].forEach((r, i) => g.fillText(r, 50, 150 + i * 46));
  g.strokeStyle = "rgba(40,34,24,0.35)"; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(50, 380 + i * 30); g.lineTo(462, 380 + i * 30); g.stroke(); }
});
/** the stamp's ink mark */
const markTex = (word: string, col: string) => cvTex(512, 256, (g) => {
  g.translate(256, 128); g.rotate(-0.18); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 14; g.strokeRect(-220, -80, 440, 160);
  g.font = "bold 128px 'Arial Black', Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(word, 0, 6);
  g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 260; i++) { g.beginPath(); g.arc(-240 + 480 * hh(i, 4), -90 + 180 * hh(i, 5), 2 + 5 * hh(i, 6), 0, 7); g.fill(); }
});
const bannerTex = (l1: string, l2: string, bg: string) => cvTex(1024, 300, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 300); g.strokeStyle = "#f6e7bf"; g.lineWidth = 10; g.strokeRect(14, 14, 996, 272);
  g.fillStyle = "#f6e7bf"; g.textAlign = "center"; g.font = "bold 92px 'Arial Black', Impact, sans-serif"; g.fillText(l1, 512, 135); g.font = "bold 58px Georgia"; g.fillText(l2, 512, 235);
});

export class World {
  root = new THREE.Group();
  private pool = new Pool(); private actors: Actor[] = []; private fxs: Fx[] = [];
  private key: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sets: Record<SetName, THREE.Group> = { office: new THREE.Group(), field: new THREE.Group(), jail: new THREE.Group(), hall: new THREE.Group() };
  private stamp = new THREE.Group(); private marks: Record<string, THREE.Mesh> = {}; private fan = new THREE.Group(); private hallFans: THREE.Group[] = [];
  private plot = new THREE.Group(); private stakes: THREE.Mesh[] = []; private funeral = new THREE.Group();
  private banner!: THREE.Mesh; private banTex: Record<string, THREE.Texture> = {}; private mic = new THREE.Group(); private trophy = new THREE.Group();
  private envelope = new THREE.Group(); private suit = new THREE.Group();
  frame = new THREE.Vector3();
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    for (const s of Object.values(this.sets)) R.add(s);
    const std = (c: string, r = 0.8, mt = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt });
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; p.add(b); return b; };
    const cyl = (r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D, seg = 16) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, y, z); c.castShadow = true; c.receiveShadow = true; p.add(c); return c; };
    /** a room: floor, four walls, ceiling (inward faces) */
    const room = (G: THREE.Object3D, at: number[], x0: number, x1: number, z0: number, z1: number, h: number, wallM: THREE.Material, floorM: THREE.Material, ceilM: THREE.Material) => {
      const R2 = new THREE.Group(); R2.position.set(at[0], 0, at[2]); G.add(R2); const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorM); fl.rotation.x = -Math.PI / 2; fl.position.set(cx, 0, cz); fl.receiveShadow = true; R2.add(fl);
      const ce = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ceilM); ce.rotation.x = Math.PI / 2; ce.position.set(cx, h, cz); R2.add(ce);
      const wall = (len: number, x: number, z: number, ry: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, h), wallM); m.position.set(x, h / 2, z); m.rotation.y = ry; m.receiveShadow = true; R2.add(m); return m; };
      wall(w, cx, z0, 0); wall(w, cx, z1, Math.PI); wall(d, x0, cz, Math.PI / 2); wall(d, x1, cz, -Math.PI / 2);
      return R2;
    };
    const bars = (p: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, n: number, ry = 0, r = 0.012) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); const m = std("#2c2c2e", 0.4, 0.8);
      for (let i = 0; i < n; i++) cyl(r, r, h, m, -w / 2 + (w * (i + 0.5)) / n, 0, 0, g, 8); return g; };
    const outside = cvTex(256, 384, (g) => { const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, "#9cc4e8"); gr.addColorStop(0.6, "#e8eef0"); gr.addColorStop(1, "#d8d0b0"); g.fillStyle = gr; g.fillRect(0, 0, 256, 384);
      for (let i = 0; i < 90; i++) { const x = hh(i, 1) * 256, y = 150 + 200 * hh(i, 2), r = 18 + 30 * hh(i, 3); g.fillStyle = `rgba(${70 + 40 * hh(i, 4)},${110 + 40 * hh(i, 5)},${60 + 20 * hh(i, 6)},0.85)`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(0, 0, 256, 384); });
    const windowLight = (p: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, ry: number, col = "#f4f0e2") => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: outside, color: new THREE.Color(col).multiplyScalar(1.25) })); m.position.set(x, y, z); m.rotation.y = ry; p.add(m); return m; };
    /** cloth-bound file bundles (red / white cloth, tied) */
    const bundleM = [std("#a8322a", 0.9), std("#e8e0cc", 0.9), std("#c9a96a", 0.9), std("#8a2a24", 0.9)];
    const bundles = (p: THREE.Object3D, x0: number, y: number, z: number, len: number, seed: number) => { let x = x0;
      while (x < x0 + len - 0.25) { const w = 0.22 + 0.12 * hh(seed, Math.round(x * 50)), hgt = 0.12 + 0.12 * hh(seed + 1, Math.round(x * 50)), d = 0.26 + 0.06 * hh(seed + 2, Math.round(x * 50));
        const b = box(w, hgt, d, bundleM[Math.floor(hh(seed + 3, Math.round(x * 50)) * 4)], x + w / 2, y + hgt / 2, z, p); b.rotation.y = 0.08 * (hh(seed + 4, Math.round(x * 50)) - 0.5);
        if (hh(seed + 5, Math.round(x * 50)) < 0.5) { const b2 = box(w * 0.9, hgt * 0.8, d * 0.95, bundleM[Math.floor(hh(seed + 6, Math.round(x * 50)) * 4)], x + w / 2, y + hgt + hgt * 0.4, z, p); b2.rotation.y = 0.12 * (hh(seed + 7, Math.round(x * 50)) - 0.5); }
        x += w + 0.02; } };
    const rack = (p: THREE.Object3D, x: number, z: number, w: number, h: number, ry: number, seed: number) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const wd = std("#5a3e28", 0.75);
      for (const sx of [-w / 2, w / 2]) box(0.05, h, 0.4, wd, sx, h / 2, 0, g);
      for (let r = 0; r < 5; r++) { const y = 0.1 + r * (h - 0.2) / 4.6; box(w, 0.035, 0.4, wd, 0, y, 0, g); if (r < 5) bundles(g, -w / 2 + 0.05, y + 0.02, 0.0, w - 0.1, seed + r * 7); } return g; };
    const almirah = (p: THREE.Object3D, x: number, z: number, ry: number, col = "#5a6a5a") => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const m = std(col, 0.45, 0.55);
      box(0.95, 1.95, 0.5, m, 0, 0.975, 0, g); box(0.005, 1.85, 0.01, std("#2a2e2a", 0.5), 0, 0.98, 0.255, g);
      for (const sx of [-0.05, 0.05]) box(0.02, 0.18, 0.03, std("#b8b8b0", 0.3, 0.9), sx, 1.0, 0.27, g); return g; };
    const chair = (p: THREE.Object3D, x: number, z: number, ry: number, col = "#5a3a22") => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const m = std(col, 0.7);
      box(0.46, 0.04, 0.44, m, 0, 0.46, 0, g); box(0.46, 0.5, 0.04, m, 0, 0.73, -0.21, g); for (const [a, b] of [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]]) box(0.035, 0.46, 0.035, m, a, 0.23, b, g); return g; };
    /** a ceiling fan */
    const ceilingFan = (p: THREE.Object3D, x: number, y: number, z: number) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
      cyl(0.015, 0.015, 0.5, std("#3a3a3a", 0.5, 0.6), 0, 0.25, 0, g, 10); cyl(0.09, 0.09, 0.08, std("#4a4a46", 0.5, 0.6), 0, 0, 0, g, 24);
      for (let i = 0; i < 3; i++) { const arm = new THREE.Group(); arm.rotation.y = (i * Math.PI * 2) / 3; g.add(arm); const bl = box(0.6, 0.01, 0.11, std("#d8d2c0", 0.7), 0.36, -0.02, 0, arm); bl.rotation.x = 0.12; } return g; };
    const tubeLight = (p: THREE.Object3D, x: number, y: number, z: number, ry = 0) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.2, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 2.0) })); t.rotation.z = Math.PI / 2; t.rotation.y = ry; t.position.set(x, y, z); p.add(t); };

    // ================= the office =================
    { const G = this.sets.office, O = OFFICE;
      const wallM = new THREE.MeshStandardMaterial({ map: rep(plaster("#e2dcc4", "#8fae9a", 0.36), 3, 1), roughness: 0.92 });
      const floorM = new THREE.MeshStandardMaterial({ map: rep(tiles("#b8ab92", "#8a7c66"), 4, 4), roughness: 0.6 });
      const R2 = room(G, O, -3.6, 3.6, -3.2, 4.2, 3.4, wallM, floorM, std("#ece6d6", 0.95));
      // back wall: racks of file bundles and two steel almirahs; a wall clock; a notice board with pinned papers
      rack(R2, -2.4, -2.95, 1.6, 2.4, 0, 11); rack(R2, -0.7, -2.95, 1.6, 2.4, 0, 23); almirah(R2, 0.75, -2.92, 0); almirah(R2, 1.75, -2.92, 0, "#6a6a5e"); rack(R2, 2.95, -2.95, 1.1, 2.4, 0, 37);
      const clock = cyl(0.17, 0.17, 0.04, std("#f4f0e6", 0.5), -0.7, 2.85, -3.17, R2, 32); clock.rotation.x = Math.PI / 2; const rim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.015, 8, 32), std("#3a2a1a", 0.5)); rim.position.set(-0.7, 2.85, -3.15); R2.add(rim);
      for (const [a, l] of [[0.6, 0.1], [2.2, 0.14]] as const) { const hd = box(0.01, l, 0.008, std("#1a1a1a"), -0.7, 2.85, -3.13, R2); hd.geometry.translate(0, l / 2, 0); hd.position.y = 2.85; hd.rotation.z = -a; }
      // left wall: two tall barred windows with daylight; right wall: the clerk's desk, a bench for the waiting
      for (const z of [-1.6, 0.9]) { windowLight(R2, -3.58, 1.75, z, 1.0, 1.5, Math.PI / 2); bars(R2, -3.55, 1.75, z, 1.0, 1.5, 7, Math.PI / 2); box(0.12, 0.06, 1.14, std("#e8e2d0", 0.7), -3.55, 0.98, z, R2); box(0.12, 0.06, 1.14, std("#e8e2d0", 0.7), -3.55, 2.53, z, R2); }
      inst("bench", { w: 1.5 }, -2.95, 0, 0.9, Math.PI / 2, R2);
      { const D2 = new THREE.Group(); D2.position.set(2.35, 0, -1.0); R2.add(D2); inst("table", { h: 0.76 }, 0, 0, 0, Math.PI / 2, D2); inst("typewriter", { w: 0.36 }, 0, 0.76, -0.12, Math.PI, D2); bundles(D2, 0.25, 0.76, 0.05, 0.4, 51); chair(R2, 2.35, -1.6, 0); }
      box(1.0, 0.7, 0.02, std("#8a6a44", 0.8), 3.58, 1.75, 1.2, R2).rotation.y = -Math.PI / 2;
      for (let i = 0; i < 6; i++) { const pp = box(0.2, 0.26, 0.004, std(["#f4efe0", "#e8e0c8", "#f8f4ea"][i % 3], 0.9), 3.565, 1.6 + 0.3 * (i % 2), 0.85 + 0.17 * Math.floor(i / 2) + 0.03 * hh(i, 2), R2); pp.rotation.y = -Math.PI / 2; pp.rotation.x = 0.05 * (hh(i, 3) - 0.5); }
      // floor piles of bundles by the racks
      bundles(R2, -3.3, 0, -2.4, 1.0, 71); bundles(R2, 2.6, 0, -2.35, 0.8, 83);
      // the official's desk: typewriter, file towers, the register with its page, ink pad, the stamp
      const D = new THREE.Group(); D.position.set(O[0] + DESK[0], 0, O[2] + DESK[2]); G.add(D);
      inst("table", { h: 0.78 }, 0, 0, 0, Math.PI / 2, D);
      inst("typewriter", { w: 0.38 }, -0.48, 0.78, -0.1, Math.PI + 0.35, D);
      const manila = new THREE.MeshStandardMaterial({ map: cvTex(128, 64, (g) => { g.fillStyle = "#c9a96a"; g.fillRect(0, 0, 128, 64); g.fillStyle = "#efe6cc"; for (let i = 0; i < 6; i++) g.fillRect(0, 6 + i * 9, 128, 3); g.fillStyle = "#8a5a2a"; g.fillRect(0, 0, 128, 4); }), roughness: 0.9 });
      const tower = (x: number, y: number, z: number, n: number, p: THREE.Object3D) => { for (let i = 0; i < n; i++) { const b = box(0.32, 0.045, 0.24, manila, x + 0.02 * (hh(i + x * 10, 1) - 0.5), y + 0.0225 + i * 0.046, z + 0.02 * (hh(i + z * 10, 2) - 0.5), p); b.rotation.y = 0.12 * (hh(i, 3) - 0.5); } };
      tower(0.6, 0.78, -0.2, 6, D); tower(-0.72, 0.78, 0.15, 3, D);
      box(0.34, 0.03, 0.26, std("#5a2a1e", 0.7), 0.02, 0.795, 0.12, D);
      const page = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), new THREE.MeshStandardMaterial({ map: pageTex(), roughness: 0.95 })); page.rotation.set(-Math.PI / 2, 0, 0); page.position.set(0.02, 0.812, 0.12); D.add(page);
      for (const [w, col] of [["DEAD", "#c0241c"], ["ALIVE", "#1f8a3a"]] as const) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), new THREE.MeshBasicMaterial({ map: markTex(w, col), transparent: true, depthWrite: false }));
        m.rotation.set(-Math.PI / 2, 0, 0); m.position.set(0.02, 0.814, 0.18); m.visible = false; D.add(m); this.marks[w] = m; }
      box(0.1, 0.015, 0.07, std("#1a1a2a", 0.6), 0.3, 0.788, 0.18, D);
      cyl(0.018, 0.024, 0.09, std("#6a3a1e", 0.5), 0, 0.075, 0, this.stamp, 20); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.026, 20, 14), std("#6a3a1e", 0.5)); knob.position.y = 0.125; this.stamp.add(knob);
      box(0.07, 0.025, 0.05, std("#2a2a2a", 0.6), 0, 0.02, 0, this.stamp); this.stamp.traverse((o) => { (o as THREE.Mesh).castShadow = true; }); D.add(this.stamp);
      // a brass desk bell and a glass of water
      cyl(0.035, 0.04, 0.03, std("#c8a040", 0.3, 0.9), -0.3, 0.795, 0.28, D, 20);
      const gl = cyl(0.03, 0.026, 0.1, new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.05, transmission: 0.9, thickness: 0.01 }), 0.42, 0.83, 0.24, D); void gl;
      // the envelope of cash (shot 3) and the thick lawsuit file (shot 7)
      box(0.2, 0.012, 0.11, std("#c9a46a", 0.85), 0, 0.006, 0, this.envelope); for (let i = 0; i < 3; i++) { const n = box(0.15, 0.004, 0.07, std("#6aa05a", 0.8), -0.03 + 0.02 * i, 0.014 + 0.004 * i, 0.01 * i, this.envelope); n.rotation.y = 0.15 * i; }
      D.add(this.envelope); this.envelope.visible = false;
      box(0.33, 0.09, 0.25, std("#2a3a5a", 0.8), 0, 0.045, 0, this.suit); box(0.31, 0.08, 0.235, std("#efe6cc", 0.95), 0.008, 0.045, 0, this.suit); box(0.05, 0.095, 0.26, std("#c0241c", 0.8), -0.08, 0.045, 0, this.suit);
      D.add(this.suit); this.suit.visible = false;
      chair(G, O[0] + OFFICIAL[0], O[2] + OFFICIAL[2] - 0.05, 0, "#4a3020");
      this.fan = ceilingFan(G, O[0], 2.95, O[2] - 0.3); const f2 = ceilingFan(G, O[0] + 2.2, 2.95, O[2] - 1.0); this.hallFans.push(f2);
      tubeLight(G, O[0] - 1.6, 3.3, O[2] - 3.1); tubeLight(G, O[0] + 1.4, 3.3, O[2] - 3.1);
    }

    // ================= the village =================
    { const G = this.sets.field, Fd = FIELD;
      // dry earth with patchy grass; a packed dirt lane past the plot
      const earth = cvTex(1024, 1024, (g) => { g.fillStyle = "#8e7250"; g.fillRect(0, 0, 1024, 1024);
        for (let i = 0; i < 9000; i++) { const v = hh(i, 1); g.fillStyle = `rgba(${110 + 70 * v},${88 + 55 * v},${60 + 40 * v},0.5)`; g.beginPath(); g.ellipse(hh(i, 2) * 1024, hh(i, 3) * 1024, 1 + 4 * hh(i, 4), 1 + 2 * hh(i, 5), hh(i, 6) * 3, 0, 7); g.fill(); }
        for (let i = 0; i < 14000; i++) { if (hh(i, 7) > 0.55) continue; const x = hh(i, 8) * 1024, y = hh(i, 9) * 1024, v = hh(i, 10), dry = hh(i, 11) < 0.55; g.strokeStyle = dry ? `rgb(${160 + 40 * v},${140 + 30 * v},${80 + 20 * v})` : `rgb(${80 + 40 * v},${100 + 40 * v},${45 + 20 * v})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3 * (hh(i, 12) - 0.5), y - 5 - 8 * hh(i, 13)); g.stroke(); } });
      const gg = new THREE.PlaneGeometry(220, 220, 110, 110); gg.rotateX(-Math.PI / 2); { const pp = gg.attributes.position, cc: number[] = [];
        for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), z = pp.getZ(i), n = 0.5 * Math.sin(x * 0.17 + 0.6) * Math.cos(z * 0.13) + 0.3 * Math.sin(x * 0.43 + z * 0.31) + 0.2 * (hh(i, 9) - 0.5), k = 0.85 + 0.2 * n; cc.push(k * (1 + 0.06 * n), k, k * (0.92 - 0.08 * n)); }
        gg.setAttribute("color", new THREE.Float32BufferAttribute(cc, 3)); }
      const ground = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ map: rep(earth, 60, 60), bumpMap: rep(earth, 60, 60), bumpScale: 1.2, roughness: 1, vertexColors: true })); ground.position.set(Fd[0], 0, Fd[2]); ground.receiveShadow = true; G.add(ground);
      const laneT = cvTex(512, 512, (g) => { g.fillStyle = "#a88a62"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 5000; i++) { const v = hh(i, 21); g.fillStyle = `rgba(${120 + 60 * v},${98 + 50 * v},${70 + 40 * v},0.6)`; g.fillRect(hh(i, 22) * 512, hh(i, 23) * 512, 1 + 3 * hh(i, 24), 1 + 2 * hh(i, 25)); }
        for (const y0 of [170, 330]) { g.fillStyle = "rgba(80,60,40,0.18)"; for (let x = 0; x < 512; x += 3) g.fillRect(x, y0 + 6 * Math.sin(x * 0.012 + y0), 3, 22); } });
      const laneA = cvTex(128, 128, (g) => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "#000"); gr.addColorStop(0.15, "#fff"); gr.addColorStop(0.85, "#fff"); gr.addColorStop(1, "#000"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
      const lane = new THREE.Mesh(new THREE.PlaneGeometry(200, 3.4), new THREE.MeshStandardMaterial({ map: rep(laneT, 50, 1), bumpMap: rep(laneT, 50, 1), bumpScale: 1.5, roughness: 1, alphaMap: laneA, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      lane.rotation.x = -Math.PI / 2; lane.position.set(Fd[0], 0.004, Fd[2] + 2.2); lane.receiveShadow = true; lane.renderOrder = 1; G.add(lane);
      // mud-brick houses with flat roofs and parapets, or clay-tiled roofs; doors, small windows, a few with a porch
      const mudM = [new THREE.MeshStandardMaterial({ map: rep(mud("#c8a070"), 2, 1), roughness: 0.95 }), new THREE.MeshStandardMaterial({ map: rep(mud("#d8c0a0"), 2, 1), roughness: 0.95 }), new THREE.MeshStandardMaterial({ map: rep(mud("#b88a60"), 2, 1), roughness: 0.95 }), new THREE.MeshStandardMaterial({ map: rep(mud("#e0d4b8"), 2, 1), roughness: 0.95 })];
      const tileM = new THREE.MeshStandardMaterial({ map: rep(clayTiles(), 3, 2), roughness: 0.85 }), doorM = new THREE.MeshStandardMaterial({ map: planks("#5a3a22", 5), roughness: 0.8 }), darkM = std("#1e1812", 0.9);
      const house = (x: number, z: number, w: number, d: number, h: number, ry: number, k: number, porch = false) => { const g = new THREE.Group(); g.position.set(Fd[0] + x, 0, Fd[2] + z); g.rotation.y = ry; G.add(g); const m = mudM[k % 4];
        box(w, h, d, m, 0, h / 2, 0, g);
        if (k % 3 === 0) { const r1 = box(w + 0.4, 0.06, d * 0.62, tileM, 0, h + 0.38, d * 0.24, g); r1.rotation.x = 0.55; const r2 = box(w + 0.4, 0.06, d * 0.62, tileM, 0, h + 0.38, -d * 0.24, g); r2.rotation.x = -0.55; box(w, 0.7, 0.05, m, 0, h + 0.3, 0, g); }
        else { box(w + 0.08, 0.22, 0.12, m, 0, h + 0.11, d / 2 - 0.02, g); box(w + 0.08, 0.22, 0.12, m, 0, h + 0.11, -d / 2 + 0.02, g); box(0.12, 0.22, d, m, -w / 2 + 0.02, h + 0.11, 0, g); box(0.12, 0.22, d, m, w / 2 - 0.02, h + 0.11, 0, g); }
        box(0.85, 1.85, 0.06, doorM, -w * 0.15, 0.925, d / 2 + 0.01, g); box(1.0, 0.1, 0.12, std("#4a3020", 0.8), -w * 0.15, 1.9, d / 2 + 0.03, g);
        box(0.55, 0.5, 0.04, darkM, w * 0.25, 1.35, d / 2 + 0.01, g); bars(g, w * 0.25, 1.35, d / 2 + 0.04, 0.55, 0.5, 4, 0, 0.01);
        box(w + 0.1, 0.25, 0.08, std("#7a5a3a", 0.95), 0, 0.12, d / 2 + 0.03, g);
        if (porch) { box(w * 0.8, 0.06, 1.3, tileM, 0, 2.35, d / 2 + 0.65, g).rotation.x = 0.22; for (const sx of [-w * 0.38, w * 0.38]) cyl(0.05, 0.05, 2.3, std("#6a4a30", 0.8), sx, 1.15, d / 2 + 1.2, g, 10); box(w * 0.85, 0.12, 1.4, mudM[(k + 2) % 4], 0, 0.06, d / 2 + 0.7, g); }
        return g; };
      house(3.2, -3.85, 4.0, 2.6, 2.4, 0, 3, true);   // his house, with the porch
      house(-3.4, -4.6, 4.6, 3.0, 2.6, 0, 0); house(-8.6, -3.2, 3.6, 3.0, 2.5, 0.3, 1); house(8.4, -4.4, 3.8, 2.8, 2.5, -0.2, 2); house(0.2, -8.6, 5.0, 3.2, 2.8, 0, 4);
      house(-6.2, -9.4, 4.0, 3.0, 2.6, 0.15, 2); house(6.0, -9.8, 4.4, 3.0, 2.7, -0.1, 0); house(-11.5, -7.5, 4.0, 3.0, 2.5, 0.5, 3); house(12.0, -8.0, 4.0, 3.0, 2.5, -0.5, 1);
      house(-7.5, 7.5, 4.2, 3.0, 2.6, Math.PI, 2); house(-1.0, 8.2, 4.6, 3.2, 2.7, Math.PI, 3); house(5.5, 7.8, 4.0, 3.0, 2.5, Math.PI, 0); house(11.5, 6.0, 4.0, 3.0, 2.5, Math.PI + 0.3, 1);
      // leafy village trees: a trunk with branches and clusters of leaf lumps
      const jitter = (g: THREE.BufferGeometry, k: number, seed: number) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = 1 + k * (hh(Math.round(p.getX(i) * 50) + Math.round(p.getY(i) * 70) * 31 + Math.round(p.getZ(i) * 90) * 17, seed) - 0.5); p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); } g.computeVertexNormals(); return g; };
      const leaves: THREE.BufferGeometry[] = [], wood: THREE.BufferGeometry[] = [];
      const tree = (x: number, z: number, h: number, seed: number) => { const tr = new THREE.CylinderGeometry(0.1 * h / 6, 0.2 * h / 6, h * 0.55, 10); tr.translate(x, h * 0.275, z); wood.push(tr);
        for (let b = 0; b < 4; b++) { const a = b * 1.6 + hh(seed, b), br = new THREE.CylinderGeometry(0.04 * h / 6, 0.08 * h / 6, h * 0.35, 8); br.translate(0, h * 0.175, 0); br.rotateZ(0.7); br.rotateY(a); br.translate(x, h * 0.45, z); wood.push(br); }
        const tint = 0.75 + 0.35 * hh(seed, 9);
        for (let j = 0; j < 22; j++) { const a = hh(j, seed) * 6.283, r = h * 0.32 * Math.sqrt(hh(j, seed + 1)), y = h * (0.62 + 0.3 * hh(j, seed + 2)), s = h * (0.12 + 0.08 * hh(j, seed + 3));
          const g2 = jitter(new THREE.IcosahedronGeometry(s, 2), 0.45, seed * 31 + j); g2.translate(x + Math.cos(a) * r, y, z + Math.sin(a) * r);
          const c: number[] = []; for (let v = 0; v < g2.attributes.position.count; v++) { const l = (0.8 + 0.25 * (y / h)) * tint; c.push(0.55 * l, (0.78 + 0.1 * hh(v, j)) * l, 0.38 * l); } g2.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); leaves.push(g2); } };
      const TREES: [number, number, number][] = [[-5.6, -1.6, 6.5], [6.6, -1.2, 7.0], [-2.0, -6.6, 7.5], [10.0, -1.0, 6.0], [-10.5, 1.5, 7.0], [2.5, 6.0, 7.5], [-4.0, 5.5, 6.0], [14, -4, 8], [-14, -3, 8], [0, -14, 9], [-9, -14, 8], [9, -14, 8.5], [17, 3, 8], [-17, 4, 8], [4, -18, 9], [-5, -19, 9]];
      TREES.forEach(([x, z, h], i) => tree(Fd[0] + x, Fd[2] + z, h, i + 3));
      for (let i = 0, k = 0; i < 400 && k < 70; i++) { const a = hh(i, 61) * 6.283, d = 22 + 40 * hh(i, 62), x = Math.cos(a) * d, z = Math.sin(a) * d; k++; tree(Fd[0] + x, Fd[2] + z, 7 + 5 * hh(i, 63), i + 100); }
      const leafM = new THREE.MeshStandardMaterial({ color: "#5a7a3a", roughness: 0.95, vertexColors: true, flatShading: true }), barkM = std("#5a4434", 0.95);
      for (const [gs, m] of [[leaves, leafM], [wood, barkM]] as const) { const me = new THREE.Mesh(mergeGeometries(gs as THREE.BufferGeometry[]), m); me.castShadow = true; me.receiveShadow = true; G.add(me); }
      // haystacks, a hand pump, a string cot, clay pots, grass tufts
      const strawM = new THREE.MeshStandardMaterial({ map: cvTex(256, 256, (g) => { g.fillStyle = "#c8a85a"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { g.strokeStyle = `rgba(${120 + 100 * hh(i, 1)},${90 + 80 * hh(i, 2)},40,0.6)`; g.beginPath(); const x = hh(i, 3) * 256, y = hh(i, 4) * 256; g.moveTo(x, y); g.lineTo(x + 10 * (hh(i, 5) - 0.5), y + 14); g.stroke(); } }), roughness: 1 });
      for (const [x, z, s] of [[-6.5, -5.8, 1.2], [-5.2, -6.4, 0.9], [7.6, -6.6, 1.1], [-12, 3, 1.3]] as const) { const hs = new THREE.Mesh(jitter(new THREE.ConeGeometry(1.1 * s, 2.0 * s, 16, 3), 0.15, x * 3), strawM); hs.position.set(Fd[0] + x, s, Fd[2] + z); hs.castShadow = true; hs.receiveShadow = true; G.add(hs); }
      { const pg = new THREE.Group(); pg.position.set(Fd[0] - 2.2, 0, Fd[2] - 2.0); G.add(pg); const ir = std("#3a4448", 0.5, 0.7); box(0.6, 0.08, 0.6, std("#8a8478", 0.9), 0, 0.04, 0, pg); cyl(0.06, 0.07, 0.9, ir, 0, 0.5, 0, pg); const sp = cyl(0.025, 0.025, 0.3, ir, 0.1, 0.8, 0, pg); sp.rotation.z = 1.3; const hd = box(0.6, 0.03, 0.03, ir, -0.25, 1.0, 0, pg); hd.rotation.z = -0.3; }
      { const cg = new THREE.Group(); cg.position.set(Fd[0] - 3.6, 0, Fd[2] - 2.4); cg.rotation.y = 0.2; G.add(cg); const w2 = std("#6a4a2a", 0.8); for (const [a, b] of [[-0.85, -0.4], [0.85, -0.4], [-0.85, 0.4], [0.85, 0.4]]) cyl(0.035, 0.035, 0.45, w2, a, 0.22, b, cg, 8);
        box(1.8, 0.05, 0.06, w2, 0, 0.42, -0.4, cg); box(1.8, 0.05, 0.06, w2, 0, 0.42, 0.4, cg); const web = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.78), new THREE.MeshStandardMaterial({ map: cvTex(128, 64, (g) => { g.fillStyle = "#d8c8a0"; g.fillRect(0, 0, 128, 64); g.strokeStyle = "#8a7a5a"; for (let i = 0; i < 128; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.stroke(); } for (let i = 0; i < 64; i += 6) { g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); } }), roughness: 1, side: THREE.DoubleSide })); web.rotation.x = -Math.PI / 2; web.position.y = 0.43; cg.add(web); }
      for (const [x, z, s] of [[1.6, -2.55, 0.3], [2.0, -2.6, 0.24], [-1.9, -3.0, 0.28], [4.6, -2.5, 0.26]] as const) { const pot = new THREE.Mesh(new THREE.SphereGeometry(s, 20, 14), std("#a8582e", 0.85)); pot.scale.y = 0.9; pot.position.set(Fd[0] + x, s * 0.85, Fd[2] + z); pot.castShadow = true; G.add(pot); }
      for (let i = 0, k = 0; i < 900 && k < 160; i++) { const x = -16 + 32 * hh(i, 31), z = -10 + 20 * hh(i, 32); if (z > 0.4 && z < 4.0) continue; if (Math.abs(x) < 1.3 && Math.abs(z) < 1.0) continue; if (x > 1.4 && x < 5 && z > -3 && z < 0.6) continue; if (Math.abs(x + 0.3) < 1.6 && Math.abs(z + 0.4) < 1.6) continue; k++;
        inst(hh(i, 33) < 0.45 ? "grass" : "drygrass", { h: 0.2 + 0.25 * hh(i, 34) }, Fd[0] + x, 0, Fd[2] + z, hh(i, 35) * 6, G); }
      // his plot: a patch of tilled soil, four stakes and a rope (the stakes go in during shot 4)
      this.plot.position.set(Fd[0], 0, Fd[2]); G.add(this.plot);
      const soilM = new THREE.MeshStandardMaterial({ map: cvTex(256, 256, (g) => { g.fillStyle = "#5a3c26"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 9; i++) { g.fillStyle = "rgba(30,18,10,0.35)"; g.beginPath(); g.moveTo(0, i * 29 + 8); for (let x = 0; x <= 256; x += 16) g.lineTo(x, i * 29 + 8 + 4 * Math.sin(x * 0.05 + i) + 3 * hh(x, i)); g.lineTo(256, i * 29 + 18); for (let x = 256; x >= 0; x -= 16) g.lineTo(x, i * 29 + 16 + 3 * Math.sin(x * 0.07 + i * 2)); g.fill(); }
        for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${70 + 40 * hh(i, 8)},${48 + 30 * hh(i, 9)},28,0.9)`; g.beginPath(); g.ellipse(hh(i, 10) * 256, hh(i, 11) * 256, 3 + 6 * hh(i, 12), 2 + 4 * hh(i, 13), hh(i, 14) * 3, 0, 7); g.fill(); } for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${90 + 60 * hh(i, 1)},${60 + 40 * hh(i, 2)},30,0.5)`; g.fillRect(hh(i, 3) * 256, hh(i, 4) * 256, 2, 2); } }), roughness: 1 });
      const soil = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.4), soilM); soil.rotation.x = -Math.PI / 2; soil.position.y = 0.008; soil.receiveShadow = true; this.plot.add(soil);
      const stakeM = std("#8a6a44", 0.9);
      for (const [x, z] of [[-0.85, -0.65], [0.85, -0.65], [0.85, 0.65], [-0.85, 0.65]] as const) { const s = cyl(0.025, 0.018, 0.6, stakeM, x, 0.3, z, this.plot, 8); this.stakes.push(s); }
      this.plot.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[-0.85, -0.65], [0.85, -0.65], [0.85, 0.65], [-0.85, 0.65]].map(([x, z]) => V(x, 0.4, z))), new THREE.LineBasicMaterial({ color: "#d8c8a0" })));
      // his porch: a chair and a small table with the typewriter, a lantern
      { const pg = new THREE.Group(); pg.position.set(Fd[0] + PORCH[0], 0, Fd[2] + PORCH[2]); G.add(pg); chair(pg, 0, -0.05, 0, "#6a4a2a");
        const tb = new THREE.Group(); tb.position.set(0, 0, 0.5); pg.add(tb); const w2 = std("#5a3a22", 0.7); box(0.7, 0.04, 0.45, w2, 0, 0.66, 0, tb); for (const [a, b] of [[-0.31, -0.19], [0.31, -0.19], [-0.31, 0.19], [0.31, 0.19]]) box(0.035, 0.64, 0.035, w2, a, 0.32, b, tb);
        inst("typewriter", { w: 0.34 }, 0, 0.68, 0.02, Math.PI, tb); for (let i = 0; i < 5; i++) { const pp = box(0.2, 0.003, 0.28, std("#f4efe0", 0.9), 0.25, 0.682 + 0.003 * i, 0.05, tb); pp.rotation.y = 0.1 * (hh(i, 1) - 0.5); }
        inst("lantern", { h: 0.3 }, -0.27, 0.68, -0.08, 0, tb); }
      // the funeral: a draped table, his portrait in a frame, a marigold garland, candles, flowers
      this.funeral.position.set(Fd[0] - 0.3, 0, Fd[2] - 0.4); G.add(this.funeral);
      box(1.2, 0.74, 0.6, std("#f2efe6", 0.9), 0, 0.37, 0, this.funeral);
      { const t = cvTex(512, 256, (g) => { g.fillStyle = "#f4efe2"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#7a1a1a"; g.fillRect(0, 0, 512, 22); g.fillRect(0, 234, 512, 22);
          g.fillStyle = "#1d1a16"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 92px Georgia, serif"; g.fillText("R.I.P.", 256, 92); g.font = "bold 50px Georgia, serif"; g.fillText("LAL BIHARI", 256, 172); });
        const fr = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.58), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 })); fr.position.set(0, 0.4, 0.302); this.funeral.add(fr);
        for (const x of [-0.27, 0.27]) { cyl(0.025, 0.025, 0.16, std("#f6f0dc", 0.6), x, 0.82, 0.18, this.funeral, 14);
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.2, 0.6) })); fl.scale.set(1, 1.8, 1); fl.position.set(x, 0.93, 0.18); this.funeral.add(fl); } }
      const fw = std("#3a2416", 0.6), fy = 0.74, H = 0.75, Wd = 0.5; this.frame.set(Fd[0] - 0.3, fy + 0.04, Fd[2] - 0.45);
      box(Wd + 0.08, 0.05, 0.04, fw, 0, fy + 0.025, -0.05, this.funeral); box(Wd + 0.08, 0.05, 0.04, fw, 0, fy + H + 0.025, -0.05, this.funeral);
      box(0.05, H + 0.05, 0.04, fw, -Wd / 2 - 0.015, fy + H / 2 + 0.025, -0.05, this.funeral); box(0.05, H + 0.05, 0.04, fw, Wd / 2 + 0.015, fy + H / 2 + 0.025, -0.05, this.funeral);
      const back = new THREE.Mesh(new THREE.PlaneGeometry(Wd, H), std("#d8d0bc", 1)); back.position.set(0, fy + H / 2 + 0.025, -0.075); this.funeral.add(back);
      const mari = new THREE.InstancedMesh(new THREE.SphereGeometry(0.024, 10, 8), std("#f08a12", 0.85), 90), m = new THREE.Matrix4();
      for (let i = 0; i < 90; i++) { const u = i / 89, a = Math.PI * (0.05 + 0.9 * u); m.makeTranslation(Math.cos(a) * (Wd / 2 + 0.05), fy + H + 0.06 - Math.sin(a) * H * 0.85, -0.02 + 0.01 * Math.sin(i)); mari.setMatrixAt(i, m); }
      mari.castShadow = true; this.funeral.add(mari);
      for (const x of [-0.45, 0.45]) { cyl(0.07, 0.05, 0.12, std("#8a4a2a", 0.8), x, 0.8, 0.1, this.funeral);
        const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 10, 8), std("#f6c21a", 0.8), 14); for (let i = 0; i < 14; i++) { m.makeTranslation(x + 0.08 * (hh(i, 1) - 0.5), 0.9 + 0.08 * hh(i, 2), 0.1 + 0.08 * (hh(i, 3) - 0.5)); fl.setMatrixAt(i, m); } this.funeral.add(fl); }
    }

    // ================= the cell =================
    { const G = this.sets.jail, J = JAIL;
      const stoneM = new THREE.MeshStandardMaterial({ map: rep(stones("#8a8478"), 2, 1), bumpMap: rep(stones("#8a8478"), 2, 1), bumpScale: 2, roughness: 0.95 });
      const floorM = new THREE.MeshStandardMaterial({ map: rep(tiles("#6a665e", "#5a564e"), 3, 3), roughness: 0.85 });
      const R2 = room(G, J, -4, 4, -1.4, 3.8, 2.9, stoneM, floorM, std("#4a4640", 0.95));
      // the cell's side walls (stone) and its barred front with a door
      for (const sx of [-1.5, 1.5]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.9, 1.75), stoneM); w.position.set(sx, 1.45, -0.52); w.castShadow = true; w.receiveShadow = true; R2.add(w); }
      bars(R2, 0, 1.2, 0.35, 2.75, 2.4, 22, 0, 0.014); for (const y of [0.1, 1.1, 2.35]) box(2.75, 0.05, 0.05, std("#2c2c2e", 0.4, 0.8), 0, y, 0.35, R2);
      box(0.08, 2.5, 0.08, std("#2c2c2e", 0.4, 0.8), 0.55, 1.25, 0.35, R2); box(0.06, 0.12, 0.08, std("#3a3a3a", 0.4, 0.8), 0.48, 1.1, 0.4, R2);
      // a small high window with daylight, the cot, a tin plate and cup, a bucket
      windowLight(R2, 0.4, 2.3, -1.38, 0.5, 0.35, 0, "#e8eef4"); bars(R2, 0.4, 2.3, -1.35, 0.5, 0.35, 4, 0, 0.01);
      inst("bench", { w: 1.6 }, -0.35, 0, -1.05, 0, R2);
      cyl(0.11, 0.1, 0.015, std("#a8a8a0", 0.3, 0.8), 0.8, 0.01, -0.6, R2, 24); cyl(0.04, 0.035, 0.08, std("#a8a8a0", 0.3, 0.8), 0.98, 0.04, -0.55, R2, 16); cyl(0.14, 0.12, 0.3, std("#5a5a54", 0.4, 0.7), 1.1, 0.15, -1.1, R2, 20);
      // the corridor: a bulb on the wall, a stool and a table for the guard, a key ring on a hook
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.6, 1.8) })); bulb.position.set(-2.2, 2.4, 3.7); R2.add(bulb);
      const bl = new THREE.PointLight("#ffd8a0", 1.2, 6); bl.position.set(-2.2, 2.3, 3.5); R2.add(bl);
      box(0.8, 0.04, 0.5, std("#5a3e28", 0.75), 2.6, 0.74, 2.9, R2); for (const [a, b] of [[-0.35, -0.2], [0.35, -0.2], [-0.35, 0.2], [0.35, 0.2]]) box(0.04, 0.72, 0.04, std("#5a3e28", 0.75), 2.6 + a, 0.36, 2.9 + b, R2);
      cyl(0.03, 0.03, 0.12, std("#c8a040", 0.3, 0.9), 2.4, 0.82, 2.85, R2, 12);
      for (const sx of [-1.5, 1.5]) { bars(R2, sx < 0 ? -2.75 : 2.75, 1.2, 0.35, 2.3, 2.4, 18, 0, 0.014); }
    }

    // ================= the hall =================
    { const G = this.sets.hall, Hh = HALL;
      const wallM = new THREE.MeshStandardMaterial({ map: rep(plaster("#efe4c8", "#b8885a", 0.25), 4, 1), roughness: 0.92 });
      const floorM = new THREE.MeshStandardMaterial({ map: rep(planks("#8a6a48", 10), 6, 6), roughness: 0.7 });
      const R2 = room(G, Hh, -6, 6, -2.2, 9, 4.6, wallM, floorM, std("#e8e2d2", 0.95));
      // the stage with steps, a skirt, the banner on poles; speakers at the sides
      box(4.4, 0.45, 2.3, std("#6a4a30", 0.8), 0, 0.225, -0.6, R2); box(4.42, 0.4, 0.02, std("#a8222a", 0.85), 0, 0.2, 0.56, R2);
      for (let i = 0; i < 3; i++) box(1.0, 0.15 * (i + 1), 0.3, std("#6a4a30", 0.8), 0, 0.075 * (i + 1), 1.1 - 0.3 * i, R2);
      this.banTex.vote = bannerTex("VOTE LAL BIHARI", "(the dead man)", "#b5281e"); this.banTex.club = bannerTex("ASSOCIATION OF", "DEAD PEOPLE", "#2a3a5a");
      this.banner = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.05), new THREE.MeshStandardMaterial({ map: this.banTex.vote, roughness: 0.9, side: THREE.DoubleSide })); this.banner.position.set(0, 2.9, -1.65); R2.add(this.banner);
      for (const x of [-1.85, 1.85]) cyl(0.03, 0.03, 3.4, std("#5a3a22", 0.8), x, 0.45 + 1.7, -1.65, R2, 8);
      for (const x of [-2.6, 2.6]) { box(0.45, 1.0, 0.4, std("#1e1e22", 0.6), x, 0.95, -0.9, R2); cyl(0.14, 0.14, 0.02, std("#3a3a40", 0.5, 0.5), x, 1.1, -0.69, R2, 24).rotation.x = Math.PI / 2; cyl(0.03, 0.03, 0.45, std("#2a2a2a", 0.5, 0.6), x, 0.22, -0.9, R2, 8); }
      // pillars along the side walls, tall windows, ceiling fans, tube lights
      for (const z of [0.5, 3.5, 6.5]) for (const x of [-5.6, 5.6]) box(0.5, 4.6, 0.5, std("#e8dcc0", 0.8), x, 2.3, z, R2);
      for (const z of [2.0, 5.0]) { windowLight(R2, -5.98, 2.4, z, 1.1, 1.8, Math.PI / 2); bars(R2, -5.95, 2.4, z, 1.1, 1.8, 6, Math.PI / 2); windowLight(R2, 5.98, 2.4, z, 1.1, 1.8, -Math.PI / 2); bars(R2, 5.95, 2.4, z, 1.1, 1.8, 6, -Math.PI / 2); }
      for (const [x, z] of [[-2.2, 2.4], [2.2, 2.4], [-2.2, 6.0], [2.2, 6.0]] as const) this.hallFans.push(ceilingFan(R2, x, 4.1, z));
      for (const z of [1.0, 4.0, 7.0]) { tubeLight(R2, -3.5, 4.55, z); tubeLight(R2, 3.5, 4.55, z); }
      // marigold garlands strung across the hall and along the stage front
      const mg: THREE.Matrix4[] = []; const mm = new THREE.Matrix4();
      const garland = (a: THREE.Vector3, b: THREE.Vector3, sag: number, n: number) => { for (let i = 0; i < n; i++) { const u = i / (n - 1), p = a.clone().lerp(b, u); p.y -= sag * 4 * u * (1 - u); mg.push(mm.clone().makeTranslation(p.x, p.y, p.z)); } };
      for (const z of [0.6, 2.4, 4.4, 6.4]) { garland(V(-5.4, 4.2, z), V(0, 4.2, z + 0.2), 0.7, 70); garland(V(0, 4.2, z + 0.2), V(5.4, 4.2, z), 0.7, 70); }
      garland(V(-2.2, 0.44, 0.57), V(2.2, 0.44, 0.57), 0.12, 60); garland(V(-1.85, 3.45, -1.62), V(1.85, 3.45, -1.62), 0.25, 50);
      const mi = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 8), std("#f08a12", 0.85), mg.length); mg.forEach((x, i) => { mi.setMatrixAt(i, x); mi.setColorAt(i, new THREE.Color(i % 3 ? "#f08a12" : "#f6c21a")); }); mi.castShadow = true; R2.add(mi);
      // chairs stacked along the side walls, a long table with a white cloth
      for (let i = 0; i < 6; i++) { chair(R2, -5.0, 1.4 + 0.6 * i, Math.PI / 2, "#3a5a8a"); chair(R2, 5.0, 1.4 + 0.6 * i, -Math.PI / 2, "#3a5a8a"); }
      box(2.0, 0.75, 0.7, std("#f4f2ea", 0.9), -3.6, 0.375, -1.3, R2);
      // the microphone (rally) and the lectern with the trophy (prize)
      const met = std("#202022", 0.35, 0.8); this.mic.position.set(0.28, 0.45, -0.05); R2.add(this.mic);
      cyl(0.012, 0.012, 1.35, met, 0, 0.675, 0, this.mic, 10); cyl(0.14, 0.14, 0.02, met, 0, 0.01, 0, this.mic, 24); const head = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), std("#3a3a3c", 0.4, 0.7)); head.position.set(0, 1.38, 0.03); this.mic.add(head);
      this.trophy.position.set(0.58, 0.45, -0.3); R2.add(this.trophy); const lw = std("#5a3a22", 0.7);
      box(0.5, 1.05, 0.4, lw, 0, 0.525, 0, this.trophy); box(0.56, 0.05, 0.46, lw, 0, 1.07, 0, this.trophy);
      const gold = new THREE.MeshStandardMaterial({ color: "#e6b832", roughness: 0.25, metalness: 1 });
      const cup = new THREE.Mesh(new THREE.LatheGeometry([[0.0, 0], [0.07, 0], [0.07, 0.03], [0.025, 0.05], [0.02, 0.12], [0.03, 0.14], [0.09, 0.2], [0.1, 0.3], [0.095, 0.31]].map(([x, y]) => new THREE.Vector2(x, y)), 32), gold); cup.position.y = 1.14; cup.castShadow = true; this.trophy.add(cup);
      for (const sx of [-1, 1]) { const hd = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 8, 20, Math.PI), gold); hd.position.set(sx * 0.1, 1.38, 0); hd.rotation.z = sx * -Math.PI / 2; this.trophy.add(hd); }
      box(0.12, 0.05, 0.1, std("#2a1a10", 0.6), 0, 1.115, 0, this.trophy);
    }

    this.key = new THREE.DirectionalLight("#fff0dc", 2.0); this.key.castShadow = true; this.key.shadow.mapSize.set(4096, 4096); this.key.shadow.radius = 4; this.key.shadow.blurSamples = 16;
    this.hemi = new THREE.HemisphereLight("#e8e4dc", "#5a4a3a", 0.3);
    R.add(this.key, this.key.target, this.hemi);
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = shotById(id), L = LIGHTS[s.light], set = s.set;
    const BG = (globalThis as any).__BG as undefined | { cam?: { pos: [number, number, number]; look: [number, number, number]; fov: number } };
    const c0 = camAt(id, f), c = BG?.cam ? { ...c0, ...BG.cam, roll: 0 } : c0;
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.03; cam.far = 400; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.layers.enable(NOINK);
    const focus = V(...c.look);
    for (const [k, g] of Object.entries(this.sets)) g.visible = k === set;
    scene.environment = hdr(set as HdrName); scene.environmentIntensity = set === "field" ? 0.9 : set === "jail" ? 0.55 : 0.75;
    scene.background = new THREE.Color("#202020"); scene.fog = null; scene.backgroundIntensity = 1;
    if (set === "field") { scene.background = hdr("sky"); scene.backgroundIntensity = 0.8; scene.backgroundRotation.set(0, 2.0, 0); scene.fog = new THREE.FogExp2("#c8c4b4", 0.008); }
    const tgt = V(c.look[0], Math.max(0, Math.min(c.look[1], 2)), c.look[2]);
    this.key.position.copy(tgt).add(set === "field" ? V(5, 10, 6) : set === "office" ? V(-4, 5, 1.5) : set === "jail" ? V(0.6, 6, -3) : V(2.5, 6, 4)); this.key.target.position.copy(tgt);
    this.key.color.set(L.sunCol); this.key.intensity = set === "field" ? 1.8 : set === "jail" ? 0.9 : 1.1; this.hemi.intensity = set === "jail" ? 0.2 : 0.3;
    const sc = this.key.shadow.camera, big = set === "field" || set === "hall" ? 8 : 4.5; sc.left = -big; sc.right = big; sc.top = big; sc.bottom = -big; sc.near = 0.5; sc.far = 40; sc.updateProjectionMatrix();
    this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.02;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);

    // ---- the stamp: hovers, slams down on its frame, lifts; the mark stays on the page ----
    { let y = 0.32, mark: string | null = null; this.stamp.visible = set === "office";
      for (const [z, sid, w] of STAMPS) { if (sid !== id) continue; const q = f - z;
        if (q < -8) y = 1.07; else if (q < 0) y = 0.82 + 0.25 * smooth(-q / 8) ** 0.5; else if (q < 3) y = 0.8; else if (q < 12) y = 0.8 + 0.3 * smooth((q - 3) / 9); else y = 1.1;
        if (q >= 0) mark = w; }
      const m0 = this.marks.DEAD, m1 = this.marks.ALIVE;
      const deadOn = id === 2 || id === 3 || id === 7 || id === 10 || (id === 13 && mark !== "ALIVE") || mark === "DEAD";
      m0.visible = deadOn && !(id === 13 && mark === "ALIVE"); m1.visible = id === 13 && mark === "ALIVE";
      if (STAMPS.some(([, sid]) => sid === id)) this.stamp.position.set(0.12, y, 0.22); else this.stamp.position.set(0.3, 0.8, 0.0); }
    this.fan.rotation.y = f * 0.35; for (const fn of this.hallFans) fn.rotation.y = f * 0.3;
    // ---- the cash slides across the desk (shot 3) and vanishes into his pocket; the lawsuit lands (shot 7) ----
    { const e = this.envelope; e.visible = id === 3 && f >= wf(22) && f < wf(27) + 6; const u = smooth((f - wf(23)) / 12), u2 = smooth((f - wf(27)) / 6);
      e.position.set(0.15 - 0.2 * u, 0.79 + 0.12 * u2, 0.25 - 0.55 * u - 0.3 * u2); e.rotation.y = 0.3 - 0.4 * u;
      const sf = this.suit; sf.visible = id === 7 && f >= SUIT - 6; const q = f - SUIT; sf.position.set(0.25, 0.79 + (q < 0 ? 0.25 * (-q / 6) ** 2 : 0), 0.3); sf.rotation.y = -0.2; }
    // ---- the plot's stakes go in on the hammer blows (shot 4); the funeral only in shot 11 ----
    { const hits = [wf(32) + 6, wf(33) + 2, wf(34), wf(35) + 2]; this.stakes.forEach((s2, i) => { const k = id === 4 ? clamp01((f - hits[i]) / 3) : 1; s2.position.y = 0.3 + 0.18 * (1 - k); });
      this.plot.visible = id === 4 || id === 5 || id === 11 || id === 12; this.funeral.visible = id === 11; }
    (this.banner.material as THREE.MeshStandardMaterial).map = id === 9 ? this.banTex.vote : this.banTex.club; this.mic.visible = id === 9; this.trophy.visible = id === 15;

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const sunDir = this.key.position.clone().sub(this.key.target.position).normalize();
    const st = stage(id, t, f, { pos: cam.position, right, sun: sunDir }, this);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0; const used: Actor[] = [];
    for (const p of (globalThis as any).__NOCAST ? [] : st.places) {
      const sc2 = p.scale ?? 1, sq = p.squash ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5 * sc2))) continue;
      const a = this.actor(ai++); const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw); a.mesh.visible = true; a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set((p.mirror ? -sc2 : sc2) / Math.sqrt(sq), sc2 * sq, sc2); a.mesh.castShadow = true; used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0; const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++); e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw); e2.use(!!p.soft); e2.mesh.visible = true; e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0); else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1); fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    void FPS; void t;
    return focus;
  }
}
