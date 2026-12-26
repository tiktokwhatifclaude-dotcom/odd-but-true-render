// "18 years proving he wasn't dead" as one three.js scene: real photo domes (Poly Haven HDRIs on a floor) for the
// land-records office, the village, the cell and the hall, with 3D props: the official's desk, typewriter, towers of
// files, the register, the rubber stamp that slams (DEAD / ALIVE), a ceiling fan, the plot with stakes, the funeral
// portrait with a marigold garland, cell bars, the rally stage + banner + microphone.
import * as THREE from "three";
import { GroundedSkybox } from "three/examples/jsm/objects/GroundedSkybox.js";
import { V } from "./build";
import { LIGHTS } from "./lights";
import { CHAR } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { T3D } from "./assets";
import { OFFICE, FIELD, JAIL, HALL, DESK, wf, shotById, FPS, camAt, SetName, STAMPS, smooth } from "./story";
import { inst, hdr, ModelName, HdrName } from "./assets";

export const NEED_MODELS: ModelName[] = ["table", "typewriter", "bench"];
export const NEED_HDRS: HdrName[] = ["office", "field", "jail", "hall"];

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const cvTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** an old typed register page */
const pageTex = (title: string) => cvTex(512, 680, (g) => {
  g.fillStyle = "#efe6cc"; g.fillRect(0, 0, 512, 680); g.fillStyle = "rgba(120,90,40,0.10)"; for (let i = 0; i < 200; i++) g.fillRect(hh(i, 1) * 512, hh(i, 2) * 680, 3, 3);
  g.fillStyle = "#2a2418"; g.font = "bold 34px Georgia"; g.textAlign = "center"; g.fillText(title, 256, 70);
  g.font = "22px Courier New"; g.textAlign = "left";
  const rows = ["Name: LAL BIHARI", "Village: AMILO", "Land: 1/5 acre", "Status: ________"]; rows.forEach((r, i) => g.fillText(r, 50, 150 + i * 46));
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
  private stamp = new THREE.Group(); private marks: Record<string, THREE.Mesh> = {}; private fan = new THREE.Group(); private plot = new THREE.Group(); private funeral = new THREE.Group();
  private banner!: THREE.Mesh; private banTex: Record<string, THREE.Texture> = {}; private mic = new THREE.Group(); private stagePlat!: THREE.Mesh;
  frame = new THREE.Vector3();
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    for (const s of Object.values(this.sets)) R.add(s);
    const std = (c: string, r = 0.8, mt = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt });
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; p.add(b); return b; };
    const dome = (h: HdrName, at: number[], height: number, radius: number, set: SetName, rotY = 0) => {
      const sk = new GroundedSkybox(hdr(h), height, radius, 128); sk.position.set(at[0], at[1] + height - 0.01, at[2]); sk.rotation.y = rotY; this.sets[set].add(sk);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(radius * 1.6, radius * 1.6), new THREE.ShadowMaterial({ opacity: 0.45, color: "#120e0a" }));
      sc.rotation.x = -Math.PI / 2; sc.position.set(at[0], at[1] + 0.003, at[2]); sc.receiveShadow = true; this.sets[set].add(sc);
    };
    dome("office", OFFICE, 1.6, 12, "office", (globalThis as any).__ROT ?? 0);
    dome("field", FIELD, 1.7, 50, "field", 0);
    dome("jail", JAIL, 1.6, 10, "jail", 0);
    dome("hall", HALL, 1.7, 30, "hall", Math.PI);

    // ======== the office: desk, typewriter, files, the register, the stamp, the fan ========
    { const G = this.sets.office, D = new THREE.Group(); D.position.set(OFFICE[0] + DESK[0], 0, OFFICE[2] + DESK[2]); G.add(D);
      inst("table", { h: 0.78 }, 0, 0, 0, Math.PI / 2, D);
      inst("typewriter", { w: 0.4 }, -0.3, 0.78, 0.0, 0.25, D);
      const manila = new THREE.MeshStandardMaterial({ map: cvTex(128, 64, (g) => { g.fillStyle = "#c9a96a"; g.fillRect(0, 0, 128, 64); g.fillStyle = "#efe6cc"; for (let i = 0; i < 6; i++) g.fillRect(0, 6 + i * 9, 128, 3); g.fillStyle = "#8a5a2a"; g.fillRect(0, 0, 128, 4); }), roughness: 0.9 });
      const tower = (x: number, y: number, z: number, n: number, p: THREE.Object3D) => { for (let i = 0; i < n; i++) { const b = box(0.32, 0.045, 0.24, manila, x + 0.02 * (hh(i + x * 10, 1) - 0.5), y + 0.0225 + i * 0.046, z + 0.02 * (hh(i + z * 10, 2) - 0.5), p); b.rotation.y = 0.12 * (hh(i, 3) - 0.5); } };
      tower(-0.68, 0.78, -0.2, 7, D); tower(0.55, 0.78, -0.22, 4, D); tower(-0.75, 0, -0.9, 18, G); tower(-1.15, 0, -0.75, 24, G); tower(1.2, 0, -1.0, 14, G); tower(0.9, 0, -1.25, 20, G);
      // the open register with its page; the stamp marks land on it
      const reg = box(0.34, 0.03, 0.26, std("#5a2a1e", 0.7), 0.02, 0.795, 0.12, D);
      const page = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), new THREE.MeshStandardMaterial({ map: pageTex("LAND RECORD"), roughness: 0.95 })); page.rotation.set(-Math.PI / 2, 0, 0); page.position.set(0.02, 0.812, 0.12); D.add(page); void reg;
      for (const [w, col] of [["DEAD", "#c0241c"], ["ALIVE", "#1f8a3a"]] as const) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), new THREE.MeshBasicMaterial({ map: markTex(w, col), transparent: true, depthWrite: false }));
        m.rotation.set(-Math.PI / 2, 0, 0); m.position.set(0.02, 0.814, 0.18); m.visible = false; D.add(m); this.marks[w] = m; }
      // the rubber stamp: a turned wooden handle on a block
      const hdl = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.09, 20), std("#6a3a1e", 0.5)); hdl.position.y = 0.075; this.stamp.add(hdl);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.026, 20, 14), std("#6a3a1e", 0.5)); knob.position.y = 0.125; this.stamp.add(knob);
      const blk = box(0.07, 0.025, 0.05, std("#2a2a2a", 0.6), 0, 0.02, 0, this.stamp); void blk;
      this.stamp.traverse((o) => { (o as THREE.Mesh).castShadow = true; }); D.add(this.stamp);
      // the ceiling fan
      this.fan.position.set(OFFICE[0], 2.55, OFFICE[2] - 0.3); G.add(this.fan);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 10), std("#3a3a3a", 0.5, 0.6)); rod.position.y = 0.25; this.fan.add(rod);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 24), std("#4a4a46", 0.5, 0.6)); this.fan.add(hub);
      for (let i = 0; i < 3; i++) { const bl = box(0.6, 0.01, 0.11, std("#d8d2c0", 0.7), 0.36, -0.02, 0, new THREE.Group()); const arm = new THREE.Group(); arm.rotation.y = (i * Math.PI * 2) / 3; arm.add(bl); bl.rotation.x = 0.12; this.fan.add(arm); }
    }
    // ======== the village: his tiny plot / his funeral ========
    { const G = this.sets.field; this.plot.position.set(...FIELD); G.add(this.plot);
      const wood = std("#7a5a3a", 0.9), rope = new THREE.LineBasicMaterial({ color: "#d8c8a0" });
      const st: [number, number][] = [[-0.8, -0.6], [0.8, -0.6], [0.8, 0.6], [-0.8, 0.6]];
      for (const [x, z] of st) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 8), wood); s.position.set(x, 0.25, z); s.castShadow = true; this.plot.add(s); }
      this.plot.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(st.map(([x, z]) => V(x, 0.42, z))), rope));
      const soil = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), std("#6a4a30", 1)); soil.rotation.x = -Math.PI / 2; soil.position.y = 0.006; soil.receiveShadow = true; this.plot.add(soil);
      const sign = box(0.5, 0.3, 0.02, new THREE.MeshStandardMaterial({ map: cvTex(256, 160, (g) => { g.fillStyle = "#e8dcc0"; g.fillRect(0, 0, 256, 160); g.fillStyle = "#3a2a1a"; g.font = "bold 40px Georgia"; g.textAlign = "center"; g.fillText("1/5 ACRE", 128, 70); g.font = "26px Georgia"; g.fillText("(TINY)", 128, 115); }) }), 0.9, 0.75, 0.62, this.plot);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 8), wood); post.position.set(0.9, 0.3, 0.6); this.plot.add(post); void sign;
      // the funeral: a draped table, the portrait frame (his own card stands inside it), a marigold garland, flowers
      this.funeral.position.set(FIELD[0] - 0.3, 0, FIELD[2] - 0.4); G.add(this.funeral);
      box(1.2, 0.74, 0.6, std("#f2efe6", 0.9), 0, 0.37, 0, this.funeral);
      { // the front of the table cloth: a painted funeral banner, so it reads at a glance
        const t = cvTex(512, 256, (g) => { g.fillStyle = "#f4efe2"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#7a1a1a"; g.fillRect(0, 0, 512, 22); g.fillRect(0, 234, 512, 22);
          g.fillStyle = "#1d1a16"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 92px Georgia, serif"; g.fillText("R.I.P.", 256, 92); g.font = "bold 50px Georgia, serif"; g.fillText("LAL BIHARI", 256, 172); });
        const fr = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.58), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 })); fr.position.set(0, 0.4, 0.302); this.funeral.add(fr);
        // two lit candles
        for (const x of [-0.27, 0.27]) { const cd = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 14), std("#f6f0dc", 0.6)); cd.position.set(x, 0.82, 0.18); this.funeral.add(cd);
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.2, 0.6) })); fl.scale.set(1, 1.8, 1); fl.position.set(x, 0.93, 0.18); this.funeral.add(fl);
          const gl = new THREE.PointLight("#ffb04a", 0.25, 1.2); gl.position.set(x, 0.95, 0.22); this.funeral.add(gl); } }
      const fw = std("#3a2416", 0.6), fy = 0.74, H = 0.75, Wd = 0.5; this.frame.set(FIELD[0] - 0.3, fy + 0.04, FIELD[2] - 0.45);
      box(Wd + 0.08, 0.05, 0.04, fw, 0, fy + 0.025, -0.05, this.funeral); box(Wd + 0.08, 0.05, 0.04, fw, 0, fy + H + 0.025, -0.05, this.funeral);
      box(0.05, H + 0.05, 0.04, fw, -Wd / 2 - 0.015, fy + H / 2 + 0.025, -0.05, this.funeral); box(0.05, H + 0.05, 0.04, fw, Wd / 2 + 0.015, fy + H / 2 + 0.025, -0.05, this.funeral);
      const back = new THREE.Mesh(new THREE.PlaneGeometry(Wd, H), std("#d8d0bc", 1)); back.position.set(0, fy + H / 2 + 0.025, -0.075); this.funeral.add(back);
      const mari = new THREE.InstancedMesh(new THREE.SphereGeometry(0.024, 10, 8), std("#f08a12", 0.85), 90), m = new THREE.Matrix4();
      for (let i = 0; i < 90; i++) { const u = i / 89, a = Math.PI * (0.05 + 0.9 * u); m.makeTranslation(Math.cos(a) * (Wd / 2 + 0.05), fy + H + 0.06 - Math.sin(a) * H * 0.85, -0.02 + 0.01 * Math.sin(i)); mari.setMatrixAt(i, m); }
      mari.castShadow = true; this.funeral.add(mari);
      for (const x of [-0.45, 0.45]) { const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.12, 16), std("#8a4a2a", 0.8)); pot.position.set(x, 0.8, 0.1); this.funeral.add(pot);
        const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 10, 8), std("#f6c21a", 0.8), 14); for (let i = 0; i < 14; i++) { m.makeTranslation(x + 0.08 * (hh(i, 1) - 0.5), 0.9 + 0.08 * hh(i, 2), 0.1 + 0.08 * (hh(i, 3) - 0.5)); fl.setMatrixAt(i, m); } this.funeral.add(fl); }
    }
    // ======== the cell: bars + a bench ========
    { const G = this.sets.jail, bar = std("#2c2c2e", 0.4, 0.8);
      for (let i = -8; i <= 8; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 2.4, 10), bar); b.position.set(JAIL[0] + i * 0.13, 1.2, JAIL[2] + 0.35); b.castShadow = true; G.add(b); }
      for (const y of [0.15, 1.05, 2.3]) box(2.3, 0.05, 0.05, bar, JAIL[0], y, JAIL[2] + 0.35, G);
      inst("bench", { w: 1.3 }, JAIL[0] + 0.1, 0, JAIL[2] - 0.9, 0, G);
    }
    // ======== the hall: stage, banner, microphone ========
    { const G = this.sets.hall;
      this.stagePlat = box(4, 0.45, 2.2, std("#6a4a30", 0.8), HALL[0], 0.225, HALL[2] - 0.6, G);
      this.banTex.vote = bannerTex("VOTE LAL BIHARI", "(the dead man)", "#b5281e"); this.banTex.club = bannerTex("ASSOCIATION OF", "DEAD PEOPLE", "#2a3a5a");
      this.banner = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.0), new THREE.MeshStandardMaterial({ map: this.banTex.vote, roughness: 0.9, side: THREE.DoubleSide })); this.banner.position.set(HALL[0], 2.75, HALL[2] - 1.6); G.add(this.banner);
      for (const x of [-1.75, 1.75]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.3, 8), std("#5a3a22", 0.8)); p.position.set(HALL[0] + x, 1.65, HALL[2] - 1.6); G.add(p); }
      const met = std("#202022", 0.35, 0.8); this.mic.position.set(HALL[0] + 0.22, 0.45, HALL[2] - 0.12); G.add(this.mic);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.35, 10), met); pole.position.y = 0.675; this.mic.add(pole);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 24), met); base.position.y = 0.01; this.mic.add(base);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), std("#3a3a3c", 0.4, 0.7)); head.position.set(0, 1.38, 0.03); this.mic.add(head);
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
    scene.environment = hdr(set); scene.environmentIntensity = set === "field" ? 0.9 : 0.85; scene.background = new THREE.Color("#202020"); scene.fog = null;
    const tgt = V(c.look[0], Math.max(0, Math.min(c.look[1], 2)), c.look[2]);
    this.key.position.copy(tgt).add(set === "field" ? V(5, 10, 6) : V(2.5, 6, 4)); this.key.target.position.copy(tgt);
    this.key.color.set(L.sunCol); this.key.intensity = set === "field" ? 1.8 : set === "jail" ? 0.9 : 1.2; this.hemi.intensity = 0.25;
    const sc = this.key.shadow.camera, big = set === "field" || set === "hall" ? 8 : 4; sc.left = -big; sc.right = big; sc.top = big; sc.bottom = -big; sc.near = 0.5; sc.far = 40; sc.updateProjectionMatrix();
    this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.02;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);

    // ---- the stamp: hovers, slams down on its frame, lifts; the mark stays on the page ----
    { let y = 0.32, mark: string | null = null; this.stamp.visible = set === "office";
      for (const [z, sid, w] of STAMPS) { if (sid !== id) continue; const q = f - z;
        if (q >= -8 && q < 0) y = 0.82 + 0.25 * smooth(-q / 8) ** 0.5; else if (q >= 0 && q < 3) y = 0.8; else if (q >= 3 && q < 12) y = 0.8 + 0.3 * smooth((q - 3) / 9); else if (q >= 12) y = 1.1;
        if (q >= 0) mark = w; }
      const m0 = this.marks.DEAD, m1 = this.marks.ALIVE;
      const deadOn = id === 2 || id === 3 || id === 6 || id === 7 || id === 10 || id === 12 || (id === 13 && mark !== "ALIVE") || mark === "DEAD";
      m0.visible = deadOn && !(id === 13 && mark === "ALIVE"); m1.visible = id === 13 && mark === "ALIVE";
      this.stamp.position.set(0.12, y - 0.78, 0.22); if (!STAMPS.some(([, sid]) => sid === id)) this.stamp.position.set(0.3, 0.02, 0.0);
      this.stamp.position.y += 0.78; }
    this.fan.rotation.y = f * 0.35;
    this.plot.visible = id === 4 || id === 5; this.funeral.visible = id === 11;
    (this.banner.material as THREE.MeshStandardMaterial).map = id === 9 ? this.banTex.vote : this.banTex.club; this.mic.visible = id === 9;

    // ---- test: a real 3D character in place of the toon card (input prop t3d) ----
    if (T3D) { const T = T3D, sc0 = (this as any).t3; if (!sc0) { const m = new THREE.AnimationMixer(T.scene); const k = (globalThis as any).__T3D === "robot" ? "Wave" : "Idle";
        const clip = T.anims.find((a) => a.name === k) ?? T.anims[0]; m.clipAction(clip).play(); this.sets.office.add(T.scene);
        const bb = new THREE.Box3().setFromObject(T.scene), hgt = bb.max.y - bb.min.y; T.scene.scale.setScalar(((globalThis as any).__T3D === "robot" ? 1.45 : 1.75) / hgt); (this as any).t3 = m; }
      const m = (this as any).t3 as THREE.AnimationMixer; m.setTime(t);
      T.scene.position.set(OFFICE[0] + 0.42, 0, OFFICE[2] + 0.42); T.scene.lookAt(cam.position.x, 0, cam.position.z); if ((globalThis as any).__T3D === "soldier") T.scene.rotateY(Math.PI);
      T.scene.visible = set === "office"; }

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
    void wf; void JAIL; void HALL;
    return focus;
  }
}
