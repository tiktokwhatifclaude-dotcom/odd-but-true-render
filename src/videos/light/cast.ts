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
export type Bit = { x: number; y: number; z: number; q: number; kind: "metal" | "glass" | "wood" | "spark" | "brass" | "tv"; seed: number };
export type SmokeCol = { x: number; y: number; z: number; age: number; size: number; dark: number };
export type Stage = { places: Place[]; fx: FxPlace[]; bits: Bit[]; fireAt?: V3; fireW?: number; smokes: SmokeCol[] };
import { W, wf, V3 as V3t, FIELD, HILLS, ROAD, YARD, STATION, POND, KITCHEN, ROY, RUN5, RUN12, ZAPS, hairFire, zapIn } from "./story";
import { fxSteamCloud, fxFlame, fxSplash, fxPuff } from "./toon";
import { perform, applyFront, Beat } from "./acting";
import { fxBear } from "./bear";

const who = (i: number, o: Outfit, okey: string) => ({ i, o, okey });
const FRONT = { side: false, mirror: false };
const PHYS_K = 0.6; // calm: secondary motion barely visible (user: wobble minimal)
const STEP = 1.6, WS = 0.6;
const ph = (dist: number, stride = 1) => Math.round((((dist / (STEP * stride)) % 1) + 1) % 1 * 48) / 48;


// ---- the cast ----
const ROYO: Outfit = { jacket: "#6b7448", pants: "#4c4a36", boots: "#3a2a1c", hat: "cap", cap: "#59603a", hair: "#4a3220", buttons: "#d9c06a" };
const ROY_SOOT: Outfit = { ...ROYO, skin: "#a8968a" };
const WIFE: Outfit = { jacket: "#b0566a", pants: "#3e3a48", boots: "#2a2222", hat: "bun", hair: "#6a4428", dress: "#b0566a" };
const KIDA: Outfit = { jacket: "#3e6fa8", pants: "#4a3a2a", boots: "#3a2a20", hat: "hair", hair: "#4a3220", build: "kid" };
const KIDB: Outfit = { jacket: "#e0a83a", pants: "#3e4f72", boots: "#3a2a20", hat: "hair", hair: "#6a4428", build: "kid" };
const KIDC: Outfit = { jacket: "#5a9a5a", pants: "#4a3a2a", boots: "#3a2a20", hat: "bun", hair: "#4a3220", build: "kid", dress: "#5a9a5a" };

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
/** a real-looking flame (soft layers: red edge, orange body, yellow-white core), 160 x 240 canvas, t animates the flicker */
const fxFire = (p: Pen, t: number) => { const g = p.g;
  for (let k = 0; k < 9; k++) { const ph = t * 6.3 + k * 2.1, x = 80 + 34 * Math.sin(k * 1.9 + 0.4 * Math.sin(ph)), h = 120 + 70 * (0.5 + 0.5 * Math.sin(ph * 1.3 + k)), w = 26 + 10 * Math.sin(k + ph);
    const tip = 220 - h, gr = g.createLinearGradient(0, 220, 0, tip);
    gr.addColorStop(0, "rgba(255,240,190,0.9)"); gr.addColorStop(0.3, "rgba(255,170,50,0.75)"); gr.addColorStop(0.7, "rgba(230,70,20,0.45)"); gr.addColorStop(1, "rgba(160,30,10,0)");
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - w, 220); g.bezierCurveTo(x - w * 1.1, 220 - h * 0.45, x - w * 0.2 + 8 * Math.sin(ph), tip + h * 0.25, x + 6 * Math.sin(ph * 1.7), tip);
    g.bezierCurveTo(x + w * 0.2 + 8 * Math.sin(ph), tip + h * 0.25, x + w * 1.1, 220 - h * 0.45, x + w, 220); g.closePath(); g.fill(); }
  const core = g.createRadialGradient(80, 205, 0, 80, 205, 50); core.addColorStop(0, "rgba(255,255,230,0.9)"); core.addColorStop(1, "rgba(255,200,90,0)"); g.fillStyle = core; g.fillRect(0, 140, 160, 100); };
