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
/** 3D debris: q = frames since the bite/spark, kind picks the material (metal crumbs, glass, wood, sparks, brass) */
export type Bit = { x: number; y: number; z: number; q: number; kind: "metal" | "glass" | "wood" | "spark" | "brass" | "tv"; seed: number };
export type Stage = { places: Place[]; fx: FxPlace[]; bits: Bit[] };
import { W, wf, V3 as V3t, HANGAR, KITCHEN, LAB, SHOW, BED, HTAB, PILE, LOT_HOOK, GONE22 } from "./story";
import { fxSparkle, fxDust, fxPuff, fxBurst } from "./toon";
import { perform, applyFront, Beat } from "./acting";

const who = (i: number, o: Outfit, okey: string) => ({ i, o, okey });
const FRONT = { side: false, mirror: false };
const PHYS_K = 0.6; // calm: secondary motion barely visible (user: wobble minimal)

// ---- the cast ----
const LOT: Outfit = { jacket: "#7a2e2a", pants: "#2c2c36", boots: "#2a1c14", hat: "hair", hair: "#1c1816", moustache: "#1c1816", buttons: "#e8d2a8" };
const KID: Outfit = { jacket: "#3e6fa8", pants: "#5a4532", boots: "#3a2a20", hat: "hair", hair: "#1c1816", build: "kid", buttons: "#f0e0c0" };
const KID2: Outfit = { jacket: "#e0a83a", pants: "#3e4f72", boots: "#3a2a20", hat: "hair", hair: "#a8642a", build: "kid" };
const KID3: Outfit = { jacket: "#c24a5e", pants: "#4a3a2a", boots: "#3a2a20", hat: "hair", hair: "#5a3418", build: "kid" };
const DOC: Outfit = { jacket: "#f2f2ee", pants: "#3a3f52", boots: "#222222", hat: "hair", hair: "#9a9a9a", glasses: true, moustache: "#8a8a8a", tie: "#2f4f7a", buttons: "#c9ccd2", build: "stout" };
const HOST: Outfit = { jacket: "#22283a", pants: "#22283a", boots: "#151515", hat: "hair", hair: "#c8c8c8", glasses: true, tie: "#a02a2a", buttons: "#c9ccd2" };
const CROWD: Outfit[] = [
  { jacket: "#4a6a5a", pants: "#2e3a32", boots: "#222", hat: "hair", hair: "#3a2a20" },
  { jacket: "#8a5a9a", pants: "#3a3048", boots: "#222", hat: "hair", hair: "#c9803e", dress: "#8a5a9a" },
  { jacket: "#c9a24a", pants: "#4a4030", boots: "#222", hat: "hair", hair: "#2a2220", moustache: "#2a2220", build: "stout" },
  { jacket: "#5a7ab0", pants: "#2e3e5e", boots: "#222", hat: "hair", hair: "#e0c890", glasses: true },
  { jacket: "#b04a3a", pants: "#3a2a2a", boots: "#222", hat: "hair", hair: "#6a4a2a" },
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
/** the chewing cycle: hand to the mouth on the bite, down to the chest while he chews (period n frames) */
const chewAct = (f: number, f0: number, n = 26) => { const q = (((f - f0) % n) + n) % n / n; return q < 0.25 ? 0.5 * q / 0.25 : q < 0.75 ? 0.5 : 0.5 + 0.5 * (q - 0.75) / 0.25; };
/** jaw while chewing: teeth / closed alternating */
const chewFace = (f: number, a: Expr = "gritted", b: Expr = "smile_closed") => (Math.floor(f / 4) % 2 ? a : b);

export type WorldInfo = { kTable: THREE.Vector3; bedTop: THREE.Vector3 };
export const stage = (id: number, t: number, f: number, cam: CamInfo, wi?: WorldInfo): Stage => {
  const out: Stage = { places: [], fx: [], bits: [] };
  if (cam.sun) SUN.copy(cam.sun);
  const sh = shotById(id);
  LNAME = sh.light;
  const P = (p: Place, shadow = true, bs = 1) => { out.places.push(p); if (shadow) blob(out, p.x, p.y, p.z, (p.scale ?? 1) * bs); };
  const FX = (key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, soft = false, rot = 0) => out.fx.push({ key, cw, ch, draw, x, y, z, w, h, soft, rot });
  const near = (p: V3t, toward: number, side = 0, up = 0): V3t => { const dx = cam.pos.x - p[0], dz = cam.pos.z - p[2], d = Math.hypot(dx, dz) || 1;
    return [p[0] + toward * dx / d + side * cam.right.x, p[1] + up, p[2] + toward * dz / d + side * cam.right.z]; };
  type ActOpts = { kick?: (t: number) => number; shadow?: boolean; amp?: number; gestures?: boolean; mode?: "stand" | "chair" | "sit"; scale?: number; jit?: number; noAct?: boolean };
  const actor = (i: number, o: Outfit, okey: string, root: (t: number) => V3t, fo: FrontOpts, keys: [number, Expr][], ao: ActOpts = {}) => {
    const [x, y, z] = root(t), mode = ao.mode ?? "stand";
    const phys = physOf(cam, root, t, ao.kick, 1);
    const pf = perform(i, f, beatsOf(keys, sh.a, sh.b, ao.gestures ?? (mode === "stand" && !fo.pose)), 0.5 * (ao.amp ?? 1), 2, 0.4);
    let fo2: FrontOpts = { mode, expr: exprAt(keys, f), phys, facing: 0, look: 0, ...fo };
    if (!ao.noAct) fo2 = applyFront(fo2, pf);
    if (fo.expr) fo2.expr = fo.expr;
    if (fo.pose) { fo2.pose = fo.pose; fo2.poseK = fo.poseK ?? 1; }
    fo2.blink = fo.blink ?? lidOf(i, f, pf.swaps);
    if (mode === "stand" && !ao.noAct) fo2.crouch = (fo.crouch ?? 0) + 8 * pf.bounce;
    const jx = ao.jit ? ao.jit * Math.sin(f * 2.9 + i) : 0;
    const p = person(cam, who(i, o, okey), x + jx * cam.right.x, y, z + jx * cam.right.z, FRONT, fo2, {}, ao.scale ?? 1);
    P(p, ao.shadow ?? mode === "stand");
    return p;
  };
  const still = (p: V3t) => () => p;
  const add = (a: V3t, b: V3t): V3t => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  /** a chewer: the metal chunk goes to the mouth, crumbs fly on each bite */
  const MOUTH = 1.42, KMOUTH = 0.92;
  const crumbs = (pos: V3t, f0: number, n = 26, kid = false, kind: Bit["kind"] = "metal") => {
    const q = (((f - f0) % n) + n) % n; if (q > 18) return;
    const m = near([pos[0], kid ? KMOUTH : MOUTH, pos[2]], 0.1, 0.05); out.bits.push({ x: m[0], y: m[1], z: m[2], q, kind, seed: Math.floor((f - f0) / n) });
  };
  const K = wi ? [wi.kTable.x, 0, wi.kTable.z] as V3t : KITCHEN;
  switch (id) {
    case 1: { // HOOK: frame 1 he is mid-bite on a chunk torn off the propeller, the left wing already gone
      const p = add(HANGAR, LOT_HOOK);
      const act = f < 8 ? 0 : chewAct(f, 8 - 19);
      actor(1, LOT, "lot", still(p), { pose: "eatMetal", act, expr: f < 8 ? "gritted" : chewFace(f) }, [[0, "gritted"], [40, "smug"]], { amp: 1.1, gestures: false });
      { const m = near([p[0], MOUTH, p[2]], 0.1, 0.05); out.bits.push({ x: m[0], y: m[1], z: m[2], q: f + 6, kind: "metal", seed: 99 }); }
      if (f >= 8) crumbs(p, 8 - 19 + 26);
      break;
    }
    case 3: { const p = add(HANGAR, [3.0, 0, 2.2]);
      actor(1, LOT, "lot", still(p), { pose: "eatMetal", act: chewAct(f, wf(10)), expr: chewFace(f, "gritted", "smug") }, [[0, "smug"]], { gestures: false });
      crumbs(p, wf(10) + 26); break; }
    case 4: // the kid at the kitchen table, nine years old
      actor(2, KID, "kid", still([K[0] + 0.15, 0, K[2] + 1.05]), {}, [[0, "curious"], [wf(16), "grin"], [wf(17), "cheeky"]], { amp: 1.1, gestures: false });
      break;
    case 5: { // the other kids with their ice creams; he stares, unimpressed
      actor(3, KID2, "kid2", still([K[0] - 0.45, 0, K[2] + 1.15]), { prop: "icecream" }, [[0, "joy"], [wf(21), "lick"]], { amp: 1 });
      actor(4, KID3, "kid3", still([K[0] + 0.75, 0, K[2] + 1.0]), { prop: "icecream" }, [[0, "smile"], [wf(20), "joy"]], { amp: 1 });
      actor(2, KID, "kid", still([K[0] + 0.15, 0, K[2] + 1.1]), {}, [[0, "blank"], [wf(21), "skeptic"]], { amp: 0.9, gestures: false });
      break;
    }
    case 6: { // he wanted glass (crunch)... and metal (crunch)
      const g0 = wf(24), m0 = wf(26), p: V3t = [K[0] + 0.15, 0, K[2] + 1.05];
      const pose = f < g0 ? undefined : f < m0 ? "eatGlass" : "eatMetal";
      actor(2, KID, "kid", still(p), pose ? { pose, act: chewAct(f, pose === "eatGlass" ? g0 - 2 : m0 - 2, 20) } : {}, [[0, "cheeky"], [g0, "joy"], [m0, "joy"]], { amp: 1.1, gestures: false });
      
      break;
    }
    case 7: { // the doctor studies the film, the kid grins beside him
      actor(5, DOC, "doc", still([LAB[0] - 0.4, 0, LAB[2]]), { pose: "paper" }, [[0, "neutral"], [wf(28), "skeptic"]], { amp: 1, gestures: false });
      actor(2, KID, "kid", still([LAB[0] + 0.55, 0, LAB[2] + 0.2]), {}, [[0, "grin"], [wf(29), "cheeky"]], { amp: 1 });
      break;
    }
    case 8: { const hit = wf(36);
      actor(5, DOC, "doc", still([LAB[0] - 0.35, 0, LAB[2]]), { pose: "paper" }, [[0, "skeptic"], [wf(34), "curious"], [hit, "shock"], [hit + 14, "gasp"]], { amp: 1.3, kick: hop(hit / FPS, 0.1), gestures: false });
      break;
    }
    case 9: case 10: { // the show: on stage in the spotlight, the crowd's backs in the foreground
      const p: V3t = [SHOW[0], 0, SHOW[2]];
      actor(1, LOT, "lot", still(p), { pose: "hooray" }, [[0, "joy"], [wf(46), "grin"], [wf(52), "smug"]], { amp: 1.2, kick: id === 9 ? hop((wf(43)) / FPS, 0.08) : undefined, gestures: false });
      for (let i = 0; i < 5; i++) actor(10 + i, CROWD[i], "crowd" + i, still([SHOW[0] + [-1.7, -1.0, 0.95, 1.65, 2.3][i] + 0.15 * hh(i, 2), 0, SHOW[2] + 4.2 + 0.5 * hh(i, 3)]), { back: true }, [[0, "neutral"]], { noAct: true, gestures: false });
      break;
    }
    case 11: { // "Mister Eats-Everything": the crowd gasps
      for (let i = 0; i < 5; i++) { const hit = wf(55) + 2 * i;
        actor(10 + i, CROWD[i], "crowd" + i, still([SHOW[0] - 0.9 + 0.55 * i, 0, SHOW[2] + 8.4 + 0.6 * hh(i, 4)]), {}, [[0, "curious"], [hit, i % 2 ? "shock" : "gasp"]], { amp: 1.3, kick: hop(hit / FPS, 0.06) }); }
      break;
    }
    case 14: { const p: V3t = [SHOW[0] + 0.15, 0, SHOW[2] + 0.1]; // seven TVs: a bite of a TV
      actor(1, LOT, "lot", still(p), { pose: "eatMetal", act: chewAct(f, wf(59)), expr: chewFace(f, "gritted", "smug") }, [[0, "smug"]], { gestures: false });
      crumbs(p, wf(59) + 26, 26, false, "tv"); break; }
    case 15: { const b = wi ? wi.bedTop : null, p: V3t = b ? [b.x + 1.05, 0, b.z + 0.7] : add(BED, [1.05, 0, 0.7]); // a bite of the bed
      actor(1, LOT, "lot", still(p), { pose: "eatMetal", act: chewAct(f, wf(61) - 6, 20), expr: chewFace(f, "gritted", "smug") }, [[0, "smug"]], { gestures: false });
      crumbs(p, wf(61) - 6 + 20, 20, false, "wood"); break; }
    case 17: // "something bigger": he looks up... and up
      actor(1, LOT, "lot", still(add(HANGAR, [0.6, 0, 4.6])), { headTilt: -8 }, [[0, "curious"], [wf(70), "stunned"], [wf(71), "joy"]], { amp: 1.1, gestures: false });
      break;
    case 19: { // sawn into pieces: him in the middle, sparks flying off the cuts
      actor(1, LOT, "lot", still(add(HANGAR, [0.9, 0, 3.4])), { pose: "grip" }, [[0, "determined"], [wf(79), "gritted"], [wf(80), "smug"]], { amp: 1.1, gestures: false });
      for (const [j, at] of ([[0, [-2.4, 0.6, 0.6]], [1, [2.3, 0.6, -0.4]], [2, [0, 0.9, -3.6]]] as [number, V3t][])) {
        const a = add(HANGAR, at); for (let r = 0; r < 3; r++) out.bits.push({ x: a[0], y: a[1], z: a[2], q: (f + j * 5 + r * 6) % 18, kind: "spark", seed: j * 10 + r + Math.floor((f + j * 5 + r * 6) / 18) * 3 }); }
      break;
    }
    case 20: case 21: { // at the table: chew, oil, water
      const p = add(HANGAR, [HTAB[0], 0, HTAB[2] - 0.55]), drink = id === 20 && f >= wf(90) && f < wf(92) + 16;
      actor(1, LOT, "lot", still(p), drink ? { pose: "mug" } : { pose: "eatMetal", act: chewAct(f, id === 20 ? wf(82) - 4 : wf(95) - 4), expr: chewFace(f, "gritted", "smug") },
        id === 20 ? [[0, "smug"], [wf(86), "cheeky"]] : [[0, "smug"]], { gestures: false });
      if (!drink) crumbs(p, (id === 20 ? wf(82) - 4 : wf(95) - 4) + 26);
      break;
    }
    case 22: { // bolt by bolt, wing by wing: puffs where the parts go
      const p = add(HANGAR, [2.6, 0, 3.8]);
      actor(1, LOT, "lot", still(p), { pose: "eatMetal", act: chewAct(f, wf(100)), expr: chewFace(f, "gritted", "smug") }, [[0, "smug"]], { gestures: false });
      const at: Record<string, V3t> = { nwheel: [0, 0.3, 2.6], prop: [0, 1.05, 3.45], lwing: [-2.8, 2.1, 0.2], rwing: [2.8, 2.1, 0.2], htail: [0, 1.2, -4.2] };
      for (const [k, g] of GONE22) { const q = (f - g) / 14; if (q >= 0 && q < 1) FX("poof" + Math.round(q * 14), 300, 300, (pp) => fxPuff(pp, q), ...add(HANGAR, at[k]), 1.6, 1.6, true); }
      break;
    }
    case 23: // two years later: one wheel left, a satisfied pat on the belly
      actor(1, LOT, "lot", still(add(HANGAR, [-0.5, 0, 1.6])), { pose: "rub" }, [[0, "smug"], [wf(110), "relief"], [wf(112), "smile_closed"]], { amp: 1, gestures: false });
      break;
    case 24: // the heap: nine tons
      actor(1, LOT, "lot", still(add(HANGAR, [PILE[0] + 1.2, 0, PILE[2] + 3.4])), { pose: "hooray" }, [[0, "smug"], [wf(120), "joy"]], { amp: 1.1, gestures: false });
      break;
    case 25: { // the Guinness man hands over the plaque
      const give = wf(129);
      actor(1, LOT, "lot", still([SHOW[0] + 0.35, 0, SHOW[2]]), f >= give ? { pose: "eatPlaque", act: 0.5 } : {}, [[0, "curious"], [give, "joy"], [wf(132), "smug"]], { amp: 1.1, gestures: false });
      actor(6, HOST, "host", still([SHOW[0] - 0.55, 0, SHOW[2] - 0.1]), { pose: f < give ? "offer" : "point" }, [[0, "smile"], [give + 4, "grin"]], { amp: 1, gestures: false });
      break;
    }
    case 26: { // HE ATE THE PLAQUE
      const bite = wf(136) - 2, act = f < bite - 10 ? 0.5 : f < bite ? 0.5 * (1 - (f - (bite - 10)) / 10) : f < bite + 6 ? 0 : chewAct(f, bite + 6 - 6, 22);
      const p: V3t = [SHOW[0], 0, SHOW[2]];
      actor(1, LOT, "lot", still(p), { pose: "eatPlaque", act, expr: f < bite ? (f < wf(134) ? "cheeky" : "gritted") : chewFace(f, "gritted", "smug") }, [[0, "cheeky"]], { gestures: false, kick: hop(bite / FPS, 0.03) });
      if (f >= bite) { const m = near([p[0], MOUTH, p[2]], 0.1, 0.05); out.bits.push({ x: m[0], y: m[1], z: m[2], q: f - bite, kind: "brass", seed: 7 }); if (f >= bite + 6) crumbs(p, bite + 6 - 6 + 22, 22, false, "brass"); }
      break;
    }
  }
  void fxSparkle; void fxDust; void fxBurst; void clamp01; void LAB; void BED;
  return out;
};
