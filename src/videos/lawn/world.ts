// The lawn-chair world as one three.js scene: every set far from the others, dressed with Sketchfab models
// (assets.ts) under real PBR light (HDRI ambient + reflections, one sun that casts soft shadows, a cool fill).
// The flat cast (cast.ts) is placed on top every frame. The balloon chair (the motif) is one rig moved per shot.
import * as THREE from "three";
import { V } from "./build";
import { LIGHTS } from "./lights";
import { CHAR } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { CKS, baseCam, YARD, STREET, OFFICE, TOWER, COCK, SKY, CITY, LIVING, JEEP, TABLE, SEAT, WIRE_Y, WIRE_Z, wf, shotById, FPS, camAt, rigAt, chairOnly,
  POP_DEMO, POP1, POP2, SNAP, SNAG, BLACK, GUN_DROP, smooth, clamp01, balloonLayout, BAL_N } from "./story";
import { inst, hdr, ModelName, HdrName } from "./assets";
import { buildAirport, suburbTex } from "./airport";

export const NEED_MODELS: ModelName[] = ["chair", "jet", "cockpit", "bungalow", "house", "jeep", "poles", "jug", "cb", "gun", "police", "camera",
  "sandwich", "tank", "mug", "city", "crt", "hose", "gtable", "fences", "radar", "table", "typewriter", "dryGrass", "grassClump",
  "mailbox"];
export const NEED_HDRS: HdrName[] = ["day", "sunset", "warehouse"];

