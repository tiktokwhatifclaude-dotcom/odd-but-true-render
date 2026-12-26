import type { LightName } from "./lights";
// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxFlash, fxShadow, fxContact, fxQuestion, fxKnock, fxSteam, Outfit, Expr, FrontOpts, SideOpts, Phys, INK } from "./toon";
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
const CONTACT: Record<LightName, [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], grey: [0.3, 0.32, 0.4], night: [0.3, 0.3, 0.45], warm: [0.26, 0.2, 0.26], cool: [0.26, 0.28, 0.34], home: [0.26, 0.22, 0.26], dusk: [0.26, 0.22, 0.34], cold: [0.24, 0.27, 0.38], dawn: [0.28, 0.3, 0.42] };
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
import { W, wf, V3 as V3t, WOODS, CAMP, HOME, BASE } from "./story";
import { perform, applyFront, Beat } from "./acting";


const who = (i: number, o: Outfit, okey: string) => ({ i, o, okey });
const FRONT = { side: false, mirror: false };
const PHYS_K = 0.6; // calm: secondary motion barely visible (user: wobble minimal)
const STEP = 1.6, WS = 0.6;
const ph = (dist: number, stride = 1) => Math.round((((dist / (STEP * stride)) % 1) + 1) % 1 * 48) / 48;


// ---- the cast: everyone clearly different (hair, hats, builds, skin, clothes) ----
const HIM: Outfit = { headW: 0.96, headH: 1.08, headEgg: 0.04, bodyW: 0.95,  jacket: "#5a6a3a", pants: "#4a4038", boots: "#3a2a1a", hat: "spiky", hair: "#2a2420", skin: "#c89068", beard: "#3a3028", beardK: 0.35, top: "zip", browK: 1.3, pockets: true };
const FRIEND: Outfit = { headW: 1.12, headH: 0.92, headEgg: -0.08, bodyW: 1.12, bodyEgg: 0.28, suspenders: "#2a3a6a",  jacket: "#b0322a", pants: "#2a3a5a", boots: "#2a1e14", hat: "bald", hair: "#5a4030", skin: "#b07a52", moustache: "#3a2a1e", build: "stout", top: "flannel", plaid: "#5a1410", cheeks: "#e0806a", wrinkles: true };
const WIFE: Outfit = { headW: 0.92, headH: 1.04, headEgg: 0.1,  jacket: "#6a4a80", pants: "#5a3a6a", boots: "#2a1e14", hat: "long", hair: "#3a2216", skin: "#d8a880", dress: "#5a3a6a", build: "thin", cheeks: "#f0909a" };
const LEADER: Outfit = { headW: 1.06, headH: 0.96, headEgg: -0.1, bodyBox: 0.9, bodyW: 1.08,  jacket: "#3a3f4a", pants: "#2e3440", boots: "#1a1a1a", hat: "cap", cap: "#e8641a", skin: "#e0b088", whistle: true, beard: "#3a2a1a", beardK: 1, build: "stout", vest: "#f06a1a", top: "zip", browK: 1.4, cheeks: "#e08a70" };
const VOL1: Outfit = { headW: 0.88, headH: 1.14, headEgg: 0.08, bodyW: 0.86,  jacket: "#2a6ab0", pants: "#3a3a3a", boots: "#4a3220", hat: "curly", hair: "#2a1a10", skin: "#8a5a3a", glasses: true, build: "tall", top: "hoodie", browK: 1.2 };
const VOL2: Outfit = { headW: 1.02, headH: 0.9, headEgg: -0.04,  jacket: "#3a8a6a", pants: "#4a4a50", boots: "#2a1e14", hat: "bun", hair: "#d8d8d8", skin: "#f0c8a8", glasses: true, dress: "#3a8a6a", wrinkles: true, cheeks: "#f0909a", top: "cardigan", shirt: "#f4efe4" };
const VOL3: Outfit = { headW: 0.94, headH: 1.0, headEgg: 0.14, bodyW: 0.9, suspenders: "#3a3a40",  jacket: "#f2c21a", pants: "#2a2a3a", boots: "#f2f2f2", hat: "cap", cap: "#c8281e", skin: "#f4cca8", build: "thin", top: "hoodie", freckles: true, cheeks: "#f0909a" };
const COP: Outfit = { headW: 1.0, headH: 1.0, headEgg: -0.14, bodyBox: 1.2,  jacket: "#1e2a4a", pants: "#1e2a4a", boots: "#101010", hat: "cap", cap: "#1a2440", skin: "#6a4228", moustache: "#1a1410", top: "uniform", browK: 1.3 };
const VOL4: Outfit = { headW: 1.08, headH: 1.04, headEgg: 0.0, bodyW: 1.0, bodyEgg: 0.22,  jacket: "#3a6a8a", pants: "#3a3028", boots: "#3a2a1a", hat: "hair", hair: "#1a1410", skin: "#a8744e", beard: "#1a1410", beardK: 0.7, top: "flannel", plaid: "#1a3a4a" };

