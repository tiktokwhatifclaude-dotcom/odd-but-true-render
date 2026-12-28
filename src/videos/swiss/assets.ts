// Sketchfab GLBs (public/crate/m, textures WebP <= 2048) and Poly Haven HDRIs (public/crate/hdr), loaded once per page.
// `useAssets` holds the frame (delayRender) until everything the scene needs is in memory; `inst` makes a placed copy
// of a model scaled to a target size, centred on x/z and standing on y = 0.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { clone as skClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";

export const MODELS = { tree_big_1: "tree_big_1", tree_big_2: "tree_big_2", tree_med_1: "tree_med_1", tree_med_2: "tree_med_2", tree_small_1: "tree_small_1", tree_small_2: "tree_small_2", tree_tall_1: "tree_tall_1", tree_tall_2: "tree_tall_2", fern_a: "fern_02_a", fern_b: "fern_02_b", fern_c: "fern_02_c", fern_d: "fern_02_d", rock01: "rock_moss_set_01_rock01", rock02: "rock_moss_set_01_rock02", rock03: "rock_moss_set_01_rock03", rock04: "rock_moss_set_01_rock04", rock05: "rock_moss_set_01_rock05", rock06: "rock_moss_set_01_rock06", rock07: "rock_moss_set_02_rock07", rock08: "rock_moss_set_02_rock08", rock09: "rock_moss_set_02_rock09", rock10: "rock_moss_set_02_rock10", rock11: "rock_moss_set_02_rock11", rock12: "rock_moss_set_02_rock12", rock13: "rock_moss_set_02_rock13", dry_a: "dry_branches_medium_01_a", dry_b: "dry_branches_medium_01_b", dry_c: "dry_branches_medium_01_c" } as const;
export type ModelName = keyof typeof MODELS;
export const HDRS = { forest: "phalzer_forest_01_2k", slope: "forest_slope_1k", room: "vintage_measuring_lab_2k", sky: "kloofendal_48d_partly_cloudy_2k" } as const;
export type HdrName = keyof typeof HDRS;

const G: Partial<Record<ModelName, THREE.Group>> = {};
/** photo textures (ambientCG, CC0) */
export const TEXS = { rock_col: "rock_col.jpg", rock_nrm: "rock_nrm.jpg", rock_rgh: "rock_rgh.jpg", wood_col: "wood_col.jpg", wood_nrm: "wood_nrm.jpg", branch_col: "branch_col.png", branch_nrm: "branch_nrm.jpg", branchlod_col: "branchlod_col.png", bark_col: "bark_col.jpg", bark_nrm: "bark_nrm.jpg", fern_col: "fern_col.png", fern_nrm: "fern_nrm.jpg", moss1_col: "moss1_col.jpg", moss1_nrm: "moss1_nrm.jpg", moss2_col: "moss2_col.jpg", moss2_nrm: "moss2_nrm.jpg", dry_col: "dry_col.jpg" } as const;
export type TexName = keyof typeof TEXS;
const TX: Partial<Record<TexName, THREE.Texture>> = {};
/** a repeat-wrapped copy of a photo texture */
export const tex = (n: TexName, rx = 1, ry = rx) => { const t = TX[n]!.clone(); t.repeat.set(rx, ry); t.needsUpdate = true; return t; };
const H: Partial<Record<HdrName, THREE.DataTexture>> = {};
let ready: Promise<void> | null = null;

/** degenerate (zero / NaN) normals and tangents in some downloaded models shade to NaN, and one NaN pixel grows into
 *  black blocks through the bloom: give them a sane unit vector */
const fixNormals = (g: THREE.BufferGeometry) => {
  for (const name of ["normal", "tangent"]) {
    const a = g.getAttribute(name) as THREE.BufferAttribute | undefined; if (!a || (a as any).isInterleavedBufferAttribute) continue;
    let bad = 0;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), y = a.getY(i), z = a.getZ(i), l = Math.hypot(x, y, z);
      if (!(l > 1e-6) || !isFinite(l)) { a.setXYZ(i, 0, 1, 0); bad++; } else if (Math.abs(l - 1) > 0.02) a.setXYZ(i, x / l, y / l, z / l);
    }
    if (bad) a.needsUpdate = true;
  }
  const p = g.getAttribute("position") as THREE.BufferAttribute | undefined;
  if (p && !(p as any).isInterleavedBufferAttribute) for (let i = 0; i < p.count; i++) if (!isFinite(p.getX(i) + p.getY(i) + p.getZ(i))) p.setXYZ(i, 0, 0, 0);
};

