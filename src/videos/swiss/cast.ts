import type { LightName } from "./lights";
// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { HANDS, Pen, bodyFront, bodySide, fxFlash, fxShadow, fxContact, fxQuestion, fxKnock, fxSteam, fxBurst, fxDust, fxStars, fxSplash, fxMoth, Outfit, Expr, FrontOpts, SideOpts, Phys, INK } from "./toon";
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
  return { side: Math.abs(c) < 0.6, back: c <= -0.6, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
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
export type Prop3 = { kind: "mug" | "map" | "letter"; x: number; y: number; z: number; yaw: number; w: number; h: number; tilt: number };
export type Stage = { places: Place[]; fx: FxPlace[]; bits: Bit[]; props: Prop3[] };
let DUMMY: Pen | null = null;
/** run a character's drawing on a 1 px canvas to learn where its hands are, then map design units -> world */
const handsOf = (p: Place, cam: CamInfo) => {
  if (!DUMMY) { const c = document.createElement("canvas"); c.width = c.height = 1; DUMMY = new Pen(c.getContext("2d")!); }
  p.draw(DUMMY);
  if (!HANDS.L && !HANDS.R) return null;
  const sc = p.scale ?? 1, yaw = Math.atan2(cam.pos.x - p.x, cam.pos.z - p.z), rx = Math.cos(yaw), rz = -Math.sin(yaw), nx = Math.sin(yaw), nz = Math.cos(yaw);
  const W = (q: [number, number], fwd: number) => ({ x: p.x + (q[0] - 300) * SU * sc * rx + fwd * nx, y: p.y + (975 - q[1]) * SU * sc, z: p.z + (q[0] - 300) * SU * sc * rz + fwd * nz });
  return { L: HANDS.L, R: HANDS.R, HH: HANDS.HH * SU * sc, u: HANDS.u * SU * sc, W, yaw };
};
import { W, wf, V3 as V3t, NSOL, soldier, turnF, stopF, flashAt, trailPt, trailZ, FARM, OFFICE, VILLAGE, T_STOP, T_HEY, T_LOOK, T_TURN, T_SHRUG, T_AGAIN, SQUAD_N, squadPt, groundY } from "./story";
import { SOLDIERS, CAPTAIN, NOTICER, FARMER, OFFICIAL } from "./people";
import { perform, applyFront, Beat } from "./acting";

const who = (i: number, o: Outfit, okey: string) => ({ i, o, okey });
const FRONT = { side: false, mirror: false };
const PHYS_K = 0.6; // calm: secondary motion barely visible (user: wobble minimal)
const STEP = 1.6, WS = 0.6;
const ph = (dist: number, stride = 1) => Math.round((((dist / (STEP * stride)) % 1) + 1) % 1 * 48) / 48;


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
  const out: Stage = { places: [], fx: [], bits: [], props: [] };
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

  // ---------------- one world, everyone exists the whole time ----------------
  /** a marcher: profile stride while moving along the trail, otherwise standing turned toward `face` */
  const marcher = (i: number, o: Outfit, okey: string, pos: V3t, dir: number, walking: boolean, dist: number, keys: [number, Expr][], face?: V3t, fo: FrontOpts = {}, talk?: [number, number][], sweat?: number) => {
    if (!walking) return actor(i, o, okey, still(pos), fo, keys, { face: face ?? [pos[0] + 5 * dir, pos[1], pos[2]], talk, sweat });
    const v = viewOf(cam, pos[0], pos[2], dir, 0), ex = fo.expr ?? exprAt(keys, f), lid = lidAt(t, i, keys.map(([k]) => k / FPS).filter((x) => x > 0));
    const stepPh = ((dist / (STEP * WS)) % 1 + 1) % 1, bobY = 3 * Math.sin(4 * Math.PI * stepPh - 1.1);
    const p = person(cam, who(i, o, okey), pos[0], pos[1], pos[2], { side: v.side, mirror: v.mirror }, { ...fo, expr: ex, mode: "march", phase: ph(dist, WS), blink: lid, back: v.back } as FrontOpts,
      { mode: "march", phase: ph(dist, (v.fs || 1) * WS), stride: (v.fs || 1) * WS, expr: ex, blink: lid, phys: { hdy: bobY } }); P(p);
    // boots in the puddles: a splash at every footfall when the camera is close and low enough to see it
    const dc = Math.hypot(cam.pos.x - pos[0], cam.pos.z - pos[2]);
    if (false && dc < 7 && cam.pos.y < 1.2) {
      const half = STEP * WS / 2, n = Math.floor(dist / half), u = (dist - n * half) / half, tt = u * 1.3;
      if (tt < 1) { const sd = n % 2 ? 0.1 : -0.1, fx0 = pos[0] - 0.12 * dir;
        FX("spl" + Math.round(tt * 12), 800, 800, (pp) => fxSplash(pp, tt), fx0, pos[1] + 0.14, pos[2] + sd, 0.7, 0.7, true); }
    }
    return p;
  };
  /** put a real 3D prop in a character's hands (mug at the right hand, map / letter between both hands) */
  const hold = (p: Place, kind: Prop3["kind"], tilt = 0) => {
    const h = handsOf(p, cam); if (!h) return;
    if (kind === "mug" && h.R) { const w = h.W([h.R[0] - 4 * HANDS.u, h.R[1]], 0.07);
      out.props.push({ kind, x: w.x, y: w.y - 0.02, z: w.z, yaw: h.yaw, w: 0, h: 0, tilt }); return; }
    if (h.L && h.R) { const hh = HANDS.HH, uu = HANDS.u, y0 = Math.min(h.L[1], h.R[1]) - 0.06 * hh, x0 = h.L[0] - 10 * uu, x1 = h.R[0] + 10 * uu;
      const c = h.W([(x0 + x1) / 2, y0 + 0.31 * hh], 0.05), sc = SU * (p.scale ?? 1);
      out.props.push({ kind, x: c.x, y: c.y, z: c.z, yaw: h.yaw, w: (x1 - x0) * sc * (kind === "map" ? 1.25 : 1), h: 0.62 * hh * sc, tilt }); }
  };
  const VALLEY: V3t = [FARM[0], FARM[1] + 1, FARM[2] + 2];
  const MOODS: Expr[] = ["determined", "sheepish", "grumpy", "blank", "stern", "sad", "skeptic", "determined", "blank", "sheepish"];
  const SURPRISE: Expr[] = ["uhoh", "gasp", "stunned", "shock", "uhoh", "sheepish"];
  // a mood that changes on the narration's beats (every ~1-1.5 s) so nobody wears the same face for long
  const MARCH: Expr[][] = [["determined", "grumpy", "blank", "sheepish"], ["blank", "skeptic", "grumpy", "sad"], ["stern", "gritted", "blank", "determined"],
    ["sheepish", "sad", "blank", "grumpy"], ["grumpy", "blank", "stern", "skeptic"], ["sad", "sheepish", "grumpy", "blank"]];
  const moodKeys = (k: number): [number, Expr][] => { const fam = MARCH[k % MARCH.length], out: [number, Expr][] = [[0, fam[0]]];
    let n = 1; for (let fr = 20 + ((k * 13) % 25); fr < T_STOP - 30; fr += 34 + ((k * 7 + n * 11) % 22), n++) out.push([fr, fam[n % fam.length]]); return out; };
  if (id === 1) {
    for (let k = 0; k < NSOL; k++) {
      const st = soldier(k, f), lane = 0.12 * Math.sin(k * 2.3), pos = trailPt(st.s, lane) as V3t;
      if (Math.abs(pos[0] - cam.pos.x) > 70) continue;
      const o = k === 0 ? CAPTAIN : k === 2 ? NOTICER : SOLDIERS[k % SOLDIERS.length], okey = k === 0 ? "cap" : k === 2 ? "notice" : "sol" + (k % SOLDIERS.length);
      const tk = turnF(k), sk = stopF(k), look = T_LOOK + (k % 5) * 2;
      let keys: [number, Expr][];
      if (k === 0) keys = [[0, "skeptic"], [40, "curious"], [84, "shock"], [104, "determined"], [200, "stern"], [sk, "determined"], [look, "stunned"], [look + 40, "uhoh"], [tk, "sheepish"]];
      else if (k === 2) keys = [[0, "determined"], [300, "blank"], [T_STOP - 40, "curious"], [T_HEY - 6, "gasp"], [T_HEY + 24, "uhoh"], [wf(74) - 2, "shock"], [look + 30, "pained"], [tk, "sheepish"]];
      else keys = [...moodKeys(k), [sk, "stunned"], [sk + 22, "grumpy"], [look, SURPRISE[k % SURPRISE.length]], [look + 36, k % 2 ? "uhoh" : "gasp"], [tk, k % 3 ? "sheepish" : "determined"], [tk + 60, k % 2 ? "grumpy" : "sad"]];
      if (k === 3) keys = keys.filter(([fr]) => fr < 290 || fr > 350).concat([[300, "yawn"], [345, "sleep"], [360, "blank"]] as [number, Expr][]).sort((a, b) => a[0] - b[0]);
      if (k === 4) keys = keys.filter(([fr]) => fr < 430 || fr > 500).concat([[438, "curious"], [452, "blank"], [462, "sheepish"]] as [number, Expr][]).sort((a, b) => a[0] - b[0]);
      // after "Hey…" everyone looks out at the valley; the one who noticed turns back to the column and says it
      const face: V3t | undefined = k === 2 && f >= T_HEY - 10 && f < look + 20 ? [pos[0] - 3, pos[1], pos[2] + 4]
        : f >= look && f < tk ? VALLEY : undefined;
      let fo: FrontOpts = {};
      if (k === 0 && f < 140) fo = { pose: "paper", poseK: 1, act: 0.15 + 0.1 * Math.sin(f * 0.21), prop3d: true };          // squinting at the soggy map
      if (k === 0 && f >= look + 8 && f < tk) fo = { pose: "point", poseK: smooth((f - look - 8) / 6) };
      if (k === 4 && f >= 432 && f < 476) fo = { pose: "pockets", poseK: smooth((f - 432) / 6) * (1 - smooth((f - 468) / 8)) };
      if (st.bump > 0) fo = { ...fo, tilt: 13 * Math.sin(st.bump * Math.PI) };
      const mp = marcher(10 + k, o, okey, pos, st.dir, st.walking, st.dist, keys, face, fo, k === 2 ? [[T_HEY, T_HEY + 72]] : undefined, k === 2 ? clamp01((f - T_HEY - 24) / 40) : undefined);
      if (fo.prop3d) hold(mp, "map");
      // "No ammunition.": the pouch is empty — a moth flutters out of it
      if (k === 4 && f >= 446 && f < 500) { const q = (f - 446) / 54, flap = Math.floor(f / 3) % 2;
        FX("moth" + flap, 128, 128, (pp) => fxMoth(pp, flap), pos[0] + 0.25 + 0.5 * q + 0.08 * Math.sin(f * 0.6), pos[1] + 1.0 + 0.9 * q, pos[2] + 0.35 + 0.15 * Math.sin(f * 0.4), 0.3, 0.3); }
    }
    // the Liechtenstein farmer in his lit doorway, pyjamas and a mug: wakes up, sips, raises it to the soldiers
    const sip = f < 1094 ? 0 : f < 1106 ? smooth((f - 1094) / 12) * 0.5 : f < 1116 ? 0.5 : f < 1128 ? 0.5 + smooth((f - 1116) / 12) * 0.5 : 0;
    const fp = actor(60, FARMER, "farmer", still([FARM[0] - 0.4, FARM[1] + 0.1, FARM[2] + 1.85]), f < 1128 ? { pose: "mug", poseK: 1, act: sip, prop3d: true } : { pose: "offer", poseK: smooth((f - 1128) / 6) },
      [[0, "sleep"], [1070, "dazed"], [1088, "blank"], [1110, "sleep"], [1120, "smile_closed"], [1134, "cheeky"]], { face: trailPt(16) as V3t });
    if (f < 1128) hold(fp, "mug", Math.sin(Math.PI * sip) ** 2);
  } else {
    // the next morning: the official at his desk by the window with the Swiss apology letter; lowers it on
    // "And Liechtenstein?", shrugs, yawns on "noticed", sips his coffee — and chokes on it when the lost squad walks by
    const desk: V3t = [OFFICE[0], OFFICE[1] + 0.02, OFFICE[2] - 1.75];
    const lower = smooth((f - 1318) / 12);
    const fo: FrontOpts = f < 1334 ? { pose: "paper", poseK: 1, act: lower, prop3d: true }
      : f < 1362 ? { pose: "offer", poseK: smooth((f - 1334) / 5) * (1 - smooth((f - 1356) / 6)) }
      : { pose: "mug", poseK: smooth((f - 1362) / 6), prop3d: true, act: f < 1384 ? 0 : f < 1400 ? smooth((f - 1384) / 16) * 0.5 : f < 1412 ? 0.5 : 0.5 + smooth((f - 1412) / 8) * 0.5 };
    const op = actor(70, OFFICIAL, "official", still(desk), fo,
      [[0, "skeptic"], [1296, "curious"], [1322, "blank"], [1338, "smug"], [1364, "yawn"], [1384, "sleep"], [1412, "shock"], [1430, "stunned"]],
      { mode: "chair", face: [desk[0], desk[1], desk[2] + 5] });
    if (fo.pose === "paper") hold(op, "letter"); else if (fo.pose === "mug" && (fo.poseK ?? 0) > 0.5) hold(op, "mug", Math.sin(Math.PI * (fo.act ?? 0)) ** 2);
    if (f >= 1412 && f < 1440) { const q = (f - 1412) / 28; FX("spit" + Math.round(q * 12), 800, 800, (pp) => fxSplash(pp, q), desk[0] + 0.05, desk[1] + 1.32, desk[2] + 0.3, 0.45, 0.45, true); }
    // "it wasn't the first time": four Swiss soldiers wander down the village street, the leader squinting at his map
    for (let k = 0; k < SQUAD_N; k++) { const p = squadPt(k, f), p2 = squadPt(k, f + 1);
      if (p[0] < OFFICE[0] - 12) continue;
      const sp = marcher(80 + k, k === 0 ? CAPTAIN : SOLDIERS[(k * 2) % SOLDIERS.length], k === 0 ? "cap" : "sol" + ((k * 2) % SOLDIERS.length), p, Math.sign(p2[0] - p[0]) || 1, true, p[0],
        [[0, k === 0 ? "skeptic" : "sheepish"], [1440 + 9 * k, k === 0 ? "curious" : "blank"]], undefined, k === 0 ? { pose: "paper", poseK: 1, act: 0.2, prop3d: true } : {}); if (k === 0) hold(sp, "map"); }
  }
  void trailZ; void groundY; void T_TURN; void flashAt;
  return out;
};
