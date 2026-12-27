// "The mimes of Bogotá" as one three.js scene. A real 3D Bogotá intersection: asphalt with lane markings and zebra
// crossings, curbs and tiled sidewalks, red-brick and painted colonial buildings with shops, awnings, balconies and
// signs, towers behind, the green Cerros Orientales on the horizon, traffic lights, street lamps, trees, kiosks, a bus
// stop, cars (yellow taxis, a bus, sedans) that drive and stop; and the mayor's office. Only the people are drawn.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { V } from "./build";
import { LIGHTS } from "./lights";
import { CHAR } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { STREET, OFFICE, ZX, ZZ, LANE_E, LANE_W, shotById, FPS, camAt, SetName, carPose, CarName, lightState } from "./story";
import { inst, hdr, ModelName, HdrName } from "./assets";

export const NEED_MODELS: ModelName[] = ["table", "typewriter", "lamp", "jug"];
export const NEED_HDRS: HdrName[] = ["field", "room", "sky"];

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const cvTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const rep = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };
const std = (c: string, r = 0.8, mt = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt });
const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, p: THREE.Object3D) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; p.add(b); return b; };
const cyl = (r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D, seg = 16) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, y, z); c.castShadow = true; c.receiveShadow = true; p.add(c); return c; };
const jitter = (g: THREE.BufferGeometry, k: number, seed: number) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = 1 + k * (hh(Math.round(p.getX(i) * 50) + Math.round(p.getY(i) * 70) * 31 + Math.round(p.getZ(i) * 90) * 17, seed) - 0.5); p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); } g.computeVertexNormals(); return g; };

// ---------------- textures ----------------
const asphalt = () => cvTex(1024, 1024, (g) => { g.fillStyle = "#4a4a4e"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 30000; i++) { const v = hh(i, 1); g.fillStyle = v < 0.5 ? `rgba(20,20,24,${0.25 + 0.3 * hh(i, 2)})` : `rgba(140,140,146,${0.2 + 0.3 * hh(i, 2)})`; g.fillRect(hh(i, 3) * 1024, hh(i, 4) * 1024, 2, 2); }
  for (let i = 0; i < 40; i++) { const x = hh(i, 5) * 1024, y = hh(i, 6) * 1024, r = 30 + 90 * hh(i, 7); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(25,25,28,0.25)"); gr.addColorStop(1, "rgba(25,25,28,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.strokeStyle = "rgba(20,20,20,0.5)"; g.lineWidth = 2; for (let i = 0; i < 12; i++) { g.beginPath(); let x = hh(i, 8) * 1024, y = hh(i, 9) * 1024; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (hh(i * 9 + k, 10) - 0.5) * 60; y += (hh(i * 9 + k, 11) - 0.5) * 60; g.lineTo(x, y); } g.stroke(); } });
