// "The men who stole a bridge" as one three.js scene. Everything but the people is real 3D: a riveted steel truss
// footbridge (six bolted sections the crane can lift away), the disused railway track (rails, sleepers, ballast), a
// crane truck, a flatbed truck that fills up with bridge sections, a police car (Sketchfab, CC BY), a clipboard with
// the forged papers, a stack of cash; photo domes for the hills, the railway office and the scrapyard.
import * as THREE from "three";
import { GroundedSkybox } from "three/examples/jsm/objects/GroundedSkybox.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { V } from "./build";
import { LIGHTS } from "./lights";
import { CHAR } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, Prop } from "./cast";
import { SETS, SetName, at3, shotById, FPS, camAt, SPAN, DECK } from "./story";
import { hdr, inst, ModelName, HdrName } from "./assets";

export const NEED_MODELS: ModelName[] = ["police"];
export const NEED_HDRS: HdrName[] = [...SETS];
const DOME: Record<SetName, [number, number, number, number]> = { line: [1.7, 60, 0, 1], office: [1.5, 7, 0, 1], scrap: [1.7, 16, 0, 1] };
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const cvTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
/** old green bridge paint with rust streaks and rivet rows */
const paintTex = () => cvTex(512, 512, (g) => { g.fillStyle = "#5f7262"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { const l = hh(i, 1); g.fillStyle = `rgba(${l > 0.5 ? 120 : 40},${l > 0.5 ? 70 : 50},${l > 0.5 ? 30 : 40},${0.05 + 0.12 * hh(i, 2)})`; g.fillRect(512 * hh(i, 3), 512 * hh(i, 4), 3 + 30 * hh(i, 5), 2 + 8 * hh(i, 6)); }
  for (let i = 0; i < 40; i++) { const x = 512 * hh(i, 7); const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "rgba(130,60,20,0.5)"); gr.addColorStop(1, "rgba(130,60,20,0)"); g.fillStyle = gr; g.fillRect(x, 512 * hh(i, 8), 4 + 6 * hh(i, 9), 120 + 200 * hh(i, 10)); }
  g.fillStyle = "rgba(30,36,30,0.7)"; for (let y = 24; y < 512; y += 128) for (let x = 8; x < 512; x += 22) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } });
const gravelTex = () => cvTex(512, 512, (g) => { g.fillStyle = "#7a746a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) { const l = 80 + 90 * hh(i, 1); g.fillStyle = `rgb(${l},${l - 6},${l - 14})`; g.beginPath(); g.ellipse(512 * hh(i, 2), 512 * hh(i, 3), 3 + 5 * hh(i, 4), 2 + 4 * hh(i, 5), hh(i, 6) * 3, 0, 7); g.fill(); } });
const woodTex = () => cvTex(256, 64, (g) => { g.fillStyle = "#5a4430"; g.fillRect(0, 0, 256, 64); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(20,12,6,${0.15 + 0.25 * hh(i, 1)})`; g.fillRect(0, 64 * hh(i, 2), 256, 1 + 2 * hh(i, 3)); } });
const concTex = () => cvTex(512, 512, (g) => { g.fillStyle = "#a8a49a"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${hh(i, 1) > 0.5 ? 255 : 40},${hh(i, 1) > 0.5 ? 255 : 40},${hh(i, 1) > 0.5 ? 255 : 40},0.06)`; g.fillRect(512 * hh(i, 2), 512 * hh(i, 3), 2 + 8 * hh(i, 4), 2 + 8 * hh(i, 5)); }
  g.fillStyle = "rgba(60,70,50,0.25)"; g.fillRect(0, 420, 512, 92); });
/** the forged papers: a letterhead bar, typed lines, a signature, a big round red stamp (no readable words) */
const paperTex = () => cvTex(512, 700, (g) => { g.fillStyle = "#f6f2e6"; g.fillRect(0, 0, 512, 700); g.fillStyle = "#2a4a8a"; g.fillRect(40, 40, 432, 46); g.fillStyle = "#f6f2e6"; g.fillRect(60, 52, 120, 22);
  g.fillStyle = "#3a3a40"; for (let i = 0; i < 12; i++) g.fillRect(50, 130 + i * 30, 300 + 110 * hh(i, 1), 9);
  g.strokeStyle = "#1a2a6a"; g.lineWidth = 4; g.beginPath(); g.moveTo(60, 560); for (let x = 0; x < 160; x += 8) g.lineTo(60 + x, 560 - 20 * Math.sin(x * 0.12) * hh(x, 2)); g.stroke();
  g.strokeStyle = "rgba(200,30,30,0.85)"; g.lineWidth = 10; g.beginPath(); g.arc(370, 560, 70, 0, 7); g.stroke(); g.lineWidth = 5; g.beginPath(); g.arc(370, 560, 48, 0, 7); g.stroke(); g.fillStyle = "rgba(200,30,30,0.85)"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 14 : 30; g.lineTo(370 + Math.cos(a) * r, 560 + Math.sin(a) * r); } g.fill(); });

