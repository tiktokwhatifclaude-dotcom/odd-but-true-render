// Realistic lightning: a jagged main channel built by recursive midpoint displacement, forked branches that thin out
// and fade, drawn as glowing tubes (a white-hot core + a wide violet-blue glow, additive, HDR so the bloom catches it).
// A strike lasts ~8 frames with the real flicker of return strokes (bright, dim, bright again, gone).
import * as THREE from "three";

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
type Seg = { pts: THREE.Vector3[]; w: number; a: number };

/** midpoint displacement between a and b: `rough` = sideways jitter as a fraction of the length */
const jag = (a: THREE.Vector3, b: THREE.Vector3, depth: number, rough: number, seed: number): THREE.Vector3[] => {
  let pts = [a.clone(), b.clone()];
  for (let d = 0; d < depth; d++) {
    const nx: THREE.Vector3[] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1], m = p.clone().lerp(q, 0.4 + 0.2 * hh(seed * 7 + d * 131 + i, 1)), L = p.distanceTo(q);
      const dir = q.clone().sub(p).normalize(), side = new THREE.Vector3(hh(seed + d * 17 + i, 2) - 0.5, (hh(seed + d * 17 + i, 3) - 0.5) * 0.3, hh(seed + d * 17 + i, 4) - 0.5);
      side.sub(dir.clone().multiplyScalar(side.dot(dir))).normalize();
      m.addScaledVector(side, L * rough * (0.5 + hh(seed + d * 29 + i, 5)));
      nx.push(m, q);
    }
    pts = nx;
  }
  return pts;
};
/** the whole bolt: main channel + forks (+ sub-forks) */
export const boltShape = (top: THREE.Vector3, ground: THREE.Vector3, seed: number, forks = 7): Seg[] => {
  const main = jag(top, ground, 8, 0.16, seed), out: Seg[] = [{ pts: main, w: 1, a: 1 }];
  const L = top.distanceTo(ground);
  for (let k = 0; k < forks; k++) {
    const i = Math.floor((0.08 + 0.7 * hh(seed, 10 + k)) * (main.length - 1)), p = main[i];
    const down = ground.clone().sub(top).normalize(), side = new THREE.Vector3(hh(seed, 20 + k) - 0.5, 0, hh(seed, 30 + k) - 0.5).normalize();
    const len = L * (0.12 + 0.22 * hh(seed, 40 + k)), end = p.clone().addScaledVector(down, len * 0.7).addScaledVector(side, len * 0.7);
    const br = jag(p, end, 5, 0.3, seed * 3 + k);
    out.push({ pts: br, w: 0.45, a: 0.7 });
    if (hh(seed, 50 + k) < 0.6) { const j = Math.floor(br.length * (0.3 + 0.4 * hh(seed, 60 + k))), q = br[j];
      const e2 = q.clone().addScaledVector(down, len * 0.35).addScaledVector(side.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.9), len * 0.3);
      out.push({ pts: jag(q, e2, 4, 0.32, seed * 5 + k), w: 0.25, a: 0.5 }); }
  }
  return out;
};
const tube = (pts: THREE.Vector3[], r: number) => {
  const path = new THREE.CurvePath<THREE.Vector3>(); for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  return new THREE.TubeGeometry(path as unknown as THREE.Curve<THREE.Vector3>, pts.length * 2, r, 5, false);
};

/** the flicker of one strike over its frames (q = frames since it started): leader, return stroke, re-strikes */
export const FLICK = [0.55, 1, 0.35, 0.95, 0.5, 0.8, 0.25, 0.1];
export const flick = (q: number) => (q < 0 || q >= FLICK.length ? 0 : FLICK[q]);

export class Bolt {
  g = new THREE.Group(); private cores: THREE.MeshBasicMaterial[] = []; private glows: THREE.MeshBasicMaterial[] = []; private key = "";
  constructor(parent: THREE.Object3D) { parent.add(this.g); this.g.visible = false; }
  /** build (cached by key) a bolt from top to ground; width scales with its length */
  set(key: string, top: THREE.Vector3, ground: THREE.Vector3, seed: number, thick = 1) {
    if (key === this.key) return; this.key = key;
    this.g.children.slice().forEach((c) => { (c as THREE.Mesh).geometry.dispose(); c.removeFromParent(); }); this.cores = []; this.glows = [];
    const w0 = 0.022 * thick;
    for (const s of boltShape(top, ground, seed)) {
      const core = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(14 * s.a), toneMapped: false, transparent: true, depthWrite: false });
      const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.62, 1.0).multiplyScalar(2.2 * s.a), toneMapped: false, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
      const glow2 = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.45, 0.5, 1.0).multiplyScalar(0.9 * s.a), toneMapped: false, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false });
      const m1 = new THREE.Mesh(tube(s.pts, w0 * s.w), core), m2 = new THREE.Mesh(tube(s.pts, w0 * s.w * 3), glow), m3 = new THREE.Mesh(tube(s.pts, w0 * s.w * 7), glow2);
      for (const m of [m1, m2, m3]) { m.renderOrder = 5; m.frustumCulled = false; this.g.add(m); }
      this.cores.push(core); this.glows.push(glow, glow2);
    }
  }
  /** brightness 0..1 this frame */
  show(k: number) {
    this.g.visible = k > 0.02;
    this.cores.forEach((m) => { m.opacity = Math.min(1, k * 1.2); });
    this.glows.forEach((m, i) => { m.opacity = (i % 2 ? 0.18 : 0.35) * k; });
  }
}
