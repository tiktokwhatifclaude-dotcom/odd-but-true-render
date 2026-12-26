// "One red paperclip" as one three.js scene: one real photo set per trade (photo domes 1000 m apart), a real 3D house in
// the prairie town, his desk, the director's shelves of snow globes, and the giant red paperclip statue.
import * as THREE from "three";
import { GroundedSkybox } from "three/examples/jsm/objects/GroundedSkybox.js";
import { V } from "./build";
import { LIGHTS } from "./lights";
import { CHAR } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { SETS, SetName, at3, shotById, FPS, camAt } from "./story";
import { hdr, inst, ModelName, HdrName } from "./assets";

export const NEED_MODELS: ModelName[] = ["house"];
export const NEED_HDRS: HdrName[] = [...SETS];
/** each set's photo dome: camera height of the photo, ground radius, rotation (so the best part faces the camera), brightness */
const DOME: Record<SetName, [number, number, number, number]> = {
  town: [1.7, 45, 0, 1], room: [1.5, 7, 0, 1], city: [1.7, 22, 0, 1], door: [1.6, 11, 0, 1], road: [1.7, 30, 0, 1], plant: [1.7, 14, 0, 1], cafe: [1.5, 8, 0, 1],
  garage: [1.7, 18, 0, 1], garden: [1.7, 14, 0, 1], white: [1.6, 8, 0, 1], loft: [1.6, 9, 0, 1], studio: [1.7, 30, 0, 1], xmas: [1.5, 8, 0, 1],
};
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