/** a little fish hanging on the line (160 x 100 canvas) */
const fxFish = (p: Pen) => { p.ell(80, 50, 52, 22, "#9fb0b8", 4); p.poly([[30, 50], [6, 30], [6, 70]], "#8a9aa2", 4); p.dot(112, 44, 5); p.stroke([[60, 40], [70, 62]], 3, "#6a7a82"); };
/** a broken branch for the fight (300 x 60 canvas) */
const fxStick = (p: Pen) => { p.line([[10, 34], [150, 28], [290, 30]], "#6a4a2e", 14); p.line([[190, 29], [230, 8]], "#6a4a2e", 8); };
/** the burnt hole in his shoe (200 x 120): charred rim, a glowing edge, a wisp */
const fxHole = (p: Pen) => { p.ell(100, 64, 56, 26, "#2a1c14", 0); p.ell(100, 64, 44, 18, "#ff9a3a", 0); p.ell(100, 64, 36, 13, "#3a2418", 0); p.ell(100, 64, 26, 9, "#c8a080", 0); };
/** a pink heart pop (the cloud "likes" him) */
const fxHeart = (p: Pen, k: number) => { const s = 0.6 + 0.4 * Math.min(1, k * 3); p.g.save(); p.g.translate(100, 100); p.g.scale(s, s); p.g.translate(-100, -100);
  p.poly([[100, 170], [30, 95], [32, 55], [62, 35], [100, 60], [138, 35], [168, 55], [170, 95]], "#ff5a8a", 6); p.g.restore(); };

