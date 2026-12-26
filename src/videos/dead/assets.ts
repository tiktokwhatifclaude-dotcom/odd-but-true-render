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

export const MODELS = { table: "table", typewriter: "typewriter", bench: "bench" } as const;
export type ModelName = keyof typeof MODELS;
export const HDRS = { office: "vintage_measuring_lab_2k", field: "noon_grass_2k", jail: "drachenfels_cellar_2k", hall: "dancing_hall_2k" } as const;
export type HdrName = keyof typeof HDRS;

const G: Partial<Record<ModelName, THREE.Group>> = {};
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
  const gl = new GLTFLoader(), rg = new RGBELoader(); const dr = new DRACOLoader(); dr.setDecoderPath(staticFile("dead/draco/")); gl.setDRACOLoader(dr);
  const T = (globalThis as any).__T3D as string | undefined;
  ready = Promise.all([
    ...(T ? [gl.loadAsync(staticFile(`dead/t3d/${T}.glb`)).then((g) => { g.scene.traverse((o) => { const me = o as THREE.Mesh; if (me.isMesh) { me.castShadow = true; me.receiveShadow = true; me.frustumCulled = false; } }); T3D = { scene: g.scene, anims: g.animations }; })] : []),
    ...models.map((m) => gl.loadAsync(staticFile(`dead/m/${MODELS[m]}.glb`)).then((g) => {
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
    ...hdrs.map((h) => rg.loadAsync(staticFile(`dead/hdr/${HDRS[h]}.hdr`)).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; H[h] = t; })),
  ]).then(() => undefined);
  return ready;
};

/** hold rendering until the models are loaded (one delayRender per page) */
export const useAssets = (models: ModelName[], hdrs: HdrName[]) => {
  const [ok, setOk] = useState(false);
  const [h] = useState(() => {
    const hd = delayRender("dead assets", { timeoutInMilliseconds: 240000 });
    loadAll(models, hdrs).then(() => setOk(true)).catch((e) => { console.error(e); continueRender(hd); });
    return hd;
  });
  /** call once the scene has drawn its first frame with the assets */
  const done = () => continueRender(h);
  return { ok, done };
};
export const hdr = (h: HdrName) => H[h]!;
export let T3D: { scene: THREE.Group; anims: THREE.AnimationClip[] } | null = null;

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
