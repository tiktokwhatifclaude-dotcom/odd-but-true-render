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
import { wf, shotById, shotAt, TOTAL, layersAt, dofAt, W, FPS, whipAt, SCENE_END, SCENE_START } from "./story";
import { useAssets } from "./assets";

export const SUE_FRAMES = TOTAL;
export const SUE_TEST_FRAMES = SCENE_END - SCENE_START;
/** the scene under construction alone (frames SCENE_START..SCENE_END of the short) */

type PostToggles = { ao: boolean; lens: boolean; bloom: boolean; grade: boolean; captions: boolean; audio: boolean };
(globalThis as any).__BG = (getInputProps() as any).bg;
(globalThis as any).__LO = (getInputProps() as any).lo; (globalThis as any).__ROT = (getInputProps() as any).rot;
(globalThis as any).__ACT = (getInputProps() as any).act; (globalThis as any).__NOJF = (getInputProps() as any).nojf; (globalThis as any).__NOCAST = (getInputProps() as any).nocast; (globalThis as any).__NORIG = (getInputProps() as any).norig; (globalThis as any).__CKHIDE = (getInputProps() as any).ckhide;
const toggles = (): PostToggles => ({ ao: true, lens: true, bloom: false, grade: true, captions: false, audio: false, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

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

const card: React.CSSProperties = { background: "linear-gradient(180deg, #f3ead0, #e2d4ae)", boxShadow: "0 30px 60px rgba(0,0,0,0.55)", fontFamily: "Georgia, serif", color: "#2a2216", borderRadius: 8 };
const slam = (q: number) => (q < 5 ? [2.0, 1.4, 0.98, 0.96, 1.0][q] : 1 + 0.0015 * (q - 5));
/** a paper that slams in for a few seconds (vote count, pension form, his letter, the prize) */
const Paper: React.FC<{ a: number; b: number; top?: number; rot?: number; children: React.ReactNode; w?: number }> = ({ a, b, top = 230, rot = -2, children, w = 760 }) => {
  const f = useCurrentFrame(); if (f < a || f >= b) return null;
  return <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center" }}>
    <div style={{ marginTop: top, width: w, transform: `scale(${slam(f - a)}) rotate(${rot}deg)`, ...card, padding: "28px 38px" }}>{children}</div></AbsoluteFill>;
};

export const SueShort: React.FC = () => {
  const f = useCurrentFrame();
  const on = toggles();
  const whip = whipAt(f), blur = Math.round(whip * 38);
  return (
    <AbsoluteFill style={{ background: "#14161f" }}>
      <svg width="0" height="0" style={{ position: "absolute" }}><filter id="whipblur" x="-5%" y="0%" width="110%" height="100%"><feGaussianBlur stdDeviation={`${blur} 0`} /></filter></svg>
      <AbsoluteFill style={blur > 0 ? { filter: "url(#whipblur)" } : {}}>
        {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} alpha={l.alpha} />)}
      </AbsoluteFill>
      <Paper a={wf(18)} b={wf(23)} top={1430} w={600} rot={-2}>
        <div style={{ fontSize: 40, letterSpacing: 4, textAlign: "center", color: "#7a1a14" }}>SENTENCE</div>
        <div style={{ fontSize: 110, lineHeight: "116px", fontWeight: 900, textAlign: "center", fontFamily: "'Arial Black', Impact, sans-serif" }}>23 YEARS</div>
      </Paper>
      <Paper a={wf(53)} b={wf(58)} top={1430} w={680} rot={1}>
        <div style={{ fontSize: 30, letterSpacing: 3, textAlign: "center", color: "#5a4a30" }}>UNITED STATES DISTRICT COURT</div>
        <div style={{ fontSize: 64, fontWeight: 900, textAlign: "center", marginTop: 4 }}>BROCK v. BROCK</div>
        <div style={{ fontSize: 36, marginTop: 10, fontFamily: "Courier New, monospace" }}>Plaintiff: <span style={{ fontFamily: "'Brush Script MT', cursive", fontSize: 50, color: "#1a2a8a" }}>Robert Lee Brock</span></div>
        <div style={{ fontSize: 36, marginTop: 4, fontFamily: "Courier New, monospace", opacity: useCurrentFrame() >= wf(55) ? 1 : 0 }}>Defendant: <span style={{ fontFamily: "'Brush Script MT', cursive", fontSize: 50, color: "#1a2a8a" }}>Robert Lee Brock</span></div>
      </Paper>
      <Paper a={wf(60)} b={wf(63)} top={1430} w={680} rot={-2}>
        <div style={{ fontSize: 40, letterSpacing: 4, textAlign: "center", color: "#7a1a14" }}>DAMAGES</div>
        <div style={{ fontSize: 104, lineHeight: "112px", fontWeight: 900, textAlign: "center", color: "#1e6a2a", fontFamily: "'Arial Black', Impact, sans-serif" }}>$5,000,000</div>
      </Paper>
      <Paper a={wf(73)} b={wf(81)} top={1430} w={660} rot={2}>
        <div style={{ fontSize: 52, fontWeight: 900, textAlign: "center" }}>INVOICE</div>
        <div style={{ fontSize: 34, marginTop: 10, fontFamily: "Courier New, monospace" }}>Pay to: <b>me</b></div>
        <div style={{ fontSize: 34, marginTop: 4, fontFamily: "Courier New, monospace" }}>From: <b>also me</b></div>
        <div style={{ fontSize: 34, marginTop: 4, fontFamily: "Courier New, monospace" }}>Paid by: <b style={{ color: "#b5281e" }}>the State</b> (please)</div>
      </Paper>
      <Paper a={wf(85)} b={wf(90)} top={1430} w={640} rot={-1}>
        <div style={{ fontSize: 58, fontStyle: "italic", textAlign: "center", fontFamily: "Georgia, serif" }}>"an innovative approach"</div>
      </Paper>
      <Paper a={wf(90)} b={wf(96) + 6} top={1430} w={640} rot={2}>
        <div style={{ fontSize: 96, fontWeight: 900, textAlign: "center", color: "#b5281e", fontFamily: "'Arial Black', Impact, sans-serif", border: "8px solid #b5281e", borderRadius: 10, transform: "rotate(-6deg)" }}>DISMISSED</div>
        <div style={{ fontSize: 44, fontStyle: "italic", textAlign: "center", marginTop: 12, fontFamily: "Georgia, serif", opacity: useCurrentFrame() >= wf(94) ? 1 : 0 }}>"totally ludicrous"</div>
      </Paper>
      {on.captions && <Caption />}
      {on.audio && <Audio src={staticFile("sue/mix.wav")} />}
    </AbsoluteFill>
  );
};