/** background searchers: a crowd of volunteers, rescuers and villagers, each one different (head, build, hair, clothes) */
const EXTRAS: Outfit[] = [
  { headW: 0.95, headH: 1.1, bodyW: 0.9, jacket: "#f06a1a", vest: "#f06a1a", top: "zip", pants: "#2e3440", boots: "#1a1a1a", hat: "cap", cap: "#f06a1a", skin: "#c8946a", build: "tall" },
  { headW: 1.1, headH: 0.92, headEgg: -0.1, bodyW: 1.12, bodyEgg: 0.25, jacket: "#6a4a2a", top: "flannel", plaid: "#3a2410", pants: "#3a3a42", boots: "#2a1e14", hat: "bald", skin: "#e8b890", moustache: "#5a4030", build: "stout" },
  { headW: 0.9, headH: 1.04, headEgg: 0.1, jacket: "#a83a5a", top: "hoodie", pants: "#2a2a3a", boots: "#e8e8e8", hat: "long", hair: "#1a1210", skin: "#9a6440", build: "thin", cheeks: "#e08a90" },
  { headW: 1.0, headH: 1.0, bodyBox: 1.1, jacket: "#2a3a2a", top: "uniform", pants: "#2a3a2a", boots: "#101010", hat: "cap", cap: "#2a3a2a", skin: "#d8a878", beard: "#2a1a10", beardK: 0.5 },
  { headW: 0.92, headH: 1.12, headEgg: 0.06, bodyW: 0.88, jacket: "#5a6a7a", top: "cardigan", shirt: "#f0ece0", pants: "#4a4040", boots: "#2a1e14", hat: "bun", hair: "#6a4020", skin: "#f0c8a8", glasses: true, dress: "#5a6a7a" },
  { headW: 1.04, headH: 0.96, jacket: "#e8d040", top: "zip", pants: "#3a3a3a", boots: "#3a2a1a", hat: "spiky", hair: "#2a1a10", skin: "#7a4a2a", build: "tall", browK: 1.2 },
  { headW: 1.08, headH: 1.0, headEgg: -0.06, bodyW: 1.05, jacket: "#3a5a9a", top: "hoodie", pants: "#2a2a30", boots: "#2a2a2a", hat: "curly", hair: "#b06a30", skin: "#f4cca8", freckles: true },
  { headW: 0.98, headH: 1.06, bodyW: 0.95, jacket: "#7a2a2a", top: "flannel", plaid: "#2a0a0a", pants: "#3a3028", boots: "#3a2a1a", hat: "hair", hair: "#9a9a9a", skin: "#e0b088", wrinkles: true, glasses: true, beard: "#bcbcbc", beardK: 0.6 },
  { headW: 0.9, headH: 0.98, headEgg: 0.12, jacket: "#3a8a8a", top: "zip", pants: "#2a3a4a", boots: "#2a1e14", hat: "long", hair: "#c89a50", skin: "#f0c8a8", build: "thin", cheeks: "#f0909a" },
  { headW: 1.12, headH: 0.94, bodyBox: 1.0, bodyW: 1.1, jacket: "#4a4a50", top: "zip", pants: "#2a2a2a", boots: "#1a1a1a", hat: "cap", cap: "#2a5a2a", skin: "#5a3a22", build: "stout", beard: "#1a1410", beardK: 0.9 },
  { headW: 0.96, headH: 1.08, jacket: "#8a6aa8", top: "hoodie", pants: "#3a3a4a", boots: "#e8e8e8", hat: "hair", hair: "#2a1a10", skin: "#c8946a", glasses: true },
  { headW: 1.0, headH: 1.02, bodyW: 1.0, jacket: "#c87a2a", top: "cardigan", shirt: "#3a3a3a", pants: "#3a3028", boots: "#2a1e14", hat: "bald", skin: "#a8744e", moustache: "#1a1410", wrinkles: true },
];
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
export type WorldInfo = Record<string, unknown>;
export const stage = (id: number, t: number, f: number, cam: CamInfo, wi?: WorldInfo): Stage => {
  const out: Stage = { places: [], fx: [], bits: [] };
  if (cam.sun) SUN.copy(cam.sun);
  const sh = shotById(id); LNAME = sh.light; void wi;
  const P = (p: Place, shadow = true, bs = 1) => { out.places.push(p); if (shadow) blob(out, p.x, p.y, p.z, (p.scale ?? 1) * bs); };
  const FX = (key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, soft = false, rot = 0) => out.fx.push({ key, cw, ch, draw, x, y, z, w, h, soft, rot });
  const near = (p: V3t, toward: number, side = 0, up = 0): V3t => { const dx = cam.pos.x - p[0], dz = cam.pos.z - p[2], d = Math.hypot(dx, dz) || 1;
    return [p[0] + toward * dx / d + side * cam.right.x, p[1] + up, p[2] + toward * dz / d + side * cam.right.z]; };
  type ActOpts = { kick?: (t: number) => number; shadow?: boolean; amp?: number; gestures?: boolean; mode?: "stand" | "chair" | "sit" | "stroll"; scale?: number; jit?: number; noAct?: boolean; phase?: number };
  const actor = (i: number, o: Outfit, okey: string, root: (t: number) => V3t, fo: FrontOpts, keys: [number, Expr][], ao: ActOpts = {}) => {
    const [x, y, z] = root(t), mode = ao.mode ?? "stand";
    const phys = physOf(cam, root, t, ao.kick, 1);
    const pf = perform(i, f, beatsOf(keys, sh.a, sh.b, ao.gestures ?? (mode === "stand" && !fo.pose)), 0.5 * (ao.amp ?? 1), 2, 0.4);
    let fo2: FrontOpts = { mode, expr: exprAt(keys, f), phys, facing: 0, look: 0, ...(ao.phase !== undefined ? { phase: ao.phase } : {}), ...fo };
    if (!ao.noAct && mode !== "stroll") fo2 = applyFront(fo2, pf);
    if (fo.expr) fo2.expr = fo.expr;
    if (fo.pose) { fo2.pose = fo.pose; fo2.poseK = fo.poseK ?? 1; }
    fo2.blink = fo.blink ?? lidOf(i, f, pf.swaps);
    if (mode === "stand" && !ao.noAct) fo2.crouch = (fo.crouch ?? 0) + 8 * pf.bounce;
    const jx = ao.jit ? ao.jit * Math.sin(f * 2.9 + i) : 0;
    const p = person(cam, who(i, o, okey), x + jx * cam.right.x, y, z + jx * cam.right.z, FRONT, fo2, {}, ao.scale ?? 1);
    P(p, ao.shadow ?? true);
    return p;
  };
  const still = (p: V3t) => () => p;
  const add = (a: V3t, b: V3t): V3t => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const walk = (a: V3t, b: V3t, f0: number, f1: number) => (tt: number): V3t => { const u = smooth((tt * FPS - f0) / (f1 - f0)); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
  const Wd = (r: V3t) => add(WOODS, r), Cp = (r: V3t) => add(CAMP, r), Hm = (r: V3t) => add(HOME, r), Bs = (r: V3t) => add(BASE, r);
  /** extra searchers in the background: [x, z, extra index], placed relative to a set; optional walk forward by dz over the shot */
  const crowd = (rel: (r: V3t) => V3t, spots: [number, number, number][], ex: (k: number) => [number, Expr][], dz = 0) => {
    spots.forEach(([x, z, k], n) => actor(40 + n, EXTRAS[k % EXTRAS.length], "x" + k, dz ? walk(rel([x, 0, z]), rel([x, 0, z + dz]), sh.a, sh.b) : still(rel([x, 0, z])),
      (k % 3) !== 1 ? { pose: "torch" } as FrontOpts : {}, ex(k), dz ? { mode: "stroll", phase: t * 1.25 + n * 0.9, gestures: false } : { gestures: false, jit: 0 })); };
  const LINE_X: [number, number, number][] = [[-2.0, -1.9, 0], [-0.98, -2.0, 1], [-0.33, -2.3, 2], [0.33, -1.95, 3], [0.98, -2.2, 4], [1.95, -2.0, 5], [-1.6, -3.5, 6], [-0.65, -3.7, 7], [0.0, -3.4, 8], [0.7, -3.75, 9], [1.55, -3.5, 10], [2.5, -3.3, 11]];
  const WOODS_BG: [number, number, number][] = [[-1.7, -1.9, 0], [-0.9, -2.4, 2], [-0.1, -2.1, 5], [0.8, -2.5, 6], [1.3, -1.7, 8], [2.2, -2.2, 9], [-1.3, -3.2, 3], [0.3, -3.4, 11], [1.8, -3.3, 1]];
  /** the search line: five searchers with flashlights walking slowly toward camera through the forest; him in the middle */
  const line = (kx: (i: number) => [number, Expr][]) => {
    const ppl: [number, Outfit, string, number, number, number][] = [[10, LEADER, "ld", -1.3, 0.1, 1], [11, VOL1, "v1", -0.65, -0.3, 1.06], [1, HIM, "him", 0.0, 0.15, 1], [12, VOL2, "v2", 0.65, -0.25, 0.9], [13, VOL3, "v3", 1.3, 0.05, 0.98]];
    for (const [i, o, k, x, z, sc] of ppl) actor(i, o, k, walk(Wd([x, 0, z - 0.9]), Wd([x, 0, z - 0.1]), sh.a, sh.b), { pose: "torch" } as FrontOpts, kx(i), { mode: "stroll", phase: t * 1.25 + i * 0.7, gestures: false, scale: sc }); };
  switch (id) {
    case 1: line((i) => (i === 1 ? [[0, "determined"], [wf(6), "curious"]] : [[0, i % 2 ? "curious" : "determined"]])); crowd(Wd, LINE_X, (k) => [[0, k % 2 ? "curious" : "determined"]], 0.8); break;
    case 11: line((i) => (i === 1 ? [[0, "sheepish"]] : [[0, i % 2 ? "laugh" : "grin"]])); crowd(Wd, LINE_X, (k) => [[0, k % 2 ? "laugh" : "grin"]], 0.8); break;
    case 2: // his poster on the pine, right next to his face
      actor(1, HIM, "him", still(Wd([1.18, 0, 0.05])), { pose: "torch" } as FrontOpts, [[0, "curious"], [wf(13), "blank"]], { gestures: false });
      break;
    case 3: { // the night before: both sitting by the fire drinking; then he gets up, wobbles, and walks off into the dark trees
      const up = f >= wf(23), off = f >= wf(24) + 4;
      actor(2, FRIEND, "fr", still(Cp([0.8, 0, 0.25])), { pose: "bottle" } as FrontOpts, [[0, "laugh"], [wf(20), "grin"], [wf(26), "dazed"]], { gestures: false, mode: "chair" });
      if (!up) actor(1, HIM, "him", still(Cp([-0.75, 0, 0.2])), { pose: "bottle" } as FrontOpts, [[0, "laugh"], [wf(19), "dazed"]], { gestures: false, mode: "chair" });
      else actor(1, HIM, "him", off ? walk(Cp([-0.25, 0, 0.8]), Cp([-1.4, 0, -2.2]), wf(24) + 4, wf(29)) : still(Cp([-0.25, 0, 0.8])), { pose: off ? undefined : "bottle" } as FrontOpts, [[0, "dazed"]], { mode: off ? "stroll" : "stand", phase: t * 1.4, gestures: false, jit: 0.03 });
      break; }
    case 4: // his wife calls it in, worried
      actor(3, WIFE, "wife", still(Hm([0.4, 0, 0.45])), { pose: "phone" }, [[0, "uhoh"], [wf(31), "nervous"]], { gestures: false });
      break;
    case 5: { // the base: the leader points at the map; the officer, the volunteers with flashlights
      actor(10, LEADER, "ld", still(Bs([0.95, 0, -0.55])), { pose: f >= wf(36) ? "point" : undefined }, [[0, "determined"]], { gestures: false });
      actor(14, COP, "cop", still(Bs([1.9, 0, -0.2])), {}, [[0, "stern"]], { gestures: false });
      const g: [number, Outfit, string, V3t, number, Expr][] = [[11, VOL1, "v1", [-0.35, 0, 0.35], 1.06, "curious"], [12, VOL2, "v2", [0.3, 0, 0.75], 0.9, "nervous"], [13, VOL3, "v3", [-0.95, 0, 0.05], 0.98, "determined"], [15, VOL4, "v4", [1.55, 0, 0.45], 1, "curious"]];
      for (const [i, o, k, p, sc, e] of g) actor(i, o, k, still(Bs(p)), { pose: "torch" } as FrontOpts, [[0, e]], { gestures: false, scale: sc });
      crowd(Bs, [[-1.6, -0.6, 0], [-0.7, -1.0, 1], [-2.2, -1.5, 2], [-1.2, -2.0, 4], [0.1, -1.6, 5], [2.9, 0.1, 6], [-0.2, -2.6, 9], [-1.9, 0.6, 10]], (k) => [[0, k % 2 ? "curious" : "determined"]]);
      break; }
    case 6: { // he stumbles out of the trees on the left, sees the group, walks over and cheers
      actor(1, HIM, "him", walk(Bs([-2.9, 0, -2.4]), Bs([-1.15, 0, -0.35]), wf(44), wf(53)), { pose: f >= wf(55) ? "hooray" : undefined }, [[0, "dazed"], [wf(50), "curious"], [wf(54), "grin"], [wf(57), "joy"]], { mode: f < wf(53) ? "stroll" : "stand", phase: t * 1.4, gestures: false, jit: f < wf(50) ? 0.02 : 0 });
      for (const [i, o, k, p, sc] of [[10, LEADER, "ld", [0.55, 0, -0.1], 1], [11, VOL1, "v1", [-0.1, 0, 0.35], 1.06], [12, VOL2, "v2", [-0.5, 0, -0.15], 0.9], [14, COP, "cop", [1.15, 0, -0.45], 1], [13, VOL3, "v3", [0.95, 0, 0.4], 0.98]] as [number, Outfit, string, V3t, number][])
        actor(i, o, k, still(Bs(p)), i === 14 ? {} : { pose: "torch" } as FrontOpts, [[0, "determined"], [wf(56), "smile"]], { gestures: false, scale: sc });
      crowd(Bs, [[0.2, -0.9, 0], [1.75, 0.1, 1], [2.4, 0.7, 5], [-0.4, -1.5, 6], [0.4, -1.9, 9], [2.9, -0.1, 11]], (k) => [[0, "determined"], [wf(56), "smile"]]);
      break; }
    case 7: // he searches: peeks around a pine... then pushes into the ferns
      if (f < wf(66)) actor(1, HIM, "him", still(Wd([-2.02, 0, -1.05])), { pose: "torch" } as FrontOpts, [[0, "determined"], [wf(63), "curious"]], { gestures: false });
      else actor(1, HIM, "him", still(Wd([1.05, 0, 0.6])), { crouch: 34 } as FrontOpts, [[0, "curious"], [wf(68), "smile"]], { gestures: false, noAct: true });
      break;
    case 8: // the leader shouts the name through his megaphone... it's his name (close-up)
      actor(10, LEADER, "ld", still(Wd([-0.7, 0, 0.3])), { pose: "megaphone" } as FrontOpts, [[0, "determined"]], { gestures: false });
      actor(12, VOL2, "v2", still(Wd([0.85, 0, -0.1])), { pose: "torch" } as FrontOpts, [[0, "curious"]], { gestures: false, scale: 0.9 });
      crowd(Wd, WOODS_BG, (k) => [[0, k % 2 ? "curious" : "determined"]]);
      actor(1, HIM, "him", still(Wd([0.1, 0, 0.45])), { pose: f < wf(79) ? "torch" : undefined } as FrontOpts, [[0, "determined"], [wf(76), "curious"], [wf(79), "stunned"]], { gestures: false });
      break;
    case 9: { // cold sweat; "I'm right here! It's me!"; they don't believe him
      const tell = f >= wf(88);
      actor(1, HIM, "him", still(Wd([0.05, 0, 0.5])), { pose: tell ? "point" : undefined, mirror: true } as FrontOpts, [[0, "nervous"], [wf(88), "gasp"], [wf(94), "sad"]], { gestures: false });
      if (!tell) for (let k = 0; k < 2; k++) { const u = ((t * 0.9 + k * 0.5) % 1), m = near(Wd([0.05 + (k ? 0.13 : -0.13), 1.62 - 0.12 * u, 0.5]), 0.14); FX("drop", 60, 90, (p) => { p.poly([[30, 6], [50, 56], [30, 84], [10, 56]], "#bfe6ff", 4); }, m[0], m[1], m[2], 0.05, 0.075); }
      actor(10, LEADER, "ld", still(Wd([-0.9, 0, 0.15])), { pose: "megaphone" } as FrontOpts, [[0, "determined"], [wf(94), "skeptic"]], { gestures: false, jit: f >= wf(94) ? 0.012 : 0 });
      actor(13, VOL3, "v3", still(Wd([0.95, 0, 0.05])), { pose: "torch" } as FrontOpts, [[0, "curious"], [wf(95), "skeptic"]], { gestures: false, scale: 0.98, jit: f >= wf(95) ? 0.012 : 0 });
      actor(12, VOL2, "v2", still(Wd([-0.4, 0, -0.45])), {}, [[0, "curious"], [wf(95), "grumpy"]], { gestures: false, scale: 0.9 });
      crowd(Wd, WOODS_BG, (k) => [[0, "curious"], [wf(95), k % 2 ? "skeptic" : "grumpy"]]);
      break; }
    case 10: // his friend walks up, points: that's him! everyone turns, stunned... then laughs
      actor(1, HIM, "him", still(Wd([-0.15, 0, 0.45])), {}, [[0, "sad"], [wf(101), "sheepish"], [wf(107), "smile"]], { gestures: false });
      actor(2, FRIEND, "fr", walk(Wd([1.6, 0, 0.9]), Wd([0.75, 0, 0.65]), wf(97), wf(100)), { pose: f >= wf(100) ? "point" : undefined, mirror: true } as FrontOpts, [[0, "curious"], [wf(100), "shock"], [wf(104), "laugh"]], { mode: f < wf(100) ? "stroll" : "stand", phase: t * 2, gestures: false });
      actor(10, LEADER, "ld", still(Wd([-0.95, 0, 0.1])), {}, [[0, "skeptic"], [wf(101), "stunned"], [wf(106), "laugh"]], { gestures: false });
      actor(12, VOL2, "v2", still(Wd([-0.55, 0, -0.4])), {}, [[0, "curious"], [wf(102), "gasp"], [wf(107), "laugh"]], { gestures: false, scale: 0.9 });
      actor(13, VOL3, "v3", still(Wd([0.35, 0, -0.35])), {}, [[0, "curious"], [wf(102), "stunned"], [wf(107), "grin"]], { gestures: false, scale: 0.98 });
      crowd(Wd, WOODS_BG, (k) => [[0, "skeptic"], [wf(102), k % 2 ? "stunned" : "gasp"], [wf(107), k % 2 ? "laugh" : "grin"]]);
      break;
  }
  void W;
  return out;
};
