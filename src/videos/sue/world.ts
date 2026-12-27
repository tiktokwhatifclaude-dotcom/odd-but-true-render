// "The man who sued himself" as one three.js scene: a columned hall (photo dome) dressed as a courtroom (judge's bench
// with a real 3D damask chair, gavel, two counsel tables, flag, railing), a built concrete prison cell (bars, cot, steel
// desk, barred window with a light beam, tally marks), and an old alley at night (photo dome) with a street lamp and
// flashing police lights.
import * as THREE from "three";
import { GroundedSkybox } from "three/examples/jsm/objects/GroundedSkybox.js";
import { V } from "./build";
import { LIGHTS } from "./lights";
import { CHAR } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { COURT, CELL, ALLEY, BENCH, PLT, DEF, wf, shotById, FPS, camAt, SetName, GAVEL } from "./story";
import { inst, hdr, ModelName, HdrName } from "./assets";

export const NEED_MODELS: ModelName[] = ["chair"];
export const NEED_HDRS: HdrName[] = ["court", "alley"];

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
const concrete = () => cvTex(512, 512, (g) => { g.fillStyle = "#8e8c86"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2500; i++) { const v = Math.round(110 + 60 * hh(i, 1)); g.fillStyle = `rgba(${v},${v},${v - 6},${0.15 + 0.2 * hh(i, 2)})`; g.fillRect(512 * hh(i, 3), 512 * hh(i, 4), 2 + 5 * hh(i, 5), 2 + 5 * hh(i, 6)); }
  g.strokeStyle = "rgba(60,58,54,0.5)"; g.lineWidth = 2; for (let y = 0; y < 512; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.fillStyle = "rgba(70,60,40,0.18)"; for (let i = 0; i < 6; i++) g.fillRect(512 * hh(i, 9), 300, 6, 212); });
const flagTex = () => cvTex(570, 300, (g) => { for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? "#ffffff" : "#b22234"; g.fillRect(0, i * 300 / 13, 570, 300 / 13 + 1); }
  g.fillStyle = "#3c3b6e"; g.fillRect(0, 0, 228, 161); g.fillStyle = "#ffffff"; for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) { g.beginPath(); g.arc(19 + c * 38 + (r % 2 ? 19 : 0), 9 + r * 17, 4, 0, 7); g.fill(); } });
const sealTex = () => cvTex(512, 512, (g) => { g.fillStyle = "#c9a24a"; g.beginPath(); g.arc(256, 256, 240, 0, 7); g.fill(); g.strokeStyle = "#5a3a10"; g.lineWidth = 14; g.stroke();
  g.fillStyle = "#5a3a10"; g.font = "bold 54px Georgia"; g.textAlign = "center"; g.fillText("UNITED STATES", 256, 140); g.fillText("DISTRICT COURT", 256, 410);
  g.lineWidth = 10; g.beginPath(); g.moveTo(256, 190); g.lineTo(256, 330); g.moveTo(170, 220); g.lineTo(342, 220); g.stroke();
  for (const x of [170, 342]) { g.beginPath(); g.arc(x, 270, 40, 0, Math.PI); g.stroke(); } });