export class World {
  root = new THREE.Group();
  private pool = new Pool(); private actors: Actor[] = []; private fxs: Fx[] = [];
  private key: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sets = {} as Record<SetName, THREE.Group>;
  private statue!: THREE.Group; private spots: THREE.SpotLight[] = [];
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    const std = (c: string, r = 0.8, mt = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt });
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; p.add(b); return b; };
    const RO = (globalThis as any).__ROT as undefined | Partial<Record<SetName, number>>;
    for (const s of SETS) {
      const G = new THREE.Group(); this.sets[s] = G; R.add(G); const o = at3(s), [h, r, ry, br] = DOME[s];
      const sk = new GroundedSkybox(hdr(s), h, r, 128); sk.position.set(o[0], h - 0.01, o[2]); sk.rotation.y = RO?.[s] ?? ry; ((sk as any).material as THREE.MeshBasicMaterial).color.setScalar(br); G.add(sk);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.6, r * 1.6), new THREE.ShadowMaterial({ opacity: 0.4, color: "#120e0a" })); sc.rotation.x = -Math.PI / 2; sc.position.set(o[0], 0.003, o[2]); sc.receiveShadow = true; G.add(sc);
    }
    // ---- the prairie town: a real house behind him; later the giant red paperclip statue on a concrete plinth ----
    { const G = this.sets.town, o = at3("town");
      inst("house", { s: 1 }, o[0] + 0.5, 0, o[2] - 10, 0, G);
      this.statue = new THREE.Group(); this.statue.position.set(o[0] + 1.6, 0, o[2] - 2.6); G.add(this.statue);
      box(2.2, 0.5, 1.2, std("#b8b4aa", 0.9), 0, 0.25, 0, this.statue);
      const P = [[0.62, 0.78], [0.62, 0.22], [0.5, 0.1], [0.38, 0.22], [0.38, 0.86], [0.5, 0.95], [0.66, 0.86], [0.66, 0.16], [0.5, 0.03], [0.34, 0.16], [0.34, 0.7]];
      const S = 4.2, pts = P.map(([x, y]) => new THREE.Vector3((x - 0.5) * S * 1.0, 0.5 + (1 - y) * S, 0));
      const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.25);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 240, 0.09, 16, false), new THREE.MeshStandardMaterial({ color: "#d81e16", roughness: 0.35, metalness: 0.3 }));
      tube.castShadow = true; tube.rotation.y = 0.35; this.statue.add(tube); }
    // ---- his room: a desk and a chair in front of the loft ----
    { const G = this.sets.room, o = at3("room"); const wd = std("#8a5a34", 0.7), mt = std("#2a2a30", 0.5, 0.6);
      box(1.2, 0.04, 0.6, wd, o[0], 0.74, o[2] + 0.35, G); for (const x of [-0.56, 0.56]) for (const z of [0.1, 0.6]) box(0.04, 0.72, 0.04, mt, o[0] + x, 0.36, o[2] + z, G);
      box(0.12, 0.2, 0.12, std("#3a7a5a", 0.6), o[0] - 0.45, 0.86, o[2] + 0.2, G); }
    // ---- the director's den: shelves full of snow globes ----
    { const G = this.sets.xmas, o = at3("xmas"); const wd = std("#6a4024", 0.7);
      const glass = new THREE.MeshPhysicalMaterial({ color: "#e8f4ff", roughness: 0.05, transmission: 0.85, thickness: 0.05, ior: 1.3 });
      const bases = ["#7a4a2a", "#2a2a30", "#a8782a", "#c8281e"].map((c) => std(c, 0.6)), insides = ["#c8402a", "#3a7a3a", "#f2c21a", "#3a6ac8", "#ffffff"].map((c) => std(c, 0.6));
      for (const sx of [-1.35, 1.35]) { const sh = new THREE.Group(); sh.position.set(o[0] + sx, 0, o[2] - 0.75); G.add(sh);
        box(0.9, 2.1, 0.04, wd, 0, 1.05, -0.17, sh); for (const x of [-0.45, 0.45]) box(0.04, 2.1, 0.36, wd, x, 1.05, 0, sh);
        for (let r = 0; r < 5; r++) { box(0.9, 0.03, 0.36, wd, 0, 0.18 + r * 0.42, 0, sh);
          for (let k = 0; k < 4; k++) { const n = r * 4 + k + (sx > 0 ? 40 : 0), x = -0.32 + k * 0.21, y = 0.2 + r * 0.42;
            box(0.1, 0.05, 0.1, bases[n % 4], x, y + 0.025, 0, sh); const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), glass); b.position.set(x, y + 0.12, 0); sh.add(b);
            const m = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 6), insides[n % 5]); m.position.set(x, y + 0.1, 0); sh.add(m); } } } }
    // ---- the rock star's stage: two coloured spotlights ----
    { const G = this.sets.studio, o = at3("studio");
      [["#ff4a8a", -2], ["#4a8aff", 2]].forEach(([c, x]) => { const sp = new THREE.SpotLight(c as string, 30, 12, 0.5, 0.5, 1.2); sp.position.set(o[0] + (x as number), 4, o[2] + 2); sp.target.position.set(o[0], 0, o[2]); G.add(sp, sp.target); this.spots.push(sp); }); }

    this.key = new THREE.DirectionalLight("#fff0dc", 2.0); this.key.castShadow = true; this.key.shadow.mapSize.set(4096, 4096); this.key.shadow.radius = 4; this.key.shadow.blurSamples = 16;
    this.hemi = new THREE.HemisphereLight("#e8e4dc", "#5a4a3a", 0.3);
    R.add(this.key, this.key.target, this.hemi);
    void hh;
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
    scene.environment = hdr(set); scene.environmentIntensity = set === "studio" ? 0.4 : 0.55;
    scene.background = new THREE.Color("#101010"); scene.fog = null;
    this.statue.visible = id === 19;
    const tgt = V(c.look[0], Math.max(0, Math.min(c.look[1], 2)), c.look[2]);
    this.key.position.copy(tgt).add(V(3, 8, 5)); this.key.target.position.copy(tgt);
    this.key.color.set(L.sunCol); this.key.intensity = set === "studio" ? 0.5 : 1.4; this.hemi.intensity = 0.3;
    const sc = this.key.shadow.camera, big = 7; sc.left = -big; sc.right = big; sc.top = big; sc.bottom = -big; sc.near = 0.5; sc.far = 40; sc.updateProjectionMatrix();
    this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.02;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    this.spots.forEach((sp, i) => (sp.intensity = 26 + 6 * Math.sin(t * 3 + i * 2)));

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
