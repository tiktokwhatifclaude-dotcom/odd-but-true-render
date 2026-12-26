// "The lawn chair pilot": flat cartoon cast in Sketchfab-dressed PBR sets. Post chain: N8AO ambient
// occlusion -> lens blur (soft backgrounds on close-ups) -> bloom -> AgX tone map -> grade. Captions word by word.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer, N8AO } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, NEED_MODELS, NEED_HDRS } from "./world";
import { LensBlur, SanitizeEffect } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { wf, SNAG, larryInChair, shotById, TOTAL, layersAt, dofAt, W, FPS, whipAt, SCENE_END, SCENE_START } from "./story";
import { useAssets } from "./assets";

export const LAWN_FRAMES = TOTAL;
export const LAWN_TEST_FRAMES = SCENE_END - SCENE_START;
/** the scene under construction alone (frames SCENE_START..SCENE_END of the short) */
export const LawnSceneTest: React.FC = () => <Sequence from={-SCENE_START}><LawnShort /></Sequence>;
type PostToggles = { ao: boolean; lens: boolean; bloom: boolean; grade: boolean; captions: boolean; audio: boolean };
(globalThis as any).__BG = (getInputProps() as any).bg;
(globalThis as any).__LO = (getInputProps() as any).lo;
(globalThis as any).__ACT = (getInputProps() as any).act; (globalThis as any).__NOJF = (getInputProps() as any).nojf; (globalThis as any).__NOCAST = (getInputProps() as any).nocast; (globalThis as any).__NORIG = (getInputProps() as any).norig; (globalThis as any).__CKHIDE = (getInputProps() as any).ckhide;
const toggles = (): PostToggles => ({ ao: true, lens: true, bloom: false, grade: true, captions: true, audio: true, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.65, luminanceThreshold: 0.95, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 6, radius: 0.65 });
  if ((getInputProps() as any).nomipfix) return b;
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const Inner: React.FC<{ id: number; ready: () => void }> = ({ id, ready }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl, invalidate, advance } = useThree();
  useEffect(() => { advance(performance.now()); requestAnimationFrame(() => ready()); }, []);
  const world = useMemo(() => new World(), []);
  const on = useMemo(toggles, []);
  useMemo(() => { gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.NoToneMapping; }, [gl]);
  const fx = useMemo(() => ({
    clean0: new SanitizeEffect(64),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.AGX }),
    grade: new GradeEffect(GRADES.warm, GRADE_STRENGTH.warm),
  }), []);
  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      {on.ao ? <N8AO aoRadius={0.9} distanceFalloff={0.6} intensity={2.2} quality="high" halfRes={false} color="#1a1210" /> : <></>}
      <primitive object={fx.clean0} dispose={null} />
      {on.lens ? <primitive object={fx.lens.pre} dispose={null} /> : <></>}
      {on.lens ? <primitive object={fx.lens.main} dispose={null} /> : <></>}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : <></>}
      <primitive object={fx.tone} dispose={null} />
      {on.grade ? <primitive object={fx.grade} dispose={null} /> : <></>}
    </EffectComposer>
  ), [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  const target = world.update(id, f, cam, scene);
  const d = dofAt(f, id);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd) - (!d.focus && larryInChair(id) ? 0.4 : 0)); // Larry's card sits 0.4 m in front of the chair
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, shotById(id).light);
  return (<><primitive object={world.root} dispose={null} />{post}</>);
};

