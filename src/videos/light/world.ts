// "Struck by lightning seven times" as one three.js scene: real photo domes (Poly Haven HDRIs on a floor,
// GroundedSkybox) darkened for the storm, the 3D props (fire tower, jeep, house, desk, bucket, pond, kitchen),
// realistic 3D lightning (bolt.ts) with the flash lighting the whole set, rain, the storm cloud that follows him.
import * as THREE from "three";
import { GroundedSkybox } from "three/examples/jsm/objects/GroundedSkybox.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { V } from "./build";
import { LIGHTS } from "./lights";
import { CHAR } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { walk11At, LOOPZAP, FIELD, HILLS, ROAD, YARD, STATION, POND, KITCHEN, TOWER, ROY, RUN12, run2At, wf, shotById, FPS, camAt, SetName, ZAPS, SHEETS, smooth, clamp01 } from "./story";
import { inst, hdr, ModelName, HdrName } from "./assets";
import { Bolt, flick } from "./bolt";
import { Flame, Smoke } from "./flame";

export const NEED_MODELS: ModelName[] = ["jeep", "house", "mailbox", "typewriter", "table", "fences", "drygrass", "kitchen"];
export const NEED_HDRS: HdrName[] = ["field", "hills", "road", "station", "forest"];

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const cvTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const add3 = (a: number[], b: number[]) => V(a[0] + b[0], a[1] + b[1], a[2] + b[2]);
/** a soft storm-cloud puff (dark grey, feathered) */
const puffTex = (seed: number) => cvTex(512, 320, (g) => {
  for (let i = 0; i < 160; i++) { const u = hh(seed * 97 + i, 1), x = 40 + 432 * u, top = 150 - 70 * Math.sin(u * Math.PI), y = top + 120 * Math.pow(hh(seed * 97 + i, 2), 0.7), r = 18 + 46 * hh(seed * 97 + i, 3);
    const lit = 1 - (y - top) / 140, v = Math.round(70 + 70 * lit + 20 * hh(i, 4));
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${v},${v + 3},${v + 10},0.22)`); gr.addColorStop(1, `rgba(${v},${v + 3},${v + 10},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
});
/** an overcast lid over the photo dome: grey, opaque near the zenith, fading to nothing at the horizon */
const capGeo = (() => { const g = new THREE.SphereGeometry(45, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2); const pos = g.getAttribute("position") as THREE.BufferAttribute, col: number[] = [];
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 45, a = Math.min(1, Math.max(0, (y - 0.03) / 0.35)); col.push(1, 1, 1, 0.88 * a); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 4)); return g; })();
export class World {
  root = new THREE.Group();
  private pool = new Pool(); private actors: Actor[] = []; private fxs: Fx[] = [];
  private key: THREE.DirectionalLight; private hemi: THREE.HemisphereLight; private flash: THREE.PointLight; private fire: THREE.PointLight;
  private sets: Record<SetName, THREE.Group> = { field: new THREE.Group(), hills: new THREE.Group(), road: new THREE.Group(), yard: new THREE.Group(), station: new THREE.Group(), pond: new THREE.Group(), kitchen: new THREE.Group() };
  private domes: Partial<Record<SetName, THREE.Mesh>> = {};
  private bolt: Bolt; private flame!: Flame; private smoke!: Smoke; private towerFire: THREE.MeshBasicMaterial[] = []; private jeep!: THREE.Group;
  private cloud3d = new THREE.Group(); private cloud = new THREE.Group(); private cloudSpr: THREE.Sprite[] = []; private cap!: THREE.Mesh;
  private rain!: THREE.LineSegments; private rainBase!: Float32Array;
  private bucketDesk!: THREE.Group; private bucketField!: THREE.Group; private bucketWalk!: THREE.Group; private rod!: THREE.Group; private rodLine!: THREE.Line;
  kTable = new THREE.Vector3(); private kGlow: THREE.MeshStandardMaterial[] = [];
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    for (const s of Object.values(this.sets)) R.add(s);
    const std = (c: string, r = 0.8, mt = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt });
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; p.add(b); return b; };
    const dome = (h: HdrName, at: number[], height: number, radius: number, set: SetName, rotY = 0) => {
      const sk = new GroundedSkybox(hdr(h), height, radius, 128); sk.position.set(at[0], at[1] + height - 0.01, at[2]); sk.rotation.y = rotY; this.sets[set].add(sk); this.domes[set] = sk;
      (sk.material as THREE.MeshBasicMaterial).color = new THREE.Color(1, 1, 1);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(radius * 1.6, radius * 1.6), new THREE.ShadowMaterial({ opacity: 0.45, color: "#0e1014" }));
      sc.rotation.x = -Math.PI / 2; sc.position.set(at[0], at[1] + 0.003, at[2]); sc.receiveShadow = true; this.sets[set].add(sc);
    };
    dome("field", FIELD, 1.7, 60, "field", (globalThis as any).__ROT ?? 0);
    dome("hills", HILLS, 1.7, 60, "hills", 0);
    dome("road", ROAD, 1.7, 40, "road", 0);
    dome("hills", YARD, 1.7, 60, "yard", 2.2);
    dome("station", STATION, 1.6, 14, "station", 0);
    dome("forest", POND, 1.7, 30, "pond", 0);

    // ======== the fire tower (hills): four timber legs, braces, a cabin with windows glowing with fire, a roof ========
    { const G = this.sets.hills, T = new THREE.Group(); T.position.set(...TOWER); G.add(T);
      const wood = std("#6a4a30", 0.85), dark = std("#3a2a1e", 0.9), roofM = std("#3a3a3c", 0.7, 0.3);
      const H = 9, s0 = 2.6, s1 = 1.7;
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const a = V(sx * s0, 0, sz * s0), b = V(sx * s1, H, sz * s1), m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, a.distanceTo(b), 8), wood);
        m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); m.castShadow = true; T.add(m); }
      for (let l = 1; l <= 3; l++) { const y = (H * l) / 4, s = s0 + (s1 - s0) * (l / 4);
        for (let k = 0; k < 4; k++) { const b = box(2 * s, 0.12, 0.12, dark, 0, y, 0, T); b.position.set(k === 0 ? 0 : k === 2 ? 0 : (k === 1 ? s : -s), y, k === 0 ? s : k === 2 ? -s : 0); b.rotation.y = k % 2 ? Math.PI / 2 : 0; } }
      // the cabin
      const cab = new THREE.Group(); cab.position.y = H; T.add(cab);
      box(3.8, 0.2, 3.8, dark, 0, 0, 0, cab); box(3.6, 0.9, 3.6, wood, 0, 0.55, 0, cab);
      for (const [x, z, ry] of [[0, 1.79, 0], [0, -1.79, 0], [1.79, 0, Math.PI / 2], [-1.79, 0, Math.PI / 2]] as const) {
        const m = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff8a2a").multiplyScalar(3), toneMapped: false }); this.towerFire.push(m);
        const w = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.0), m); w.position.set(x, 1.5, z); w.rotation.y = ry; cab.add(w);
        const w2 = w.clone(); w2.rotation.y = ry + Math.PI; cab.add(w2); }
      for (const [x, z] of [[-1.75, -1.75], [1.75, -1.75], [1.75, 1.75], [-1.75, 1.75]]) box(0.14, 1.2, 0.14, dark, x, 1.6, z, cab);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.9, 1.2, 4), roofM); roof.position.y = 2.8; roof.rotation.y = Math.PI / 4; roof.castShadow = true; cab.add(roof);
      // the stairs zig-zag up one side
      for (let i = 0; i < 6; i++) { const st = box(0.9, 0.08, 2.6, dark, 2.4 - i * 0.08, 0.75 + i * 1.4, i % 2 ? 0.6 : -0.6, T); st.rotation.x = (i % 2 ? -1 : 1) * 0.5; }
    }
    // ======== density: real 3D pine trees (bark trunk + whorls of needle branches), rocks, around the outdoor sets ========
    { const barkM = new THREE.MeshStandardMaterial({ map: cvTex(128, 512, (g) => { g.fillStyle = "#4a382a"; g.fillRect(0, 0, 128, 512); for (let i = 0; i < 260; i++) { const x = hh(i, 1) * 128, y = hh(i, 2) * 512, v = 40 + 50 * hh(i, 3); g.fillStyle = `rgb(${v + 20},${v + 8},${v - 6})`; g.fillRect(x, y, 2 + 5 * hh(i, 4), 10 + 40 * hh(i, 5)); } }), roughness: 0.95 });
      const needleTex = cvTex(512, 256, (g) => { const twig = (x0: number, y0: number, len: number, ang: number, w: number, depth: number) => {
          const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len; g.strokeStyle = "#3a2c1e"; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
          for (let t = 0.05; t < 1; t += 0.018) { const px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t, nl = (depth ? 16 : 24) * (1.1 - 0.6 * t);
            for (const sd of [-1, 1]) { const a2 = ang + sd * (0.75 + 0.35 * hh(Math.floor(t * 999), x0)), v = hh(Math.floor(t * 777) + sd, y0); g.strokeStyle = `rgb(${28 + 30 * v},${58 + 40 * v},${24 + 18 * v})`; g.lineWidth = 2;
              g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a2) * nl, py + Math.sin(a2) * nl); g.stroke(); } }
          if (depth) for (let k = 1; k < 6; k++) { const t = k / 6.5; twig(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, len * (0.42 - 0.05 * k), ang + (k % 2 ? 0.7 : -0.7), w * 0.5, 0); } };
        twig(4, 128, 490, 0, 5, 1); });
      const needleM = new THREE.MeshStandardMaterial({ map: needleTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85, vertexColors: true });
      const rockM = new THREE.MeshStandardMaterial({ color: "#4e4a43", roughness: 0.96 });
      const jitter = (g: THREE.BufferGeometry, k: number, seed: number) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = 1 + k * (hh(Math.round(p.getX(i) * 50) + Math.round(p.getY(i) * 70) * 31 + Math.round(p.getZ(i) * 90) * 17, seed) - 0.5); p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); } g.computeVertexNormals(); return g; };
      const build = (G: THREE.Object3D) => { const nd: THREE.BufferGeometry[] = [], tk: THREE.BufferGeometry[] = [];
        const pine = (x: number, z: number, h: number, seed: number) => { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
          const tr = new THREE.CylinderGeometry(h * 0.004, h * 0.026, h, 10, 1); tr.translate(x, h / 2, z); tk.push(tr);
          const tint = new THREE.Color().setHSL(0.27 + 0.04 * hh(seed, 1), 0.35 + 0.2 * hh(seed, 2), 0.32 + 0.12 * hh(seed, 3));
          const lv = 10 + Math.floor(3 * hh(seed, 4));
          for (let i = 0; i < lv; i++) { const u = i / lv, y = h * (0.22 + 0.78 * u), len = h * 0.3 * Math.pow(1 - u, 0.85) + 0.35, nb = u > 0.85 ? 5 : 10;
            for (let k = 0; k < nb; k++) { const ang = (k / nb) * 6.283 + hh(i * 13 + k, seed) * 0.8 + i * 0.7, droop = -0.25 - 0.35 * (1 - u) - 0.15 * hh(k, seed + i);
              for (const flat of [true, false]) { const pg = new THREE.PlaneGeometry(len, len * 0.62); pg.translate(len / 2, 0, 0); if (flat) pg.rotateX(-Math.PI / 2);
                e.set(0, ang, droop, "YZX"); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)); pg.applyMatrix4(m4);
                const sh = (0.75 + 0.3 * u) * (0.9 + 0.2 * hh(k, i)), c: number[] = []; for (let v = 0; v < pg.attributes.position.count; v++) c.push(tint.r * 2.2 * sh, tint.g * 2.2 * sh, tint.b * 2.2 * sh);
                pg.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); nd.push(pg); } } } };
        return { pine, done: () => { if (!nd.length) return; const n = new THREE.Mesh(mergeGeometries(nd), needleM), t = new THREE.Mesh(mergeGeometries(tk), barkM); for (const m of [n, t]) { m.castShadow = true; m.receiveShadow = true; G.add(m); } } }; };
      const rock = (x: number, z: number, s: number, seed: number, p: THREE.Object3D) => { const r = new THREE.Mesh(jitter(new THREE.IcosahedronGeometry(s, 2), 0.35, seed), rockM); r.position.set(x, s * 0.12, z); r.scale.set(1.2, 0.55 + 0.2 * hh(seed, 3), 1); r.rotation.y = hh(seed, 5) * 6; r.castShadow = true; r.receiveShadow = true; p.add(r); };
      // understory: bushes (clusters of leafy lumps), ferns (crossed alpha fronds), fallen logs; all merged per set
      const leafM = new THREE.MeshStandardMaterial({ color: "#34502a", roughness: 0.95, vertexColors: true, flatShading: true });
      const fernM = new THREE.MeshStandardMaterial({ map: cvTex(256, 256, (g) => { g.strokeStyle = "#2f4a22"; g.lineWidth = 3; g.beginPath(); g.moveTo(128, 250); g.quadraticCurveTo(132, 120, 128, 8); g.stroke();
          for (let i = 0; i < 26; i++) { const y = 240 - i * 9, l = 70 * Math.sin(Math.PI * (i + 2) / 30); for (const sd of [-1, 1]) { g.fillStyle = `rgb(${50 + 20 * hh(i, sd + 2)},${88 + 30 * hh(i, sd + 3)},${36 + 10 * hh(i, sd)})`; g.beginPath(); g.ellipse(128 + sd * l / 2, y - 4, l / 2, 4.5, sd * -0.25, 0, 7); g.fill(); } } }),
        alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85 });
      const logM = new THREE.MeshStandardMaterial({ map: barkM.map, color: "#8a7a68", roughness: 0.95 });
      const scatter = (G: THREE.Object3D, o: number[], nT: number, nR: number, keep: (x: number, z: number) => boolean, rad: [number, number], seed: number, under = 1) => { const B = build(G);
        const bush: THREE.BufferGeometry[] = [], fern: THREE.BufferGeometry[] = [], logs: THREE.BufferGeometry[] = [];
        const ok = (x: number, z: number) => keep(x, z);
        // big pines in depth (dense far, sparser near), then young pines in front of them
        for (let i = 0, k = 0; i < nT * 8 && k < nT; i++) { const a = hh(i, seed) * 6.283, d = rad[0] + (rad[1] - rad[0]) * Math.pow(hh(i, seed + 1), 0.7), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!ok(x, z)) continue; B.pine(o[0] + x, o[2] + z, 8 + 10 * hh(i, seed + 2), i + seed); k++; }
        for (let i = 0, k = 0; i < nT * 4 && k < nT * 0.5; i++) { const a = hh(i, seed + 20) * 6.283, d = rad[0] * 0.6 + (rad[1] * 0.5) * hh(i, seed + 21), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!ok(x, z)) continue; B.pine(o[0] + x, o[2] + z, 2.2 + 3 * hh(i, seed + 22), i + seed + 500); k++; }
        B.done();
        for (let i = 0, k = 0; i < nR * 6 && k < nR; i++) { const a = hh(i, seed + 5) * 6.283, d = 2.5 + 12 * hh(i, seed + 6), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!ok(x, z)) continue; rock(o[0] + x, o[2] + z, 0.25 + 0.5 * hh(i, seed + 7), i + seed * 3, G); k++; }
        if (!under) return;
        for (let i = 0, k = 0; i < 400 && k < 70 * under; i++) { const a = hh(i, seed + 30) * 6.283, d = 2.2 + 22 * Math.pow(hh(i, seed + 31), 0.8), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!ok(x, z)) continue; k++;
          const s = 0.35 + 0.5 * hh(i, seed + 32), tint = 0.75 + 0.5 * hh(i, seed + 33);
          for (let j = 0; j < 7; j++) { const g = jitter(new THREE.IcosahedronGeometry(s * (0.45 + 0.35 * hh(j, i)), 2), 0.5, i * 7 + j); g.translate(o[0] + x + (hh(j, i + 1) - 0.5) * s * 1.6, s * (0.35 + 0.5 * hh(j, i + 2)), o[2] + z + (hh(j, i + 3) - 0.5) * s * 1.2);
            const c: number[] = []; for (let v = 0; v < g.attributes.position.count; v++) c.push(0.9 * tint, (1.0 + 0.1 * hh(v, j)) * tint, 0.8 * tint); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); bush.push(g); } }
        for (let i = 0, k = 0; i < 500 && k < 120 * under; i++) { const a = hh(i, seed + 40) * 6.283, d = 1.8 + 16 * Math.pow(hh(i, seed + 41), 0.9), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!ok(x, z)) continue; k++;
          const s = 0.5 + 0.5 * hh(i, seed + 42); for (let j = 0; j < 3; j++) { const g = new THREE.PlaneGeometry(0.9 * s, 0.9 * s); g.translate(0, 0.38 * s, 0); g.rotateX(-0.3); g.rotateY(j * 2.1 + hh(i, seed + 43) * 3); g.translate(o[0] + x, 0, o[2] + z); fern.push(g); } }
        for (let i = 0, k = 0; i < 80 && k < 6 * under; i++) { const a = hh(i, seed + 50) * 6.283, d = 4 + 14 * hh(i, seed + 51), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!ok(x, z)) continue; k++;
          const L = 2 + 3 * hh(i, seed + 52), g = new THREE.CylinderGeometry(0.12 + 0.08 * hh(i, 3), 0.16 + 0.1 * hh(i, 4), L, 12); g.rotateZ(Math.PI / 2); g.rotateY(hh(i, seed + 53) * 6.283); g.translate(o[0] + x, 0.15, o[2] + z); logs.push(g); }
        const add = (gs: THREE.BufferGeometry[], m: THREE.Material) => { if (!gs.length) return; const me = new THREE.Mesh(mergeGeometries(gs), m); me.castShadow = true; me.receiveShadow = true; G.add(me); };
        add(bush, leafM); add(fern, fernM); add(logs, logM); };
      // hills: a dense forest all round the trail, the tower clearing and the ridge; keep his path and the camera lanes open
      const T = [TOWER[0] - HILLS[0], TOWER[2] - HILLS[2]];
      const lane = (x: number, z: number) => { const ax = -0.4, az = -3.2, bx = T[0], bz = T[1], vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz, u = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2)); return Math.hypot(x - ax - u * vx, z - az - u * vz) < 3.2 + 3 * u; };
      const hillsKeep = (x: number, z: number) => !lane(x, z) && !(Math.abs(x - 0.1) < 2.2 && z > -5 && z < 7) && !(Math.abs(x) < 6 && Math.abs(z) < 1.6) && Math.hypot(x - T[0], z - T[1]) > 4.5 && !(x > -12 && x < 4 && z > -26 && z < -18 && Math.abs(x - T[0]) < 3) && !(x > -6 && x < 3.5 && z > -2.5 && z < 5);
      scatter(this.sets.hills, HILLS, 150, 18, hillsKeep, [5, 45], 11);
      // field: a thick tree line behind and to the sides, a few lone pines, bushes (the running lane and the two-shot stay open)
      scatter(this.sets.field, FIELD, 110, 12, (x, z) => (z < -7 || Math.abs(x) > 8) && !(Math.abs(z) < 2.5 && Math.abs(x) < 9), [9, 50], 23, 0.7);
      // the mountain road: forest right up to both sides of the road
      scatter(this.sets.road, ROAD, 130, 10, (x, z) => Math.abs(z + 0.3) > 3.6 && !(z > -3.5 && z < 9 && Math.abs(x) < 7), [4.5, 35], 37);
      // the pond: forest on the far shore and around
      scatter(this.sets.pond, POND, 80, 6, (x, z) => (z < -5 || Math.abs(x) > 5) && !(Math.abs(x) < 4 && z > -1 && z < 7), [7, 30], 51, 0.8);
    }
    // ======== the little storm cloud that keeps coming back (a real 3D cumulus of soft shaded lumps, dark underside) ========
    { const top = new THREE.MeshStandardMaterial({ color: "#8e939c", roughness: 1 }), bot = new THREE.MeshStandardMaterial({ color: "#4c5058", roughness: 1 });
      const lumps: THREE.BufferGeometry[] = [], under: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 46; i++) { const a = hh(i, 61) * 6.283, r = 1.05 * Math.sqrt(hh(i, 62)), y = 0.55 * hh(i, 63) * (1 - r * 0.5), s = 0.32 + 0.3 * hh(i, 64) * (1 - r * 0.4);
        const g = new THREE.IcosahedronGeometry(s, 3); g.translate(Math.cos(a) * r * 1.3, y, Math.sin(a) * r * 0.7); (y < 0.12 ? under : lumps).push(g); }
      const m1 = new THREE.Mesh(mergeGeometries(lumps), top), m2 = new THREE.Mesh(mergeGeometries(under), bot); for (const m of [m1, m2]) { m.castShadow = true; this.cloud3d.add(m); }
      this.sets.field.add(this.cloud3d); this.cloud3d.visible = false; }
    // ======== the road: the ranger's jeep ========
    { const G = this.sets.road; this.jeep = new THREE.Group(); G.add(this.jeep); inst("jeep", { l: 4.0 }, 0, 0, 0, 0, this.jeep);
      const tire = std("#1c1c1e", 0.85), hub = std("#4a4c50", 0.5, 0.6);
      for (const [wx, wz] of [[1.32, 0.78], [1.32, -0.78], [-1.25, 0.78], [-1.25, -0.78]] as const) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.26, 28), tire); w.rotation.x = Math.PI / 2; w.position.set(wx, 0.37, wz); this.jeep.add(w);
        const h = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.27, 20), hub); h.rotation.x = Math.PI / 2; h.position.set(wx, 0.37, wz); this.jeep.add(h); }
      this.jeep.traverse((o) => { const me = o as THREE.Mesh; if (!me.isMesh) return; me.castShadow = true; me.receiveShadow = true;
        const ms = Array.isArray(me.material) ? me.material : [me.material]; const mm = ms.map((x) => { const c = (x as THREE.MeshStandardMaterial).clone(); const hsl = { h: 0, s: 0, l: 0 }; c.color.getHSL(hsl);
          if (c.map || (hsl.h > 0.5 && hsl.h < 0.7 && hsl.s > 0.25)) c.color.set("#7d8a5a"); return c; }); me.material = mm.length === 1 ? mm[0] : mm; });
      // headlights
      for (const z of [-0.55, 0.55]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff2c8").multiplyScalar(6), toneMapped: false })); l.position.set(2.02, 0.85, z); l.rotation.y = Math.PI / 2; this.jeep.add(l); }
    }
    // ======== the yard: his house, the garden bed, the mailbox ========
    { const G = this.sets.yard;
      inst("house", { s: 1 }, YARD[0] + 1, 0, YARD[2] - 14, 0, G);
      const soil = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshStandardMaterial({ map: cvTex(256, 128, (g) => { g.fillStyle = "#4a3324"; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 1600; i++) { g.fillStyle = hh(i, 3) < 0.5 ? "rgba(30,20,12,0.5)" : "rgba(110,80,56,0.4)"; g.fillRect(hh(i, 1) * 256, hh(i, 2) * 128, 2, 2); } for (let r = 0; r < 4; r++) { g.fillStyle = "rgba(25,16,10,0.6)"; g.fillRect(0, 16 + r * 32, 256, 5); } }), roughness: 1 }));
      soil.rotation.x = -Math.PI / 2; soil.position.set(YARD[0] + 0.3, 0.01, YARD[2] + 0.2); soil.receiveShadow = true; G.add(soil);
      for (let i = 0; i < 14; i++) inst("drygrass", { h: 0.28 + 0.1 * hh(i, 2) }, YARD[0] - 1.1 + 2.8 * hh(i, 3), 0, YARD[2] - 0.4 + 1.2 * hh(i, 4), i, G);
      inst("mailbox", { h: 1.25 }, YARD[0] + 2.6, 0, YARD[2] + 1.8, -0.4, G);
    }
    // ======== the ranger station: his desk, typewriter, the bucket ========
    { const G = this.sets.station; inst("table", { h: 0.78 }, STATION[0], 0, STATION[2] - 0.05, Math.PI / 2, G);
      inst("typewriter", { w: 0.42 }, STATION[0] - 0.35, 0.78, STATION[2] - 0.1, 0.2, G);
      this.bucketDesk = this.bucket(); this.bucketDesk.position.set(STATION[0] + 0.12, 0.78, STATION[2] + 0.08); G.add(this.bucketDesk); }
    this.bucketField = this.bucket(); this.sets.field.add(this.bucketField);
    this.bucketWalk = this.bucket(); this.sets.hills.add(this.bucketWalk);
    // ======== the pond: dark rippling water + the fishing rod ========
    { const G = this.sets.pond;
      const rip = cvTex(512, 512, (g) => { g.fillStyle = "#808080"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(${hh(i, 1) < 0.5 ? 255 : 0},${hh(i, 1) < 0.5 ? 255 : 0},${hh(i, 1) < 0.5 ? 255 : 0},0.12)`; g.lineWidth = 2 + 4 * hh(i, 2); g.beginPath(); g.ellipse(hh(i, 3) * 512, hh(i, 4) * 512, 20 + 60 * hh(i, 5), 6 + 14 * hh(i, 6), 0, 0, 7); g.stroke(); } });
      rip.colorSpace = THREE.NoColorSpace; rip.wrapS = rip.wrapT = THREE.RepeatWrapping; rip.repeat.set(4, 4);
      const water = new THREE.Mesh(new THREE.CircleGeometry(7, 64), new THREE.MeshStandardMaterial({ color: "#1d2a24", roughness: 0.08, metalness: 0.6, bumpMap: rip, bumpScale: 0.6 }));
      water.rotation.x = -Math.PI / 2; water.position.set(POND[0] - 1, 0.03, POND[2] - 6); water.receiveShadow = true; G.add(water);
      this.rod = new THREE.Group(); G.add(this.rod);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.018, 2.4, 8), std("#5a3a22", 0.6)); pole.position.y = 1.2; this.rod.add(pole);
      this.rodLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, -1, 0)]), new THREE.LineBasicMaterial({ color: "#e8e8e8", transparent: true, opacity: 0.8 })); G.add(this.rodLine);
    }
    // ======== the kitchen ========
    { const G = this.sets.kitchen, k = inst("kitchen", { s: 1 }, 0, 0, 0, 0); k.updateMatrixWorld(true);
      const top = k.getObjectByName("Tabletop"), tb = new THREE.Box3().setFromObject(top ?? k), tc = tb.getCenter(V(0, 0, 0));
      k.position.set(KITCHEN[0] - tc.x, 0, KITCHEN[2] - tc.z); G.add(k); this.kTable.set(KITCHEN[0], tb.max.y, KITCHEN[2]);
      k.traverse((o) => { const me = o as THREE.Mesh; if (!me.isMesh) return; me.castShadow = true; me.receiveShadow = true;
        (Array.isArray(me.material) ? me.material : [me.material]).forEach((m) => { const s = m as THREE.MeshStandardMaterial; if (s.emissive && (s.emissive.r + s.emissive.g + s.emissive.b > 0.3 || s.emissiveMap)) this.kGlow.push(s); }); }); }

    // ======== the storm cloud that follows him (field) ========
    { const tx = [0, 1, 2, 3].map(puffTex);
      for (let i = 0; i < 40; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx[i % 4], depthWrite: false, fog: false, color: "#ffffff" }));
        const a = hh(i, 1) * Math.PI * 2, r = 4.5 * Math.sqrt(hh(i, 2)); s.position.set(r * Math.cos(a), 1.4 * (hh(i, 3) - 0.3), r * Math.sin(a) * 0.6); const w = 4.5 + 4 * hh(i, 4); s.scale.set(w, w * 0.62, 1); this.cloud.add(s); this.cloudSpr.push(s); }
      R.add(this.cloud); }
    // ======== rain: streaks around the camera ========
    { const n = 1400, pos = new Float32Array(n * 6); this.rainBase = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { this.rainBase[i * 3] = (hh(i, 1) - 0.5) * 16; this.rainBase[i * 3 + 1] = hh(i, 2) * 10; this.rainBase[i * 3 + 2] = (hh(i, 3) - 0.5) * 16; }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: "#b8c8dc", transparent: true, opacity: 0.35, depthWrite: false })); this.rain.frustumCulled = false; this.rain.layers.set(NOINK); R.add(this.rain); }

    this.cap = new THREE.Mesh(capGeo, new THREE.MeshBasicMaterial({ color: "#4a515c", vertexColors: true, transparent: true, side: THREE.BackSide, depthWrite: false, fog: false })); this.cap.renderOrder = -1; R.add(this.cap);
    this.bolt = new Bolt(R); this.flame = new Flame(R); this.smoke = new Smoke(R);
    this.key = new THREE.DirectionalLight("#dfe6f2", 1.2); this.key.castShadow = true; this.key.shadow.mapSize.set(4096, 4096); this.key.shadow.radius = 4; this.key.shadow.blurSamples = 16;
    this.hemi = new THREE.HemisphereLight("#c8d4e8", "#3a3a40", 0.3);
    this.flash = new THREE.PointLight("#dfe6ff", 0, 80, 1.2); this.fire = new THREE.PointLight("#ff9a3a", 0, 4, 1.5);
    R.add(this.key, this.key.target, this.hemi, this.flash, this.fire);
  }
  /** a galvanised bucket of water with a wire handle */
  private bucket() {
    const g = new THREE.Group(), met = new THREE.MeshStandardMaterial({ color: "#a9b0b6", roughness: 0.35, metalness: 0.85, side: THREE.DoubleSide });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.26, 32, 1, true), met); b.position.y = 0.13; b.castShadow = true; g.add(b);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(0.11, 32), met); bot.rotation.x = -Math.PI / 2; bot.position.y = 0.005; g.add(bot);
    const w = new THREE.Mesh(new THREE.CircleGeometry(0.145, 32), new THREE.MeshStandardMaterial({ color: "#5f8fa8", roughness: 0.05, metalness: 0.2 })); w.rotation.x = -Math.PI / 2; w.position.y = 0.23; g.add(w);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.008, 8, 40), met); rim.rotation.x = Math.PI / 2; rim.position.y = 0.26; g.add(rim);
    const hnd = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.004, 6, 30, Math.PI), met); hnd.position.y = 0.26; g.add(hnd);
    return g;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }
  /** origin of a set */
  static org(set: SetName) { return { field: FIELD, hills: HILLS, road: ROAD, yard: YARD, station: STATION, pond: POND, kitchen: KITCHEN }[set]; }
  /** the jeep's position on the road over shot 7 */
  static jeepAt(f: number) { const u = (f - wf(56)) / FPS, stop = wf(62) - 1; const t = Math.min(u, (stop - wf(56)) / FPS + 0.25 * (1 - Math.exp(-Math.max(0, (f - stop) / FPS) * 4)));
    return V(ROAD[0] - 5 + 2.6 * t, 0, ROAD[2]); }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = shotById(id), L = LIGHTS[s.light], set = s.set, O = World.org(set);
    const BG = (globalThis as any).__BG as undefined | { cam?: { pos: [number, number, number]; look: [number, number, number]; fov: number } };
    const c0 = camAt(id, f), c = BG?.cam ? { ...c0, ...BG.cam, roll: 0 } : c0;
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.03; cam.far = 500; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.layers.enable(NOINK);
    const focus = V(...c.look);
    for (const [k, g] of Object.entries(this.sets)) g.visible = k === set;
    const indoor = set === "station" || set === "kitchen";

    // ---- the strike this frame (or sheet lightning) ----
    let zk = 0, zpos: THREE.Vector3 | null = null;
    for (const [z, sid, n] of ZAPS) { if (sid !== id) continue; const q = f - z; const k = flick(q); if (k > zk) { zk = k;
      // where it lands: Roy (most), the jeep, the roof of the station; from a point high in the clouds
      const roy = ROY[id] ?? [0, 0, 0]; let tgt = add3(O, roy).add(V(0, 1.8, 0));
      if (id === 5) tgt = add3(HILLS, [0.2, 1.8, -0.5]);
      if (id === 7) tgt = World.jeepAt(f).add(V(0.2, 1.9, 0));
      if (id === 10) tgt = add3(STATION, [0, 1.9, -0.55]);
      if (id === 13 || id === 15) tgt = add3(FIELD, roy).add(V(0, 1.9, 0));
      if (id === 2) { const p = run2At(z); tgt = add3(FIELD, [p[0] + 1.3, 0.05, p[2] - 0.4]); } // it lands right behind his heels
      const top = tgt.clone().add(V(14 * (hh(z, 1) - 0.5), 70, -30 - 10 * hh(z, 2)));
      this.bolt.set(`${id}:${z}:${n}`, top, tgt, z + 3, id >= 101 && id <= 107 ? 1.3 : 1); zpos = tgt; } }
    if (indoor && id === 10) { /* the bolt comes through the roof: the dome hides the sky, so draw it from the ceiling */ }
    this.bolt.show(indoor && id !== 10 ? 0 : zk);
    let sheet = 0; for (const [a, sid] of SHEETS) if (sid === id) sheet = Math.max(sheet, flick(f - a) * 0.7);
    const fl = Math.max(zk, sheet);
    // ---- light: dark storm; the flash floods everything ----
    const envOf: Record<SetName, HdrName> = { field: "field", hills: "hills", road: "road", yard: "hills", station: "station", pond: "forest", kitchen: "road" };
    scene.environment = hdr(envOf[set]);
    const storm = indoor ? 1 : set === "road" ? 0.5 : set === "yard" ? 0.6 : 0.3;
    scene.environmentIntensity = (set === "kitchen" ? 0.5 : indoor ? 0.75 : 0.45 * storm + 0.25) + 2.2 * fl;
    scene.background = new THREE.Color("#101216"); scene.fog = indoor ? null : new THREE.FogExp2(set === "road" ? "#0e1218" : "#565e6a", set === "road" ? 0.018 : 0.012);
    const d = this.domes[set]; if (d) { const m = d.material as THREE.MeshBasicMaterial, b = storm + 1.6 * fl; if (indoor) m.color.setRGB(b, b, b); else m.color.setRGB(b * 0.95, b * 0.98, b * 1.06); }
    const tgt = V(c.look[0], Math.max(0, Math.min(c.look[1], 2)), c.look[2]);
    this.key.position.copy(tgt).add(V(4, 10, 5)); this.key.target.position.copy(tgt);
    this.key.color.set(indoor ? L.sunCol : "#cfd8e8"); this.key.intensity = (indoor ? 1.2 : 0.55) + 4 * fl;
    this.hemi.intensity = 0.25 + 0.6 * fl;
    const sc = this.key.shadow.camera, big = id === 5 || id === 7 || id === 9 || id === 12 || id === 2 || id === 3 || id === 301 ? 14 : 6; sc.left = -big; sc.right = big; sc.top = big; sc.bottom = -big; sc.near = 0.5; sc.far = 60; sc.updateProjectionMatrix();
    this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.02;
    this.flash.intensity = zpos ? 600 * zk : 0; if (zpos) this.flash.position.copy(zpos).add(V(0, 1.5, 1.5));
    CHAR.uCharTint.value.set(...L.charTint).multiplyScalar(1 + 0.8 * fl); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);

    { const o = World.org(set); this.cap.visible = !indoor && set !== "yard"; this.cap.position.set(o[0], 0, o[2]); (this.cap.material as THREE.MeshBasicMaterial).color.set("#4a515c").multiplyScalar(1 + 2.2 * fl); }
    this.kGlow.forEach((m) => { m.emissive.setRGB(0.05 + 3 * fl, 0.06 + 3.1 * fl, 0.1 + 3.4 * fl); m.emissiveIntensity = 1; });
    // ---- props per shot ----
    { const flick2 = 2.2 + 0.8 * Math.sin(f * 1.3) + 0.5 * Math.sin(f * 3.1); this.towerFire.forEach((m, i) => m.color.set("#ff8a2a").multiplyScalar(id === 5 || id === 101 ? flick2 * (0.8 + 0.2 * Math.sin(f * 0.7 + i)) : 0.05)); }
    { const jp = World.jeepAt(f); this.jeep.position.copy(id === 7 || id === 8 ? (id === 8 ? World.jeepAt(wf(62) + 12) : jp) : id === 102 ? V(ROAD[0] - 5.4, 0, ROAD[2] - 2.6) : V(ROAD[0] - 5, 0, ROAD[2])); this.jeep.rotation.y = 0;
      if (id === 7 && f >= wf(62) - 1) this.jeep.rotation.z = 0.02 * Math.sin((f - wf(62)) * 2) * Math.exp(-(f - wf(62)) / 8); }
    this.bucketDesk.visible = false;
    { const B = this.bucketWalk; B.visible = id === 11; if (id === 11) { const p = add3(HILLS, walk11At(f)); const stop = f >= wf(104); B.position.set(p.x + (stop ? 0.32 : 0.12), stop ? 0.62 : 0.42 + 0.02 * Math.sin(f * 0.9), p.z + 0.12); B.rotation.set(0, 0, 0); } }
    { const B = this.bucketField; B.visible = id === 14; const p = add3(FIELD, ROY[14]); const up = id === 14 ? smooth((f - (wf(124) - 10)) / 8) : 0;
      B.position.set(p.x + 0.35 - 0.32 * up, 1.95 * up, p.z + 0.15); B.rotation.set(0, 0, -2.6 * up); }
    // the fishing rod in his hands, the line into the water (it whips with the strike; the bear takes the fish)
    { const show = set === "pond"; this.rod.visible = show; this.rodLine.visible = show && id !== 18;
      const hand = add3(POND, ROY[16]).add(V(0.3, 1.05, 0.15)); this.rod.position.copy(hand); this.rod.rotation.set(-0.9, 0.2, 0.25 + (id === 18 ? 1.2 * Math.sin(f * 0.5) : 0));
      this.rod.updateMatrixWorld(true); const tip = V(0, 2.4, 0).applyMatrix4(this.rod.matrixWorld);
      const end = id === 17 && f >= wf(163) ? tip.clone().add(V(0.1, -0.6, 0.1)) : V(tip.x - 0.3, 0.04, tip.z - 0.6);
      (this.rodLine.geometry as THREE.BufferGeometry).setFromPoints([tip, end]); }
    // the storm cloud: chases him across the field (12), sits right over him (13, 15)
    { this.cloud3d.visible = id === 15; if (id === 15) { const r = add3(FIELD, ROY[15]); this.cloud3d.position.set(r.x + 1.5, 2.05 + 0.06 * Math.sin(f * 0.08), r.z - 0.3); this.cloud3d.rotation.y = 0.2 + 0.03 * Math.sin(f * 0.05); }
      const show = id === 12 || id === 13 || id === 2 || id === 14 || id === 105 || id === 4 || (id === 3 && f > wf(29)) || id === 16; this.cloud.visible = show;
      if (show) { const r = id === 2 ? (() => { const p = run2At(f); return V(p[0] + 2.2, 0, 0); })() : id === 12 ? (() => { const u = clamp01((f - wf(107)) / (wf(116) - wf(107))), a = RUN12[0], b = RUN12[1]; return V(a[0] + (b[0] - a[0]) * Math.max(0, u - 0.15), 0, 0); })() : add3([0, 0, 0], ROY[id] ?? [0, 0, 0]);
        const o = World.org(set); this.cloud.scale.setScalar(id === 15 ? 0.32 : 1); this.cloud.position.set(o[0] + r.x + (id === 15 ? 1.6 : 0), id === 4 || id === 3 ? 9 : id === 15 ? 2.3 : 6.5, o[2] + r.z - (id === 3 || id === 4 ? 9 : id === 15 ? 0.4 : 1));
        this.cloudSpr.forEach((sp, i) => { sp.material.color.setScalar(0.75 + 1.6 * fl + 0.05 * Math.sin(f * 0.05 + i)); sp.position.x += 0.004 * Math.sin(f * 0.02 + i); }); } }
    // rain: streaks falling around the camera
    { const on = !indoor && set !== "yard"; this.rain.visible = on;
      if (on) { const pa = this.rain.geometry.getAttribute("position") as THREE.BufferAttribute, n = this.rainBase.length / 3, cx = cam.position.x, cz = cam.position.z;
        for (let i = 0; i < n; i++) { const bx = this.rainBase[i * 3], bz = this.rainBase[i * 3 + 2], y = ((this.rainBase[i * 3 + 1] - f * 0.42) % 10 + 10) % 10;
          pa.setXYZ(i * 2, cx + bx + 0.02 * y, y, cz + bz); pa.setXYZ(i * 2 + 1, cx + bx + 0.02 * y + 0.03, y + 0.32, cz + bz); }
        pa.needsUpdate = true; (this.rain.material as THREE.LineBasicMaterial).opacity = 0.28 + 0.5 * fl; } }

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const sunDir = this.key.position.clone().sub(this.key.target.position).normalize();
    const st = stage(id, t, f, { pos: cam.position, right, sun: sunDir }, this);
    if (st.fireAt) this.flame.show(V(...st.fireAt), st.fireW ?? 0.42, (st.fireW ?? 0.42) * 1.5, f, cam); else this.flame.hide();
    this.smoke.set(st.smokes, f, cam);
    // his burning hair lights his face
    this.fire.intensity = st.fireAt ? 3 + 1.2 * Math.sin(f * 1.7) : 0; if (st.fireAt) this.fire.position.set(st.fireAt[0], st.fireAt[1] + 0.2, st.fireAt[2] + 0.3);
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
    void HILLS; void YARD; void KITCHEN;
    return focus;
  }
}
(globalThis as any).__JEEP = (f: number) => World.jeepAt(f);
(globalThis as any).__LOOPZAP = LOOPZAP;
