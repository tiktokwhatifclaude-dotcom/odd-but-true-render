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
import { W, wf, V3 as V3t, at3, SetName } from "./story";
import { drawItem, ITEM_SIZE, ItemName } from "./items";
import { perform, applyFront, Beat } from "./acting";


const who = (i: number, o: Outfit, okey: string) => ({ i, o, okey });
const FRONT = { side: false, mirror: false };
const PHYS_K = 0.6; // calm: secondary motion barely visible (user: wobble minimal)
const STEP = 1.6, WS = 0.6;
const ph = (dist: number, stride = 1) => Math.round((((dist / (STEP * stride)) % 1) + 1) % 1 * 48) / 48;


// ---- the cast: everyone clearly different (hair, hats, builds, skin, clothes, sensible accessories) ----
const HIM: Outfit = { headW: 1.0, headH: 1.06, headEgg: 0.04, bodyW: 0.95, jacket: "#3a6ab0", pants: "#3a4a6a", boots: "#2a2a2a", hat: "curly", hair: "#6a4024", skin: "#e8b890", top: "hoodie", browK: 1.2, freckles: true, cheeks: "#f0a090" };
const STR1: Outfit = { headW: 0.92, headH: 1.04, headEgg: 0.1, jacket: "#2a8a8a", pants: "#3a3a4a", boots: "#2a1e14", hat: "long", hair: "#e0b850", skin: "#f4cca8", glasses: true, top: "cardigan", shirt: "#f4efe4", build: "thin", cheeks: "#f0909a" };
const STR2: Outfit = { headW: 1.02, headH: 0.94, headEgg: -0.06, jacket: "#f2c21a", pants: "#2a2a3a", boots: "#e8e8e8", hat: "bun", hair: "#1a1210", skin: "#9a6440", top: "zip", cheeks: "#e08a90", freckles: true };
const ARTIST: Outfit = { headW: 1.08, headH: 1.0, headEgg: -0.08, bodyW: 1.05, jacket: "#7a5a3a", pants: "#3a3028", boots: "#3a2a1a", hat: "curly", hair: "#9a9a9a", skin: "#e0b088", beard: "#bcbcbc", beardK: 0.8, top: "cardigan", shirt: "#e8e0c8", wrinkles: true, glasses: true };
const CAMPER: Outfit = { headW: 0.94, headH: 1.12, headEgg: 0.06, bodyW: 0.9, jacket: "#3a6a3a", pants: "#6a5a3a", boots: "#4a3220", hat: "straw", skin: "#c8946a", top: "flannel", plaid: "#1a3a1a", build: "tall", beard: "#3a2a1a", beardK: 0.2 };
const FIRE: Outfit = { headW: 1.04, headH: 1.0, bodyBox: 1.1, bodyW: 1.08, jacket: "#2a2a30", pants: "#2a2a30", boots: "#101010", hat: "helmet", skin: "#7a4a2a", moustache: "#1a1410", top: "uniform", browK: 1.4, build: "stout" };
const GEN: Outfit = { headW: 1.1, headH: 0.94, headEgg: -0.1, bodyW: 1.1, bodyEgg: 0.2, jacket: "#d87a2a", pants: "#5a4a3a", boots: "#2a1e14", hat: "cap", cap: "#2a2a30", skin: "#f0c8a8", top: "zip", moustache: "#6a3a1a" };
const PARTY: Outfit = { headW: 0.96, headH: 1.04, jacket: "#c8282a", pants: "#2a2a30", boots: "#e8e8e8", hat: "spiky", hair: "#2a5ac8", skin: "#e8b890", top: "hoodie", build: "thin", cheeks: "#f0909a" };
const COMIC: Outfit = { headW: 1.12, headH: 1.02, headEgg: -0.04, bodyW: 1.1, bodyEgg: 0.25, jacket: "#f2efe6", pants: "#2a2a3a", boots: "#2a2a2a", hat: "bald", skin: "#f0c8a8", glasses: true, bowtie: "#c8281e", suspenders: "#2a3a6a", top: "zip", build: "stout", cheeks: "#f0909a" };
const ROCK: Outfit = { headW: 0.9, headH: 1.12, headEgg: 0.1, bodyW: 0.86, jacket: "#1a1a1e", pants: "#1a1a1e", boots: "#1a1a1a", hat: "long", hair: "#101012", skin: "#f4d8c0", top: "zip", build: "tall", browK: 1.4 };
const DIRECTOR: Outfit = { headW: 1.06, headH: 1.0, headEgg: -0.06, bodyW: 1.08, bodyEgg: 0.2, jacket: "#7a2a3a", pants: "#2a2a30", boots: "#2a1e14", hat: "beret", cap: "#1e1e24", skin: "#e0b088", glasses: true, beard: "#8a8a8a", beardK: 0.6, top: "cardigan", shirt: "#f4efe4", build: "stout" };
const MAYOR: Outfit = { headW: 1.08, headH: 1.04, bodyBox: 1.0, jacket: "#2a3a5a", pants: "#2a3a5a", boots: "#1a1a1a", hat: "hair", hair: "#c8c8c8", skin: "#e8b890", moustache: "#c8c8c8", sash: "#c8281e", top: "zip", shirt: "#f4efe4", wrinkles: true };
const ACTRESS: Outfit = { headW: 0.94, headH: 1.0, headEgg: 0.12, jacket: "#3a8a4a", pants: "#3a3a4a", boots: "#2a1e14", hat: "curly", hair: "#c8602a", skin: "#f4cca8", dress: "#3a8a4a", freckles: true, cheeks: "#f0909a", build: "thin" };
const PAL1: Outfit = { headW: 1.04, headH: 0.98, jacket: "#8a6aa8", pants: "#3a3a4a", boots: "#e8e8e8", hat: "cap", cap: "#2a5a2a", skin: "#5a3a22", top: "hoodie" };
const PAL2: Outfit = { headW: 0.92, headH: 1.1, jacket: "#c87a2a", pants: "#3a3028", boots: "#2a1e14", hat: "spiky", hair: "#2a1a10", skin: "#c8946a", top: "zip", build: "tall", glasses: true };
const PAL3: Outfit = { headW: 1.0, headH: 1.0, headEgg: 0.1, jacket: "#5a6a7a", pants: "#4a4040", boots: "#2a1e14", hat: "long", hair: "#6a4020", skin: "#f0c8a8", dress: "#5a6a7a", cheeks: "#f0909a" };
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
  const Ps = (s: SetName, x: number, z = 0, y = 0): V3t => { const o = at3(s); return [o[0] + x, y, o[2] + z]; };
  /** an item card: hand-held (centre at p) or standing (bottom at p); hgt = height in metres */
  const item = (n: ItemName, p: V3t, hgt: number, stand = false, rot = 0) => { const [cw, ch] = ITEM_SIZE[n]; const w = hgt * cw / ch;
    FX("item|" + n, cw, ch, drawItem(n), p[0], p[1] + (stand ? hgt / 2 : 0), p[2], w, hgt, false, rot); };
  /** where the hands are for pose "give" (chest, a little toward the camera) and "raise" (beside the head) */
  const chest = (p: V3t, sc = 1): V3t => near([p[0], p[1] + 1.0 * sc, p[2]], 0.14);
  const raised = (p: V3t, sc = 1): V3t => near([p[0], p[1] + 1.56 * sc, p[2]], 0.12, 0.3 * sc);
  const lerp3 = (a: V3t, b: V3t, k: number): V3t => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + 0.25 * Math.sin(Math.PI * k), a[2] + (b[2] - a[2]) * k];
  /** a swap at frame fs: his item goes to them, theirs to him (both fly in an arc over 8 frames) */
  /** a white cartoon puff: six round clouds that swell and fade over 10 frames */
  const poof = (p: V3t, f0: number, size = 0.5) => { const k = (f - f0) / 10; if (k < 0 || k >= 1) return; const q = Math.round(k * 9);
    FX("poof|" + q, 256, 256, (pen) => { const g = pen.g; g.globalAlpha = 1 - k * k; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = 40 + 50 * k, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r * 0.8;
      g.beginPath(); g.arc(x, y, 30 + 16 * k, 0, 7); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 6; g.strokeStyle = "#0c0a0b"; g.stroke(); } g.globalAlpha = 1; }, p[0], p[1], p[2] + 0.01, size * (0.8 + 0.6 * k), size * (0.8 + 0.6 * k), true); };
  /** a new item lands with a little overshoot */
  const pop = (fs: number) => f < fs ? 1 : 1 + 0.35 * Math.exp(-(f - fs) / 3) * Math.cos((f - fs) * 0.7);
  const swap = (me: V3t, them: V3t, mine: ItemName | null, theirs: ItemName | null, fs: number, hm = 0.3, ht = 0.3) => {
    const k = smooth((f - fs) / 8);
    if (mine) item(mine, lerp3(chest(me), chest(them), k), hm);
    if (theirs) item(theirs, lerp3(chest(them), chest(me), k), ht * pop(fs + 8));
    poof(chest(me), fs + 7, 0.45);
  };
  const G = { pose: "give" } as FrontOpts, Rz = { pose: "raise" } as FrontOpts;
  switch (id) {
    case 1: case 19: { // he holds the tiny paperclip up (the house behind; at the end the giant statue beside him)
      const p = Ps("town", id === 19 ? -0.3 : 0, id === 19 ? 0.4 : 0);
      actor(1, HIM, "him", still(p), Rz, id === 1 ? [[0, "grin"], [wf(8), "smug"]] : [[0, "smile"], [wf(184), "grin"]], { gestures: false });
      item("clip", raised(p), 0.16); break; }
    case 2: { // at his desk: types, posts the paperclip; insert on the screen
      if (f < wf(18)) { const p = Ps("room", 0, -0.12); actor(1, HIM, "him", still(p), { pose: "type", act: (f % 20) / 20 } as FrontOpts, [[0, "curious"], [wf(15), "grin"]], { gestures: false }); item("laptopback", Ps("room", 0, 0.42, 0.76), 0.24, true); }
      else item("laptop", Ps("room", 0, 0.14, 0.92), 0.3 * (1 + 0.04 * smooth((f - wf(18)) / 30))); break; }
    case 3: { // two strangers with a fish-shaped pen: "Deal."
      const me = Ps("city", -0.55), a = Ps("city", 0.45, -0.05), b2 = Ps("city", 1.0, -0.25);
      actor(1, HIM, "him", still(me), G, [[0, "curious"], [wf(29), "grin"], [wf(36), "joy"]], { gestures: false });
      actor(2, STR1, "s1", walk(Ps("city", 1.6, -0.4), a, wf(25), wf(28)), f >= wf(36) ? G : {}, [[0, "smile"], [wf(36), "joy"]], { mode: f < wf(28) ? "stroll" : "stand", phase: t * 1.6, gestures: false });
      actor(3, STR2, "s2", walk(Ps("city", 2.2, -0.6), b2, wf(25), wf(28)), f < wf(36) ? G : {}, [[0, "grin"], [wf(36), "laugh"]], { mode: f < wf(28) ? "stroll" : "stand", phase: t * 1.6 + 0.5, gestures: false, scale: 0.96 });
      if (f >= wf(28)) swap(me, f < wf(36) ? b2 : a, "clip", "fishpen", wf(36), 0.13, 0.2); else item("clip", chest(me), 0.13); break; }
    case 4: { const me = Ps("door", -0.5), o = Ps("door", 0.5); // the fish pen becomes a doorknob
      actor(1, HIM, "him", still(me), G, [[0, "grin"], [wf(41), "joy"]], { gestures: false }); actor(4, ARTIST, "art", still(o), G, [[0, "curious"], [wf(40), "smile"]], { gestures: false });
      swap(me, o, "fishpen", "doorknob", wf(40), 0.2, 0.22); break; }
    case 5: { const me = Ps("road", -0.5), o = Ps("road", 0.5); // the doorknob, a camping stove
      actor(1, HIM, "him", still(me), G, [[0, "smile"], [wf(46), "grin"]], { gestures: false }); actor(5, CAMPER, "cmp", still(o), G, [[0, "curious"], [wf(45), "smile"]], { gestures: false });
      swap(me, o, "doorknob", "stove", wf(45), 0.22, 0.34); break; }
    case 6: { // the stove becomes a generator... a firefighter confiscates it
      const me = Ps("plant", -0.55), o = Ps("plant", 0.45), gp0 = Ps("plant", 0.05, 0.25), took = f >= wf(53) + 6;
      const chase = f >= wf(55) + 6; actor(1, HIM, "him", chase ? walk(me, Ps("plant", 0.6, -0.1), wf(55) + 6, wf(57) + 12) : still(me), f < wf(51) ? G : chase ? { pose: "point", mirror: true } as FrontOpts : {}, [[0, "grin"], [wf(51), "joy"], [wf(53) + 6, "shock"], [wf(55) + 6, "gasp"]], { gestures: false, mode: chase ? "stroll" : "stand", phase: t * 2.2, kick: hop((wf(53) + 6) / FPS, 0.1) });
      if (f < wf(52)) { actor(6, GEN, "gen", still(o), {}, [[0, "smile"]], { gestures: false }); if (f < wf(51)) item("stove", lerp3(chest(me), chest(o), smooth((f - wf(50)) / 8)), 0.34); }
      const fp = walk(Ps("plant", 2.0, -0.2), Ps("plant", 0.55, 0.25), wf(52), wf(53) + 4), fp2 = walk(Ps("plant", 0.55, 0.25), Ps("plant", 1.6, -0.2), wf(55) + 4, wf(57) + 10);
      if (f >= wf(52)) actor(7, FIRE, "fire", f < wf(55) + 4 ? fp : fp2, took ? G : {}, [[0, "stern"]], { mode: (f < wf(53) + 4 || f >= wf(55) + 4) ? "stroll" : "stand", phase: t * 1.8, gestures: false });
      if (f >= wf(51)) { poof(chest(me), wf(51) - 2, 0.6); if (!took) item("generator", gp0, 0.55 * pop(wf(51)), true); else { const fpp = (f < wf(55) + 4 ? fp : fp2)(t); item("generator", chest(fpp), 0.5); } }
      break; }
    case 7: { // he got it back: a party kit (an empty keg + a paper promising beer)
      const me = Ps("cafe", -0.55), o = Ps("cafe", 0.5), sw = wf(65), k = smooth((f - sw) / 8);
      actor(1, HIM, "him", still(me), f >= sw ? G : {}, [[0, "smile"], [wf(66), "grin"], [wf(76), "laugh"]], { gestures: false });
      actor(8, PARTY, "pty", still(o), f < sw ? G : {}, [[0, "grin"], [sw, "joy"]], { gestures: false });
      item("generator", lerp3(Ps("cafe", -0.45, 0.75), Ps("cafe", 0.5, 0.75), k).map((v, i) => i === 1 ? 0 : v) as V3t, 0.55, true);
      item("keg", lerp3(Ps("cafe", 0.75, -0.4), Ps("cafe", -0.8, -0.4), k).map((v, i) => i === 1 ? 0 : v) as V3t, 0.55, true);
      item("beerpaper", lerp3(chest(o), chest(me), k), 0.22); break; }
    case 8: { // a comedian wants that so badly he gives his snowmobile; he rides off on it
      const me = Ps("garage", -0.55), o = Ps("garage", 0.5), sw = wf(85), k = smooth((f - sw) / 10), ride = f >= wf(87) + 4, rk = clamp01((f - wf(87) - 4) / 34);
      const sm = ride ? lerp3(Ps("garage", -0.35, 0.35), Ps("garage", 2.6, 0.75), rk).map((v, i) => i === 1 ? 0 : v) as V3t : lerp3(Ps("garage", 0.75, -1.3), Ps("garage", -0.35, 0.35), k).map((v, i) => i === 1 ? 0 : v) as V3t;
      if (!ride) actor(1, HIM, "him", still(me), f < sw ? G : {}, [[0, "smile"], [wf(86), "joy"]], { gestures: false });
      else actor(1, HIM, "him", () => [sm[0] + 0.05, 0.18, sm[2] - 0.05], { pose: "hooray" } as FrontOpts, [[0, "joy"]], { gestures: false, mode: "chair", shadow: false });
      actor(9, COMIC, "com", still(o), f >= sw ? G : {}, [[0, "curious"], [wf(81), "joy"], [wf(84), "laugh"]], { gestures: false, kick: hop(wf(82) / FPS, 0.14) });
      item(ride ? "snowmobileR" : "snowmobile", sm, 0.85 * pop(sw + 10), true); poof(chest(me), sw + 8, 0.5);
      item("keg", lerp3(Ps("garage", -0.55, 0.7), Ps("garage", 0.6, 0.7), k).map((v, i) => i === 1 ? 0 : v) as V3t, 0.55, true);
      item("beerpaper", lerp3(chest(me), chest(o), k), 0.22); break; }
    case 9: { const me = walk(Ps("garden", -0.2, -1.4), Ps("garden", 0.1, 0.5), wf(90), wf(95))(t); // the trip: he strolls toward us with a suitcase
      actor(1, HIM, "him", () => me, G, [[0, "joy"]], { gestures: false, mode: "stroll", phase: t * 1.8 }); item("suitcase", chest(me), 0.42); break; }
    case 10: { const me = Ps("road", -0.55, 0.7), tp = walk(Ps("road", 3.2, -0.6), Ps("road", 0.45, -0.6), wf(96), wf(97) + 6)(t); // the truck drives in; he cheers
      actor(1, HIM, "him", still(me), { pose: "hooray" } as FrontOpts, [[0, "joy"]], { gestures: false, kick: hop((wf(97) + 6) / FPS, 0.12) }); item("truck", tp, 1.9, true); break; }
    case 11: { const me = Ps("white", 0); actor(1, HIM, "him", still(me), Rz, [[0, "joy"]], { gestures: false, kick: hop(wf(101) / FPS, 0.14) }); item("record", raised(me), 0.3 * pop(wf(100) + 2)); break; }
    case 12: { const me = Ps("loft", 0); actor(1, HIM, "him", still(me), Rz, [[0, "grin"], [wf(110), "smug"]], { gestures: false }); item("keys", raised(me), 0.3, false, 0.35 * Math.sin(t * 14)); break; }
    case 13: { // an afternoon with a rock star
      const me = Ps("studio", -0.5), o = Ps("studio", 0.5);
      actor(1, HIM, "him", still(me), {}, [[0, "stunned"], [wf(118), "joy"]], { gestures: false, kick: hop(wf(118) / FPS, 0.16) });
      actor(10, ROCK, "rock", still(o), G, [[0, "smug"], [wf(119), "grin"]], { gestures: false }); item("guitar", chest(o), 0.85); break; }
    case 14: { // ...traded for a snow globe
      const me = Ps("studio", -0.45); actor(1, HIM, "him", still(me), { pose: "give", headTilt: 0.18 } as FrontOpts, [[0, "sheepish"], [wf(125), "smile"]], { gestures: false }); item("globe", chest(me), 0.3 * pop(wf(121) + 2)); poof(chest(me), wf(121), 0.45); break; }
    case 15: { // everyone thinks he has lost his mind
      const me = Ps("city", -0.15, 0.3);
      actor(1, HIM, "him", still(me), G, [[0, "smug"]], { gestures: false }); item("globe", chest(me), 0.3);
      actor(11, PAL1, "p1", still(Ps("city", -0.95, -0.3)), {}, [[0, "laugh"]], { gestures: false, jit: 0.015 });
      actor(12, PAL2, "p2", still(Ps("city", 0.7, -0.2)), {}, [[0, "grumpy"]], { gestures: false, jit: 0.01 });
      actor(13, PAL3, "p3", still(Ps("city", 1.25, -0.6)), {}, [[0, "laugh"]], { gestures: false, scale: 0.95, jit: 0.015 }); break; }
    case 16: { // the director who collects snow globes: a role in his movie
      const me = Ps("xmas", -0.5), o = Ps("xmas", 0.5), sw = wf(144);
      actor(1, HIM, "him", still(me), G, [[0, "smile"], [wf(146), "joy"]], { gestures: false });
      actor(14, DIRECTOR, "dir", still(o), f >= sw ? G : {}, [[0, "curious"], [wf(138), "gasp"], [wf(141), "joy"], [wf(146), "laugh"]], { gestures: false, kick: hop(wf(139) / FPS, 0.16) });
      if (f >= sw) swap(me, o, "globe", "clapper", sw, 0.3, 0.28); else item("globe", chest(me), 0.3); break; }
    case 17: { // the tiny town: the mayor gives him a house; one of its people gets the movie role
      const me = Ps("town", -0.05), may = Ps("town", 0.8, -0.1), act = Ps("town", -0.85, -0.15), sw = wf(158);
      actor(1, HIM, "him", still(me), G, [[0, "curious"], [wf(160), "joy"], [wf(168), "laugh"]], { gestures: false });
      actor(15, MAYOR, "may", still(may), f < sw ? G : {}, [[0, "smile"], [wf(160), "grin"]], { gestures: false });
      actor(16, ACTRESS, "act", still(act), f >= wf(164) ? G : {}, [[0, "curious"], [wf(165), "joy"]], { gestures: false, kick: hop(wf(166) / FPS, 0.16) });
      // the key goes to him at "offered him"; then he hands the clapper to her at "one of its people"
      { const k = smooth((f - sw) / 8); item("housekey", lerp3(chest(may), chest(me), k), 0.16 * pop(sw + 8)); poof(chest(me), sw + 7, 0.4); }
      if (f >= wf(160)) [[PAL1, -1.7, -1.6], [PAL2, -0.9, -2.0], [PAL3, 0.1, -2.3], [STR2, 1.0, -2.0], [CAMPER, 1.8, -1.6], [ARTIST, -2.4, -2.4], [GEN, 2.5, -2.5]].forEach(([o2, x, z], n) =>
        actor(20 + n, o2 as Outfit, "town" + n, still(Ps("town", x as number, z as number)), n % 2 ? { pose: "hooray" } as FrontOpts : {}, [[0, n % 2 ? "joy" : "laugh"]], { gestures: false, kick: hop((wf(161) + n * 3) / FPS, 0.12) }));
      { const k = smooth((f - wf(164)) / 8); item("clapper", lerp3(chest(me), chest(act), k), 0.26); }
      break; }
    case 18: { // fourteen trades: every item in a line leading up to the house, each bigger than the last
      const L: [ItemName, number][] = [["clip", 0.18], ["fishpen", 0.16], ["doorknob", 0.24], ["stove", 0.3], ["generator", 0.42], ["keg", 0.55], ["snowmobile", 0.62], ["suitcase", 0.55], ["truck", 1.2], ["record", 0.6], ["keys", 0.55], ["guitar", 1.3], ["globe", 0.9], ["clapper", 0.95], ["housekey", 0.9]];
      const vis = Math.min(L.length, Math.floor((f - wf(172)) / 2.6) + 1);
      L.slice(0, vis).forEach(([n, hgt], i) => item(n, Ps("town", -0.75 + i * 0.16 + 0.25 * Math.sin(i * 1.3), 1.7 - i * 0.62), hgt * 1.5, true));
      break; }
  }
  void W;
  return out;
};