export class World {
  root = new THREE.Group();
  private policeWheels: THREE.Object3D[] = []; private policeBody: THREE.Object3D | null = null; private policeLights: THREE.MeshStandardMaterial[] = []; private wheelBase: THREE.Euler[] = [];
  private pool = new Pool(); private actors: Actor[] = []; private fxs: Fx[] = [];
  private key: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sets = {} as Record<SetName, THREE.Group>;
  private panels: THREE.Group[] = []; private trackSegs: THREE.Group[] = [];
  private props: Record<string, THREE.Object3D> = {};
  private crane!: { g: THREE.Group; turret: THREE.Group; boom: THREE.Mesh; cable: THREE.Mesh; hook: THREE.Mesh };
  private load: THREE.Group[] = []; private railLoad: THREE.Group[] = [];
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    const std = (c: string, r = 0.8, mt = 0, map?: THREE.Texture) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt, map });
    const mesh = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D) => { const b = new THREE.Mesh(geo, m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; p.add(b); return b; };
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
    const rbox = (w: number, h: number, d: number, r: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z, p);
    const cyl = (r: number, h: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D, rx = 0, rz = 0) => { const c = mesh(new THREE.CylinderGeometry(r, r, h, 24), m, x, y, z, p); c.rotation.set(rx, 0, rz); return c; };
    /** a beam between two points (square section s) */
    const beam = (a: THREE.Vector3, b: THREE.Vector3, s: number, m: THREE.Material, p: THREE.Object3D) => { const d = b.clone().sub(a), L = d.length(); const o = new THREE.Mesh(new THREE.BoxGeometry(L, s, s), m); o.position.copy(a).add(b).multiplyScalar(0.5); o.rotation.z = Math.atan2(d.y, d.x); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
    const RO = (globalThis as any).__ROT as undefined | Partial<Record<SetName, number>>;
    for (const s of SETS) {
      const G = new THREE.Group(); this.sets[s] = G; R.add(G); const o = at3(s), [h, r, ry, br] = DOME[s];
      const sk = new GroundedSkybox(hdr(s), h, r, 128); sk.position.set(o[0], h - 0.01, o[2]); sk.rotation.y = RO?.[s] ?? ry; ((sk as any).material as THREE.MeshBasicMaterial).color.setScalar(br); G.add(sk);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.6, r * 1.6), new THREE.ShadowMaterial({ opacity: 0.45, color: "#120e0a" })); sc.rotation.x = -Math.PI / 2; sc.position.set(o[0], 0.003, o[2]); sc.receiveShadow = true; G.add(sc);
    }
    const paintT = paintTex(), paint = std("#ffffff", 0.75, 0.3, paintT), steel = std("#8a8e92", 0.4, 0.85), rust = std("#7a4a2a", 0.9, 0.2);
    const concT = concTex(), conc = std("#ffffff", 0.95, 0, concT);
    // ======== the old railway line: track along z, the footbridge across it ========
    { const G = this.sets.line, o = at3("line"); const ox = o[0];
      // ballast bed
      const gt = gravelTex(); gt.repeat.set(2, 40); const bal = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.28, 120), std("#ffffff", 0.95, 0, gt)); bal.position.set(ox, 0.1, -20); bal.receiveShadow = true; G.add(bal);
      // the track in 6 m segments (sleepers + two rails), so it can be taken away piece by piece
      const wt = woodTex(), sleeperM = std("#ffffff", 0.9, 0, wt);
      const railShape = new THREE.Shape(); railShape.moveTo(-0.07, 0); railShape.lineTo(0.07, 0); railShape.lineTo(0.07, 0.02); railShape.lineTo(0.012, 0.03); railShape.lineTo(0.012, 0.12); railShape.lineTo(0.035, 0.13); railShape.lineTo(0.035, 0.16); railShape.lineTo(-0.035, 0.16); railShape.lineTo(-0.035, 0.13); railShape.lineTo(-0.012, 0.12); railShape.lineTo(-0.012, 0.03); railShape.lineTo(-0.07, 0.02); railShape.closePath();
      const railGeo = new THREE.ExtrudeGeometry(railShape, { depth: 6, bevelEnabled: false }); const railM = std("#6a5a50", 0.55, 0.7);
      for (let k = 0; k < 22; k++) { const sg = new THREE.Group(); sg.position.set(ox, 0.24, 38 - k * 6 - 6); G.add(sg); this.trackSegs.push(sg);
        for (let i = 0; i < 9; i++) { const sl = box(2.4, 0.14, 0.24, sleeperM, 0, 0.02, 0.33 + i * 0.66, sg); sl.rotation.y = (hh(k * 9 + i, 1) - 0.5) * 0.04; }
        for (const x of [-0.72, 0.72]) { const r = new THREE.Mesh(railGeo, railM); r.position.set(x, 0.09, 0); r.castShadow = true; r.receiveShadow = true; sg.add(r); } }
      // ---- the two ends: a steel landing on four columns, and a staircase down toward us (steel stringers, steps, railings) ----
      const grey = std("#ffffff", 0.7, 0.35, paintT); const footM = conc;
      const meshT = cvTex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.strokeStyle = "rgba(70,80,72,1)"; g.lineWidth = 3; for (let i = -256; i < 512; i += 22) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); g.beginPath(); g.moveTo(i + 256, 0); g.lineTo(i, 256); g.stroke(); } }, true);
      const meshM = new THREE.MeshStandardMaterial({ map: meshT, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.5 });
      const WID = 2.4, TH = 2.3, LND = 2.4, RUN = 6.2;
      for (const sx of [-1, 1]) { const T = new THREE.Group(); T.position.set(ox + sx * (SPAN / 2 + LND / 2), 0, 0); G.add(T);
        box(LND, 0.14, WID + 0.4, std("#4a4038", 0.9), 0, DECK - 0.03, 0, T);                                        // landing floor
        box(LND, 0.3, 0.2, grey, 0, DECK - 0.2, -WID / 2 - 0.1, T); box(LND, 0.3, 0.2, grey, 0, DECK - 0.2, WID / 2 + 0.1, T);
        for (const cx of [-LND / 2 + 0.15, LND / 2 - 0.15]) for (const cz of [-WID / 2, WID / 2]) { box(0.22, DECK - 0.2, 0.22, grey, cx, (DECK - 0.2) / 2, cz, T); box(0.5, 0.25, 0.5, footM, cx, 0.12, cz, T); }
        for (const cz of [-WID / 2, WID / 2]) beam(new THREE.Vector3(-LND / 2 + 0.15, 0.4, cz), new THREE.Vector3(LND / 2 - 0.15, DECK - 0.4, cz), 0.08, grey, T);
        // outer railing of the landing (the side away from the bridge)
        const rx = sx * (LND / 2 - 0.05); for (const zz of [-WID / 2 - 0.15, WID / 2 + 0.15]) { box(0.05, 1.1, 0.05, steel, rx, DECK + 0.55, zz, T); }
        const rl = box(0.05, 0.05, WID + 0.3, steel, rx, DECK + 1.1, 0, T); void rl;
        // the staircase: from the landing's front edge down toward the camera (+z)
        const SG = new THREE.Group(); SG.position.set(sx * 0.3, 0, WID / 2 + 0.2); T.add(SG); const n = 18, sw = 1.3;
        for (let i = 0; i < n; i++) { const y = DECK - (i + 1) * DECK / (n + 1), z = (i + 0.5) * RUN / n; box(sw, 0.05, RUN / n + 0.04, std("#3e3a36", 0.8, 0.4), 0, y, z, SG); }
        for (const ss of [-1, 1]) { const top = new THREE.Vector3(ss * sw / 2, DECK - 0.15, 0), bot = new THREE.Vector3(ss * sw / 2, 0.05, RUN);
          const st = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, top.distanceTo(bot)), grey); st.position.copy(top).add(bot).multiplyScalar(0.5); st.rotation.x = Math.atan2(DECK - 0.2, RUN); st.castShadow = true; SG.add(st);
          const hr = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, top.distanceTo(bot)), steel); hr.position.copy(st.position).add(new THREE.Vector3(0, 1.0, 0)); hr.rotation.x = st.rotation.x; SG.add(hr);
          for (let i = 0; i <= 6; i++) { const z = i * RUN / 6, y = DECK - 0.15 - (DECK - 0.2) * i / 6; box(0.04, 1.0, 0.04, steel, ss * sw / 2, y + 0.5, z, SG); } }
        box(sw + 0.4, 0.2, 0.6, footM, 0, 0.1, RUN + 0.1, SG); }
      // ---- the footbridge: six bolted through-truss sections (chords, verticals, a diagonal, gusset plates, rivets, roof bracing, plank deck, mesh screens) ----
      const PW = SPAN / 6; const rivM = std("#4a5448", 0.6, 0.5), plank = std("#6a5440", 0.85), gus = std("#ffffff", 0.7, 0.35, paintT);
      for (let k = 0; k < 6; k++) { const pg = new THREE.Group(); pg.position.set(ox - SPAN / 2 + PW * (k + 0.5), DECK, 0); G.add(pg); this.panels.push(pg);
        for (let i = 0; i < 7; i++) box(PW / 7 - 0.02, 0.05, WID - 0.1, plank, -PW / 2 + (i + 0.5) * PW / 7, 0.04, 0, pg);          // planks
        box(0.14, 0.2, WID, paint, -PW / 2 + 0.07, -0.08, 0, pg);                                                                   // floor beam
        for (const sz of [-1, 1]) { const z = sz * WID / 2;
          box(PW, 0.26, 0.2, paint, 0, 0.0, z, pg); box(PW, 0.22, 0.22, paint, 0, TH, z, pg);                                      // chords
          box(0.16, TH, 0.16, paint, -PW / 2 + 0.08, TH / 2, z, pg);                                                                // vertical
          beam(new THREE.Vector3(-PW / 2 + 0.1, TH - 0.1, z), new THREE.Vector3(PW / 2 - 0.05, 0.12, z), 0.13, paint, pg);          // diagonal (Pratt)
          for (const [gx, gy] of [[-PW / 2 + 0.2, 0.25], [-PW / 2 + 0.2, TH - 0.25]]) { box(0.42, 0.42, 0.03, gus, gx, gy, z + sz * 0.1, pg);
            for (let r = 0; r < 4; r++) mesh(new THREE.SphereGeometry(0.018, 6, 4), rivM, gx - 0.12 + 0.08 * r, gy + 0.12, z + sz * 0.12, pg); }
          const screen = new THREE.Mesh(new THREE.PlaneGeometry(PW - 0.1, 1.5), meshM); screen.position.set(0, 0.9, z - sz * 0.05); pg.add(screen);
          box(PW, 0.05, 0.05, steel, 0, 1.05, z - sz * 0.14, pg); }
        box(0.14, 0.14, WID, paint, -PW / 2 + 0.07, TH, 0, pg);                                                                     // top cross beam
        beam(new THREE.Vector3(-PW / 2, TH + 0.05, -WID / 2), new THREE.Vector3(PW / 2, TH + 0.05, WID / 2), 0.06, paint, pg).rotation.set(0, -Math.atan2(WID, PW), 0);
        beam(new THREE.Vector3(-PW / 2, TH + 0.05, WID / 2), new THREE.Vector3(PW / 2, TH + 0.05, -WID / 2), 0.06, paint, pg).rotation.set(0, Math.atan2(WID, PW), 0); }
      // ---- the crane truck (yellow boom on a red truck) ----
      { const g = new THREE.Group(); G.add(g); const red = std("#b8281e", 0.45, 0.3), yel = std("#e8b818", 0.45, 0.3), dark = std("#1e1e22", 0.7), glass = new THREE.MeshPhysicalMaterial({ color: "#2a3a48", roughness: 0.05, metalness: 0.2, transmission: 0.3 }), tire = std("#151517", 0.9), rim = std("#9a9ea4", 0.3, 0.8);
        rbox(2.3, 0.6, 7.2, 0.08, dark, 0, 0.95, 0, g);                                // chassis
        rbox(2.3, 1.9, 1.9, 0.18, red, 0, 2.0, 2.7, g); rbox(2.1, 0.8, 0.05, 0.03, glass, 0, 2.5, 3.66, g); for (const sx of [-1.16, 1.16]) rbox(0.05, 0.7, 1.2, 0.03, glass, sx, 2.5, 2.8, g);
        rbox(2.3, 0.3, 4.6, 0.05, red, 0, 1.4, -1.1, g);
        for (const z of [2.6, -1.0, -2.6]) for (const sx of [-1.05, 1.05]) { cyl(0.5, 0.4, tire, sx, 0.5, z, g, 0, Math.PI / 2); cyl(0.26, 0.42, rim, sx, 0.5, z, g, 0, Math.PI / 2); }
        for (const sx of [-1.4, 1.4]) for (const z of [1.3, -3.2]) { box(0.6, 0.12, 0.3, yel, sx * 0.85, 0.9, z, g); cyl(0.07, 0.8, steel, sx, 0.45, z, g); box(0.4, 0.06, 0.4, dark, sx, 0.05, z, g); }
        const turret = new THREE.Group(); turret.position.set(0, 1.6, -1.6); g.add(turret); rbox(1.8, 0.8, 1.8, 0.1, yel, 0, 0.4, 0, turret); rbox(0.8, 0.9, 0.9, 0.08, glass, 0.6, 1.0, 0.3, turret);
        const boomGeo = new THREE.BoxGeometry(0.45, 0.5, 1); boomGeo.translate(0, 0, 0.5); const boom = new THREE.Mesh(boomGeo, yel); boom.position.set(-0.3, 0.9, 0); boom.castShadow = true; turret.add(boom);
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1, 6), dark); cable.castShadow = true; G.add(cable);
        const hook = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.04, 8, 16, Math.PI * 1.4), steel); hook.castShadow = true; G.add(hook);
        this.crane = { g, turret, boom, cable, hook }; this.props.crane = g; }
      // ---- the flatbed truck (blue), with a stack of bridge sections that grows ----
      { const g = new THREE.Group(); G.add(g); const blue = std("#2a5a9a", 0.45, 0.3), dark = std("#1e1e22", 0.7), glass = new THREE.MeshPhysicalMaterial({ color: "#2a3a48", roughness: 0.05, metalness: 0.2, transmission: 0.3 }), tire = std("#151517", 0.9), rim = std("#9a9ea4", 0.3, 0.8), wood = std("#6a5038", 0.85);
        rbox(2.3, 0.5, 8.0, 0.06, dark, 0, 0.9, 0, g); rbox(2.3, 2.0, 2.0, 0.2, blue, 0, 2.0, 3.0, g); rbox(2.1, 0.8, 0.05, 0.03, glass, 0, 2.5, 4.01, g); for (const sx of [-1.16, 1.16]) rbox(0.05, 0.7, 1.2, 0.03, glass, sx, 2.5, 3.1, g);
        box(2.5, 0.16, 5.6, wood, 0, 1.23, -1.0, g); for (const sx of [-1.2, 1.2]) for (let i = 0; i < 4; i++) box(0.08, 0.6, 0.08, dark, sx, 1.55, 1.3 - i * 1.6, g);
        for (const z of [3.0, -1.6, -3.0]) for (const sx of [-1.05, 1.05]) { cyl(0.5, 0.4, tire, sx, 0.5, z, g, 0, Math.PI / 2); cyl(0.26, 0.42, rim, sx, 0.5, z, g, 0, Math.PI / 2); }
        for (let k = 0; k < 6; k++) { const l = new THREE.Group(); l.position.set(0, 1.35 + k * 0.26, -1.0); l.rotation.y = Math.PI / 2 + (hh(k, 3) - 0.5) * 0.08; g.add(l); this.load.push(l);
          box(2.0, 0.12, 0.16, paint, 0, 0, -0.85, l); box(2.0, 0.12, 0.16, paint, 0, 0, 0.85, l); box(1.9, 0.06, 1.7, std("#4a4038", 0.9), 0, 0.03, 0, l); box(2.0, 0.1, 0.1, paint, 0, 0.08, 0, l); }
        for (let k = 0; k < 4; k++) { const l = new THREE.Group(); l.position.set((k - 1.5) * 0.4, 1.35, -1.0); g.add(l); this.railLoad.push(l); const r = new THREE.Mesh(railGeo, railM); r.scale.set(1.5, 1.5, 0.9); r.position.z = -2.7; r.castShadow = true; l.add(r); }
        this.props.flatbed = g; }
      // ---- the police car (real model) ----
      this.props.police = inst("police", { l: 5.0 }, 0, 0, 0, 0, G);
      this.policeWheels = []; this.policeBody = null; this.policeLights = [];
      const wheelNodes: THREE.Object3D[] = []; this.props.police.updateMatrixWorld(true);
      this.props.police.traverse((ob) => { if (/^wheel_0\d$/.test(ob.name)) wheelNodes.push(ob); });
      for (const wn of wheelNodes) { const bb = new THREE.Box3(); wn.traverse((m) => { const me = m as THREE.Mesh; if (!me.isMesh) return; me.geometry.computeBoundingBox(); const b = me.geometry.boundingBox!.clone(); b.applyMatrix4(new THREE.Matrix4().copy(wn.matrixWorld).invert().multiply(me.matrixWorld)); bb.union(b); });
        const ctr = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3()), axis = sz.x < sz.y && sz.x < sz.z ? "x" : sz.y < sz.z ? "y" : "z";
        const pv = new THREE.Group(); pv.position.copy(ctr); pv.userData.axis = axis; const kids = [...wn.children]; wn.add(pv); for (const k of kids) { k.position.sub(ctr); pv.add(k); } this.policeWheels.push(pv); }
      this.props.police.traverse((ob) => {
        const me = ob as THREE.Mesh; if (me.isMesh && /lightbar_copcrsr1_light_0/.test(ob.name)) { me.material = (me.material as THREE.MeshStandardMaterial).clone(); this.policeLights.push(me.material as THREE.MeshStandardMaterial); } });
    }
    // ======== the railway office: a desk with a lamp, a phone, a rubber stamp ========
    { const G = this.sets.office, o = at3("office"); const wd = std("#6a4024", 0.6);
      box(1.6, 0.05, 0.8, wd, o[0], 0.76, o[2] + 0.45, G); box(1.5, 0.7, 0.05, wd, o[0], 0.4, o[2] + 0.8, G); for (const sx of [-0.75, 0.75]) box(0.05, 0.74, 0.75, wd, o[0] + sx, 0.37, o[2] + 0.45, G);
      const ph = new THREE.Group(); ph.position.set(o[0] - 0.55, 0.79, o[2] + 0.4); G.add(ph); rbox(0.24, 0.1, 0.2, 0.03, std("#1e1e22", 0.4), 0, 0.05, 0, ph); const hs = rbox(0.26, 0.06, 0.06, 0.03, std("#1e1e22", 0.4), 0, 0.13, 0, ph); this.props.receiver = hs;
      const lamp = new THREE.Group(); lamp.position.set(o[0] + 0.6, 0.79, o[2] + 0.3); G.add(lamp); cyl(0.08, 0.03, std("#2a5a3a", 0.4, 0.5), 0, 0.015, 0, lamp); cyl(0.012, 0.4, steel, 0, 0.2, 0, lamp); const sh = mesh(new THREE.ConeGeometry(0.12, 0.14, 20, 1, true), std("#2a5a3a", 0.4, 0.5), 0.06, 0.42, 0.05, lamp); sh.rotation.z = 0.6;
      const pl = new THREE.PointLight("#ffd8a0", 2.5, 4, 1.6); pl.position.set(o[0] + 0.5, 1.2, o[2] + 0.5); G.add(pl);
      const st = new THREE.Group(); st.position.set(o[0] + 0.3, 0.79, o[2] + 0.55); G.add(st); cyl(0.04, 0.05, std("#c8281e", 0.6), 0, 0.03, 0, st); cyl(0.015, 0.08, wd, 0, 0.09, 0, st); mesh(new THREE.SphereGeometry(0.03, 12, 8), wd, 0, 0.14, 0, st); }
    // ======== the scrapyard: a heap of rusty steel, the bridge sections on top ========
    { const G = this.sets.scrap, o = at3("scrap");
      for (let i = 0; i < 60; i++) { const L = 0.8 + 2.4 * hh(i, 1), m = hh(i, 2) > 0.4 ? rust : paint; const b = box(L, 0.12 + 0.1 * hh(i, 3), 0.14 + 0.12 * hh(i, 4), m, o[0] - 1.6 + 3.2 * hh(i, 5) + 0.6, 0.1 + 0.9 * hh(i, 6) * (1 - Math.abs(hh(i, 5) - 0.5)), o[2] - 1.2 - 1.4 * hh(i, 7), G); b.rotation.set((hh(i, 8) - 0.5) * 0.6, hh(i, 9) * 3, (hh(i, 10) - 0.5) * 0.8); } }
    // ======== hand props: the clipboard with the forged papers, a wrench, a stack of cash ========
    { const cb = new THREE.Group(); R.add(cb); rbox(0.24, 0.33, 0.012, 0.01, std("#8a6a44", 0.7), 0, 0, 0, cb); const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.29), std("#ffffff", 0.9, 0, paperTex())); pp.position.z = 0.008; pp.position.y = -0.015; cb.add(pp); rbox(0.1, 0.03, 0.02, 0.008, steel, 0, 0.155, 0.01, cb); this.props.clipboard = cb;
      const wr = new THREE.Group(); R.add(wr); box(0.03, 0.26, 0.012, steel, 0, 0, 0, wr); const hd = mesh(new THREE.TorusGeometry(0.035, 0.014, 8, 16, Math.PI * 1.5), steel, 0, 0.15, 0, wr); hd.rotation.z = Math.PI * 0.75; this.props.wrench = wr;
      const cash = new THREE.Group(); R.add(cash); const bill = std("#6a9a5a", 0.8), band = std("#e8e0c8", 0.8); for (let i = 0; i < 6; i++) { box(0.16, 0.04, 0.07, bill, (i % 2) * 0.17 - 0.085, Math.floor(i / 2) * 0.042, 0, cash); box(0.03, 0.042, 0.072, band, (i % 2) * 0.17 - 0.085, Math.floor(i / 2) * 0.042, 0, cash); } this.props.cash = cash; }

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
    cam.fov = c.fov; cam.near = 0.03; cam.far = 600; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.layers.enable(NOINK);
    const focus = V(...c.look);
    for (const [k, g] of Object.entries(this.sets)) g.visible = k === set;
    scene.environment = hdr(set); scene.environmentIntensity = 0.6;
    scene.background = new THREE.Color("#101010"); scene.fog = null;
    const tgt = V(c.look[0], Math.max(0, Math.min(c.look[1], 2)), c.look[2]);
    this.key.position.copy(tgt).add(V(6, 10, 7)); this.key.target.position.copy(tgt);
    this.key.color.set(L.sunCol); this.key.intensity = set === "office" ? 0.8 : 2.0; this.hemi.intensity = 0.3;
    const sc = this.key.shadow.camera, big = set === "line" ? 14 : 6; sc.left = -big; sc.right = big; sc.top = big; sc.bottom = -big; sc.near = 0.5; sc.far = 60; sc.updateProjectionMatrix();
    this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.02;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);

    // ---- cast + effects + props ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const sunDir = this.key.position.clone().sub(this.key.target.position).normalize();
    const st = stage(id, t, f, { pos: cam.position, right, sun: sunDir }, this as any);
    // the bridge sections: 0 = bolted in place, > 0 = lifted that many metres by the crane, < 0 = gone
    const o = at3("line"), PW = SPAN / 6;
    this.panels.forEach((p, k) => { const v = st.state.panels?.[k] ?? 0; p.visible = v >= 0; p.position.set(o[0] - SPAN / 2 + PW * (k + 0.5) + (v > 0 ? -v * 0.15 : 0), DECK + Math.max(0, v), 0); p.rotation.y = v > 0 ? v * 0.05 : 0; });
    const tg = st.state.tracks ?? 0; this.trackSegs.forEach((g, k) => (g.visible = k < this.trackSegs.length - tg));
    this.load.forEach((l, k) => (l.visible = k < (st.state.load ?? 0)));
    this.railLoad.forEach((l) => (l.visible = (st.state.railLoad ?? 0) > 0));
    // props placed by the cast; anything not listed is hidden
    const shown = new Set<string>();
    for (const p of st.props as Prop[]) { const ob = this.props[p.name]; if (!ob) continue; shown.add(p.name); ob.visible = true; ob.position.set(p.p[0], p.p[1], p.p[2]);
      if (p.face) ob.rotation.set(-0.25, Math.atan2(cam.position.x - p.p[0], cam.position.z - p.p[2]), p.ry ?? 0); else ob.rotation.set(0, p.ry ?? 0, 0); }
    for (const [k, ob] of Object.entries(this.props)) if (!shown.has(k) && k !== "receiver") ob.visible = false;
    // the patrol car: wheels turn with the distance driven, the body pitches when it brakes, the lightbar flashes red / blue
    if (this.props.police?.visible) { if (!this.wheelBase.length) this.wheelBase = this.policeWheels.map((wh) => wh.rotation.clone());
      this.policeWheels.forEach((wh) => { const r = st.state.carRoll ?? 0, ax = wh.userData.axis; wh.rotation.set(ax === "x" ? r : 0, ax === "y" ? r : 0, ax === "z" ? r : 0); });
      this.props.police.rotation.x = st.state.carPitch ?? 0;
      const ph = Math.floor(f / 4) % 2; this.policeLights.forEach((m, i) => { m.emissive = new THREE.Color(((i + ph) % 2) ? "#ff2020" : "#2050ff"); m.emissiveIntensity = (st.state.carLights ?? 0) * 3; }); }
    // the crane: point the boom over the lifted section; the cable hangs from the boom tip to the hook
    const lift = st.state.hook as undefined | [number, number, number];
    if (this.props.crane.visible) { const cg = this.crane.g; cg.updateMatrixWorld(true); const tp = this.crane.turret.getWorldPosition(new THREE.Vector3());
      const target = lift ? V(...lift) : V(tp.x + 1.5, tp.y + 5, tp.z - 3); const dx = target.x - tp.x, dz = target.z - tp.z, hd = Math.hypot(dx, dz);
      this.crane.turret.rotation.y = Math.atan2(dx, dz) - cg.rotation.y; const pitch = Math.atan2(Math.max(2.5, target.y + 2.2 - tp.y - 0.9), hd); const len = Math.hypot(hd, Math.max(2.5, target.y + 2.2 - tp.y - 0.9));
      this.crane.boom.rotation.x = -pitch; this.crane.boom.scale.z = len; cg.updateMatrixWorld(true);
      const tip = new THREE.Vector3(0, 0, 1).applyMatrix4(this.crane.boom.matrixWorld); const hk = V(target.x, target.y + 0.2, target.z);
      const cl = tip.distanceTo(hk); this.crane.cable.position.copy(tip).add(hk).multiplyScalar(0.5); this.crane.cable.scale.y = cl; this.crane.cable.quaternion.setFromUnitVectors(V(0, 1, 0), tip.clone().sub(hk).normalize()); this.crane.hook.position.copy(hk);
      this.crane.cable.visible = this.crane.hook.visible = true; } else this.crane.cable.visible = this.crane.hook.visible = false;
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
