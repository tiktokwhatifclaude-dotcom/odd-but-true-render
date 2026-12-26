// "The cat who was mayor" as one three.js scene: a real 3D dining room for the town meeting, a real 3D white room
// for the vet, and photo domes (Poly Haven) for the forest town and the inside of the general store, dressed with a
// wooden store front, a 1970 car, a cardboard box, a lantern, the counter with the mayor's cushion and plaque, shelves.
import * as THREE from "three";
import { GroundedSkybox } from "three/examples/jsm/objects/GroundedSkybox.js";
import { V } from "./build";
import { LIGHTS } from "./lights";
import { CHAR } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { MEET, TOWN, STORE, VET, wf, shotById, FPS, camAt, SetName, smooth } from "./story";
import { inst, hdr, raw, ModelName, HdrName } from "./assets";

export const NEED_MODELS: ModelName[] = ["dining", "car", "chair", "lantern"];
export const NEED_HDRS: HdrName[] = ["meet", "town", "store", "vet"];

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
const cardboard = () => cvTex(256, 256, (g) => { g.fillStyle = "#b8895a"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(90,60,30,${0.05 + 0.1 * hh(i, 3)})`; g.fillRect(256 * hh(i, 1), 256 * hh(i, 2), 1 + 3 * hh(i, 4), 1); }
  g.fillStyle = "rgba(200,170,120,0.8)"; g.fillRect(0, 118, 256, 20); });

export class World {
  root = new THREE.Group();
  private pool = new Pool(); private actors: Actor[] = []; private fxs: Fx[] = [];
  private key: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sets: Record<SetName, THREE.Group> = { meet: new THREE.Group(), town: new THREE.Group(), store: new THREE.Group(), vet: new THREE.Group() };
  box = new THREE.Group(); private confetti!: THREE.InstancedMesh; private mayorChair = new THREE.Group();
  /** where the cat sits: the mayor's chair seat (meeting), the cushion (store), the vet table */
  seat = new THREE.Vector3(); cushion = new THREE.Vector3(); vtable = new THREE.Vector3(); boxAt = new THREE.Vector3();
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    for (const s of Object.values(this.sets)) R.add(s);
    const std = (c: string, r = 0.8, mt = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt });
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; p.add(b); return b; };
    const plane = (w: number, h: number, m: THREE.Material, x: number, y: number, z: number, ry: number, p: THREE.Object3D) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.y = ry; q.receiveShadow = true; p.add(q); return q; };
    const dome = (h: HdrName, at: number[], height: number, radius: number, set: SetName, rotY = 0) => {
      const sk = new GroundedSkybox(hdr(h), height, radius, 128); sk.position.set(at[0], at[1] + height - 0.01, at[2]); sk.rotation.y = rotY; this.sets[set].add(sk);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(radius * 1.6, radius * 1.6), new THREE.ShadowMaterial({ opacity: 0.45, color: "#120e0a" }));
      sc.rotation.x = -Math.PI / 2; sc.position.set(at[0], at[1] + 0.003, at[2]); sc.receiveShadow = true; this.sets[set].add(sc);
    };
    const prep = (o: THREE.Object3D) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } const l = c as THREE.Light; if (l.isLight) l.visible = false; });
    const RO = (globalThis as any).__ROT ?? 0;

    // ======== the town meeting: a real dining room ========
    { const G = this.sets.meet, d = raw("dining").clone(true); prep(d); d.traverse((o) => { if (/^Area/.test(o.name)) o.visible = false; }); d.position.set(MEET[0], MEET[1], MEET[2]); G.add(d);
      // clear the head of the table for the mayor (the two far chairs) and the tall vase in the middle
      { d.updateMatrixWorld(true); const bb = new THREE.Box3(), cc = new THREE.Vector3(), hide: THREE.Object3D[] = [];
        d.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; bb.setFromObject(m); bb.getCenter(cc); cc.x -= MEET[0]; cc.z -= MEET[2];
          if ((cc.x > 0.72 && cc.y < 1.15 && Math.abs(cc.z) < 1.25) || (Math.abs(cc.x) < 0.3 && Math.abs(cc.z) < 0.3 && cc.y > 0.78 && cc.y < 2.4)) hide.push(m); });
        hide.forEach((m) => (m.visible = false)); }
      // close the room: a shell (walls + ceiling) just outside the model's own walls, and soft ceiling lights
      const sh = new THREE.Mesh(new THREE.BoxGeometry(7.3, 2.86, 6.9), new THREE.MeshStandardMaterial({ color: "#d9d2c6", roughness: 0.9, side: THREE.BackSide })); sh.position.set(MEET[0] - 1.5, 1.43, MEET[2] + 0.1); sh.receiveShadow = true; G.add(sh);
      for (const x of [-2.6, -0.4]) { const pl = new THREE.PointLight("#fff2dc", 4, 7, 1.6); pl.position.set(MEET[0] + x, 2.5, MEET[2] + 0.1); G.add(pl); }
      // the mayor's armchair at the table, and his name plate
      inst("chair", { h: 0.92 }, MEET[0] + 1.0, 0, MEET[2] + 0.1, -Math.PI / 2, G); this.seat.set(MEET[0] + 0.98, 0.46, MEET[2] + 0.12);
      const np = new THREE.Group(); np.position.set(MEET[0] + 0.5, 0.745, MEET[2] + 0.1); np.rotation.y = Math.PI / 2; G.add(np);
      const nb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.05), std("#2a1a10", 0.5)); nb.position.y = 0.05; nb.rotation.x = 0.0; np.add(nb); nb.rotation.y = Math.PI;
      plane(0.3, 0.075, new THREE.MeshStandardMaterial({ map: signTex("MAYOR", "", "#d8b24a", "#2a1a08", 512, 130), roughness: 0.35, metalness: 0.6 }), 0, 0.05, -0.027, Math.PI, np); }
    // ======== the vet: a clean studio dome + an exam table ========
    { const G = this.sets.vet; dome("vet", VET, 1.6, 10, "vet", 0);
      const tb = new THREE.Group(); tb.position.set(VET[0], 0, VET[2]); G.add(tb);
      box(1.3, 0.05, 0.65, std("#c8ccd0", 0.25, 0.9), 0, 0.88, 0, tb); box(0.9, 0.8, 0.5, std("#e8ecef", 0.5), 0, 0.43, 0, tb);
      box(1.1, 0.012, 0.5, std("#6ab0d8", 0.9), 0, 0.912, 0, tb); this.vtable.set(VET[0], 0.92, VET[2]);
      const cab = new THREE.Group(); cab.position.set(VET[0] + 1.6, 0, VET[2] - 1.2); G.add(cab); box(0.9, 1.9, 0.45, std("#f2f4f5", 0.4), 0, 0.95, 0, cab);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.14, 12), std(["#e85a3a", "#ffffff", "#3a8ae8", "#f6c21a"][(i + r) % 4], 0.4)); b2.position.set(-0.32 + i * 0.16, 0.9 + r * 0.38, 0.12); cab.add(b2); }
      const pst = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.8), new THREE.MeshStandardMaterial({ map: signTex("VET", "HAPPY PETS CLINIC", "#ffffff", "#2a6a9a", 600, 800), roughness: 0.8 })); pst.position.set(VET[0] - 1.3, 1.5, VET[2] - 1.5); G.add(pst); }
    // ======== the town: forest dome, the general store front, the car, the box ========
    { const G = this.sets.town, T = TOWN; dome("town", T, 1.8, 40, "town", RO);
      const S = new THREE.Group(); S.position.set(T[0], 0, T[2] - 3.2); G.add(S);
      const wood = new THREE.MeshStandardMaterial({ map: planks("#8a6a48"), roughness: 0.85 }), trim = std("#e8dcc0", 0.7), dark = std("#2a2018", 0.6);
      box(7.0, 3.4, 3.0, wood, 0, 1.7, -1.5, S);                        // the building
      box(7.0, 1.3, 0.12, wood, 0, 4.0, 0.0, S);                        // the tall false front
      const sg = plane(4.6, 0.9, new THREE.MeshStandardMaterial({ map: signTex("GENERAL STORE", "EST. 1921  -  GROCERIES  -  GIFTS", "#f2e8d0", "#3a2418"), roughness: 0.8 }), 0, 3.95, 0.07, 0, S); void sg;
      for (const x of [-2.2, 2.2]) { box(1.5, 1.2, 0.06, std("#1a2228", 0.08, 0.2), x, 1.55, 0.02, S); box(1.66, 0.08, 0.1, trim, x, 2.18, 0.04, S); box(1.66, 0.08, 0.1, trim, x, 0.92, 0.04, S); box(0.08, 1.3, 0.1, trim, x - 0.79, 1.55, 0.04, S); box(0.08, 1.3, 0.1, trim, x + 0.79, 1.55, 0.04, S); }
      box(1.0, 2.1, 0.06, dark, 0, 1.05, 0.02, S); box(1.16, 0.08, 0.1, trim, 0, 2.12, 0.04, S);
      box(7.4, 0.12, 1.6, new THREE.MeshStandardMaterial({ map: planks("#7a5a3a", 14), roughness: 0.9 }), 0, 0.06, 0.8, S);   // the porch deck
      box(7.6, 0.08, 1.8, wood, 0, 2.75, 0.85, S).rotation.x = 0.12;                             // the porch roof
      for (const x of [-3.5, -1.2, 1.2, 3.5]) box(0.14, 2.7, 0.14, trim, x, 1.4, 1.55, S);
      inst("lantern", { h: 0.5 }, 1.2, 2.0, 1.72, 0, S);
      this.boxAt.set(T[0] + 0.35, 0, T[2] + 1.6);
      const cb = new THREE.MeshStandardMaterial({ map: cardboard(), roughness: 0.95 }); this.box.position.copy(this.boxAt); G.add(this.box);
      box(0.5, 0.36, 0.42, cb, 0, 0.18, 0, this.box); for (const [x, r] of [[-0.25, 1], [0.25, -1]] as const) { const fl = box(0.02, 0.2, 0.42, cb, x, 0.36, 0, this.box); fl.rotation.z = 0.9 * r; fl.position.x = x + 0.07 * -r; fl.position.y = 0.42; }
      inst("car", { l: 5.0 }, T[0] - 2.9, 0, T[2] + 0.4, -0.35, G);
      // the welcome sign
      const ws = new THREE.Group(); ws.position.set(T[0] + 3.4, 0, T[2] + 1.0); ws.rotation.y = -0.5; G.add(ws);
      for (const x of [-0.8, 0.8]) box(0.1, 1.7, 0.1, dark, x, 0.85, 0, ws);
      plane(1.9, 0.9, new THREE.MeshStandardMaterial({ map: signTex("WELCOME", "POPULATION: 900", "#2c4a3a", "#f2e8d0"), roughness: 0.8 }), 0, 1.45, 0.06, 0, ws);
      // confetti for the win
      const cg = new THREE.PlaneGeometry(0.035, 0.022), cm = new THREE.MeshBasicMaterial({ vertexColors: false, side: THREE.DoubleSide });
      this.confetti = new THREE.InstancedMesh(cg, cm, 400); const cols = ["#e8423a", "#f6c21a", "#3a8ae8", "#3ac46a", "#e85ab8", "#ffffff"];
      for (let i = 0; i < 400; i++) this.confetti.setColorAt(i, new THREE.Color(cols[i % cols.length])); this.confetti.visible = false; G.add(this.confetti); }
    // ======== inside the store: market dome, counter, the mayor's cushion + plaque, shelves ========
    { const G = this.sets.store, St = STORE; dome("store", St, 1.6, 14, "store", RO);
      const D = new THREE.Group(); D.position.set(St[0], 0, St[2] - 0.2); G.add(D);
      const wood = new THREE.MeshStandardMaterial({ map: planks("#6a4a30", 10), roughness: 0.75 });
      box(2.6, 0.95, 0.65, wood, 0, 0.475, 0, D); box(2.7, 0.05, 0.75, std("#4a3220", 0.45), 0, 0.975, 0, D);
      // the cushion (a squashed cylinder) and the plaque
      const cu = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.08, 32), std("#a8283a", 0.9)); cu.scale.z = 0.8; cu.position.set(0, 1.04, 0.02); cu.castShadow = true; cu.receiveShadow = true; D.add(cu);
      this.cushion.set(St[0], 1.08, St[2] - 0.18);
      const pl = new THREE.Group(); pl.position.set(0.48, 1.0, 0.2); pl.rotation.x = -0.35; D.add(pl);
      box(0.36, 0.12, 0.03, std("#3a2418", 0.5), 0, 0.06, 0, pl); plane(0.32, 0.09, new THREE.MeshStandardMaterial({ map: signTex("MAYOR", "", "#d8b24a", "#2a1a08", 512, 140), roughness: 0.35, metalness: 0.6 }), 0, 0.06, 0.017, 0, pl);
      // an old till, a jar of treats
      box(0.36, 0.22, 0.3, std("#7a7a72", 0.4, 0.7), -0.85, 1.11, -0.05, D); box(0.3, 0.1, 0.12, std("#2a2a28", 0.5), -0.85, 1.27, -0.12, D);
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 24), new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.05, transmission: 0.9, thickness: 0.02 })); jar.position.set(-0.45, 1.09, 0.12); D.add(jar);
      // shelves of goods behind the counter
      const S2 = new THREE.Group(); S2.position.set(0, 0, -1.3); D.add(S2);
      box(3.2, 2.3, 0.4, wood, 0, 1.15, -0.1, S2);
      const cols = ["#c83a2a", "#e8b030", "#3a6ab0", "#2a8a4a", "#e8e0c8", "#8a3a8a"];
      for (let r = 0; r < 4; r++) { box(3.1, 0.03, 0.42, std("#4a3220"), 0, 0.35 + r * 0.5, 0.12, S2);
        for (let i = 0; i < 18; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14 + 0.06 * hh(i, r), 16), std(cols[(i + r * 3) % 6], 0.5)); c.position.set(-1.45 + i * 0.17, 0.35 + r * 0.5 + 0.09, 0.15 + 0.06 * (hh(i, r + 9) - 0.5)); c.castShadow = true; S2.add(c); } }
      const hs = plane(1.3, 0.34, new THREE.MeshStandardMaterial({ map: signTex("MAYOR'S OFFICE", "", "#f2e8d0", "#3a2418", 1024, 260), roughness: 0.8, side: THREE.DoubleSide }), 0, 2.45, 0.2, 0, S2); void hs; }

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
    const env = set === "meet" ? "store" : set === "vet" ? "vet" : set;
    scene.environment = hdr(env as HdrName); scene.environmentIntensity = set === "town" ? 0.9 : set === "meet" || set === "vet" ? 0.7 : 0.85; scene.background = new THREE.Color("#202020"); scene.fog = null;
    const tgt = V(c.look[0], Math.max(0, Math.min(c.look[1], 2)), c.look[2]);
    this.key.position.copy(tgt).add(set === "town" ? V(5, 10, 6) : V(2.5, 6, 4)); this.key.target.position.copy(tgt);
    this.key.color.set(L.sunCol); this.key.intensity = set === "town" ? 1.8 : 1.1; this.hemi.intensity = 0.25;
    const sc = this.key.shadow.camera, big = set === "town" ? 8 : 4; sc.left = -big; sc.right = big; sc.top = big; sc.bottom = -big; sc.near = 0.5; sc.far = 40; sc.updateProjectionMatrix();
    this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.02;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // confetti falls after "won"
    { const c2 = this.confetti, on = id === 6 && f >= wf(71); c2.visible = on;
      if (on) { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), u = (f - wf(71)) / FPS;
        for (let i = 0; i < 400; i++) { const x = TOWN[0] + 5 * (hh(i, 1) - 0.5), z = TOWN[2] + 1.0 + 3 * (hh(i, 2) - 0.5), y = 3.2 + 1.5 * hh(i, 3) - (0.7 + 0.5 * hh(i, 4)) * u * 1.4;
          e.set(u * 6 * hh(i, 5), u * 5 * hh(i, 6), u * 4); q.setFromEuler(e); m.compose(V(x + 0.15 * Math.sin(u * 3 + i), Math.max(0.01, y), z), q, V(1, 1, 1)); c2.setMatrixAt(i, m); } c2.instanceMatrix.needsUpdate = true; } }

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
    return focus;
  }
}
