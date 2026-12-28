// The Swiss-Liechtenstein border as ONE three.js world: a spruce forest on a hillside with a muddy trail and puddles,
// mossy rocks, ferns, the unmarked border stone, the forest edge opening onto a meadow with a farmhouse, the Rhine
// valley below with a village (lit windows at night, the official's office by morning), mountains all around, rain,
// mist and clouds. Only the people are drawn. Everything exists all the time: nothing is switched on or off by shot.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { V } from "./build";
import { LIGHTS } from "./lights";
import { CHAR } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { flashAt, shotById, FPS, camAt, SetName, trailZ, groundY, BORDER, EDGE_X, FARM, VILLAGE, OFFICE, soldier, trailPt, cloudAt, T_DAY } from "./story";
import { hdr, tex, raw, MODELS, ModelName, HdrName } from "./assets";

export const NEED_MODELS: ModelName[] = Object.keys(MODELS) as ModelName[];
export const NEED_HDRS: HdrName[] = ["forest", "slope", "room"];

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const cvTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const rep = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };
const std = (c: string, r = 0.8, mt = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D, x = 0, y = 0, z = 0, shadow = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; p.add(o); return o; };
const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D) => mesh(new THREE.BoxGeometry(w, h, d), m, p, x, y, z);
const jitter = (g: THREE.BufferGeometry, k: number, seed: number) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
  const n = 1 + k * (0.6 * Math.sin(x * 3.1 + seed) * Math.sin(y * 2.7 + seed * 2) * Math.sin(z * 2.9 + seed * 3) + 0.4 * (hh(Math.round(x * 40) + Math.round(y * 60) * 31 + Math.round(z * 80) * 17, seed) - 0.5)); p.setXYZ(i, x * n, y * n, z * n); }
  g.computeVertexNormals(); return g; };
const paint = (g: THREE.BufferGeometry, fn: (x: number, y: number, z: number, i: number) => [number, number, number]) => { const p = g.attributes.position, c: number[] = []; for (let i = 0; i < p.count; i++) c.push(...fn(p.getX(i), p.getY(i), p.getZ(i), i)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); return g; };

// ---------------- textures drawn in code ----------------
/** forest floor: brown needle litter, dark soil, moss patches, twigs */
const floorTex = () => cvTex(1024, 1024, (g) => {
  g.fillStyle = "#3e3022"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 70; i++) { const x = hh(i, 1) * 1024, y = hh(i, 2) * 1024, r = 40 + 140 * hh(i, 3), gr = g.createRadialGradient(x, y, 0, x, y, r), moss = hh(i, 4) < 0.45;
    gr.addColorStop(0, moss ? "rgba(70,96,40,0.55)" : "rgba(24,18,12,0.4)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 52000; i++) { const x = hh(i, 5) * 1024, y = hh(i, 6) * 1024, a = hh(i, 7) * 6.28, l = 5 + 9 * hh(i, 8), v = hh(i, 9);
    g.strokeStyle = v < 0.5 ? `rgba(${120 + 60 * v},${80 + 40 * v},${40 + 20 * v},0.8)` : v < 0.8 ? `rgba(${60 + 30 * v},${44 + 20 * v},${26},0.8)` : `rgba(${70},${100},${46},0.7)`;
    g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 140; i++) { const x = hh(i, 10) * 1024, y = hh(i, 11) * 1024, a = hh(i, 12) * 6.28, l = 20 + 50 * hh(i, 13); g.strokeStyle = "#2a2016"; g.lineWidth = 2 + 2 * hh(i, 14); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
});
/** wet trail mud with boot prints and stones */
const mudTex = () => cvTex(512, 1024, (g) => {
  g.fillStyle = "#4a3a2a"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 30000; i++) { const v = hh(i, 1); g.fillStyle = v < 0.5 ? `rgba(30,22,14,${0.3 + 0.3 * hh(i, 2)})` : `rgba(110,92,70,${0.2 + 0.3 * hh(i, 2)})`; g.fillRect(hh(i, 3) * 512, hh(i, 4) * 1024, 2, 2); }
  for (let i = 0; i < 46; i++) { const x = 120 + 270 * hh(i, 5), y = hh(i, 6) * 1024, a = hh(i, 7) * 0.4 - 0.2; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = "rgba(28,20,12,0.55)";
    g.beginPath(); g.ellipse(0, -10, 13, 20, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 20, 11, 12, 0, 0, 7); g.fill(); g.restore(); }
  for (let i = 0; i < 220; i++) { const x = hh(i, 8) * 512, y = hh(i, 9) * 1024, r = 2 + 6 * hh(i, 10), v = 90 + 60 * hh(i, 11); g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.beginPath(); g.ellipse(x, y, r, r * 0.7, hh(i, 12) * 3, 0, 7); g.fill(); }
});
/** meadow grass seen from above */
const grassTex = () => cvTex(1024, 1024, (g) => { g.fillStyle = "#4e6a30"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 30000; i++) { const x = hh(i, 3) * 1024, y = hh(i, 4) * 1024, v = hh(i, 5), dry = hh(i, 6) < 0.1; g.strokeStyle = dry ? `rgb(${140 + 40 * v},${130 + 30 * v},${70 + 20 * v})` : `rgb(${46 + 45 * v},${78 + 55 * v},${26 + 22 * v})`;
    g.lineWidth = 1.5; const a = -1.57 + (hh(i, 7) - 0.5) * 0.9, l = 6 + 10 * hh(i, 8); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });
/** a spruce branch spray (needles on twigs), alpha-tested */
const sprayTex = () => cvTex(512, 256, (g) => {
  const twig = (x0: number, y0: number, len: number, ang: number, w: number, depth: number) => {
    const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len; g.strokeStyle = "#3a2c1e"; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    for (let t = 0.04; t < 1; t += 0.014) { const px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t, nl = (depth ? 15 : 22) * (1.1 - 0.6 * t);
      for (const sd of [-1, 1]) { const a2 = ang + sd * (0.7 + 0.35 * hh(Math.floor(t * 999), x0)), v = hh(Math.floor(t * 777) + sd, y0); g.strokeStyle = `rgb(${30 + 26 * v},${60 + 40 * v},${30 + 20 * v})`; g.lineWidth = 2.2;
        g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a2) * nl, py + Math.sin(a2) * nl); g.stroke(); } }
    if (depth) for (let k = 1; k < 7; k++) { const t = k / 7.5; twig(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, len * (0.44 - 0.045 * k), ang + (k % 2 ? 0.7 : -0.7), w * 0.5, 0); } };
  twig(4, 128, 495, 0, 5, 1);
});
/** a fern frond (pinnae along a curved rachis), alpha-tested */
const fernTex = () => cvTex(256, 512, (g) => {
  g.strokeStyle = "#3e5a22"; g.lineWidth = 4; g.beginPath(); g.moveTo(128, 510); g.quadraticCurveTo(120, 260, 128, 10); g.stroke();
  for (let t = 0.06; t < 0.98; t += 0.035) { const y = 510 - 500 * t, x = 128 - 8 * Math.sin(t * 3), L = 110 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (1 - 0.3 * t);
    for (const sd of [-1, 1]) { g.fillStyle = `rgb(${52 + 30 * hh(t * 99, sd)},${92 + 40 * hh(t * 77, sd)},${34})`; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + sd * L * 0.5, y - 18, x + sd * L, y - 30); g.quadraticCurveTo(x + sd * L * 0.5, y + 2, x, y + 6); g.fill(); } }
});
/** a chalet wall of weathered dark planks */
const plankTex = (base: string) => cvTex(512, 512, (g) => { g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16; i++) { const v = 0.8 + 0.35 * hh(i, 2); g.fillStyle = `rgba(${Math.round(60 * v)},${Math.round(40 * v)},${Math.round(25 * v)},0.45)`; g.fillRect(i * 32, 0, 30, 512); g.fillStyle = "rgba(15,10,6,0.6)"; g.fillRect(i * 32 + 30, 0, 2, 512); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(20,14,8,${0.1 + 0.2 * hh(i, 3)})`; g.fillRect(hh(i, 4) * 512, hh(i, 5) * 512, 1, 10 + 30 * hh(i, 6)); } });
const plasterTex = (base: string) => cvTex(512, 512, (g) => { g.fillStyle = base; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${hh(i, 1) < 0.5 ? "255,255,255" : "60,50,40"},${0.03 + 0.05 * hh(i, 2)})`; g.fillRect(hh(i, 3) * 512, hh(i, 4) * 512, 3, 3); } });
const roofTex = () => cvTex(512, 512, (g) => { g.fillStyle = "#4a3a34"; g.fillRect(0, 0, 512, 512); for (let r = 0; r < 24; r++) for (let c = 0; c < 18; c++) { const v = 0.75 + 0.4 * hh(r * 31 + c, 2); g.fillStyle = `rgb(${Math.round(92 * v)},${Math.round(60 * v)},${Math.round(50 * v)})`; g.fillRect(c * 30 - (r % 2) * 15, r * 22, 28, 20); g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(c * 30 - (r % 2) * 15, r * 22 + 17, 28, 3); } });

