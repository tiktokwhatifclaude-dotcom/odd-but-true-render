// "Germany's most wanted cow" as one three.js scene. Every place is a real 3D set: the farm (pasture, electric fence,
// red barn, farmhouse, cattle trailer, hay bales, forest edge), the herd's field, the animal sanctuary (stable, straw,
// flowers), the Bavarian forest (pines, undergrowth, road, police car, hunters' high seat, helicopter, the search kit),
// a living room with the TV on, the newspaper office. Only the people and the cows are drawn.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { V } from "./build";
import { LIGHTS } from "./lights";
import { CHAR } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FARM, FOREST, ROOM, NEWS, FIELD, SANCT, FENCE_Z, ROAD_Z, BREAK, BREAK2, BRAKE, SLAM, shotById, FPS, camAt, SetName, clamp01 } from "./story";
import { inst, hdr, ModelName, HdrName } from "./assets";

export const NEED_MODELS: ModelName[] = ["police", "crt", "table", "typewriter", "grass", "drygrass", "lantern", "house", "jeep", "pole", "lamp", "jug"];
export const NEED_HDRS: HdrName[] = ["field", "forest", "room", "sky"];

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
/** the front page of the newspaper: headline, a drawn photo of her, columns */
const frontPage = () => cvTex(768, 1024, (g) => {
  g.fillStyle = "#f2efe6"; g.fillRect(0, 0, 768, 1024);
  g.fillStyle = "#c81e1e"; g.fillRect(0, 0, 768, 120); g.fillStyle = "#ffffff"; g.font = "900 92px 'Arial Black', Impact, sans-serif"; g.textAlign = "center"; g.fillText("DAILY", 384, 96);
  g.fillStyle = "#111"; g.font = "900 118px 'Arial Black', Impact, sans-serif"; g.fillText("SAVE", 384, 260); g.fillText("YVONNE!", 384, 380);
  g.fillStyle = "#c81e1e"; g.font = "900 64px 'Arial Black', Impact, sans-serif"; g.fillText("€10,000 REWARD", 384, 470);
  g.fillStyle = "#cfc9b8"; g.fillRect(60, 510, 648, 330);
  // a simple printed photo of a brown-and-white cow in a field
  g.fillStyle = "#9cc06a"; g.fillRect(60, 700, 648, 140); g.fillStyle = "#cfe3f0"; g.fillRect(60, 510, 648, 190);
  g.fillStyle = "#f4f0e8"; g.beginPath(); g.ellipse(360, 700, 170, 80, 0, 0, 7); g.fill(); g.fillStyle = "#8a4a24"; g.beginPath(); g.ellipse(300, 680, 70, 40, 0.3, 0, 7); g.fill();
  g.fillStyle = "#f4f0e8"; g.beginPath(); g.ellipse(540, 640, 62, 48, -0.3, 0, 7); g.fill(); g.fillStyle = "#e8b0a8"; g.beginPath(); g.ellipse(585, 660, 30, 24, 0, 0, 7); g.fill();
  g.fillStyle = "#8a4a24"; for (const x of [250, 300, 420, 470]) g.fillRect(x, 750, 22, 70);
  g.fillStyle = "#555"; for (let c = 0; c < 3; c++) for (let r = 0; r < 7; r++) g.fillRect(60 + c * 220, 870 + r * 20, 200 - 30 * ((r * 7 + c) % 3 === 0 ? 1 : 0), 8);
});

