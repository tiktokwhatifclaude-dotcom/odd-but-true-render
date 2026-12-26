import type { LightName } from "./lights";
// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxFlash, fxShadow, fxContact, fxQuestion, fxKnock, fxSteam, Outfit, Expr, FrontOpts, SideOpts, Phys, INK } from "./toon";
import { physAt } from "./phys";
import { CKS, shotById, FPS, V3, smooth, clamp01 } from "./story";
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

// ---------------- the closet cast by shot ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };
import { COCK, W, wf, V3 as V3t, Walk, YARD, STREET, OFFICE, TOWER, SEAT, JEEP, rigAt, larryInChair, GLASSES_OFF, WALK8, POP1, POP2, POP_DEMO, SNAP, SNAG, GUN_DROP, balloonLayout, LIVING } from "./story";
import { fxSparkle, fxDust, fxPuff, fxBurst } from "./toon";
import { fxSip, fxSplat, fxIcicles, fxSpray, fxMug, fxSnap, fxSpeed, fxGlasses, fxFrost, fxZap, fxPop, fxJetFar, fxBird, fxBreath, fxWind, fxBang, fxMuzzle } from "./lfx";
import { perform, applyFront, Beat } from "./acting";

const who = (i: number, o: Outfit, okey: string) => ({ i, o, okey });
const FRONT = { side: false, mirror: false };
/** one side-view step cycle = two steps of 0.8 m (toon.ts march, stride 1): legs driven by the distance walked */
const STEP = 1.6;
const ph = (dist: number, stride = 1) => Math.round((((dist / (STEP * stride)) % 1) + 1) % 1 * 48) / 48;
/** walk cadence (approved acting look): stride 0.6 -> a step every ~11 f */
const WS = 0.6;
/** physics: the approved over-animated look (x2.5 on the inertial springs) */
const PHYS_K = 1.8;
const BAL = balloonLayout();

// ---- the cast ----
const LARRY: Outfit = { jacket: "#c8643a", pants: "#3e4f72", boots: "#4a3020", hat: "hair", hair: "#5a3a22", moustache: "#5a3a22", glasses: true, buttons: "#f0dcc0" };
const LARRY_NOGL: Outfit = { ...LARRY, glasses: false };
/** frozen: blue skin, a frosted-white moustache and hair */
const LARRY_COLD: Outfit = { ...LARRY_NOGL, skin: "#b4cff0" }; // just a cold, slightly blue face; hair and moustache stay his
const PILOT: Outfit = { jacket: "#1f2a44", pants: "#1f2a44", boots: "#151515", hat: "cap", cap: "#1f2a44", hair: "#6a5a4a", buttons: "#e0c25a", tie: "#151515" };
const RECRUIT: Outfit = { jacket: "#4a6a9a", pants: "#2e3e5e", boots: "#151515", hat: "cap", cap: "#2e3e5e", hair: "#3a2a20", buttons: "#d9c06a", tie: "#1f2a44", build: "stout" };
const FRIEND: Outfit = { jacket: "#e8c24a", pants: "#5a4a3a", boots: "#3a2a20", hat: "hair", hair: "#c9803e", buttons: "#8a6a3a" };
const CTRL1: Outfit = { jacket: "#e9eef4", pants: "#3a3f52", boots: "#2a2a2a", hat: "hair", hair: "#2a2220", tie: "#8c2b35", buttons: "#c9ccd2" };
const CTRL2: Outfit = { jacket: "#cfe0ef", pants: "#3a3f52", boots: "#2a2a2a", hat: "hair", hair: "#8a8a8a", glasses: true, moustache: "#6a6a6a", tie: "#2f4f7a", buttons: "#c9ccd2", build: "stout" };
const COP: Outfit = { jacket: "#1e2a40", pants: "#1e2a40", boots: "#111111", hat: "cap", cap: "#1e2a40", hair: "#2a2020", buttons: "#d9c06a", belt: "#151515" };
const COP2: Outfit = { ...COP, hair: "#6a4a2a", moustache: "#4a3020", build: "stout" };
const FAA: Outfit = { jacket: "#5a5e66", pants: "#3e4248", boots: "#1a1a1a", hat: "hair", hair: "#9a9a9a", glasses: true, moustache: "#8a8a8a", tie: "#7a2430", buttons: "#c9ccd2", build: "stout" };

