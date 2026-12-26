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
import { W, wf, V3 as V3t, MEET, TOWN, STORE, VET, POOF, HOP } from "./story";
import { perform, applyFront, Beat } from "./acting";
import { fxCat, fxDog, fxPoof, fxBulb, fxZzz, fxScuffle, fxLetter, CatLook } from "./cat";

const who = (i: number, o: Outfit, okey: string) => ({ i, o, okey });
const FRONT = { side: false, mirror: false };
const PHYS_K = 0.6; // calm: secondary motion barely visible (user: wobble minimal)
const STEP = 1.6, WS = 0.6;
const ph = (dist: number, stride = 1) => Math.round((((dist / (STEP * stride)) % 1) + 1) % 1 * 48) / 48;


// ---- the cast ----
const LADY: Outfit = { jacket: "#3f7a5a", pants: "#34343e", boots: "#3a2a1a", hat: "hair", hair: "#8a5228", skin: "#f0c8a8", buttons: "#d8d0b0" };
const VETO: Outfit = { jacket: "#f4f4f2", pants: "#5a7a9a", boots: "#2a2a2a", hat: "hair", hair: "#2a2220", skin: "#c89068", glasses: true, buttons: "#c8c8c8" };
const POL: Outfit = { jacket: "#262a36", pants: "#262a36", boots: "#121212", hat: "hair", hair: "#9a9a9a", skin: "#f0c0a0", tie: "#c8283a", buttons: "#c8b46a", build: "stout" };
const FOLK: Outfit[] = [
  { jacket: "#b0302a", pants: "#3a4a6a", boots: "#4a3220", hat: "cap", cap: "#2a3a2a", skin: "#e8b890", beard: "#6a4a2a", beardK: 0.8 },
  { jacket: "#3a5a8a", pants: "#2e2e36", boots: "#3a2a1a", hat: "bun", hair: "#c8a050", skin: "#f4cca8", dress: "#3a5a8a" },
  { jacket: "#5a7a3a", pants: "#4a3a2a", boots: "#3a2a1a", hat: "hair", hair: "#1a1614", skin: "#a87050", moustache: "#1a1614" },
  { jacket: "#d8a040", pants: "#3a3a48", boots: "#3a2a1a", hat: "hair", hair: "#d8d8d8", skin: "#f0c8a8", glasses: true },
  { jacket: "#7a3a6a", pants: "#2a2a3a", boots: "#3a2a1a", hat: "cap", cap: "#c8a040", skin: "#c89068" },
  { jacket: "#2a6a7a", pants: "#3a3a3a", boots: "#2a2a2a", hat: "bun", hair: "#3a2418", skin: "#8a5a3a", dress: "#2a6a7a" },
];
const TOUR: Outfit[] = [
  { jacket: "#e8483a", pants: "#d8c8a0", boots: "#f2f2f2", hat: "straw", skin: "#f4c8a8" },
  { jacket: "#f2c21a", pants: "#3a4a8a", boots: "#2a2a2a", hat: "cap", cap: "#3a8ae8", skin: "#c89068" },
  { jacket: "#3ab0a0", pants: "#e8e0d0", boots: "#8a6a4a", hat: "hair", hair: "#e8c870", skin: "#f8d8c0", glasses: true },
  { jacket: "#e85ab8", pants: "#2a2a3a", boots: "#f2f2f2", hat: "bun", hair: "#1a1614", skin: "#d8a880", dress: "#e85ab8" },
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
export type WorldInfo = { seat: THREE.Vector3; cushion: THREE.Vector3; vtable: THREE.Vector3; boxAt: THREE.Vector3 };
const CK = (o: CatLook) => JSON.stringify(o);
export const stage = (id: number, t: number, f: number, cam: CamInfo, wi?: WorldInfo): Stage => {
  const out: Stage = { places: [], fx: [], bits: [] };
  if (cam.sun) SUN.copy(cam.sun);
  const sh = shotById(id); LNAME = sh.light;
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
    const p = person(cam, who(i, o, okey), x, y, z, FRONT, fo2, {}, ao.scale ?? 1);
    P(p, ao.shadow ?? true);
    return p;
  };
  const still = (p: V3t) => () => p;
  const add = (a: V3t, b: V3t): V3t => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const walk = (a: V3t, b: V3t, f0: number, f1: number) => (tt: number): V3t => { const u = smooth((tt * FPS - f0) / (f1 - f0)); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
  /** the cat: a drawn card, sc = scale (0.3 = a real-ish cat next to the toon people) */
  const cat = (pos: V3t, o: CatLook, sc = 0.3, shadow = true, squash = 1) => {
    const blinkF = (f % 97) < 3 ? 1 : 0, look = { ...o, blink: o.eyes === "closed" ? 0 : blinkF };
    P({ key: "cat|" + CK(look), draw: (p) => { p.g.translate(0, 300); fxCat(p, look); }, x: pos[0], y: pos[1], z: pos[2], scale: sc, size: [600, 1000, 1], squash }, shadow, 0.6);
  };
  const M = (r: V3t) => add(MEET, r), Tn = (r: V3t) => add(TOWN, r), S2 = (r: V3t) => add(STORE, r), Vv = (r: V3t) => add(VET, r);
  const seat: V3t = wi ? [wi.seat.x, wi.seat.y, wi.seat.z] : M([0.95, 0.45, 0.1]);
  const cush: V3t = wi ? [wi.cushion.x, wi.cushion.y, wi.cushion.z] : S2([0, 1.08, -0.18]);
  const bx: V3t = wi ? [wi.boxAt.x, 0, wi.boxAt.z] : Tn([0.35, 0, 1.6]);
  const vt: V3t = wi ? [wi.vtable.x, wi.vtable.y, wi.vtable.z] : Vv([0, 0.92, 0]);
  const flashAt = (k: number) => { for (const z of [wf(84), wf(86) + 3, wf(88), wf(90) + 2]) if (f >= z && f < z + 3) return 1 - (f - z) / 3; return 0; };
  const meeting = (waiting: boolean) => { // people stand behind the table, waiting for the mayor
    const spots: V3t[] = [[1.45, 0, -1.15], [1.5, 0, -0.55], [1.5, 0, 0.75], [1.45, 0, 1.35]];
    spots.forEach((s, i) => actor(10 + i, FOLK[i], "m" + i, still(M(s)), {}, waiting ? [[0, i % 2 ? "skeptic" : "grumpy"], [wf(9) + 4 * i, i % 2 ? "blank" : "skeptic"]] : [[0, "neutral"]], { gestures: false }));
  };
  switch (id) {
    case 1: meeting(true); break;
    case 2: { meeting(false); const pf = f - POOF;
      if (pf >= 0) cat(seat, { pose: "sit", eyes: "half", mouth: "flat", tie: true }, 0.4);
      if (pf >= -2 && pf < 14) { const m = near(add(seat, [0, 0.25, 0]), 0.05); FX("poof|" + Math.round(Math.max(0, pf) / 2), 300, 300, (p) => fxPoof(p, Math.max(0, pf) / 14), m[0], m[1], m[2], 0.7, 0.7, true); }
      break; }
    case 3: { // the town: folks walking about; one holds a "MAYOR: ???" sign on "no human mayor"
      [[-2.2, 0, 2.2, -0.8, 0, 2.0], [1.8, 0, 1.0, 2.6, 0, 1.5], [-0.5, 0, 3.4, 0.6, 0, 3.2]].forEach((w, i) => actor(10 + i, FOLK[i], "t" + i, walk([w[0], 0, w[2]].map((v, k) => v + TOWN[k]) as V3t, [w[3], 0, w[5]].map((v, k) => v + TOWN[k]) as V3t, wf(23), wf(36)), {}, [[0, "smile"]], { mode: "stroll", phase: t * 1.6 + i, gestures: false }));
      const hp: V3t = Tn([0.3, 0, 3.0]);
      actor(14, FOLK[3], "t3", still(hp), { pose: f >= wf(32) ? "hooray" : undefined }, [[0, "smile"], [wf(32), "uhoh"]], { gestures: false });
      if (f >= wf(32)) { const m = near([hp[0], 1.78, hp[2]], 0.08); FX("sgM", 360, 220, (p) => { p.poly([[10, 10], [350, 14], [346, 200], [14, 196]], "#f4ecd2", 6); p.g.fillStyle = "#1d1a16"; p.g.font = "bold 54px 'Arial Black', Impact, sans-serif"; p.g.textAlign = "center"; p.g.fillText("MAYOR:", 180, 88); p.g.fillStyle = "#b01e16"; p.g.fillText("???", 180, 160); }, m[0], m[1], m[2], 0.6, 0.37); }
      break; }
    case 4: { // she walks out of the store to the box... a kitten pops up
      const lp = walk(Tn([-0.3, 0, -1.9]), add(bx, [-0.6, 0, -0.1]), wf(36), wf(45));
      const walking = f < wf(45);
      actor(1, LADY, "lady", lp, {}, [[0, "curious"], [wf(46), "gasp"], [wf(49), "joy"]], { mode: walking ? "stroll" : "stand", phase: t * 1.8, gestures: false });
      const u = smooth((f - wf(46)) / 8); cat(add(bx, [0, -0.3 + 0.46 * u, 0.02]), { pose: "sit", eyes: f >= wf(50) ? "wide" : "open", mouth: f >= wf(52) ? "open" : "flat" }, 0.3, false);
      break; }
    case 5: { // the locals have an idea
      [[-0.65, 0, 1.0], [0, 0, 0.8], [0.65, 0, 1.05]].forEach((s, i) => actor(10 + i, FOLK[i + 1], "l" + i, still(Tn(s as V3t)), {}, [[0, "curious"], [wf(58) + 2 * i, "grin"]], { gestures: false }));
      if (f >= wf(58)) { const on = f >= wf(58) + 3 ? 1 : 0, m = near(Tn([0.05, 1.98 + 0.02 * Math.sin(f * 0.4), 0.8]), 0.1); FX("bulb" + on, 200, 260, (p) => fxBulb(p, on), m[0], m[1], m[2], 0.32, 0.42); }
      break; }
    case 6: { // "they wrote him in... he won!": the crowd; the cat sits on top of his box; confetti
      const won = f >= wf(71);
      [[-1.5, 0, 1.3], [-0.85, 0, 1.6], [0.95, 0, 1.6], [1.6, 0, 1.25], [-0.3, 0, 0.6], [0.5, 0, 0.55]].forEach((s, i) => actor(10 + i, FOLK[i], "w" + i, still(Tn(s as V3t)), { pose: won ? "hooray" : undefined }, [[0, "curious"], [wf(66), "uhoh"], [wf(71) + i, "joy"]], { gestures: false, kick: won ? hop((wf(71) + 2 * i) / FPS, 0.08) : undefined }));
      cat(add(bx, [0, 0.36, 0]), { pose: "sit", eyes: won ? "open" : "half", mouth: won ? "smile" : "flat", tie: won }, 0.3, false);
      break; }
    case 7: { // the office: Mayor Stubbs on his cushion... office hours, naps
      const asleep = f >= wf(77);
      if (asleep) { cat(add(cush, [0, -0.02, 0]), { pose: "loaf" }, 0.3, false); const m = near(add(cush, [0.18, 0.42, 0]), 0.05); FX("zzz|" + Math.round((t * 0.7 % 1) * 12), 200, 200, (p) => fxZzz(p, (t * 0.7) % 1), m[0], m[1], m[2], 0.3, 0.3); }
      else cat(cush, { pose: "sit", eyes: f >= wf(75) ? "half" : "open", mouth: "flat", tie: true }, 0.3, false);
      break; }
    case 8: { // tourists line up with cameras; flashes
      cat(cush, { pose: "sit", eyes: "open", mouth: "smile", tie: true, look: -0.4 }, 0.3, false);
      [[1.2, 0, 0.75], [0.62, 0, 1.1], [-0.62, 0, 1.1], [-1.2, 0, 0.75]].forEach((s, i) => actor(10 + i, TOUR[i], "tr" + i, still(S2(s as V3t)), { pose: i % 2 ? "selfie" : "camera" }, [[0, i % 2 ? "grin" : "smile"], [wf(87), "joy"]], { gestures: false }));
      const fl = flashAt(0); if (fl > 0) { const m = near(add(cush, [0, 0.25, 0]), 0.2); FX("flash", 400, 400, (p) => fxFlash(p, 1 - fl), m[0], m[1], m[2], 0.9 * fl + 0.3, 0.9 * fl + 0.3, true); }
      break; }
    case 9: { // a dog charges in... a scuffle... she runs out
      const pos = add(bx, [-0.1, 0, 0.4]); const cl = f >= wf(97) && f < wf(99) + 4;
      if (f < wf(97)) { cat(pos, { pose: "sit", eyes: f >= wf(95) ? "wide" : "open", mouth: f >= wf(96) ? "open" : "flat" }, 0.3);
        const u = clamp01((f - wf(94)) / (wf(97) - wf(94))); if (u > 0) P({ key: "dog|" + Math.round((t * 3 % 1) * 6), draw: (p) => { p.g.translate(-20, 520); p.g.scale(0.85, 0.85); fxDog(p, (t * 3) % 1); }, x: pos[0] - 1.9 + 1.45 * u, y: 0, z: pos[2] + 0.1, scale: 0.6, size: [600, 1000, 1] }); }
      if (cl) { const m = near(add(pos, [-0.1, 0.25, 0]), 0.1); FX("sc|" + (f % 4), 500, 400, (p) => fxScuffle(p, f / FPS), m[0], m[1] + 0.1, m[2], 0.85, 0.68); }
      if (f >= wf(99) + 4) cat(pos, { pose: "loaf" }, 0.3);
      if (f >= wf(98)) actor(1, LADY, "lady", walk(Tn([-1.6, 0, -1.4]), add(pos, [0.6, 0, -0.3]), wf(98), wf(101)), {}, [[0, "shock"], [wf(101), "cry"]], { mode: f < wf(101) ? "stroll" : "stand", phase: t * 2.4, gestures: false });
      break; }
    case 10: { // the vet: bandaged; letters pour in; he pulls through
      const ok = f >= wf(113);
      cat(vt, ok ? { pose: "sit", eyes: "open", mouth: "smile", bandage: true } : { pose: "sit", eyes: "half", mouth: "frown", bandage: true }, 0.34, false);
      actor(1, VETO, "vet", still(Vv([0.66, 0, -0.35])), { pose: ok ? "hooray" : undefined }, [[0, "nervous"], [wf(106), "relief"], [wf(113), "joy"]], { gestures: false });
      actor(2, LADY, "lady", still(Vv([-0.66, 0, -0.3])), {}, [[0, "sad"], [wf(108), "relief_open"], [wf(113), "joy"]], { gestures: false });
      for (let i = 0; i < 26; i++) { const st0 = wf(104) + i * 2; if (f < st0) continue; const u = (f - st0) / FPS, y = 2.6 - 2.2 * u * 1.2, fy = Math.max(vt[1] + 0.05 + 0.03 * (i % 5), y);
        const x = vt[0] + (i % 2 ? 1 : -1) * (0.36 + 0.24 * hh(i, 1)), z = vt[2] - 0.05 - 0.15 * hh(i, 2); FX("let" + (i % 4), 200, 140, (p) => fxLetter(p, i), x, fy, z, 0.2, 0.14, false, (hh(i, 3) - 0.5) * (y > fy ? 1.2 + u : 0.6)); }
      break; }
    case 11: { // twenty years... longer than most politicians
      cat(cush, { pose: "sit", eyes: f >= wf(123) ? "half" : "open", mouth: f >= wf(123) ? "smile" : "flat", tie: true }, 0.3, false);
      if (f >= wf(121)) actor(1, POL, "pol", walk(S2([1.9, 0, 0.75]), S2([0.62, 0, 0.6]), wf(121), wf(124)), {}, [[0, "smug"], [wf(124), "grumpy"]], { mode: f < wf(124) ? "stroll" : "stand", phase: t * 1.8, gestures: false });
      break; }
    case 12: { // not bad for a guy who never said a word... he hops off: the chair is empty again
      const hp = f - HOP;
      if (hp < 0) cat(seat, { pose: "sit", eyes: f >= wf(131) ? "half" : "open", mouth: "flat", tie: true, look: f >= wf(133) ? 0.6 : 0 }, 0.4);
      else if (hp < 10) { const u = hp / 10; cat(add(seat, [0, 0.25 * Math.sin(u * Math.PI) - 0.6 * u * u, 0.9 * u]), { pose: "stretch", eyes: "open", mouth: "smile", tie: true }, 0.4, false, 1.08); }
      break; }
  }
  void FOLK; void TOUR; void W;
  return out;
};