export class World {
  root = new THREE.Group();
  private pool = new Pool(); private actors: Actor[] = []; private fxs: Fx[] = [];
  private key: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private torch: THREE.SpotLight; private door: THREE.PointLight; private officeLamp: THREE.PointLight; private deskMug: THREE.Object3D | null = null;
  private propsUsed: THREE.Object3D[] = []; private propCache: Record<string, THREE.Object3D[]> = {};
  private propMesh(kind: string, i: number): THREE.Object3D {
    const list = this.propCache[kind] ??= [];
    if (list[i]) return list[i];
    let o: THREE.Object3D;
    if (kind === "mug") {
      const g = new THREE.Group(), cer = new THREE.MeshStandardMaterial({ color: "#ece6d6", roughness: 0.35 }), red = new THREE.MeshStandardMaterial({ color: "#c0302a", roughness: 0.4 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 24), cer); g.add(body);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0505, 0.0485, 0.03, 24), red); band.position.y = 0.01; g.add(band);
      const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.044, 20), new THREE.MeshStandardMaterial({ color: "#3a2214", roughness: 0.2 })); coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.048; g.add(coffee);
      const hd = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 16, Math.PI), cer); hd.rotation.z = -Math.PI / 2; hd.position.x = 0.05; g.add(hd);
      o = g;
    } else {
      const t = cvTex(512, 384, kind === "map" ? (g) => {
        g.fillStyle = "#e8dcb4"; g.fillRect(0, 0, 512, 384); g.fillStyle = "#b8cf98"; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(80 + 70 * i, 120 + 90 * Math.sin(i * 1.7), 70, 45, i, 0, 7); g.fill(); }
        g.strokeStyle = "rgba(140,100,60,0.6)"; g.lineWidth = 2; for (let r = 0; r < 6; r++) { g.beginPath(); g.ellipse(300, 200, 40 + 30 * r, 25 + 20 * r, 0.4, 0, 7); g.stroke(); }
        g.strokeStyle = "#4a8ad0"; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 330); g.bezierCurveTo(150, 260, 260, 380, 512, 300); g.stroke();
        g.strokeStyle = "#c0302a"; g.setLineDash([12, 9]); g.lineWidth = 5; g.beginPath(); g.moveTo(40, 60); g.bezierCurveTo(200, 90, 230, 240, 470, 190); g.stroke(); g.setLineDash([]);
        g.strokeStyle = "rgba(90,70,40,0.5)"; g.lineWidth = 2; g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 384); g.moveTo(0, 192); g.lineTo(512, 192); g.stroke();
        g.fillStyle = "rgba(90,70,40,0.18)"; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(100 + 90 * i, 80 + 50 * (i % 3), 40, 28, 0, 0, 7); g.fill(); } // rain spots
      } : (g) => {
        g.fillStyle = "#f6f2e6"; g.fillRect(0, 0, 512, 384); g.fillStyle = "#c0302a"; g.fillRect(30, 26, 60, 60); g.fillStyle = "#fff"; g.fillRect(52, 34, 16, 44); g.fillRect(38, 48, 44, 16); // Swiss cross letterhead
        g.strokeStyle = "#3a3a48"; g.lineWidth = 4; for (let k = 0; k < 9; k++) { g.beginPath(); let x = 40; g.moveTo(x, 120 + k * 26); while (x < 470 - (k === 8 ? 220 : 0)) { x += 14 + 10 * Math.abs(Math.sin(k * 7 + x)); g.lineTo(x, 120 + k * 26 + 3 * Math.sin(x * 0.4)); } g.stroke(); }
        g.fillStyle = "#a01818"; g.beginPath(); g.arc(420, 330, 26, 0, 7); g.fill(); g.fillStyle = "#c83030"; g.beginPath(); g.arc(416, 326, 14, 0, 7); g.fill();
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.85 }));
      o = m;
    }
    o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { c.castShadow = true; c.receiveShadow = true; } });
    this.root.add(o); list[i] = o; return o;
  }
  private nightGlow: THREE.MeshBasicMaterial[] = []; private dayOnly: THREE.Object3D[] = []; private nightOnly: THREE.Object3D[] = [];
  private rain: THREE.LineSegments; private rainBase: Float32Array; private cloud: THREE.Mesh; private cloudM: THREE.MeshBasicMaterial;
  private puddleM: THREE.MeshPhysicalMaterial; private mountM!: THREE.MeshBasicMaterial; private mount2!: THREE.MeshBasicMaterial; private mountRing: THREE.Mesh[] = []; private puddleB!: THREE.MeshBasicMaterial; private sky: THREE.Mesh; private skyM: THREE.ShaderMaterial;
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root, G = new THREE.Group(); R.add(G);
    // ================= the land: one terrain mesh, forest floor on the hill, meadow beyond the edge =================
    { const S = 420, N = 300, cx = 70, cz = 40;
      const gg = new THREE.PlaneGeometry(S, S, N, N); gg.rotateX(-Math.PI / 2); const p = gg.attributes.position, col: number[] = [];
      for (let i = 0; i < p.count; i++) { const x = p.getX(i) + cx, z = p.getZ(i) + cz; p.setY(i, groundY(x, z));
        const meadow = THREE.MathUtils.smoothstep(x, EDGE_X - 1, EDGE_X + 5), n = 0.5 + 0.5 * Math.sin(x * 0.21 + 1.3) * Math.cos(z * 0.17), k = 0.8 + 0.3 * n;
        col.push(k * (1 - 0.15 * meadow), k, k * (0.92 + 0.05 * meadow)); }
      gg.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); gg.computeVertexNormals();
      // two layers blended by a mask: forest floor (west of the edge) and meadow grass (east)
      const fl = floorTex(), gr = grassTex();
      const m = new THREE.MeshStandardMaterial({ map: rep(fl, 60, 60), roughness: 0.92, vertexColors: true });
      m.onBeforeCompile = (sh) => { sh.uniforms.uGrass = { value: rep(gr, 70, 70) }; sh.uniforms.uEdge = { value: EDGE_X };
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp; uniform sampler2D uGrass; uniform float uEdge;")
          .replace("#include <map_fragment>", `#include <map_fragment>
            vec4 gcol = texture2D(uGrass, vMapUv * 70.0 / 60.0);
            float w = smoothstep(uEdge - 1.0, uEdge + 5.0, vWp.x + 1.5 * sin(vWp.z * 0.7));
            diffuseColor.rgb = mix(diffuseColor.rgb, gcol.rgb, w);`); };
      const t = new THREE.Mesh(gg, m); t.position.set(cx, 0, cz); t.receiveShadow = true; G.add(t);
    }
    // ================= the trail: a muddy ribbon with puddles =================
    { const pts: number[] = [], uv: number[] = [], idx: number[] = []; const x0 = -90, x1 = EDGE_X + 10, n = 520, half = 0.95;
      for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * (i / n), z = trailZ(x), dz = trailZ(x + 0.1) - z, L = Math.hypot(0.1, dz), nx = -dz / L, nz = 0.1 / L;
        for (const sd of [-1, 1]) { const w = half * (1 + 0.15 * Math.sin(x * 0.9 + sd)); const px = x + sd * nx * w, pz = z + sd * nz * w; pts.push(px, groundY(px, pz) + 0.012, pz); uv.push(sd > 0 ? 1 : 0, x / 2.2); }
        if (i < n) { const a = 2 * i; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const mt = mudTex(); const m = new THREE.MeshStandardMaterial({ map: mt, roughness: 0.55, metalness: 0.0, transparent: true, alphaMap: cvTex(64, 8, (c) => { const gr = c.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, "#000"); gr.addColorStop(0.18, "#fff"); gr.addColorStop(0.82, "#fff"); gr.addColorStop(1, "#000"); c.fillStyle = gr; c.fillRect(0, 0, 64, 8); }, false), depthWrite: false });
      mesh(g, m, G, 0, 0, 0, false).renderOrder = 1;
      // puddles reflecting the sky / torchlight
      this.puddleM = new THREE.MeshPhysicalMaterial({ color: "#0a0d10", roughness: 0.32, metalness: 0.0, clearcoat: 0.0, envMapIntensity: 0.2, polygonOffset: true, polygonOffsetFactor: -2 });
      for (let i = 0; i < 34; i++) { const x = -60 + 76 * hh(i, 1), z = trailZ(x) + (hh(i, 2) - 0.5) * 0.9, r = 0.18 + 0.28 * hh(i, 3);
        const pg = new THREE.CircleGeometry(1, 24); const pp = pg.attributes.position; for (let k = 0; k < pp.count; k++) { const a = Math.atan2(pp.getY(k), pp.getX(k)), q = 1 + 0.25 * Math.sin(a * 3 + i) + 0.12 * Math.sin(a * 5 + 2 * i); pp.setXY(k, pp.getX(k) * q * r * 1.5, pp.getY(k) * q * r); }
        pg.rotateX(-Math.PI / 2); mesh(pg, this.puddleB ??= new THREE.MeshBasicMaterial({ color: "#5a6c8e", transparent: true, opacity: 0.55, depthWrite: false,
          alphaMap: cvTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 8, 64, 64, 64); gr.addColorStop(0, "#fff"); gr.addColorStop(0.55, "#bbb"); gr.addColorStop(1, "#000"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }) }), G, x, groundY(x, z) + 0.016, z, false).rotation.y = hh(i, 4) * 3; }
    }
    // ================= the forest =================
    // the camera's whole path, so nothing stands in front of the lens
    const camPts: [number, number, number][] = []; for (let f = 0; f < T_DAY + 70; f += 3) { const c = camAt(f < T_DAY ? 1 : 2, f); camPts.push(c.pos); }
    const nearCam = (x: number, z: number, r: number, top: number) => camPts.some(([cx, cy, cz]) => cy < top && Math.hypot(cx - x, cz - z) < r);
    const camDist = (x: number, z: number) => camPts.reduce((m, [cx, , cz]) => Math.min(m, Math.hypot(cx - x, cz - z)), 1e9);
    const clearOf = (x: number, z: number, h = 30) => { const dz = z - trailZ(x); return (dz < -2.3 || dz > 3.6) && Math.hypot(x - BORDER[0], z - BORDER[2]) > 2.4 && !nearCam(x, z, 3.5 + 0.2 * h, groundY(x, z) + h + 2); };
    // ---- real models (photo-scanned Poly Haven assets via the open forest benchmark): pines, mossy rocks, ferns, dry branches ----
    const nrmM = (col: string, nrm: string | null, opts: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map: tex(col as any), ...(nrm ? { normalMap: tex(nrm as any) } : {}), roughness: 0.9, ...opts });
    const MAT: Record<string, THREE.Material> = {
      bark: nrmM("bark_col", "bark_nrm"), branch: nrmM("branch_col", "branch_nrm", { alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 }), branchlod: nrmM("branchlod_col", null, { alphaTest: 0.55, side: THREE.DoubleSide, roughness: 0.85 }),
      fern: nrmM("fern_col", "fern_nrm", { alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7 }), moss1: nrmM("moss1_col", "moss1_nrm"), moss2: nrmM("moss2_col", "moss2_nrm"), dry: nrmM("dry_col", null, { alphaTest: 0.5, side: THREE.DoubleSide }) };
    const matKey = (n: string) => /^bark/i.test(n) ? "bark" : /branch lod|branch_lod/i.test(n) ? "branchlod" : /branch/i.test(n) && !/dry/i.test(n) ? "branch" : /fern/i.test(n) ? "fern" : /set_01/i.test(n) ? "moss1" : /set_02/i.test(n) ? "moss2" : /dry/i.test(n) ? "dry" : null;
    /** a model's geometry per material, baked into its own space; lod 0 = full detail, 1 = the light version */
    const partsOf = (m: ModelName, lod: number) => { const sc = raw(m); sc.updateMatrixWorld(true); const out: { key: string; g: THREE.BufferGeometry }[] = [];
      sc.traverse((o) => { const me = o as THREE.Mesh; if (!me.isMesh) return; let lv = 0; for (let a: THREE.Object3D | null = me; a; a = a.parent) { if (/LOD2/i.test(a.name)) lv = 2; else if (/LOD1/i.test(a.name) && lv < 2) lv = 1; }
        if (lv !== lod) return; const k = matKey((me.material as THREE.Material).name); if (!k) return; const g = me.geometry.clone(); g.applyMatrix4(me.matrixWorld); out.push({ key: k, g }); });
      if (!out.length && lod === 1) return partsOf(m, 0); return out; };
    const inst = new Map<string, { parts: { key: string; g: THREE.BufferGeometry }[]; mats: THREE.Matrix4[] }>();
    const place = (m: ModelName, lod: number, x: number, y: number, z: number, s: number, ry: number, tilt = 0) => { const id = m + "|" + lod; if (!inst.has(id)) inst.set(id, { parts: partsOf(m, lod), mats: [] });
      e.set(tilt * Math.cos(ry * 3), ry, tilt * Math.sin(ry * 3)); q.setFromEuler(e); inst.get(id)!.mats.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s))); };
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); void m4;
    const TREES: [ModelName, number][] = [["tree_tall_1", 76], ["tree_tall_2", 77], ["tree_big_1", 68], ["tree_big_2", 70], ["tree_med_1", 34], ["tree_med_2", 34], ["tree_small_1", 12], ["tree_small_2", 16]];
    for (let i = 0, n = 0; i < 9000 && n < 620; i++) { const x = -110 + (EDGE_X + 110) * hh(i, 21), z = -55 + 120 * hh(i, 22), [m, mh] = TREES[Math.floor(hh(i, 25) * (hh(i, 26) < 0.2 ? 8 : 6))];
      const k = (0.3 + 0.07 * hh(i, 24)), h0 = mh * k; if (!clearOf(x, z, h0)) continue; if (x > EDGE_X - 3 && hh(i, 23) < 0.6) continue;
      place(m, camDist(x, z) < 38 ? 0 : 1, x, groundY(x, z) - 0.15, z, k, hh(i, 27) * 6.28, 0.03 * (hh(i, 28) - 0.5)); n++; }
    // a line of trees along the meadow's far side and dotted down the valley, so the edge reads as an edge
    for (let i = 0; i < 70; i++) { const x = EDGE_X + 25 + 90 * hh(i, 61), z = -20 + 130 * hh(i, 62); if (Math.hypot(x - FARM[0], z - FARM[2]) < 12 || Math.hypot(x - VILLAGE[0], z - VILLAGE[2]) < 60) continue;
      const [m, mh] = TREES[Math.floor(hh(i, 63) * 6)], k = 0.28 + 0.06 * hh(i, 64); place(m, 1, x, groundY(x, z) - 0.15, z, k, hh(i, 65) * 6.28); }
    const FERNS: ModelName[] = ["fern_a", "fern_b", "fern_c", "fern_d"], ROCKS: ModelName[] = ["rock01", "rock02", "rock03", "rock04", "rock05", "rock06", "rock07", "rock08", "rock09", "rock10", "rock11", "rock12", "rock13"];
    for (let i = 0; i < 900; i++) { const x = -75 + (EDGE_X + 75) * hh(i, 31), z = trailZ(x) + (hh(i, 32) < 0.5 ? -1 : 1) * (1.15 + 10 * hh(i, 33) ** 1.4);
      if (Math.hypot(x - BORDER[0], z - BORDER[2]) < 0.8 || nearCam(x, z, 0.7, groundY(x, z) + 1.0)) continue; place(FERNS[i % 4], 0, x, groundY(x, z) - 0.02, z, 0.9 + 0.6 * hh(i, 34), hh(i, 35) * 6.28); }
    for (let i = 0; i < 140; i++) { const sc = 0.6 + 1.4 * hh(i, 44) ** 2, x = -75 + (EDGE_X + 75) * hh(i, 41), z = trailZ(x) + (hh(i, 42) < 0.5 ? -1 : 1) * (1.6 + 1.1 * sc + 12 * hh(i, 43));
      if (Math.hypot(x - BORDER[0], z - BORDER[2]) < 1.4 || nearCam(x, z, 2.2 + 1.2 * sc, groundY(x, z) + 2.4)) continue; place(ROCKS[i % 13], 0, x, groundY(x, z) - 0.08, z, sc, hh(i, 45) * 6.28); }
    for (let i = 0; i < 40; i++) { const x = -70 + (EDGE_X + 70) * hh(i, 51), z = trailZ(x) + (hh(i, 52) < 0.5 ? -1 : 1) * (2.4 + 8 * hh(i, 53)); if (nearCam(x, z, 3.2, groundY(x, z) + 2.2)) continue; place((["dry_a", "dry_b", "dry_c"] as ModelName[])[i % 3], 0, x, groundY(x, z), z, 1.0, hh(i, 54) * 6.28); }
    for (const { parts, mats } of inst.values()) for (const { key, g } of parts) { const im = new THREE.InstancedMesh(g, MAT[key], mats.length); mats.forEach((mm, j) => im.setMatrixAt(j, mm)); im.castShadow = key !== "fern"; im.receiveShadow = true; im.frustumCulled = false; G.add(im); }
    const fern = (_x: number, _z: number, _s: number, _seed: number) => { /* (real ferns are placed above) */ };
    // ================= the border stone (no fence, no sign): a weathered granite marker, mossy =================
    { // a squat hewn granite block with a rounded top, leaning a little, moss on its foot
      const g = new THREE.BoxGeometry(0.42, 0.62, 0.3, 6, 8, 5); const pp = g.attributes.position;
      for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i), top = THREE.MathUtils.smoothstep(y, 0.1, 0.31);
        const k = 1 - 0.28 * top * (Math.abs(x) / 0.21) ** 2, n = 1 + 0.06 * Math.sin(x * 23 + y * 17) * Math.sin(z * 19 + y * 11);
        pp.setXYZ(i, x * k * n, y - 0.06 * top * (x / 0.21) ** 2, z * (1 - 0.15 * top) * n); }
      g.computeVertexNormals(); paint(g, (_x, y) => { const moss = THREE.MathUtils.smoothstep(-y, 0.05, 0.3); return [0.95 - 0.45 * moss, 0.95 - 0.15 * moss, 0.9 - 0.5 * moss]; });
      const st = mesh(g, new THREE.MeshStandardMaterial({ map: tex("rock_col", 0.5), roughness: 0.85, color: "#f4f2ee", emissive: "#1c2026" }), G, BORDER[0], groundY(BORDER[0], BORDER[2]) + 0.24, BORDER[2]); st.rotation.set(0.05, 0.5, -0.06);
      for (let i = 0; i < 4; i++) fern(BORDER[0] + Math.cos(i * 1.7) * 0.55, BORDER[2] + Math.sin(i * 1.7) * 0.45, 0.6, 900 + i); }
    // ================= beyond the edge: a split-rail fence, the farmhouse with its lit doorway =================
    const woodM = new THREE.MeshStandardMaterial({ map: tex("wood_col", 1, 2), normalMap: tex("wood_nrm", 1, 2), roughness: 0.8 });
    { // split-rail fence along the meadow, well away from the trail
      for (let x = EDGE_X + 6; x < 60; x += 2.4) { if (x > FARM[0] - 9 && x < FARM[0] + 6) continue; const z = 15 + 0.8 * Math.sin(x * 0.2), y = groundY(x, z); const post = box(0.11, 1.1, 0.11, woodM, x, y + 0.5, z, G); post.rotation.z = 0.04 * Math.sin(x);
        for (const yy of [0.45, 0.85]) { const r = box(2.45, 0.08, 0.06, woodM, x + 1.2, y + yy, z + 0.03, G); r.rotation.y = -0.08; } } }
    /** an alpine chalet: plaster ground floor, timber upper floor, gable to the front with a balcony and red geraniums,
     *  deep roof overhang, framed windows with shutters (warm glass at night when lit) */
    const geraniumM = std("#c8282a", 0.7), leafM2 = std("#3a6a2a", 0.8), frameM = std("#f2ece0", 0.55), timberM = new THREE.MeshStandardMaterial({ map: rep(plankTex("#5a3c24"), 1, 1), roughness: 0.85 });
    const house = (P: THREE.Vector3, w: number, d: number, h: number, wall: string, seed: number, ry: number, lit: number, door = true) => {
      const H = new THREE.Group(); H.position.copy(P); H.rotation.y = ry; G.add(H);
      const hb = Math.min(2.9, h * 0.48), pitch = 0.42, ov = 1.0, ridge = h + Math.tan(pitch) * w / 2;
      const base = new THREE.MeshStandardMaterial({ map: rep(plasterTex(wall), w / 3, 1), roughness: 0.92 }), wood = new THREE.MeshStandardMaterial({ map: rep(plankTex("#6a4a30"), w / 3, 1), roughness: 0.85 });
      box(w, hb + 0.6, d, base, 0, (hb + 0.6) / 2 - 0.6, 0, H);
      box(w, h - hb, d, wood, 0, hb + (h - hb) / 2, 0, H);
      // gables (front and back) in timber
      const gab = new THREE.Shape(); gab.moveTo(-w / 2, h); gab.lineTo(w / 2, h); gab.lineTo(0, ridge); gab.closePath();
      for (const sd of [-1, 1]) { const gm = mesh(new THREE.ShapeGeometry(gab), wood, H, 0, 0, sd * d / 2); gm.rotation.y = sd > 0 ? 0 : Math.PI; }
      // the roof: two slabs from the ridge, overhanging, with thick fascia boards
      const rf = new THREE.MeshStandardMaterial({ map: rep(roofTex(), 2, 2), roughness: 0.8 }), sl = (w / 2 + ov) / Math.cos(pitch);
      for (const sd of [-1, 1]) { const r = box(sl, 0.2, d + 2 * ov, rf, sd * (w / 2 + ov) / 2 * 0.98, h + Math.tan(pitch) * (w / 2 - ov) / 2 + 0.12, 0, H); r.rotation.z = -sd * pitch;
        const fa = box(sl, 0.28, 0.08, timberM, sd * (w / 2 + ov) / 2 * 0.98, h + Math.tan(pitch) * (w / 2 - ov) / 2 - 0.02, d / 2 + ov, H); fa.rotation.z = -sd * pitch;
        const fb = fa.clone(); fb.position.z = -(d / 2 + ov); H.add(fb); }
      // corner posts
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.22, h - hb, 0.22, timberM, sx * (w / 2 - 0.05), hb + (h - hb) / 2, sz * (d / 2 - 0.05), H);
      box(w + 0.1, 0.18, d + 0.1, timberM, 0, hb, 0, H);
      // windows
      const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.08, 0.07, 0.06) }); this.nightGlow.push(glow); (glow as any).userData = { lit };
      const shut = std(["#2a5a3a", "#7a2a22", "#2a3a5a", "#5a3a22"][seed % 4], 0.7);
      const win = (x: number, y: number, z: number, rot: number, flowers: boolean) => { const g2 = new THREE.Group(); g2.position.set(x, y, z); g2.rotation.y = rot; H.add(g2);
        mesh(new THREE.PlaneGeometry(0.9, 1.1), glow, g2, 0, 0, 0.03, false);
        for (const [fw, fh, fx, fy] of [[1.06, 0.09, 0, 0.6], [1.06, 0.09, 0, -0.6], [0.09, 1.2, -0.5, 0], [0.09, 1.2, 0.5, 0], [0.05, 1.1, 0, 0], [0.9, 0.05, 0, 0.12]] as const) box(fw, fh, 0.07, frameM, fx, fy, 0.05, g2);
        for (const s2 of [-1, 1]) { const sh = box(0.46, 1.16, 0.05, shut, s2 * 0.8, 0, 0.06, g2); sh.rotation.y = s2 * 0.12; for (let k = -2; k <= 2; k++) box(0.4, 0.03, 0.06, std("#000000", 0.9), s2 * 0.8, k * 0.2, 0.08, g2).visible = true; }
        box(1.1, 0.06, 0.2, frameM, 0, -0.64, 0.1, g2);
        if (flowers) { box(1.0, 0.2, 0.22, timberM, 0, -0.52, 0.2, g2); for (let k = 0; k < 9; k++) { mesh(new THREE.SphereGeometry(0.07, 8, 6), k % 3 ? geraniumM : leafM2, g2, -0.42 + 0.105 * k, -0.36 + 0.05 * hh(k, seed), 0.22 + 0.06 * hh(k, seed + 1), false); } } };
      const nf = Math.max(1, Math.round(w / 2.8)), fx = (c: number) => -w / 2 + (c + 0.5) * w / nf;
      for (let c = 0; c < nf; c++) { if (!(door && c === Math.floor(nf / 2))) win(fx(c), hb * 0.55, d / 2, 0, false); win(fx(c), hb + (h - hb) * 0.5, d / 2, 0, true); win(fx(c), hb * 0.55, -d / 2, Math.PI, false); }
      const ns = Math.max(1, Math.round(d / 2.8)); for (let c = 0; c < ns; c++) for (const sd of [-1, 1]) { const z = -d / 2 + (c + 0.5) * d / ns; win(sd * w / 2, hb * 0.55, z, sd * Math.PI / 2, false); win(sd * w / 2, hb + (h - hb) * 0.5, z, sd * Math.PI / 2, c % 2 === 0); }
      // a front balcony along the upper floor: floor, posts, slatted railing
      { const bz = d / 2 + 0.55; box(w - 0.4, 0.1, 1.1, timberM, 0, hb + 0.05, d / 2 + 0.55, H); for (let x = -w / 2 + 0.3; x <= w / 2 - 0.25; x += 0.16) box(0.1, 0.9, 0.03, timberM, x, hb + 0.55, bz + 0.5, H);
        box(w - 0.3, 0.09, 0.12, timberM, 0, hb + 1.02, bz + 0.5, H); for (const s2 of [-1, 1]) for (let z = d / 2 + 0.1; z < d / 2 + 1.1; z += 0.16) box(0.03, 0.9, 0.1, timberM, s2 * (w / 2 - 0.25), hb + 0.55, z, H); }
      // the front door
      if (door) { box(1.1, 2.1, 0.08, new THREE.MeshStandardMaterial({ map: rep(plankTex("#4a2e1a"), 0.4, 1), roughness: 0.8 }), 0, 1.05 - 0.1, d / 2 + 0.03, H); for (const s2 of [-1, 1]) box(0.12, 2.3, 0.12, frameM, s2 * 0.62, 1.05, d / 2 + 0.06, H); box(1.36, 0.12, 0.12, frameM, 0, 2.2, d / 2 + 0.06, H); }
      return H;
    };
    { // the farmhouse: its door faces the trail end, a warm light spills out of the open doorway
      const fh = house(new THREE.Vector3(FARM[0] - 0.4, FARM[1] + 0.3, FARM[2] - 1.6), 7, 6, 6.2, "#e6dcc6", 3, 0, 1, false);
      const dw = mesh(new THREE.PlaneGeometry(1.1, 2.0), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.35, 0.8) }), G, FARM[0] - 0.4, FARM[1] + 1.0, FARM[2] + 1.42, false); dw.rotation.y = 0; void fh;
      for (const s2 of [-1, 1]) box(0.12, 2.1, 0.14, woodM, FARM[0] - 0.4 + s2 * 0.62, FARM[1] + 1.02, FARM[2] + 1.45, G);
      box(1.36, 0.14, 0.16, woodM, FARM[0] - 0.4, FARM[1] + 2.1, FARM[2] + 1.45, G);
      box(1.8, 0.16, 1.1, std("#7a7068", 0.9), FARM[0] - 0.4, FARM[1] + 0.02, FARM[2] + 1.95, G); // the step
      for (let i = 0; i < 18; i++) { const x = FARM[0] + 4 + 3 * hh(i, 71), z = FARM[2] + 2 + 3 * hh(i, 72); box(0.42, 0.42, 1.2, woodM, x, groundY(x, z) + 0.21 + 0.42 * Math.floor(i / 6), z, G).rotation.y = Math.PI / 2; } // a woodpile
    }
    this.door = new THREE.PointLight("#ffb060", 0, 9, 1.6); this.door.position.set(FARM[0] - 0.4, FARM[1] + 1.7, FARM[2] + 2.3); R.add(this.door);
    // ================= the valley village (lit at night, the office by morning) =================
    { const V0 = VILLAGE; const walls = ["#efe6d2", "#e8d8b8", "#f2eee4", "#e2c8a0", "#d8e0d8"];
      for (let i = 0; i < 46; i++) { const a = hh(i, 81) * 6.28, r = 8 + 55 * hh(i, 82) ** 0.8, x = V0[0] + Math.cos(a) * r, z = V0[2] + Math.sin(a) * r * 0.8;
        if (Math.hypot(x - OFFICE[0], z - OFFICE[2] - 4) < 12) continue;
        house(new THREE.Vector3(x, groundY(x, z), z), 6 + 4 * hh(i, 83), 5 + 3 * hh(i, 84), 5 + 3 * hh(i, 85), walls[i % 5], i, hh(i, 86) * 3, hh(i, 87) < 0.55 ? 1 : 0); }
      // the church: nave and a pointed tower
      const ch = new THREE.Vector3(V0[0] - 22, groundY(V0[0] - 22, V0[2] + 10), V0[2] + 10); const cm = new THREE.MeshStandardMaterial({ map: rep(plasterTex("#f2eee6"), 3, 2), roughness: 0.9 });
      box(16, 9, 8, cm, ch.x, ch.y + 4.5, ch.z, G); box(4.2, 22, 4.2, cm, ch.x + 9, ch.y + 11, ch.z, G); const sp = mesh(new THREE.ConeGeometry(3.2, 9, 4), std("#3a4a5a", 0.6, 0.3), G, ch.x + 9, ch.y + 26.5, ch.z); sp.rotation.y = Math.PI / 4;
      // a little street through the village (asphalt), and the office: a stone building with a big ground-floor window
      const asp = cvTex(512, 512, (g) => { g.fillStyle = "#4a4a4e"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 16000; i++) { const v = hh(i, 1); g.fillStyle = v < 0.5 ? `rgba(20,20,24,${0.3 * hh(i, 2) + 0.2})` : `rgba(150,150,156,${0.25 * hh(i, 2) + 0.15})`; g.fillRect(hh(i, 3) * 512, hh(i, 4) * 512, 2, 2); } });
      const road = new THREE.Mesh(new THREE.PlaneGeometry(80, 6), new THREE.MeshStandardMaterial({ map: rep(asp, 16, 1.2), roughness: 0.85 })); road.rotation.x = -Math.PI / 2; road.position.set(V0[0], V0[1] + 0.02, V0[2] - 2.2); road.receiveShadow = true; G.add(road);
      const O = OFFICE, om = new THREE.MeshStandardMaterial({ map: rep(plasterTex("#e8dcc4"), 3, 2), roughness: 0.9 }), W = 10, D = 7, H = 7;
      // front wall (z = O.z) with a window opening 2.4 x 1.6 at x 0, sill at 0.85
      const front = new THREE.Shape(); front.moveTo(-W / 2, 0); front.lineTo(W / 2, 0); front.lineTo(W / 2, H); front.lineTo(-W / 2, H); front.closePath();
      const hole = new THREE.Path(); hole.moveTo(-1.2, 0.85); hole.lineTo(1.2, 0.85); hole.lineTo(1.2, 2.45); hole.lineTo(-1.2, 2.45); hole.closePath(); front.holes.push(hole);
      const fw = mesh(new THREE.ExtrudeGeometry(front, { depth: 0.3, bevelEnabled: false }), om, G, O[0], O[1], O[2] - 0.3); void fw;
      for (const [w2, x2] of [[0.3, -W / 2 + 0.15], [0.3, W / 2 - 0.15]] as const) box(w2, H, D, om, O[0] + x2, O[1] + H / 2, O[2] - D / 2, G);
      box(W, H, 0.3, om, O[0], O[1] + H / 2, O[2] - D, G); box(W, 0.3, D, om, O[0], O[1] + H, O[2] - D / 2, G);
      const fl2 = box(W - 0.6, 0.05, D - 0.6, new THREE.MeshStandardMaterial({ map: tex("wood_col", 3, 2), normalMap: tex("wood_nrm", 3, 2), roughness: 0.6 }), O[0], O[1] + 0.03, O[2] - D / 2, G); void fl2;
      const flagT = cvTex(300, 200, (g) => { g.fillStyle = "#002b7f"; g.fillRect(0, 0, 300, 100); g.fillStyle = "#ce1126"; g.fillRect(0, 100, 300, 100); g.fillStyle = "#ffd83d"; g.beginPath(); g.arc(60, 55, 22, Math.PI, 0); g.fill(); g.fillRect(38, 55, 44, 14); });
      box(2.6, 0.08, 0.36, std("#f2ece0", 0.5), O[0], O[1] + 0.82, O[2] + 0.05, G); // the sill
      { // a hipped-look pitched roof with overhang, shutters beside the window, flower box, a flagpole by the door
        const rf = new THREE.MeshStandardMaterial({ map: rep(roofTex(), 3, 2), roughness: 0.8 }), p = 0.5, ov = 0.8, sl = (D / 2 + ov) / Math.cos(p);
        for (const sd of [-1, 1]) { const r = box(W + 2 * ov, 0.22, sl, rf, O[0], O[1] + H + Math.tan(p) * (D / 2 - ov) / 2 + 0.12, O[2] - D / 2 + sd * (D / 2 + ov) / 2 * 0.98, G); r.rotation.x = sd * p; }
        const gab = new THREE.Shape(); gab.moveTo(-D / 2, 0); gab.lineTo(D / 2, 0); gab.lineTo(0, Math.tan(p) * D / 2); gab.closePath();
        for (const sd of [-1, 1]) { const gm = mesh(new THREE.ShapeGeometry(gab), om, G, O[0] + sd * W / 2, O[1] + H, O[2] - D / 2); gm.rotation.y = sd * Math.PI / 2; }
        for (const s2 of [-1, 1]) { const sh = box(0.62, 1.7, 0.06, std("#2a5a3a", 0.7), O[0] + s2 * 1.62, O[1] + 1.65, O[2] + 0.05, G); void sh; }
        for (const xx of [-3.6, 3.6]) for (const yy of [1.6, 4.8]) { if (yy < 2 && xx > 0) continue; const g2 = new THREE.Group(); g2.position.set(O[0] + xx, O[1] + yy, O[2] + 0.02); G.add(g2);
          box(1.1, 1.3, 0.05, std("#2a3038", 0.2), 0, 0, 0, g2); for (const [fw, fh, fx2, fy2] of [[1.2, 0.09, 0, 0.68], [1.2, 0.09, 0, -0.68], [0.09, 1.4, -0.58, 0], [0.09, 1.4, 0.58, 0]] as const) box(fw, fh, 0.08, frameM, fx2, fy2, 0.04, g2);
          for (const s2 of [-1, 1]) box(0.55, 1.36, 0.05, std("#2a5a3a", 0.7), s2 * 0.88, 0, 0.04, g2); }
        box(W + 0.12, 0.6, 0.12, std("#8a8478", 0.9), O[0], O[1] + 0.3, O[2] + 0.02, G); box(W + 0.2, 0.18, 0.2, frameM, O[0], O[1] + H - 0.1, O[2] + 0.04, G);
        for (const xx of [-1.1, 1.1]) { const g2 = new THREE.Group(); g2.position.set(O[0] + xx, O[1] + 4.8, O[2] + 0.02); G.add(g2); box(1.1, 1.3, 0.05, std("#2a3038", 0.2), 0, 0, 0, g2);
          for (const [fw, fh, fx2, fy2] of [[1.2, 0.09, 0, 0.68], [1.2, 0.09, 0, -0.68], [0.09, 1.4, -0.58, 0], [0.09, 1.4, 0.58, 0]] as const) box(fw, fh, 0.08, frameM, fx2, fy2, 0.04, g2);
          for (const s2 of [-1, 1]) box(0.55, 1.36, 0.05, std("#2a5a3a", 0.7), s2 * 0.88, 0, 0.04, g2);
          box(1.0, 0.2, 0.22, timberM, 0, -0.76, 0.14, g2); for (let k = 0; k < 9; k++) mesh(new THREE.SphereGeometry(0.07, 8, 6), k % 3 ? geraniumM : leafM2, g2, -0.42 + 0.105 * k, -0.6, 0.2, false); }
        // the entrance to the right of the window
        box(1.3, 2.3, 0.1, new THREE.MeshStandardMaterial({ map: rep(plankTex("#4a2e1a"), 0.4, 1), roughness: 0.8 }), O[0] + 3.6, O[1] + 1.15, O[2] + 0.02, G);
        box(1.8, 0.18, 1.2, std("#8a8278", 0.9), O[0] + 3.6, O[1] + 0.09, O[2] + 0.6, G);
        const pole = mesh(new THREE.CylinderGeometry(0.05, 0.06, 7, 12), std("#e8e8e8", 0.3, 0.6), G, O[0] + 5.6, O[1] + 3.5, O[2] + 1.6); void pole;
        const fg2 = mesh(new THREE.PlaneGeometry(1.6, 1.0, 10, 4), new THREE.MeshStandardMaterial({ map: flagT, side: THREE.DoubleSide, roughness: 0.8 }), G, O[0] + 6.42, O[1] + 6.4, O[2] + 1.6, false);
        { const pp = fg2.geometry.attributes.position; for (let v = 0; v < pp.count; v++) pp.setZ(v, 0.08 * Math.sin(pp.getX(v) * 3)); fg2.geometry.computeVertexNormals(); } }
      for (const x2 of [-1.25, 1.25]) box(0.07, 1.62, 0.09, std("#f2ece0", 0.5), O[0] + x2, O[1] + 1.65, O[2] - 0.12, G); box(2.5, 0.07, 0.09, std("#f2ece0", 0.5), O[0], O[1] + 2.46, O[2] - 0.12, G);
      // inside: desk, papers, a lamp, a coffee mug, a bookcase, the Liechtenstein flag (blue over red)
      box(2.0, 0.06, 0.9, woodM, O[0], O[1] + 0.76, O[2] - 1.05, G); box(1.9, 0.6, 0.05, woodM, O[0], O[1] + 0.42, O[2] - 0.62, G); for (const sx of [-0.92, 0.92]) box(0.08, 0.74, 0.8, woodM, O[0] + sx, O[1] + 0.38, O[2] - 1.05, G);
      { const chM = std("#3a2a20", 0.6); box(0.5, 0.08, 0.5, chM, O[0], O[1] + 0.46, O[2] - 1.95, G); box(0.5, 0.7, 0.07, chM, O[0], O[1] + 0.85, O[2] - 2.22, G); for (const sx of [-0.2, 0.2]) for (const sz of [-0.2, 0.2]) box(0.05, 0.46, 0.05, chM, O[0] + sx, O[1] + 0.23, O[2] - 1.95 + sz, G); }
      box(0.32, 0.01, 0.24, std("#f6f4ee", 0.8), O[0] + 0.55, O[1] + 0.795, O[2] - 0.95, G);
      const mug = mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 18), std("#c8282a", 0.4), G, O[0] - 0.6, O[1] + 0.84, O[2] - 0.9); this.deskMug = mug;
      if (false) for (let i = 0; i < 24; i++) box(0.08 + 0.05 * hh(i, 1), 0.3 + 0.08 * hh(i, 2), 0.25, std(["#7a2a22", "#2a4a6a", "#5a6a3a", "#c8b890"][i % 4], 0.8), O[0] + 2.15 + (i % 12) * 0.12, O[1] + 0.5 + 0.7 * Math.floor(i / 12) + 0.15, O[2] - D + 0.55, G);
      const fg = mesh(new THREE.PlaneGeometry(0.9, 0.6, 8, 4), new THREE.MeshStandardMaterial({ map: flagT, side: THREE.DoubleSide, roughness: 0.8 }), G, O[0] - 4.0, O[1] + 2.4, O[2] - D + 0.6, false); void fg;
      { // dressing the office like the references' interiors: green damask wallpaper over dark wainscoting, red curtains,
        // paintings, a wall clock, bookcases, a filing cabinet, plants, a banker's lamp, phone, folders, a rug
        const wp = cvTex(512, 512, (g) => { g.fillStyle = "#2f5a48"; g.fillRect(0, 0, 512, 512); g.fillStyle = "rgba(220,200,140,0.22)";
          for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = x * 128 + (y % 2) * 64 + 32, cy = y * 128 + 64; g.beginPath(); g.moveTo(cx, cy - 34); g.quadraticCurveTo(cx + 26, cy, cx, cy + 34); g.quadraticCurveTo(cx - 26, cy, cx, cy - 34); g.fill();
            g.beginPath(); g.arc(cx, cy, 6, 0, 7); g.fill(); }
          for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(0,0,0,${0.04 * hh(i, 2)})`; g.fillRect(hh(i, 3) * 512, hh(i, 4) * 512, 2, 2); } });
        const wpM = new THREE.MeshStandardMaterial({ map: rep(wp, 4, 2), roughness: 0.85 });
        const pnlM = new THREE.MeshStandardMaterial({ map: tex("wood_col", 2, 1), normalMap: tex("wood_nrm", 2, 1), color: "#7a4a30", roughness: 0.55 });
        const IN = 0.16, BZ = O[2] - D + IN;
        // back wall and side walls (inner faces), wainscot to 1.0 m with a chair rail
        mesh(new THREE.PlaneGeometry(W - 0.4, H - 0.4), wpM, G, O[0], O[1] + H / 2, BZ + 0.01, false);
        for (const sd of [-1, 1]) { const m2 = mesh(new THREE.PlaneGeometry(D - 0.4, H - 0.4), wpM, G, O[0] + sd * (W / 2 - 0.31), O[1] + H / 2, O[2] - D / 2, false); m2.rotation.y = -sd * Math.PI / 2; }
        box(W - 0.4, 1.0, 0.04, pnlM, O[0], O[1] + 0.5, BZ + 0.03, G); box(W - 0.4, 0.06, 0.08, pnlM, O[0], O[1] + 1.02, BZ + 0.05, G);
        for (let k = 0; k < 8; k++) box(0.9, 0.6, 0.02, pnlM, O[0] - 4.1 + k * 1.17, O[1] + 0.5, BZ + 0.06, G);
        // red curtains each side of the window inside, with tie-backs, and a brass rod
        const cur = new THREE.MeshStandardMaterial({ color: "#a8202a", roughness: 0.7, side: THREE.DoubleSide });
        for (const sd of [-1, 1]) { const cg = new THREE.PlaneGeometry(0.7, 2.3, 14, 1), pp = cg.attributes.position; for (let v = 0; v < pp.count; v++) pp.setZ(v, 0.05 * Math.sin(pp.getX(v) * 22));
          cg.computeVertexNormals(); mesh(cg, cur, G, O[0] + sd * 1.6, O[1] + 1.55, O[2] - 0.42, false); }
        mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.8, 8), std("#c8a040", 0.3, 0.8), G, O[0], O[1] + 2.72, O[2] - 0.4, false).rotation.z = Math.PI / 2;
        // paintings: an alpine landscape behind the desk, a portrait, gilt frames
        const paint = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, x: number, y: number) => {
          const t = cvTex(256, Math.round(256 * h / w), draw); box(w + 0.14, h + 0.14, 0.05, std("#b8902e", 0.35, 0.7), x, y, BZ + 0.04, G);
          mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), G, x, y, BZ + 0.075, false); };
        paint(1.5, 0.95, (g) => { const H2 = g.canvas.height, gr = g.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, "#8fb8e0"); gr.addColorStop(1, "#e8e0c8"); g.fillStyle = gr; g.fillRect(0, 0, 256, H2);
          g.fillStyle = "#6a7a8a"; g.beginPath(); g.moveTo(0, H2 * 0.7); g.lineTo(60, H2 * 0.25); g.lineTo(110, H2 * 0.55); g.lineTo(170, H2 * 0.15); g.lineTo(256, H2 * 0.6); g.lineTo(256, H2); g.lineTo(0, H2); g.fill();
          g.fillStyle = "#fff"; g.beginPath(); g.moveTo(150, H2 * 0.27); g.lineTo(170, H2 * 0.15); g.lineTo(192, H2 * 0.3); g.fill(); g.fillStyle = "#4a7a3a"; g.fillRect(0, H2 * 0.78, 256, H2); }, O[0] - 0.2, O[1] + 2.25);
        paint(0.55, 0.7, (g) => { g.fillStyle = "#3a2a22"; g.fillRect(0, 0, 256, 330); g.fillStyle = "#d8b090"; g.beginPath(); g.ellipse(128, 130, 62, 74, 0, 0, 7); g.fill(); g.fillStyle = "#1a2a4a"; g.fillRect(50, 220, 156, 110); }, O[0] + 1.55, O[1] + 2.05);
        // wall clock
        const ck = cvTex(128, 128, (g) => { g.fillStyle = "#f6f0e0"; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = "#222"; g.lineWidth = 4;
          for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(64 + 50 * Math.cos(a), 64 + 50 * Math.sin(a)); g.lineTo(64 + 58 * Math.cos(a), 64 + 58 * Math.sin(a)); g.stroke(); }
          g.lineWidth = 5; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 26); g.stroke(); g.beginPath(); g.moveTo(64, 64); g.lineTo(92, 74); g.stroke(); });
        const clk = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 32), std("#5a3a22", 0.5), G, O[0] - 1.55, O[1] + 2.35, BZ + 0.05); clk.rotation.x = Math.PI / 2;
        mesh(new THREE.CircleGeometry(0.2, 32), new THREE.MeshStandardMaterial({ map: ck, roughness: 0.5 }), G, O[0] - 1.55, O[1] + 2.35, BZ + 0.085, false);
        // bookcases flanking the back wall, full of books
        for (const bx of [-3.0, 2.8]) { box(1.5, 2.4, 0.38, pnlM, O[0] + bx, O[1] + 1.2, BZ + 0.2, G);
          for (let r = 0; r < 4; r++) for (let i = 0; i < 11; i++) { const hgt = 0.26 + 0.1 * hh(i + r * 11 + bx * 7, 2);
            box(0.09 + 0.04 * hh(i + r, 1), hgt, 0.26, std(["#7a2a22", "#2a4a6a", "#5a6a3a", "#c8b890", "#4a2a4a"][(i + r * 3) % 5], 0.8), O[0] + bx - 0.62 + i * 0.124, O[1] + 0.2 + r * 0.56 + hgt / 2, BZ + 0.36, G); } }
        // filing cabinet with drawers and a plant on it; a big plant in the corner
        const cab = std("#7a8a8e", 0.5, 0.4); box(0.55, 1.3, 0.6, cab, O[0] + 1.6, O[1] + 0.65, O[2] - 3.2, G);
        for (let k = 0; k < 3; k++) { box(0.5, 0.36, 0.02, std("#8a9a9e", 0.4, 0.4), O[0] + 1.6, O[1] + 0.25 + k * 0.42, O[2] - 2.89, G); box(0.14, 0.03, 0.03, std("#d0d0d0", 0.2, 0.9), O[0] + 1.6, O[1] + 0.33 + k * 0.42, O[2] - 2.87, G); }
        const leaf = std("#3f7a34", 0.7), pot = std("#b8603a", 0.8);
        const plant = (x: number, y: number, z: number, sc: number) => { mesh(new THREE.CylinderGeometry(0.16 * sc, 0.12 * sc, 0.3 * sc, 16), pot, G, x, y + 0.15 * sc, z);
          for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 0.12 * sc * (0.4 + hh(k, 3)), lf = mesh(new THREE.SphereGeometry(0.11 * sc, 10, 8), leaf, G, x + r * Math.cos(a), y + (0.38 + 0.4 * hh(k, 5)) * sc, z + r * Math.sin(a)); lf.scale.set(0.7, 1.6, 0.35); lf.rotation.set(0.5 * Math.sin(a), a, 0.6 * Math.cos(a)); } };
        plant(O[0] + 1.6, O[1] + 1.3, O[2] - 3.2, 0.8); plant(O[0] - 1.7, O[1], O[2] - 3.4, 2.0);
        // on the desk: a green banker's lamp, a telephone, folders, a pen pot
        mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.03, 16), std("#c8a040", 0.3, 0.8), G, O[0] - 0.75, O[1] + 0.805, O[2] - 1.25);
        mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 8), std("#c8a040", 0.3, 0.8), G, O[0] - 0.75, O[1] + 0.95, O[2] - 1.25);
        const sh2 = mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.32, 16, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ color: "#1e6a3a", roughness: 0.3, side: THREE.DoubleSide, emissive: "#0a2a14" }), G, O[0] - 0.75, O[1] + 1.12, O[2] - 1.22);
        sh2.rotation.z = Math.PI / 2; sh2.rotation.y = Math.PI / 2;
        box(0.22, 0.07, 0.18, std("#1a1a1a", 0.4), O[0] + 0.78, O[1] + 0.82, O[2] - 1.25, G); box(0.2, 0.04, 0.05, std("#1a1a1a", 0.4), O[0] + 0.78, O[1] + 0.87, O[2] - 1.25, G);
        for (let k = 0; k < 3; k++) box(0.3, 0.03, 0.23, std(["#c83a2a", "#2a5a9a", "#e0c040"][k], 0.7), O[0] + 0.35, O[1] + 0.805 + k * 0.03, O[2] - 1.3, G);
        mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 12), std("#3a3a3a", 0.5), G, O[0] - 0.35, O[1] + 0.84, O[2] - 1.3);
        // a patterned rug under the desk
        const rug = cvTex(256, 256, (g) => { g.fillStyle = "#7a1e24"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#d8b060"; g.lineWidth = 10; g.strokeRect(14, 14, 228, 228); g.fillStyle = "#1e2a4a"; g.beginPath(); g.moveTo(128, 50); g.lineTo(206, 128); g.lineTo(128, 206); g.lineTo(50, 128); g.fill(); });
        const rg = mesh(new THREE.PlaneGeometry(3.2, 2.4), new THREE.MeshStandardMaterial({ map: rug, roughness: 0.95 }), G, O[0], O[1] + 0.065, O[2] - 1.9, false); rg.rotation.x = -Math.PI / 2; rg.receiveShadow = true;
      }
      this.officeLamp = new THREE.PointLight("#ffd8a0", 0, 8, 1.5); this.officeLamp.position.set(O[0] - 1.2, O[1] + 2.4, O[2] - 1.6); R.add(this.officeLamp);
    }
    // ================= mountains all around: a painted ring of snowy ridges (layered, far away) =================
    { const ring = (seed: number, base: number, amp: number, far: string, snow: string) => cvTex(4096, 512, (g) => {
        const H = (x: number) => base - amp * (0.55 * Math.abs(Math.sin(x * 0.0021 + seed)) + 0.3 * Math.abs(Math.sin(x * 0.0057 + 2 * seed)) + 0.15 * Math.abs(Math.sin(x * 0.0163 + 3 * seed)));
        g.clearRect(0, 0, 4096, 512); g.beginPath(); g.moveTo(0, 512); for (let x = 0; x <= 4096; x += 4) g.lineTo(x, H(x)); g.lineTo(4096, 512); g.closePath();
        const gr = g.createLinearGradient(0, base - amp, 0, 512); gr.addColorStop(0, snow); gr.addColorStop(0.28, snow); gr.addColorStop(0.42, far); gr.addColorStop(1, far); g.fillStyle = gr; g.fill();
        g.save(); g.clip(); for (let i = 0; i < 900; i++) { const x = hh(i, seed) * 4096, y = H(x) + 30 + 300 * hh(i, seed + 2), r = 20 + 60 * hh(i, seed + 3), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, hh(i, seed + 4) < 0.5 ? "rgba(0,0,0,0.10)" : "rgba(255,255,255,0.06)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } g.restore(); });
      this.mountM = new THREE.MeshBasicMaterial({ map: ring(1, 300, 260, "#5a6a80", "#eef2f6"), transparent: true, side: THREE.BackSide, fog: false, depthWrite: false });
      const m2 = new THREE.MeshBasicMaterial({ map: ring(7, 360, 200, "#4a5868", "#dfe6ee"), transparent: true, side: THREE.BackSide, fog: false, depthWrite: false }); this.mount2 = m2;
      for (const [r, hgt, y0, mat] of [[900, 420, -80, this.mountM], [700, 300, -90, m2]] as const) { const cy = new THREE.Mesh(new THREE.CylinderGeometry(r, r, hgt, 96, 1, true), mat); cy.position.set(70, y0 + hgt / 2, 40); cy.layers.set(NOINK); cy.renderOrder = -6; R.add(cy); this.mountRing.push(cy); } }
    // ================= sky dome (night gradient + moon glow, or morning) =================
    this.skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uMoon: { value: new THREE.Vector3(0.3, 0.45, -0.85).normalize() }, uMoonK: { value: 1 } },
      vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uMoon; uniform float uMoonK; varying vec3 vD; void main(){ float h = clamp(vD.y, 0.0, 1.0); vec3 c = mix(uHor, uTop, pow(h, 0.55)); float m = max(dot(vD, uMoon), 0.0); c += uMoonK * (vec3(0.55,0.62,0.8) * pow(m, 60.0) + vec3(0.12,0.14,0.2) * pow(m, 6.0)); gl_FragColor = vec4(c, 1.0); }" });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), this.skyM); this.sky.layers.set(NOINK); this.sky.renderOrder = -10; R.add(this.sky);
    // ================= rain: streaks in a box that follows the camera =================
    { const n = 9000, a = new Float32Array(n * 6); this.rainBase = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { this.rainBase[i * 3] = hh(i, 91); this.rainBase[i * 3 + 1] = hh(i, 92); this.rainBase[i * 3 + 2] = hh(i, 93); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3));
      this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: new THREE.Color(0.55, 0.62, 0.75), transparent: true, opacity: 0.38, depthWrite: false })); this.rain.frustumCulled = false; this.rain.layers.set(NOINK); R.add(this.rain); }
    // ================= the cloud layer the camera flies through ("the next day") =================
    const ct = cvTex(512, 512, (g) => { g.fillStyle = "#9aa2ac"; g.fillRect(0, 0, 512, 512); for (let o = 0; o < 4; o++) for (let i = 0; i < 90 * (o + 1); i++) { const x = hh(i, 101 + o) * 512, y = hh(i, 111 + o) * 512, r = (120 >> o) * (0.5 + hh(i, 121 + o)), gr = g.createRadialGradient(x, y, 0, x, y, r), b = hh(i, 131 + o) < 0.5;
      gr.addColorStop(0, b ? "rgba(255,255,255,0.22)" : "rgba(40,46,56,0.2)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) g.fillRect(x - r + dx, y - r + dy, 2 * r, 2 * r); } });
    ct.wrapS = ct.wrapT = THREE.RepeatWrapping;
    this.cloudM = new THREE.MeshBasicMaterial({ color: "#808890", map: ct, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false });
    this.cloud = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.7), this.cloudM); this.cloud.frustumCulled = false; this.cloud.renderOrder = 999; this.cloud.layers.set(NOINK); R.add(this.cloud);
    // ================= lights =================
    this.key = new THREE.DirectionalLight("#a9bfff", 1.0); this.key.castShadow = true; this.key.shadow.mapSize.set(4096, 4096); this.key.shadow.radius = 4; this.key.shadow.blurSamples = 16;
    this.hemi = new THREE.HemisphereLight("#3a4680", "#2a2440", 0.3);
    this.torch = new THREE.SpotLight("#fff2d8", 0, 26, 0.42, 0.6, 1.4); this.torch.castShadow = false;
    R.add(this.key, this.key.target, this.hemi, this.torch, this.torch.target);
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = shotById(id), L = LIGHTS[s.light], night = id === 1;
    const BG = (globalThis as any).__BG as undefined | { cam?: { pos: [number, number, number]; look: [number, number, number]; fov: number } };
    const c0 = camAt(id, f), c = BG?.cam ? { ...c0, ...BG.cam, roll: 0 } : c0;
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.05; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.layers.enable(NOINK);
    const focus = V(...c.look);
    // ---- light and air: rainy moonlit night, or the clear morning after ----
    scene.environment = hdr(night ? "forest" : "slope"); scene.environmentIntensity = night ? 0.85 : 0.75; scene.background = null;
    this.skyM.uniforms.uTop.value.set(night ? "#05070f" : "#6f9fd6"); this.skyM.uniforms.uHor.value.set(night ? (flashAt(f) > 0.3 ? "#9fb0e0" : "#2a3654") : "#f2d6b0"); this.skyM.uniforms.uMoonK.value = night ? 1 : 0;
    this.sky.position.copy(cam.position);
    scene.fog = night ? new THREE.FogExp2("#3a4a70", 0.009) : new THREE.FogExp2("#d8dce0", 0.0045);
    const tgt = V(c.look[0], c.look[1], c.look[2]);
    this.key.position.copy(tgt).add(night ? V(-18, 30, -24) : V(-30, 22, 26)); this.key.target.position.copy(tgt);
    this.key.color.set(night ? "#8fa8e8" : "#ffd2a0"); const fl = night ? flashAt(f) : 0; this.key.intensity = night ? 3.6 + 14 * fl : 2.4;
    this.hemi.color.set(night ? "#5a70b0" : "#c8d8f0"); this.hemi.groundColor.set(night ? "#34303e" : "#6a5a48"); this.hemi.intensity = night ? 2.0 + 3 * fl : 0.55;
    const sc = this.key.shadow.camera, big = 22; sc.left = -big; sc.right = big; sc.top = big; sc.bottom = -big; sc.near = 0.5; sc.far = 120; sc.updateProjectionMatrix();
    this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.03;
    for (const m of this.nightGlow) { const lit = (m as any).userData?.lit ?? 0; m.color.setRGB(night && lit ? 2.2 : 0.12, night && lit ? 1.5 : 0.13, night && lit ? 0.7 : 0.15); }
    this.door.intensity = night ? 9 : 0; this.officeLamp.intensity = night ? 0 : 6; if (this.deskMug) this.deskMug.visible = f < 1362;
    this.puddleM.envMapIntensity = night ? 0.12 : 0.35; for (const mm of [this.mountM, this.mount2]) mm.color.setRGB(night ? 0.3 : 1, night ? 0.34 : 0.98, night ? 0.48 : 0.96);
    // the captain's flashlight: from his chest, along the trail ahead (night only)
    { const st = soldier(0, f), p = trailPt(st.s); this.torch.intensity = night ? 32 : 0; this.torch.position.set(p[0], p[1] + 1.25, p[2] + 0.2); const p2 = trailPt(st.s + 6 * st.dir); this.torch.target.position.set(p2[0], p2[1], p2[2]); }
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- rain: streaks falling through a 24 m box around the camera (night) ----
    { const pa = this.rain.geometry.attributes.position as THREE.BufferAttribute, arr = pa.array as Float32Array, n = this.rainBase.length / 3, B = 24, fall = 0.55, len = 0.42, wind = 0.12;
      this.rain.visible = night;
      if (night) for (let i = 0; i < n; i++) { const bx = this.rainBase[i * 3], by = this.rainBase[i * 3 + 1], bz = this.rainBase[i * 3 + 2];
        const x = cam.position.x + (((bx * B - cam.position.x + B * 100) % B) + B) % B - B / 2, z = cam.position.z + (((bz * B - cam.position.z + B * 100) % B) + B) % B - B / 2;
        const y = cam.position.y + ((((by * B - f * fall - cam.position.y) % B) + B) % B) - B / 2;
        arr.set([x, y, z, x + wind * len, y - len, z + 0.3 * wind * len], i * 6); }
      pa.needsUpdate = true; }
    // ---- the clouds: a veil in front of the lens while the night becomes morning ----
    { const k = cloudAt(f); this.cloudM.opacity = k; this.cloud.visible = k > 0.001; this.cloudM.map!.offset.set(0.004 * f, -0.011 * f); this.cloudM.map!.repeat.set(0.6, 1.0); this.cloudM.color.set(f < T_DAY + 12 ? "#8a96ac" : "#e6e8ea");
      this.cloud.position.copy(cam.position).add(this.v.set(0, 0, -0.2).applyQuaternion(cam.quaternion)); this.cloud.quaternion.copy(cam.quaternion); }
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
    // ---- real 3D props held by the characters (placed at their drawn hands) ----
    for (const o of this.propsUsed) o.visible = false; this.propsUsed = [];
    const nk: Record<string, number> = {};
    for (const pr of st.props ?? []) {
      const i = nk[pr.kind] = (nk[pr.kind] ?? -1) + 1, o = this.propMesh(pr.kind, i);
      o.visible = true; o.position.set(pr.x, pr.y, pr.z); o.rotation.set(0, 0, 0); o.rotation.order = "YXZ"; o.rotation.y = pr.yaw;
      if (pr.kind === "mug") o.rotation.x = -0.9 * pr.tilt; else { o.scale.set(pr.w, pr.h, 1); o.rotation.x = -0.12; }
      this.propsUsed.push(o);
    }
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    void t; void this.dayOnly; void this.nightOnly;
    return focus;
  }
}
export type { SetName };
