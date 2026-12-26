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
import { wf, shotById, shotAt, TOTAL, layersAt, dofAt, W, FPS, whipAt, SCENE_END, SCENE_START, ZAPS, STRIKE_WORDS } from "./story";
import { useAssets } from "./assets";

export const LIGHT_FRAMES = TOTAL;
export const LIGHT_TEST_FRAMES = SCENE_END - SCENE_START;
/** the scene under construction alone (frames SCENE_START..SCENE_END of the short) */

type PostToggles = { ao: boolean; lens: boolean; bloom: boolean; grade: boolean; captions: boolean; audio: boolean };
(globalThis as any).__BG = (getInputProps() as any).bg;
(globalThis as any).__LO = (getInputProps() as any).lo; (globalThis as any).__ROT = (getInputProps() as any).rot;
(globalThis as any).__ACT = (getInputProps() as any).act; (globalThis as any).__NOJF = (getInputProps() as any).nojf; (globalThis as any).__NOCAST = (getInputProps() as any).nocast; (globalThis as any).__NORIG = (getInputProps() as any).norig; (globalThis as any).__CKHIDE = (getInputProps() as any).ckhide;
const toggles = (): PostToggles => ({ ao: true, lens: true, bloom: true, grade: true, captions: true, audio: false, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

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
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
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

/** the strike's white flash over the picture (2 frames of near-white, then a quick fall) */
const Flash: React.FC = () => {
  const f = useCurrentFrame(); let k = 0;
  for (const [z, , n] of ZAPS) { const q = f - z; const v = z === 0 ? (q === 0 ? 0.0 : q === 3 ? 0.25 : 0) : q === 0 ? 0.55 : q === 1 ? 0.2 : q === 3 ? 0.3 : q === 4 ? 0.1 : 0; k = Math.max(k, v); }
  return k ? <AbsoluteFill style={{ background: `rgba(232,238,255,${k})` }} /> : null;
};
/** "STRIKE 3": slams in on the words "Strike three", with a tally of bolts */
const Strike: React.FC = () => {
  const f = useCurrentFrame(); let cur: [number, number] | null = null;
  for (const s of STRIKE_WORDS) if (f >= s[0] - 2 && f < s[0] + 54) cur = s;
  if (!cur) return null;
  const q = f - (cur[0] - 2), sc = q < 4 ? [1.9, 1.3, 0.94, 1.03][q] : 1, n = cur[1];
  return <div style={{ position: "absolute", top: 150, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
    <div style={{ transform: `scale(${sc}) rotate(-3deg)`, background: "#14110f", border: "7px solid #ffd84a", borderRadius: 20, padding: "12px 36px 16px", fontFamily: "'Inter', 'Arial Black', sans-serif", fontWeight: 900, textAlign: "center", boxShadow: "0 10px 30px rgba(0,0,0,0.55)" }}>
      <div style={{ fontSize: 96, lineHeight: "100px", color: "#ffd84a", letterSpacing: 2 }}>STRIKE {n}</div>
      <div style={{ fontSize: 46, letterSpacing: 6, marginTop: 2 }}>{Array.from({ length: 7 }, (_, i) => <span key={i} style={{ color: i < n ? "#ffd84a" : "#4a4438" }}>{"\u26A1"}</span>)}</div>
    </div></div>;
};
/** the world record card */
const Record: React.FC = () => {
  const f = useCurrentFrame(), a = wf(177) + 6, b = wf(183); if (f < a || f >= b) return null;
  const q = f - a, s = q < 5 ? [2.0, 1.4, 1.0, 0.96, 1.0][q] : 1 + 0.0015 * (q - 5);
  return <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center" }}>
    <div style={{ marginTop: 110, width: 720, transform: `scale(${s}) rotate(-2deg)`, background: "linear-gradient(180deg, #f6eed6, #e6d8b0)", border: "12px double #b8902a", borderRadius: 10, padding: "30px 40px",
      boxShadow: "0 30px 60px rgba(0,0,0,0.55)", fontFamily: "Georgia, serif", color: "#2a2216", textAlign: "center" }}>
      <div style={{ fontSize: 50, letterSpacing: 6, color: "#8a6a1a" }}>OFFICIAL</div>
      <div style={{ fontSize: 96, fontWeight: 900, lineHeight: "100px", fontFamily: "'Arial Black', Impact, sans-serif" }}>WORLD RECORD</div>
      <div style={{ fontSize: 42, marginTop: 12 }}>Most lightning strikes survived</div>
      <div style={{ fontSize: 120, fontWeight: 900, color: "#b8902a", lineHeight: "130px" }}>{"7 \u26A1"}</div>
    </div></AbsoluteFill>;
};

export const LightShort: React.FC = () => {
  const f = useCurrentFrame();
  const on = toggles();
  const whip = whipAt(f), blur = Math.round(whip * 38);
  return (
    <AbsoluteFill style={{ background: "#14161f" }}>
      <svg width="0" height="0" style={{ position: "absolute" }}><filter id="whipblur" x="-5%" y="0%" width="110%" height="100%"><feGaussianBlur stdDeviation={`${blur} 0`} /></filter></svg>
      <AbsoluteFill style={blur > 0 ? { filter: "url(#whipblur)" } : {}}>
        {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} alpha={l.alpha} />)}
      </AbsoluteFill>
      <Flash />
      <Strike />
      <Record />
      {on.captions && <Caption />}
      {on.audio && <Audio src={staticFile("light/mix.wav")} />}
    </AbsoluteFill>
  );
};

