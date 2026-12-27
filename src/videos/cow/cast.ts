import type { LightName } from "./lights";
// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxFlash, fxShadow, fxContact, fxQuestion, fxKnock, fxSteam, fxBurst, fxDust, fxStars, Outfit, Expr, FrontOpts, SideOpts, Phys, INK } from "./toon";
import { physAt } from "./phys";
import { shotById, FPS, V3, smooth, clamp01 } from "./story";
import { LIGHTS } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
    // canvases are reused only at the exact same size; drop the oldest spares so size-animated drawings don't leak
    while (this.free.length > 24) { const e = this.free.shift()!; e.tex.dispose(); e.cv.width = e.cv.height = 0; }
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number]; squash?: number;
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const vOf = (i: number) => (i * 7 + (i >> 2)) % 4;
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  // wide bands so a dolly inside one shot never switches drawing resolution (a visible pop in test v2)
  d < 12 ? [1800, 3000, 3.0] : d < 30 ? [1080, 1800, 1.8] : d < 70 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: LightName = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: Math.abs(c) < 0.6, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];

const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<LightName, [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], grey: [0.3, 0.32, 0.4], night: [0.3, 0.3, 0.45], warm: [0.26, 0.2, 0.26], cool: [0.26, 0.28, 0.34], home: [0.26, 0.22, 0.26], dusk: [0.26, 0.22, 0.34], cold: [0.24, 0.27, 0.38] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- the cast by shot ----------------
export type Bit = { x: number; y: number; z: number; q: number; kind: string; seed: number };
export type Stage = { places: Place[]; fx: FxPlace[]; bits: Bit[] };
import { W, wf, V3 as V3t, FARM, FOREST, ROOM, NEWS, FIELD, SANCT, CHARGE, DASH, DODGE, CROSS, ROAD_Z, BREAK, BREAK2, BRAKE, SLAM, JUMP, TOTAL, along, RUN } from "./story";
import { fxCow, fxCowFront, CowLook, CowCoat, YVONNE, HERD } from "./cow";
import { perform, applyFront, Beat } from "./acting";

const who = (i: number, o: Outfit, okey: string) => ({ i, o, okey });
const FRONT = { side: false, mirror: false };
const PHYS_K = 0.6; // calm: secondary motion barely visible (user: wobble minimal)
const STEP = 1.6, WS = 0.6;
const ph = (dist: number, stride = 1) => Math.round((((dist / (STEP * stride)) % 1) + 1) % 1 * 48) / 48;


