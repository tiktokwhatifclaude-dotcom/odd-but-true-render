// "The man who ate an airplane" as one three.js scene: every set far from the others. Real photo domes (Poly Haven
// HDRIs projected on a floor: GroundedSkybox) for the hangar, the doctor's room and the show hall; full 3D rooms for
// the kitchen and the bedroom; the real Cessna 150 (FlightGear) split into its parts so they can come off one by one.
// The flat cast (cast.ts) is placed on top every frame.
import * as THREE from "three";
import { GroundedSkybox } from "three/examples/jsm/objects/GroundedSkybox.js";
import { V } from "./build";
import { LIGHTS } from "./lights";
import { CHAR } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { HANGAR, KITCHEN, LAB, SHOW, BED, HTAB, PILE, wf, shotById, FPS, camAt, planeParts, PartName, GONE22, SetName, smooth, clamp01 } from "./story";
import { inst, hdr, ModelName, HdrName } from "./assets";

export const NEED_MODELS: ModelName[] = ["c150", "kitchen", "bedroom", "crt", "table", "lolly", "glass", "fork", "oil", "tray", "trayPlate", "sglass"];
export const NEED_HDRS: HdrName[] = ["shop", "lab", "hall", "cafe"];

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const cvTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const PARTS: PartName[] = ["lwing", "rwing", "htail", "vtail", "prop", "lwheel", "rwheel", "nwheel", "ldoor", "rdoor", "body"];

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private key: THREE.DirectionalLight; private fill: THREE.DirectionalLight; private hemi: THREE.HemisphereLight; private spot: THREE.SpotLight;
  private sets: Record<SetName, THREE.Group> = { hangar: new THREE.Group(), kitchen: new THREE.Group(), lab: new THREE.Group(), show: new THREE.Group(), bed: new THREE.Group(), paper: new THREE.Group() };
  /** the plane: one pivot group per part (pivot at the part's centre), and its home transform */
  private plane = new THREE.Group(); private part: Record<string, { g: THREE.Group; home: THREE.Vector3 }> = {};
  private heap = new THREE.Group();
  private tray!: THREE.Object3D; private kGlass!: THREE.Object3D; private kFork!: THREE.Object3D; private kLolly: THREE.Object3D[] = [];
  private eatSet = new THREE.Group(); private tvs: THREE.Object3D[] = []; private cone!: THREE.Mesh;
  /** kitchen table top centre (world) and the bed */
  kTable = new THREE.Vector3(); bedTop = new THREE.Vector3();
  /** 3D debris pool: little shards that fly out of the mouth (or sparks off the saw cuts) */
  private shards: THREE.Mesh[] = []; private shardMat: Record<string, THREE.Material> = {};
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    for (const s of Object.values(this.sets)) R.add(s);
    const std = (c: string, r = 0.8, mt = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt });
    /** a photo dome with a flat floor at y = 0 + an invisible floor that catches the shadows */
    const dome = (h: HdrName, at: number[], height: number, radius: number, parent: THREE.Group, rotY = 0) => {
      const sk = new GroundedSkybox(hdr(h), height, radius, 128); sk.position.set(at[0], at[1] + height - 0.01, at[2]); sk.rotation.y = rotY; parent.add(sk);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(radius * 1.6, radius * 1.6), new THREE.ShadowMaterial({ opacity: 0.5, color: "#1a1410" }));
      sc.rotation.x = -Math.PI / 2; sc.position.set(at[0], at[1] + 0.003, at[2]); sc.receiveShadow = true; parent.add(sc);
    };

    // ======== the hangar ========
    { const G = this.sets.hangar;
      dome("shop", HANGAR, 1.9, 60, G, (globalThis as any).__ROT ?? 4.71);
      // the Cessna: measured, turned nose +z, split by part (mesh names "part|material")
      const src = inst("c150", { s: 1 }, 0, 0, 0, 0); src.updateMatrixWorld(true);
      const pc = new THREE.Box3(), bc = new THREE.Box3();
      src.traverse((o) => { const me = o as THREE.Mesh; if (!me.isMesh) return; const k = me.name.split("|")[0]; (k === "prop" ? pc : bc).expandByObject(me); });
      const pcen = pc.getCenter(V(0, 0, 0)), bcen = bc.getCenter(V(0, 0, 0));
      const yaw = Math.atan2(pcen.x - bcen.x, pcen.z - bcen.z); // the nose direction in model space
      const turn = new THREE.Group(); turn.rotation.y = -yaw; turn.add(src); turn.updateMatrixWorld(true);
      const all = new THREE.Box3().setFromObject(turn), cen = all.getCenter(V(0, 0, 0));
      turn.position.set(-cen.x, -all.min.y, -cen.z); turn.updateMatrixWorld(true);
      const meshes: THREE.Mesh[] = []; turn.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
      for (const k of PARTS) { const g = new THREE.Group(); this.plane.add(g); this.part[k] = { g, home: V(0, 0, 0) }; }
      const pb: Record<string, THREE.Box3> = {}; for (const k of PARTS) pb[k] = new THREE.Box3();
      for (const me of meshes) { const k = (me.name.split("|")[0] || "body") as PartName; pb[k in pb ? k : "body"].expandByObject(me); }
      for (const k of PARTS) { const c = pb[k].isEmpty() ? V(0, 0, 0) : pb[k].getCenter(V(0, 0, 0)); this.part[k].home.copy(c); this.part[k].g.position.copy(c); }
      for (const me of meshes) { const k = (me.name.split("|")[0] || "body") as PartName, P = this.part[k in this.part ? k : "body"];
        const m = me.matrixWorld.clone(); me.removeFromParent(); m.premultiply(new THREE.Matrix4().makeTranslation(-P.home.x, -P.home.y, -P.home.z)); m.decompose(me.position, me.quaternion, me.scale); P.g.add(me);
        me.castShadow = true; me.receiveShadow = true;
        (Array.isArray(me.material) ? me.material : [me.material]).forEach((mm) => { const s = mm as THREE.MeshStandardMaterial; s.roughness = 0.45; s.metalness = s.transparent ? 0 : 0.15; }); }
      this.plane.position.set(...HANGAR); G.add(this.plane);
      // the eating table: plate of metal bits, the oil bottle, a glass of water
      this.eatSet.position.set(HANGAR[0] + HTAB[0], 0, HANGAR[2] + HTAB[2]); G.add(this.eatSet);
      inst("table", { h: 0.76 }, 0, 0, 0, 0, this.eatSet);
      { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.018, 48), std("#f4f1ea", 0.3)); pl.position.set(0.02, 0.769, 0.08); pl.castShadow = true; pl.receiveShadow = true; this.eatSet.add(pl); }
      const alu = std("#b8bec6", 0.35, 0.9);
      for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(i % 3 ? new THREE.BoxGeometry(0.03 + 0.02 * hh(i, 1), 0.006, 0.02 + 0.015 * hh(i, 2)) : new THREE.CylinderGeometry(0.006, 0.006, 0.035, 10), alu);
        b.position.set(0.02 + 0.09 * (hh(i, 3) - 0.5), 0.775 + 0.004 * i / 9, 0.08 + 0.09 * (hh(i, 4) - 0.5)); b.rotation.set(i % 3 ? 0 : Math.PI / 2, hh(i, 5) * 6, 0); b.castShadow = true; this.eatSet.add(b); }
      inst("oil", { h: 0.24 }, -0.24, 0.76, -0.05, 0.3, this.eatSet);
      const wg = inst("sglass", { h: 0.14 }, 0.26, 0.76, -0.02, 0, this.eatSet);
      wg.traverse((o) => { const me = o as THREE.Mesh; if (me.isMesh) me.material = new THREE.MeshPhysicalMaterial({ color: "#dff2fb", roughness: 0.05, transmission: 0.9, transparent: true, opacity: 0.55, thickness: 0.01 }); });
      const water = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.026, 0.08, 24), new THREE.MeshPhysicalMaterial({ color: "#bfe4f5", roughness: 0.05, transparent: true, opacity: 0.45 })); water.position.set(0.26, 0.8, -0.02); this.eatSet.add(water);
      // the heap: a mountain of scrap from a second copy of the plane's parts and TVs, tumbled together
      this.heap.position.set(HANGAR[0] + PILE[0], 0, HANGAR[2] + PILE[2]); G.add(this.heap);
      for (let i = 0; i < 22; i++) { const k = PARTS[i % PARTS.length]; if (k === "body" && i > 11) continue;
        const c = this.part[k].g.clone(true); const a = hh(i, 1) * Math.PI * 2, r = 0.4 + 2.2 * hh(i, 2) * (1 - i / 30);
        c.position.set(r * Math.cos(a), 0.3 + 2.4 * (1 - r / 2.8) * hh(i, 3), r * Math.sin(a)); c.rotation.set(hh(i, 4) * 2 - 1, hh(i, 5) * 6, hh(i, 6) * 2 - 1); c.scale.setScalar(k === "body" ? 0.55 : 0.8); this.heap.add(c); }
      for (let i = 0; i < 6; i++) inst("crt", { h: 0.4 }, 1.6 * Math.cos(i * 1.1), 0.2 * hh(i, 7), 1.6 * Math.sin(i * 1.1) + 0.6, i, this.heap).rotation.z = hh(i, 8) - 0.5;
    }

    // ======== the kitchen ========
    { const G = this.sets.kitchen, k = inst("kitchen", { s: 1 }, 0, 0, 0, 0); k.updateMatrixWorld(true);
      const top = k.getObjectByName("Tabletop"), tb = new THREE.Box3().setFromObject(top ?? k), tc = tb.getCenter(V(0, 0, 0));
      k.position.set(KITCHEN[0] - tc.x, 0, KITCHEN[2] - tc.z); G.add(k); k.updateMatrixWorld(true);
      this.kTable.set(KITCHEN[0], tb.max.y, KITCHEN[2]);
      k.traverse((o) => { const me = o as THREE.Mesh; if (me.isMesh) { me.castShadow = true; me.receiveShadow = true; } });
      const y = tb.max.y;
      // shot 2: the airline meal tray (tray + foil dinner + fork)
      const tr = new THREE.Group(); tr.position.set(KITCHEN[0], y, KITCHEN[2] + 0.45); G.add(tr); this.tray = tr;
      inst("trayPlate", { w: 0.42 }, 0, 0, 0, 0, tr); inst("tray", { w: 0.22 }, -0.06, 0.012, 0, 0, tr); inst("fork", { l: 0.17 }, 0.14, 0.014, 0.02, 0.2, tr);
      // shot 6: a glass and a fork in front of the kid
      this.kGlass = inst("sglass", { h: 0.13 }, KITCHEN[0] + 0.25, y, KITCHEN[2] + 0.68, 0, G);
      this.kGlass.traverse((o) => { const me = o as THREE.Mesh; if (me.isMesh) me.material = new THREE.MeshPhysicalMaterial({ color: "#dff2fb", roughness: 0.05, transparent: true, opacity: 0.5 }); });
      this.kFork = inst("fork", { l: 0.18 }, KITCHEN[0] - 0.05, y + 0.003, KITCHEN[2] + 0.7, 1.3, G);
      void this.kLolly;
    }

    // ======== the doctor's room (photo dome) ========
    dome("lab", LAB, 1.6, 30, this.sets.lab, 0);

    // ======== the show hall (photo dome) + the spotlight + seven TVs ========
    { const G = this.sets.show; dome("hall", SHOW, 1.7, 34, G, Math.PI);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.5, 7, 48, 1, true), new THREE.MeshBasicMaterial({ color: "#fff2d0", transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      cone.position.set(SHOW[0], 3.5, SHOW[2]); G.add(cone); this.cone = cone;
      const pool = new THREE.Mesh(new THREE.CircleGeometry(1.5, 48), new THREE.MeshBasicMaterial({ color: "#fff0c8", transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending }));
      pool.rotation.x = -Math.PI / 2; pool.position.set(SHOW[0], 0.006, SHOW[2]); G.add(pool);
      // seven TVs stacked 3-2-2 beside him (shot 14)
      const sp: [number, number][] = [[-0.5, 0], [0, 0], [0.5, 0], [-0.25, 1], [0.25, 1], [-0.25, 2], [0.25, 2]];
      sp.forEach(([x, r], i) => { const t = inst("crt", { h: 0.4 }, SHOW[0] - 0.9 + x, 0.4 * r, SHOW[2] - 0.1, 0.05 * (hh(i, 2) - 0.5), G); this.tvs.push(t); });
    }

    // ======== the bedroom ========
    { const G = this.sets.bed, k = inst("bedroom", { s: 1 }, 0, 0, 0, 0); k.updateMatrixWorld(true);
      const m = k.getObjectByName("Matress"), mb = new THREE.Box3().setFromObject(m ?? k), mc = mb.getCenter(V(0, 0, 0));
      k.position.set(BED[0] - mc.x, 0, BED[2] - mc.z); G.add(k); this.bedTop.set(BED[0], mb.max.y, BED[2]);
      k.traverse((o) => { const me = o as THREE.Mesh; if (me.isMesh) { me.castShadow = true; me.receiveShadow = true; } });
    }

    // ---- debris pool ----
    this.shardMat = { metal: std("#c4cad2", 0.3, 0.95), glass: new THREE.MeshPhysicalMaterial({ color: "#e8f6ff", roughness: 0.05, transparent: true, opacity: 0.7 }), wood: std("#9a6a3e", 0.7),
      tv: std("#2a2a2e", 0.5, 0.3), brass: std("#d8b45a", 0.3, 0.95), spark: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffb24a").multiplyScalar(6), toneMapped: true }) };
    const sg = new THREE.TetrahedronGeometry(1, 0);
    for (let i = 0; i < 160; i++) { const m = new THREE.Mesh(sg, this.shardMat.metal); m.castShadow = true; m.visible = false; R.add(m); this.shards.push(m); }
    // ---- lights ----
    this.key = new THREE.DirectionalLight("#fff3e0", 2.6);
    this.key.castShadow = true; this.key.shadow.mapSize.set(4096, 4096); this.key.shadow.radius = 4; this.key.shadow.blurSamples = 16;
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.4);
    this.hemi = new THREE.HemisphereLight("#dfe8ff", "#6a5a40", 0.3);
    this.spot = new THREE.SpotLight("#fff0cc", 0, 16, 0.32, 0.5, 1.2); this.spot.castShadow = true; this.spot.shadow.mapSize.set(2048, 2048);
    R.add(this.key, this.key.target, this.fill, this.fill.target, this.hemi, this.spot, this.spot.target);
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = shotById(id), L = LIGHTS[s.light], set = s.set;
    const BG = (globalThis as any).__BG as undefined | { cam?: { pos: [number, number, number]; look: [number, number, number]; fov: number } };
    const c0 = camAt(id, f), c = BG?.cam ? { ...c0, ...BG.cam, roll: 0 } : c0;
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.03; cam.far = 400; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look);
    for (const [k, g] of Object.entries(this.sets)) g.visible = k === set;
    // ---- light: the set's own photo lights everything; one key light for the shadows ----
    const envOf: Record<SetName, HdrName> = { hangar: "shop", kitchen: "cafe", lab: "lab", show: "hall", bed: "cafe", paper: "shop" };
    scene.environment = hdr(envOf[set]); scene.environmentIntensity = set === "kitchen" || set === "bed" ? 0.7 : 1.0;
    scene.background = new THREE.Color("#202020"); scene.fog = null;
    const tgt = V(c.look[0], Math.max(0, Math.min(c.look[1], 2)), c.look[2]);
    const keyOff = set === "hangar" ? V(5, 12, 6) : set === "show" ? V(2, 10, 5) : V(3, 7, 4);
    this.key.position.copy(tgt).add(keyOff); this.key.target.position.copy(tgt);
    this.key.color.set(L.sunCol); this.key.intensity = set === "hangar" ? 1.6 : set === "show" ? 0.6 : set === "lab" ? 1.2 : 1.4;
    this.fill.position.copy(tgt).add(V(-6, 4, 3)); this.fill.target.position.copy(tgt); this.fill.intensity = 0.35;
    this.hemi.intensity = 0.25;
    const big = set === "hangar" && (id === 3 || id === 19 || id === 22 || id === 23 || id === 24 || id === 18) ? 12 : 5;
    const sc = this.key.shadow.camera; sc.left = -big; sc.right = big; sc.top = big; sc.bottom = -big; sc.near = 0.5; sc.far = 60; sc.updateProjectionMatrix();
    this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.02;
    // the stage spotlight
    const onStage = set === "show"; this.spot.intensity = onStage ? 60 : 0; this.spot.position.set(SHOW[0] + 0.3, 7, SHOW[2] + 0.6); this.spot.target.position.set(SHOW[0], 0, SHOW[2]);
    this.cone.visible = onStage && id !== 26;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);

    // ---- the plane: which parts are on, where ----
    { const want = planeParts(id, f);
      this.plane.visible = set === "hangar" && (want !== null || id === 19);
      for (const k of PARTS) { const P = this.part[k]; P.g.position.copy(P.home); P.g.rotation.set(0, 0, 0); P.g.visible = want ? want.includes(k) : id === 19; }
      if (id === 19) { // sawn apart: the parts laid out on the floor around the fuselage
        const lay: Record<string, [number, number, number, number]> = { lwing: [-4.6, 0.12, 0.8, 0.1], rwing: [4.6, 0.12, -0.6, -0.08], htail: [-2.2, 0.15, -5.2, 0.5], vtail: [2.6, 0.25, -5.0, 0],
          prop: [1.8, 0.05, 4.6, 0], lwheel: [-2.6, 0.3, 3.2, 0], rwheel: [3.4, 0.3, 2.4, 0], nwheel: [-1.2, 0.25, 4.8, 0], ldoor: [-3.4, 0.05, -2.2, 0], rdoor: [3.6, 0.05, -2.6, 0] };
        for (const [k, [x, y, z, r]] of Object.entries(lay)) { const P = this.part[k].g; P.position.set(x, y, z); P.rotation.set(k.includes("door") || k === "prop" ? -Math.PI / 2 : 0, r, k === "vtail" ? Math.PI / 2 : 0); }
        const B = this.part.body.g; B.position.y = this.part.body.home.y - 0.55; B.rotation.z = 0.06; // the fuselage on its belly
      }
      if (id === 22) for (const [k, g] of GONE22) { const q = f - g; if (q >= -4 && q < 0) this.part[k].g.scale.setScalar(1 - 0.04 * (q + 4)); else this.part[k].g.scale.setScalar(1); }
      if (id === 23) { const P = this.part.rwheel.g; P.position.set(0.4, this.part.rwheel.home.y, 1.2); }
    }
    this.heap.visible = id === 24;
    this.eatSet.visible = id === 20 || id === 21;
    // ---- the kitchen props ----
    { const sl = id === 2 ? smooth((f - (wf(9) - 2)) / 9) : 0; this.tray.visible = id === 2; this.tray.position.x = KITCHEN[0] - 1.6 * sl * sl; this.tray.position.z = KITCHEN[2] + 0.45; this.tray.rotation.y = 0.4 * sl;
      this.kGlass.visible = id === 6 && f < wf(24); this.kFork.visible = id === 6 && f < wf(26); }
    this.tvs.forEach((tv) => { tv.visible = id === 14; });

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
    { let n = 0; this.shards.forEach((m) => (m.visible = false));
      for (const b of st.bits) { const sp = b.kind === "spark", cnt = sp ? 10 : b.kind === "brass" && b.seed === 7 ? 14 : 9, life = sp ? 18 : 22; if (b.q < 0 || b.q > life) continue;
        for (let j = 0; j < cnt && n < this.shards.length; j++) { const m = this.shards[n++], r = (s: number) => hh(b.seed * 31 + j * 7, s), tt = b.q / FPS;
          const vx = (r(1) - 0.5) * (sp ? 5 : 1.6), vy = (sp ? 1.5 : 0.6) + r(2) * (sp ? 3 : 1.2), vz = (r(3) - 0.2) * (sp ? 5 : 1.4);
          const y = Math.max(0.01, b.y + vy * tt - 4.9 * tt * tt);
          m.position.set(b.x + vx * tt, y, b.z + vz * tt); m.rotation.set(r(4) * 6 + b.q * 0.6, r(5) * 6 + b.q * 0.4, 0);
          const s = sp ? 0.035 * (1 - b.q / life) : (b.kind === "brass" ? 0.012 : 0.014) * (0.6 + r(6)); m.scale.set(s, s * (sp ? 0.6 : 0.5), sp ? s * 5 : s);
          if (sp) m.lookAt(m.position.x + vx, m.position.y + vy - 9.8 * tt, m.position.z + vz);
          m.material = this.shardMat[b.kind]; m.visible = true; } } }
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    void clamp01; void cvTex; void LAB; void BED;
    return focus;
  }
}