const Loaded: React.FC<{ id: number }> = ({ id }) => {
  const a = useAssets(NEED_MODELS, NEED_HDRS);
  return a.ok ? <Inner id={id} ready={a.done} /> : null;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; alpha: number }> = ({ id, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows="soft" gl={{ antialias: false, stencil: false, alpha: false, toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.05, far: 4000 }}>
      <Loaded id={id} />
    </ThreeCanvas>
  </AbsoluteFill>
);

/** the word on screen at frame f: each word holds until the next starts (or 0.6 s past its end in a pause) */
const wordAt = (f: number) => {
  const t = f / FPS;
  for (let i = W.length - 1; i >= 0; i--) if (t >= W[i].s - 0.03) return t < Math.max(W[i].e + 0.25, i + 1 < W.length ? Math.min(W[i + 1].s - 0.03, W[i].e + 0.6) : W[i].e + 0.6) ? i : -1;
  return -1;
};
const capText = (w: string) => w.replace(/^"|"$/g, "").replace(/[—]/g, "").replace(/…/g, "");
export const Caption: React.FC = () => {
  const f = useCurrentFrame(), i = wordAt(f);
  if (i < 0) return null;
  const age = f - Math.round(W[i].s * FPS), pop = age < 3 ? [0.86, 0.95, 1.0][Math.max(0, age)] : 1;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center" }}>
      <div style={{ position: "absolute", top: "70.5%", transform: `translateY(-50%) scale(${pop})`, fontFamily: "'Inter', 'Inter Display', sans-serif", fontWeight: 800,
        fontSize: 74, color: "#ffffff", letterSpacing: -0.5, WebkitTextStroke: "7px #111111", paintOrder: "stroke fill",
        textShadow: "0 4px 10px rgba(0,0,0,0.45)", whiteSpace: "nowrap" }}>{capText(W[i].w)}</div>
    </AbsoluteFill>
  );
};

