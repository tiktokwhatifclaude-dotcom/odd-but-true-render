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
import { HIM1, STUMBLE, ROUTE7, SHOUT, stumbleAt, W, wf, V3 as V3t, WOODS, CAMP, HOME, BASE } from "./story";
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
  const Wd = (r: V3t) => add(WOODS, r), Cp = (r: V3t) => add(CAMP, r), Hm = (r: V3t) => add(HOME, r), Bs = (r: V3t) => add(BASE, r);
  /** extra searchers in the background: [x, z, extra index], placed relative to a set; optional walk forward by dz over the shot */
  /** searchers spread through the forest, each on their own slow sweep (profile, real steps), flashlights, turned the way they walk */
  type Sr = { i: number; o: Outfit; key: string; a: V3t; b: V3t; sc: number };
  const SEARCH: Sr[] = [
    { i: 40, o: EXTRAS[0], key: "x0", a: [-3.4, 0, -3.2], b: [-2.6, 0, -5.4], sc: 1.0 }, { i: 41, o: EXTRAS[1], key: "x1", a: [-4.4, 0, -0.4], b: [-5.2, 0, -2.6], sc: 1.0 },
    { i: 42, o: EXTRAS[2], key: "x2", a: [2.6, 0, -2.0], b: [3.4, 0, -4.2], sc: 0.95 }, { i: 43, o: EXTRAS[3], key: "x3", a: [-0.6, 0, -4.6], b: [0.8, 0, -5.6], sc: 1.0 },
    { i: 44, o: EXTRAS[4], key: "x4", a: [1.9, 0, -3.4], b: [0.9, 0, -5.0], sc: 0.98 }, { i: 45, o: EXTRAS[5], key: "x5", a: [-2.6, 0, -0.2], b: [-3.6, 0, -1.8], sc: 1.04 },
    { i: 11, o: VOL1, key: "v1", a: [3.7, 0, -2.4], b: [4.3, 0, -4.4], sc: 1.06 }, { i: 13, o: VOL3, key: "v3", a: [-0.9, 0, -2.6], b: [-0.2, 0, -4.0], sc: 0.98 },
  ];
  const sweep = (s: Sr, keys: [number, Expr][], fa: number, fb: number, fo: FrontOpts = {}, ao: any = {}) => walker(s.i, s.o, s.key, Wd(s.a), Wd(s.b), fa / FPS, fb / FPS, keys, { pose: "torch", ...fo } as FrontOpts, { scale: s.sc, ...ao });
  /** the crowd at the base, gathered round the leader at the map table (turned to him) */
  const BASECROWD: [number, Outfit, string, V3t, number][] = [[11, VOL1, "v1", [-0.35, 0, 0.35], 1.06], [12, VOL2, "v2", [0.3, 0, 0.75], 0.9], [13, VOL3, "v3", [-0.95, 0, 0.05], 0.98], [15, VOL4, "v4", [1.55, 0, 0.45], 1],
    [40, EXTRAS[0], "x0", [-1.5, 0, 0.9], 1], [41, EXTRAS[1], "x1", [-0.4, 0, 1.3], 1], [42, EXTRAS[2], "x2", [0.75, 0, 1.4], 0.95], [43, EXTRAS[3], "x3", [2.2, 0, 1.0], 1], [44, EXTRAS[4], "x4", [-2.1, 0, 0.3], 0.98], [45, EXTRAS[5], "x5", [1.2, 0, 1.9], 1.04]];
  const ldAt = Bs([0.95, 0, -0.55]);
  const baseCrowd = (keys: (k: number) => [number, Expr][]) => { BASECROWD.forEach(([i, o, k, p, sc], n) => actor(i, o, k, still(Bs(p)), n % 3 !== 1 ? { pose: "torch" } as FrontOpts : {}, keys(n), { scale: sc, face: ldAt })); };
  /** everyone gathered in the woods for the shouting / the reveal: spots around him */
  const RING: [number, Outfit, string, V3t, number][] = [[11, VOL1, "v1", [1.5, 0, -0.9], 1.06], [12, VOL2, "v2", [-1.7, 0, -1.4], 0.9], [13, VOL3, "v3", [0.7, 0, -1.9], 0.98], [15, VOL4, "v4", [2.3, 0, 0.1], 1],
    [40, EXTRAS[0], "x0", [-2.4, 0, -0.2], 1], [41, EXTRAS[1], "x1", [-0.5, 0, -2.6], 1], [42, EXTRAS[2], "x2", [1.9, 0, -2.6], 0.95], [43, EXTRAS[3], "x3", [-1.4, 0, -3.3], 1], [44, EXTRAS[4], "x4", [3.0, 0, -1.6], 0.98], [45, EXTRAS[5], "x5", [-3.0, 0, -2.2], 1.04]];
  const out8 = (p: V3t): V3t => { const d = Math.hypot(p[0] - SHOUT.him[0], p[2] - SHOUT.him[2]) || 1; return Wd([p[0] + 3 * (p[0] - SHOUT.him[0]) / d, 0, p[2] + 3 * (p[2] - SHOUT.him[2]) / d]); };
  switch (id) {
    case 1: case 11: { // HOOK / end: the searchers sweep the forest; he walks toward us to the pine with his own poster on it
      if (id === 1) {
        SEARCH.forEach((s, n) => sweep(s, [[0, n % 2 ? "curious" : "determined"]], -20, sh.b + 30));
        walker(1, HIM, "him", Wd(HIM1[0]), Wd(HIM1[1]), 0, (wf(9) + 4) / FPS, [[0, "determined"], [wf(6), "curious"]], { pose: "torch" } as FrontOpts, { face: camPt() });
      } else { // everyone round him, laughing; him sheepish
        actor(1, HIM, "him", still(Wd(SHOUT.him)), {}, [[0, "sheepish"]], { face: camPt() });
        actor(2, FRIEND, "fr", still(Wd(SHOUT.friendTo)), {}, [[0, "laugh"]], { face: Wd(SHOUT.him) });
        actor(10, LEADER, "ld", still(Wd(SHOUT.lead)), {}, [[0, "laugh"]], { face: Wd(SHOUT.him) });
        RING.forEach(([i, o, k, p, sc], n) => actor(i, o, k, still(Wd(p)), {}, [[0, n % 2 ? "laugh" : "grin"]], { scale: sc, face: Wd(SHOUT.him) }));
      }
      break; }
    case 2: { // he stops at the pine, glances at the MISSING poster (his own face), doesn't get it, looks back at us
      const p = Wd(HIM1[1]), poster = Wd([1.75, 1.5, -0.45]); void p;
      actor(1, HIM, "him", still(p), { pose: "torch" } as FrontOpts, [[0, "curious"], [wf(13), "blank"]], { face: f >= wf(11) + 4 && f < wf(13) ? poster : camPt() });
      SEARCH.forEach((s, n) => sweep(s, [[0, n % 2 ? "curious" : "determined"]], -20, shotById(1).b + 30));
      break; }
    case 3: { // the night before: both sitting by the fire drinking, the friend laughing and talking; he gets up, wobbles, wanders off into the dark
      const up = wf(23), off = wf(24) + 4, me = Cp([-0.75, 0, 0.2]);
      actor(2, FRIEND, "fr", still(Cp([0.8, 0, 0.25])), { pose: "bottle" } as FrontOpts, [[0, "laugh"], [wf(20), "grin"], [wf(26), "dazed"]], { mode: "chair", face: f < off ? me : Cp([-1.4, 0, -2.2]), talk: [[wf(15) + 4, wf(22)]] });
      if (f < up) actor(1, HIM, "him", still(me), { pose: "bottle" } as FrontOpts, [[0, "laugh"], [wf(19), "dazed"]], { mode: "chair", face: Cp([0.8, 0, 0.25]) });
      else if (f < off) actor(1, HIM, "him", still(Cp([-0.6, 0, 0.6])), { pose: "bottle", headTilt: 8 * Math.sin(f * 0.2) } as FrontOpts, [[0, "dazed"]], { face: Cp([-1.4, 0, -2.2]) });
      else walker(1, HIM, "him", Cp([-0.6, 0, 0.6]), Cp([-1.6, 0, -2.4]), off / FPS, wf(29) / FPS, [[0, "dazed"]], { headTilt: 8 * Math.sin(f * 0.2) } as FrontOpts);
      break; }
    case 4: // his wife calls it in, worried, talking on the phone, turned to the window
      actor(3, WIFE, "wife", still(Hm([0.4, 0, 0.45])), { pose: "phone" }, [[0, "uhoh"], [wf(31), "nervous"]], { face: Hm([-0.4, 0, 2.4]), talk: [[wf(29) + 6, wf(34)]], sweat: undefined });
      break;
    case 5: { // the base: the leader points at the map and briefs everyone; the crowd turned to him (most seen from behind); the officer
      actor(10, LEADER, "ld", still(ldAt), { pose: f >= wf(36) ? "point" : undefined }, [[0, "determined"]], { face: camPt(), talk: [[wf(34) + 4, wf(43)]] });
      actor(14, COP, "cop", still(Bs([1.9, 0, -0.2])), {}, [[0, "stern"]], { face: Bs([0, 0, 0.8]) });
      baseCrowd((n) => [[0, n % 2 ? "curious" : "determined"]]);
      break; }
    case 6: { // he stumbles out of the trees (a drunk sway), sees the crowd, walks to the back of it and joins in: someone hands him a flashlight
      const p = stumbleAt(f), seeF = wf(50), joinF = wf(55);
      actor(10, LEADER, "ld", still(ldAt), { pose: "point" }, [[0, "determined"]], { face: camPt(), talk: [[wf(43), wf(52)]] });
      actor(14, COP, "cop", still(Bs([1.9, 0, -0.2])), {}, [[0, "stern"]], { face: Bs([0, 0, 0.8]) });
      baseCrowd((n) => [[0, n % 2 ? "curious" : "determined"]]);
      const keys: [number, Expr][] = [[0, "dazed"], [seeF, "curious"], [wf(54), "grin"], [joinF, "determined"]];
      if (f < wf(45)) actor(1, HIM, "him", still(Wd(STUMBLE[0])), { headTilt: 8 * Math.sin(f * 0.2) } as FrontOpts, keys, { face: Wd(STUMBLE[1]) });
      else if (f < wf(52)) walker(1, HIM, "him", Wd(STUMBLE[0]), Wd(STUMBLE[1]), wf(45) / FPS, wf(52) / FPS, keys, { headTilt: 8 * Math.sin(f * 0.2) } as FrontOpts);
      else actor(1, HIM, "him", still(Wd(STUMBLE[1])), { pose: f >= joinF ? "torch" : undefined }, keys, { face: ldAt });
      break; }
    case 7: { // he searches: walks off with his flashlight, peeks behind a pine, checks the ferns (crouched), then stands helping a volunteer
      const R = ROUTE7.map(([, p]) => p), t1 = wf(62), t2 = wf(63) - 4, t3 = wf(65), t4 = wf(66) - 2, t5 = wf(68), t6 = wf(69);
      if (f < t1) walker(1, HIM, "him", Wd(R[0]), Wd(R[1]), wf(60) / FPS, t1 / FPS, [[0, "determined"]], { pose: "torch" } as FrontOpts);
      else if (f < t2) walker(1, HIM, "him", Wd(R[1]), Wd(R[2]), t1 / FPS, t2 / FPS, [[0, "determined"]], { pose: "torch" } as FrontOpts);
      else if (f < t3) actor(1, HIM, "him", still(Wd(R[2])), { pose: "torch", headTilt: 10 } as FrontOpts, [[0, "curious"]], { face: Wd([-2.7, 0, -1.6]) });
      else if (f < t4) walker(1, HIM, "him", Wd(R[2]), Wd(R[4]), t3 / FPS, t4 / FPS, [[0, "determined"]], { pose: "torch" } as FrontOpts);
      else if (f < t5) actor(1, HIM, "him", still(Wd(R[4])), { mode: "sit" } as FrontOpts, [[0, "curious"], [wf(67), "smile_closed"]], { mode: "sit", face: Wd([1.25, 0, 1.4]) });
      else actor(1, HIM, "him", still(Wd(R[5])), { pose: "torch" } as FrontOpts, [[0, "smile_closed"]], { face: Wd([1.2, 0, -0.4]) });
      if (f >= t5 - 10) actor(12, VOL2, "v2", still(Wd([1.2, 0, -0.4])), { pose: "torch" } as FrontOpts, [[0, "curious"], [t6, "smile_closed"]], { scale: 0.9, face: Wd(R[5]) });
      SEARCH.forEach((s, n) => sweep(s, [[0, n % 2 ? "curious" : "determined"]], wf(60) - 40, wf(70) + 20));
      break; }
    case 8: case 9: case 10: { // the shouting: everyone calls the name in every direction (mouths moving); "it's his name": he freezes
      // 9: cold sweat; he turns to the leader: "I'm right here! It's me!"; the leader stares, shakes his head, turns away; nobody believes him
      // 10: his friend pushes through and points: that's him!; everyone turns to him, stunned, then laughs
      const him = Wd(SHOUT.him), ld = Wd(SHOUT.lead), shoutW: [number, number][] = [[wf(73), wf(79) + 4], [wf(82), wf(86)]];
      const turned = id === 10 && f >= wf(103), laughF = wf(108);
      const ringKeys = (n: number): [number, Expr][] => id === 10 ? [[0, "determined"], [wf(103), n % 2 ? "stunned" : "gasp"], [laughF, n % 2 ? "laugh" : "grin"]] : id === 9 ? [[0, "determined"], [wf(94), n % 2 ? "skeptic" : "grumpy"]] : [[0, "determined"]];
      RING.forEach(([i, o, k, p, sc], n) => actor(i, o, k, still(Wd(p)), turned ? {} : { pose: "torch" } as FrontOpts, ringKeys(n),
        { scale: sc, face: turned ? him : id === 9 && f >= wf(94) && f < wf(96) && n % 3 === 0 ? him : out8(p), talk: id === 10 ? undefined : shoutW }));
      // the leader with his megaphone
      const ldFace = id === 9 && f >= wf(89) && f < wf(96) ? him : id === 10 && f >= wf(103) ? him : out8(SHOUT.lead);
      actor(10, LEADER, "ld", still(ld), { pose: id === 10 && f >= wf(103) ? undefined : "megaphone", headTilt: id === 9 && f >= wf(94) && f < wf(96) ? 8 * Math.sin((f - wf(94)) * 0.6) : 0 } as FrontOpts,
        id === 10 ? [[0, "skeptic"], [wf(103), "stunned"], [laughF, "laugh"]] : id === 9 ? [[0, "determined"], [wf(90), "skeptic"], [wf(94), "grumpy"]] : [[0, "determined"]],
        { face: ldFace, talk: id === 10 ? undefined : [[wf(73), wf(80)]] });
      // him: shouting along with them... then it hits him
      const hk: [number, Expr][] = id === 8 ? [[0, "determined"], [wf(79), "stunned"]] : id === 9 ? [[0, "nervous"], [wf(88), "gasp"], [wf(95), "sad"]] : [[0, "sad"], [wf(103), "sheepish"], [laughF, "smile_closed"]];
      const hFace = id === 9 && f >= wf(88) - 6 ? ld : id === 10 && f >= wf(101) ? Wd(SHOUT.friendTo) : camPt();
      actor(1, HIM, "him", still(him), id === 8 && f < wf(79) ? { pose: "torch" } as FrontOpts : {}, hk,
        { face: hFace, talk: id === 8 ? [[wf(73), wf(79)]] : id === 9 ? [[wf(88), wf(94)]] : undefined, sweat: id === 9 ? clamp01((f - wf(82)) / 40) : undefined });
      if (id === 10) { // the friend walks through the crowd, stops, points
        const arrive = wf(101);
        if (f < arrive) walker(2, FRIEND, "fr", Wd(SHOUT.friendFrom), Wd(SHOUT.friendTo), wf(97) / FPS, arrive / FPS, [[0, "curious"]]);
        else actor(2, FRIEND, "fr", still(Wd(SHOUT.friendTo)), { pose: f < laughF ? "point" : undefined }, [[0, "shock"], [laughF, "laugh"]], { face: him, talk: [[arrive + 2, wf(106)]] });
      }
      break; }
  }
  void W;
  return out;
};