const pavers = () => cvTex(512, 512, (g) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = 0.85 + 0.2 * hh(i * 8 + j, 1); g.fillStyle = `rgb(${Math.round(196 * v)},${Math.round(186 * v)},${Math.round(172 * v)})`; g.fillRect(i * 64, j * 64, 64, 64); }
  g.strokeStyle = "rgba(90,80,70,0.7)"; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); }
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(60,50,40,${0.05 + 0.08 * hh(i, 4)})`; g.fillRect(hh(i, 2) * 512, hh(i, 3) * 512, 2, 2); } });
/** a Bogotá facade, w x h metres: red brick or painted plaster, window grid with frames and sills, a shop front at street level */
const facadeTex = (w: number, h: number, seed: number, style: "brick" | "paint" | "tower") => {
  const ppm = 40, W = Math.min(1024, Math.round(w * ppm)), H = Math.min(2048, Math.round(h * ppm)), sx = W / w, sy = H / h;
  const paints = ["#e8d8a8", "#f0c8a0", "#9ac0d0", "#e8a8a0", "#f2eee0", "#c8d8a0", "#e0b860", "#f4e4c8"];
  return cvTex(W, H, (g) => {
    const wall = style === "brick" ? "#9a4a32" : style === "tower" ? ["#c8c4bc", "#a8b0b8", "#d8d0c0"][seed % 3] : paints[seed % paints.length];
    g.fillStyle = wall; g.fillRect(0, 0, W, H);
    if (style === "brick") for (let r = 0; r < H / 5; r++) for (let c = 0; c < W / 14 + 1; c++) { const v = 0.8 + 0.35 * hh(r * 97 + c, seed); g.fillStyle = `rgb(${Math.round(160 * v)},${Math.round(72 * v)},${Math.round(48 * v)})`; g.fillRect(c * 14 - (r % 2) * 7, r * 5, 13, 4); }
    else for (let i = 0; i < W * H / 300; i++) { g.fillStyle = `rgba(${hh(i, 2) < 0.5 ? "255,255,255" : "60,40,20"},${0.03 + 0.05 * hh(i, 3)})`; g.fillRect(hh(i, 4) * W, hh(i, 5) * H, 3, 3); }
    // grime at the bottom, a cornice line on top
    const gr = g.createLinearGradient(0, H - 3 * sy, 0, H); gr.addColorStop(0, "rgba(40,30,20,0)"); gr.addColorStop(1, "rgba(40,30,20,0.35)"); g.fillStyle = gr; g.fillRect(0, H - 3 * sy, W, 3 * sy);
    g.fillStyle = style === "brick" ? "#e8e0d0" : "rgba(0,0,0,0.12)"; g.fillRect(0, 0, W, 0.35 * sy);
    // windows on the upper floors
    const floor = style === "tower" ? 3.2 : 3.1, cols = Math.max(1, Math.round(w / (style === "tower" ? 2.2 : 2.8)));
    for (let f = 1; f * floor < h - 1.2; f++) for (let c = 0; c < cols; c++) {
      const cx = (c + 0.5) * W / cols, ww = (style === "tower" ? 1.6 : 1.05) * sx, wh = (style === "tower" ? 1.9 : 1.6) * sy, y = H - (f * floor + 0.7) * sy - wh;
      if (style !== "tower") { g.fillStyle = style === "brick" ? "#efe8da" : "#ffffff"; g.fillRect(cx - ww / 2 - 0.12 * sx, y - 0.12 * sy, ww + 0.24 * sx, wh + 0.3 * sy); }
      const lit = hh(f * 13 + c, seed + 7); g.fillStyle = lit < 0.15 ? "#c8d8e0" : lit < 0.5 ? "#3a4a58" : "#4a5a6a"; g.fillRect(cx - ww / 2, y, ww, wh);
      g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(cx - ww / 2, y, ww * 0.3, wh); // a glint
      g.strokeStyle = style === "tower" ? "#6a7078" : "#ffffff"; g.lineWidth = Math.max(2, 0.07 * sx); g.strokeRect(cx - ww / 2, y, ww, wh); g.beginPath(); g.moveTo(cx, y); g.lineTo(cx, y + wh); g.moveTo(cx - ww / 2, y + wh * 0.4); g.lineTo(cx + ww / 2, y + wh * 0.4); g.stroke();
      if (style === "paint" && hh(f + c, seed) < 0.5) { g.fillStyle = ["#2a6a4a", "#3a4a8a", "#8a3a2a"][seed % 3]; g.fillRect(cx - ww / 2 - 0.35 * sx, y, 0.3 * sx, wh); g.fillRect(cx + ww / 2 + 0.05 * sx, y, 0.3 * sx, wh); } // shutters
      if (hh(f * 7 + c, seed + 3) < 0.25) { g.fillStyle = "#4a8a3a"; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(cx - ww / 2 + ww * hh(k, f + c), y + wh + 0.1 * sy, 0.18 * sx, 0, 7); g.fill(); } } // plants on the sill
    }
  });
};
const SHOPS = ["PANADERÍA", "FARMACIA", "TIENDA", "CAFÉ", "DROGUERÍA", "ZAPATERÍA", "PAPELERÍA", "RESTAURANTE", "FERRETERÍA", "ÓPTICA"];
const signTex = (txt: string, bg: string, fg: string) => cvTex(512, 96, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 512, 96); g.fillStyle = fg; g.font = "bold 58px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 256, 52); g.strokeStyle = "rgba(0,0,0,0.3)"; g.lineWidth = 6; g.strokeRect(3, 3, 506, 90); });

// ---------------- cars: a lower body extruded from a side profile + an open cabin (pillars, roof, glass) ----------------
/** the cars are drawn a little larger than life so they sit right next to the toon people */
export const CAR_K = 1.2;
type CarKind = "sedan" | "taxi" | "hatch" | "bus";
const glassM = new THREE.MeshPhysicalMaterial({ color: "#1a2430", roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide });
const tyreM = std("#1a1a1c", 0.9), rimM = std("#c8ccd0", 0.3, 0.8), darkM = std("#1e1e22", 0.7);
const headM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.55, 1.4) }), tailM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 0.1, 0.08) });
const makeCar = (kind: CarKind, color: string) => {
  const G = new THREE.Group(), body = new THREE.Group(); G.add(body); body.scale.setScalar(CAR_K); const wheels: THREE.Object3D[] = [];
  const paint = new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.2 });
  if (kind === "bus") { // a Bogotá buseta: long, green and white, windows all along
    const L = 9.5, Wd = 2.4; box(L, 1.2, Wd, std("#f2f2ea", 0.5), 0, 1.0, 0, body); box(L, 1.3, Wd, paint, 0, 2.25, 0, body); box(L, 0.12, Wd + 0.02, std("#e8c020", 0.5), 0, 1.62, 0, body);
    for (let i = 0; i < 8; i++) for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.9), glassM); w.position.set(-4.0 + i * 1.1, 2.25, sd * (Wd / 2 + 0.01)); w.rotation.y = sd > 0 ? 0 : Math.PI; body.add(w); }
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(Wd - 0.2, 1.1), glassM); ws.position.set(L / 2 + 0.01, 2.2, 0); ws.rotation.y = Math.PI / 2; body.add(ws);
    for (const x of [-3.0, 3.2]) for (const sd of [-1, 1]) { const wg = new THREE.Group(); wg.position.set(x, 0.5, sd * 1.05); body.add(wg); const t = cyl(0.5, 0.5, 0.35, tyreM, 0, 0, 0, wg, 24); t.rotation.x = Math.PI / 2; const r = cyl(0.28, 0.28, 0.37, rimM, 0, 0, 0, wg, 12); r.rotation.x = Math.PI / 2; wheels.push(wg); }
    for (const sd of [-0.8, 0.8]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12), headM); h.position.set(L / 2 + 0.02, 0.9, sd); h.rotation.y = Math.PI / 2; body.add(h); }
    return { G, wheels };
  }
  const L = kind === "sedan" ? 4.4 : 3.9, Wd = 1.74, f = L / 2, r = -L / 2, hood = kind === "sedan" ? 1.25 : 1.0, belt = 0.92;
  const prof = new THREE.Shape(); prof.moveTo(r + 0.1, 0.3); prof.lineTo(f - 0.2, 0.3); prof.quadraticCurveTo(f + 0.02, 0.32, f, 0.55); prof.quadraticCurveTo(f - 0.02, 0.78, f - 0.35, 0.82);
  prof.quadraticCurveTo(hood - 0.2, belt + 0.02, hood - 0.3, belt); prof.lineTo(r + (kind === "sedan" ? 0.5 : 0.2), belt); prof.quadraticCurveTo(r - 0.02, belt - 0.02, r, belt - 0.18); prof.quadraticCurveTo(r - 0.03, 0.34, r + 0.1, 0.3);
  const lower = new THREE.ExtrudeGeometry(prof, { depth: Wd - 0.24, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 6, curveSegments: 10 }); lower.translate(0, 0, -(Wd - 0.24) / 2);
  const lm = new THREE.Mesh(lower, paint); lm.castShadow = true; lm.receiveShadow = true; body.add(lm);
  // wheel arches: dark discs on the sides
  const axF = f - 0.85, axR = r + 0.8;
  for (const x of [axF, axR]) for (const sd of [-1, 1]) { const a = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20, 0, Math.PI), darkM); a.position.set(x, 0.33, sd * (Wd / 2 + 0.005)); a.rotation.y = sd > 0 ? 0 : Math.PI; body.add(a); }
  // cabin: roof, pillars, glass (the two front side windows are open so we can see the driver)
  const roofF = kind === "sedan" ? 0.35 : 0.2, roofR = kind === "sedan" ? -0.95 : r + 0.25, roofY = 1.42;
  { const rf = new THREE.Mesh(new RoundedBoxGeometry(roofF - roofR + 0.22, 0.12, Wd - 0.08, 3, 0.05), paint); rf.position.set((roofF + roofR) / 2, roofY + 0.02, 0); rf.castShadow = true; body.add(rf); }
  const pillar = (x0: number, y0: number, x1: number, y1: number, z: number) => { const L2 = Math.hypot(x1 - x0, y1 - y0), b = new THREE.Mesh(new RoundedBoxGeometry(0.11, L2 + 0.06, 0.1, 2, 0.04), paint); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); b.rotation.z = Math.atan2(x0 - x1, y1 - y0); b.castShadow = true; body.add(b); };
  for (const sd of [-1, 1]) { const z = sd * (Wd / 2 - 0.1); pillar(hood, belt, roofF, roofY, z); pillar(-0.25, belt, -0.25, roofY, z); pillar(kind === "sedan" ? r + 0.45 : r + 0.02, belt, roofR, roofY, z);
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(0.3, -0.3 - (kind === "sedan" ? r + 0.5 : r + 0.1)), 0.44), glassM); rw.position.set((-0.3 + (kind === "sedan" ? r + 0.5 : r + 0.1)) / 2, 1.16, z + sd * 0.01); rw.rotation.y = sd > 0 ? 0 : Math.PI; body.add(rw); }
  const quad = (a: number[], b: number[], c: number[], d: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, glassM); body.add(m); return m; };
  const zw = Wd / 2 - 0.12;
  quad([hood, belt, -zw], [hood, belt, zw], [roofF, roofY, zw], [roofF, roofY, -zw]);                      // windscreen
  quad([roofR - 0.05, roofY, -zw], [roofR - 0.05, roofY, zw], [roofR - 0.45, belt, zw], [roofR - 0.45, belt, -zw]); // rear window
  // the inside: dark floor, seats, dashboard, steering wheel
  box(L - 0.6, 0.05, Wd - 0.2, darkM, 0, 0.36, 0, body); for (const x of [0.0, -1.05]) for (const sd of [-1, 1]) { if (x < -1 && kind !== "sedan") continue; box(0.5, 0.12, 0.55, std("#3a3a40", 0.9), x, 0.48, sd * 0.4, body); box(0.12, 0.6, 0.55, std("#3a3a40", 0.9), x - 0.26, 0.8, sd * 0.4, body); }
  box(0.35, 0.2, Wd - 0.2, darkM, hood - 0.1, belt - 0.05, 0, body); const sw = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 8, 24), darkM); sw.position.set(hood - 0.35, 0.95, -0.38); sw.rotation.y = Math.PI / 2; sw.rotation.x = 0.4; body.add(sw);
  // lights, bumpers, mirrors, plates
  for (const sd of [-1, 1]) { const h = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.14), headM); h.position.set(f + 0.065, 0.64, sd * 0.6); h.rotation.y = Math.PI / 2; body.add(h);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.14), tailM); t.position.set(r - 0.065, 0.7, sd * 0.62); t.rotation.y = -Math.PI / 2; body.add(t);
    const mi = box(0.12, 0.1, 0.18, paint, hood - 0.05, belt + 0.06, sd * (Wd / 2 + 0.08), body); void mi; }
  for (const x of [f + 0.05, r - 0.05]) { const bm = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.18, Wd - 0.02, 3, 0.07), std("#2a2a2e", 0.6)); bm.position.set(x, 0.36, 0); body.add(bm); const pl = box(0.02, 0.13, 0.42, std("#f2d03a", 0.5), x + Math.sign(x) * 0.07, 0.5, 0, body); void pl; }
  if (kind === "taxi") { const tb = box(0.42, 0.16, 0.7, std("#f4f0e0", 0.4), 0.0, roofY + 0.12, 0, body);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.14), new THREE.MeshBasicMaterial({ map: signTex("TAXI", "#f4f0e0", "#1a1a1a") })); for (const sd of [-1, 1]) { const tt = t.clone(); tt.position.set(sd * 0.215, roofY + 0.12, 0); tt.rotation.y = sd * Math.PI / 2; body.add(tt); } void tb;
    const chk = cvTex(256, 32, (g) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? "#111" : "#f2f2f2"; g.fillRect(i * 16, j * 16, 16, 16); } });
    for (const sd of [-1, 1]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.1), new THREE.MeshStandardMaterial({ map: chk, polygonOffset: true, polygonOffsetFactor: -4 })); c.position.set(-0.1, 0.78, sd * (Wd / 2 + 0.065)); c.rotation.y = sd > 0 ? 0 : Math.PI; body.add(c); } }
  for (const x of [axF, axR]) for (const sd of [-1, 1]) { const wg = new THREE.Group(); wg.position.set(x, 0.33, sd * (Wd / 2 - 0.08)); body.add(wg);
    const t = cyl(0.33, 0.33, 0.22, tyreM, 0, 0, 0, wg, 24); t.rotation.x = Math.PI / 2; const rr = cyl(0.2, 0.2, 0.235, rimM, 0, 0, 0, wg, 18); rr.rotation.x = Math.PI / 2; for (let k = 0; k < 5; k++) { const sp = box(0.05, 0.3, 0.24, std("#8a8e94", 0.4, 0.8), 0, 0, 0, wg); sp.rotation.z = k * Math.PI / 5; } wheels.push(wg); }
  return { G, wheels };
};

export class World {
  root = new THREE.Group();
  private pool = new Pool(); private actors: Actor[] = []; private fxs: Fx[] = [];
  private key: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sets: Record<SetName, THREE.Group> = { street: new THREE.Group(), office: new THREE.Group() };
  private cars = new Map<CarName, { G: THREE.Group; wheels: THREE.Object3D[] }>();
  private lamps: { red: THREE.MeshBasicMaterial; amber: THREE.MeshBasicMaterial; green: THREE.MeshBasicMaterial }[] = [];
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    for (const s of Object.values(this.sets)) R.add(s);
    // ================= the street =================
    { const G = this.sets.street, S = STREET;
      // roads: the main road along x and the cross street along z, with markings
      const asp = asphalt(), roadM = new THREE.MeshStandardMaterial({ map: rep(asp, 30, 2.5), roughness: 0.85 }), roadM2 = new THREE.MeshStandardMaterial({ map: rep(asp, 2.5, 30), roughness: 0.85 });
      const r1 = new THREE.Mesh(new THREE.PlaneGeometry(240, 10), roadM); r1.rotation.x = -Math.PI / 2; r1.position.set(S[0], 0, S[2]); r1.receiveShadow = true; G.add(r1);
      const r2 = new THREE.Mesh(new THREE.PlaneGeometry(10, 240), roadM2); r2.rotation.x = -Math.PI / 2; r2.position.set(S[0], 0.002, S[2]); r2.receiveShadow = true; G.add(r2);
      const white = std("#efede6", 0.6), yellow = std("#e8c020", 0.6), mark = (w: number, d: number, x: number, z: number, m = white) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); q.rotation.x = -Math.PI / 2; q.position.set(S[0] + x, 0.006, S[2] + z); q.receiveShadow = true; G.add(q); };
      for (let x = -118; x < 118; x += 1) { if (Math.abs(x) < 10) continue; mark(1, 0.12, x + 0.5, -0.12, yellow); mark(1, 0.12, x + 0.5, 0.12, yellow); }
      for (let z = -118; z < 118; z += 1) { if (Math.abs(z) < 10) continue; mark(0.12, 1, -0.12, z + 0.5, yellow); mark(0.12, 1, 0.12, z + 0.5, yellow); }
      // zebras: across the main road at x +-ZX, across the cross street at z +-ZZ; stop lines
      for (const sx of [-1, 1]) { for (let z = -4.5; z <= 4.5; z += 1.0) mark(2.6, 0.55, sx * ZX, z); mark(0.4, 4.8, sx * (ZX + 1.9), -sx * 2.5); }
      for (const sz of [-1, 1]) { for (let x = -4.5; x <= 4.5; x += 1.0) mark(0.55, 2.6, x, sz * ZZ); mark(4.8, 0.4, sz * 2.5, sz * (ZZ + 1.9)); }
      // sidewalks: four corner blocks of pavers with curbs, 0.15 high
      const pav = pavers(), curbM = std("#bdb8ae", 0.8);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = 115, d = 115, cx = sx * (5 + w / 2), cz = sz * (5 + d / 2);
        const sw = box(w, 0.15, d, new THREE.MeshStandardMaterial({ map: rep(pav, w / 1.4, d / 1.4), roughness: 0.9 }), S[0] + cx, 0.075, S[2] + cz, G); sw.castShadow = false;
        box(w, 0.16, 0.25, curbM, S[0] + cx, 0.08, S[2] + sz * 5.12, G); box(0.25, 0.16, d, curbM, S[0] + sx * 5.12, 0.08, S[2] + cz, G); }
      // buildings: a row along each side of both roads, set back 4 m from the curb
      const bld = (x: number, z: number, w: number, d: number, h: number, ry: number, seed: number, style: "brick" | "paint" | "tower") => {
        const B = new THREE.Group(); B.position.set(S[0] + x, 0.15, S[2] + z); B.rotation.y = ry; G.add(B);
        const fac = facadeTex(w, h, seed, style), side = new THREE.MeshStandardMaterial({ color: style === "brick" ? "#8a4430" : "#b8b0a0", roughness: 0.9 }), front = new THREE.MeshStandardMaterial({ map: fac, roughness: 0.85 });
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, std("#6a6058", 0.9), side, front, side]); b.position.set(0, h / 2, -d / 2); b.castShadow = true; b.receiveShadow = true; B.add(b);
        box(w + 0.3, 0.3, 0.4, std(style === "brick" ? "#e8e0d0" : "#d8d0c0", 0.8), 0, h - 0.15, 0.05, B); // cornice
        if (style === "tower") return;
        // the shop front: dark glass, a door, an awning with stripes, a sign; balconies on the upper floors (painted houses)
        const shopW = w - 0.8, shop = new THREE.Mesh(new THREE.PlaneGeometry(shopW, 2.4), new THREE.MeshStandardMaterial({ color: "#1e2830", roughness: 0.1, metalness: 0.4 })); shop.position.set(0, 1.4, 0.02); B.add(shop);
        box(shopW + 0.2, 0.12, 0.1, std("#2a2a2e", 0.5), 0, 2.65, 0.05, B); for (let k = 0; k <= 3; k++) box(0.08, 2.4, 0.08, std("#2a2a2e", 0.5), -shopW / 2 + k * shopW / 3, 1.4, 0.05, B);
        if (hh(seed, 1) < 0.4) { const glow = new THREE.Mesh(new THREE.PlaneGeometry(shopW * 0.8, 1.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.5, 0.42) })); glow.position.set(0, 1.3, 0.015); B.add(glow); }
        const awC = ["#c8282a", "#2a6a4a", "#2a4a8a", "#e8a020", "#7a2a6a"][seed % 5], aw = cvTex(256, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f2f0e8" : awC; g.fillRect(i * 32, 0, 32, 64); } });
        const awn = new THREE.Mesh(new THREE.PlaneGeometry(shopW, 1.2), new THREE.MeshStandardMaterial({ map: aw, side: THREE.DoubleSide, roughness: 0.8 })); awn.position.set(0, 3.0, 0.5); awn.rotation.x = -1.0; awn.castShadow = true; B.add(awn);
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(shopW, 3.6), 0.6), new THREE.MeshStandardMaterial({ map: signTex(SHOPS[seed % SHOPS.length], ["#f2eee0", "#1e3a6a", "#c8282a", "#2a5a3a"][seed % 4], seed % 4 ? "#ffffff" : "#1a1a1a"), roughness: 0.6 })); sg.position.set(0, 3.75, 0.06); B.add(sg);
        if (style === "paint") for (let fl = 1; fl * 3.1 < h - 2; fl++) { const by = fl * 3.1 + 0.55; box(w * 0.7, 0.1, 0.7, std("#e8e4dc", 0.7), 0, by, 0.35, B); for (let k = 0; k <= 10; k++) box(0.04, 0.9, 0.04, std("#2a2a2e", 0.5, 0.5), -w * 0.35 + k * w * 0.07, by + 0.45, 0.68, B); box(w * 0.7, 0.05, 0.05, std("#2a2a2e", 0.5, 0.5), 0, by + 0.92, 0.68, B); }
      };
      let seed = 0;
      for (const sz of [-1, 1]) for (const sx of [-1, 1]) { let x = 9; while (x < 70) { const w = 7 + 6 * hh(seed, 3), h = 9 + 10 * hh(seed, 4), st = hh(seed, 5) < 0.45 ? "brick" : "paint";
        bld(sx * (x + w / 2), sz * 9.2, w, 12, h, sz > 0 ? Math.PI : 0, seed++, st); x += w + 0.05; } }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { let z = 9 + 12.2; while (z < 70) { const w = 7 + 6 * hh(seed, 3), h = 9 + 10 * hh(seed, 4), st = hh(seed, 5) < 0.45 ? "brick" : "paint";
        bld(sx * 9.2, sz * (z + w / 2), w, 12, h, sx > 0 ? -Math.PI / 2 : Math.PI / 2, seed++, st); z += w + 0.05; } }
      // towers behind, and the green mountains (Cerros Orientales) on the horizon
      for (let i = 0; i < 46; i++) { const a = hh(i, 21) * Math.PI * 2, r = 45 + 50 * hh(i, 22), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < 24 && Math.abs(z) < 24) continue; const w = 10 + 10 * hh(i, 23), h = 25 + 55 * hh(i, 24); bld(x, z, w, w, h, -a + Math.PI / 2, 100 + i, "tower"); }
      { const pts: THREE.Vector3[] = [], segs = 120; const g = new THREE.BufferGeometry(); const pos: number[] = [], idx: number[] = [];
        for (let i = 0; i <= segs; i++) { const a = i / segs * Math.PI * 2, r = 280, hgt = 70 + 60 * Math.sin(a * 3 + 1) * 0.5 + 40 * hh(i, 31) + (Math.cos(a) > 0.3 ? 90 : 0); pos.push(Math.cos(a) * r, -5, Math.sin(a) * r, Math.cos(a) * r * 1.02, hgt, Math.sin(a) * r * 1.02); }
        for (let i = 0; i < segs; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); void pts;
        const hills = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: "#7c9a8c", side: THREE.DoubleSide, fog: false })); hills.position.set(S[0], 0, S[2]); G.add(hills); }
      // traffic lights at the four corners (one head per approach on the main road), street lamps, trees, kiosk, bus stop, bins, bollards
      const pole = std("#3a3e44", 0.5, 0.6);
      for (const [x, z, ry] of [[-ZX - 1.4, -5.6, 0], [ZX + 1.4, 5.6, Math.PI], [5.6, -ZZ - 1.4, Math.PI / 2], [-5.6, ZZ + 1.4, -Math.PI / 2]] as const) {
        const T = new THREE.Group(); T.position.set(S[0] + x, 0.15, S[2] + z); T.rotation.y = ry; G.add(T); cyl(0.07, 0.08, 4.6, pole, 0, 2.3, 0, T, 10); const arm = box(0.08, 0.08, 3.4, pole, 0, 4.5, 1.7, T); void arm;
        const head = new THREE.Group(); head.position.set(0, 4.0, 3.2); T.add(head); box(0.34, 0.95, 0.26, std("#1e2022", 0.6), 0, 0, 0, head); box(0.5, 1.1, 0.03, std("#1e2022", 0.6), 0, 0, 0.14, head);
        const mk = (c: THREE.Color) => new THREE.MeshBasicMaterial({ color: c }); const L2 = { red: mk(new THREE.Color(0.2, 0.03, 0.03)), amber: mk(new THREE.Color(0.2, 0.12, 0.02)), green: mk(new THREE.Color(0.02, 0.2, 0.08)) };
        ([["red", 0.3], ["amber", 0], ["green", -0.3]] as const).forEach(([k, y]) => { for (const sd of [-1, 1]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), L2[k]); l.position.set(0, y, sd * 0.135); l.rotation.y = sd > 0 ? 0 : Math.PI; head.add(l); } });
        // the pedestrian signal on the pole
        box(0.25, 0.35, 0.2, std("#1e2022", 0.6), 0.15, 2.6, 0, T); this.lamps.push(L2);
      }
      for (const sz of [-1, 1]) for (let x = -60; x <= 60; x += 14) { if (Math.abs(x) < 9) continue; const P = new THREE.Group(); P.position.set(S[0] + x, 0.15, S[2] + sz * 5.6); G.add(P); cyl(0.06, 0.08, 6.5, pole, 0, 3.25, 0, P, 10); const a2 = box(0.06, 0.06, 1.4, pole, 0, 6.4, -sz * 0.7, P); void a2; const lb = box(0.5, 0.14, 0.3, std("#2a2e34", 0.5, 0.5), 0, 6.3, -sz * 1.35, P); void lb; }
      const trunkM = std("#5a4232", 0.9), leafM = new THREE.MeshStandardMaterial({ color: "#4a7a34", roughness: 0.9, flatShading: true, vertexColors: true }), lg: THREE.BufferGeometry[] = [];
      const tree = (x: number, z: number, s: number, i: number) => { cyl(0.12 * s, 0.18 * s, 3.4 * s, trunkM, S[0] + x, 0.15 + 1.7 * s, S[2] + z, G, 8); box(1.0, 0.05, 1.0, std("#4a3a2a", 0.9), S[0] + x, 0.16, S[2] + z, G);
        for (let k = 0; k < 9; k++) { const g = jitter(new THREE.IcosahedronGeometry(s * (0.9 + 0.5 * hh(k, i)), 1), 0.45, i * 9 + k); g.translate(S[0] + x + (hh(k, i + 1) - 0.5) * 2.2 * s, 0.15 + s * (3.6 + 1.6 * hh(k, i + 2)), S[2] + z + (hh(k, i + 3) - 0.5) * 2.2 * s);
          const c: number[] = []; for (let v = 0; v < g.attributes.position.count; v++) { const t = 0.75 + 0.45 * hh(v, k + i); c.push(0.85 * t, t, 0.7 * t); } g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); lg.push(g); } };
      let ti = 0; for (const sz of [-1, 1]) for (let x = -64; x <= 64; x += 9) { if (Math.abs(x) < 12) continue; tree(x + 1.5, sz * 6.4, 1.0 + 0.25 * hh(ti, 9), ti++); }
      for (const sx of [-1, 1]) for (let z = -64; z <= 64; z += 9) { if (Math.abs(z) < 12) continue; tree(sx * 6.4, z + 1.5, 1.0 + 0.25 * hh(ti, 9), ti++); }
      { const lm = new THREE.Mesh(mergeGeometries(lg), leafM); lm.castShadow = true; lm.receiveShadow = true; G.add(lm); }
      // a kiosk with magazines, a bus stop shelter, bins, bollards along the curbs, a fruit cart, manholes
      { const K = new THREE.Group(); K.position.set(S[0] - 30, 0.15, S[2] - 7.6); G.add(K); box(2.0, 2.2, 1.4, std("#2a6a4a", 0.6), 0, 1.1, 0, K); box(2.4, 0.12, 1.8, std("#e8c020", 0.6), 0, 2.3, 0.1, K);
        const mags = cvTex(256, 128, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = ["#c8282a", "#2a4a8a", "#e8c020", "#f2f2f2", "#2a8a4a"][i % 5]; g.fillRect((i % 8) * 32 + 2, Math.floor(i / 8) * 64 + 2, 28, 60); g.fillStyle = "#1a1a1a"; g.fillRect((i % 8) * 32 + 6, Math.floor(i / 8) * 64 + 8, 20, 6); } });
        const mg = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.9), new THREE.MeshStandardMaterial({ map: mags })); mg.position.set(0, 1.3, 0.71); K.add(mg); }
      { const B2 = new THREE.Group(); B2.position.set(S[0] + 18, 0.15, S[2] + 6.4); G.add(B2); for (const x of [-1.6, 1.6]) box(0.08, 2.4, 0.08, pole, x, 1.2, 0.6, B2); box(3.6, 0.08, 1.6, std("#9ab0c0", 0.3, 0.3), 0, 2.4, 0, B2);
        const back = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.8), glassM); back.position.set(0, 1.3, -0.6); B2.add(back); box(3.0, 0.06, 0.4, std("#3a3e44", 0.5, 0.6), 0, 0.5, -0.35, B2); }
      for (const [x, z] of [[-24, 5.6], [14.6, -6.2], [-21, -5.6], [26, 5.6]] as const) cyl(0.25, 0.22, 0.8, std("#2a5a3a", 0.6), S[0] + x, 0.55, S[2] + z, G, 14);
      { const C2 = new THREE.Group(); C2.position.set(S[0] + 13.5, 0.15, S[2] - 7.2); G.add(C2); box(1.6, 0.5, 0.9, std("#8a5a3a", 0.8), 0, 0.85, 0, C2);
        const fr = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), std("#ffffff", 0.6), 60), m4 = new THREE.Matrix4(); for (let i = 0; i < 60; i++) { m4.makeTranslation(-0.65 + 1.3 * hh(i, 1), 1.15 + 0.08 * hh(i, 2), -0.35 + 0.7 * hh(i, 3)); fr.setMatrixAt(i, m4); fr.setColorAt(i, new THREE.Color(["#f4a020", "#e8c020", "#c8282a", "#6aa83a"][i % 4])); } C2.add(fr);
        for (const sd of [-0.6, 0.6]) { const w = cyl(0.3, 0.3, 0.06, darkM, sd, 0.3, 0.48, C2, 16); w.rotation.x = Math.PI / 2; } const um = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.5, 12, 1, true), new THREE.MeshStandardMaterial({ color: "#e85a2a", side: THREE.DoubleSide })); um.position.set(0, 2.3, 0); C2.add(um); cyl(0.02, 0.02, 1.4, pole, 0, 1.6, 0, C2, 6); }
      for (const [x, z] of [[-18, 1.2], [16, -1.8], [1.8, 16], [-2.2, -20]] as const) { const mh = new THREE.Mesh(new THREE.CircleGeometry(0.35, 20), std("#3a3a3e", 0.5, 0.6)); mh.rotation.x = -Math.PI / 2; mh.position.set(S[0] + x, 0.008, S[2] + z); G.add(mh); }
      // parked cars along the far curbs (out of the action)
      const pc = ["#f2c81a", "#c8c8cc", "#2a3a5a", "#7a1a1a", "#f2c81a", "#e8e8e8", "#3a5a3a", "#f2c81a"];
      for (let i = 0; i < 8; i++) { const sd = i % 2 ? 1 : -1, z = sd * (18 + 6.5 * Math.floor(i / 2)), c = makeCar(pc[i] === "#f2c81a" ? "taxi" : i % 3 ? "sedan" : "hatch", pc[i]); c.G.position.set(S[0] + sd * 3.95, 0, S[2] + z); c.G.rotation.y = sd > 0 ? -Math.PI / 2 : Math.PI / 2; G.add(c.G); }
      // the cars that act
      const CARS: [CarName, CarKind, string][] = [["red", "sedan", "#b8201e"], ["taxi", "taxi", "#f2c81a"], ["honk", "hatch", "#2a7a5a"], ["blue", "sedan", "#2a4a8a"], ["grey", "sedan", "#9a9ea4"], ["bus", "bus", "#2a8a4a"],
        ["t1", "taxi", "#f2c81a"], ["t2", "sedan", "#e8e6e0"], ["t3", "taxi", "#f2c81a"], ["t4", "hatch", "#c85a2a"], ["polite", "taxi", "#f2c81a"]];
      for (const [n, k, c] of CARS) { const car = makeCar(k, c); car.G.visible = false; G.add(car.G); this.cars.set(n, car); }
    }

    // ================= the mayor's office =================
    { const G = this.sets.office, O = OFFICE;
      const R2 = new THREE.Group(); R2.position.set(O[0], 0, O[2]); G.add(R2);
      const wall = new THREE.MeshStandardMaterial({ map: rep(cvTex(512, 512, (g) => { g.fillStyle = "#e8dcc0"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(120,100,60,${0.04 * hh(i, 1)})`; g.fillRect(hh(i, 2) * 512, hh(i, 3) * 512, 3, 3); } g.fillStyle = "#7a5a3a"; g.fillRect(0, 420, 512, 92); g.fillStyle = "#5a3e28"; g.fillRect(0, 412, 512, 10); }), 4, 1), roughness: 0.9 });
      const floorT = cvTex(512, 512, (g) => { for (let i = 0; i < 16; i++) { const v = 0.85 + 0.25 * hh(i, 4); g.fillStyle = `rgb(${Math.round(150 * v)},${Math.round(96 * v)},${Math.round(56 * v)})`; g.fillRect(0, i * 32, 512, 32); g.fillStyle = "rgba(40,20,10,0.5)"; g.fillRect(0, i * 32, 512, 2); for (let k = 0; k < 3; k++) g.fillRect(hh(i * 3 + k, 5) * 512, i * 32, 2, 32); } });
      const w = 9, d = 9, h = 3.4, x0 = -w / 2, z0 = -2.4;
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: rep(floorT, 3, 3), roughness: 0.5 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, z0 + d / 2); fl.receiveShadow = true; R2.add(fl);
      const ce = new THREE.Mesh(new THREE.PlaneGeometry(w, d), std("#f2eee4", 0.95)); ce.rotation.x = Math.PI / 2; ce.position.set(0, h, z0 + d / 2); R2.add(ce);
      const wl = (len: number, x: number, z: number, ry: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, h), wall); m.position.set(x, h / 2, z); m.rotation.y = ry; m.receiveShadow = true; R2.add(m); };
      wl(w, 0, z0, 0); wl(d, x0, z0 + d / 2, Math.PI / 2); wl(d, -x0, z0 + d / 2, -Math.PI / 2); wl(w, 0, z0 + d, Math.PI);
      // the big desk, a chair, papers, a lamp; the Colombian flag; a window over the city; a bookcase; a portrait; plants; a rug
      { const wd = new THREE.MeshStandardMaterial({ color: "#5a3420", roughness: 0.45 }); box(2.2, 0.08, 0.95, wd, 0, 0.76, -1.2, R2); box(2.1, 0.68, 0.06, wd, 0, 0.38, -0.78, R2);
        for (const x of [-0.8, 0.8]) { box(0.55, 0.7, 0.85, wd, x, 0.36, -1.22, R2); for (const y of [0.2, 0.45]) box(0.3, 0.03, 0.02, std("#c8a040", 0.3, 0.8), x, y, -0.74, R2); } box(2.24, 0.02, 0.98, std("#2a4a2a", 0.6), 0, 0.81, -1.2, R2); } box(0.7, 1.3, 0.12, std("#3a2a24", 0.7), 0, 0.65, -2.3, R2);
      inst("lamp", { h: 0.45 }, 0.75, 0.82, -1.35, 0.3, R2); for (let i = 0; i < 5; i++) box(0.3, 0.01, 0.4, std("#f2f0ea", 0.9), -0.5 + 0.02 * i, 0.83 + 0.01 * i, -1.1, R2); inst("typewriter", { w: 0.36 }, -0.3, 0.82, -1.4, 0.2, R2);
      { const F = new THREE.Group(); F.position.set(-2.2, 0, -1.9); R2.add(F); cyl(0.025, 0.025, 2.5, std("#c8a040", 0.3, 0.8), 0, 1.25, 0, F, 8); const ft = cvTex(300, 200, (g) => { g.fillStyle = "#f4d02a"; g.fillRect(0, 0, 300, 100); g.fillStyle = "#1e3a8a"; g.fillRect(0, 100, 300, 50); g.fillStyle = "#c8202a"; g.fillRect(0, 150, 300, 50); });
        const fg = new THREE.PlaneGeometry(1.1, 0.75, 12, 1); const p2 = fg.attributes.position; for (let i = 0; i < p2.count; i++) p2.setZ(i, 0.06 * Math.sin(p2.getX(i) * 5)); fg.computeVertexNormals();
        const fm = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: ft, side: THREE.DoubleSide, roughness: 0.8 })); fm.position.set(0.57, 2.05, 0); F.add(fm); }
      const city = cvTex(512, 400, (g) => { const gr = g.createLinearGradient(0, 0, 0, 400); gr.addColorStop(0, "#9cc4e8"); gr.addColorStop(1, "#dce8f0"); g.fillStyle = gr; g.fillRect(0, 0, 512, 400); g.fillStyle = "#7c9a8c"; g.beginPath(); g.moveTo(0, 200); for (let x = 0; x <= 512; x += 32) g.lineTo(x, 140 + 50 * Math.sin(x * 0.02) + 20 * hh(x, 1)); g.lineTo(512, 400); g.lineTo(0, 400); g.fill();
        for (let i = 0; i < 22; i++) { const bw = 20 + 30 * hh(i, 2), bh = 60 + 160 * hh(i, 3), x = hh(i, 4) * 512; g.fillStyle = ["#9a4a32", "#c8c4bc", "#b8a890", "#8a5a42"][i % 4]; g.fillRect(x, 400 - bh, bw, bh); g.fillStyle = "rgba(40,50,60,0.5)"; for (let r = 0; r < bh / 14; r++) for (let c = 0; c < bw / 9; c++) g.fillRect(x + 2 + c * 9, 400 - bh + 4 + r * 14, 5, 7); } });
      const win = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.8), new THREE.MeshBasicMaterial({ map: city })); win.position.set(2.2, 1.75, z0 + 0.01); R2.add(win); for (const x of [0.9, 2.2, 3.5]) box(0.07, 1.9, 0.07, std("#f2f0ea", 0.5), x, 1.75, z0 + 0.04, R2); for (const y of [0.85, 2.65]) box(2.7, 0.08, 0.1, std("#f2f0ea", 0.5), 2.2, y, z0 + 0.04, R2);
      { const bs = new THREE.Group(); bs.position.set(x0 + 0.2, 0, 0.6); bs.rotation.y = Math.PI / 2; R2.add(bs); box(2.2, 2.4, 0.4, std("#5a3e28", 0.7), 0, 1.2, 0, bs); for (let r = 0; r < 5; r++) { box(2.1, 0.03, 0.36, std("#4a3020", 0.8), 0, 0.3 + r * 0.45, 0.02, bs); for (let k = 0; k < 14; k++) { const bw = 0.06 + 0.06 * hh(r * 14 + k, 1), bh = 0.24 + 0.14 * hh(r * 14 + k, 2); box(bw, bh, 0.25, std(["#8a2a2a", "#2a4a7a", "#3a6a3a", "#c8a040", "#5a3a6a", "#e8e0d0"][(r * 14 + k) % 6], 0.8), -0.95 + k * 0.14, 0.32 + r * 0.45 + bh / 2, 0.04, bs); } } }
      { const pf = box(0.9, 1.1, 0.05, std("#c8a040", 0.3, 0.7), -0.9, 2.2, z0 + 0.03, R2); void pf; const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.95), new THREE.MeshStandardMaterial({ map: cvTex(150, 190, (g) => { g.fillStyle = "#5a7a9a"; g.fillRect(0, 0, 150, 190); g.fillStyle = "#3a5a3a"; g.fillRect(0, 120, 150, 70); g.fillStyle = "#e8e0c8"; g.fillRect(30, 60, 90, 70); g.fillStyle = "#c8282a"; g.beginPath(); g.moveTo(25, 60); g.lineTo(75, 25); g.lineTo(125, 60); g.fill(); }) })); pic.position.set(-0.9, 2.2, z0 + 0.06); R2.add(pic); }
      for (const [x, z] of [[3.8, -1.8], [-3.8, 3.6]] as const) { cyl(0.22, 0.17, 0.45, std("#b8643a", 0.8), x, 0.22, z, R2, 16); const leaves: THREE.BufferGeometry[] = []; for (let k = 0; k < 16; k++) { const g = new THREE.SphereGeometry(0.22, 8, 6); g.scale(0.4, 1.7, 0.2); g.translate(0, 0.35, 0); g.rotateZ((hh(k, 5) - 0.5) * 1.4); g.rotateY(k * 2.4); g.translate(x, 0.5, z); leaves.push(g); } const lm = new THREE.Mesh(mergeGeometries(leaves), std("#3a7a3a", 0.8)); lm.castShadow = true; R2.add(lm); }
      const rug = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.0), new THREE.MeshStandardMaterial({ map: cvTex(256, 192, (g) => { g.fillStyle = "#7a2a2a"; g.fillRect(0, 0, 256, 192); g.strokeStyle = "#e8c070"; g.lineWidth = 8; g.strokeRect(12, 12, 232, 168); g.strokeStyle = "#2a3a6a"; g.lineWidth = 4; g.strokeRect(28, 28, 200, 136); }), roughness: 0.95 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.005, 1.0); R2.add(rug);
      const lb = new THREE.PointLight("#ffe0b0", 1.2, 6); lb.position.set(0.7, 1.4, -1.2); R2.add(lb);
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
    cam.fov = c.fov; cam.near = 0.05; cam.far = 900; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.layers.enable(NOINK);
    const focus = V(...c.look);
    for (const [k, g] of Object.entries(this.sets)) g.visible = k === set;
    const outdoor = set === "street", golden = s.light === "golden";
    scene.environment = hdr(outdoor ? "field" : "room"); scene.environmentIntensity = 0.8;
    scene.background = new THREE.Color("#202020"); scene.fog = null; scene.backgroundIntensity = 1;
    if (outdoor) { scene.background = hdr("sky"); scene.backgroundIntensity = golden ? 0.6 : 0.85; scene.backgroundRotation.set(0, 1.0, 0); scene.fog = new THREE.FogExp2(golden ? "#e8c8a8" : "#c8d4dc", 0.006); }
    const tgt = V(c.look[0], Math.max(0, Math.min(c.look[1], 2)), c.look[2]);
    this.key.position.copy(tgt).add(outdoor ? (golden ? V(-14, 6, 8) : V(8, 14, 9)) : V(-2, 5, 3)); this.key.target.position.copy(tgt);
    this.key.color.set(L.sunCol); this.key.intensity = outdoor ? 1.9 : 1.0; this.hemi.intensity = 0.3;
    const sc = this.key.shadow.camera, big = outdoor ? (id === 2 || id === 21 ? 30 : 12) : 5; sc.left = -big; sc.right = big; sc.top = big; sc.bottom = -big; sc.near = 0.5; sc.far = 80; sc.updateProjectionMatrix();
    this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.02;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);

    // ---- the cars drive / stop; wheels turn ----
    for (const [n, car] of this.cars) { const p = outdoor ? carPose(n, id, f) : null; car.G.visible = !!p; if (!p) continue;
      car.G.position.set(STREET[0] + p.x, 0, STREET[2] + p.z); car.G.rotation.y = p.yaw; for (const w of car.wheels) w.rotation.z = -p.wheel * (p.yaw === Math.PI ? -1 : 1); }
    // ---- the traffic lights ----
    { const st = lightState(id, f); for (const l of this.lamps) { l.red.color.setRGB(st === "red" ? 3.0 : 0.2, st === "red" ? 0.25 : 0.03, st === "red" ? 0.2 : 0.03); l.amber.color.setRGB(st === "amber" ? 3 : 0.2, st === "amber" ? 1.8 : 0.12, 0.02); l.green.color.setRGB(0.02, st === "green" ? 2.6 : 0.2, st === "green" ? 1.0 : 0.08); } }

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
    void t; void ZZ; void LANE_W; void LANE_E;
    return focus;
  }
}