/** "Freezing": an icy frost border creeps in from the edges, snow streams past, the picture goes cold blue */
const FROST_A = wf(90) - 2, FROST_B = wf(92);
let frostCanvas: string | null = null;
const frostImg = () => {
  if (frostCanvas) return frostCanvas;
  const c = document.createElement("canvas"); c.width = 540; c.height = 960; const g = c.getContext("2d")!;
  const rnd = (i: number, s: number) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
  // milky frost hugging the edges
  const edge = (x0: number, y0: number, x1: number, y1: number) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, "rgba(235,246,255,0.95)"); gr.addColorStop(0.5, "rgba(200,228,250,0.35)"); gr.addColorStop(1, "rgba(200,228,250,0)"); g.fillStyle = gr; g.fillRect(0, 0, 540, 960); };
  edge(0, 0, 110, 0); edge(540, 0, 430, 0); edge(0, 0, 0, 150); edge(0, 960, 0, 790);
  // ice crystals: branching feathers growing in from the border
  g.lineCap = "round";
  const branch = (x: number, y: number, a: number, len: number, w: number, d: number, k: number) => {
    if (d > 4 || len < 4) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    g.strokeStyle = `rgba(255,255,255,${0.55 + 0.1 * (4 - d)})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    for (let j = 1; j <= 3; j++) { const t = j / 4, bx = x + (x2 - x) * t, by = y + (y2 - y) * t;
      branch(bx, by, a + 1.05, len * 0.42, w * 0.6, d + 1, k * 7 + j); branch(bx, by, a - 1.05, len * 0.42, w * 0.6, d + 1, k * 11 + j); }
    branch(x2, y2, a + (rnd(k, 3) - 0.5) * 0.6, len * 0.7, w * 0.8, d + 1, k * 13 + 5);
  };
  for (let i = 0; i < 26; i++) { const side = i % 4, u = rnd(i, 1);
    const [x, y, a] = side === 0 ? [0, u * 960, 0] : side === 1 ? [540, u * 960, Math.PI] : side === 2 ? [u * 540, 0, Math.PI / 2] : [u * 540, 960, -Math.PI / 2];
    branch(x, y, a + (rnd(i, 2) - 0.5) * 0.8, 40 + 70 * rnd(i, 4), 3.2, 0, i + 1); }
  frostCanvas = c.toDataURL(); return frostCanvas;
};
const Frost: React.FC = () => {
  const f = useCurrentFrame(); if (f < FROST_A || f >= FROST_B + 4) return null;
  const k = Math.min(1, (f - FROST_A) / 12) * (f >= FROST_B ? 1 - (f - FROST_B) / 4 : 1);
  const flakes = Array.from({ length: 70 }, (_, i) => { const r = (s: number) => { const v = Math.sin(i * 91.7 + s * 47.3) * 43758.5453; return v - Math.floor(v); };
    const sp = 18 + 30 * r(1), x = ((r(2) * 1300 - (f - FROST_A) * sp * 0.5) % 1200 + 1200) % 1200 - 60, y = ((r(3) * 2100 + (f - FROST_A) * sp) % 2000) - 40, s = 4 + 9 * r(4);
    return <div key={i} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: s, background: "rgba(255,255,255,0.9)", filter: `blur(${r(5) < 0.3 ? 2 : 0}px)` }} />; });
  return (
    <AbsoluteFill style={{ opacity: k, pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: "rgba(120,170,230,0.12)", mixBlendMode: "multiply" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(255,255,255,0) 62%, rgba(225,242,255,0.45) 100%)" }} />
      {/* the screen freezing a bit: frost feathers creeping in from the four corners only */}
      <img src={frostImg()} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.85 * Math.min(1, (f - FROST_A) / 30),
        WebkitMaskImage: "radial-gradient(circle at 0% 0%, #000 0, transparent 34%), radial-gradient(circle at 100% 0%, #000 0, transparent 34%), radial-gradient(circle at 0% 100%, #000 0, transparent 30%), radial-gradient(circle at 100% 100%, #000 0, transparent 30%)",
        maskImage: "radial-gradient(circle at 0% 0%, #000 0, transparent 34%), radial-gradient(circle at 100% 0%, #000 0, transparent 34%), radial-gradient(circle at 0% 100%, #000 0, transparent 30%), radial-gradient(circle at 100% 100%, #000 0, transparent 30%)" }} />
      
    </AbsoluteFill>
  );
};
/** the power-line hit: two white-blue flash frames over the picture */
const Zap: React.FC = () => {
  const f = useCurrentFrame(), q = f - SNAG;
  const k = q === 0 ? 0.75 : q === 1 ? 0.35 : q === 4 ? 0.5 : q === 9 ? 0.25 : 0;
  return k ? <AbsoluteFill style={{ background: `rgba(225,240,255,${k})` }} /> : null;
};
/** the balloon counter while they inflate (shot 10): 1 -> 42 */
const Counter: React.FC = () => {
  const f = useCurrentFrame(), a = wf(37), b = wf(40) - 4;
  if (f < a || f >= wf(40)) return null;
  const n = Math.max(1, Math.min(42, Math.round(42 * Math.max(0, Math.min(1, (f - a) / (b - a)))))), pop = f >= b && f < b + 4 ? 1.18 : 1;
  return (
    <div style={{ position: "absolute", top: 150, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ background: "#14110f", border: "6px solid #f2ead6", borderRadius: 18, padding: "14px 34px", transform: `scale(${pop})`,
        fontFamily: "'Courier New', monospace", fontWeight: 900, color: "#f2ead6", textAlign: "center", boxShadow: "0 8px 24px rgba(0,0,0,0.5)" }}>
        <div style={{ fontSize: 34, letterSpacing: 4 }}>WEATHER BALLOONS</div>
        <div style={{ fontSize: 120, lineHeight: "120px", color: n >= 42 ? "#ff6a4a" : "#ffd27a" }}>{n}</div>
      </div>
    </div>
  );
};

export const LawnShort: React.FC = () => {
  const f = useCurrentFrame();
  const on = toggles();
  const whip = whipAt(f), blur = Math.round(whip * 38);
  return (
    <AbsoluteFill style={{ background: "#14161f" }}>
      <svg width="0" height="0" style={{ position: "absolute" }}><filter id="whipblur" x="-5%" y="0%" width="110%" height="100%"><feGaussianBlur stdDeviation={`${blur} 0`} /></filter></svg>
      <AbsoluteFill style={blur > 0 ? { filter: "url(#whipblur)" } : {}}>
        {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} alpha={l.alpha} />)}
      </AbsoluteFill>
      <Counter />
      <Zap />
      <Frost />
      {on.captions && <Caption />}
      {on.audio && <Audio src={staticFile("lawn/mix.wav")} />}
    </AbsoluteFill>
  );
};