export type WorldInfo = { kTable: THREE.Vector3 };
export const stage = (id: number, t: number, f: number, cam: CamInfo, wi?: WorldInfo): Stage => {
  const out: Stage = { places: [], fx: [], bits: [], smokes: [] };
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
  /** a runner: profile while running across (a real stride, head bob), front once stopped */
  const runner = (i: number, o: Outfit, okey: string, a: V3t, b: V3t, t0: number, t1: number, keys: [number, Expr][], fo: FrontOpts = {}) => {
    const u = clamp01((t - t0) / (t1 - t0)), pos: V3t = [a[0] + (b[0] - a[0]) * u, 0, a[2] + (b[2] - a[2]) * u];
    if (u <= 0 || u >= 1) return actor(i, o, okey, () => pos, fo, keys);
    const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), v = viewOf(cam, pos[0], pos[2], dx / L, dz / L), dist = L * u;
    const stepPh = ((dist / (STEP * WS)) % 1 + 1) % 1, bobY = 3 * Math.sin(4 * Math.PI * stepPh - 1.1);
    const p = person(cam, who(i, o, okey), pos[0], 0, pos[2], { side: v.side, mirror: v.mirror }, { ...fo, expr: exprAt(keys, f), mode: "march", phase: ph(dist, WS), blink: lidOf(i, f, []) } as FrontOpts,
      { mode: "march", phase: ph(dist, (v.fs || 1) * WS), stride: (v.fs || 1) * WS, expr: exprAt(keys, f), blink: lidOf(i, f, []), phys: { hdy: bobY } }); P(p); return p;
  };
  const still = (p: V3t) => () => p;
  const add = (a: V3t, b: V3t): V3t => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const org = { 1: FIELD, 2: FIELD, 3: HILLS, 4: HILLS, 5: HILLS, 6: HILLS, 7: ROAD, 8: ROAD, 9: YARD, 10: STATION, 11: STATION, 12: FIELD, 13: FIELD, 14: FIELD, 15: FIELD, 16: POND, 17: POND, 18: POND, 19: HILLS, 20: KITCHEN }[id] as V3t;
  const at = (rel: V3t) => add(org, rel);
  // after a strike in this shot: soot on his face + smoke rising off him
  const z = (() => { let last = -1; for (const [zf, sid] of ZAPS) if (sid === id && f >= zf) last = zf; return last; })();
  const sooty = z >= 0 || id === 6 || id === 8 || id === 14;
  const R = sooty ? ROY_SOOT : ROYO, rk = sooty ? "roys" : "roy";
  const smoke = (pos: V3t, since: number, n = 50) => { const q = f - since; if (q < 1 || q > n) return; const m = near([pos[0], 1.7, pos[2]], 0.02);
    out.smokes.push({ x: m[0], y: m[1], z: m[2], age: q / n, size: 0.55, dark: 0.45 }); };
  const fire = (pos: V3t, scale = 1) => { const m = near([pos[0], 1.5 * scale, pos[2]], 0.06); out.fireAt = [m[0], m[1], m[2]]; out.fireW = 0.5 * scale;
    out.smokes.push({ x: m[0], y: m[1] + 0.45, z: m[2], age: 0.35 + 0.1 * Math.sin(f * 0.1), size: 0.6, dark: 0.75 }); };
  const zr = zapIn(id, f), struck = zr && zr.q < 8; // the frames the bolt is in him: arms flung out, jitter
  const ROYP = ROY[id] ? at(ROY[id]) : at([0, 0, 0]);
  switch (id) {
    case 1: // HOOK: the bolt is in him on frame 1
      actor(1, R, rk, still(ROYP), { pose: f < 10 ? "flail" : undefined }, [[0, "shock"], [14, "dazed"], [wf(6) - 2, "shock"], [wf(6) + 10, "blank"]], { jit: f < 10 || struck ? 0.02 : 0, gestures: false, kick: hop(0.0, 0.05) });
      smoke(ROYP, 4, 90); break;
    case 2: // the sky has a problem with him: he looks up at it
      actor(1, R, rk, still(ROYP), { headTilt: -6 }, [[0, "nervous"], [wf(18), "uhoh"], [wf(20), "nervous"]], { gestures: false });
      break;
    case 3: // proud ranger in the hills
      actor(1, ROYO, "roy", still(ROYP), {}, [[0, "smile"], [wf(26), "joy"], [wf(31), "grin"]], {});
      break;
    case 4:
      actor(1, ROYO, "roy", still(ROYP), {}, [[0, "smile_closed"], [wf(39), "grin"]], { gestures: false });
      break;
    case 5: { // runs out of the burning tower toward us... ZAP
      const zf = ZAPS.find(([, s]) => s === 5)![0];
      if (f < zf) runner(1, ROYO, "roy", at(RUN5[0]), at(RUN5[1]), wf(42) / FPS, zf / FPS, [[0, "shock"]], {});
      else { actor(1, ROY_SOOT, "roys", still(at(RUN5[1])), { pose: struck ? "flail" : undefined }, [[0, "shock"], [zf + 10, "dazed"]], { jit: struck ? 0.02 : 0, gestures: false }); smoke(at(RUN5[1]), zf); }
      // the tower burning: smoke rolling off its cabin
      out.smokes.push({ x: HILLS[0] - 9, y: 11.5, z: HILLS[2] - 24, age: 0.4, size: 6, dark: 0.9 }, { x: HILLS[0] - 8.2, y: 11.2, z: HILLS[2] - 23.6, age: 0.5, size: 4.5, dark: 0.8 });
      break;
    }
    case 6: // the shoe with a sunroof: close on his feet, the burnt hole, smoke
      actor(1, ROY_SOOT, "roys", still(ROYP), {}, [[0, "dazed"]], { noAct: true });
      { const m = near([ROYP[0] + 0.07, 0.07, ROYP[2]], 0.12, 0.05); FX("hole", 200, 120, fxHole, m[0], m[1], m[2], 0.13, 0.08);
        out.smokes.push({ x: m[0], y: 0.1, z: m[2], age: 0.3, size: 0.22, dark: 0.5 }); }
      break;
    case 7: { // in the jeep: he is at the wheel (a card in the driver's seat), ZAP
      const jp = (globalThis as any).__JEEP as ((f: number) => { x: number; y: number; z: number }) | undefined;
      const p = jp ? jp(f) : { x: ROAD[0], y: 0, z: ROAD[2] }; const seat: V3t = [p.x + 0.0, 0.42, p.z - 0.42];
      actor(1, R, rk, still(seat), { mode: "chair" } as FrontOpts, [[0, "smile_closed"], [wf(61), "whistle"], [wf(62), "shock"]], { mode: "chair", shadow: false, jit: struck ? 0.02 : 0, gestures: false, scale: 0.95 });
      if (z >= 0) smoke(seat, z, 60);
      break;
    }
    case 8: { // eyebrows: gone. Close on his face, smoking, blinking
      actor(1, ROY_SOOT, "roys", still(ROYP), {}, [[0, "dazed"], [wf(64), "blank"], [wf(66), "uhoh"]], { gestures: false, amp: 0.7 });
      smoke(ROYP, wf(63) - 20, 200); break;
    }
    case 9: // gardening at home: the lightning found his address
      actor(1, R, rk, still(ROYP), { pose: struck ? "flail" : "hold" }, [[0, "smile_closed"], [wf(74), "curious"], [z >= 0 ? z : 99999, "shock"], [z >= 0 ? z + 12 : 99999, "dazed"]], { jit: struck ? 0.02 : 0, gestures: false });
      if (z >= 0) smoke(ROYP, z, 60);
      break;
    case 10: // indoors and smug... ZAP through the roof, hair on fire
      actor(1, R, rk, still(ROYP), { pose: struck ? "flail" : f < wf(85) ? undefined : "cross" }, [[0, "smile"], [wf(85), "smug"], [z >= 0 ? z : 99999, "shock"], [wf(88), "gasp"]], { jit: struck ? 0.02 : 0, gestures: false });
      if (hairFire(f, id)) fire(ROYP);
      break;
    case 11: // the bucket. Everywhere.
      actor(1, ROY_SOOT, "roys", still(ROYP), { pose: f >= wf(103) ? "point" : undefined }, [[0, "determined"], [wf(95), "smug"], [wf(104), "cheeky"]], { gestures: false });
      break;
    case 12: { // a cloud follows him; he runs
      const t0 = wf(114) / FPS, t1 = wf(116) / FPS + 0.2;
      if (f < wf(114)) actor(1, ROYO, "roy", still(at(RUN12[0])), { headTilt: -6 }, [[0, "curious"], [wf(111), "uhoh"]], { gestures: false });
      else runner(1, ROYO, "roy", at(RUN12[0]), at(RUN12[1]), t0, t1, [[0, "shock"]]);
      break;
    }
    case 13: // the cloud is faster: ZAP
      actor(1, R, rk, still(ROYP), { pose: struck ? "flail" : undefined, headTilt: -6 }, [[0, "uhoh"], [z >= 0 ? z : 99999, "shock"]], { jit: struck ? 0.02 : 0, gestures: false });
      if (z >= 0) smoke(ROYP, z, 60); if (hairFire(f, id)) fire(ROYP);
      break;
    case 14: { // hair on fire... the bucket over his head
      const pour = wf(124) - 2;
      actor(1, ROY_SOOT, "roys", still(ROYP), { pose: f < pour ? "flail" : "relax" }, [[0, "gasp"], [pour + 4, "relief"], [wf(127), "smile_closed"]], { gestures: false, jit: f < pour ? 0.008 : 0 });
      if (hairFire(f, id)) fire(ROYP);
      if (f >= pour && f < pour + 14) { const q = (f - pour) / 14, m = near([ROYP[0], 1.8, ROYP[2]], 0.1); FX("spl" + Math.round(q * 14), 400, 400, (p) => fxSplash(p, q), m[0], m[1] - 0.3 * q, m[2], 0.9, 0.9, true); }
      if (f >= pour) smoke(ROYP, pour, 50);
      break;
    }
    case 15: { // the cloud is back. ZAP. "...a relationship": a little heart pops
      actor(1, R, rk, still(ROYP), { pose: struck ? "flail" : undefined, headTilt: f < wf(136) ? -6 : 0 }, [[0, "blank"], [z >= 0 ? z : 99999, "shock"], [wf(136), "blank"], [wf(140), "sheepish"]], { jit: struck ? 0.02 : 0, gestures: false });
      if (z >= 0) smoke(ROYP, z, 100);
      if (f >= wf(140)) { const q = (f - wf(140)) / 30; if (q < 1) { const m = near([ROYP[0], 1.98 + 0.22 * q, ROYP[2]], 0.15, 0.28); FX("hrt" + Math.round(q * 10), 200, 200, (p) => fxHeart(p, q), m[0], m[1], m[2], 0.32, 0.32); } }
      break;
    }
    case 16: // fishing... ZAP, hair on fire
      actor(1, R, rk, still(ROYP), { pose: struck ? "flail" : "grip" }, [[0, "smile_closed"], [wf(148), "joy"], [z >= 0 ? z : 99999, "shock"], [wf(152), "gasp"]], { jit: struck ? 0.02 : 0, gestures: false });
      if (z >= 0) smoke(ROYP, z, 80); if (hairFire(f, id)) fire(ROYP);
      break;
    case 17: { // a bear walks up... and takes his fish
      actor(1, ROY_SOOT, "roys", still(ROYP), { pose: "grip" }, [[0, "gasp"], [wf(157), "stunned"], [wf(163), "grumpy"]], { gestures: false });
      if (hairFire(f, id)) fire(ROYP);
      const bu = clamp01((f - wf(156)) / 40), bx = POND[0] - 3.4 + 2.0 * bu, bz = POND[2] + 1.0, reach = f >= wf(161) ? smooth((f - wf(161)) / 10) : 0;
      P({ key: `bear|${Math.round(reach * 10)}|${Math.round(((f * 0.05) % 1) * 8)}`, draw: (p) => { p.g.translate(0, 90); fxBear(p, reach, 0, bu < 1 ? (f * 0.05) % 1 : 0); }, x: bx, y: 0, z: bz, scale: 1.05, size: [1200, 2000, 2] });
      // the fish: on the line, then in the bear's paw
      if (f >= wf(163)) FX("fish", 160, 100, fxFish, bx + 0.42, 1.45 + 0.03 * Math.sin(f * 0.6), bz + 0.2, 0.3, 0.19);
      break;
    }
    case 18: { // he fights the bear with a stick. On fire.
      const swing = Math.sin((f - wf(166)) * 0.55), hit = swing > 0.85 ? 1 : 0;
      actor(1, ROY_SOOT, "roys", still(ROYP), { pose: "flail" }, [[0, "gritted"], [wf(173), "determined"], [wf(175), "gritted"]], { gestures: false, jit: 0.006 });
      if (hairFire(f, id)) fire(ROYP);
      P({ key: `bear|f|${hit}`, draw: (p) => { p.g.translate(0, 90); fxBear(p, 0.5, hit, 0); }, x: POND[0] - 1.35, y: 0, z: POND[2] + 1.0, scale: 1.05, size: [1200, 2000, 2] });
      const h = near([ROYP[0] - 0.45, 1.5, ROYP[2]], 0.15); FX("stick", 300, 60, fxStick, h[0], h[1], h[2], 0.7, 0.14, false, 1.1 + 0.7 * swing);
      if (hit) { const m = near([POND[0] - 1.35, 1.9, POND[2] + 1.0], 0.2); FX("bonk" + (f % 4), 300, 300, (p) => fxPuff(p, (f % 4) / 4), m[0], m[1], m[2], 0.5, 0.5, true); }
      break;
    }
    case 19: // the world record
      actor(1, ROY_SOOT, "roys", still(ROYP), { pose: "hooray" }, [[0, "joy"], [wf(181), "grin"]], { gestures: false });
      break;
    case 20: { // the kitchen: alone at the table; the family peeks from the doorway
      const K = wi ? [wi.kTable.x, 0, wi.kTable.z] as V3t : KITCHEN;
      const lz = (globalThis as any).__LOOPZAP as number;
      actor(1, ROYO, "roy", still([K[0] + 0.1, 0, K[2] - 0.15]), { pose: f >= lz ? "flail" : undefined }, [[0, "blank"], [wf(193), "sheepish"], [wf(200), "nervous"], [lz, "shock"]], { gestures: false, amp: 0.7, jit: f >= lz ? 0.02 : 0, kick: hop(lz / FPS, 0.08) });
      void WIFE; void KIDA; void KIDB; void KIDC;
      break;
    }
  }
  void fxPuff; void YARD; void wf;
  return out;
};
