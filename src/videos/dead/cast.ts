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
import { W, wf, V3 as V3t, OFFICE, FIELD, JAIL, HALL, OFFICIAL, LAL_OFF, WIFE_OFF, COUS_OFF, WALKIN, FUNWALK, PORCH } from "./story";
import { perform, applyFront, Beat } from "./acting";

const who = (i: number, o: Outfit, okey: string) => ({ i, o, okey });
const FRONT = { side: false, mirror: false };
const PHYS_K = 0.6; // calm: secondary motion barely visible (user: wobble minimal)
const STEP = 1.6, WS = 0.6;
const ph = (dist: number, stride = 1) => Math.round((((dist / (STEP * stride)) % 1) + 1) % 1 * 48) / 48;


// ---- the cast ----
const LAL: Outfit = { jacket: "#efeadc", pants: "#e4dccb", boots: "#5a3a22", hat: "hair", hair: "#1a1614", moustache: "#1a1614", skin: "#b07a52", buttons: "#c9b48a" };
const LAL_OLD: Outfit = { ...LAL, hair: "#b8b4ac", moustache: "#d8d4cc" };
const OFF: Outfit = { jacket: "#9a8a62", pants: "#6a5a40", boots: "#2a2018", hat: "hair", hair: "#2a2420", moustache: "#2a2420", glasses: true, skin: "#a8754e", build: "stout", buttons: "#5a4a30" };
const OFF_OLD: Outfit = { ...OFF, hair: "#a8a49c", moustache: "#c8c4bc" };
const COUS1: Outfit = { jacket: "#6a4a8a", pants: "#3a3040", boots: "#2a2018", hat: "hair", hair: "#1a1614", moustache: "#1a1614", skin: "#9a6a44" };
const COUS2: Outfit = { jacket: "#3a6a5a", pants: "#2e3a32", boots: "#2a2018", hat: "cap", cap: "#d8d0bc", skin: "#a87650", build: "stout" };
const WIFE: Outfit = { jacket: "#c0306a", pants: "#8a1f48", boots: "#3a2018", hat: "bun", hair: "#1a1614", dress: "#c0306a", skin: "#b07a52" };
const CLERK: Outfit = { jacket: "#e8e2d0", pants: "#5a5a62", boots: "#2a2018", hat: "hair", hair: "#3a3430", skin: "#9a6a44", glasses: true };
const GUARD: Outfit = { jacket: "#b09a62", pants: "#a08a56", boots: "#2a2018", hat: "cap", cap: "#8a7a4a", moustache: "#1a1614", skin: "#a8754e", build: "stout", buttons: "#d8c070" };
const CROWD: Outfit[] = [
  { jacket: "#e8d8a8", pants: "#d8ccb0", boots: "#3a2a1a", hat: "hair", hair: "#1a1614", skin: "#9a6a44", moustache: "#1a1614" },
  { jacket: "#d86a2a", pants: "#7a3a1a", boots: "#3a2a1a", hat: "bun", hair: "#1a1614", skin: "#b07a52", dress: "#d86a2a" },
  { jacket: "#4a7ab0", pants: "#2e3e5e", boots: "#3a2a1a", hat: "hair", hair: "#2a2220", skin: "#a8754e" },
  { jacket: "#f0ece2", pants: "#e0d8c8", boots: "#3a2a1a", hat: "hair", hair: "#9a9a9a", skin: "#8a5a3a", moustache: "#cfcfcf", glasses: true },
  { jacket: "#7a9a4a", pants: "#3a4a2a", boots: "#3a2a1a", hat: "cap", cap: "#e8e2d0", skin: "#b88458" },
  { jacket: "#b04a6a", pants: "#5a2a3a", boots: "#3a2a1a", hat: "bun", hair: "#1a1614", skin: "#9a6a44", dress: "#b04a6a" },
  { jacket: "#e8c23a", pants: "#4a3a2a", boots: "#3a2a1a", hat: "hair", hair: "#1a1614", skin: "#8a5a3a", moustache: "#1a1614", build: "stout" },
  { jacket: "#3a9a8a", pants: "#2a3a3a", boots: "#3a2a1a", hat: "bun", hair: "#2a1a14", skin: "#c08a60", dress: "#3a9a8a" },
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
export type WorldInfo = { frame: THREE.Vector3 };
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
  const O = (r: V3t) => add(OFFICE, r), Fd = (r: V3t) => add(FIELD, r), Jl = (r: V3t) => add(JAIL, r), Hl = (r: V3t) => add(HALL, r);
  const offP = O(OFFICIAL), lalP = O(LAL_OFF);
  /** the official at his desk (seated), turned to whoever is in front of him */
  const official = (o: Outfit, keys: [number, Expr][], face: V3t, ao: ActOpts = {}, fo: FrontOpts = {}) => actor(2, o, o === OFF ? "off" : "offo", still(offP), fo, keys, { mode: "chair", face, shadow: false, ...ao });
  /** the background of the office: a clerk typing at his own desk, a villager waiting on the bench */
  const officeLife = () => {
    actor(30, CLERK, "clerk", still(O([2.35, 0, -1.55])), { pose: "type" } as FrontOpts, [[0, "blank"]], { mode: "chair", face: O([2.35, 0, -0.6]), shadow: false });
    actor(31, CROWD[3], "wait", still(O([-2.9, 0, 0.9])), {}, [[0, "sad"]], { mode: "chair", face: O([0, 0, 0.9]), shadow: false });
  };
  switch (id) {
    case 1: // HOOK: the stamp slams DEAD; he shouts across the desk at the official, who couldn't care less
      officeLife();
      official(OFF, [[0, "blank"], [8, "smug"]], lalP);
      actor(1, LAL, "lal", still(lalP), {}, [[0, "gasp"], [14, "gritted"], [wf(6), "determined"], [wf(9), "gritted"]], { face: offP, talk: [[10, wf(6)], [wf(8), wf(11)]], jit: f < 12 ? 0.006 : 0 });
      break;
    case 2: // the record says DEAD; he glares
      officeLife();
      official(OFF, [[0, "smug"]], lalP);
      actor(1, LAL, "lal", still(lalP), {}, [[0, "grumpy"], [wf(17), "skeptic"]], { face: offP });
      break;
    case 3: { // the cousins slide the envelope across; the official rubs his hands
      officeLife();
      official(OFF, [[0, "curious"], [wf(23) + 6, "cheeky"], [wf(27), "smug"]], O([0.05, 0, 0.45]), {}, f >= wf(27) ? { pose: "rub", rub: f / 12 } : {});
      actor(3, COUS1, "c1", still(O(COUS_OFF[0])), {}, [[0, "cheeky"], [wf(29), "smug"]], { face: offP, talk: [[wf(21), wf(27)]] });
      actor(4, COUS2, "c2", still(O(COUS_OFF[1])), {}, [[0, "smug"], [wf(29), "grin"]], { face: offP });
      break;
    }
    case 4: case 5: { // the plot: the cousins drive their stakes in and gloat; "Family.": he watches from the lane
      const c1 = Fd([-0.45, 0, 0.15]), c2 = Fd([0.5, 0, -0.15]);
      actor(3, COUS1, "c1", still(c1), f >= wf(34) ? { pose: "rub", rub: f / 10 } : {}, [[0, "grin"], [wf(34), "laugh"]], { face: id === 5 ? Fd([1.5, 0, 1.3]) : c2 });
      actor(4, COUS2, "c2", still(c2), {}, [[0, "smug"], [wf(35), "grin"]], { face: id === 5 ? Fd([1.5, 0, 1.3]) : c1 });
      if (id === 5 || f >= wf(35)) actor(1, LAL, "lal", still(Fd([1.5, 0, 1.3])), {}, [[0, "blank"]], { face: Fd([0, 0, 0]) });
      break;
    }
    case 6: { // he walks in: "Hi, I'm alive." / "Sir, you're dead." stamp. "It says so right here."
      officeLife();
      official(OFF, [[0, "blank"], [wf(47), "smug"]], lalP, { talk: [[wf(47), wf(55)]] });
      const arr = wf(43) + 4;
      walker(1, LAL, "lal", O(WALKIN[0]), O(WALKIN[1]), wf(38) / FPS, arr / FPS, [[0, "smile"], [wf(44), "joy"], [wf(47), "uhoh"], [wf(50), "grumpy"]], {}, { face: offP, talk: [[wf(44), wf(47)]] });
      break;
    }
    case 7: // Step one: the lawsuit lands on the desk. The official yawns.
      officeLife();
      official(OFF, [[0, "blank"], [wf(58), "yawn"]], lalP);
      actor(1, LAL, "lal", still(lalP), {}, [[0, "determined"], [wf(59), "grumpy"]], { face: offP, talk: [[wf(55) + 4, wf(58)]] });
      break;
    case 8: { // Step two: gripping the bars, grinning; then smug at the guard
      const gp = Jl([1.05, 0, 1.35]), lp = Jl([0.0, 0, 0.12]);
      actor(1, LAL, "lal", still(lp), f < wf(68) ? { pose: "grip" } : {}, [[0, "grin"], [wf(65), "joy"], [wf(68), "smug"]], { face: f < wf(68) ? camPt() : gp, talk: [[wf(68), wf(75)]] });
      actor(5, GUARD, "guard", still(gp), {}, [[0, "skeptic"], [wf(69) + 4, "stunned"]], { face: lp });
      break;
    }
    case 9: { // Step three: the rally; he loses; two people still cheer
      const on = Hl([0, 0.45, -0.3]), lost = f >= wf(91);
      actor(1, LAL, "lal", still(on), {}, [[0, "determined"], [wf(85), "joy"], [wf(91), "sad"], [wf(96), "smug"]], { face: Hl([0, 0, 4]), talk: [[wf(76), wf(91)]] });
      for (let i = 0; i < 12; i++) { const r = Math.floor(i / 4), k = i % 4, p = Hl([-1.6 + 1.05 * k + 0.25 * hh(i, 2) + (r % 2) * 0.4, 0, 2.3 + 1.05 * r + 0.3 * hh(i, 3)]);
        const fan = i === 5 || i === 2, gone = lost && !fan;
        actor(10 + i, CROWD[i % 8], "cr" + i, still(p), {}, fan && f >= wf(93) ? [[0, "joy"]] : gone ? [[0, i % 3 ? "blank" : "yawn"]] : [[0, "curious"]],
          { face: gone ? [p[0] + (i % 2 ? 3 : -3), 0, p[2] + 2] : on, kick: fan ? hop((wf(94) + 3 * i) / FPS, 0.08) : undefined }); }
      break;
    }
    case 10: // Step four: his wife asks for a widow's pension; he looks on, pleased
      officeLife();
      official(OFF, [[0, "curious"], [wf(108), "stunned"], [wf(114), "dazed"]], O(WIFE_OFF));
      actor(6, WIFE, "wife", still(O(WIFE_OFF)), {}, [[0, "smile"], [wf(110), "sheepish"]], { face: offP, talk: [[wf(103), wf(113)]] });
      actor(1, LAL, "lal", still(lalP), {}, [[0, "determined"], [wf(113), "cheeky"]], { face: f >= wf(113) ? O(WIFE_OFF) : offP });
      break;
    case 11: { // Step five: his own funeral, mourners at his portrait... and he walks up
      const fr = wi ? wi.frame : null;
      if (fr) P({ ...person(cam, who(20, LAL, "lalp"), fr.x, fr.y - 0.02, fr.z, FRONT, { expr: "smile_closed", mode: "stand", blink: 0 } as FrontOpts, {}, 0.36) }, false);
      const port: V3t = Fd([-0.3, 0, -0.4]), MO: V3t[] = [[-1.2, 0, -0.1], [0.65, 0, -0.05], [-0.75, 0, 0.75], [0.25, 0, 0.85]];
      const arr = wf(125) + 10, lp: V3t = Fd(FUNWALK[1]);
      for (let i = 0; i < 4; i++) { const turn = wf(125) + 4 * i, me = Fd(MO[i]);
        actor(10 + i, CROWD[[1, 3, 5, 0][i]], "mo" + i, still(me), {}, [[0, i === 1 ? "sad" : "cry"], [turn, "shock"]], { face: f >= turn ? lp : port, kick: hop(turn / FPS, 0.06) }); }
      if (f >= wf(124) - 8) walker(1, LAL, "lal", Fd(FUNWALK[0]), lp, (wf(124) - 8) / FPS, arr / FPS, [[0, "joy"]], {}, { face: port });
      break;
    }
    case 12: // on his porch, typing: "the late Lal Bihari"
      actor(1, LAL, "lal", still(Fd(PORCH)), { pose: "type" } as FrontOpts, [[0, "determined"], [wf(136), "smug"], [wf(142), "cheeky"]], { mode: "chair", face: Fd([PORCH[0], 0, PORCH[2] + 2]), shadow: false });
      actor(6, WIFE, "wife", still(Fd([PORCH[0] - 1.3, 0, PORCH[2] - 0.5])), {}, [[0, "curious"], [wf(138), "skeptic"]], { face: Fd(PORCH) });
      break;
    case 13: // eighteen years later: "Yeah. You're alive." stamp ALIVE; he jumps for joy
      officeLife();
      official(OFF_OLD, [[0, "skeptic"], [wf(151), "curious"], [wf(156), "smile"]], lalP, { talk: [[wf(155), wf(159)]] });
      actor(1, LAL_OLD, "lalo", still(lalP), {}, [[0, "nervous"], [wf(153), "uhoh"], [wf(156) + 2, "joy"]], { face: offP, kick: hop(wf(157) / FPS, 0.1) });
      break;
    case 14: { // the Association of Dead People: him and the members on the stage, the crowd in front
      const on = Hl([0, 0.45, -0.45]);
      actor(1, LAL_OLD, "lalo", still(add(on, [0, 0, 0.12])), {}, [[0, "joy"], [wf(170), "grin"]], { face: Hl([0, 0, 4]), talk: [[wf(162), wf(168)]] });
      for (let i = 0; i < 4; i++) { const p = add(on, [[-1.3, -0.65, 0.65, 1.3][i], 0, -0.1]); actor(10 + i, CROWD[i + 2], "mb" + i, still(p), {}, [[0, i % 2 ? "grin" : "smile"], [wf(168) + 3 * i, "joy"]], { face: Hl([0, 0, 4]) }); }
      for (let i = 0; i < 8; i++) { const p = Hl([-1.5 + 1.0 * (i % 4) + 0.3 * hh(i, 4), 0, 2.6 + 1.1 * Math.floor(i / 4)]); actor(20 + i, CROWD[(i + 3) % 8], "au" + i, still(p), {}, [[0, i % 2 ? "smile" : "curious"]], { face: on }); }
      break;
    }
    case 15: { // the prize: he admires the trophy on the lectern, then turns to us
      const on = Hl([0, 0.45, -0.3]);
      actor(1, LAL_OLD, "lalo", still(on), {}, [[0, "joy"], [wf(176), "smug"], [wf(181), "cheeky"]], { face: f >= wf(179) ? camPt() : Hl([0.55, 0.45, -0.3]) });
      for (let i = 0; i < 4; i++) { const p = Hl([[-1.3, -0.65, 0.75, 1.4][i], 0.45, -0.55]); actor(10 + i, CROWD[i + 2], "mb" + i, still(p), {}, [[0, "joy"]], { face: on }); }
      break;
    }
  }
  return out;
};