/** secondary motion from a world-space root path (+ an optional vertical kick, e.g. a hop), over-animated */
const physOf = (cam: CamInfo, root: (t: number) => V3t, t: number, kick?: (t: number) => number, flip = 1): Phys => {
  const rx = cam.right.x, rz = cam.right.z;
  const p = physAt({ x: (q) => { const r = root(q); return (r[0] * rx + r[2] * rz) / SU; }, y: (q) => -root(q)[1] / SU }, t, 1, kick);
  return { lean: (p.lean ?? 0) * flip * PHYS_K, hdx: (p.hdx ?? 0) * flip * PHYS_K, hdy: (p.hdy ?? 0) * PHYS_K, belly: (p.belly ?? 0) * 3, arm: (p.arm ?? 0) * flip * PHYS_K };
};
/** a hop (anticipation crouch 3 f, 0.36 s air) at time th: root height offset */
const hop = (th: number, hgt = 0.1) => (t: number) => { if (t < th - 0.1) return 0; if (t < th) return -0.03 * smooth((t - th + 0.1) / 0.1); const s = (t - th) / 0.36; if (s < 1) return -0.03 * (1 - s) + hgt * 4 * s * (1 - s); return 0; };
const exprAt = (keys: [number, Expr][], f: number): Expr => { let e = keys[0][1]; for (const [k, x] of keys) if (f >= k) e = x; return e; };
/** acting beats from the narration inside [a, b): the mood is the shot's authored face at that moment */
const beatsOf = (keys: [number, Expr][], a: number, b: number, gestures = true): Beat[] => {
  const out: Beat[] = []; let last = -99;
  W.forEach((w) => { const s = Math.round(w.s * FPS); if (s >= a && s < b && s - last >= 12 && (w.w.length >= 4 || /[.!?,]$/.test(w.w))) { last = s;
    out.push({ f: s, mood: exprAt(keys, s), stress: w.w.length >= 6 || /[.!?,]$/.test(w.w), ...(gestures ? {} : { gesture: null }) }); } });
  // the authored face changes are beats too (a blink + an attitude shift on each)
  for (const [k, e] of keys.slice(1)) if (!out.some((x) => Math.abs(x.f - k) < 4)) out.push({ f: k + 2, mood: e, stress: true, big: true, gesture: gestures ? undefined : null });
  return out.sort((x, y) => x.f - y.f);
};
/** eyelid timeline: a blink across each face swap plus idle blinks every ~1-2 s */
const LIDS = [0.5, 1, 1, 0.5];
const lidOf = (i: number, f: number, swaps: number[]) => {
  for (const s of swaps) { const k = f - s + 1; if (k >= 0 && k < 4) return LIDS[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) { const k = f - s; if (k >= 0 && k < 4) return LIDS[k]; s += Math.round(30 + 40 * hh(i * 31 + n, 13)); }
  return 0;
};

export const stage = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  if (cam.sun) SUN.copy(cam.sun);
  const sh = shotById(id);
  LNAME = sh.light;
  const P = (p: Place, shadow = true, bs = 1) => { out.places.push(p); if (shadow) blob(out, p.x, p.y, p.z, (p.scale ?? 1) * bs); };
  const FX = (key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, soft = false, rot = 0) => out.fx.push({ key, cw, ch, draw, x, y, z, w, h, soft, rot });
  /** an FX card offset from a point toward the camera / sideways (screen right) / up */
  const near = (p: V3t, toward: number, side = 0, up = 0): V3t => { const dx = cam.pos.x - p[0], dz = cam.pos.z - p[2], d = Math.hypot(dx, dz) || 1;
    return [p[0] + toward * dx / d + side * cam.right.x, p[1] + up, p[2] + toward * dz / d + side * cam.right.z]; };
  type ActOpts = { kick?: (t: number) => number; shadow?: boolean; amp?: number; gestures?: boolean; mode?: "stand" | "chair" | "sit"; scale?: number; jit?: number; noAct?: boolean };
  /** a character facing the lens (front card), acting on the narration with the approved springy layer */
  const actor = (i: number, o: Outfit, okey: string, root: (t: number) => V3t, fo: FrontOpts, keys: [number, Expr][], ao: ActOpts = {}) => {
    const [x, y, z] = root(t), mode = ao.mode ?? "stand";
    const phys = physOf(cam, root, t, ao.kick, 1);
    const pf = perform(i, f, beatsOf(keys, sh.a, sh.b, ao.gestures ?? mode === "stand"), ao.amp ?? 1);
    let fo2: FrontOpts = { mode, expr: exprAt(keys, f), phys, facing: 0, look: 0, ...fo };
    if (!ao.noAct) fo2 = applyFront(fo2, pf);
    // the authored face wins on its own frames; the beat face otherwise (both in the same mood family)
    if (fo.expr) fo2.expr = fo.expr;
    fo2.blink = fo.blink ?? lidOf(i, f, pf.swaps);
    if (mode === "stand" && !ao.noAct) fo2.crouch = (fo.crouch ?? 0) + 20 * pf.bounce;
    const jx = ao.jit ? ao.jit * Math.sin(f * 2.9 + i) : 0; // (shivers / zaps only)
    const p = person(cam, who(i, o, okey), x + jx * cam.right.x, y, z + jx * cam.right.z, FRONT, fo2, {}, ao.scale ?? 1);
    P(p, ao.shadow ?? mode === "stand");
    return p;
  };
  /** a walker: profile while walking across (springy cadence, head bob), front once arrived */
  const walker = (i: number, o: Outfit, okey: string, w: Walk, keys: [number, Expr][], fo: FrontOpts = {}) => {
    const [x, y, z] = w.pos(t), [dx, dz] = w.dir(t), v = viewOf(cam, x, z, dx, dz);
    const root = (q: number): V3t => w.pos(q);
    if (!w.moving(t)) { actor(i, o, okey, root, fo, keys); return; }
    const pf = perform(i, f, beatsOf(keys, sh.a, sh.b, false), 1);
    const phys = physOf(cam, root, t, undefined, v.mirror ? -1 : 1), dist = w.dist(t), stepPh = ((dist / (STEP * WS)) % 1 + 1) % 1;
    const bobY = 3 * Math.sin(4 * Math.PI * stepPh - 1.1);
    P(person(cam, who(i, o, okey), x, y, z, { side: true, mirror: v.mirror }, {}, { mode: "march", phase: ph(dist, (v.fs || 1) * WS), stride: (v.fs || 1) * WS,
      expr: pf.expr, blink: lidOf(i, f, pf.swaps), phys: { ...phys, hdy: (phys.hdy ?? 0) + bobY + 6 * pf.dip } }));
  };
  const still = (p: V3t) => () => p;
  /** Larry in the floating chair: seated card on the chair seat, rides the rig path (so the springs feel the lift) */
  const SEAT_Y = -0.07;   // the card's seat line (0.43 m above its soles) on the chair's webbing (~0.36 m)
  const larry = (keys: [number, Expr][], fo: FrontOpts = {}, ao: ActOpts = {}) => {
    const root = (q: number): V3t => { const r = rigAt(id, Math.round(q * FPS)); return [r.p[0], r.p[1] + SEAT_Y, r.p[2]]; };
    const o = id === 22 ? (f >= GLASSES_OFF ? LARRY_NOGL : LARRY) : id === 23 ? LARRY_COLD : id > 22 && id <= 40 ? LARRY_NOGL : LARRY;
    // shift the card a hair toward the lens so it sits IN the chair, not behind its back rest
    const r = root(t), pp = near(r, 0.4);   // at the seat's front edge: he sits ON the webbing, legs down the front
    return actor(1, o, o === LARRY_COLD ? "larrycold" : o.glasses ? "larry" : "larryng", () => pp, { mode: "chair", ...fo }, keys, { mode: "chair", shadow: false, ...ao });
  };
  const LGL = (f2: number) => (id < 22 || (id === 22 && f2 < GLASSES_OFF)) ? LARRY : LARRY_NOGL;
  const bal = (i: number): V3t => { const r = rigAt(id, f), b = BAL[i], a = Math.atan2(cam.pos.x - r.p[0], cam.pos.z - r.p[2]), c = Math.cos(a), s = Math.sin(a);
    return [r.p[0] + b.p.x * c + b.p.z * s, r.p[1] + b.p.y, r.p[2] - b.p.x * s + b.p.z * c]; };
  const [yx, , yz] = YARD, [ox, , oz] = OFFICE, [tx, , tz] = TOWER, [sx, , sz] = STREET;
  const CK_FLOOR = 0.32 * CKS;
  switch (id) {
    case 1: { // HOOK, one shot (like a real cockpit photo): the pilot faces his windshield in profile, sipping;
      // he glances at the side window (we only see the back of his head), back to the windshield, sips... turns again:
      // the coffee splats on the side window glass in front of Larry.
      const base: V3t = [SEAT[0], CK_FLOOR, SEAT[2] + 0.12];
      const side = (f >= 6 && f < 12) || f >= 20;           // turned to the side window = his back to us
      if (side) actor(2, PILOT, "pilot", still(base), { back: true }, [[0, "neutral"]], { mode: "chair", noAct: true, kick: f >= 20 ? hop(20 / FPS, 0.08) : hop(6 / FPS, 0.04) });
      else {
        P(person(cam, who(2, PILOT, "pilot"), base[0], CK_FLOOR - 0.42, base[2], { side: true, mirror: true }, {}, { mode: "stand", expr: "neutral", blink: f % 40 > 36 }), false);
        // his arm brings the mug up: at the lips on 0-3 and 13-17, lowered to the chest in between
        const up = (a: number, b: number) => Math.max(0, Math.min(1, (f - a) / (b - a)));
        const sipK = f < 6 ? 1 - up(3, 6) : 0.15 + 0.85 * up(12, 14) - up(17, 20);
        const m = near([base[0], CK_FLOOR + 1.0, base[2] + 0.42], 0.31, 0), R = cam.right, S = 0.42; // canvas (112,150) sits on the mouth
        const ox = (200 - 112) / 400 * S, oy = (200 - 150) / 400 * S;
        FX("sip" + Math.round(Math.max(0, Math.min(1, sipK)) * 20), 400, 400, (p) => fxSip(p, Math.max(0, Math.min(1, sipK))), m[0] + R.x * ox, m[1] - oy, m[2] + R.z * ox, S, S);
      }
      if (f >= 22) { const q = Math.min(1, (f - 22) / 24); FX("splat" + Math.round(q * 24), 600, 600, (p) => fxSplat(p, q), COCK[0] - 0.97, 1.5, SEAT[2] + 0.95, 0.75, 0.75); }
      larry([[0, "grin"], [26, "joy"]], { pose: "grip", poseK: 1 }, { scale: 1.15 });
      break;
    }
    case 3: { // over his shoulder (his back to us), Larry out there waving
      actor(2, PILOT, "pilot", still([SEAT[0], CK_FLOOR, SEAT[2] + 0.12]), { back: true }, [[0, "neutral"]], { mode: "chair", noAct: true });
      larry([[0, "grin"]], { pose: "grip", poseK: 1 }, { scale: 1 });
      break;
    }
    case 4: // Larry, close: a sandwich in one hand, waving at the jet
      larry([[0, "grin"], [wf(16) - 2, "joy"]], { pose: "grip", poseK: 1 });
      break;
    case 5: { // years before: in the chair in his yard, gazing up at a jet trail
      larry([[0, "smile_closed"], [wf(20), "joy"], [wf(21) + 4, "relief"]], { pose: "relax", poseK: 1, headTilt: -6 }, { amp: 0.6 });
      const u = (f - wf(17)) / (wf(22) - wf(17));
      if (!(globalThis as any).__NOJF) FX("jetfar", 600, 200, (p) => fxJetFar(p), yx + 30 - 70 * u, 34, yz - 60, 9, 3);
      break;
    }
    case 6: { // the recruiter: reads, looks up, slams REJECTED
      const K: [number, Expr][] = [[0, "neutral"], [wf(24), "skeptic"], [wf(26), "stern"], [wf(27) + 2, "grumpy"]];
      actor(3, RECRUIT, "rec", still([ox, 0, oz - 2.05]), { pose: f > wf(26) - 6 && f < wf(26) + 10 ? "point" : undefined, poseK: 1 }, K, { kick: hop((wf(26) + 2) / FPS, 0.03), amp: 1.2 });
      break;
    }
    case 7: { // "Bad eyes.": Larry leaning in, squinting hard through thick glasses
      const K: [number, Expr][] = [[0, "skeptic"], [wf(29) - 3, "pained"], [wf(29) + 8, "sheepish"]];
      actor(1, LARRY, "larry", still([ox - 1.55, 0, oz - 0.1]), { tilt: 6 + 3 * Math.sin(f * 0.1), headTilt: 8 }, K, { amp: 1.2 });
      break;
    }
    case 8: // shopping time: a determined march across the yard
      walker(1, LARRY, "larry", WALK8(), [[0, "determined"], [wf(33), "grin"]], { pose: "rub", poseK: 1 });
      break;
    case 9: { // the chair lands: a puff of dust
      const q = (f - (wf(35) + 2)) / 14; if (q > 0 && q < 1) FX("dust" + Math.round(q * 14), 300, 300, (p) => fxDust(p, q), yx, 0.2, yz + 0.3, 1.2, 1.2, true);
      break;
    }
    case 10: { // Larry at the helium tanks, grinning as they go up
      actor(1, LARRY, "larry", still([yx - 2.0, 0, yz - 1.4]), { pose: "hold", poseK: 1 }, [[0, "grin"], [wf(38), "joy"], [wf(39), "cheeky"]]);
      break;
    }
    case 11: { // tying a jug on: crouched, straining
      actor(1, LARRY, "larry", still([yx + 0.85, 0, yz + 0.45]), { pose: "grip", poseK: 1, crouch: 70 }, [[0, "gritted"], [wf(42), "determined"], [wf(44), "smug"]], { gestures: false });
      break;
    }
    case 14: // the pellet gun, held up proudly
      actor(1, LARRY, "larry", still([yx + 1.05, 0, yz + 1.15]), { pose: "hold", poseK: 1 }, [[0, "smug"], [wf(50), "cheeky"], [wf(51) + 2, "grin"]], { gestures: false, amp: 1.2 });
      break;
    case 15: { // the plan to come down: aims up... POP... the chair dips... a grin at us
      larry([[0, "determined"], [POP_DEMO - 2, "gritted"], [POP_DEMO + 6, "uhoh"], [wf(58), "grin"], [wf(60), "cheeky"]], { pose: "grip", poseK: 1 }, { amp: 1.1 });
      const m = (f - (POP_DEMO - 2)) / 5; if (m >= 0 && m < 1) { const r = rigAt(id, f).p; FX("muz" + Math.round(m * 5), 400, 400, (p) => fxMuzzle(p, m), r[0], r[1] + 1.75, r[2], 0.35, 0.35); }
      break;
    }
    case 16: // "The plan?": finger up
      actor(1, LARRY, "larry", still([yx + 1.05, 0, yz + 1.15]), { pose: "point", poseK: 1 }, [[0, "cheeky"], [wf(62), "smug"]], { gestures: false, kick: hop(wf(62) / FPS, 0.05) });
      break;
    case 17: { // the dream: relaxed in the chair, a few birds
      larry([[0, "relief"], [wf(65), "joy"]], { pose: "relax", poseK: 1 }, { amp: 0.7 });
      for (let i = 0; i < 3; i++) { const u = ((f - wf(63)) / 64 + i * 0.3) % 1, q = (f * 0.12 + i) % 1; FX("bird" + Math.round(q * 8), 200, 120, (p) => fxBird(p, q), yx - 6 + 12 * u, 6 + i * 1.2, yz - 2 - i, 0.55, 0.33); }
      break;
    }
    case 18: // tiny Larry at the foot of the cluster, gaping up at it
      actor(1, LARRY, "larry", still([yx + 0.9, 0, yz + 1.2]), { pose: "pockets", poseK: 1, headTilt: -4 }, [[0, "curious"], [wf(70), "stunned"], [wf(72), "gasp"]], { gestures: false });
      break;
    case 19: // "a LOT": the chair heaves up, he grips the arms
      larry([[0, "nervous"], [wf(74) + 6, "uhoh"], [wf(76), "stunned"]], { pose: "grip", poseK: 1 }, { amp: 1.2 });
      break;
    case 20: { // the snap at the bumper
      // a little puff of rope fibres where it breaks (no cartoon star), Larry yanked up out of frame
      const q = (f - SNAP) / 12, mid: V3t = [JEEP[0] - 2.0 - 0.55 * (JEEP[0] - 2.0 - yx), 0.75, JEEP[2] * 0.45]; if (q >= 0 && q < 1) FX("fib" + Math.round(q * 12), 300, 300, (p) => fxDust(p, q), mid[0], mid[1], mid[2], 0.45, 0.45, true);
      larry([[0, "nervous"], [SNAP, "shock"]], { pose: f < SNAP ? "grip" : "flail", poseK: 1 }, { amp: 0.9 });
      break;
    }
    case 21: { // whoosh: up and gone; his friend's jaw drops
      larry([[0, "shock"]], { pose: "flail", poseK: 1 }, { amp: 1.4 });
      actor(5, FRIEND, "friend", still([yx + 0.95, 0, yz + 3.4]), { pose: "flail", poseK: 1 }, [[0, "neutral"], [wf(81), "shock"], [wf(83), "gasp"], [wf(85), "stunned"]], { kick: hop((wf(81) + 1) / FPS, 0.12), amp: 1.3 });
      const r = rigAt(id, f).p; if (r[1] > 1.5) for (let i = 0; i < 2; i++) FX("speed" + ((f + i * 3) % 12), 400, 800, (p) => fxSpeed(p, ((f + i * 3) % 12) / 12), r[0] + (i ? 1.2 : -1.2) * cam.right.x, r[1] - 1.5, r[2] + (i ? 1.2 : -1.2) * cam.right.z, 0.9, 1.8, true);
      break;
    }
    case 22: { // the climb: wind blast, the glasses fly off on "fly"
      larry([[0, "gritted"], [wf(87), "shock"], [GLASSES_OFF, "gasp"], [wf(89) + 6, "stunned"]], { pose: "grip", poseK: 1 }, { amp: 1.4, jit: 0.006 });
      const r = rigAt(id, f).p;
      for (let i = 0; i < 3; i++) FX("speed" + ((f + i * 4) % 12), 400, 800, (p) => fxSpeed(p, ((f + i * 4) % 12) / 12), ...near([r[0], r[1] + 1.0, r[2]], -0.4, (i - 1) * 0.8), 0.7, 1.4, true);
      const q = f - GLASSES_OFF; if (q >= 0 && q < 30) { const u = q / FPS; FX("gl" + (q % 8), 300, 160, (p) => fxGlasses(p, (q % 8) / 8), ...near([r[0], r[1] + 1.28 + 2.2 * u + 3 * u * u, r[2]], 0.2 - 0.4 * u, 0.35 + 1.2 * u), 0.22, 0.12); }
      break;
    }
    case 23: { // freezing: arms hugged tight, teeth chattering, breath clouds, frost
      larry([[0, "gritted"], [wf(91), "pained"]], { pose: "grip", poseK: 1 }, { amp: 0.8, jit: 0.012 });
      const r = rigAt(id, f).p;
      const q = ((f - wf(90)) % 18) / 18; FX("br" + Math.round(q * 12), 300, 300, (p) => fxBreath(p, q), ...near([r[0] + 0.12, r[1] + 1.02, r[2]], 0.5, 0.12), 0.5, 0.5, true);
      // little icicles hanging off the chair's armrests and seat rail (not on his face)

      break;
    }
    case 24: // far over the city: just the tiny chair
      larry([[0, "nervous"]], { pose: "grip", poseK: 1 }, { noAct: true });
      break;
    case 25: { // the pilot grabs the radio: wide-eyed, talking fast
      actor(2, PILOT, "pilot", still([SEAT[0], CK_FLOOR, SEAT[2] + 0.12]), { pose: "mic", poseK: 1 }, [[0, "stunned"], [wf(101), "nervous"], [wf(103), "gasp"]], { mode: "chair", amp: 1.2 });
      break;
    }
    case 26: // the controller sipping coffee, listening... the cup stops halfway
      actor(6, CTRL1, "ctrl1", still([tx - 0.2, 0, tz - 2.35]), { pose: "mug" as FrontOpts["pose"], poseK: 1 }, [[0, "neutral"], [wf(105), "curious"], [wf(106) + 4, "skeptic"]], { gestures: false });
      break;
    case 28: { // "with a gun.": both jump; the mug flies
      const hit = wf(114) - 2;
      actor(6, CTRL1, "ctrl1", still([tx - 0.2, 0, tz - 2.35]), { pose: f >= hit ? "flail" : undefined, poseK: 1 }, [[0, "stunned"], [hit, "shock"], [hit + 10, "gasp"]], { kick: hop(hit / FPS, 0.14), amp: 1.4 });
      actor(7, CTRL2, "ctrl2", still([tx + 0.85, 0, tz - 2.2]), { pose: f >= hit + 2 ? "flail" : undefined, poseK: 1 }, [[0, "skeptic"], [hit + 2, "shock"], [hit + 12, "stunned"]], { kick: hop((hit + 2) / FPS, 0.12), amp: 1.4 });
      break;
    }
    case 29: { // he aims up and starts shooting: two shots
      larry([[0, "determined"], [wf(117), "gritted"]], { pose: "grip", poseK: 1 }, { amp: 1.1 });
      const r = rigAt(id, f).p;
      for (const s of [wf(117) + 1, wf(118) + 6]) { const m = (f - s) / 5; if (m >= 0 && m < 1) FX("muz" + Math.round(m * 5), 400, 400, (p) => fxMuzzle(p, m), r[0], r[1] + 1.8, r[2], 0.4, 0.4); }
      break;
    }
    case 30: case 31: { // POP: the burst right in the cluster
      const s = id === 30 ? POP1 : POP2, q = (f - s) / 12, r = rigAt(id, f).p, at: V3t = id === 30 ? [r[0] - 0.4, r[1] + 9, r[2] - 1.2] : [r[0] + 1.2, r[1] + 9.5, r[2] - 0.5];
      void q; void at; // the burst itself is 3D (world.ts: shreds + puff)
      break;
    }
    case 32: // the gun slips away: Larry peers over the edge after it
      larry([[0, "curious"], [GUN_DROP + 2, "uhoh"], [GUN_DROP + 14, "stunned"]], { pose: f < GUN_DROP ? "grip" : "flail", poseK: 1 }, { amp: 1.2 });
      break;
    case 33: // sinking: calm... then he sees the wires coming
      larry([[0, "uhoh"], [wf(127) + 8, "shock"]], { pose: "flail", poseK: 1 }, { amp: 1.1 }); // dropping fast: arms thrown up
      break;
    case 34: { // the snag: ZAP
      const zap = f >= SNAG && f < SNAG + 18;
      larry([[0, "nervous"], [wf(130), "uhoh"], [SNAG, "shock"], [SNAG + 18, "dazed"]], { pose: zap ? "flail" : "grip", poseK: 1 }, { amp: 1.4, jit: zap ? 0.02 : 0 });
      const r = rigAt(id, f).p;
      // arcs where the wires touch the chair's metal frame (left and right of the seat), re-drawn every frame
      if (zap || (f >= SNAG + 26 && f < SNAG + 30)) for (const sd of [-1, 1]) FX("zap" + ((f + (sd > 0 ? 3 : 0)) % 8), 500, 300, (p) => fxZap(p, (f + (sd > 0 ? 3 : 0)) % 8), ...near([r[0], r[1] + 0.55, r[2]], 0.5, sd * 0.42), 1.1, 0.66, true);
      break;
    }
    case 35: // the street at dusk: Larry tiny up in the wires
      larry([[0, "dazed"]], {}, { noAct: true });
      break;
    case 37: { // the cops: arms crossed, looking up at him; Larry above
      actor(8, COP, "cop", still([sx + 1.9, 0, sz + 3.7]), { pose: "cross", poseK: 1, headTilt: -3 }, [[0, "stern"], [wf(141), "grumpy"]], { gestures: false });
      actor(9, COP2, "cop2", still([sx + 3.0, 0, sz + 4.3]), { pose: "cross", poseK: 1 }, [[0, "skeptic"], [wf(140) + 4, "smug"]], { gestures: false });
      larry([[0, "sheepish"]], { pose: "relax", poseK: 0.6 }, { amp: 0.6 });
      break;
    }
    case 38: { // the government man: FINED... $1,500
      const K: [number, Expr][] = [[0, "stern"], [wf(144), "determined"], [wf(146), "smug"]];
      actor(10, FAA, "faa", still([ox, 0, oz - 2.05]), { pose: f > wf(144) - 6 && f < wf(144) + 10 ? "point" : undefined, poseK: 1 }, K, { kick: hop((wf(144) + 1) / FPS, 0.03), amp: 1.1 });
      break;
    }
    case 39: // the camera on the chair arm, Larry beside it
      larry([[0, "blank"], [wf(156), "curious"]], { pose: "relax", poseK: 0.6 }, { amp: 0.6 });
      break;
    case 40: { // on the ground: he looks at the camera... the lens cap is still on
      const K: [number, Expr][] = [[0, "blank"], [wf(159), "curious"], [wf(161), "uhoh"], [wf(162) - 1, "sheepish"]];
      actor(1, LARRY_NOGL, "larryng", still([sx + 0.3, 0, sz + 0.9]), { pose: "camera", poseK: 1 }, K, { gestures: false });
      actor(8, COP, "cop", still([sx - 1.3, 0, sz - 0.6]), {}, [[0, "stern"]], { gestures: false, amp: 0.5 });
      if (f >= wf(162) - 1) { const q = (f - (wf(162) - 1)) / 12; if (q < 1) FX("q" + Math.round(q * 10), 300, 300, (p) => fxQuestion(p, q), sx + 0.55, 1.95, sz + 1.1, 0.32, 0.32); }
      break;
    }
  }
  void LGL; void fxSparkle; void fxPuff; void fxBurst; void fxMug; void fxWind; void POP2; void POP1; void LIVING; void yx; void sx; void SNAP;
  return out;
};
