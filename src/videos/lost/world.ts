// "The man who joined his own search party" as one three.js scene: a sandstone forest (photo dome) dressed with
// 3D tree trunks, bushes, a MISSING poster, the search base (canopy tent, map table, radio, rescue gear); the same forest
// at night with a shader campfire, folding table, camping chairs and bottles; and a real 3D breakfast room at home.
import * as THREE from "three";
import { GroundedSkybox } from "three/examples/jsm/objects/GroundedSkybox.js";
import { V } from "./build";
import { LIGHTS } from "./lights";
import { CHAR } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { WOODS, CAMP, HOME, BASE, wf, shotById, FPS, camAt, SetName } from "./story";
import { hdr, raw, ModelName, HdrName } from "./assets";
import { Flame } from "./flame";

export const NEED_MODELS: ModelName[] = ["room"];
export const NEED_HDRS: HdrName[] = ["forest", "woods"];
/** the breakfast room model is in its own units: scale to metres and drop its floor to y = 0 (set after inspection) */
const HOME_SCALE = 0.4, HOME_FLOOR = -1.5168;

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const cvTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** weathered wooden planks (vertical boards) */
const planks = (base: string, n = 8) => cvTex(512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512); const w = 512 / n;
  for (let i = 0; i < n; i++) { const l = 0.85 + 0.3 * hh(i, 1); g.fillStyle = `rgba(${l > 1 ? 255 : 0},${l > 1 ? 240 : 0},${l > 1 ? 220 : 0},${Math.abs(l - 1) * 0.5})`; g.fillRect(i * w, 0, w, 512);
    g.fillStyle = "rgba(30,18,8,0.55)"; g.fillRect(i * w, 0, 3, 512);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(40,24,10,${0.05 + 0.08 * hh(i * 40 + k, 2)})`; g.fillRect(i * w + w * hh(k, i), 512 * hh(k, i + 3), 2, 30 + 80 * hh(k, i + 5)); } }
});
const signTex = (l1: string, l2: string, bg: string, ink: string, w = 1024, h = 256) => cvTex(w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 10; g.strokeRect(12, 12, w - 24, h - 24);
  g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `bold ${Math.round(h * (l2 ? 0.36 : 0.5))}px Georgia, serif`; g.fillText(l1, w / 2, l2 ? h * 0.4 : h / 2);
  if (l2) { g.font = `bold ${Math.round(h * 0.2)}px Georgia, serif`; g.fillText(l2, w / 2, h * 0.75); }
});
/** pine bark: reddish-brown plates split by dark vertical furrows, grey-green moss at the base */
const bark = () => cvTex(512, 1024, (g) => { g.fillStyle = "#6a4a36"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 260; i++) { const x = 512 * hh(i, 1), y = 1024 * hh(i, 2), w = 24 + 46 * hh(i, 3), h = 40 + 90 * hh(i, 4), l = hh(i, 5);
    g.fillStyle = `rgb(${Math.round(100 + 60 * l)},${Math.round(62 + 38 * l)},${Math.round(44 + 26 * l)})`; g.beginPath(); g.ellipse(x, y, w / 2, h / 2, 0, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(24,16,10,0.85)"; for (let i = 0; i < 26; i++) { g.lineWidth = 3 + 5 * hh(i, 6); g.beginPath(); let x = 512 * hh(i, 7); g.moveTo(x, 0); for (let y = 0; y <= 1024; y += 32) { x += (hh(i * 40 + y, 8) - 0.5) * 18; g.lineTo(x, y); } g.stroke(); }
  const gr = g.createLinearGradient(0, 760, 0, 1024); gr.addColorStop(0, "rgba(90,110,60,0)"); gr.addColorStop(1, "rgba(90,110,60,0.55)"); g.fillStyle = gr; g.fillRect(0, 760, 512, 264); });
/** a fern frond sprite (alpha): many small leaflets along a curved stem */
const fernTex = () => { const c = document.createElement("canvas"); c.width = 512; c.height = 512; const g = c.getContext("2d")!;
  for (let f = 0; f < 7; f++) { const a0 = -Math.PI / 2 + (f - 3) * 0.32; g.save(); g.translate(256, 500); g.rotate(a0 + Math.PI / 2);
    for (let s = 0; s < 26; s++) { const y = -s * 17, w = 64 * Math.sin((s + 2) / 30 * Math.PI) * (1 - s / 34); const col = `rgb(${50 + 30 * hh(f * 30 + s, 1)},${100 + 50 * hh(f * 30 + s, 2)},${34 + 20 * hh(f, 3)})`; g.fillStyle = col;
      for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * w / 2, y - 6, w / 2, 6, sd * 0.35, 0, 7); g.fill(); } }
    g.strokeStyle = "#3a5a22"; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -440); g.stroke(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
/** the MISSING poster: a hand-drawn portrait of him (messy hair, stubble), his name, a phone number */
const posterTex = () => cvTex(512, 700, (g) => { g.fillStyle = "#f4efe0"; g.fillRect(0, 0, 512, 700); g.strokeStyle = "#1a1410"; g.lineWidth = 6; g.strokeRect(10, 10, 492, 680);
  g.fillStyle = "#c8281e"; g.font = "900 104px 'Arial Black', Impact, sans-serif"; g.textAlign = "center"; g.fillText("MISSING", 256, 120);
  g.fillStyle = "#e8e2d0"; g.fillRect(96, 150, 320, 320); g.strokeStyle = "#1a1410"; g.strokeRect(96, 150, 320, 320);
  g.lineWidth = 8; g.fillStyle = "#d8a070"; g.beginPath(); g.ellipse(256, 320, 98, 112, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#2a2420"; g.beginPath(); for (let i = 0; i <= 12; i++) { const a = Math.PI * (1.05 + 0.9 * i / 12), r = i % 2 ? 104 : 138; g.lineTo(256 + Math.cos(a) * r, 300 + Math.sin(a) * r * 0.9); } g.lineTo(354, 270); g.lineTo(158, 270); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#1a1410"; for (const x of [218, 294]) { g.beginPath(); g.arc(x, 318, 10, 0, 7); g.fill(); }
  g.fillStyle = "#3a3028"; g.beginPath(); g.moveTo(160, 330); g.quadraticCurveTo(170, 440, 256, 448); g.quadraticCurveTo(342, 440, 352, 330); g.quadraticCurveTo(300, 360, 256, 352); g.quadraticCurveTo(212, 360, 160, 330); g.fill(); g.lineWidth = 6; g.stroke();
  g.strokeStyle = "#d8a070"; g.lineWidth = 6; g.beginPath(); g.moveTo(226, 384); g.quadraticCurveTo(256, 376, 286, 384); g.stroke(); g.strokeStyle = "#1a1410";
  g.fillStyle = "rgba(40,30,20,0.35)"; for (let i = 0; i < 90; i++) g.fillRect(186 + 140 * hh(i, 1), 350 + 70 * hh(i, 2), 3, 3);
  g.fillStyle = "#1a1410"; g.font = "bold 58px Georgia"; g.fillText("BEYHAN", 256, 545); g.font = "bold 34px Georgia"; g.fillText("Last seen: in the woods", 256, 600); g.fillText("Please call if found", 256, 645); });

export class World {
  root = new THREE.Group();
  private pool = new Pool(); private actors: Actor[] = []; private fxs: Fx[] = [];
  private key: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sets: Record<SetName, THREE.Group> = { woods: new THREE.Group(), camp: new THREE.Group(), home: new THREE.Group() };
  private baseG!: THREE.Group; posterTree!: THREE.Group; peekTree!: THREE.Group; bushAt = new THREE.Vector3(); private flame!: Flame; private fireLight!: THREE.PointLight; private torches: THREE.SpotLight[] = [];
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    for (const s of Object.values(this.sets)) R.add(s);
    const std = (c: string, r = 0.8, mt = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt });
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; p.add(b); return b; };
    const cyl = (r: number, h: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D, rz = 0, r2 = r) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, h, 20), m); c.position.set(x, y, z); c.rotation.z = rz; c.castShadow = true; c.receiveShadow = true; p.add(c); return c; };
    const dome = (h: HdrName, at: number[], height: number, radius: number, set: SetName, rotY = 0) => {
      const sk = new GroundedSkybox(hdr(h), height, radius, 128); sk.position.set(at[0], at[1] + height - 0.01, at[2]); sk.rotation.y = rotY; this.sets[set].add(sk);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(radius * 1.6, radius * 1.6), new THREE.ShadowMaterial({ opacity: 0.45, color: "#120e0a" }));
      sc.rotation.x = -Math.PI / 2; sc.position.set(at[0], at[1] + 0.003, at[2]); sc.receiveShadow = true; this.sets[set].add(sc); return sk;
    };
    const RO = (globalThis as any).__ROT ?? 0;
    const barkM = new THREE.MeshStandardMaterial({ map: bark(), roughness: 0.95 });
    const leaf = ["#3a5a2a", "#4a6a30", "#2e4a22", "#566e34"].map((c) => std(c, 0.9));
    const tree = (x: number, z: number, r: number, p: THREE.Object3D) => { cyl(r, 6, barkM, x, 3, z, p, 0, r * 1.25); };
    const bush = (x: number, z: number, s: number, p: THREE.Object3D, k = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
      for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22 * s * (0.7 + 0.5 * hh(i, k)), 2), leaf[(i + k) % 4]); m.position.set((hh(i, k + 1) - 0.5) * 0.9 * s, 0.22 * s + 0.35 * s * hh(i, k + 2), (hh(i, k + 3) - 0.5) * 0.6 * s); m.castShadow = true; m.receiveShadow = true; g.add(m); } return g; };

    // ======== the forest (search) + the search base: a real forest photo; only a few 3D things close to the camera ========
    { const G = this.sets.woods, W = WOODS; const wsk = dome("woods", W, 1.7, 30, "woods", RO + 1.57); ((wsk as any).material as THREE.MeshBasicMaterial).color.setRGB(0.36, 0.42, 0.56);
      const fm = new THREE.MeshStandardMaterial({ map: fernTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 });
      const fern = (x: number, z: number, s: number, p: THREE.Object3D) => { const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
        for (let k = 0; k < 4; k++) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.9 * s, 0.9 * s), fm); q.position.y = 0.42 * s; q.rotation.y = k * Math.PI / 4; q.castShadow = true; g.add(q); } return g; };
      // a real-looking pine trunk: tapered, root flare, bark texture
      const pine = (x: number, z: number, r: number, p: THREE.Object3D) => { const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, 9, 28, 1, true), barkM); tr.position.y = 4.5; tr.castShadow = true; tr.receiveShadow = true; g.add(tr);
        for (let i = 0; i < 6; i++) { const ro = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, r * 2.2, 10, 1, true), barkM); const a = i / 6 * Math.PI * 2 + 0.3; ro.position.set(Math.cos(a) * r * 0.95, r * 0.5, Math.sin(a) * r * 0.95); ro.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); ro.castShadow = true; g.add(ro); }
        return g; };
      this.posterTree = pine(W[0] + 1.75, W[2] - 0.45, 0.24, G);
      this.peekTree = pine(W[0] - 2.3, W[2] - 0.9, 0.26, G);
      for (const [x, z, s] of [[-1.3, 1.0, 1.0], [1.2, 0.9, 0.9], [0.9, 1.5, 1.1], [-2.1, -0.2, 1.1], [2.3, 0.3, 0.9], [-1.8, 2.0, 0.8], [2.6, 1.8, 1.0]] as const) fern(W[0] + x, W[2] + z, s, G);
      this.bushAt.set(W[0] + 1.2, 0, W[2] + 0.9);
      // a real forest round the search: tall pine trunks in depth, ferns at their feet (the people's area in the middle stays clear)
      { const hh2 = (i: number, s: number) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
        for (let i = 0, k = 0; i < 400 && k < 46; i++) { const a = hh2(i, 3) * 6.283, d = 4.6 + 11 * Math.sqrt(hh2(i, 4)), x = Math.cos(a) * d, z = Math.sin(a) * d - 1.2;
          if (z > 4.5 && Math.abs(x) < 6) continue; // the camera side stays open
          pine(W[0] + x, W[2] + z, 0.16 + 0.16 * hh2(i, 5), G); if (hh2(i, 6) < 0.6) fern(W[0] + x + 0.4, W[2] + z + 0.3, 0.8 + 0.5 * hh2(i, 7), G); k++; }
        for (let i = 0; i < 40; i++) { const a = hh2(i, 13) * 6.283, d = 3.9 + 6 * hh2(i, 14), x = Math.cos(a) * d, z = Math.sin(a) * d - 1.2; if (z > 4.0 && Math.abs(x) < 5) continue; fern(W[0] + x, W[2] + z, 0.7 + 0.5 * hh2(i, 15), G); } }
      // the MISSING poster on the pine
      const pst = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.41), new THREE.MeshStandardMaterial({ map: posterTex(), roughness: 0.85 })); pst.position.set(W[0] + 1.75, 1.55, W[2] - 0.16); pst.rotation.y = -0.24; G.add(pst);
      for (const [dx, dy] of [[-0.13, 0.18], [0.13, 0.18], [-0.13, -0.18], [0.13, -0.18]]) { const pin = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), std("#c8281e", 0.4)); pin.position.set(W[0] + 1.75 + dx, 1.55 + dy, W[2] - 0.15); G.add(pin); }
      // the base: an orange canopy tent, a folding table with a map and a radio, rescue gear
      this.baseG = new THREE.Group(); G.add(this.baseG); const BG2 = this.baseG; const Bs = new THREE.Group(); Bs.position.set(BASE[0] + 1.6, 0, BASE[2] - 1.2); BG2.add(Bs); const al = std("#b8bcc2", 0.4, 0.8), org = std("#e8641a", 0.7);
      for (const [x, z] of [[-1, -0.8], [1, -0.8], [-1, 0.8], [1, 0.8]]) cyl(0.025, 2.2, al, x, 1.1, z, Bs);
      box(2.2, 0.06, 1.8, org, 0, 2.22, 0, Bs); const roof = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.45, 4, 1), org); roof.rotation.y = Math.PI / 4; roof.position.y = 2.47; roof.scale.set(1, 1, 0.86); roof.castShadow = true; Bs.add(roof);
      for (const z of [-0.9, 0.9]) box(2.2, 0.2, 0.02, org, 0, 2.1, z, Bs);
      box(1.2, 0.04, 0.6, std("#d8d8d4", 0.6), 0, 0.74, 0.1, Bs); for (const x of [-0.55, 0.55]) box(0.03, 0.72, 0.5, al, x, 0.37, 0.1, Bs);
      const map = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.42), new THREE.MeshStandardMaterial({ map: cvTex(512, 360, (g) => { g.fillStyle = "#e8e2c8"; g.fillRect(0, 0, 512, 360); g.strokeStyle = "#6a8a5a"; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(256 + 40 * Math.sin(i), 180, 40 + i * 26, 24 + i * 16, 0.3, 0, 7); g.stroke(); } g.strokeStyle = "#c8281e"; g.lineWidth = 8; g.beginPath(); g.moveTo(330, 120); g.lineTo(370, 160); g.moveTo(370, 120); g.lineTo(330, 160); g.stroke(); }), roughness: 0.9 }));
      map.rotation.x = -Math.PI / 2; map.position.set(-0.15, 0.765, 0.1); Bs.add(map);
      box(0.12, 0.22, 0.06, std("#1a1a1a", 0.5), 0.4, 0.87, 0.0, Bs); cyl(0.006, 0.18, std("#1a1a1a"), 0.43, 1.07, 0.0, Bs);
      box(0.5, 0.35, 0.35, std("#c8281e", 0.6), -1.4, 0.18, 0.6, Bs); box(0.08, 0.2, 0.36, std("#ffffff", 0.6), -1.4, 0.2, 0.6, Bs); box(0.5, 0.08, 0.36, std("#ffffff", 0.6), -1.4, 0.2, 0.6, Bs);
      fern(BASE[0] - 2.2, BASE[2] - 2.0, 1.1, BG2); fern(BASE[0] - 2.8, BASE[2] - 0.8, 1.0, BG2); fern(BASE[0] + 3.0, BASE[2] - 1.0, 1.0, BG2);
      // flashlight beams for the searchers (soft spotlights)
      for (let i = 0; i < 4; i++) { const sp = new THREE.SpotLight("#fff2d0", 0, 8, 0.35, 0.6, 1.2); G.add(sp, sp.target); this.torches.push(sp); } }

    // ======== the same forest at night: the campfire ========
    { const G = this.sets.camp, C = CAMP; const sk = dome("forest", C, 1.8, 40, "camp", RO + 2.2); ((sk as any).material as THREE.MeshBasicMaterial).color.setRGB(0.07, 0.085, 0.16);
      // the fire: a ring of stones, crossed logs, the shader flame, a flickering light
      const st = std("#7a7670", 0.9); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.07 + 0.02 * hh(i, 1), 0), st); s.position.set(C[0] + Math.cos(a) * 0.32, 0.05, C[2] + 0.5 + Math.sin(a) * 0.32); s.castShadow = true; G.add(s); }
      const lg = std("#4a3424", 0.9); for (let i = 0; i < 4; i++) { const l = cyl(0.04, 0.5, lg, C[0], 0.08, C[2] + 0.5, G, Math.PI / 2); l.rotation.y = i * Math.PI / 4; l.rotation.x = 0.25; }
      const em = new THREE.Mesh(new THREE.CircleGeometry(0.2, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.7, 0.15) })); em.rotation.x = -Math.PI / 2; em.position.set(C[0], 0.04, C[2] + 0.5); G.add(em);
      this.flame = new Flame(G); this.fireLight = new THREE.PointLight("#ff9a40", 6, 7, 1.3); this.fireLight.position.set(C[0], 0.6, C[2] + 0.5); this.fireLight.castShadow = true; G.add(this.fireLight);
      // two camping chairs, a folding table with bottles
      const cloth = [std("#2a5a8a", 0.8), std("#8a2a2a", 0.8)], al = std("#9a9ea4", 0.4, 0.8);
      [[-0.75, 0.2, 0.5], [0.8, 0.25, -0.5]].forEach(([x, z, ry], i) => { const ch = new THREE.Group(); ch.position.set(C[0] + x, 0, C[2] + z); ch.rotation.y = ry; G.add(ch);
        box(0.5, 0.03, 0.45, cloth[i], 0, 0.42, 0, ch); box(0.5, 0.5, 0.03, cloth[i], 0, 0.68, -0.22, ch); for (const sx of [-0.24, 0.24]) { cyl(0.012, 0.6, al, sx, 0.3, 0.15, ch, 0.3); cyl(0.012, 0.6, al, sx, 0.3, -0.15, ch, -0.3); box(0.03, 0.03, 0.45, al, sx, 0.6, 0, ch); } });
      const tb = new THREE.Group(); tb.position.set(C[0] + 0.05, 0, C[2] - 0.45); G.add(tb); box(0.7, 0.03, 0.45, std("#c8b898", 0.7), 0, 0.55, 0, tb); for (const x of [-0.3, 0.3]) for (const z of [-0.18, 0.18]) cyl(0.012, 0.55, al, x, 0.275, z, tb);
      const gm = new THREE.MeshPhysicalMaterial({ color: "#3a6a2a", roughness: 0.1, transmission: 0.5, thickness: 0.02 }), am = new THREE.MeshPhysicalMaterial({ color: "#8a4a1a", roughness: 0.1, transmission: 0.5, thickness: 0.02 });
      for (let i = 0; i < 6; i++) { const bt = new THREE.Group(); bt.position.set(-0.25 + i * 0.1, 0.565, -0.08 + 0.12 * (i % 2)); tb.add(bt); if (i === 5) { bt.rotation.z = Math.PI / 2; bt.position.y = 0.6; }
        const m = i % 2 ? gm : am; const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.17, 14), m); b1.position.y = 0.085; bt.add(b1); const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.027, 0.07, 14), m); b2.position.y = 0.2; bt.add(b2); } }

    // ======== home: the real 3D breakfast room ========
    { const G = this.sets.home, r = raw("room").clone(true); r.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } const l = o as THREE.Light; if (l.isLight) l.visible = false; });
      r.scale.setScalar(HOME_SCALE); r.position.set(HOME[0], -HOME_FLOOR * HOME_SCALE, HOME[2]); G.add(r);
      const pl = new THREE.PointLight("#fff0d8", 5, 9, 1.4); pl.position.set(HOME[0], 2.3, HOME[2] + 1); G.add(pl); }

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
    scene.environment = hdr(set === "woods" ? "woods" : "forest"); scene.environmentIntensity = set === "camp" ? 0.05 : set === "home" ? 0.5 : 0.3;
    scene.background = new THREE.Color("#101010");
    scene.fog = set === "woods" ? new THREE.FogExp2("#4a5672", 0.03) : null;
    const tgt = V(c.look[0], Math.max(0, Math.min(c.look[1], 2)), c.look[2]);
    this.key.position.copy(tgt).add(set === "camp" ? V(-3, 8, 2) : set === "woods" ? V(-6, 4.5, 3) : V(3, 9, 5)); this.key.target.position.copy(tgt);
    this.key.color.set(set === "camp" ? "#6a80b8" : set === "woods" ? "#a8bce6" : L.sunCol); this.key.intensity = set === "camp" ? 0.25 : set === "home" ? 0.8 : 0.75; this.hemi.intensity = set === "camp" ? 0.04 : set === "woods" ? 0.15 : 0.25;
    const sc = this.key.shadow.camera, big = 7; sc.left = -big; sc.right = big; sc.top = big; sc.bottom = -big; sc.near = 0.5; sc.far = 40; sc.updateProjectionMatrix();
    this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.02;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // the campfire
    if (set === "camp") { this.flame.show(V(CAMP[0], 0.06, CAMP[2] + 0.5), 0.55, 0.75, f, cam); this.fireLight.intensity = 5 + 1.6 * Math.sin(t * 13) + 0.9 * Math.sin(t * 29 + 1); } else this.flame.hide();
    this.torches.forEach((sp) => (sp.intensity = 0));
    this.baseG.visible = id === 5 || id === 6;

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const sunDir = this.key.position.clone().sub(this.key.target.position).normalize();
    const st = stage(id, t, f, { pos: cam.position, right, sun: sunDir }, this as any);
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
    return focus;
  }
}