export class World {
  root = new THREE.Group();
  private pool = new Pool(); private actors: Actor[] = []; private fxs: Fx[] = [];
  private key: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sets: Record<SetName, THREE.Group> = { court: new THREE.Group(), cell: new THREE.Group(), alley: new THREE.Group() };
  private gavel = new THREE.Group(); private police: THREE.PointLight[] = []; private lamp!: THREE.PointLight; private beam!: THREE.Mesh;
  private flag!: THREE.Mesh; private flagBase!: Float32Array;
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    for (const s of Object.values(this.sets)) R.add(s);
    const std = (c: string, r = 0.8, mt = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt });
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; p.add(b); return b; };
    const cyl = (r: number, h: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D, rz = 0) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), m); c.position.set(x, y, z); c.rotation.z = rz; c.castShadow = true; c.receiveShadow = true; p.add(c); return c; };
    const plane = (w: number, h: number, m: THREE.Material, x: number, y: number, z: number, ry: number, p: THREE.Object3D) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.y = ry; q.receiveShadow = true; p.add(q); return q; };
    const dome = (h: HdrName, at: number[], height: number, radius: number, set: SetName, rotY = 0) => {
      const sk = new GroundedSkybox(hdr(h), height, radius, 128); sk.position.set(at[0], at[1] + height - 0.01, at[2]); sk.rotation.y = rotY; this.sets[set].add(sk);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(radius * 1.6, radius * 1.6), new THREE.ShadowMaterial({ opacity: 0.45, color: "#120e0a" }));
      sc.rotation.x = -Math.PI / 2; sc.position.set(at[0], at[1] + 0.003, at[2]); sc.receiveShadow = true; this.sets[set].add(sc); return sk;
    };
    const RO = (globalThis as any).__ROT ?? 0;
    const oak = new THREE.MeshStandardMaterial({ map: planks("#6a4424", 12), roughness: 0.55 }), oakD = std("#3e2614", 0.5), brass = std("#c9a24a", 0.3, 0.9);

    // ======== the courtroom ========
    { const G = this.sets.court; dome("court", COURT, 1.7, 15, "court", RO);
      // the judge's bench: a raised oak desk with the court seal, the damask chair behind it, the gavel
      const B = new THREE.Group(); B.position.set(COURT[0] + BENCH[0], 0, COURT[2] + BENCH[2]); G.add(B);
      box(3.0, 0.25, 1.6, oakD, 0, 0.125, -0.35, B);                       // the dais
      box(2.6, 1.25, 0.5, oak, 0, 0.625, 0.25, B); box(2.75, 0.06, 0.7, oakD, 0, 1.28, 0.2, B);
      plane(0.7, 0.7, new THREE.MeshStandardMaterial({ map: sealTex(), roughness: 0.35, metalness: 0.5, transparent: true }), 0, 0.7, 0.505, 0, B);
      inst("chair", { h: 1.25 }, 0, 0.25, -0.45, 0, B);
      const blk = cyl(0.07, 0.03, oakD, 0.55, 1.325, 0.25, B); void blk;
      this.gavel.position.set(0.55, 1.34, 0.25); B.add(this.gavel);
      const hd = cyl(0.035, 0.14, oakD, 0, 0.05, 0, this.gavel, Math.PI / 2); void hd; for (const x of [-0.07, 0.07]) cyl(0.037, 0.012, brass, x, 0.05, 0, this.gavel, Math.PI / 2);
      const hdl = cyl(0.01, 0.22, oakD, 0, 0.05, 0.11, this.gavel); hdl.rotation.x = Math.PI / 2;
      // a nameplate and a stack of files on the bench
      plane(0.5, 0.1, new THREE.MeshStandardMaterial({ map: signTex("THE HONORABLE JUDGE", "", "#c9a24a", "#2a1a08", 900, 160), roughness: 0.3, metalness: 0.6 }), -0.4, 1.36, 0.555, 0, B);
      box(0.32, 0.06, 0.24, std("#e8dcc0", 0.9), -0.65, 1.34, 0.15, B);
      // the two counsel tables with their chairs and name cards
      for (const [T, label] of [[PLT, "PLAINTIFF"], [DEF, "DEFENDANT"]] as const) { const tb = new THREE.Group(); tb.position.set(COURT[0] + T[0], 0, COURT[2] + T[2] - 0.45); G.add(tb);
        box(0.8, 0.05, 0.6, oak, 0, 0.76, 0, tb); box(0.74, 0.7, 0.04, oakD, 0, 0.4, -0.28, tb); for (const x of [-0.37, 0.37]) box(0.05, 0.74, 0.56, oakD, x, 0.37, 0, tb);
        const card = new THREE.Group(); card.position.set(0, 0.8, -0.25); card.rotation.y = Math.PI; tb.add(card);
        box(0.36, 0.1, 0.02, std("#f2ead6", 0.8), 0, 0.05, 0, card); plane(0.34, 0.08, new THREE.MeshStandardMaterial({ map: signTex(label, "", "#f2ead6", "#1a1410", 900, 200), roughness: 0.8 }), 0, 0.05, 0.012, 0, card);
        box(0.24, 0.012, 0.2, std("#f4f0e4", 0.9), 0.2, 0.79, 0.05, tb); }
      // a low railing behind the tables (the gallery bar) and the flag
      const rl = new THREE.Group(); rl.position.set(COURT[0], 0, COURT[2] + 1.3); G.add(rl);
      box(4.4, 0.06, 0.08, oakD, 0, 0.92, 0, rl); box(4.4, 0.06, 0.08, oakD, 0, 0.1, 0, rl); for (let i = 0; i < 23; i++) box(0.035, 0.82, 0.035, oak, -2.2 + i * 0.2, 0.51, 0, rl);
      const fp = new THREE.Group(); fp.position.set(COURT[0] - 1.9, 0, COURT[2] + BENCH[2] + 0.2); G.add(fp);
      cyl(0.022, 2.5, brass, 0, 1.25, 0, fp); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), brass); ball.position.y = 2.53; fp.add(ball); cyl(0.2, 0.04, oakD, 0, 0.02, 0, fp);
      const fg = new THREE.PlaneGeometry(0.95, 0.5, 24, 8); this.flag = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: flagTex(), roughness: 0.8, side: THREE.DoubleSide })); this.flag.position.set(0.48, 2.2, 0); this.flag.castShadow = true; fp.add(this.flag);
      this.flagBase = Float32Array.from(fg.attributes.position.array as Float32Array); }

    // ======== the cell ========
    { const G = this.sets.cell, Cx = CELL[0], Cz = CELL[2];
      const wall = new THREE.MeshStandardMaterial({ map: concrete(), roughness: 0.95 }); (wall.map as THREE.Texture).wrapS = (wall.map as THREE.Texture).wrapT = THREE.RepeatWrapping; (wall.map as THREE.Texture).repeat.set(2, 1);
      const room = new THREE.Mesh(new THREE.BoxGeometry(2.9, 2.6, 3.4), [wall, wall, std("#c8c6c0", 0.95), std("#5a5854", 0.9), wall, wall].map((m) => { const mm = (m as THREE.MeshStandardMaterial).clone(); mm.side = THREE.BackSide; return mm; }));
      room.position.set(Cx, 1.3, Cz - 0.1); room.receiveShadow = true; G.add(room);
      // the bars across the front (z = +1.6) with a door frame
      const steel = std("#3a3c40", 0.35, 0.85);
      for (let i = 0; i < 17; i++) cyl(0.016, 2.6, steel, Cx - 1.44 + i * 0.18, 1.3, Cz + 1.58, G);
      for (const y of [0.05, 1.15, 2.2]) box(2.9, 0.05, 0.05, steel, Cx, y, Cz + 1.58, G);
      // the cot: steel frame, thin mattress, a grey blanket, a pillow
      const cot = new THREE.Group(); cot.position.set(Cx - 0.55, 0, Cz - 1.2); G.add(cot);
      box(1.9, 0.05, 0.75, steel, 0, 0.42, 0, cot); for (const [x, z] of [[-0.9, -0.33], [0.9, -0.33], [-0.9, 0.33], [0.9, 0.33]]) box(0.04, 0.42, 0.04, steel, x, 0.21, z, cot);
      box(1.85, 0.1, 0.7, std("#d8d2c0", 0.95), 0, 0.5, 0, cot); box(1.2, 0.04, 0.72, std("#5a6270", 0.95), 0.3, 0.57, 0.01, cot); box(0.45, 0.1, 0.4, std("#f0ece2", 0.95), -0.65, 0.6, 0, cot);
      // the steel desk + stool on the right wall, with paper and a pencil
      const dk = new THREE.Group(); dk.position.set(Cx + 0.95, 0, Cz - 0.3); G.add(dk);
      box(0.6, 0.04, 0.9, steel, 0, 0.76, 0, dk); box(0.04, 0.76, 0.04, steel, -0.25, 0.38, 0.4, dk); box(0.04, 0.76, 0.04, steel, -0.25, 0.38, -0.4, dk);
      for (let i = 0; i < 5; i++) { const pp = box(0.21, 0.004, 0.29, std("#f6f2e4", 0.9), -0.02 + 0.01 * i, 0.785 + i * 0.004, 0.1 - 0.02 * i, dk); pp.rotation.y = 0.1 * (i - 2); }
      cyl(0.007, 0.17, std("#e8b830", 0.6), 0.08, 0.8, -0.18, dk, Math.PI / 2);
      
      // the barred window high on the back wall + a beam of light
      box(0.6, 0.4, 0.06, std("#cfe3ff", 0.1), Cx + 0.35, 2.05, Cz - 1.83, G);
      for (let i = 0; i < 4; i++) cyl(0.012, 0.42, steel, Cx + 0.13 + i * 0.15, 2.05, Cz - 1.8, G);
      const win = new THREE.PointLight("#dbe8ff", 3, 6, 1.5); win.position.set(Cx + 0.35, 2.0, Cz - 1.5); G.add(win);
      this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.75, 2.6, 24, 1, true), new THREE.MeshBasicMaterial({ color: "#dbe8ff", transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }));
      this.beam.visible = false;
      const bulb = new THREE.PointLight("#ffe2b0", 2.2, 6, 1.6); bulb.position.set(Cx, 2.45, Cz); G.add(bulb); const bm = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshBasicMaterial({ color: "#fff2d0" })); bm.position.copy(bulb.position); G.add(bm); }

    // ======== the alley at night ========
    { const G = this.sets.alley, A = ALLEY; dome("alley", A, 1.8, 30, "alley", RO + 0.6);
      const lp = new THREE.Group(); lp.position.set(A[0] - 1.6, 0, A[2] - 0.8); G.add(lp); const iron = std("#1e2022", 0.5, 0.6);
      cyl(0.05, 3.2, iron, 0, 1.6, 0, lp); box(0.5, 0.06, 0.06, iron, 0.22, 3.15, 0, lp); const hood = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 16, 1, true), iron); hood.position.set(0.45, 3.06, 0); lp.add(hood);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.4, 1.4) })); gl.position.set(0.45, 2.98, 0); lp.add(gl);
      this.lamp = new THREE.PointLight("#ffc880", 9, 9, 1.4); this.lamp.position.set(A[0] - 1.15, 2.95, A[2] - 0.8); this.lamp.castShadow = true; G.add(this.lamp);
      for (const [c, x] of [["#ff2a2a", 2.2], ["#2a5aff", 2.6]] as const) { const pl = new THREE.PointLight(c, 0, 8, 1.2); pl.position.set(A[0] + x, 1.3, A[2] + 1.2); G.add(pl); this.police.push(pl); }
      // an empty bottle rolled on the ground
      { const gm = new THREE.MeshPhysicalMaterial({ color: "#2a6a2a", roughness: 0.1, transmission: 0.6, thickness: 0.02 }); const bt = new THREE.Group(); bt.position.set(A[0] + 0.25, 0.04, A[2] + 0.95); bt.rotation.set(0, 0.6, Math.PI / 2); G.add(bt);
        const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.2, 18), gm); bt.add(b1); const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.034, 0.09, 18), gm); b2.position.y = 0.145; bt.add(b2); b1.castShadow = true; }
      // a couple of trash cans and a crate against the wall
      const tc = std("#5a6068", 0.5, 0.5); cyl(0.25, 0.7, tc, A[0] + 1.7, 0.35, A[2] - 1.6, G); cyl(0.25, 0.7, tc, A[0] + 2.25, 0.35, A[2] - 1.5, G);
      box(0.5, 0.4, 0.4, new THREE.MeshStandardMaterial({ map: planks("#8a6a40", 5), roughness: 0.9 }), A[0] - 2.4, 0.2, A[2] - 1.4, G); }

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
    scene.environment = hdr(set === "alley" ? "alley" : "court"); scene.environmentIntensity = set === "alley" ? 0.12 : set === "cell" ? 0.35 : 0.85;
    scene.background = new THREE.Color("#101010"); scene.fog = null;
    const tgt = V(c.look[0], Math.max(0, Math.min(c.look[1], 2)), c.look[2]);
    this.key.position.copy(tgt).add(set === "alley" ? V(-3, 8, 4) : V(2.5, 6, 4)); this.key.target.position.copy(tgt);
    this.key.color.set(set === "alley" ? "#7a90c8" : L.sunCol); this.key.intensity = set === "alley" ? 0.5 : set === "cell" ? 0.6 : 1.2; this.hemi.intensity = set === "alley" ? 0.08 : 0.25;
    const sc = this.key.shadow.camera, big = 5; sc.left = -big; sc.right = big; sc.top = big; sc.bottom = -big; sc.near = 0.5; sc.far = 40; sc.updateProjectionMatrix();
    this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.02;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // the flag ripples
    { const p = this.flag.geometry.attributes.position as THREE.BufferAttribute, b = this.flagBase; for (let i = 0; i < p.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], k = (x + 0.48) / 0.95; p.setZ(i, 0.04 * k * Math.sin(x * 9 - t * 3 + y * 2)); } p.needsUpdate = true; this.flag.geometry.computeVertexNormals(); }
    // the gavel: raised, then slams on GAVEL
    { const q = id === 1 ? f - 4 : f - GAVEL; let a = 0; if (id === 11 || id === 1) { if (q < -10) a = 0; else if (q < 0) a = -1.1 * ((q + 10) / 10); else if (q < 3) a = -1.1 * (1 - q / 3); else a = 0; } this.gavel.rotation.x = a; this.gavel.position.y = 1.34 + ((id === 11 || id === 1) && q >= -10 && q < 0 ? 0.12 * ((q + 10) / 10) : 0); }
    // police lights flash during the arrest
    { const on = id === 4 && f >= wf(35) - 4; this.police.forEach((pl, i) => (pl.intensity = on ? 6 * (Math.floor(f / 4) % 2 === i ? 1 : 0.1) : 0)); }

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
