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
import { DRUNK, drunkX, W, wf, V3 as V3t, COURT, CELL, ALLEY, BENCH, PLT, DEF, GAVEL } from "./story";
import { perform, applyFront, Beat } from "./acting";
import { fxCuffs, fxPage, fxBill, fxMoth, fxTally } from "./fx";

const who = (i: number, o: Outfit, okey: string) => ({ i, o, okey });
const FRONT = { side: false, mirror: false };
const PHYS_K = 0.6; // calm: secondary motion barely visible (user: wobble minimal)
const STEP = 1.6, WS = 0.6;
const ph = (dist: number, stride = 1) => Math.round((((dist / (STEP * stride)) % 1) + 1) % 1 * 48) / 48;


// ---- the cast ----
const BROCK: Outfit = { jacket: "#ee7a1e", pants: "#ee7a1e", boots: "#f2f2ee", hat: "hair", hair: "#3a2a1e", moustache: "#3a2a1e", skin: "#e8b48c", buttons: "#c85a10" };
const BROCK_CIV: Outfit = { jacket: "#7a4a3a", pants: "#3a4a6a", boots: "#2a1e14", hat: "hair", hair: "#3a2a1e", moustache: "#3a2a1e", skin: "#e8b48c" };
const JUDGE: Outfit = { jacket: "#18181c", pants: "#18181c", boots: "#101010", hat: "hair", hair: "#d8d8d8", skin: "#f0c8a8", glasses: true, buttons: "#18181c" };
const COP: Outfit = { jacket: "#1e2a4a", pants: "#1e2a4a", boots: "#101010", hat: "cap", cap: "#1a2440", skin: "#a8744e", buttons: "#c9a24a", belt: "#101010" };
const STATE: Outfit = { jacket: "#5a5e66", pants: "#5a5e66", boots: "#1a1a1a", hat: "hair", hair: "#6a4a2a", skin: "#f4cca8", tie: "#2a4a8a", glasses: true };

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
    act?: boolean;
    /** never draw this character in profile (hair that hides the eye in profile) */
    noSide?: boolean };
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
    const view = v.kind === "side" && mode === "stand" && !fo.pose && !ao.noSide ? { side: true, mirror: v.mirror } : FRONT;
    if (v.kind === "side" && ao.noSide && fo.facing === undefined) fo2.facing = v.mirror ? -1 : 1;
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
  const Ct = (r: V3t) => add(COURT, r), Cl = (r: V3t) => add(CELL, r), Al = (r: V3t) => add(ALLEY, r);
  const pl = Ct(PLT), df = Ct(DEF), judgeAt = Ct(add(BENCH, [0, 0.25, -0.3]));
  /** him at both tables, turned to each other across the aisle (the plaintiff on the left, the defendant on the right) */
  const both = (pk: [number, Expr][], dk: [number, Expr][], pFo: FrontOpts = {}, dFo: FrontOpts = {}, pAo: any = {}, dAo: any = {}) => {
    // his hair hides the far eye in a 3/4 turn, so Brock stays square-on and turns his EYES to the other one
    actor(1, BROCK, "bp", still(pl), { facing: 0, look: -0.75, ...pFo } as FrontOpts, pk, { face: df, noSide: true, ...pAo });
    actor(2, BROCK, "bd", still(df), { facing: 0, look: 0.75, ...dFo } as FrontOpts, dk, { face: pl, noSide: true, ...dAo });
  };
  switch (id) {
    case 1: both([[0, "gritted"], [wf(6), "grumpy"], [wf(10), "sad"]], [[0, "nervous"], [wf(9), "uhoh"], [wf(12), "sheepish"]],
        f >= wf(5) && f < wf(8) + 2 ? { pose: "point" } as FrontOpts : { pose: "grip", crouch: f < 30 ? 10 * Math.max(0, 1 - Math.abs(f - 18) / 8) : 0 } as FrontOpts, {}, { jit: f < 26 && f > 12 ? 0.008 : 0 }, { sweat: f >= wf(10) ? clamp01((f - wf(10)) / 30) : undefined });
      if (f < 16) actor(4, JUDGE, "judge", still(judgeAt), {}, [[0, "stern"]], { face: camPt() });
      break;
    case 2: both([[0, "stern"]], [[0, "sheepish"]], {}, {}, {}, { sweat: 0.6 }); break;
    case 3: { // the cell: sitting on his cot, staring at the tally marks on the wall; "a theory": he turns to us, finger up
      const me = Cl([-0.4, 0.09, -0.86]), tally = Cl([-1.0, 1.0, -1.8]), th = wf(26) - 2;
      actor(1, BROCK, "bc", still(me), { mode: "chair", pose: f >= th ? "point" : undefined } as FrontOpts, [[0, "sad"], [wf(21), "blank"], [th, "cheeky"]], { mode: "chair", face: f < th ? tally : camPt() });
      const n = Math.min(23, Math.max(0, Math.floor((f - wf(18)) / 1.2))); if (n > 0) { const m = Cl([-1.0, 1.55, -1.75]); FX("tally" + n, 400, 260, (p) => fxTally(p, n), m[0], m[1], m[2] + 0.05, 0.7, 0.45); }
      break; }
    case 4: { // one night: he staggers along the alley (drunk sway); the officer walks up; he turns to him, sheepish
      const arrive = wf(35) - 2, me = Al([drunkX(f) - ALLEY[0] + ALLEY[0] - ALLEY[0], 0, 0.75]);
      const pos: V3t = Al([drunkX(f), 0, f < wf(35) ? 0.8 - 0.15 * ((f - wf(29)) / (wf(35) - wf(29))) : 0.65]);
      const sway = f < wf(35) ? 6 * Math.sin(f * 0.18) : 0;
      if (f >= wf(29) && f < wf(35)) walker(1, BROCK_CIV, "bciv", Al(DRUNK[0]), Al(DRUNK[1]), wf(29) / FPS, wf(35) / FPS, [[0, "dazed"]], { headTilt: sway } as FrontOpts);
      else actor(1, BROCK_CIV, "bciv", still(pos), { headTilt: sway }, [[0, "smile_closed"], [wf(31), "dazed"], [arrive, "shock"], [wf(37), "sheepish"]], { face: f >= arrive ? Al([1.0, 0, 0.7]) : camPt() });
      if (f >= arrive - 8) walker(2, COP, "cop", Al([2.6, 0, 1.0]), Al([1.0, 0, 0.7]), (arrive - 8) / FPS, (arrive + 14) / FPS, [[0, "stern"]], {}, { face: pos });
      void me; break; }
    case 5: // behind bars, gripping them: "violated his own rights"
      actor(1, BROCK, "bc", still(Cl([0.09, 0, 1.3])), { pose: "grip" }, [[0, "grumpy"], [wf(41), "shock"], [wf(43), "gritted"]], { face: camPt() });
      break;
    case 6: // he writes the seven-page lawsuit by hand at his steel desk (on the stool, turned to the desk)
      actor(1, BROCK, "bc", still(Cl([0.6, 0.2, -0.3])), { mode: "chair", pose: "diary", act: (f % 8) / 8, facing: 1, look: 0.6, headTilt: 6 } as FrontOpts, [[0, "determined"], [wf(50), "smug"]], { mode: "chair", noSide: true });
      break;
    case 7: both([[0, "smug"]], f < wf(55) ? [[0, "blank"]] : [[0, "blank"], [wf(56), "uhoh"]]); break;
    case 8: // the damages: the plaintiff rubs his hands; the defendant sweats
      both([[0, "curious"], [wf(60), "joy"]], [[0, "uhoh"], [wf(61), "nervous"]], f >= wf(60) ? { pose: "rub", rub: (f % 10) / 10 } as FrontOpts : {}, {}, {}, { sweat: f >= wf(61) ? clamp01((f - wf(61)) / 15) : undefined }); break;
    case 9: // broke: he turns his empty pockets out
      actor(1, BROCK, "bc", still(Cl([0.27, 0, 0.2])), { pose: f >= wf(69) ? "pockets" : undefined }, [[0, "smile_closed"], [wf(66), "uhoh"], [wf(70), "sheepish"]], { face: camPt() });
      break;
    case 10: { // he asks the state's lawyer to pay himself for him (he talks; the lawyer just stares)
      const me = pl, st = df;
      actor(1, BROCK, "bp", still(me), { facing: 0, look: -0.75, pose: f >= wf(73) ? "paper" : undefined } as FrontOpts, [[0, "cheeky"], [wf(76), "smile"], [wf(79), "smug"]], { face: st, talk: [[wf(72), wf(81)]] });
      actor(3, STATE, "state", still(st), {}, [[0, "curious"], [wf(75), "skeptic"], [wf(78), "stunned"]], { face: me });
      break; }
    case 11: // the judge speaks: amused ("an innovative approach"), then the gavel, then stern ("totally ludicrous"); the two at the tables look up at him
      actor(1, BROCK, "bp", still(pl), { facing: 0, look: 0 } as FrontOpts, [[0, "smug"], [wf(90), "uhoh"], [wf(94), "sad"]], { face: judgeAt, noSide: true });
      actor(3, STATE, "state", still(df), {}, [[0, "stunned"], [wf(90), "smile_closed"]], { face: judgeAt });
      actor(4, JUDGE, "judge", still(judgeAt), {}, [[0, "curious"], [wf(85), "smile"], [wf(89), "skeptic"], [wf(92), "stern"]], { face: camPt(), talk: [[wf(82), wf(89)], [wf(93), wf(96)]] });
      break;
    case 12: // he lost... to himself: the plaintiff deflates, the defendant can't believe his luck
      both([[0, "sad"], [wf(99), "cry"]], [[0, "uhoh"], [wf(100), "joy"]]); break;
  }
  void W;
  return out;
};