// ---- the cast: every person gets their own silhouette (head, body, legs, outline weight) ----
const FARMER: Outfit = { jacket: "#a8362a", pants: "#2e4a7a", boots: "#3a2a1a", hat: "cap", cap: "#2e5a2e", moustache: "#5a3a22", skin: "#f0c09a", build: "stout", buttons: "#e8d8b0", shape: { hw: 1.1, hh: 0.92, sq: 2.7, tw: 1.4, tl: 0.88, ll: 0.82, be: 0.08, lw: 1.35, ink: 1.35 } };
const TRUCKER: Outfit = { jacket: "#7a7e86", pants: "#3a3a40", boots: "#2a2420", hat: "cap", cap: "#e8742a", skin: "#e8b48a", beard: "#6a4a2a", beardK: 0.5, shape: { hw: 0.8, hh: 1.15, egg: 0.12, tw: 0.8, tl: 1.12, ll: 1.12, bs: 2.0, ink: 0.95 } };
const COP: Outfit = { jacket: "#2c3c6c", pants: "#2c3c6c", boots: "#141414", hat: "cap", cap: "#2c3c6c", skin: "#f2c8a4", buttons: "#d8d8d8", shape: { hw: 1.0, hh: 1.0, sq: 3.2, tw: 1.15, tl: 1.0, ll: 1.0, be: -0.3, bs: 3.0, ink: 1.2 } };
const COP2: Outfit = { jacket: "#2c3c6c", pants: "#2c3c6c", boots: "#141414", hat: "cap", cap: "#2c3c6c", skin: "#c89068", moustache: "#2a2020", buttons: "#d8d8d8", shape: { hw: 0.86, hh: 1.08, egg: 0.2, tw: 0.9, tl: 1.1, ll: 0.95, be: 0.35, ink: 0.85 } };
const HUNT: Outfit[] = [
  { jacket: "#4a5a34", pants: "#5a4a34", boots: "#3a2a1a", hat: "cap", cap: "#3a4a2a", beard: "#9a9a9a", beardK: 0.7, skin: "#f0c8a8", shape: { hw: 1.08, hh: 1.0, sq: 2.6, tw: 1.3, tl: 0.95, ll: 0.85, bs: 4.0, lw: 1.4, ink: 1.55 } },
  { jacket: "#5a6a3a", pants: "#4a3e2e", boots: "#3a2a1a", hat: "straw", skin: "#e0a880", moustache: "#3a2a1a", shape: { hw: 0.84, hh: 1.1, egg: 0.08, tw: 0.82, tl: 1.12, ll: 1.1, ink: 1.0 } },
  { jacket: "#e8742a", pants: "#4a4a3a", boots: "#2a2420", hat: "cap", cap: "#e8742a", skin: "#f4d0b0", shape: { hw: 0.95, hh: 0.9, egg: -0.05, tw: 1.0, tl: 0.92, ll: 0.95, be: 0.45, ink: 1.2 } },
];
const DAD: Outfit = { jacket: "#3a6a9a", pants: "#3a3a44", boots: "#2a2420", hat: "hair", hair: "#6a4a2a", skin: "#f0c8a8", glasses: true, shape: { hw: 1.0, hh: 1.05, tw: 1.1, tl: 1.0, ll: 1.0, be: 0.15, ink: 1.15 } };
const MOM: Outfit = { jacket: "#c8487a", pants: "#6a2a4a", boots: "#3a2018", hat: "bun", hair: "#c89a4a", dress: "#c8487a", skin: "#f4d0b4", shape: { hw: 0.86, hh: 0.94, egg: -0.05, tw: 0.9, tl: 1.0, ll: 1.0, be: 0.4, ink: 0.85 } };
const KID: Outfit = { jacket: "#f2b81a", pants: "#3a5a9a", boots: "#f2f2f2", hat: "hair", hair: "#8a5a2a", skin: "#f4d0b4", build: "kid", shape: { hw: 1.08, hh: 1.0, ink: 1.0 } };
const EDITOR: Outfit = { jacket: "#f2f0ea", pants: "#3a3a40", boots: "#1a1a1a", hat: "hair", hair: "#a8a8a8", skin: "#f0c8a8", glasses: true, tie: "#c81e1e", shape: { hw: 1.12, hh: 0.95, sq: 2.8, tw: 1.25, tl: 0.95, ll: 0.88, be: 0.1, ink: 1.4 } };
const STAFF: Outfit[] = [
  { jacket: "#8a9aa8", pants: "#2a2a30", boots: "#1a1a1a", hat: "hair", hair: "#1a1614", skin: "#c89068", shape: { hw: 0.82, hh: 1.12, egg: 0.1, tw: 0.8, tl: 1.1, ll: 1.08, ink: 0.9 } },
  { jacket: "#e8c8a0", pants: "#5a3a2a", boots: "#2a1a10", hat: "bun", hair: "#2a1a14", dress: "#a86a4a", skin: "#f4d0b4", shape: { hw: 0.9, hh: 0.9, be: 0.35, ink: 1.1 } },
];
const IRMAN: Outfit = { jacket: "#24262c", pants: "#24262c", boots: "#141414", hat: "cap", cap: "#141414", skin: "#e0b088", shape: { hw: 0.9, hh: 1.0, egg: 0.15, tw: 0.95, tl: 1.05, ll: 1.0, be: -0.35, bs: 3.0, ink: 1.3 } };
const PSYCHIC: Outfit = { jacket: "#6a2a8a", pants: "#4a1a5a", boots: "#2a1a2a", hat: "bun", hair: "#5a2a1a", dress: "#6a2a8a", skin: "#f0c8a8", shape: { hw: 1.02, hh: 1.08, egg: -0.1, tw: 1.0, tl: 1.0, ll: 0.95, be: 0.5, ink: 0.9 } };
const KEEPER: Outfit = { jacket: "#5a7a3a", pants: "#4a3a2a", boots: "#3a2a1a", hat: "hair", hair: "#d8d8d8", skin: "#f2c8a8", moustache: "#d8d8d8", shape: { hw: 0.92, hh: 1.02, egg: 0.05, tw: 1.0, tl: 1.05, ll: 1.05, bs: 2.2, ink: 1.05 } };
const CALF: CowCoat = { ...YVONNE, body: "#f8f4ee", patch: "#b86a3a", seed: 9, ink: 0.9, bw: 0.85, bh: 0.9, hs: 1.25, ll: 1.1 };