export const loadAll = (models: ModelName[], hdrs: HdrName[]) => {
  if (ready) return ready;
  const gl = new GLTFLoader(), rg = new RGBELoader(); const dr = new DRACOLoader(); dr.setDecoderPath(staticFile("swiss/draco/")); gl.setDRACOLoader(dr);
  ready = Promise.all([
    ...models.map((m) => gl.loadAsync(staticFile(`swiss/m/${MODELS[m]}.glb`)).then((g) => {
      g.scene.traverse((o) => {
        const me = o as THREE.Mesh;
        if (me.isMesh) {
          me.castShadow = true; me.receiveShadow = true;
          const mats = Array.isArray(me.material) ? me.material : [me.material];
          for (const mt of mats) { const s = mt as THREE.MeshStandardMaterial; if (s.map) s.map.anisotropy = 8; }
          fixNormals(me.geometry);
        }
      });
      G[m] = g.scene;
    })),
    ...Object.entries(TEXS).map(([k, file]) => new THREE.TextureLoader().loadAsync(staticFile(`swiss/tex/${file}`)).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (k.endsWith("col")) t.colorSpace = THREE.SRGBColorSpace; if (/^(branch|bark|fern|moss|dry)/.test(k)) t.flipY = false; TX[k as TexName] = t; })),
    ...hdrs.map((h) => rg.loadAsync(staticFile(`swiss/hdr/${HDRS[h]}.hdr`)).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; H[h] = t; })),
  ]).then(() => undefined);
  return ready;
};

/** hold rendering until the models are loaded (one delayRender per page) */
export const useAssets = (models: ModelName[], hdrs: HdrName[]) => {
  const [ok, setOk] = useState(false);
  const [h] = useState(() => {
    const hd = delayRender("cat assets", { timeoutInMilliseconds: 240000 });
    loadAll(models, hdrs).then(() => setOk(true)).catch((e) => { console.error(e); continueRender(hd); });
    return hd;
  });
  /** call once the scene has drawn its first frame with the assets */
  const done = () => continueRender(h);
  return { ok, done };
};
export const hdr = (h: HdrName) => H[h]!;
/** the model itself (not a copy), for rooms placed once at their own scale */
export const raw = (m: ModelName) => G[m]!;

const box = new THREE.Box3(), sz = new THREE.Vector3(), ctr = new THREE.Vector3();
export type Fit = { h?: number; l?: number; w?: number; d?: number; s?: number; drop?: RegExp; keep?: RegExp };
/** a placed copy of model m: fit = target height h / longest side l / width x w / depth z d (metres) or raw scale s;
 *  centred on x/z at (x, z), its lowest point on y; rotated ry about y (radians) */
export const inst = (m: ModelName, fit: Fit, x = 0, y = 0, z = 0, ry = 0, parent?: THREE.Object3D) => {
  const src = G[m];
  if (!src) throw new Error("model not loaded: " + m);
  let skinned = false; src.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) skinned = true; });
  const c = skinned ? (skClone(src) as THREE.Group) : src.clone(true);
  if (fit.drop || fit.keep) { // remove stray / unwanted parts before measuring (keep: only meshes whose name or an ancestor's matches)
    const kill: THREE.Object3D[] = [];
    c.traverse((o) => { if (fit.drop && fit.drop.test(o.name)) kill.push(o);
      else if (fit.keep && (o as THREE.Mesh).isMesh) { let a: THREE.Object3D | null = o, ok = false; while (a) { if (fit.keep.test(a.name)) { ok = true; break; } a = a.parent; } if (!ok) kill.push(o); } });
    kill.forEach((o) => o.removeFromParent());
  }
  const wrap = new THREE.Group(), inner = new THREE.Group();
  inner.add(c); wrap.add(inner);
  c.updateMatrixWorld(true);
  box.setFromObject(c); box.getSize(sz); box.getCenter(ctr);
  const k = fit.s ?? (fit.h ? fit.h / sz.y : fit.l ? fit.l / Math.max(sz.x, sz.y, sz.z) : fit.w ? fit.w / sz.x : fit.d ? fit.d / sz.z : 1);
  inner.scale.setScalar(k);
  inner.position.set(-ctr.x * k, -box.min.y * k, -ctr.z * k);
  wrap.position.set(x, y, z); wrap.rotation.y = ry;
  if (parent) parent.add(wrap);
  return wrap;
};
/** bounding size of a placed copy (metres) */
export const sizeOf = (o: THREE.Object3D) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); };