/** equirect sky for "three miles up": blue overhead, a pale haze at the horizon, a white cloud sea below it */
const skyBg = () => { const t = cvTex(1024, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#3f78c8"); gr.addColorStop(0.32, "#7eaae0"); gr.addColorStop(0.47, "#cfdff0"); gr.addColorStop(0.5, "#eef3f8");
  gr.addColorStop(0.53, "#f4f7fb"); gr.addColorStop(0.7, "#e6edf5"); gr.addColorStop(1, "#dfe7f0"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 500; i++) { const x = Math.random() * 1024, y = 262 + Math.pow(Math.random(), 1.6) * 250, r = (4 + 30 * Math.random()) * (0.3 + (y - 256) / 256);
    const c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, Math.random() < 0.6 ? "rgba(255,255,255,0.7)" : "rgba(190,204,224,0.35)"); c.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r * 2.2, r, 0, 0, 7); g.fill(); }
}); t.mapping = THREE.EquirectangularReflectionMapping; return t; };
let SKYBG: THREE.Texture | null = null;
/** a clear LA sky with a warm smoggy haze at the horizon (for the shots over the city: the ground plane fills the bottom) */
const hazeBg = () => { const t = cvTex(1024, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#3c74c4"); gr.addColorStop(0.3, "#6f9fd8"); gr.addColorStop(0.45, "#b9cbdc"); gr.addColorStop(0.5, "#d6d2c4"); gr.addColorStop(1, "#bdb6a2");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512); }); t.mapping = THREE.EquirectangularReflectionMapping; return t; };
let HAZEBG: THREE.Texture | null = null;
const sm = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const cvTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const rep = (t: THREE.Texture, x: number, y: number) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
/** speckled ground textures */
const speckle = (base: string, dark: string, light: string, n = 3000, size = 512, r = 3) => cvTex(size, size, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  for (let i = 0; i < n; i++) { const v = hh(i, 3); g.fillStyle = v < 0.5 ? dark : light; g.beginPath(); g.arc(hh(i, 1) * size, hh(i, 2) * size, 0.6 + r * hh(i, 4), 0, 7); g.fill(); }
});
const grassTex = () => cvTex(512, 512, (g) => {
  g.fillStyle = "#5f8a3a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { const x = hh(i, 1) * 512, y = hh(i, 2) * 512, v = hh(i, 3);
    g.strokeStyle = v < 0.33 ? "rgba(52,88,30,0.7)" : v < 0.66 ? "rgba(120,160,70,0.55)" : "rgba(150,170,80,0.35)"; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3 * (hh(i, 4) - 0.5), y - 4 - 6 * hh(i, 5)); g.stroke(); }
});
const roadTex = () => cvTex(512, 256, (g) => {
  g.fillStyle = "#4a4a4c"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 2500; i++) { g.fillStyle = hh(i, 3) < 0.5 ? "rgba(25,25,28,0.35)" : "rgba(120,120,124,0.25)"; g.fillRect(hh(i, 1) * 512, hh(i, 2) * 256, 2, 2); }
  g.fillStyle = "#d9b23a"; g.fillRect(0, 122, 512, 5); g.fillRect(0, 131, 512, 5);
});
const woodFloorTex = () => cvTex(512, 512, (g) => {
  for (let r = 0; r < 8; r++) { g.fillStyle = ["#7a5236", "#835a3c", "#6e4a30", "#8a6142"][r % 4]; g.fillRect(0, r * 64, 512, 64);
    g.fillStyle = "rgba(40,22,12,0.5)"; g.fillRect(0, r * 64, 512, 2); g.fillRect(((r * 197) % 400) + 40, r * 64, 2, 64);
    for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(50,28,14,0.15)"; g.fillRect(hh(r * 40 + i, 1) * 512, r * 64 + hh(r * 40 + i, 2) * 64, 30 + 60 * hh(i, 3), 1); } }
});
const wallTex = (base: string) => cvTex(256, 256, (g) => { g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) { g.fillStyle = hh(i, 3) < 0.5 ? "rgba(0,0,0,0.035)" : "rgba(255,255,255,0.04)"; g.fillRect(hh(i, 1) * 256, hh(i, 2) * 256, 2, 2); } });
/** the Snellen chart: a big E and shrinking rows */
const chartTex = () => cvTex(512, 760, (g) => {
  g.fillStyle = "#f6f2e6"; g.fillRect(0, 0, 512, 760); g.fillStyle = "#151515"; g.textAlign = "center"; g.textBaseline = "middle";
  const rows = [["E", 200], ["F P", 104], ["T O Z", 72], ["L P E D", 52], ["P E C F D", 40], ["E D F C Z P", 30], ["F E L O P Z D", 22], ["D E F P O T E C", 16]] as const;
  let y = 130; rows.forEach(([t, s], i) => { g.font = `700 ${s}px Arial`; g.fillText(t, 256, y); y += s * 0.82 + 26 + (i === 0 ? 20 : 0); });
  g.strokeStyle = "#b02020"; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 560); g.lineTo(472, 560); g.stroke();
});
/** the application / the citation on the desk */
const formTex = (title: string, lines: string[]) => cvTex(680, 880, (g) => {
  g.fillStyle = "#f3eedf"; g.fillRect(0, 0, 680, 880); g.fillStyle = "#24304a"; g.textAlign = "center";
  g.font = "900 40px Arial"; g.fillText(title, 340, 80); g.fillRect(40, 104, 600, 5);
  g.textAlign = "left"; g.font = "600 28px Arial"; g.fillStyle = "#2a2520";
  lines.forEach((t, i) => { g.fillText(t, 50, 180 + i * 62); g.fillRect(50, 192 + i * 62, 580, 2); });
  g.fillRect(50, 760, 260, 2); g.font = "500 22px Arial"; g.fillText("SIGNATURE", 50, 790);
});
const markTex = (lines: string[]) => cvTex(640, 260, (g) => {
  const col = "rgba(200,24,22,0.92)"; g.strokeStyle = col; g.lineWidth = 16; g.strokeRect(14, 14, 612, 232); g.fillStyle = col; g.textAlign = "center";
  if (lines.length === 1) { g.font = "900 128px Arial"; g.fillText(lines[0], 320, 178); }
  else { g.font = "900 104px Arial"; g.fillText(lines[0], 320, 118); g.font = "900 88px Arial"; g.fillText(lines[1], 320, 222); }
});
const posterTex = (top: string, big: string, bg: string) => cvTex(600, 820, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 600, 820); g.strokeStyle = "#f2ead6"; g.lineWidth = 12; g.strokeRect(20, 20, 560, 780);
  g.fillStyle = "#f2ead6"; g.textAlign = "center"; g.font = "800 46px Arial"; g.fillText(top, 300, 110);
  // a little jet climbing over stripes
  g.fillStyle = "#c93a2e"; for (let i = 0; i < 4; i++) g.fillRect(70, 470 + i * 46, 460, 22);
  g.save(); g.translate(300, 300); g.rotate(-0.35); g.fillStyle = "#f2ead6"; g.beginPath(); g.ellipse(0, 0, 150, 22, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(-20, 0); g.lineTo(-80, -110); g.lineTo(-40, -110); g.lineTo(40, 0); g.fill(); g.beginPath(); g.moveTo(-20, 0); g.lineTo(-80, 110); g.lineTo(-40, 110); g.lineTo(40, 0); g.fill();
  g.beginPath(); g.moveTo(-120, 0); g.lineTo(-150, -55); g.lineTo(-128, -55); g.lineTo(-95, 0); g.fill(); g.restore();
  g.font = "900 92px Arial"; g.fillText(big, 300, 760);
});
const plaqueTex = () => cvTex(900, 260, (g) => {
  g.fillStyle = "#1f2b45"; g.fillRect(0, 0, 900, 260); g.strokeStyle = "#c9a85a"; g.lineWidth = 10; g.strokeRect(12, 12, 876, 236);
  g.fillStyle = "#e9d9a8"; g.textAlign = "center"; g.font = "800 56px Georgia, serif"; g.fillText("FEDERAL AVIATION", 450, 112); g.fillText("ADMINISTRATION", 450, 190);
});
/** soft cloud puff for sprites (white, feathered) */
const cloudTex = (seed: number) => cvTex(512, 320, (g) => {
  for (let i = 0; i < 26; i++) { const x = 80 + 352 * hh(seed * 50 + i, 1), y = 150 + 90 * (hh(seed * 50 + i, 2) - 0.3) - 40 * Math.sin((x / 512) * Math.PI), r = 50 + 60 * hh(seed * 50 + i, 3);
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.6, "rgba(250,250,255,0.55)"); gr.addColorStop(1, "rgba(240,244,255,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
});
/** the TV picture: a cartoon test of colour bars and a game show glow */
const tvTex = () => cvTex(256, 192, (g) => {
  const c = ["#e8e8e8", "#e8e030", "#30d8e0", "#30d040", "#d830d0", "#d83030", "#3030d8"]; c.forEach((k, i) => { g.fillStyle = k; g.fillRect(i * 256 / 7, 0, 256 / 7 + 1, 140); });
  g.fillStyle = "#1a1a2a"; g.fillRect(0, 140, 256, 52); g.fillStyle = "#f2f2f2"; g.font = "700 26px Arial"; g.fillText("CH 7", 20, 176);
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private key: THREE.DirectionalLight; private fill: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private lamp: THREE.PointLight; private tvLight: THREE.PointLight; private copLight: THREE.PointLight;
  // the rig
  private rig = new THREE.Group(); private tilt = new THREE.Group(); private chair!: THREE.Object3D; private balloons: THREE.Mesh[] = []; private strings!: THREE.LineSegments;
  private bal = balloonLayout(); private jugs: THREE.Object3D[] = []; private cb!: THREE.Object3D; private cam35!: THREE.Object3D;
  private rope!: THREE.Mesh; private ropeEnd!: THREE.Mesh; private gun!: THREE.Object3D; private jeep!: THREE.Object3D; private jeepPivot = new THREE.Group();
  private sandwiches: THREE.Object3D[] = []; private stampG!: THREE.Group; private marks: THREE.Mesh[] = []; private posters: THREE.Mesh[] = [];
  private radar!: { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; key: string }; private mug!: THREE.Object3D; private mug2!: THREE.Object3D; private pmug!: THREE.Group;
  private jet!: THREE.Object3D; private windows: { m: THREE.MeshBasicMaterial; off: number }[] = []; private lamps: { m: THREE.MeshBasicMaterial; off: number }[] = [];
  private tv!: THREE.MeshBasicMaterial; private tvPic!: THREE.Texture; private copBar: THREE.MeshBasicMaterial[] = []; private clouds: THREE.Sprite[] = []; private wires: THREE.Mesh[] = [];
  private ckParts: { m: THREE.Mesh; c: THREE.Vector3; r: number }[] = [];
  private ckWall!: THREE.Group;
  private tableTop = 0.72;
  private pops = new Map<number, number>();
  private shreds: { m: THREE.Mesh; d: THREE.Vector3; s: THREE.Vector3 }[] = [];
  private puff!: THREE.Sprite;
  /** the balloon nearest the middle of the shot when it pops (decided from the un-shaken camera: stable) */
  private popIndex(id: number, P: number, skip: number[]) {
    if (this.pops.has(id)) return this.pops.get(id)!;
    const c = baseCam(id, P), r = rigAt(id, P), cp = V(...c.pos), dir = V(...c.look).sub(cp).normalize(), yaw = Math.atan2(c.pos[0] - r.p[0], c.pos[2] - r.p[2]);
    let best = -1, ba = 9;
    this.bal.forEach((b, i) => { if (skip.includes(i)) return; const w = V(b.p.x, b.p.y, b.p.z).applyAxisAngle(V(0, 1, 0), yaw).add(V(...r.p));
      const a = w.sub(cp).normalize().angleTo(dir); if (a < ba) { ba = a; best = i; } });
    this.pops.set(id, best); return best;
  }
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    const mat = (o: THREE.Object3D, f: (m: THREE.MeshStandardMaterial, me: THREE.Mesh) => void) => o.traverse((q) => { const me = q as THREE.Mesh; if (!me.isMesh) return;
      const ms = Array.isArray(me.material) ? me.material : [me.material]; me.material = ms.length === 1 ? (ms[0] as THREE.MeshStandardMaterial).clone() : ms.map((x) => (x as THREE.MeshStandardMaterial).clone());
      (Array.isArray(me.material) ? me.material : [me.material]).forEach((x) => f(x as THREE.MeshStandardMaterial, me)); });
    const plane = (w: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent = R) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; parent.add(p); return p; };
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = R) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; parent.add(b); return b; };
    const grassy = (o: THREE.Object3D) => mat(o, (m) => { const hsl = { h: 0, s: 0, l: 0 }; m.color.getHSL(hsl); if (hsl.l > 0.75) { m.color.set(m.map ? "#7c8364" : "#6f7656"); m.roughness = 1; } });
    const std = (c: string, r = 0.8, mt = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt });

    // ======== the back yard ========
    { const [x0, , z0] = YARD;
      plane(160, 160, new THREE.MeshStandardMaterial({ map: rep(grassTex(), 60, 60), roughness: 0.95 }), x0, 0, z0);
      const house = inst("house", { s: 1 }, x0 + 1, 0, z0 - 15, Math.PI, R); void house;          // its back to the yard
      // the wooden fence round the yard (1 m rail panels), neighbours' roofs beyond
      for (let i = -5; i <= 5; i++) inst("fences", { s: 1, keep: /^[1-5]_Baked$/ }, x0 + i * 2.1, 0, z0 + 10, 0, R);
      for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) inst("fences", { s: 1, keep: /^[1-5]_Baked$/ }, x0 + sd * 11.6, 0, z0 + 9 - i * 2.1, Math.PI / 2, R);
      inst("bungalow", { w: 15 }, x0 - 6, 0, z0 + 26, Math.PI, R); inst("bungalow", { w: 15 }, x0 + 14, 0, z0 + 27, Math.PI, R);
      // the jeep (the rope's anchor) on a pivot at its front axle, so its tail can lift
      this.jeepPivot.position.set(JEEP[0] + 1.3, 0, JEEP[2]); R.add(this.jeepPivot);
      this.jeep = inst("jeep", { l: 4.0 }, -1.3, 0, 0, 0, this.jeepPivot);
      { const tire = std("#1c1c1e", 0.85), hub = std("#c9ccd0", 0.35, 0.8);
        for (const [wx, wz] of [[-1.3 + 1.32, 0.78], [-1.3 + 1.32, -0.78], [-1.3 - 1.25, 0.78], [-1.3 - 1.25, -0.78]] as const) {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.26, 28), tire); w.rotation.x = Math.PI / 2; w.position.set(wx, 0.37, wz); w.castShadow = true; w.receiveShadow = true; this.jeepPivot.add(w);
          const h = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.27, 20), hub); h.rotation.x = Math.PI / 2; h.position.set(wx, 0.37, wz); this.jeepPivot.add(h); } }
      for (let i = 0; i < 3; i++) inst("tank", { h: 1.45 }, x0 - 2.6 - 0.42 * i, 0, z0 - 2.6 + 0.12 * i, i, R);
      const gt = inst("gtable", { h: 0.95 }, TABLE[0], 0, TABLE[2], 0.3, R); gt.updateMatrixWorld(true);
      const hit = new THREE.Raycaster(V(TABLE[0], 3, TABLE[2]), V(0, -1, 0)).intersectObject(gt, true)[0]; this.tableTop = hit ? hit.point.y : 0.72;
      inst("hose", { h: 0.7 }, x0 - 4.5, 0.25, z0 - 6.9, 0, R);
      for (const [x, z, k] of [[-9, 8.4, 1], [-6, 9.2, 0.8], [7, 8.8, 1.1], [9.8, 5, 0.9], [-10, 2, 1]] as const) inst("dryGrass", { h: 0.7 * k }, x0 + x, 0, z0 + z, x, R);
      for (let i = 0; i < 26; i++) { const gx = -9 + 18 * hh(i, 3), gz = -5 + 13 * hh(i, 4); if (Math.hypot(gx, gz) < 3.2 || Math.hypot(gx + 3.2, gz - 1.6) < 1.5) continue; inst("grassClump", { h: 0.1 + 0.06 * hh(i, 2) }, x0 + gx, 0, z0 + gz, i, R); }
      // a rope across the lawn from the jeep (shown in the tie-down shots)
      const rm = std("#8a7656", 0.95);
      this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 6), rm); this.rope.castShadow = true; R.add(this.rope);
      this.ropeEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 6), rm); this.ropeEnd.castShadow = true; R.add(this.ropeEnd);
      // the sandwich stack on the garden table
      // a plate on the glass top, two sandwiches side by side on it (the table top is found by a ray, not guessed)
      { const tt = this.tableTop; const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.018, 40), new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.35 }));
        plate.position.set(TABLE[0], tt + 0.009, TABLE[2]); plate.castShadow = true; plate.receiveShadow = true; R.add(plate);
        for (let i = 0; i < 2; i++) { const sw = inst("sandwich", { w: 0.14, keep: /^Sandwhich_/ }, TABLE[0] - 0.075 + 0.15 * i, tt + 0.018, TABLE[2] + 0.02 * (i ? -1 : 1), 0.4 + i * 1.9, R); sw.scale.y *= 0.32; this.sandwiches.push(sw); } } // a normal sandwich height, not a club tower
    }

    // ======== the balloon chair (the rig) ========
    { R.add(this.rig); this.rig.add(this.tilt); this.tilt.rotation.order = "YXZ";
      this.chair = inst("chair", { h: 0.95 }, 0, 0, 0, 0, this.tilt);
      const pts: number[] = [], top = new THREE.Vector3(0, 1.0, -0.15);
      this.bal.forEach((b) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(b.r, 28, 20), new THREE.MeshStandardMaterial({ color: b.c, roughness: 0.42, metalness: 0 }));
        m.scale.y = 1.08; m.position.copy(b.p); m.castShadow = true; m.receiveShadow = true; this.tilt.add(m); this.balloons.push(m);
        pts.push(top.x, top.y, top.z, b.p.x, b.p.y - b.r * 1.05, b.p.z);
      });
      const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
      this.strings = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: "#6a6258", transparent: true, opacity: 0.85 })); this.tilt.add(this.strings);
      // jugs of water hung round the seat, the CB radio on the right arm, the camera on the left arm
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.4; this.jugs.push(inst("jug", { h: 0.3 }, 0.48 * Math.cos(a), 0.02 + (i % 2) * 0.0, 0.42 * Math.sin(a), a, this.tilt)); }
      this.jugs.forEach((j) => mat(j, (m) => { if (m.map) { m.map = null; m.color.set("#e9f1f4"); m.transparent = true; m.opacity = 0.92; m.roughness = 0.25; } })); // plain jugs: no brand label
      this.cb = inst("cb", { w: 0.22 }, 0.36, 0.62, 0.05, -Math.PI / 2, this.tilt);
      this.cam35 = inst("camera", { h: 0.12 }, -0.37, 0.56, 0.12, 0.4, this.tilt);
      this.gun = inst("gun", { l: 0.95 }, 0, -300, 0, 0, R);
      // a burst balloon: tan latex shreds that fly out and tumble, and a soft puff of talc
      const lat = new THREE.MeshStandardMaterial({ color: "#e2cfa8", roughness: 0.5, side: THREE.DoubleSide });
      for (let i = 0; i < 16; i++) { const g = new THREE.PlaneGeometry(0.22 + 0.18 * hh(i, 1), 0.1 + 0.1 * hh(i, 2), 3, 1); const pa = g.getAttribute("position") as THREE.BufferAttribute;
        for (let j = 0; j < pa.count; j++) pa.setZ(j, 0.05 * Math.sin(pa.getX(j) * 12 + i)); g.computeVertexNormals();
        const m = new THREE.Mesh(g, lat); m.visible = false; m.castShadow = true; R.add(m);
        const th = hh(i, 3) * Math.PI * 2, ph = Math.acos(2 * hh(i, 4) - 1);
        this.shreds.push({ m, d: V(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)), s: V(hh(i, 5) - 0.5, hh(i, 6) - 0.5, hh(i, 7) - 0.5).multiplyScalar(0.9) }); }
      this.puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: cvTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(250,246,238,0.85)"); gr.addColorStop(0.6, "rgba(240,234,222,0.35)"); gr.addColorStop(1, "rgba(240,234,222,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }), depthWrite: false }));
      this.puff.visible = false; R.add(this.puff);
    }

    // ======== the flight deck, three miles up (no ground: sky and a cloud sea below) ========
    // the captain's side wall + side window (the model has none that reads from inside): a padded wall, a thick dark
    // window frame with rounded corners, a sill and the overhead edge -> unmistakably "inside a jet, looking out"
    { const g = new THREE.Group(), x = COCK[0] - 1.0, zc = SEAT[2] + 0.95, yc = 1.5;
      const rr = (sh: THREE.Shape | THREE.Path, w: number, h: number, r: number) => { sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); sh.lineTo(w / 2, h / 2 - r); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); sh.lineTo(-w / 2 + r, h / 2); sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); sh.lineTo(-w / 2, -h / 2 + r); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); };
      const panel = (W: number, H: number, w: number, h: number, r: number, col: string, depth: number) => { const sh = new THREE.Shape(); sh.moveTo(-W / 2, -H / 2); sh.lineTo(W / 2, -H / 2); sh.lineTo(W / 2, H / 2); sh.lineTo(-W / 2, H / 2); sh.lineTo(-W / 2, -H / 2);
        const hole = new THREE.Path(); rr(hole, w, h, r); sh.holes.push(hole);
        return new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 16 }), new THREE.MeshStandardMaterial({ color: col, roughness: 0.85, side: THREE.DoubleSide })); };
      const wall = panel(3.8, 2.6, 1.7, 1.1, 0.3, "#e8eaee", 0.06); g.add(wall);
      const frame = panel(1.9, 1.3, 1.7, 1.1, 0.3, "#33373d", 0.14); frame.position.z = -0.04; g.add(frame);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.07, 0.22), new THREE.MeshStandardMaterial({ color: "#2b2e33", roughness: 0.7 })); sill.position.set(0, -0.66, 0.1); g.add(sill);
      const top = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.35, 0.9), new THREE.MeshStandardMaterial({ color: "#b8bcc2", roughness: 0.9 })); top.position.set(0, 1.25, 0.4); g.add(top);
      // the shape is drawn in the YZ plane facing +x (into the cockpit)
      g.rotation.y = Math.PI / 2; g.position.set(x, yc, zc); g.visible = false; this.ckWall = g; R.add(g); }
    { const ck = inst("cockpit", { s: CKS, drop: /^Cube\.?210/ }, COCK[0], 0, COCK[2], 0, R); ck.updateMatrixWorld(true);
      ck.traverse((o) => { const me = o as THREE.Mesh; if (!me.isMesh) return; (Array.isArray(me.material) ? me.material : [me.material]).forEach((m) => { (m as THREE.Material).side = THREE.DoubleSide; }); /* the hull is single-sided: from inside the walls vanished */ const b = new THREE.Box3().setFromObject(me); this.ckParts.push({ m: me, c: b.getCenter(new THREE.Vector3()), r: b.getSize(new THREE.Vector3()).length() / 2 }); });
      const ct = [0, 1, 2, 3].map(cloudTex);
      for (let i = 0; i < 70; i++) { // the cloud deck under the jet + a few towers at altitude that stream past
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct[i % 4], fog: false, depthWrite: false, color: "#ffffff" }));
        const deck = i < 54, x = COCK[0] - 420 + 840 * hh(i, 1), z = (i % 2 ? COCK[2] : SKY[2]) - 300 + 520 * hh(i, 2);
        s.position.set(x, deck ? -70 - 30 * hh(i, 3) : -25 + 45 * hh(i, 3), z); const w = deck ? 160 + 120 * hh(i, 4) : 40 + 30 * hh(i, 4); s.scale.set(w, w * 0.55, 1);
        s.renderOrder = -1; R.add(s); this.clouds.push(s); }
      this.jet = inst("jet", { l: 40 }, SKY[0], 0, SKY[2], 0, R);
      // the cloud sea: one vast soft deck under the jet (hides the HDRI's ground)
      const sea = cvTex(1024, 1024, (g) => { g.fillStyle = "#f4f7fb"; g.fillRect(0, 0, 1024, 1024);
        for (let i = 0; i < 260; i++) { const x = hh(i, 1) * 1024, y = hh(i, 2) * 1024, r = 70 + 170 * hh(i, 3), v = hh(i, 4);
          for (const [ox, oy] of [[0, 0], [1024, 0], [-1024, 0], [0, 1024], [0, -1024]]) { const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
            gr.addColorStop(0, v < 0.6 ? "rgba(255,255,255,0.9)" : "rgba(196,208,228,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x + ox, y + oy, r, 0, 7); g.fill(); } } });
      const seaM = new THREE.MeshStandardMaterial({ map: rep(sea, 4, 4), roughness: 1, emissive: new THREE.Color("#ffffff"), emissiveMap: sea, emissiveIntensity: 0.6 }); (seaM.emissiveMap as THREE.Texture).repeat.set(4, 4);
      const deck = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), seaM); deck.rotation.x = -Math.PI / 2; deck.position.set(COCK[0], -85, COCK[2] - 300); R.add(deck);
    }

    // ======== the recruiting office / the government office ========
    { const [x0, , z0] = OFFICE;
      plane(7, 7, new THREE.MeshStandardMaterial({ map: rep(woodFloorTex(), 3, 3), roughness: 0.6 }), x0, 0, z0);
      const wm = new THREE.MeshStandardMaterial({ map: rep(wallTex("#a9b8a8"), 3, 2), roughness: 0.9 });
      box(7, 3.2, 0.1, wm, x0, 1.6, z0 - 3); box(0.1, 3.2, 7, wm, x0 - 3.2, 1.6, z0); box(0.1, 3.2, 7, wm, x0 + 3.2, 1.6, z0);
      box(7, 0.1, 7, std("#e8e4da", 0.9), x0, 3.2, z0); box(7, 0.18, 0.06, std("#6a5a48", 0.6), x0, 0.09, z0 - 2.94);
      inst("table", { h: 0.78 }, x0, 0, z0 - 1.25, Math.PI / 2, R);
      inst("typewriter", { w: 0.42 }, x0 - 0.55, 0.78, z0 - 1.3, 0.25, R);
      this.mug2 = inst("mug", { h: 0.1 }, x0 + 0.62, 0.78, z0 - 1.05, 0, R);
      // the form on the desk + its two stamps (REJECTED / FINED)
      const formA = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.44), new THREE.MeshStandardMaterial({ map: formTex("U.S. AIR FORCE", ["PILOT TRAINING APPLICATION", "NAME: WALTERS, LAWRENCE", "VISION: ............", "WANTS TO: FLY"]), roughness: 0.85 }));
      const formB = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.44), new THREE.MeshStandardMaterial({ map: formTex("CIVIL PENALTY", ["NAME: WALTERS, LAWRENCE", "AIRCRAFT: LAWN CHAIR", "VIOLATION: CONTROLLED", "AIRSPACE (LAX)"]), roughness: 0.85 }));
      for (const fm of [formA, formB]) { fm.rotation.set(-Math.PI / 2, 0, 0.08); fm.position.set(x0, 0.783, z0 - 1.15); fm.receiveShadow = true; R.add(fm); this.posters.push(fm); }
      this.marks = [markTex(["REJECTED"]), markTex(["FINED", "$1,500"])].map((t) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.122), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
        m.rotation.set(-Math.PI / 2, 0, 0.18); m.position.set(x0 + 0.01, 0.786, z0 - 1.12); R.add(m); return m; });
      // the rubber stamp
      this.stampG = new THREE.Group(); R.add(this.stampG);
      { const wood = std("#7a4a26", 0.45), rub = std("#a01814", 0.9);
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.13), wood); base.position.y = 0.04; base.castShadow = true;
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.295, 0.014, 0.125), rub); pad.position.y = 0.007;
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.14, 16), wood); neck.position.y = 0.14; neck.castShadow = true;
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 14), wood); knob.position.y = 0.23; knob.scale.y = 0.85; knob.castShadow = true;
        this.stampG.add(base, pad, neck, knob); this.stampG.rotation.y = 0.18; }
      // the walls: PILOTS WANTED poster + eye chart (recruiting), the FAA plaque (fines)
      const pw = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.02), new THREE.MeshStandardMaterial({ map: posterTex("U.S. AIR FORCE", "PILOTS WANTED", "#25406e"), roughness: 0.7 }));
      pw.position.set(x0 - 0.9, 1.75, z0 - 2.93); R.add(pw); this.posters.push(pw);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.43), new THREE.MeshStandardMaterial({ map: plaqueTex(), roughness: 0.5, metalness: 0.2 }));
      pl.position.set(x0 - 0.2, 2.15, z0 - 2.93); R.add(pl); this.posters.push(pl);
      const ch = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.74), new THREE.MeshStandardMaterial({ map: chartTex(), roughness: 0.8 }));
      ch.position.set(x0 - 0.55, 1.55, z0 + 1.05); ch.rotation.y = Math.PI + 0.55; R.add(ch); this.posters.push(ch);
      const ch2 = ch.clone(); ch2.position.set(x0 + 1.4, 1.6, z0 - 2.93); ch2.rotation.y = 0; R.add(ch2); this.posters.push(ch2);
      // a window with blinds on the right wall (bright daylight)
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.3), new THREE.MeshBasicMaterial({ map: cvTex(256, 208, (g) => { g.fillStyle = "#dfeefa"; g.fillRect(0, 0, 256, 208); g.fillStyle = "rgba(150,140,120,0.85)"; for (let i = 0; i < 14; i++) g.fillRect(0, i * 15, 256, 8); }) }));
      win.position.set(x0 + 3.14, 1.7, z0 - 0.6); win.rotation.y = -Math.PI / 2; R.add(win);
    }

    // ======== the control tower cab (its floor at y 0, the airfield 40 m below) ========
    { const [x0, , z0] = TOWER;
      const fl = new THREE.Mesh(new THREE.CircleGeometry(4.2, 8), std("#3a3f46", 0.7)); fl.rotation.x = -Math.PI / 2; fl.rotation.z = Math.PI / 8; fl.position.set(x0, 0, z0); fl.receiveShadow = true; R.add(fl);
      const ce = new THREE.Mesh(new THREE.CircleGeometry(4.6, 8), std("#d8d8d4", 0.9)); ce.rotation.x = Math.PI / 2; ce.rotation.z = Math.PI / 8; ce.position.set(x0, 3.1, z0); R.add(ce);
      const frame = std("#2a2d33", 0.5, 0.4), panel = std("#56606a", 0.7);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = 4.05;
        const mul = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.3, 0.12), frame); mul.position.set(x0 + r * Math.cos(a), 2.05, z0 + r * Math.sin(a)); mul.rotation.set(0, -a, 0); mul.rotateOnAxis(V(1, 0, 0), 0); R.add(mul);
        const b = (i + 0.5) / 8 * Math.PI * 2, w = 2 * r * Math.sin(Math.PI / 8);
        const low = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, 0.12), panel); low.position.set(x0 + 0.97 * r * Math.cos(b), 0.45, z0 + 0.97 * r * Math.sin(b)); low.rotation.y = -b + Math.PI / 2; low.receiveShadow = true; R.add(low);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.5), frame); sill.position.set(x0 + 0.92 * r * Math.cos(b), 0.92, z0 + 0.92 * r * Math.sin(b)); sill.rotation.y = -b + Math.PI / 2; R.add(sill); }
      // the console arc with the radar scope (live canvas), the coffee mug
      const cons = box(2.6, 0.82, 0.75, std("#6b7a72", 0.6, 0.1), x0 - 0.2, 0.41, z0 - 1.75);
      const top = box(2.6, 0.06, 0.62, std("#3a4440", 0.5), x0 - 0.2, 0.86, z0 - 1.62); top.rotation.x = 0.32; void cons;
      const cv = document.createElement("canvas"); cv.width = cv.height = 512; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const scope = new THREE.Mesh(new THREE.CircleGeometry(0.27, 48), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scope.position.set(x0 - 0.55, 0.905, z0 - 1.6); scope.rotation.x = -Math.PI / 2 + 0.32; R.add(scope);
      const bez = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 10, 48), std("#1c1f22", 0.4, 0.5)); bez.position.copy(scope.position); bez.rotation.copy(scope.rotation); R.add(bez);
      this.radar = { cv, tex, key: "" };
      inst("radar", { l: 1.3 }, x0 + 1.9, 0, z0 - 1.3, -0.9, R);
      this.mug = inst("mug", { h: 0.1 }, x0 + 0.55, 0.9, z0 - 1.55, 0, R);
      { const g = new THREE.Group(); const m = inst("mug", { h: 0.11 }, 0, -0.055, 0, 0, g); m.position.y -= 0.0; this.pmug = g; g.visible = false; R.add(g); } // the pilot's mug (hook)
      for (let i = 0; i < 6; i++) box(0.05, 0.03, 0.05, new THREE.MeshBasicMaterial({ color: ["#ff4a3a", "#4aff6a", "#ffd24a"][i % 3] }), x0 + 0.1 + 0.12 * i, 0.9, z0 - 1.5 - 0.02 * i);
      // the airfield below
      const tar = plane(1400, 1400, new THREE.MeshStandardMaterial({ map: rep(speckle("#8a8f6a", "rgba(60,70,40,0.4)", "rgba(160,160,120,0.3)"), 90, 90), roughness: 1 }), x0, -40, z0);
      void tar; buildAirport(R, x0 - 60, -39.3, z0 - 640, 0.15);
    }

    // ======== the street with the power lines ========
    { const [x0, , z0] = STREET;
      plane(300, 300, new THREE.MeshStandardMaterial({ map: rep(grassTex(), 110, 110), roughness: 0.95 }), x0, 0, z0);
      plane(300, 8, new THREE.MeshStandardMaterial({ map: rep(roadTex(), 40, 1), roughness: 0.85 }), x0, 0.01, z0);
      const walkM = new THREE.MeshStandardMaterial({ map: rep(speckle("#b9b4aa", "rgba(90,90,90,0.25)", "rgba(230,230,230,0.3)", 1500, 256, 2), 80, 1), roughness: 0.9 });
      plane(300, 1.8, walkM, x0, 0.02, z0 - 5.0); plane(300, 1.8, walkM, x0, 0.02, z0 + 5.0);
      // houses both sides
      const glow = (x: number, y: number, z: number, w: number, h: number, ry: number, off: number) => {
        const m = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffcf7a").multiplyScalar(2.2) }); const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
        q.position.set(x, y, z); q.rotation.y = ry; R.add(q); this.windows.push({ m, off }); };
      inst("house", { s: 1 }, x0 - 22, 0, z0 - 21, 0, R);
      inst("bungalow", { w: 15 }, x0 + 2, 0, z0 - 17.5, 0, R); inst("bungalow", { w: 14 }, x0 + 24, 0, z0 - 17.5, 0, R);
      inst("bungalow", { w: 15 }, x0 - 8, 0, z0 + 17.5, Math.PI, R); inst("bungalow", { w: 15 }, x0 + 16, 0, z0 + 17.5, Math.PI, R);
      inst("mailbox", { h: 1.25 }, x0 - 3, 0, z0 - 4.3, 0, R); inst("mailbox", { h: 1.25 }, x0 + 20, 0, z0 - 4.3, 0, R);
      for (let i = 0; i < 12; i++) inst("dryGrass", { h: 0.6 }, x0 - 40 + 7 * i, 0, z0 - 9 - 3 * hh(i, 1), i, R);
      // the poles + wires: the model's pole pairs along the road, our own catenaries joining every pole
      const POLE_X = [-31.5, -10.5, 10.5, 31.5];
      for (const px of POLE_X) inst("poles", { h: 9.6 }, x0 + px, 0, WIRE_Z, Math.PI / 2, R);
      const wireM = new THREE.MeshStandardMaterial({ color: "#1c1c1e", roughness: 0.6 });
      for (const dz of [-0.55, 0, 0.55]) {
        const pts: THREE.Vector3[] = []; const xs = [-42, -36.75, -26.25, -15.75, -5.25, 5.25, 15.75, 26.25, 36.75, 42];
        for (let s = 0; s < xs.length - 1; s++) for (let k = 0; k <= 12; k++) { const u = k / 12, x = xs[s] + (xs[s + 1] - xs[s]) * u; pts.push(V(x0 + x, WIRE_Y + 0.25 - 0.55 * 4 * u * (1 - u), WIRE_Z + dz)); }
        const w = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.018, 6), wireM); w.castShadow = true; R.add(w); this.wires.push(w);
      }
      // street lights (they go out with everything else)
      for (const lx of [-20, 0, 20]) { const pole = box(0.12, 6.5, 0.12, std("#7a7e84", 0.5, 0.6), x0 + lx + 5, 3.25, z0 + 4.4); void pole;
        const arm = box(1.6, 0.08, 0.08, std("#7a7e84", 0.5, 0.6), x0 + lx + 5, 6.4, z0 + 3.7); arm.rotation.y = Math.PI / 2;
        const m = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd9a0").multiplyScalar(4) }); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), m); hd.scale.y = 0.45; hd.position.set(x0 + lx + 5, 6.3, z0 + 3.0); R.add(hd);
        this.lamps.push({ m, off: BLACK[lx === -20 ? 0 : lx === 0 ? 2 : 4] }); }
      // lit windows on the houses facing the street (they go dark one by one)
      let k = 0; for (const [hx, hz, ry] of [[2, -10.0, 0], [24, -10.5, 0], [-8, 10.0, Math.PI], [16, 10.0, Math.PI]] as const)
        for (const wx of [-4.2, -1.6, 2.6]) glow(x0 + hx + (ry ? -wx : wx), 1.55, z0 + hz + (ry ? -0.02 : 0.02), 1.05, 0.95, ry, BLACK[k++ % BLACK.length]);
      // the patrol car, its light bar
      const cop = inst("police", { l: 5.2 }, x0 + 1.8, 0, z0 + 1.7, 0, R); void cop;
      for (const [dx, c] of [[-0.25, "#ff2a2a"], [0.25, "#2a6aff"]] as const) { const m = new THREE.MeshBasicMaterial({ color: c }); const b = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.9), m); b.position.set(x0 + 1.75 + dx, 1.5, z0 + 1.7); R.add(b); this.copBar.push(m); }
    }

    // ======== a neighbour's living room: the TV ========
    { const [x0, , z0] = LIVING;
      plane(8, 8, new THREE.MeshStandardMaterial({ map: rep(speckle("#7a5a48", "rgba(60,40,30,0.4)", "rgba(150,110,90,0.3)", 4000, 256, 2), 6, 6), roughness: 1 }), x0, 0, z0);
      const wm = new THREE.MeshStandardMaterial({ map: rep(wallTex("#c9a878"), 3, 2), roughness: 0.9 });
      box(8, 3, 0.1, wm, x0, 1.5, z0 - 2.2); box(0.1, 3, 8, wm, x0 - 3, 1.5, z0);
      { const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshBasicMaterial({ map: cvTex(256, 190, (g) => { const gr = g.createLinearGradient(0, 0, 0, 190); gr.addColorStop(0, "#f0a070"); gr.addColorStop(1, "#6a5a8a"); g.fillStyle = gr; g.fillRect(0, 0, 256, 190); g.fillStyle = "#3a2a20"; g.fillRect(124, 0, 8, 190); g.fillRect(0, 91, 256, 8); }) }));
        win.position.set(x0 + 1.4, 1.6, z0 - 2.14); R.add(win);
        box(2.0, 0.45, 0.85, std("#5a6a4a", 0.9), x0 - 1.6, 0.22, z0 - 1.6); box(2.0, 0.5, 0.2, std("#4e5e40", 0.9), x0 - 1.6, 0.6, z0 - 2.0);
        inst("gtable", { h: 0.45 }, x0 - 1.5, 0, z0 - 0.6, 0, R); }
      box(0.9, 0.5, 0.45, std("#5a3a24", 0.6), x0, 0.25, z0 - 0.7);
      inst("crt", { h: 0.38 }, x0, 0.5, z0 - 0.72, 0, R);
      this.tvPic = tvTex(); this.tv = new THREE.MeshBasicMaterial({ map: this.tvPic, toneMapped: false });
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.205), this.tv); scr.position.set(x0 - 0.035, 0.69, z0 - 0.48); R.add(scr);
    }

    // ======== Los Angeles from above: the city + the airport ========
    { const [x0, , z0] = CITY;
      plane(8000, 8000, new THREE.MeshStandardMaterial({ map: rep(suburbTex(), 10, 10), roughness: 1 }), x0, -3.8, z0);
      inst("city", { s: 1 }, x0, -2.65, z0, 0, R);
      buildAirport(R, x0 + 150, -2.2, z0 - 1150, 0.08);
    }

    // ---- lights: the sun (the only shadow caster), a cool fill, sky bounce; the office lamp, the TV, the cop lights ----
    this.key = new THREE.DirectionalLight("#fff3e0", 3);
    this.key.castShadow = true; this.key.shadow.mapSize.set(4096, 4096); this.key.shadow.radius = 4; this.key.shadow.blurSamples = 16;
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.5);
    this.hemi = new THREE.HemisphereLight("#bcd4ff", "#6a5a40", 0.35);
    this.lamp = new THREE.PointLight("#ffe2b8", 0, 9, 1.4); this.tvLight = new THREE.PointLight("#9fc8ff", 0, 4, 1.5); this.copLight = new THREE.PointLight("#ff3030", 0, 12, 1.4);
    R.add(this.key, this.key.target, this.fill, this.fill.target, this.hemi, this.lamp, this.tvLight, this.copLight);
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  /** the radar scope: sweep + blips; from "lawn chair" one blip is a little chair under a bunch of balloons */
  private drawRadar(f: number, chair: boolean) {
    const key = `${Math.floor(f / 1)}${chair}`; if (this.radar.key === key) return; this.radar.key = key;
    const g = this.radar.cv.getContext("2d")!, c = 256;
    g.fillStyle = "#06140a"; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(80,255,120,0.35)"; g.lineWidth = 3; for (const r of [70, 140, 210]) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(c - 240, c); g.lineTo(c + 240, c); g.moveTo(c, c - 240); g.lineTo(c, c + 240); g.stroke();
    const a = f * 0.12; const gr = g.createConicGradient ? g.createConicGradient(a - 0.9, c, c) : null;
    if (gr) { gr.addColorStop(0, "rgba(60,255,110,0)"); gr.addColorStop(0.14, "rgba(60,255,110,0.45)"); gr.addColorStop(0.145, "rgba(60,255,110,0)"); g.fillStyle = gr; g.beginPath(); g.arc(c, c, 245, 0, 7); g.fill(); }
    g.fillStyle = "#7dff9a"; for (const [x, y] of [[330, 150], [170, 360], [380, 330]] as const) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
    const bx = 215 + 0.4 * (f % 200), by = 190;
    if (!chair) { g.beginPath(); g.arc(bx, by, 11, 0, 7); g.fill(); }
    else { g.strokeStyle = "#a8ffbc"; g.lineWidth = 6; g.fillStyle = "#a8ffbc"; // a tiny chair under balloons
      g.beginPath(); g.moveTo(bx - 18, by + 34); g.lineTo(bx - 18, by + 10); g.lineTo(bx + 16, by + 10); g.lineTo(bx + 16, by + 34); g.moveTo(bx - 18, by + 10); g.lineTo(bx - 18, by - 12); g.stroke();
      for (const [dx, dy] of [[-14, -48], [6, -56], [22, -42], [-2, -36]] as const) { g.beginPath(); g.arc(bx + dx, by + dy, 11, 0, 7); g.fill(); g.beginPath(); g.moveTo(bx, by - 8); g.lineTo(bx + dx, by + dy + 10); g.stroke(); } }
    this.radar.tex.needsUpdate = true;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = shotById(id), L = LIGHTS[s.light], set = s.set;
    const BG = (globalThis as any).__BG as undefined | { cam?: { pos: [number, number, number]; look: [number, number, number]; fov: number } };
    const c0 = camAt(id, f), c = BG?.cam ? { ...c0, ...BG.cam, roll: 0 } : c0;
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = set === "city" ? 2.0 : set === "air" ? 0.3 : set === "sky" ? 0.2 : 0.04; cam.far = 4000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look);
    // ---- light ----
    const inside = set === "office" || set === "living", dusk = s.light === "dusk", high = set === "sky" || set === "cockpit" || set === "air" || set === "city";
    scene.environment = hdr(inside ? "warehouse" : dusk ? "sunset" : "day");
    scene.environmentIntensity = inside ? 0.55 : dusk ? 0.6 : set === "tower" ? 0.8 : 0.9;
    if (!SKYBG) SKYBG = skyBg(); if (!HAZEBG) HAZEBG = hazeBg();
    scene.background = set === "living" ? new THREE.Color("#2a2420") : set === "office" ? new THREE.Color("#c8d0d8") : set === "cockpit" || set === "sky" || set === "air" ? SKYBG : set === "city" ? HAZEBG : hdr(dusk ? "sunset" : "day");
    scene.backgroundIntensity = dusk ? 0.55 : s.light === "cold" ? 0.8 : 1;
    scene.backgroundRotation.set(0, 0, 0);
    scene.fog = set === "city" ? new THREE.FogExp2("#cfd0c8", 0.00024) : set === "air" ? new THREE.FogExp2("#c6d4e4", 0.0009) : set === "tower" ? new THREE.FogExp2("#c9d6e2", 0.0045)
      : set === "sky" || set === "cockpit" ? new THREE.FogExp2("#dde6f0", 0.0007) : high ? null : dusk ? new THREE.FogExp2("#8f7a8a", 0.012) : set === "yard" || set === "street" ? new THREE.FogExp2("#cfdcea", 0.006) : null;
    // the shadow camera follows what we look at; the sun stands high and to the side (low and warm at golden/dusk)
    const tgt = V(c.look[0], Math.max(0, Math.min(c.look[1], c.pos[1] + 2)), c.look[2]);
    if (set === "yard" || set === "street") tgt.y = Math.min(tgt.y, 3);
    const rp = rigAt(id, f).p;
    if (high) tgt.set(rp[0], rp[1] + 3, rp[2]);
    if (set === "cockpit") tgt.set(SEAT[0], 1, SEAT[2]);
    const keyOff = s.light === "golden" ? V(-9, 3.2, -7) : dusk ? V(-10, 3.5, -6) : inside ? V(3, 6, 4) : set === "tower" ? V(-6, 6, -6) : V(6, 9, 5);
    this.key.position.copy(tgt).add(keyOff); this.key.target.position.copy(tgt);
    this.key.color.set(L.sunCol); this.key.intensity = inside ? 1.4 : dusk ? 1.6 : s.light === "golden" ? 3.4 : s.light === "cold" ? 2.2 : set === "tower" ? 2.6 : 3.2;
    this.fill.color.set(dusk ? "#7a8ad8" : "#a8c0ff"); this.fill.intensity = dusk ? 0.45 : 0.5;
    this.fill.position.copy(tgt).add(V(-6, 4, 3)); this.fill.target.position.copy(tgt);
    this.hemi.intensity = inside ? 0.25 : 0.35;
    const big = set === "city" || set === "street" || id === 17 || id === 10 || id === 18 || id === 21 ? 22 : high ? 18 : 7;
    const sc = this.key.shadow.camera; sc.left = -big; sc.right = big; sc.top = big; sc.bottom = -big; sc.near = 0.5; sc.far = 80; sc.updateProjectionMatrix();
    this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.02;
    this.lamp.intensity = set === "office" ? 5 : 0; this.lamp.position.set(OFFICE[0] + 0.4, 2.7, OFFICE[2] - 0.6);
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);

    this.ckWall.visible = id === 1;
    // ---- the hook: the pilot's 3D mug, lifted to his lips by his drawn arm (same curve as the arm in cast.ts) ----
    { const prof = id === 1 && !((f >= 6 && f < 12) || f >= 20); this.pmug.visible = prof;
      if (prof) { const up = (a: number, b: number) => Math.max(0, Math.min(1, (f - a) / (b - a)));
        const k = Math.max(0, Math.min(1, f < 6 ? 1 - up(3, 6) : 0.15 + 0.85 * up(12, 14) - up(17, 20))), e = k * k * (3 - 2 * k);
        const M = V(SEAT[0], 0.32 * CKS + 1.0, SEAT[2] + 0.12 + 0.42), toCam = cam.position.clone().sub(M).normalize();
        const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd); const right = fwd.clone().cross(V(0, 1, 0)).normalize(), upv = right.clone().cross(fwd).normalize();
        const S = 0.42, P = M.clone().addScaledVector(toCam, 0.27).addScaledVector(right, (38 / 400) * S * (1 - e) + 0.044).addScaledVector(upv, -(150 / 400) * S * (1 - e) - 0.032 - 0.1 * e);
        this.pmug.position.copy(P);
        this.pmug.quaternion.setFromAxisAngle(V(0, 1, 0), Math.atan2(right.x, right.z) + Math.PI); // handle toward his hand (screen right)
        this.pmug.rotateOnWorldAxis(fwd, 0.3 * e); /* tipped just enough to drink, like a real sip */ } }
    // ---- the flight deck: hide the bits of seat / pedestal between the lens and the pilot's face ----
    { const bc = baseCam(id, shotById(id).a), clear = set === "cockpit" && id !== 3, a = V(...bc.pos), b = V(SEAT[0], 1.45, SEAT[2] + 0.12), ab = b.clone().sub(a), L2 = ab.lengthSq(); // decided once per shot: no flicker
      for (const p of this.ckParts) { if (!clear) { p.m.visible = true; continue; }
        // the line of sight out through the side window to Larry: only what lies between the window and him (the hull skin)
        const hitL = (bb: THREE.Vector3) => { const ab2 = bb.clone().sub(a), l2 = ab2.lengthSq(), u = Math.max(0, Math.min(1, p.c.clone().sub(a).dot(ab2) / l2)), d = p.c.distanceTo(a.clone().addScaledVector(ab2, u)); return u > 0.12 && p.c.y > 1.15 && d < 0.3 + Math.min(p.r, 0.5); }; // never the dashboard below the sill
        const hit = (bb: THREE.Vector3) => { const ab2 = bb.clone().sub(a), l2 = ab2.lengthSq(), u = Math.max(0, Math.min(1, p.c.clone().sub(a).dot(ab2) / l2)), d = p.c.distanceTo(a.clone().addScaledVector(ab2, u)); return u > 0.02 && u < 0.92 && d < 0.28 + Math.min(p.r, 0.4); };
        const H = (globalThis as any).__CKHIDE as [number, number] | undefined, pi_ = this.ckParts.indexOf(p); const roof = (id === 1 || id === 25) && pi_ >= 2304 && pi_ < 2320; /* the overhead panel edge that cuts across the pilot's cap */ p.m.visible = !roof && !(H && pi_ >= H[0] && pi_ < H[1]) && !(id !== 1 && hit(b)) && !(id === 1 && (hit(V(SEAT[0], 2.0, SEAT[2] + 0.12)) || hitL(V(COCK[0] - 2.7, 1.2, SEAT[2] + 3.1)) || hitL(V(COCK[0] - 2.7, 1.9, SEAT[2] + 3.1)))) && p.c.distanceTo(a) > Math.min(p.r, 0.5) + 0.12; } }
    // ---- the balloon chair ----
    { const r = rigAt(id, f), only = chairOnly(id), show = r.vis || only;
      this.rig.visible = show && !(globalThis as any).__NORIG; this.rig.position.set(...r.p);
      // the chair turns to face the lens (a front-on read, Rick style), tipped by the sway
      this.rig.rotation.y = id === 39 ? 0 : Math.atan2(cam.position.x - r.p[0], cam.position.z - r.p[2]);
      this.tilt.rotation.set(r.pitch, 0, r.roll);
      const k = r.inflate * BAL_N;
      const P = id === 15 ? POP_DEMO : id === 30 ? POP1 : id === 31 ? POP2 : -1, pi = P >= 0 ? this.popIndex(id, P, r.popped) : -1;
      this.balloons.forEach((b, i) => { const grow = only ? 0 : Math.max(0, Math.min(1, k - i)); const pop = (r.popped.includes(i) && !(P >= 0)) || (i === pi && f >= P) || (id === 31 && i === this.popIndex(30, POP1, [])) || (id === 15 && false);
        if (i === pi && f >= P - 2 && f < P) { b.scale.multiplyScalar(1.06); } // it swells a hair before it goes
        b.visible = grow > 0.02 && !pop; const sq = grow < 1 ? 1 + 0.25 * Math.sin(Math.PI * grow) : 1; b.scale.set(grow * sq, grow * 1.08 / sq, grow * sq);
        // a breeze: each balloon bobs on its line
        b.position.set(this.bal[i].p.x + 0.12 * Math.sin(f * 0.05 + i), this.bal[i].p.y * (grow < 1 ? 0.35 + 0.65 * grow : 1) + 0.1 * Math.sin(f * 0.07 + i * 2), this.bal[i].p.z + 0.12 * Math.cos(f * 0.045 + i)); });
      this.strings.visible = !only && k > 1;
      { const pa = this.strings.geometry.getAttribute("position") as THREE.BufferAttribute;
        this.balloons.forEach((b, i) => { const ok = b.visible; pa.setXYZ(i * 2 + 1, ok ? b.position.x : 0, ok ? b.position.y - this.bal[i].r * b.scale.y : 1.0, ok ? b.position.z : -0.15); }); pa.needsUpdate = true; }
      const kit = id >= 11 && id !== 12;
      this.jugs.forEach((j, i) => { const q = f - (wf(42) + i * 4); j.visible = kit && !(id === 11 && q < 0); j.position.y = id === 11 && q >= 0 && q < 6 ? 0.6 * (1 - q / 6) ** 2 : 0.02; });
      { const q = f - (wf(47) - 2); this.cb.visible = id >= 13 && !(id === 13 && q < 0); this.cb.position.y = id === 13 && q >= 0 && q < 6 ? 0.62 + 0.8 * (1 - q / 6) ** 2 : 0.62; this.cb.rotation.z = id === 13 ? 0.15 * Math.sin(Math.max(0, q) * 1.2) * Math.exp(-Math.max(0, q) / 6) : 0; }
      this.cam35.visible = id >= 14 && id !== 40;
      { const q = P >= 0 ? f - P : -1, on = q >= 0 && q < 26 && pi >= 0;
        this.shreds.forEach((s2) => { s2.m.visible = on; }); this.puff.visible = on && q < 12;
        if (on) { this.rig.updateMatrixWorld(true); const c = new THREE.Vector3(); this.balloons[pi].getWorldPosition(c); const rr = this.bal[pi].r, t2 = q / FPS;
          this.shreds.forEach((s2, j) => { const sp = 6 + 4 * hh(j, 8), dmp = (1 - Math.exp(-t2 * 5)) / 5;
            s2.m.position.copy(c).addScaledVector(s2.d, rr * 0.9 + sp * dmp).add(V(0, -2.2 * t2 * t2, 0)); s2.m.rotation.set(s2.s.x * q * 0.9, s2.s.y * q * 0.9, s2.s.z * q * 0.9); s2.m.scale.setScalar(1 - 0.3 * q / 26); });
          const pk = q / 12; this.puff.position.copy(c); this.puff.scale.setScalar(rr * (1.6 + 2.2 * pk)); this.puff.material.opacity = 0.9 * (1 - pk); } }
      if (id === 39) { this.cam35.position.set(-0.45, 0.42, 0.9); this.cam35.scale.setScalar(1.6); this.cam35.rotation.set(0.15, 0.25, 0.1 * Math.sin(f * 0.1)); } else { this.cam35.position.set(-0.37, 0.56, 0.12); this.cam35.scale.setScalar(1); this.cam35.rotation.set(0, 0.4, 0); }
    }
    // ---- the rope: chair <-> jeep bumper (tie-down shots); after the snap a loose end dangles from the chair ----
    { const bump = V(JEEP[0] - 2.0, 0.5, JEEP[2]); const r = rigAt(id, f), ch = V(r.p[0], r.p[1] + 0.12, r.p[2]);
      // the jeep's tail lifts while the rope is taut (shot 19-20), drops back with a bounce after the snap
      const lift = id === 19 ? 0.1 * sm((f - wf(74) - 6) / 12) + 0.012 * Math.sin(f * 1.9) : id === 20 ? (f < SNAP ? 0.1 + 0.012 * Math.sin(f * 1.9) : 0.1 * Math.max(0, Math.cos((f - SNAP) * 0.45)) * Math.exp(-(f - SNAP) / 5)) : 0;
      this.jeepPivot.rotation.z = -lift; bump.y += Math.sin(lift) * 3.3;
      // the rope is a real tube along a curve: slack on the grass, taut and humming under load, then it SNAPS:
      // the chair half whips up after the chair, the jeep half drops and flops onto the grass
      const tube = (m: THREE.Mesh, pts: THREE.Vector3[]) => { m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.011, 6); m.visible = true; m.position.set(0, 0, 0); m.scale.set(1, 1, 1); m.quaternion.identity(); };
      const span = (a: THREE.Vector3, b: THREE.Vector3, sag: number, wob: number, n = 14, ground = 0.012) => { const out: THREE.Vector3[] = [], d = b.clone().sub(a), side = V(-d.z, 0, d.x).normalize();
        for (let i = 0; i <= n; i++) { const u = i / n, p = a.clone().lerp(b, u); p.y -= sag * 4 * u * (1 - u); p.addScaledVector(side, wob * Math.sin(Math.PI * u)); p.y += 0.6 * wob * Math.sin(2 * Math.PI * u); p.y = Math.max(ground, p.y); out.push(p); } return out; };
      const q = f - SNAP;
      if (id === 18 || id === 19 || (id === 20 && q < 0)) {
        const taut = id === 18 ? 0 : id === 19 ? sm((f - wf(74) - 4) / 10) : 1, hum = taut * (0.006 + 0.01 * (id === 20 ? 1 : 0)) * Math.sin(f * 2.3);
        tube(this.rope, span(bump, ch, 0.45 * (1 - taut) + 0.01, hum)); this.ropeEnd.visible = false;
      } else if (id === 20 || id === 21) {
        const mid = bump.clone().lerp(V(0, 0.9 + 0.12, 0).add(V(YARD[0], 0, YARD[2])), 0.55), e = Math.min(1, q / 7), whip = Math.sin(q * 1.1) * Math.exp(-q / 7);
        // chair half: its free end races up after the chair with a travelling wave
        const endA = mid.clone().lerp(ch, 0.55 * (1 - (1 - e) ** 3)).add(V(0.15 * whip, 0.35 * Math.sin(Math.min(q, 9) / 9 * Math.PI), 0));
        tube(this.ropeEnd, span(ch, endA, -0.25 * whip, 0.18 * whip, 14, -10));
        // jeep half: drops under gravity and flops on the grass
        const fall = 0.5 * 9.8 * (q / FPS) ** 2, endB = mid.clone().add(V(0.25 * e, -fall, 0.1 * e)); endB.y = Math.max(0.02, endB.y);
        tube(this.rope, span(bump, endB, 0.12 * Math.min(1, q / 5), -0.08 * whip));
      } else { this.rope.visible = false; this.ropeEnd.visible = false; }
      if (set !== "yard") { this.rope.visible = false; this.ropeEnd.visible = false; }
    }
    // ---- the gun: in his hands (14, 15, 29), tumbling down at the lens (32) ----
    { const g = this.gun, r = rigAt(id, f), dx = cam.position.x - r.p[0], dz = cam.position.z - r.p[2], dl = Math.hypot(dx, dz) || 1, rx = dz / dl, rz = -dx / dl;
      g.visible = id === 14 || id === 15 || id === 29 || id === 31 || (id === 32 && f < GUN_DROP + 40);
      if (id === 14) { const p = V(YARD[0] + 1.05, 1.12, YARD[2] + 1.42); g.position.copy(p); g.rotation.set(0, Math.atan2(dx, dz), 0.55 + 0.05 * Math.sin(f * 0.3)); }
      else if (id === 15 || id === 29 || id === 31) { g.position.set(r.p[0] + 0.16 * rx + 0.08 * dx / dl, r.p[1] + 1.15, r.p[2] + 0.16 * rz + 0.08 * dz / dl); g.rotation.set(0, Math.atan2(dx, dz), 1.15); }
      else if (id === 32) { // in his hands, in front of him; then it slips and tumbles down past the lens
        const q = Math.max(0, f - GUN_DROP), fall = 0.5 * 9.8 * (q / FPS) ** 2, tx = 0.55 * dx / dl, tz = 0.55 * dz / dl;
        g.position.set(r.p[0] + tx + 0.22 * rx, r.p[1] + 0.82 - fall, r.p[2] + tz + 0.22 * rz); g.rotation.set(q * 0.12, Math.atan2(dx, dz), 1.5 + q * 0.22); } // across his lap, clear of the face
      else g.position.set(0, -300, 0);
    }
    // ---- the office: the form, the stamp (REJECTED on "rejected", FINED on "fines") ----
    { const fines = id === 38, hit = fines ? wf(144) + 1 : wf(26) + 2, [x0, , z0] = OFFICE;
      this.posters[0].visible = !fines; this.posters[1].visible = fines; this.posters[2].visible = !fines; this.posters[3].visible = fines; this.posters[4].visible = !fines; this.posters[5].visible = !fines;
      this.marks[0].visible = !fines && id === 6 && f >= hit; this.marks[1].visible = fines && f >= hit;
      const k = f < hit - 6 ? 0.34 + 0.03 * Math.sin(f * 0.8) : f < hit ? 0.34 * (1 - ((f - (hit - 6)) / 6) ** 2) : f < hit + 4 ? 0 : 0.34 * sm((f - hit - 4) / 8);
      const off = f < hit + 4 ? 0 : sm((f - hit - 4) / 9);
      this.stampG.visible = id === 6 || id === 38; this.stampG.position.set(x0 + 0.01, 0.784 + (f < hit + 4 ? k : 0.4 * off), z0 - 1.12 - 0.3 * off);
      if (f >= hit && f < hit + 4) { const sq = 1 + 0.12 * (hit + 4 - f) / 4; this.marks.forEach((m) => m.scale.set(sq, sq, 1)); } else this.marks.forEach((m) => m.scale.set(1, 1, 1));
    }
    // ---- the tower: the radar, the mug flies on "gun" ----
    { this.drawRadar(f, f >= wf(110) - 2);
      const q = f - (wf(114) - 1), [x0, , z0] = TOWER;
      if (id === 28 && q >= 0) { const u = q / FPS; this.mug.position.set(x0 + 0.55 + 1.1 * u, 0.9 + 3.2 * u - 4.9 * u * u, z0 - 1.55 + 0.9 * u); this.mug.rotation.set(q * 0.3, 0, q * 0.45); this.mug.visible = this.mug.position.y > 0; }
      else { this.mug.position.set(x0 + 0.55, 0.9, z0 - 1.55); this.mug.rotation.set(0, 0, 0); this.mug.visible = true; }
    }
    // ---- the jet: cruising past (2), behind Larry (4), crossing below him over the city (24) ----
    { const j = this.jet;
      if (id === 2) { const u = (f - wf(6)) / (wf(9) - wf(6)); j.position.set(SKY[0] + 18 - 30 * u, -1.5, SKY[2] + 2); j.rotation.set(0, 0, 0.02 * Math.sin(f * 0.05)); }
      else if (id === 4) { const u = (f - wf(15)) / (wf(17) - wf(15)); j.position.set(SKY[0] + 10 - 8 * u, -3, SKY[2] - 42); j.rotation.set(0, 0.35, 0); }
      else if (id === 24) { const u = (f - (wf(95) - 10)) / 40; const r = rigAt(24, f).p; j.position.set(r[0] + 140 - 300 * u, r[1] - 14, r[2] - 50); j.rotation.set(0, 0, 0.08); j.visible = u > -0.2 && u < 1.3; }
      else j.position.set(SKY[0], -2000, SKY[2]);
      if (id !== 24) j.visible = id === 2 || id === 4;
    }
    // ---- the clouds stream past the jet (3 miles up) ----
    { const moving = set === "cockpit" || id === 2; this.clouds.forEach((s, i) => { s.visible = set === "cockpit" || set === "sky";
      if (moving && i >= 54) { const base = COCK[0] - 420 + 840 * hh(i, 1); s.position.x = ((base - f * 4 - (COCK[0] - 420)) % 840 + 840) % 840 + COCK[0] - 420; } }); }
    // ---- the blackout: lamps and windows go dark on their beats; the TV; the cop lights ----
    { const dark = (off: number) => (id === 35 ? f >= off : id >= 36);
      this.windows.forEach((w) => { const on = set === "street" && s.light === "dusk" && !dark(w.off); w.m.color.set(on ? "#ffcf7a" : "#2a2624"); if (on) w.m.color.multiplyScalar(2.2); });
      this.lamps.forEach((w) => { const on = set === "street" && (id < 35 || (id === 35 && f < w.off)); const flick = id === 35 && f >= w.off - 3 && f < w.off && f % 2 === 0; w.m.color.set(on && !flick ? "#ffd9a0" : "#3a3836"); if (on && !flick) w.m.color.multiplyScalar(4); });
      const off = f >= wf(138) - 1, q = f - (wf(138) - 1);
      const blank = off && q >= 3, want = blank ? null : this.tvPic; if (this.tv.map !== want) { this.tv.map = want; this.tv.needsUpdate = true; }
      if (blank) this.tv.color.set("#0e0f10"); else if (off) this.tv.color.setRGB(3, 3, 3); else this.tv.color.set("#ffffff");
      this.tvLight.intensity = set === "living" ? (off ? (q < 3 ? 4 : 0) : 2.2 + 0.4 * Math.sin(f * 1.7)) : 0; this.tvLight.position.set(LIVING[0], 0.8, LIVING[2] - 0.1);
      const blink = Math.floor(f / 5) % 2; this.copBar[0].color.set(blink ? "#ff2a2a" : "#3a0a0a").multiplyScalar(blink ? 3 : 1); this.copBar[1].color.set(blink ? "#0a1a3a" : "#2a6aff").multiplyScalar(blink ? 1 : 3);
      this.copLight.intensity = set === "street" && id >= 37 ? 6 : 0; this.copLight.color.set(blink ? "#ff3030" : "#3060ff"); this.copLight.position.set(STREET[0] + 1.75, 1.9, STREET[2] + 1.7);
    }
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const sunDir = this.key.position.clone().sub(this.key.target.position).normalize();
    const st = stage(id, t, f, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of (globalThis as any).__NOCAST ? [] : st.places) {
      const sc2 = p.scale ?? 1, sq = p.squash ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5 * sc2))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set((p.mirror ? -sc2 : sc2) / Math.sqrt(sq), sc2 * sq, sc2);
      a.mesh.castShadow = true;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    void clamp01; void smooth; void POP_DEMO; void SNAG; void WIRE_Y;
    return focus;
  }
}