export class World {
  root = new THREE.Group();
  private pool = new Pool(); private actors: Actor[] = []; private fxs: Fx[] = [];
  private key: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sets: Record<SetName, THREE.Group> = { farm: new THREE.Group(), forest: new THREE.Group(), room: new THREE.Group(), news: new THREE.Group() };
  private wires: THREE.Mesh[] = []; private snapped: THREE.Group = new THREE.Group(); private car = new THREE.Group(); private heli = new THREE.Group(); private rotor = new THREE.Group(); private tail = new THREE.Group();
  private paper = new THREE.Group(); private tvScreen!: THREE.MeshBasicMaterial; private beam!: THREE.Mesh; private sunMat: THREE.MeshBasicMaterial | null = null;
  private irLight = new THREE.PointLight("#60ff90", 3, 6, 1.6); private irScreen = new THREE.MeshBasicMaterial({ color: "#103010" }); private ballLight = new THREE.PointLight("#c890ff", 2, 4, 1.5); private ballCore = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    for (const s of Object.values(this.sets)) R.add(s);
    const std = (c: string, r = 0.8, mt = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt });
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; p.add(b); return b; };
    const cyl = (r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D, seg = 16) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, y, z); c.castShadow = true; c.receiveShadow = true; p.add(c); return c; };
    const room = (G: THREE.Object3D, at: number[], x0: number, x1: number, z0: number, z1: number, h: number, wallM: THREE.Material, floorM: THREE.Material, ceilM: THREE.Material) => {
      const R2 = new THREE.Group(); R2.position.set(at[0], 0, at[2]); G.add(R2); const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorM); fl.rotation.x = -Math.PI / 2; fl.position.set(cx, 0, cz); fl.receiveShadow = true; R2.add(fl);
      const ce = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ceilM); ce.rotation.x = Math.PI / 2; ce.position.set(cx, h, cz); R2.add(ce);
      const wall = (len: number, x: number, z: number, ry: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, h), wallM); m.position.set(x, h / 2, z); m.rotation.y = ry; m.receiveShadow = true; R2.add(m); };
      wall(w, cx, z0, 0); wall(w, cx, z1, Math.PI); wall(d, x0, cz, Math.PI / 2); wall(d, x1, cz, -Math.PI / 2);
      return R2;
    };
    const jitter = (g: THREE.BufferGeometry, k: number, seed: number) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = 1 + k * (hh(Math.round(p.getX(i) * 50) + Math.round(p.getY(i) * 70) * 31 + Math.round(p.getZ(i) * 90) * 17, seed) - 0.5); p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); } g.computeVertexNormals(); return g; };
    // ---- pines (bark trunk + whorls of needle branches) and leafy bushes, merged per set ----
    const barkM = new THREE.MeshStandardMaterial({ map: cvTex(128, 512, (g) => { g.fillStyle = "#4a382a"; g.fillRect(0, 0, 128, 512); for (let i = 0; i < 260; i++) { const x = hh(i, 1) * 128, y = hh(i, 2) * 512, v = 40 + 50 * hh(i, 3); g.fillStyle = `rgb(${v + 20},${v + 8},${v - 6})`; g.fillRect(x, y, 2 + 5 * hh(i, 4), 10 + 40 * hh(i, 5)); } }), roughness: 0.95 });
    const needleTex = cvTex(512, 256, (g) => { const twig = (x0: number, y0: number, len: number, ang: number, w: number, depth: number) => {
        const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len; g.strokeStyle = "#3a2c1e"; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
        for (let t = 0.05; t < 1; t += 0.018) { const px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t, nl = (depth ? 16 : 24) * (1.1 - 0.6 * t);
          for (const sd of [-1, 1]) { const a2 = ang + sd * (0.75 + 0.35 * hh(Math.floor(t * 999), x0)), v = hh(Math.floor(t * 777) + sd, y0); g.strokeStyle = `rgb(${28 + 30 * v},${58 + 40 * v},${24 + 18 * v})`; g.lineWidth = 2;
            g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a2) * nl, py + Math.sin(a2) * nl); g.stroke(); } }
        if (depth) for (let k = 1; k < 6; k++) { const t = k / 6.5; twig(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, len * (0.42 - 0.05 * k), ang + (k % 2 ? 0.7 : -0.7), w * 0.5, 0); } };
      twig(4, 128, 490, 0, 5, 1); });
    const needleM = new THREE.MeshStandardMaterial({ map: needleTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85, vertexColors: true });
    const leafM = new THREE.MeshStandardMaterial({ color: "#4a6a32", roughness: 0.95, vertexColors: true, flatShading: true });
    const forest = (G: THREE.Object3D) => { const nd: THREE.BufferGeometry[] = [], tk: THREE.BufferGeometry[] = [], bush: THREE.BufferGeometry[] = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      const pine = (x: number, z: number, h: number, seed: number, low = 0.18) => {
        const tr = new THREE.CylinderGeometry(h * 0.005, h * 0.028, h, 10); tr.translate(x, h / 2, z); tk.push(tr);
        const tint = new THREE.Color().setHSL(0.27 + 0.04 * hh(seed, 1), 0.35 + 0.2 * hh(seed, 2), 0.3 + 0.12 * hh(seed, 3)), lv = 10 + Math.floor(3 * hh(seed, 4));
        for (let i = 0; i < lv; i++) { const u = i / lv, y = h * (low + (1 - low) * u), len = h * 0.28 * Math.pow(1 - u, 0.85) + 0.35, nb = u > 0.85 ? 5 : 10;
          for (let k = 0; k < nb; k++) { const ang = (k / nb) * 6.283 + hh(i * 13 + k, seed) * 0.8 + i * 0.7, droop = -0.25 - 0.35 * (1 - u) - 0.15 * hh(k, seed + i);
            for (const flat of [true, false]) { const pg = new THREE.PlaneGeometry(len, len * 0.62); pg.translate(len / 2, 0, 0); if (flat) pg.rotateX(-Math.PI / 2);
              e.set(0, ang, droop, "YZX"); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)); pg.applyMatrix4(m4);
              const sh = (0.75 + 0.3 * u) * (0.9 + 0.2 * hh(k, i)), c: number[] = []; for (let v = 0; v < pg.attributes.position.count; v++) c.push(tint.r * 2.2 * sh, tint.g * 2.2 * sh, tint.b * 2.2 * sh);
              pg.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); nd.push(pg); } } } };
      const shrub = (x: number, z: number, s: number, i: number) => { const tint = 0.75 + 0.5 * hh(i, 33);
        for (let j = 0; j < 7; j++) { const g = jitter(new THREE.IcosahedronGeometry(s * (0.45 + 0.35 * hh(j, i)), 2), 0.5, i * 7 + j); g.translate(x + (hh(j, i + 1) - 0.5) * s * 1.6, s * (0.35 + 0.5 * hh(j, i + 2)), z + (hh(j, i + 3) - 0.5) * s * 1.2);
          const c: number[] = []; for (let v = 0; v < g.attributes.position.count; v++) c.push(0.9 * tint, (1.0 + 0.1 * hh(v, j)) * tint, 0.8 * tint); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); bush.push(g); } };
      return { pine, shrub, done: () => { for (const [gs, m] of [[nd, needleM], [tk, barkM], [bush, leafM]] as const) if ((gs as THREE.BufferGeometry[]).length) { const me = new THREE.Mesh(mergeGeometries(gs as THREE.BufferGeometry[]), m); me.castShadow = true; me.receiveShadow = true; G.add(me); } } };
    };
    // ---- ground: grass with large-scale colour patches ----
    const grassTex = cvTex(1024, 1024, (g) => { g.fillStyle = "#5e7a3a"; g.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 26000; i++) { const x = hh(i, 3) * 1024, y = hh(i, 4) * 1024, v = hh(i, 5), dry = hh(i, 6) < 0.12; g.strokeStyle = dry ? `rgb(${150 + 40 * v},${140 + 30 * v},${80 + 20 * v})` : `rgb(${54 + 45 * v},${86 + 55 * v},${30 + 22 * v})`; g.lineWidth = 1.5; const a = -1.57 + (hh(i, 7) - 0.5) * 0.9, l = 6 + 10 * hh(i, 8); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });
    const ground = (G: THREE.Object3D, cx: number, cz: number, size: number, tex: THREE.Texture, reps: number, tint = 1) => {
      const gg = new THREE.PlaneGeometry(size, size, 140, 140); gg.rotateX(-Math.PI / 2); const pp = gg.attributes.position, cc: number[] = [];
      for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), z = pp.getZ(i), n = 0.5 * Math.sin(x * 0.13 + 1.3) * Math.cos(z * 0.11) + 0.3 * Math.sin(x * 0.41 + z * 0.37) + 0.2 * (hh(i, 9) - 0.5), k = (0.84 + 0.2 * n) * tint; cc.push(k * (1 + 0.1 * n), k, k * (0.95 - 0.06 * n)); }
      gg.setAttribute("color", new THREE.Float32BufferAttribute(cc, 3));
      const m = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ map: rep(tex, reps, reps), bumpMap: rep(tex, reps, reps), bumpScale: 1.2, roughness: 0.97, vertexColors: true })); m.position.set(cx, 0, cz); m.receiveShadow = true; G.add(m); };
    const fencePost = (p: THREE.Object3D, x: number, z: number, h = 1.25) => cyl(0.06, 0.07, h, std("#6a5238", 0.9), x, h / 2, z, p, 8);
    const woodM = new THREE.MeshStandardMaterial({ map: planks("#7a4a2e", 9), roughness: 0.85 });
    // ---- small props that fill the sets: rocks, logs, stumps, ferns, wildflowers, milk cans, buckets, a tractor ----
    const rockM = new THREE.MeshStandardMaterial({ color: "#8a8a82", roughness: 0.95, flatShading: true, vertexColors: true });
    const rock = (p: THREE.Object3D, x: number, z: number, s: number, i: number) => { const g = jitter(new THREE.IcosahedronGeometry(s, 1), 0.55, i); g.scale(1.3, 0.7, 1.0); const c: number[] = [];
      const pp = g.attributes.position; for (let v = 0; v < pp.count; v++) { const up = pp.getY(v) > s * 0.25, k = 0.8 + 0.3 * hh(v, i); c.push(up ? 0.55 * k : k, up ? 0.75 * k : k, up ? 0.42 * k : 0.95 * k); } g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
      const m = new THREE.Mesh(g, rockM); m.position.set(x, s * 0.25, z); m.rotation.y = hh(i, 3) * 6; m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
    const logM = new THREE.MeshStandardMaterial({ map: cvTex(256, 128, (g) => { g.fillStyle = "#4e3a28"; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${20 + 40 * hh(i, 1)},${16 + 30 * hh(i, 2)},10,0.6)`; g.fillRect(hh(i, 3) * 256, hh(i, 4) * 128, 30 + 60 * hh(i, 5), 2); } for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(80,120,40,${0.3 + 0.3 * hh(i, 6)})`; g.beginPath(); g.ellipse(hh(i, 7) * 256, hh(i, 8) * 40, 10 + 20 * hh(i, 9), 6, 0, 0, 7); g.fill(); } }), roughness: 0.95 });
    const endM = std("#c8a878", 0.9);
    const log = (p: THREE.Object3D, x: number, z: number, len: number, r: number, ry: number) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, len, 14), [logM, endM, endM]); l.rotation.set(0, ry, Math.PI / 2); l.position.set(x, r * 0.9, z); l.castShadow = true; l.receiveShadow = true; p.add(l); };
    const stump = (p: THREE.Object3D, x: number, z: number, r: number) => { const st = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.3, r * 1.4, 14), [logM, endM, endM]); st.position.set(x, r * 0.7, z); st.castShadow = true; st.receiveShadow = true; p.add(st); };
    const fernTex = cvTex(256, 512, (g) => { g.strokeStyle = "#3a5a22"; g.lineWidth = 4; g.beginPath(); g.moveTo(128, 512); g.quadraticCurveTo(120, 260, 128, 10); g.stroke();
      for (let i = 0; i < 26; i++) { const t = i / 26, y = 500 - 480 * t, l = 110 * Math.sin(Math.PI * (0.15 + 0.85 * t)) * (1 - 0.5 * t);
        for (const sd of [-1, 1]) { g.fillStyle = `rgb(${50 + 40 * hh(i, sd + 2)},${100 + 50 * hh(i, sd + 3)},${36 + 20 * hh(i, sd + 4)})`; g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + sd * l * 0.6, y - 30, 128 + sd * l, y - 10); g.quadraticCurveTo(128 + sd * l * 0.5, y - 4, 128, y + 8); g.fill(); } } });
    const fernM = new THREE.MeshStandardMaterial({ map: fernTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 });
    const ferns = (p: THREE.Object3D, pts: [number, number, number][]) => { const gs: THREE.BufferGeometry[] = [];
      pts.forEach(([x, z, s], i) => { for (let k = 0; k < 7; k++) { const g = new THREE.PlaneGeometry(0.35 * s, 0.75 * s); g.translate(0, 0.37 * s, 0); g.rotateX(-0.5 - 0.5 * hh(k, i)); g.rotateY(k / 7 * 6.283 + hh(i, 2)); g.translate(x, 0, z); gs.push(g); } });
      if (gs.length) { const m = new THREE.Mesh(mergeGeometries(gs), fernM); m.castShadow = true; m.receiveShadow = true; p.add(m); } };
    const wildflowers = (p: THREE.Object3D, cx: number, cz: number, w: number, d: number, n: number, skip?: (x: number, z: number) => boolean) => { const fg = new THREE.CircleGeometry(0.03, 7); fg.rotateX(-Math.PI / 2); const fl = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.8, side: THREE.DoubleSide }), n), m4 = new THREE.Matrix4(), cols = ["#f4e04a", "#ffffff", "#f2f2f2", "#c890e8", "#f4a03a", "#e85a6a"]; let k = 0;
      for (let i = 0; i < n * 3 && k < n; i++) { const x = cx + (hh(i, 201) - 0.5) * w, z = cz + (hh(i, 202) - 0.5) * d; if (skip && skip(x, z)) continue; m4.makeRotationFromEuler(new THREE.Euler(0.5 * (hh(i, 204) - 0.5), hh(i, 205) * 6, 0.5 * (hh(i, 206) - 0.5))).setPosition(x, 0.06 + 0.1 * hh(i, 203), z); fl.setMatrixAt(k, m4); fl.setColorAt(k, new THREE.Color(cols[i % 6])); k++; }
      fl.count = k; p.add(fl); };
    const canM = std("#c8ccd0", 0.35, 0.85);
    const milkCan = (p: THREE.Object3D, x: number, z: number) => { cyl(0.16, 0.18, 0.5, canM, x, 0.25, z, p, 18); cyl(0.09, 0.16, 0.12, canM, x, 0.56, z, p, 18); cyl(0.1, 0.1, 0.05, canM, x, 0.645, z, p, 18); };
    const bucket = (p: THREE.Object3D, x: number, z: number, col: string) => cyl(0.16, 0.12, 0.3, std(col, 0.5, 0.3), x, 0.15, z, p, 16);
    const tractor = (p: THREE.Object3D, x: number, z: number, ry: number) => { const T3 = new THREE.Group(); T3.position.set(x, 0, z); T3.rotation.y = ry; p.add(T3);
      const red = std("#b8281e", 0.45, 0.2), blk = std("#1c1c1c", 0.85), rim = std("#e8c23a", 0.5, 0.3), glass = new THREE.MeshPhysicalMaterial({ color: "#a8c8d8", roughness: 0.05, transparent: true, opacity: 0.45 });
      box(1.0, 0.7, 2.0, red, 0, 1.05, 0.5, T3); box(0.9, 0.12, 1.9, std("#2a2a2a", 0.6), 0, 0.68, 0.5, T3); box(1.1, 0.1, 1.2, red, 0, 1.45, -0.7, T3);
      for (const [px, pz] of [[-0.55, -0.15], [0.55, -0.15], [-0.55, -1.25], [0.55, -1.25]] as const) box(0.05, 1.1, 0.05, blk, px, 2.0, pz, T3);
      box(1.2, 0.08, 1.25, red, 0, 2.55, -0.7, T3); for (const px of [-0.56, 0.56]) box(0.02, 0.9, 1.05, glass, px, 2.0, -0.7, T3); box(1.05, 0.9, 0.02, glass, 0, 2.0, -0.12, T3);
      box(0.6, 0.12, 0.5, std("#2a2a2a", 0.7), 0, 1.6, -0.9, T3); cyl(0.05, 0.05, 0.9, blk, 0.35, 1.85, 1.1, T3, 8);
      for (const sd of [-1, 1]) { const w = cyl(0.78, 0.78, 0.45, blk, sd * 0.85, 0.78, -0.75, T3, 28); w.rotation.z = Math.PI / 2; const r2 = cyl(0.42, 0.42, 0.47, rim, sd * 0.85, 0.78, -0.75, T3, 20); r2.rotation.z = Math.PI / 2;
        const f2 = cyl(0.42, 0.42, 0.3, blk, sd * 0.6, 0.42, 1.2, T3, 22); f2.rotation.z = Math.PI / 2; const fr = cyl(0.22, 0.22, 0.32, rim, sd * 0.6, 0.42, 1.2, T3, 16); fr.rotation.z = Math.PI / 2;
        box(0.5, 0.06, 1.0, red, sd * 0.85, 1.6, -0.75, T3); }
      const hl = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.2) }); for (const sd of [-0.3, 0.3]) { const h2 = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), hl); h2.position.set(sd, 1.15, 1.51); T3.add(h2); } };
    const wheelbarrow = (p: THREE.Object3D, x: number, z: number, ry: number) => { const B = new THREE.Group(); B.position.set(x, 0, z); B.rotation.y = ry; p.add(B); const g = std("#3a6a3a", 0.5, 0.4), m = std("#2a2a2a", 0.6, 0.5);
      const tub = box(0.6, 0.28, 0.8, g, 0, 0.55, 0, B); tub.rotation.x = 0.1; const w = cyl(0.18, 0.18, 0.08, m, 0, 0.18, 0.55, B, 16); w.rotation.z = Math.PI / 2; for (const sd of [-0.22, 0.22]) { const h = box(0.04, 0.04, 1.1, m, sd, 0.5, -0.3, B); h.rotation.x = -0.25; box(0.04, 0.4, 0.04, m, sd, 0.2, -0.25, B); } };

    // ================= the farm (pasture, fence, barn, farmhouse, trailer), the herd's field, the sanctuary =================
    { const G = this.sets.farm, F = FARM;
      ground(G, F[0] + 35, F[2] - 30, 260, grassTex, 80);
      inst("grass", { h: 0.01 }, F[0], -5, F[2], 0, G); // keep the model warm (hidden)
      // the electric fence: wooden posts, three white tape wires on insulators; the section at x 0 snaps when she hits it
      const wireM = std("#f2f2ee", 0.4);
      for (let x = -22; x <= 22; x += 2.5) { fencePost(G, F[0] + x, F[2] + FENCE_Z); for (const y of [0.45, 0.75, 1.05]) box(0.05, 0.04, 0.06, std("#f6f6f0", 0.3), F[0] + x, y, F[2] + FENCE_Z + 0.06, G); }
      for (const y of [0.45, 0.75, 1.05]) for (let x = -22; x < 22; x += 2.5) { if (x === -2.5 || x === 0) continue; const w = box(2.5, 0.012, 0.012, wireM, F[0] + x + 1.25, y, F[2] + FENCE_Z + 0.07, G); this.wires.push(w); }
      // the broken section: two loose ends per wire that swing down after the hit
      this.snapped.position.set(F[0], 0, F[2] + FENCE_Z + 0.07); G.add(this.snapped);
      for (const y of [0.45, 0.75, 1.05]) for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * 2.5, y, 0); this.snapped.add(piv); const w = box(2.5, 0.012, 0.012, wireM, -s * 1.25, 0, 0, piv); w.name = "wire"; piv.userData.s = s; }
      // the red barn (gambrel roof, white trim, big doors), the farmhouse, a cattle trailer, round hay bales
      { const B = new THREE.Group(); B.position.set(F[0] - 11, 0, F[2] - 12); B.rotation.y = 0.25; G.add(B); const red = new THREE.MeshStandardMaterial({ map: planks("#9a2e22", 14), roughness: 0.85 }), white = std("#efe9dc", 0.7);
        box(8, 4.2, 10, red, 0, 2.1, 0, B);
        const roof = (y: number, w: number, ang: number, s: number) => { const r = box(w, 0.14, 10.6, std("#3a3a3e", 0.7, 0.3), s * w * 0.42, y, 0, B); r.rotation.z = -s * ang; };
        roof(4.9, 3.0, 1.0, -1); roof(4.9, 3.0, 1.0, 1); roof(6.15, 2.6, 0.32, -1); roof(6.15, 2.6, 0.32, 1);
        const gable = new THREE.Shape([new THREE.Vector2(-4, 0), new THREE.Vector2(4, 0), new THREE.Vector2(2.7, 2.0), new THREE.Vector2(0, 2.65), new THREE.Vector2(-2.7, 2.0)]);
        for (const z of [5.0, -5.0]) { const gm = new THREE.Mesh(new THREE.ShapeGeometry(gable), red); gm.position.set(0, 4.2, z); if (z < 0) gm.rotation.y = Math.PI; B.add(gm); }
        box(3.0, 3.0, 0.08, new THREE.MeshStandardMaterial({ map: planks("#8a261c", 6), roughness: 0.85 }), 0, 1.5, 5.04, B);
        for (const [w, h, x, y] of [[3.2, 0.14, 0, 3.07], [0.14, 3.1, -1.57, 1.55], [0.14, 3.1, 1.57, 1.55]] as const) box(w, h, 0.1, white, x, y, 5.07, B);
        const xb1 = box(4.1, 0.12, 0.06, white, 0, 1.5, 5.1, B); xb1.rotation.z = 0.78; const xb2 = box(4.1, 0.12, 0.06, white, 0, 1.5, 5.1, B); xb2.rotation.z = -0.78;
        box(1.2, 1.0, 0.08, std("#1e1a18", 0.6), 0, 5.2, 5.04, B); }
      inst("house", { s: 1 }, F[0] + 14, 0, F[2] - 17, -0.35, G);
      { const T2 = new THREE.Group(); T2.position.set(F[0] - 5.5, 0, F[2] - 7.5); T2.rotation.y = 0.5; G.add(T2); const alu = std("#b8bcc0", 0.35, 0.8), dark = std("#2a2a2c", 0.6);
        box(2.2, 1.9, 4.6, alu, 0, 1.4, 0, T2); for (let i = 0; i < 9; i++) box(0.03, 0.12, 4.3, dark, 1.11, 1.2 + i * 0.18, 0, T2);
        for (const z of [-0.8, 0.8]) for (const x of [-1.15, 1.15]) { const w = cyl(0.36, 0.36, 0.25, std("#1c1c1e", 0.85), x, 0.36, z, T2, 24); w.rotation.z = Math.PI / 2; }
        const ramp = box(2.0, 0.08, 1.8, alu, 0, 0.55, 3.1, T2); ramp.rotation.x = 0.5; box(0.12, 0.12, 1.6, dark, 0, 0.5, -3.0, T2); }
      const hayM = new THREE.MeshStandardMaterial({ map: cvTex(256, 256, (g) => { g.fillStyle = "#c8a85a"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { g.strokeStyle = `rgba(${120 + 100 * hh(i, 1)},${90 + 80 * hh(i, 2)},40,0.6)`; g.beginPath(); const x = hh(i, 3) * 256, y = hh(i, 4) * 256; g.moveTo(x, y); g.lineTo(x + 14, y + 6 * (hh(i, 5) - 0.5)); g.stroke(); } }), roughness: 1 });
      for (const [x, z] of [[-6, -14], [-4.4, -14.6], [-15, -3], [6, -10]] as const) { const hb = cyl(0.75, 0.75, 1.2, hayM, F[0] + x, 0.75, F[2] + z, G, 28); hb.rotation.z = Math.PI / 2; hb.rotation.y = hh(x, 2); }
      // the forest edge beyond the meadow (where she runs), trees round the farm, the herd's field fence, the woods between
      const T = forest(G);
      for (let i = 0, k = 0; i < 4000 && k < 260; i++) { const x = 15 + 45 * hh(i, 41), z = -30 + 70 * hh(i, 42); if (Math.abs(x - 16) < 1.2 && Math.abs(z - 9) < 1.2) continue; T.pine(F[0] + x, F[2] + z, 10 + 10 * hh(i, 43), i); k++; }
      for (let i = 0, k = 0; i < 3000 && k < 120; i++) { const x = -60 + 120 * hh(i, 51), z = -40 - 15 * hh(i, 52); if (Math.hypot(x - FIELD[0] + 1.0, z - FIELD[2] - 7.5) < 6.5) continue; T.pine(F[0] + x, F[2] + z, 9 + 9 * hh(i, 53), i + 500); k++; }   // the woods between the farm and the field
      for (let i = 0, k = 0; i < 3000 && k < 60; i++) { const x = -60 + 50 * hh(i, 61), z = -30 + 50 * hh(i, 62); if (x > -20 && z > -20) continue; T.pine(F[0] + x, F[2] + z, 10 + 8 * hh(i, 63), i + 900); k++; }
      for (let i = 0; i < 26; i++) T.shrub(F[0] + 15 + 4 * hh(i, 71), F[2] - 12 + 16 * hh(i, 72), 0.6 + 0.5 * hh(i, 73), i);
      // the herd's field: its fence (wooden rails), the herd's water trough, the woods at its back
      const Fi = FIELD;
      for (let x = -16; x <= 16; x += 2.4) fencePost(G, Fi[0] + x, Fi[2] + 2.5, 1.1);
      for (const y of [0.5, 0.95]) box(32, 0.1, 0.06, std("#7a5a3a", 0.9), Fi[0], y, Fi[2] + 2.5, G);
      box(2.2, 0.5, 0.6, std("#8a8a8e", 0.4, 0.6), Fi[0] + 4.5, 0.25, Fi[2] - 3.5, G);
      for (let i = 0, k = 0; i < 2000 && k < 60; i++) { const x = -25 + 50 * hh(i, 81), z = 4.5 + 10 * hh(i, 82); if (Math.hypot(x + 1.0, z - 7.5) < 6.5) continue; T.pine(Fi[0] + x, Fi[2] + z, 9 + 9 * hh(i, 83), i + 1500); k++; }
      for (let i = 0; i < 18; i++) { const x = -14 + 28 * hh(i, 91); if (Math.abs(x + 2) < 3) continue; T.shrub(Fi[0] + x, Fi[2] + 5.6 + 1.2 * hh(i, 92), 0.6 + 0.5 * hh(i, 93), i + 40); }
      // the sanctuary: an open wooden stable with straw, a hay rack, flower beds, a little wooden sign
      const Sa = SANCT;
      { const S2 = new THREE.Group(); S2.position.set(Sa[0], 0, Sa[2] - 1.8); G.add(S2);
        box(7, 2.8, 0.12, woodM, 0, 1.4, -1.6, S2); for (const x of [-3.5, 3.5]) box(0.12, 2.8, 3.2, woodM, x, 1.4, 0, S2);
        const rf = box(7.6, 0.12, 4.2, new THREE.MeshStandardMaterial({ map: planks("#5a3a24", 12), roughness: 0.85 }), 0, 3.0, 0.2, S2); rf.rotation.x = 0.2;
        for (const x of [-3.5, 0, 3.5]) cyl(0.09, 0.09, 2.6, std("#5a3e28", 0.8), x, 1.3, 1.6, S2, 10);
        box(1.6, 0.9, 0.5, woodM, 2.2, 1.2, -1.3, S2); const hay = box(1.5, 0.35, 0.45, hayM, 2.2, 1.7, -1.3, S2); void hay; }
      const strawM = new THREE.MeshStandardMaterial({ map: rep(cvTex(512, 512, (g) => { g.fillStyle = "#d8b860"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 4000; i++) { g.strokeStyle = `rgba(${150 + 90 * hh(i, 1)},${110 + 80 * hh(i, 2)},${40 + 30 * hh(i, 6)},0.8)`; g.lineWidth = 2; g.beginPath(); const x = hh(i, 3) * 512, y = hh(i, 4) * 512, a = hh(i, 5) * 6.3; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 22, y + Math.sin(a) * 22); g.stroke(); } }), 3, 3), roughness: 1, transparent: true, alphaMap: cvTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 60, 128, 128, 128); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "#000"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }), depthWrite: false });
      const straw = new THREE.Mesh(new THREE.CircleGeometry(3.2, 40), strawM); straw.rotation.x = -Math.PI / 2; straw.position.set(Sa[0], 0.01, Sa[2] - 0.5); straw.receiveShadow = true; G.add(straw);
      for (let i = 0; i < 40; i++) { const st = box(0.22, 0.006, 0.01, std("#e0c068", 0.9), Sa[0] - 2.6 + 5.2 * hh(i, 1), 0.03, Sa[2] - 2 + 3 * hh(i, 2), G); st.rotation.y = hh(i, 3) * 6; st.rotation.z = 0.2 * hh(i, 4); }
      const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), std("#ffffff", 0.7), 160), m = new THREE.Matrix4(), cols = ["#f4d03a", "#e8483a", "#f2f2f2", "#c86ae8", "#f49a3a"];
      for (let i = 0; i < 160; i++) { const side = i % 2 ? 1 : -1; m.makeTranslation(Sa[0] + side * (3.8 + 1.4 * hh(i, 1)), 0.18 + 0.15 * hh(i, 2), Sa[2] - 2.5 + 4 * hh(i, 3)); fl.setMatrixAt(i, m); fl.setColorAt(i, new THREE.Color(cols[i % 5])); } G.add(fl);
      for (let i = 0; i < 30; i++) inst("drygrass", { h: 0.3 + 0.2 * hh(i, 4) }, Sa[0] + (i % 2 ? 1 : -1) * (3.9 + 1.3 * hh(i, 5)), 0, Sa[2] - 2.4 + 4 * hh(i, 6), i, G);
      for (let x = -8; x <= 8; x += 2) fencePost(G, Sa[0] + x, Sa[2] + 6.0, 1.1); box(16, 0.1, 0.06, std("#7a5a3a", 0.9), Sa[0], 0.9, Sa[2] + 6.0, G);
      for (let i = 0, k = 0; i < 2000 && k < 70; i++) { const x = -30 + 60 * hh(i, 101), z = -6 - 20 * hh(i, 102); T.pine(Sa[0] + x, Sa[2] + z, 9 + 9 * hh(i, 103), i + 2500); k++; }
      // more farm life: a tractor by the barn, a water trough in the pasture, milk cans, buckets, a wheelbarrow, rocks, wildflowers, poles along the lane
      tractor(G, F[0] - 8.6, F[2] - 6.2, 1.1);
      box(2.4, 0.55, 0.7, std("#8a8e92", 0.4, 0.7), F[0] - 6.8, 0.28, F[2] - 1.2, G); const wt = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.6), new THREE.MeshStandardMaterial({ color: "#3a5a6a", roughness: 0.05, metalness: 0.3 })); wt.rotation.x = -Math.PI / 2; wt.position.set(F[0] - 6.8, 0.5, F[2] - 1.2); G.add(wt);
      for (const [x, z] of [[-6.2, -6.4], [-5.8, -6.8], [-6.6, -6.9], [-10.0, -6.9]] as const) milkCan(G, F[0] + x, F[2] + z);
      bucket(G, F[0] - 3.9, F[2] - 6.0, "#d8d8d0"); bucket(G, F[0] - 7.4, F[2] - 1.9, "#c83a2a"); wheelbarrow(G, F[0] - 9.0, F[2] - 9.0, 0.7);
      for (let i = 0; i < 14; i++) rock(G, F[0] + 10 + 8 * hh(i, 301), F[2] - 6 + 14 * hh(i, 302), 0.15 + 0.25 * hh(i, 303), i + 300);
      wildflowers(G, F[0] + 2, F[2] + 2, 34, 26, 900, (x, z) => Math.abs(z - (F[2] + FENCE_Z)) < 0.4);
      for (let i = 0; i < 160; i++) { const x = -14 + 30 * hh(i, 121), z = -9 + 22 * hh(i, 122); if (Math.abs(z - FENCE_Z) < 1.2 || Math.hypot(x - 3.0, z + 2.0) < 2.2) continue; inst(hh(i, 123) < 0.6 ? "grass" : "drygrass", { h: 0.18 + 0.2 * hh(i, 124) }, F[0] + x, 0, F[2] + z, i + 700, G); }
      wildflowers(G, FIELD[0], FIELD[2] - 2, 30, 14, 500);
      T.done();
      // grass tufts round the fences and the meadow
      for (let i = 0; i < 140; i++) { const x = -18 + 36 * hh(i, 111), z = FENCE_Z + (hh(i, 112) - 0.5) * 3; if (x > -6 && x < 9) continue; inst(hh(i, 113) < 0.5 ? "grass" : "drygrass", { h: 0.2 + 0.22 * hh(i, 114) }, F[0] + x, 0, F[2] + z, i, G); }
    }

    // ================= the forest =================
    { const G = this.sets.forest, Fo = FOREST;
      const floorT = cvTex(1024, 1024, (g) => { g.fillStyle = "#4a3e2a"; g.fillRect(0, 0, 1024, 1024);
        for (let i = 0; i < 16000; i++) { const v = hh(i, 1), x = hh(i, 2) * 1024, y = hh(i, 3) * 1024; g.strokeStyle = v < 0.4 ? `rgba(${110 + 60 * hh(i, 4)},${80 + 30 * hh(i, 5)},40,0.8)` : v < 0.75 ? `rgba(${60 + 40 * hh(i, 4)},${90 + 50 * hh(i, 5)},40,0.8)` : "rgba(30,24,16,0.6)"; g.lineWidth = 1.5; const a = hh(i, 6) * 6.3, l = 4 + 10 * hh(i, 7); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });
      ground(G, Fo[0], Fo[2], 200, floorT, 70);
      // the forest road: asphalt with a worn edge and a dashed centre line
      const road = cvTex(1024, 256, (g) => { g.fillStyle = "#3e3e40"; g.fillRect(0, 0, 1024, 256); for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${hh(i, 1) < 0.5 ? "20,20,22" : "110,110,112"},0.3)`; g.fillRect(hh(i, 2) * 1024, hh(i, 3) * 256, 2, 2); } g.fillStyle = "#e8e4d8"; for (let x = 0; x < 1024; x += 128) g.fillRect(x, 124, 70, 8); g.fillStyle = "#d8d4c8"; g.fillRect(0, 12, 1024, 5); g.fillRect(0, 239, 1024, 5); });
      const rd = new THREE.Mesh(new THREE.PlaneGeometry(200, 4.2), new THREE.MeshStandardMaterial({ map: rep(road, 25, 1), roughness: 0.75 })); rd.rotation.x = -Math.PI / 2; rd.position.set(Fo[0], 0.01, Fo[2] + ROAD_Z); rd.receiveShadow = true; G.add(rd);
      // the police car on the road
      inst("police", { l: 4.9 }, 0, 0, 0, Math.PI / 2, this.car); G.add(this.car);
      // repaint it as a German police car: silver body, blue panels, no American decals, a blue POLIZEI band on each side
      this.car.traverse((o) => { const me = o as THREE.Mesh; if (!me.isMesh) return; const mn = ((me.material as THREE.Material).name || "") + " " + me.name;
        if (/decal/.test(mn)) me.visible = false;
        else if (/primary/.test(mn)) me.material = new THREE.MeshStandardMaterial({ color: "#d8dadc", roughness: 0.3, metalness: 0.6 });
        else if (/secondary/.test(mn)) me.material = new THREE.MeshStandardMaterial({ color: "#1e3e8a", roughness: 0.3, metalness: 0.5 }); });
      { const bb = new THREE.Box3().setFromObject(this.car), sz = bb.getSize(V(0, 0, 0)), band = cvTex(1024, 128, (g) => { g.fillStyle = "#1e3e8a"; g.fillRect(0, 0, 1024, 128); g.fillStyle = "#ffffff"; g.font = "bold 84px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("POLIZEI", 512, 68); });
        const long = sz.x > sz.z, L2 = (long ? sz.x : sz.z) * 0.62, mat = new THREE.MeshStandardMaterial({ map: band, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -4 });
        for (const sd of [-1, 1]) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(L2, 0.17), mat); const c3 = bb.getCenter(V(0, 0, 0));
          if (long) { pl.position.set(c3.x, bb.min.y + sz.y * 0.42, c3.z + sd * (sz.z / 2 + 0.012)); pl.rotation.y = sd > 0 ? 0 : Math.PI; } else { pl.position.set(c3.x + sd * (sz.x / 2 + 0.012), bb.min.y + sz.y * 0.42, c3.z); pl.rotation.y = sd * Math.PI / 2; }
          this.car.add(pl); } }
      // a hunters' high seat (Hochsitz) by the road
      { const H2 = new THREE.Group(); H2.position.set(Fo[0] + 10.6, 0, Fo[2] + 0.8); H2.rotation.y = -0.4; G.add(H2); const w = std("#6a4e34", 0.9);
        for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]] as const) { const pl = cyl(0.06, 0.08, 3.6, w, x * 1.1, 1.8, z * 1.1, H2, 8); pl.rotation.z = -x * 0.08; pl.rotation.x = z * 0.08; }
        box(1.5, 0.08, 1.5, w, 0, 2.8, 0, H2); box(1.5, 0.9, 0.05, woodM, 0, 3.25, 0.75, H2); box(1.7, 0.08, 1.8, std("#3a3a32", 0.8), 0, 4.0, 0, H2);
        for (let i = 0; i < 9; i++) box(0.6, 0.05, 0.06, w, 0, 0.3 + i * 0.3, 1.45 - i * 0.07, H2); }
      // the search: infrared camera on a tripod, a rope to her calf's tree, a little folding table for the psychic
      { const t = new THREE.Group(); t.position.set(Fo[0] - 5.2, 0, Fo[2] - 10.6); t.rotation.y = 0.9 + Math.PI; G.add(t); for (let i = 0; i < 3; i++) { const lg = cyl(0.015, 0.015, 1.3, std("#2a2a2c", 0.5, 0.6), Math.sin(i * 2.09) * 0.25, 0.62, Math.cos(i * 2.09) * 0.25, t, 6); lg.rotation.set(Math.cos(i * 2.09) * 0.35, 0, -Math.sin(i * 2.09) * 0.35); }
        box(0.32, 0.22, 0.4, std("#3a3a3e", 0.4, 0.5), 0, 1.35, 0, t); const lens = cyl(0.08, 0.09, 0.14, std("#1a1a1c", 0.2, 0.6), 0, 1.35, 0.25, t, 20); lens.rotation.x = Math.PI / 2; const red = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.3, 0.2) })); red.position.set(0.12, 1.43, 0.2); t.add(red);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.17), this.irScreen); scr.position.set(0, 1.36, -0.205); scr.rotation.y = Math.PI; t.add(scr); this.irLight.position.set(0, 1.4, -0.5); t.add(this.irLight);
        box(0.12, 0.08, 0.1, std("#2a2a2e", 0.4, 0.5), 0.0, 1.5, -0.1, t); }
      cyl(0.07, 0.08, 1.3, std("#6a5238", 0.9), Fo[0] + 0.25, 0.65, Fo[2] - 10.95, G, 8); // the post her calf is tied to
      const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(Fo[0] + 0.25, 0.9, Fo[2] - 10.95), V(Fo[0] + 0.45, 0.6, Fo[2] - 10.7), V(Fo[0] + 0.6, 0.62, Fo[2] - 10.4)]), 12, 0.012, 6), std("#c8b48a", 0.9)); G.add(rope);
      { const tb = new THREE.Group(); tb.position.set(Fo[0] + 4.5, 0, Fo[2] - 10.0); G.add(tb); box(0.7, 0.03, 0.5, std("#5a2a6a", 0.9), 0, 0.72, 0, tb); for (const [x, z] of [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]] as const) cyl(0.015, 0.015, 0.72, std("#2a2a2a", 0.5, 0.5), x, 0.36, z, tb, 6);
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), new THREE.MeshPhysicalMaterial({ color: "#e8e0ff", roughness: 0.05, transmission: 0.8, thickness: 0.1 })); ball.position.set(0, 0.84, 0); tb.add(ball); const core = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), this.ballCore); core.position.set(0, 0.84, 0); tb.add(core); this.ballLight.position.set(0, 0.95, 0.1); tb.add(this.ballLight);
        box(0.16, 0.035, 0.16, std("#c8a040", 0.35, 0.8), 0, 0.755, 0, tb);
        for (const x of [-0.25, 0.25]) { cyl(0.025, 0.025, 0.1, std("#f6f0dc", 0.6), x, 0.79, 0.15, tb, 10); const fl = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.2, 0.6) })); fl.scale.y = 1.8; fl.position.set(x, 0.86, 0.15); tb.add(fl); } }
      // the helicopter (police blue / white): fuselage, glass, tail boom, skids, spinning rotors; its searchlight beam
      { const Hc = this.heli, blue = std("#1e3e8a", 0.3, 0.45), white = std("#f4f4f2", 0.3, 0.35), dark = std("#1a1a1c", 0.4, 0.5), steel = std("#8a8e92", 0.35, 0.8);
        const glassM = new THREE.MeshPhysicalMaterial({ color: "#20303e", roughness: 0.05, metalness: 0.4, clearcoat: 1 });
        // fuselage: a rounded pod, white top, blue belly band, tapered nose with dark glazing
        const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.85, 1.6, 8, 24), white); pod.rotation.x = Math.PI / 2; pod.scale.set(1.0, 1.0, 0.92); Hc.add(pod);
        const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.862, 1.6, 8, 24, ), blue); belly.rotation.x = Math.PI / 2; belly.scale.set(1.0, 1.0, 0.55); belly.position.y = -0.38; Hc.add(belly);
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.84, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), glassM); nose.rotation.x = Math.PI / 2; nose.scale.set(0.98, 1.15, 0.8); nose.position.set(0, 0.12, 1.15); Hc.add(nose);
        for (const sd of [-1, 1]) { const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), glassM); win.position.set(sd * 0.851, 0.25, 0.2); win.rotation.y = sd * Math.PI / 2; Hc.add(win);
          const band = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.2), new THREE.MeshStandardMaterial({ map: cvTex(512, 64, (g) => { g.fillStyle = "#1e3e8a"; g.fillRect(0, 0, 512, 64); g.fillStyle = "#fff"; g.font = "bold 48px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("POLIZEI", 256, 34); }), roughness: 0.4, side: THREE.DoubleSide }));
          band.position.set(sd * 0.855, -0.12, -0.55); band.rotation.y = sd * Math.PI / 2; Hc.add(band); }
        // engine housing on top, exhausts
        const eng = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.1, 6, 16), white); eng.rotation.x = Math.PI / 2; eng.position.set(0, 0.82, -0.4); eng.scale.set(1, 0.7, 1); Hc.add(eng);
        for (const sd of [-1, 1]) { const ex = cyl(0.09, 0.09, 0.25, dark, sd * 0.3, 0.85, -1.15, Hc, 10); ex.rotation.x = Math.PI / 2; }
        // tail boom, fenestron ring and fin, stabilizer with endplates
        const boom = cyl(0.14, 0.32, 3.6, white, 0, 0.3, -2.7, Hc, 16); boom.rotation.x = Math.PI / 2;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.1, 10, 28), blue); ring.rotation.y = Math.PI / 2; ring.position.set(0, 0.42, -4.55); Hc.add(ring);
        const fin = box(0.08, 0.9, 0.7, blue, 0, 0.95, -4.75, Hc); fin.rotation.x = -0.35; box(0.05, 0.6, 0.05, dark, 0, 0.42, -4.55, Hc);
        box(1.5, 0.05, 0.35, white, 0, 0.32, -3.6, Hc); for (const sd of [-0.75, 0.75]) box(0.04, 0.35, 0.3, blue, sd, 0.42, -3.6, Hc);
        // skids
        for (const x of [-0.7, 0.7]) { const sk = cyl(0.04, 0.04, 2.6, steel, x, -1.08, 0.1, Hc, 8); sk.rotation.x = Math.PI / 2; for (const z of [-0.55, 0.65]) { const st = box(0.06, 0.55, 0.06, steel, x * 0.82, -0.82, z, Hc); st.rotation.z = x * 0.45; } }
        // searchlight and anti-collision lights
        const sl = cyl(0.1, 0.12, 0.14, dark, 0.35, -0.75, 1.0, Hc, 12); void sl; const lens2 = new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.3, 2.0) })); lens2.rotation.x = Math.PI / 2; lens2.position.set(0.35, -0.83, 1.0); Hc.add(lens2);
        // rotor: mast, hub, four long blades plus a faint motion-blur disc
        cyl(0.08, 0.1, 0.35, dark, 0, 1.12, -0.2, Hc, 10); this.rotor.position.set(0, 1.3, -0.2); Hc.add(this.rotor);
        cyl(0.18, 0.18, 0.1, dark, 0, 0, 0, this.rotor, 14);
        for (let i = 0; i < 4; i++) { const arm = new THREE.Group(); arm.rotation.y = i * Math.PI / 2; this.rotor.add(arm); const bl = box(4.8, 0.025, 0.24, dark, 2.45, 0, 0, arm); bl.rotation.x = 0.06; box(0.3, 0.028, 0.245, std("#e8c020", 0.5), 4.7, 0.002, 0, arm); }
        const disc = new THREE.Mesh(new THREE.CircleGeometry(4.9, 48), new THREE.MeshBasicMaterial({ color: "#202024", transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.02; this.rotor.add(disc);
        this.tail.position.set(0.16, 0.42, -4.55); Hc.add(this.tail); for (let i = 0; i < 3; i++) { const tb2 = box(0.03, 0.6, 0.06, dark, 0, 0, 0, this.tail); tb2.rotation.x = i * Math.PI / 3; } this.tail.rotation.order = "XYZ";
        Hc.traverse((o) => { (o as THREE.Mesh).castShadow = true; });
        Hc.position.set(Fo[0] - 0.2, 15, Fo[2] - 10.5); Hc.rotation.y = 0.6; G.add(Hc); }
      // dense forest all round; the road corridor, the dodge path, the search clearing and her meadow clearing stay open
      const T = forest(G);
      const free = (x: number, z: number) => Math.abs(z - ROAD_Z) > 3.2 && !(x > -7 && x < 7 && z > -3 && z < 3.3) && !(x > -8 && x < 7 && z > -13 && z < -5) && Math.hypot(x + 8.5, z + -12.5) > 4.5 && !(x > -9 && x < -2 && z > 8 && z < 10) && !(x > 8 && x < 13 && z > -2 && z < 3.5);
      for (let i = 0, k = 0; i < 8000 && k < 420; i++) { const x = -60 + 120 * hh(i, 41), z = -50 + 100 * hh(i, 42); if (!free(x, z)) continue; T.pine(Fo[0] + x, Fo[2] + z, 12 + 12 * hh(i, 43), i, 0.3); k++; }
      // a few trunks right by her path to dodge round, and young pines in the clearings' edges
      for (const [x, z, h] of [[5.6, 1.2, 18], [-5.4, -1.2, 17]] as const) T.pine(Fo[0] + x, Fo[2] + z, h, x * 10 + z, 0.35);
      for (let i = 0, k = 0; i < 3000 && k < 110; i++) { const x = -40 + 80 * hh(i, 51), z = -40 + 80 * hh(i, 52); if (!free(x, z)) continue; T.shrub(Fo[0] + x, Fo[2] + z, 0.5 + 0.6 * hh(i, 53), i); k++; }
      for (const [x, z] of [[2.5, -12.6], [1.4, -12.9], [-2.4, -12.4], [-10.2, 9.0], [-6.4, 15.6]] as const) T.shrub(Fo[0] + x, Fo[2] + z, 0.8, Math.round(x * 13 + z));
      // the forest floor: fallen logs, stumps, mossy rocks, ferns, reflector posts and a deer sign along the road, the hunters' jeep
      for (const [x, z, l, r, ry] of [[-9.5, -2.2, 3.4, 0.18, 0.4], [7.6, -3.4, 4.0, 0.22, 1.2], [-6.0, -14.6, 3.0, 0.2, 2.2], [6.8, -13.4, 3.6, 0.2, 0.3], [-12.0, 2.6, 4.2, 0.24, 2.8], [-11.6, 12.6, 3.0, 0.2, 1.0]] as const) log(G, Fo[0] + x, Fo[2] + z, l, r, ry);
      for (const [x, z, r] of [[-8.2, 3.0, 0.3], [8.4, -8.4, 0.35], [-9.4, -10.2, 0.3], [-4.6, 16.0, 0.28], [11.6, -1.2, 0.3]] as const) stump(G, Fo[0] + x, Fo[2] + z, r);
      for (let i = 0, k = 0; i < 600 && k < 60; i++) { const x = -26 + 52 * hh(i, 401), z = -24 + 48 * hh(i, 402); if (Math.abs(z - ROAD_Z) < 2.4) continue; if (x > -6.5 && x < 6.5 && z > -2.5 && z < 3) continue; if (x > -7 && x < 6.5 && z > -12.5 && z < -5.5) continue; rock(G, Fo[0] + x, Fo[2] + z, 0.15 + 0.35 * hh(i, 403), i + 400); k++; }
      { const pts: [number, number, number][] = []; for (let i = 0, k = 0; i < 3000 && k < 260; i++) { const x = -28 + 56 * hh(i, 411), z = -26 + 52 * hh(i, 412); if (Math.abs(z - ROAD_Z) < 2.5) continue; if (x > -6.5 && x < 6.5 && z > -2.6 && z < 3.4) continue; if (x > -7.2 && x < 6.6 && z > -12.6 && z < -5.4) continue; if (Math.hypot(x + 8.4, z - 12.4) < 2.4) continue; pts.push([Fo[0] + x, Fo[2] + z, 0.7 + 0.7 * hh(i, 413)]); k++; } ferns(G, pts); }
      for (let x = -40; x <= 40; x += 8) for (const sd of [-1, 1]) { if (x > -2 && x < 18) continue; const z = ROAD_Z + sd * 2.5; cyl(0.05, 0.06, 1.0, std("#f2f2ee", 0.5), Fo[0] + x, 0.5, Fo[2] + z, G, 8); box(0.11, 0.18, 0.11, std("#1a1a1a", 0.6), Fo[0] + x, 0.82, Fo[2] + z, G); box(0.05, 0.08, 0.115, new THREE.MeshBasicMaterial({ color: sd > 0 ? new THREE.Color(1.6, 0.9, 0.2) : new THREE.Color(1.8, 1.8, 1.8) }), Fo[0] + x, 0.82, Fo[2] + z, G); }
      { const sg = new THREE.Group(); sg.position.set(Fo[0] + 16.0, 0, Fo[2] + ROAD_Z - 2.7); G.add(sg); cyl(0.04, 0.04, 2.2, std("#9a9ea2", 0.4, 0.7), 0, 1.1, 0, sg, 8);
        const tri = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.72), new THREE.MeshStandardMaterial({ map: cvTex(256, 232, (g) => { g.fillStyle = "#c81e1e"; g.beginPath(); g.moveTo(128, 4); g.lineTo(252, 228); g.lineTo(4, 228); g.closePath(); g.fill(); g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(128, 40); g.lineTo(216, 206); g.lineTo(40, 206); g.closePath(); g.fill();
          g.fillStyle = "#111"; g.beginPath(); g.ellipse(128, 160, 44, 18, 0, 0, 7); g.fill(); g.fillRect(90, 160, 9, 34); g.fillRect(156, 160, 9, 34); g.beginPath(); g.ellipse(176, 140, 15, 12, -0.4, 0, 7); g.fill(); g.fillRect(170, 120, 4, 14); }), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide })); tri.position.set(0, 2.0, 0.05); sg.add(tri); }
      inst("jeep", { l: 3.9 }, Fo[0] + 12.4, 0, Fo[2] + 2.8, 0.25, G);
      T.done();
      // a sunbeam slanting into her clearing (shot 10)
      this.sunMat = new THREE.MeshBasicMaterial({ color: "#fff2c8", transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      this.beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.6, 16, 24, 1, true), this.sunMat); this.beam.position.set(Fo[0] - 8.5, 7, Fo[2] + 12.5); this.beam.rotation.z = 0.45; G.add(this.beam);
    }

    // ================= the living room =================
    { const G = this.sets.room, Rm = ROOM;
      const wallM = new THREE.MeshStandardMaterial({ map: rep(cvTex(512, 512, (g) => { g.fillStyle = "#d8c8a0"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "rgba(150,110,60,0.35)"; g.lineWidth = 6; for (let x = 0; x < 512; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); } for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(160,90,60,0.35)"; g.beginPath(); g.arc(32 + 64 * (i % 8), 40 + 64 * Math.floor(i / 8), 7, 0, 7); g.fill(); } }), 6, 2), roughness: 0.9 });
      const R2 = room(G, Rm, -3, 3, -1.6, 4.6, 2.6, wallM, new THREE.MeshStandardMaterial({ map: rep(planks("#8a5a34", 10), 4, 4), roughness: 0.7 }), std("#efe8d8", 0.95));
      // the TV on a cabinet, facing the sofa; its screen shows her
      box(1.4, 0.55, 0.5, woodM, 0, 0.275, -1.2, R2); const crt = inst("crt", { w: 0.75 }, 0, 0.55, -1.25, 0, R2) as THREE.Object3D;
      this.tvScreen = new THREE.MeshBasicMaterial({ map: cvTex(400, 300, (g) => { g.fillStyle = "#7aa8d8"; g.fillRect(0, 0, 400, 200); g.fillStyle = "#3a6a2a"; g.fillRect(0, 170, 400, 130);
        g.fillStyle = "#1a3a1a"; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(10 + 30 * i, 175); g.lineTo(25 + 30 * i, 60 + 30 * hh(i, 3)); g.lineTo(40 + 30 * i, 175); g.fill(); }
        g.fillStyle = "#f4f0e8"; g.beginPath(); g.ellipse(200, 205, 70, 34, 0, 0, 7); g.fill(); g.fillStyle = "#9a5226"; g.beginPath(); g.ellipse(180, 200, 28, 18, 0, 0, 7); g.fill();
        g.fillStyle = "#f4f0e8"; g.beginPath(); g.ellipse(275, 185, 28, 22, 0, 0, 7); g.fill(); g.fillStyle = "#efb7ad"; g.beginPath(); g.ellipse(296, 195, 14, 11, 0, 0, 7); g.fill();
        g.fillStyle = "#9a5226"; for (const x of [150, 175, 225, 245]) g.fillRect(x, 225, 9, 34);
        g.fillStyle = "#c81e1e"; g.fillRect(0, 262, 400, 38); g.fillStyle = "#ffffff"; g.fillRect(12, 274, 150, 14); g.fillRect(180, 274, 80, 14); }) });
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.42), this.tvScreen); R2.add(scr); R2.updateMatrixWorld(true); { const bb = new THREE.Box3().setFromObject(crt), lo = R2.worldToLocal(bb.max.clone()), lo2 = R2.worldToLocal(bb.min.clone()); scr.position.set((lo.x + lo2.x) / 2, lo2.y + (lo.y - lo2.y) * 0.56, Math.max(lo.z, lo2.z) + 0.006); }
      // the sofa (seat, back, arms, cushions), a coffee table, a lamp, a window, framed pictures, a rug
      const sofaM = std("#6a3a3a", 0.9); box(2.2, 0.32, 0.85, sofaM, 0, 0.16, 2.6, R2); box(2.2, 0.75, 0.22, sofaM, 0, 0.6, 3.0, R2); for (const x of [-1.15, 1.15]) box(0.2, 0.62, 0.85, sofaM, x, 0.31, 2.6, R2);
      for (const x of [-0.72, 0, 0.72]) box(0.68, 0.12, 0.74, std("#7a4444", 0.9), x, 0.38, 2.6, R2);
      box(1.0, 0.04, 0.55, woodM, 0, 0.42, 1.6, R2); for (const [x, z] of [[-0.45, -0.24], [0.45, -0.24], [-0.45, 0.24], [0.45, 0.24]] as const) box(0.04, 0.4, 0.04, woodM, x, 0.2, 1.6 + z, R2);
      cyl(0.08, 0.08, 0.1, std("#f2f2f2", 0.4), 0.25, 0.49, 1.6, R2, 16); cyl(0.12, 0.1, 0.06, std("#c8a040", 0.4, 0.6), -0.2, 0.47, 1.55, R2, 20);
      const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.8), std("#8a5a3a", 0.95)); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.005, 1.7); R2.add(rug);
      cyl(0.02, 0.02, 1.5, std("#2a2a2a", 0.5, 0.6), 2.2, 0.75, 2.9, R2, 8); const shade = cyl(0.18, 0.26, 0.3, std("#efe0b8", 0.8), 2.2, 1.55, 2.9, R2, 20); void shade; const lb = new THREE.PointLight("#ffd8a0", 0.8, 5); lb.position.set(2.2, 1.45, 2.9); R2.add(lb);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.0), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.35, 1.4) })); win.position.set(-2.98, 1.5, 1.0); win.rotation.y = Math.PI / 2; R2.add(win);
      for (const [x, y, w, h] of [[-1.4, 1.7, 0.5, 0.4], [1.4, 1.75, 0.4, 0.55], [0.0, 1.9, 0.7, 0.45]] as const) { box(w + 0.06, h + 0.06, 0.03, std("#3a2a1a", 0.6), x, y, 4.58, R2); box(w, h, 0.01, std(["#c8d8e8", "#e8d0b0", "#b8d0a0"][Math.round(x + 1.4) % 3], 0.8), x, y, 4.565, R2); }
      inst("lantern", { h: 0.01 }, 0, -5, 0, 0, R2);
      inst("lamp", { h: 0.5 }, -1.45, 0.0, 2.75, 0.3, R2); box(0.5, 0.5, 0.5, woodM, -1.45, 0.25, 2.75, R2);
      { const bs = new THREE.Group(); bs.position.set(-2.75, 0, 3.2); bs.rotation.y = Math.PI / 2; R2.add(bs); box(1.4, 1.9, 0.35, woodM, 0, 0.95, 0, bs); for (let r = 0; r < 4; r++) { box(1.3, 0.03, 0.32, std("#5a3a24", 0.8), 0, 0.3 + r * 0.45, 0.02, bs); for (let k = 0; k < 9; k++) { const bw = 0.06 + 0.05 * hh(r * 9 + k, 1), bh = 0.24 + 0.12 * hh(r * 9 + k, 2); box(bw, bh, 0.22, std(["#8a2a2a", "#2a4a7a", "#3a6a3a", "#c8a040", "#5a3a6a"][(r * 9 + k) % 5], 0.8), -0.55 + k * 0.13, 0.32 + r * 0.45 + bh / 2, 0.05, bs); } } }
      { const pot = cyl(0.16, 0.12, 0.3, std("#b8643a", 0.8), 2.4, 0.15, -0.9, R2, 16); void pot; const leaves: THREE.BufferGeometry[] = []; for (let k = 0; k < 14; k++) { const g = new THREE.SphereGeometry(0.16, 8, 6); g.scale(0.5, 1.4, 0.25); g.translate(0, 0.2, 0); g.rotateZ((hh(k, 1) - 0.5) * 1.6); g.rotateY(k * 2.4); g.translate(2.4, 0.35, -0.9); leaves.push(g); } const lm = new THREE.Mesh(mergeGeometries(leaves), std("#3a7a3a", 0.8)); lm.castShadow = true; R2.add(lm); }
    }

    // ================= the newspaper office =================
    { const G = this.sets.news, Nw = NEWS;
      const wallM = new THREE.MeshStandardMaterial({ map: rep(plaster("#e8e4da", "#8a9aa8", 0.3), 3, 1), roughness: 0.9 });
      const R2 = room(G, Nw, -3.5, 3.5, -2.0, 4.0, 3.0, wallM, std("#5a5e66", 0.8), std("#f2f0ea", 0.95));
      inst("table", { h: 0.76 }, 0, 0, -0.2, Math.PI / 2, R2);
      box(0.5, 0.36, 0.05, std("#1e1e22", 0.4), -0.55, 1.0, -0.45, R2); box(0.1, 0.2, 0.1, std("#2a2a2e", 0.4), -0.55, 0.86, -0.45, R2); box(0.45, 0.02, 0.15, std("#2a2a2e", 0.5), -0.5, 0.775, -0.1, R2);
      for (let i = 0; i < 6; i++) box(0.42, 0.012, 0.58, std("#efece2", 0.9), 0.6 + 0.01 * i, 0.77 + 0.012 * i, -0.3 + 0.01 * (i % 2), R2);
      inst("typewriter", { w: 0.36 }, 0.55, 0.76, -0.55, Math.PI, R2);
      // the wall of past front pages, a window over the town, a clock, a coat stand
      for (let i = 0; i < 10; i++) { const pg = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.56), new THREE.MeshStandardMaterial({ map: cvTex(128, 170, (g) => { g.fillStyle = "#efece2"; g.fillRect(0, 0, 128, 170); g.fillStyle = "#222"; g.fillRect(10, 12, 108, 22); g.fillStyle = "#999"; g.fillRect(10, 44, 108, 50); g.fillStyle = "#555"; for (let r = 0; r < 6; r++) g.fillRect(10, 104 + r * 10, 108 - 20 * (r % 2), 4); }), roughness: 0.9 })); pg.position.set(-2.4 + 0.52 * (i % 5) + 0.02 * hh(i, 1), 1.55 + 0.65 * Math.floor(i / 5), -1.98); pg.rotation.z = 0.04 * (hh(i, 2) - 0.5); R2.add(pg); }
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.3), new THREE.MeshBasicMaterial({ map: cvTex(320, 260, (g) => { g.fillStyle = "#a8c8e8"; g.fillRect(0, 0, 320, 260); for (let i = 0; i < 12; i++) { g.fillStyle = `rgb(${160 + 40 * hh(i, 1)},${150 + 30 * hh(i, 2)},${140 + 30 * hh(i, 3)})`; const w = 20 + 20 * hh(i, 4), h = 60 + 120 * hh(i, 5); g.fillRect(i * 27, 260 - h, w, h); g.fillStyle = "rgba(60,70,90,0.5)"; for (let y = 260 - h + 8; y < 250; y += 16) g.fillRect(i * 27 + 4, y, w - 8, 6); } }), color: new THREE.Color(1.2, 1.2, 1.2) }));
      win.position.set(2.0, 1.6, -1.98); R2.add(win); for (const x of [1.2, 2.0, 2.8]) box(0.05, 1.36, 0.05, std("#e8e8e8", 0.5), x, 1.6, -1.95, R2);
      const clk = cyl(0.18, 0.18, 0.04, std("#ffffff", 0.5), 3.47, 2.3, 0.5, R2, 32); clk.rotation.z = Math.PI / 2;
      // the front page that slams down on the desk
      const fp = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.56), new THREE.MeshStandardMaterial({ map: frontPage(), roughness: 0.9, side: THREE.DoubleSide })); fp.rotation.x = -Math.PI / 2; fp.castShadow = true; this.paper.add(fp); R2.add(this.paper);
      this.paper.position.set(0.0, 0.79, -0.1);
      // a second desk with a monitor and stacks of papers, filing cabinets, a plant, a mug
      box(1.4, 0.05, 0.7, woodM, -2.1, 0.74, 1.6, R2); for (const [x, z] of [[-2.7, 1.3], [-1.5, 1.3], [-2.7, 1.9], [-1.5, 1.9]] as const) box(0.05, 0.74, 0.05, std("#2a2a2a", 0.5, 0.5), x, 0.37, z, R2);
      box(0.5, 0.34, 0.05, std("#1e1e22", 0.4), -2.1, 1.0, 1.35, R2); for (let i = 0; i < 4; i++) box(0.4, 0.04 + 0.02 * i, 0.55, std("#efece2", 0.9), -1.7 + 0.02 * i, 0.79 + 0.03 * i, 1.75, R2);
      for (const x of [-3.2, -2.7]) { box(0.45, 1.3, 0.6, std("#7a828a", 0.4, 0.6), x, 0.65, -1.6, R2); for (let k = 0; k < 3; k++) box(0.3, 0.03, 0.02, std("#c8ccd0", 0.3, 0.8), x, 0.3 + k * 0.4, -1.29, R2); }
      inst("jug", { h: 0.12 }, -0.45, 0.76, 0.1, 0.5, R2);
      { cyl(0.18, 0.14, 0.4, std("#e8e4da", 0.6), 3.0, 0.2, 2.6, R2, 16); const leaves: THREE.BufferGeometry[] = []; for (let k = 0; k < 16; k++) { const g = new THREE.SphereGeometry(0.2, 8, 6); g.scale(0.35, 1.6, 0.2); g.translate(0, 0.3, 0); g.rotateZ((hh(k, 5) - 0.5) * 1.4); g.rotateY(k * 2.4); g.translate(3.0, 0.45, 2.6); leaves.push(g); } const lm = new THREE.Mesh(mergeGeometries(leaves), std("#3a7a3a", 0.8)); lm.castShadow = true; R2.add(lm); }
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
    const outdoor = set === "farm" || set === "forest";
    scene.environment = hdr(set === "farm" ? "field" : set === "forest" ? "forest" : "room"); scene.environmentIntensity = set === "forest" ? 0.75 : 0.85;
    scene.background = new THREE.Color("#202020"); scene.fog = null; scene.backgroundIntensity = 1;
    if (outdoor) { scene.background = hdr("sky"); scene.backgroundIntensity = s.light === "golden" ? 0.65 : 0.8; scene.backgroundRotation.set(0, set === "forest" ? 2.4 : 1.2, 0); scene.fog = new THREE.FogExp2(set === "forest" ? "#9aa898" : "#c4ccc8", set === "forest" ? 0.02 : 0.007); }
    const night = s.light === "night";
    if (night) { scene.background = new THREE.Color("#0a1020"); scene.fog = new THREE.FogExp2("#0c1424", 0.06); scene.environmentIntensity = 0.12; }
    this.irLight.visible = id === 13; this.irLight.intensity = 3.0 + 0.6 * Math.sin(f * 0.5); this.irScreen.color.setRGB(night ? 0.6 : 0.05, night ? 3.2 : 0.2, night ? 0.8 : 0.05);
    this.ballLight.visible = id === 15; const glow = 0.5 + 0.5 * Math.sin(f * 0.18); this.ballLight.intensity = 1.2 + 1.6 * glow; this.ballCore.color.setRGB(1.2 + 1.5 * glow, 0.8 + 0.6 * glow, 2.5 + 1.5 * glow); this.ballCore.visible = id === 15;
    const tgt = V(c.look[0], Math.max(0, Math.min(c.look[1], 2)), c.look[2]);
    this.key.position.copy(tgt).add(outdoor ? (s.light === "golden" ? V(-8, 5, 4) : V(5, 10, 6)) : V(-2, 5, 3)); this.key.target.position.copy(tgt);
    this.key.color.set(L.sunCol); this.key.intensity = night ? 0.45 : outdoor ? (set === "forest" ? 1.5 : 1.8) : 1.0; this.hemi.intensity = night ? 0.06 : 0.3;
    const sc = this.key.shadow.camera, big = outdoor ? 9 : 4.5; sc.left = -big; sc.right = big; sc.top = big; sc.bottom = -big; sc.near = 0.5; sc.far = 40; sc.updateProjectionMatrix();
    this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.02;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);

    // ---- the fence snaps: the loose ends swing down after the hit (hook and shot 3), stay down after ----
    { const hit = id === 1 ? BREAK : id >= 2 && id <= 5 ? BREAK2 : -999, broken = id === 1 ? f >= BREAK : id >= 2 && id <= 5 ? f >= BREAK2 : true, q = f - hit;
      this.snapped.children.forEach((piv) => { const sgn = piv.userData.s as number, k = !broken ? 0 : hit < 0 ? 1 : Math.min(1, q / 8), wob = hit < 0 ? 0 : Math.exp(-Math.max(0, q - 8) / 6) * Math.sin(q * 0.9) * 0.25;
        piv.rotation.z = sgn * (k * (1.25 + 0.15 * piv.position.y) + wob); }); }
    // ---- the police car: drives up the road and stops hard as she crosses (shot 5) ----
    { const Fo = FOREST; this.car.visible = id === 7 || id === 8 || id === 9; const u = clamp01((f - (BRAKE - 40)) / 40), x = -14 + 13.2 * (1 - (1 - u) * (1 - u)), dip = f >= BRAKE && f < BRAKE + 14 ? Math.sin((f - BRAKE) / 14 * Math.PI) * 0.06 : 0;
      this.car.position.set(Fo[0] + x, 0, Fo[2] + ROAD_Z + 0.9); this.car.rotation.set(dip, 0, 0); }
    // ---- the helicopter hovers and sways; rotors spin; the sunbeam shows in the three-months shot ----
    this.heli.visible = id === 12 || id === 16; this.rotor.rotation.y = f * 1.1; this.tail.rotation.x = f * 1.6; this.heli.position.y = 15 + 0.25 * Math.sin(f * 0.07); this.heli.rotation.z = 0.04 * Math.sin(f * 0.05);
    if (this.sunMat) this.sunMat.opacity = 0;
    // ---- the newspaper slams down on the desk (shot 7) ----
    { const q = f - SLAM; this.paper.visible = id === 11 && q > -8; this.paper.position.y = 0.79 + (q < 0 ? 0.5 * (-q / 8) ** 2 : 0); this.paper.rotation.y = q < 0 ? 0.3 * (-q / 8) : 0; }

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
    void t;
    return focus;
  }
}