const physOf = (cam: CamInfo, root: (t: number) => V3t, t: number, kick?: (t: number) => number, flip = 1): Phys => {
  const rx = cam.right.x, rz = cam.right.z;
  const p = physAt({ x: (q) => { const r = root(q); return (r[0] * rx + r[2] * rz) / SU; }, y: (q) => -root(q)[1] / SU }, t, 1, kick);
  return { lean: (p.lean ?? 0) * flip * PHYS_K, hdx: (p.hdx ?? 0) * flip * PHYS_K, hdy: (p.hdy ?? 0) * PHYS_K, belly: (p.belly ?? 0) * 3, arm: (p.arm ?? 0) * flip * PHYS_K };
};
const hop = (th: number, hgt = 0.1) => (t: number) => { if (t < th - 0.1) return 0; if (t < th) return -0.03 * smooth((t - th + 0.1) / 0.1); const s = (t - th) / 0.36; if (s < 1) return -0.03 * (1 - s) + hgt * 4 * s * (1 - s); return 0; };
const exprAt = (keys: [number, Expr][], f: number): Expr => { let e = keys[0][1]; for (const [k, x] of keys) if (f >= k) e = x; return e; };
const beatsOf = (keys: [number, Expr][], a: number, b: number, gestures = true): Beat[] => {
  const out: Beat[] = []; let last = -99;
  W.forEach((w) => { const s = Math.round(w.s * FPS); if (s >= a && s < b && s - last >= 12 && (w.w.length >= 4 || /[.!?,]$/.test(w.w))) { last = s;
    out.push({ f: s, mood: exprAt(keys, s), stress: w.w.length >= 6 || /[.!?,]$/.test(w.w), ...(gestures ? {} : { gesture: null }) }); } });
  for (const [k, e] of keys.slice(1)) if (!out.some((x) => Math.abs(x.f - k) < 4)) out.push({ f: k + 2, mood: e, stress: true, big: true, gesture: gestures ? undefined : null });
  return out.sort((x, y) => x.f - y.f);
};
const LIDS = [0.5, 1, 1, 0.5];
const lidOf = (i: number, f: number, swaps: number[]) => {
  for (const s of swaps) { const k = f - s + 1; if (k >= 0 && k < 4) return LIDS[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) { const k = f - s; if (k >= 0 && k < 4) return LIDS[k]; s += Math.round(30 + 40 * hh(i * 31 + n, 13)); }
  return 0;
};
export type WorldInfo = object;
export const stage = (id: number, t: number, f: number, cam: CamInfo, wi?: WorldInfo): Stage => {
  const out: Stage = { places: [], fx: [], bits: [] };
  if (cam.sun) SUN.copy(cam.sun);
  const sh = shotById(id); LNAME = sh.light;
  const P = (p: Place, shadow = true, bs = 1) => { out.places.push(p); if (shadow) blob(out, p.x, p.y, p.z, (p.scale ?? 1) * bs); };
  const FX = (key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, soft = false, rot = 0) => out.fx.push({ key, cw, ch, draw, x, y, z, w, h, soft, rot });
  const near = (p: V3t, toward: number, side = 0, up = 0): V3t => { const dx = cam.pos.x - p[0], dz = cam.pos.z - p[2], d = Math.hypot(dx, dz) || 1;
    return [p[0] + toward * dx / d + side * cam.right.x, p[1] + up, p[2] + toward * dz / d + side * cam.right.z]; };
  type ActOpts = { kick?: (t: number) => number; shadow?: boolean; amp?: number; gestures?: boolean; mode?: "stand" | "chair" | "sit" | "stroll"; scale?: number; jit?: number; noAct?: boolean; phase?: number;
    /** the point (world) this character is turned toward: front / 3-4 / profile / back, like the reference */
    face?: V3t;
    /** frame windows in which THIS character speaks: the mouth follows the narration's syllables */
    talk?: [number, number][];
    sweat?: number;
    /** the old automatic acting (off: bodies stay still unless the shot says otherwise) */
    act?: boolean };
  const talkAt = (f: number, wins?: [number, number][]) => {
    if (!wins || !wins.some(([a, b]) => f >= a && f < b)) return 0;
    const tt = f / FPS; for (const w of W) if (tt >= w.s && tt < w.e) return 0.15 + 0.85 * Math.abs(Math.sin(Math.PI * (tt - w.s) / 0.12));
    return 0;
  };
  const viewTo = (x: number, z: number, tgt?: V3t): { kind: "front" | "side" | "back"; facing: -1 | 0 | 1; mirror: boolean } => {
    if (!tgt) return { kind: "front", facing: 0, mirror: false };
    const dx = tgt[0] - x, dz = tgt[2] - z, L = Math.hypot(dx, dz) || 1, tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
    const c = (dx * tx + dz * tz) / (L * tl), lat = (dx * cam.right.x + dz * cam.right.z) / L;
    if (c < -0.45) return { kind: "back", facing: 0, mirror: false };
    if (c < 0.42) return { kind: "side", facing: 0, mirror: lat < 0 };
    return { kind: "front", facing: Math.abs(lat) > 0.22 ? (lat > 0 ? 1 : -1) : 0, mirror: false };
  };
  const camPt = (): V3t => [cam.pos.x, 0, cam.pos.z];
  const actor = (i: number, o: Outfit, okey: string, root: (t: number) => V3t, fo: FrontOpts, keys: [number, Expr][], ao: ActOpts = {}) => {
    const [x, y, z] = root(t), mode = ao.mode ?? "stand";
    const phys = physOf(cam, root, t, ao.kick, ao.act ? 1 : 0.35);
    const ex = exprAt(keys, f), talk = talkAt(f, ao.talk), lid = fo.blink ?? lidAt(t, i, keys.map(([k]) => k / FPS).filter((s) => s > 0));
    const v = viewTo(x, z, ao.face);
    let fo2: FrontOpts = { mode, expr: ex, phys, facing: v.facing, look: 0, talk, sweat: ao.sweat, ...(ao.phase !== undefined ? { phase: ao.phase } : {}), ...fo, blink: lid };
    if (fo.facing === undefined) fo2.facing = v.facing;
    if (v.kind === "back") fo2.back = true;
    if (ao.act) { const pf = perform(i, f, beatsOf(keys, sh.a, sh.b, ao.gestures ?? false), 0.5 * (ao.amp ?? 1), 2, 0.4); fo2 = applyFront(fo2, pf); if (fo.expr) fo2.expr = fo.expr; }
    if (fo.pose) { fo2.pose = fo.pose; fo2.poseK = fo.poseK ?? 1; }
    const jx = ao.jit ? ao.jit * Math.sin(f * 2.9 + i) : 0;
    const view = v.kind === "side" && mode === "stand" && !fo.pose ? { side: true, mirror: v.mirror } : FRONT;
    const so: SideOpts = { mode: "stand", expr: fo2.expr, blink: lid, talk, sweat: ao.sweat, phys };
    const p = person(cam, who(i, o, okey), x + jx * cam.right.x, y, z + jx * cam.right.z, view, fo2, so, ao.scale ?? 1);
    P(p, ao.shadow ?? true);
    return p;
  };
  /** a walker: profile with a real stride while walking from a to b (t0..t1 seconds), then stands at b turned to `face` */
  const walker = (i: number, o: Outfit, okey: string, a: V3t, b: V3t, t0: number, t1: number, keys: [number, Expr][], fo: FrontOpts = {}, ao: ActOpts = {}) => {
    const u = clamp01((t - t0) / (t1 - t0)), pos: V3t = [a[0] + (b[0] - a[0]) * u, a[1], a[2] + (b[2] - a[2]) * u];
    if (u <= 0 || u >= 1) return actor(i, o, okey, () => pos, fo, keys, ao);
    const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), v = viewOf(cam, pos[0], pos[2], dx / L, dz / L), dist = L * u;
    const stepPh = ((dist / (STEP * WS)) % 1 + 1) % 1, bobY = 3 * Math.sin(4 * Math.PI * stepPh - 1.1), ex = exprAt(keys, f), lid = lidAt(t, i, []);
    const p = person(cam, who(i, o, okey), pos[0], pos[1], pos[2], { side: v.side, mirror: v.mirror }, { ...fo, expr: ex, mode: "march", phase: ph(dist, WS), blink: lid } as FrontOpts,
      { mode: "march", phase: ph(dist, (v.fs || 1) * WS), stride: (v.fs || 1) * WS, expr: ex, blink: lid, phys: { hdy: bobY } }, ao.scale ?? 1); P(p); return p;
  };
  const still = (p: V3t) => () => p;
  const add = (a: V3t, b: V3t): V3t => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const walk = (a: V3t, b: V3t, f0: number, f1: number) => (tt: number): V3t => { const u = smooth((tt * FPS - f0) / (f1 - f0)); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
  /** the cat: a drawn card, sc = scale (0.3 = a real-ish cat next to the toon people) */
  const Fm = (r: V3t) => add(FARM, r), Fo = (r: V3t) => add(FOREST, r), Rm = (r: V3t) => add(ROOM, r), Nw = (r: V3t) => add(NEWS, r), Fi = (r: V3t) => add(FIELD, r), Sa = (r: V3t) => add(SANCT, r);
  /** a cow: drawn side-on facing right (mirrored when she heads left on screen) or from the front; scale 2.45 = a real cow */
  const cowAt = (key: string, pos: V3t, look: CowLook, coat: CowCoat, dir0: [number, number] | "front", sc = 2.45) => {
    // running or walking straight at the camera: show her from the front, not side-on
    let dir = dir0;
    if (dir0 !== "front" && (look.gait === "run" || look.gait === "walk") && !(id >= 19 && id <= 22)) { const tx = cam.pos.x - pos[0], tz = cam.pos.z - pos[2], L1 = Math.hypot(dir0[0], dir0[1]) || 1, L2 = Math.hypot(tx, tz) || 1;
      if ((dir0[0] * tx + dir0[1] * tz) / (L1 * L2) > 0.7) dir = "front"; }
    const mirror = dir !== "front" && dir[0] * cam.right.x + dir[1] * cam.right.z < 0, lk = { ...look, blink: look.blink ?? ((f + key.length * 37) % 97 < 3 ? 1 : 0) };
    const draw = (p: Pen) => { const k = 0.667; if (dir === "front") { const k2 = 0.52; p.g.translate(300 - 300 * k2, 975 - 740 * k2); p.g.scale(k2, k2); fxCowFront(p, lk, coat); } else { p.g.translate(300 - 420 * k, 975 - 600 * k); p.g.scale(k, k); fxCow(p, lk, coat); } };
    const d = cam.pos.distanceTo(tmp.set(pos[0], pos[1] + 1, pos[2])) / sc, [w, h, kk] = d < 2.5 ? [1800, 3000, 3.0] : d < 6 ? [1080, 1800, 1.8] : [600, 1000, 1.0];
    P({ key: `cow|${key}|${dir === "front" ? "F" : "S"}|${JSON.stringify(lk, (_k, v) => (typeof v === "number" ? Math.round(v * 60) / 60 : v))}`, draw, x: pos[0], y: pos[1], z: pos[2], scale: sc, mirror, size: [w, h, kk] }, true, 0.95);
  };
  const runPh = (fr: number, rate = 11) => ((fr / rate) % 1 + 1) % 1;
  const dirOf = (a: V3t, b: V3t): [number, number] => [b[0] - a[0], b[2] - a[2]];
  const yv = (pos: V3t, look: CowLook, dir: [number, number] | "front") => cowAt("yv", pos, look, YVONNE, dir);
  /** electric sparks where the wire snaps: pulled toward the camera so they read in front of her */
  const spark = (at0: V3t, f0: number) => { const q = f - f0; if (q < -1 || q >= 10) return; const at = near(at0, 0.9);
    FX(`spark|${q}`, 500, 500, (p) => fxBurst(p, 0.5 + 0.5 * clamp01((q + 1) / 10), "#ffe83a", 9, 30, 200), at[0], at[1], at[2], 0.9, 0.9);
    FX(`spark2|${q}`, 500, 500, (p) => fxBurst(p, 0.5 + 0.5 * clamp01((q + 1) / 7), "#9ae8ff", 6, 20, 150), at[0] + 0.1, at[1] + 0.12, at[2], 0.6, 0.6); };
  /** dust kicked up behind a running cow */
  const dust = (path: (f: number) => V3t, every = 5) => { return; for (let k = 0; k < 4; k++) { const f0 = Math.floor(f / every) * every - k * every, q = (f - f0) / (4 * every); if (q < 0 || q >= 1) continue; const at = path(f0);
    FX(`dust|${Math.round(q * 24)}`, 300, 300, (p) => fxDust(p, q), at[0], 0.25 + 0.2 * q, at[2], 0.9 + 0.8 * q, 0.9 + 0.8 * q, true); } };
  const runDir = (path: (f: number) => V3t): [number, number] => { const p0 = path(f - 1), p1 = path(f + 1); return [p1[0] - p0[0] || 1, p1[2] - p0[2]]; };
  const herd = (fi: (r: V3t) => V3t) => { const H: [V3t, number, CowLook["gait"]][] = [[[-4.5, 0, -1.0], 0, "graze"], [[-7.4, 0, -4.4], 1, "stand"], [[2.8, 0, -3.0], 2, "graze"]];
    H.forEach(([q, i, g]) => cowAt("herd" + i, fi(q), { gait: (f + i * 50) % 160 < 110 ? g : "stand", eyes: g === "graze" ? "half" : "open", chew: f / 11 + i, tail: f / 40 + i, look: -0.5 }, HERD[i], [i % 2 ? -1 : 1, 0.2])); };
  // the forest chase (shots 6-7): her weaving path, the chasers running and falling over
  const chaseScene = () => {
    const path = (ff: number): V3t => { const u = clamp01((ff - wf(26)) / (wf(34) - wf(26))); return Fo([-4 + 9 * u, 0, 1.0 - 2.5 * u + 0.9 * Math.sin(u * 7)]); };
    const p = path(f); yv(p, { gait: "run", phase: runPh(f, 10), eyes: "happy", mouth: "smug", ear: 0.5, tail: f / 8 }, runDir(path)); dust(path);
    const chase = (i: number, o: Outfit, k: string, a: V3t, b: V3t, t0: number, t1: number, fall: number) => {
      if (f < fall) walker(i, o, k, Fo(a), Fo(b), t0 / FPS, t1 / FPS, [[0, "determined"], [t1 - 12, "gritted"]], {}, { face: p });
      else actor(i, o, k, still(Fo(b)), {}, [[0, "pained"], [fall + 10, "dazed"]], { face: p, mode: "sit" }); };
    chase(2, FARMER, "farmer", [-8, 0, 1.6], [-3.2, 0, 0.8], wf(26), wf(29), wf(29));
    chase(3, TRUCKER, "trucker", [-9, 0, 0.4], [-3.0, 0, -0.4], wf(26) + 3, wf(30), wf(30) + 3);
    chase(4, COP, "cop", [-9, 0, -0.6], [-1.6, 0, -0.9], wf(30) - 6, wf(33), wf(33) + 2);
    chase(5, COP2, "cop2", [-10, 0, 0.6], [-1.0, 0, 0.3], wf(30) - 4, wf(34), 9999);
    if (f >= wf(33) + 2) FX(`stars|${f % 24}`, 420, 210, (pp) => fxStars(pp, (f % 24) / 24), Fo([-1.6, 0, -0.9])[0], 0.75, Fo([-1.6, 0, -0.9])[2], 0.6, 0.3);
  };
  switch (id) {
    case 1: { // HOOK: she smashes through the fence at frame 4 and charges straight at the camera
      const path = (ff: number) => along([Fm(CHARGE[0]), Fm(CHARGE[1])], -53, 89, ff, false), p = path(f);
      yv(p, { gait: "run", phase: runPh(f), eyes: "angry", mouth: "frown", ear: -1, tail: f / 9 }, dirOf(CHARGE[0], CHARGE[1])); dust(path);
      break;
    }
    case 2: case 3: case 4: case 5: { // one take on the farm: grazing, the trailer, the breakout through the fence, the run to the forest
      const cp = Fm([0.5, 0, -4.5]), runStart = BREAK2 - 37, tr = Fm([-2.5, 0, -3.9]), fa = Fm([-2.1, 0, -5.3]);
      if (f < runStart) { const up = f >= wf(10); yv(cp, up ? { gait: "stand", eyes: f >= wf(12) ? "angry" : f >= wf(11) + 4 ? "sad" : "wide", mouth: "frown", ear: -1, look: -1 } : { gait: "graze", eyes: "half", chew: f / 10, tail: f / 40 }, [1, 0.25]); }
      else { const p = RUN(f), smash = f >= BREAK2 - 3 && f < BREAK2 + 6;
        yv(p, { gait: "run", phase: runPh(f), eyes: smash ? "angry" : f > wf(21) ? "happy" : "angry", mouth: f > wf(21) ? "smile" : "frown", ear: -1, tail: f / 9 }, runDir(RUN)); }
      spark(Fm([0.0, 0.8, 2.07]), BREAK2); spark(Fm([-0.4, 0.5, 2.07]), BREAK2 + 2);
      actor(3, TRUCKER, "trucker", still(tr), {}, f < runStart ? [[0, "smug"]] : [[0, "smug"], [runStart, "shock"]], { face: f < runStart ? fa : RUN(f) });
      if (f < wf(14)) actor(2, FARMER, "farmer", still(fa), {}, [[0, "grin"]], { face: cp, talk: [[wf(12), wf(13)]] });
      else walker(2, FARMER, "farmer", fa, Fm([-1.4, 0, -0.6]), wf(14) / FPS, wf(19) / FPS, [[0, "shock"], [BREAK2, "gasp"]], {}, { face: RUN(f) });
      break;
    }
    case 23: { // later: the trailer stays empty; the trucker shrugs
      const tr = Fm([-2.5, 0, -3.9]), fa = Fm([-2.1, 0, -5.3]);
      actor(3, TRUCKER, "trucker", still(tr), { pose: "flail", poseK: 0.35 }, [[0, "sheepish"], [wf(121), "grumpy"]], { face: camPt() });
      actor(2, FARMER, "farmer", still(fa), { pose: "cross" }, [[0, "sad"]], { face: tr });
      break;
    }
    case 6: case 7: case 8: case 9: { // one take in the forest: the chase, the road, the police car, the hunters
      if (f < wf(34)) chaseScene();
      else { // the chasers stay where they fell; she crosses the road in front of the police car and stops on the far side, smug
        const fallen: [number, Outfit, string, V3t, Expr][] = [[2, FARMER, "farmer", [-3.2, 0, 0.8], "dazed"], [3, TRUCKER, "trucker", [-3.0, 0, -0.4], "pained"], [4, COP, "cop", [-1.6, 0, -0.9], "dazed"]];
        fallen.forEach(([i, o, k, q, e]) => actor(i, o, k, still(Fo(q)), {}, [[0, e]], { mode: "sit", face: Fo(CROSS[1]) }));
        actor(5, COP2, "cop2", still(Fo([-1.0, 0, 0.3])), {}, [[0, "gritted"]], { face: Fo(CROSS[1]) });
        const p = along([Fo(CROSS[0]), Fo(CROSS[1])], wf(34), wf(39) + 6, f, false);
        yv(p, f < wf(39) + 6 ? { gait: "run", phase: runPh(f), eyes: f < wf(38) ? "wide" : "happy", mouth: "open", ear: -1, tail: f / 9 } : { gait: "stand", eyes: "half", mouth: "smug", look: 1 }, dirOf(CROSS[0], CROSS[1]));
      }
      if (f >= wf(40)) { actor(14, COP, "cop", still(Fo([2.9, 0, ROAD_Z - 1.4])), {}, [[0, "shock"], [wf(41), "uhoh"]], { face: Fo(CROSS[1]) }); actor(15, COP2, "cop2", still(Fo([1.4, 0, ROAD_Z - 1.6])), {}, [[0, "gasp"]], { face: Fo(CROSS[1]) }); }
      const hp: V3t[] = [[8.6, 0, 2.6], [9.2, 0, 3.5], [8.9, 0, 1.7]];
      hp.forEach((q, i) => actor(10 + i, HUNT[i], "h" + i, still(Fo(q)), i === 0 && f >= wf(47) ? { pose: "thumb" } : {}, i === 0 ? [[0, "stern"], [wf(47), "determined"]] : [[0, "curious"], [wf(48), i === 1 ? "grin" : "skeptic"]], { face: i === 0 ? Fo(hp[1]) : Fo(hp[0]), talk: i === 0 ? [[wf(43), wf(51)]] : undefined }));
      break;
    }
    case 10: { // the living room: the family glued to the TV; mum and the kid cheer for her, dad isn't sure
      const tv = Rm([0, 0, -1.2]);
      actor(20, DAD, "dad", still(Rm([0.72, 0, 2.2])), {}, [[0, "skeptic"], [wf(57), "curious"]], { mode: "chair", face: tv, shadow: false });
      actor(21, MOM, "mom", still(Rm([0.0, 0, 2.2])), {}, [[0, "gasp"], [wf(54), "joy"]], { mode: "chair", face: tv, shadow: false, talk: [[wf(54), wf(58)]] });
      const up = f >= wf(55);
      actor(22, KID, "kid", still(up ? Rm([-0.7, 0, 1.98]) : Rm([-0.72, 0, 2.2])), {}, [[0, "curious"], [wf(55), "joy"]], { mode: up ? "stand" : "chair", face: tv, shadow: up, kick: up ? hop((wf(56)) / FPS, 0.12) : undefined });
      break;
    }
    case 11: { // the newspaper office: the editor slams the front page down; his staff lean in
      const ep = Nw([0.0, 0, -0.95]);
      actor(30, EDITOR, "editor", still(ep), {}, [[0, "determined"], [SLAM, "grin"]], { face: Nw([0.6, 0, 1.5]), talk: [[wf(59), wf(63)], [wf(65), wf(68)]], jit: f >= SLAM && f < SLAM + 6 ? 0.006 : 0 });
      actor(31, STAFF[0], "st0", still(Nw([1.25, 0, 0.55])), {}, [[0, "curious"], [SLAM + 4, "gasp"]], { face: Nw([0, 0, -0.1]) });
      actor(32, STAFF[1], "st1", still(Nw([-1.2, 0, 0.7])), {}, [[0, "curious"], [SLAM + 6, "smile"]], { face: Nw([0, 0, -0.1]) });
      break;
    }
    case 12: // the helicopter: a policeman squints up at it
      actor(4, COP, "cop", still(Fo([0.7, 0, -9.8])), {}, [[0, "curious"], [wf(70), "determined"]], { face: Fo([-0.2, 0, -10.5]) });
      break;
    case 13: // night: the infrared man at his camera
      actor(40, IRMAN, "ir", still(Fo([-4.9, 0, -10.95])), {}, [[0, "determined"], [wf(73) + 6, "grumpy"]], { face: Fo([-5.2, 0, -10.6]) });
      break;
    case 14: case 15: { // one take at the search camp: her calf tied to the post, the infrared man at his camera, the psychic in a trance; she peeks from the bushes
      cowAt("calf", Fo([0.75, 0, -10.35]), { gait: "stand", eyes: "sad", mouth: f % 40 < 20 ? "open" : "flat", ear: -0.5, tail: f / 30, look: 1 }, CALF, [1, 0.2], 1.1);
      yv(Fo([-1.9, 0, -13.3]), { gait: "stand", eyes: "half", mouth: "smug", chew: f / 10, look: 1 }, [1, 0.3]);
      actor(40, IRMAN, "ir", still(Fo([-4.9, 0, -10.95])), {}, [[0, "grumpy"]], { face: Fo([-5.2, 0, -10.6]) });
      actor(41, PSYCHIC, "psy", still(Fo([5.1, 0, -10.05])), {}, [[0, "sleep"], [wf(83), "dazed"]], { face: Fo([4.5, 0, -10.0]), talk: [[wf(80), wf(85)]] });
      break;
    }
    case 16: { // "Nothing.": everyone stands in the empty clearing; she chews in the bushes behind them
      const ppl: [Outfit, string, V3t, Expr][] = [[COP, "cop", [-0.5, 0, -8.6], "grumpy"], [HUNT[0], "h0", [0.4, 0, -8.6], "sad"], [PSYCHIC, "psy", [1.3, 0, -8.6], "blank"], [FARMER, "farmer", [-1.4, 0, -8.6], "gritted"]];
      ppl.forEach(([o, k, q], i) => actor(50 + i, o, k, still(Fo(q)), {}, [[0, ppl[i][3]]], { face: Fo([q[0] + (i % 2 ? 2 : -2), 0, q[2] + 1.5]) }));
      yv(Fo([1.0, 0, -12.6]), { gait: "stand", eyes: "half", mouth: "smug", chew: f / 10, look: 1 }, [1, 0.2]);
      break;
    }
    case 17: case 18: // free in her clearing: grazing, then (golden) standing happy
      yv(Fo([-8.4, 0, 12.4]), id === 17 ? { gait: "graze", eyes: "happy", mouth: "smile", chew: f / 10, tail: f / 40 } : { gait: "stand", eyes: "happy", mouth: "smile", chew: f / 10, tail: f / 40 }, [1, -0.3]);
      break;
    case 19: case 20: case 21: case 22: { // lonely at the edge of the woods; she jumps the fence; joins the herd; the farmer and the keeper walk up
      herd(Fi);
      const a0: V3t = [-2.2, 0, 5.4], b: V3t = [-0.4, 0, -0.2], j0 = JUMP - 16, j1 = JUMP + 26;
      const path = (ff: number): V3t => { const u = clamp01((ff - j0) / (j1 - j0)); return Fi([a0[0] + (b[0] - a0[0]) * u, 0, a0[2] + (b[2] - a0[2]) * u]); };
      if (f < j0) yv(Fi(a0), { gait: "stand", eyes: "sad", mouth: "frown", ear: -0.6, tail: f / 50, look: f % 90 < 50 ? 0 : -0.6 }, [0.6, -1]);
      else if (f < j1) { const p = path(f), jp = clamp01((f - (JUMP - 2)) / 14), hy = jp > 0 && jp < 1 ? 0.9 * Math.sin(Math.PI * jp) : 0;
        yv([p[0], p[1] + hy, p[2]], jp > 0 && jp < 1 ? { gait: "jump", phase: jp, eyes: "wide", mouth: "smile" } : { gait: "run", phase: runPh(f, 10), eyes: "happy", mouth: "smile", tail: f / 9 }, [b[0] - a0[0], b[2] - a0[2]]); }
      else { const caught = f >= wf(112) + 6; yv(Fi(b), caught ? { gait: "stand", eyes: f < wf(116) ? "wide" : "sad", mouth: f < wf(116) ? "open" : "frown", ear: -0.4, look: 1 } : { gait: f % 100 < 60 ? "graze" : "stand", eyes: "happy", mouth: "smile", chew: f / 10, tail: f / 30 }, [1, -0.1]); }
      if (f >= wf(111)) { walker(2, FARMER, "farmer", Fi([7.5, 0, -3.5]), Fi([2.4, 0, 1.2]), wf(111) / FPS, wf(115) / FPS, [[0, "determined"], [wf(116), "relief"]], {}, { face: Fi(b) });
        walker(60, KEEPER, "keeper", Fi([8.4, 0, -5.4]), Fi([3.4, 0, -0.8]), (wf(111) + 6) / FPS, wf(116) / FPS, [[0, "smile"]], {}, { face: Fi(b) }); }
      break;
    }
    case 24: case 25: { // the sanctuary: she munches hay in the straw, happy; the keeper beside her; at the end she turns to us, smug
      const p = Sa([0, 0, 0]);
      if (id === 24 || f < wf(134) + 8) yv(p, { gait: "stand", eyes: "happy", mouth: "smile", chew: f / 10, tail: f / 35 }, [1, -0.05]);
      else yv(Sa([0, 0, 0.05]), { eyes: f < wf(136) ? "open" : "half", mouth: f < wf(137) ? "smile" : "smug", chew: f / 10, ear: 0.4 }, "front");
      if (id === 24) actor(60, KEEPER, "keeper", still(Sa([2.2, 0, 0.7])), {}, [[0, "smile_closed"]], { face: Sa([1.4, 0, 2.6]) });
      cowAt("herd1", Sa([-3.3, 0, -1.1]), { gait: "lie", eyes: "happy", mouth: "smile", chew: f / 12 }, HERD[1], [-1, 0.1], 2.3);
      void TOTAL;
      break;
    }
  }
  return out;
};
