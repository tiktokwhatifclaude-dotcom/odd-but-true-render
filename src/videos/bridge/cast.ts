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
/** a real 3D prop placed by the cast (world.ts owns the meshes): face = turn toward the camera */
export type Prop = { name: string; p: V3; ry?: number; face?: boolean };
export type Stage = { places: Place[]; fx: FxPlace[]; bits: Bit[]; props: Prop[]; state: { panels?: number[]; tracks?: number; load?: number; railLoad?: number; hook?: V3; carRoll?: number; carPitch?: number; carLights?: number } };
import { W, wf, V3 as V3t, at3, SetName, SPAN, DECK } from "./story";
import { perform, applyFront, Beat } from "./acting";


const who = (i: number, o: Outfit, okey: string) => ({ i, o, okey });
const FRONT = { side: false, mirror: false };
const PHYS_K = 0.6; // calm: secondary motion barely visible (user: wobble minimal)
const STEP = 1.6, WS = 0.6;
const ph = (dist: number, stride = 1) => Math.round((((dist / (STEP * stride)) % 1) + 1) % 1 * 48) / 48;


// ---- the cast: everyone clearly different (hair, builds, faces); the thieves' disguise = hard hats + safety vests ----
const BOSS: Outfit = { eyeGap: 1.25, eyeSz: 0.75, mouthW: 1.35, mouthY: 1.05, headW: 1.1, headH: 0.96, headEgg: -0.1, bodyW: 1.12, bodyEgg: 0.22, jacket: "#5a6a7a", pants: "#3a3a42", boots: "#2a1e14", hat: "hardhat", skin: "#e0b088", moustache: "#3a2a1e", vest: "#f06a1a", top: "zip", build: "stout", browK: 1.3, cheeks: "#e08a70" };
const LANKY: Outfit = { eyeGap: 0.78, eyeStyle: "white", mouthW: 0.8, browY: 1.1, headW: 0.88, headH: 1.14, headEgg: 0.08, bodyW: 0.86, jacket: "#3a4a3a", pants: "#2a2a30", boots: "#3a2a1a", hat: "hardhat", skin: "#c8946a", beard: "#2a1a10", beardK: 0.6, vest: "#e8d020", top: "hoodie", build: "tall" };
const KID: Outfit = { eyeSz: 1.3, eyeGap: 1.05, mouthW: 1.15, mouthY: 0.92, headW: 1.0, headH: 1.0, headEgg: 0.12, jacket: "#7a2a2a", pants: "#3a3a4a", boots: "#e8e8e8", hat: "hardhat", skin: "#f4cca8", vest: "#f06a1a", top: "zip", freckles: true, cheeks: "#f0909a", build: "thin" };
const CLERK: Outfit = { eyeSz: 0.7, eyeGap: 0.95, mouthW: 0.75, mouthY: 1.1, browY: 0.92, headW: 1.04, headH: 1.04, headEgg: 0.0, jacket: "#7a6a4a", pants: "#3a3028", boots: "#2a1e14", hat: "bald", skin: "#f0c8a8", glasses: true, top: "cardigan", shirt: "#f4efe4", bowtie: "#2a3a6a", wrinkles: true };
const CHIEF: Outfit = { eyeStyle: "white", eyeGap: 1.1, mouthW: 1.2, headW: 1.08, headH: 0.98, bodyBox: 1.0, jacket: "#2a3a5a", pants: "#2a3a5a", boots: "#1a1a1a", hat: "hair", hair: "#9a9a9a", skin: "#e8b890", moustache: "#9a9a9a", top: "zip", shirt: "#f4efe4" };
const COP1: Outfit = { eyeSz: 0.8, eyeGap: 1.15, mouthW: 0.9, browY: 0.88, headW: 1.0, headH: 1.04, headEgg: -0.1, bodyBox: 1.1, jacket: "#2a3a5a", pants: "#2a3a5a", boots: "#101010", hat: "cap", cap: "#1e2a4a", skin: "#d8a878", top: "uniform", browK: 1.3, moustache: "#2a1a10" };
const COP2: Outfit = { eyeSz: 1.15, eyeGap: 0.9, eyeStyle: "white", mouthW: 1.1, headW: 0.94, headH: 1.1, headEgg: 0.08, jacket: "#2a3a5a", pants: "#2a3a5a", boots: "#101010", hat: "cap", cap: "#1e2a4a", skin: "#8a5a3a", top: "uniform", build: "tall" };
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
  const out: Stage = { places: [], fx: [], bits: [], props: [], state: {} };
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
  const Ps = (s: SetName, x: number, z = 0, y = 0): V3t => { const o = at3(s); return [o[0] + x, y, o[2] + z]; };
  const prop = (name: string, p: V3t, ry = 0, face = false) => out.props.push({ name, p, ry, face });
  const chest = (p: V3t, sc = 1): V3t => near([p[0], p[1] + 1.0 * sc, p[2]], 0.16);
  const raised = (p: V3t, sc = 1): V3t => near([p[0], p[1] + 1.56 * sc, p[2]], 0.14, 0.3 * sc);
  const lerp3 = (a: V3t, b: V3t, k: number): V3t => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + 0.15 * Math.sin(Math.PI * k), a[2] + (b[2] - a[2]) * k];
  const G = { pose: "give" } as FrontOpts, Rz = { pose: "raise" } as FrontOpts;
  const PW = SPAN / 6, o = at3("line"), panelPos = (k: number, v: number): V3t => [o[0] - SPAN / 2 + PW * (k + 0.5) - v * 0.15, DECK + v + 1.75, o[2]];
  const GONE = [-1, -1, -1, -1, -1, -1], HALF = [-1, -1, -1, -1, 0, 0];
  /** the patrol car drives up the service road beyond the stairs (clear of the stairs and the trucks) */
  const CARX = 8.7;
  /** the trucks, parked: the crane truck on the left of the track, the flatbed on the right */
  const CRANE_AT = Ps("line", -4.6, 3.0), FLAT_AT = Ps("line", 3.6, 3.4);
  const trucks = (load: number, crane = true, drive = 0) => { const dz = 18 * (1 - smooth(drive));
    if (crane) prop("crane", [CRANE_AT[0], 0, CRANE_AT[2] + dz], Math.PI); prop("flatbed", [FLAT_AT[0], 0, FLAT_AT[2] + dz], Math.PI); out.state.load = load; };
  switch (id) {
    case 1: case 12: { // HOOK / loop: the three stand by the truck loaded with their bridge, admiring the load; the boss turns to us, smug
      out.state.panels = GONE; out.state.tracks = 12; out.state.load = 6; out.state.railLoad = 1; prop("flatbed", Ps("line", 4.6, 15.0), Math.PI);
      const b = Ps("line", 0.0, 22.6), l = Ps("line", -0.8, 22.2), k = Ps("line", 0.8, 22.3), load = Ps("line", 4.6, 15.0, 1.5);
      const turn = id === 1 ? wf(6) : wf(138);
      actor(1, BOSS, "boss", still(b), {}, id === 1 ? [[0, "smug"], [wf(6), "cheeky"]] : [[0, "smile_closed"], [wf(138), "smug"]], { face: f < turn ? load : camPt() });
      actor(2, LANKY, "lanky", still(l), {}, id === 1 ? [[0, "smile_closed"], [wf(5), "laugh"]] : [[0, "smile_closed"], [wf(139), "laugh"]], { scale: 1.04, face: f < turn ? load : k });
      actor(3, KID, "kid", still(k), {}, id === 1 ? [[0, "joy"], [wf(6), "grin"]] : [[0, "joy"], [wf(139), "grin"]], { scale: 0.95, face: f < turn ? load : l });
      break; }
    case 2: { out.state.panels = [0, 0, 0, 0, 0, 0]; break; } // the bridge as it was
    case 3: { // the trucks roll in; the three walk in (profile, real steps); the boss stops, turns to us and holds up the papers
      out.state.panels = [0, 0, 0, 0, 0, 0]; trucks(0, true, (f - wf(15)) / 24);
      const f0 = wf(16) / FPS, f1 = (wf(24) + 6) / FPS;
      const stopB = Ps("line", -0.9, 4.6), stopL = Ps("line", -1.5, 3.5), stopK = Ps("line", -0.6, 5.7);
      walker(1, BOSS, "boss", Ps("line", -0.9, 12.0), stopB, f0, f1, [[0, "determined"], [wf(25), "smug"]], f >= wf(28) ? G : {}, { face: camPt() });
      walker(2, LANKY, "lanky", Ps("line", -1.5, 12.6), stopL, f0 + 0.1, f1 + 0.3, [[0, "determined"], [wf(26), "smile_closed"]], {}, { scale: 1.04, face: stopB });
      walker(3, KID, "kid", Ps("line", -0.6, 14.4), stopK, f0 + 0.2, f1 + 0.5, [[0, "curious"], [wf(27), "grin"]], {}, { scale: 0.95, face: stopB });
      if (f >= wf(28)) prop("clipboard", chest(stopB), 0, true); break; }
    case 4: case 9: { // the railway office: the clerk reads the papers (4: the boss waits across the desk; the clerk nods; 9: alone, later: fake)
      const ck = Ps("office", -0.1, 0.05), bs = Ps("office", 0.85, 0.95);
      const nod = id === 4 && f >= wf(46) && f < wf(46) + 14 ? 6 * Math.sin((f - wf(46)) / 14 * Math.PI * 2) : 0;
      actor(4, CLERK, "clerk", still(ck), { ...G, headTilt: nod } as FrontOpts, id === 4 ? [[0, "skeptic"], [wf(35), "curious"], [wf(45), "smile_closed"]] : [[0, "blank"], [wf(108), "curious"], [wf(111), "skeptic"], [wf(116), "shock"]],
        { face: id === 4 ? bs : camPt(), sweat: id === 9 && f >= wf(116) ? clamp01((f - wf(116)) / 25) : undefined });
      prop("clipboard", chest(ck), 0, true);
      if (id === 4) actor(1, BOSS, "boss", still(bs), {}, [[0, "smile_closed"], [wf(38), "nervous"], [wf(46), "smug"]], { face: ck, sweat: f >= wf(38) && f < wf(46) ? 0.5 : undefined }); break; }
    case 5: { // piece by piece: the lanky one unbolts with his wrench (turned to the bridge), the crane lifts the sections away one after another
      const lifts = [0, 1, 2, 3].map((k) => wf(51) + k * 24); out.state.panels = [0, 1, 2, 3, 4, 5].map((k) => { if (k > 3) return 0; const u = (f - lifts[k]) / 24; return u < 0 ? 0 : u >= 1 ? -1 : 3.5 * smooth(u); });
      const cur = lifts.findIndex((a) => f >= a && f < a + 24); out.state.hook = cur >= 0 ? panelPos(cur, out.state.panels[cur]) : panelPos(Math.min(3, lifts.filter((a) => f >= a + 24).length), 0);
      trucks(lifts.filter((a) => f >= a + 24).length);
      const bridge = Ps("line", 0, 0), lk = Ps("line", -1.0, 3.8);
      actor(1, BOSS, "boss", still(Ps("line", -0.1, 4.3)), { pose: "point" } as FrontOpts, [[0, "determined"]], { face: bridge });
      actor(2, LANKY, "lanky", still(lk), G, [[0, "gritted"], [wf(55), "determined"]], { scale: 1.04, face: bridge }); prop("wrench", chest(lk, 1.04), 0.4 * Math.sin(t * 9), true);
      actor(3, KID, "kid", still(Ps("line", -1.8, 4.6)), {}, [[0, "curious"], [wf(54), "smile_closed"]], { scale: 0.95, face: bridge }); break; }
    case 6: case 7: { // the police pull up; the thieves don't run; the boss hands over the papers; the officers read them... and wave them back to work
      out.state.panels = HALF; trucks(4);
      // the patrol car: drives up the service road at speed, brakes hard (nose dips) and stops; wheels turn with the distance, lightbar flashing
      const D = 26, T = 66, a6 = wf(58), u = id === 6 ? clamp01((f - a6) / T) : 1, dist = D * (1 - (1 - u) * (1 - u)), stopF = a6 + T;
      prop("police", [o[0] + CARX, 0, o[2] + 3.0 - D + dist], Math.PI / 2);
      out.state.carRoll = dist / 0.33; out.state.carLights = 1;
      out.state.carPitch = id === 6 ? (f < stopF ? 0.035 * smooth((f - a6 - 20) / 30) : 0.035 * Math.exp(-(f - stopF) / 5) * Math.cos((f - stopF) * 0.5)) : 0;
      const out_ = id === 7 || f >= stopF + 6;
      const b = Ps("line", -0.1, 4.3), c1 = Ps("line", 1.05, 4.5), c2 = Ps("line", 2.4, 4.0), l = Ps("line", -1.0, 3.8), k = Ps("line", -1.8, 4.6), car = Ps("line", CARX, 3.0);
      const cops = out_ ? c1 : car;
      actor(1, BOSS, "boss", still(b), id === 6 && f >= wf(70) && f < wf(73) ? G : {}, id === 6 ? [[0, "determined"], [wf(63), "nervous"], [wf(68), "smile_closed"], [wf(73), "smug"]] : [[0, "smile_closed"], [wf(81), "grin"]],
        { face: cops, sweat: id === 6 && f >= wf(64) && f < wf(70) ? clamp01((f - wf(64)) / 30) : undefined });
      actor(2, LANKY, "lanky", still(l), {}, [[0, "nervous"], [wf(68), "smile_closed"]], { scale: 1.04, face: id === 6 && f >= wf(65) && f < wf(68) ? b : cops });
      actor(3, KID, "kid", still(k), {}, [[0, "uhoh"], [wf(68), "smile_closed"]], { scale: 0.95, face: id === 6 && f >= wf(65) && f < wf(68) ? b : cops });
      if (out_) { const reading = id === 7 && f < wf(82);
        const walkIn = id === 6 && f < stopF + 6 + 40;
        if (walkIn) { walker(5, COP1, "cop1", Ps("line", CARX - 1.1, 2.4), c1, (stopF + 6) / FPS, (stopF + 44) / FPS, [[0, "stern"]], {}, { face: b }); walker(6, COP2, "cop2", Ps("line", CARX - 1.1, 3.8), c2, (stopF + 10) / FPS, (stopF + 40) / FPS, [[0, "grumpy"]], {}, { face: b }); }
        else {
        actor(5, COP1, "cop1", still(c1), reading || (id === 6 && f >= wf(73)) ? G : id === 7 && f >= wf(84) ? { pose: "point" } as FrontOpts : {}, id === 6 ? [[0, "stern"], [wf(73), "skeptic"]] : [[0, "skeptic"], [wf(78), "curious"], [wf(80), "smile_closed"]], { face: reading ? camPt() : b });
        actor(6, COP2, "cop2", still(c2), {}, id === 6 ? [[0, "grumpy"], [wf(71), "skeptic"]] : [[0, "curious"], [wf(80), "smile_closed"]], { face: id === 7 && f < wf(80) ? c1 : b }); } }
      if (id === 6) { if (f < wf(70)) prop("clipboard", chest(b), 0, true); else prop("clipboard", lerp3(chest(b), chest(c1), smooth((f - wf(70)) / 8)), 0, true); }
      else prop("clipboard", f < wf(82) ? chest(c1) : lerp3(chest(c1), chest(b), smooth((f - wf(82)) / 8)), 0, true);
      break; }
    case 8: { // carrying on from the police: the cops walk back to their car and drive off, the last two sections come down, the three
      // walk over to the rails; then the railway tracks too: segment after segment onto the truck
      const a8 = wf(86), lastLift = (k: number) => { const u = (f - (a8 + (k - 4) * 18)) / 24; return u < 0 ? 0 : u >= 1 ? -1 : 3.5 * smooth(u); };
      out.state.panels = [-1, -1, -1, -1, lastLift(4), lastLift(5)]; trucks(f < a8 + 42 ? 4 : 6); out.state.railLoad = f >= wf(92) ? 1 : 0;
      const n = Math.min(12, Math.floor((f - wf(88)) / 7)); out.state.tracks = Math.max(0, n);
      const lifting = f < a8 + 42; out.state.hook = lifting ? panelPos(f < a8 + 18 ? 4 : 5, Math.max(0, f < a8 + 18 ? lastLift(4) : lastLift(5))) : [o[0] - 1.2, 3.2 + 1.2 * Math.sin(f * 0.15), o[2] + 4.0];
      const D8 = 26, carGo = clamp01((f - (a8 + 34)) / 50), gone = 24 * carGo * carGo; if (carGo < 1) { prop("police", [o[0] + CARX, 0, o[2] + 3.0 + gone], Math.PI / 2); out.state.carRoll = (D8 + gone) / 0.33; out.state.carLights = 1; out.state.carPitch = -0.02 * Math.sin(Math.PI * Math.min(1, carGo * 3)); }
      if (f < a8 + 34) { walker(5, COP1, "cop1", Ps("line", 1.05, 4.5), Ps("line", CARX - 1.1, 2.4), a8 / FPS, (a8 + 32) / FPS, [[0, "smile_closed"]]); walker(6, COP2, "cop2", Ps("line", 2.4, 4.0), Ps("line", CARX - 1.1, 3.8), a8 / FPS, (a8 + 28) / FPS, [[0, "smile_closed"]]); }
      const rails = Ps("line", 0, -10), w0 = a8 / FPS, w1 = (a8 + 36) / FPS;
      walker(1, BOSS, "boss", Ps("line", -0.1, 4.3), Ps("line", -2.0, 4.8), w0, w1, [[0, "smug"], [wf(95), "grin"]], f > a8 + 36 ? { pose: "point" } as FrontOpts : {}, { face: rails });
      walker(2, LANKY, "lanky", Ps("line", -1.0, 3.8), Ps("line", 1.6, 2.2), w0 + 0.9, w1 + 0.6, [[0, "gritted"], [wf(97), "determined"]], f > a8 + 54 ? G : {}, { scale: 1.04, face: rails });
      if (f > a8 + 54) prop("wrench", chest(Ps("line", 1.6, 2.2), 1.04), 0.4 * Math.sin(t * 9), true);
      walker(3, KID, "kid", Ps("line", -1.8, 4.6), Ps("line", -1.7, 1.0), w0, w1, [[0, "curious"], [wf(98), "smile_closed"]], {}, { scale: 0.95, face: rails }); break; }
    case 10: { // the scrapyard: the boss counts the cash, the two watch him, grinning
      const b = Ps("scrap", 0, 0.4), l = Ps("scrap", -0.85, 0.1), k = Ps("scrap", 0.8, 0.2);
      actor(1, BOSS, "boss", still(b), G, [[0, "smug"], [wf(124), "grin"]], { face: camPt() }); prop("cash", chest(b), 0.2, true);
      actor(2, LANKY, "lanky", still(l), {}, [[0, "curious"], [wf(122), "grin"]], { scale: 1.04, face: b });
      actor(3, KID, "kid", still(k), {}, [[0, "joy"]], { scale: 0.95, face: b }); break; }
    case 11: { // replacing it: the two officials stare up at the stairs to nowhere (from behind); "Millions": they turn to each other
      out.state.panels = GONE; out.state.tracks = 12;
      const ck = Ps("line", -0.5, 21.0), ch = Ps("line", 0.45, 20.8), gap = Ps("line", 0, 0);
      actor(4, CLERK, "clerk", still(ck), {}, [[0, "blank"], [wf(129), "stunned"]], { face: f < wf(129) ? gap : ch });
      actor(7, CHIEF, "chief", still(ch), {}, [[0, "sad"], [wf(129), "cry"]], { face: f < wf(129) ? gap : ck }); break; }
  }
  void W;
  return out;
};
