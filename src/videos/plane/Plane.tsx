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

export const PLANE_FRAMES = TOTAL;
export const PLANE_TEST_FRAMES = SCENE_END - SCENE_START;
/** the scene under construction alone (frames SCENE_START..SCENE_END of the short) */
export const PlaneSceneTest: React.FC = () => <Sequence from={-SCENE_START}><PlaneShort /></Sequence>;
type PostToggles = { ao: boolean; lens: boolean; bloom: boolean; grade: boolean; captions: boolean; audio: boolean };
(globalThis as any).__BG = (getInputProps() as any).bg;
(globalThis as any).__LO = (getInputProps() as any).lo; (globalThis as any).__ROT = (getInputProps() as any).rot;
(globalThis as any).__ACT = (getInputProps() as any).act; (globalThis as any).__NOJF = (getInputProps() as any).nojf; (globalThis as any).__NOCAST = (getInputProps() as any).nocast; (globalThis as any).__NORIG = (getInputProps() as any).norig; (globalThis as any).__CKHIDE = (getInputProps() as any).ckhide;
const toggles = (): PostToggles => ({ ao: true, lens: true, bloom: false, grade: true, captions: true, audio: false, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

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

/** a hard-hitting stamp / counter box that slams in at frame a */
const Slam: React.FC<{ a: number; b: number; top?: number; children: React.ReactNode; rot?: number }> = ({ a, b, top = 170, children, rot = -4 }) => {
  const f = useCurrentFrame(); if (f < a || f >= b) return null;
  const q = f - a, s = q < 4 ? [1.9, 1.35, 0.92, 1.03][q] : 1;
  return <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
    <div style={{ transform: `scale(${s}) rotate(${rot}deg)` }}>{children}</div></div>;
};
const box = (c: string): React.CSSProperties => ({ background: "#14110f", border: `7px solid ${c}`, borderRadius: 20, padding: "16px 40px", fontFamily: "'Inter', 'Arial Black', sans-serif", fontWeight: 900, color: c, textAlign: "center", boxShadow: "0 10px 30px rgba(0,0,0,0.55)" });
/** the counter that climbs to its number (kilos, tons) */
const Count: React.FC<{ a: number; b: number; to: number; unit: string; label: string; dur?: number }> = ({ a, b, to, unit, label, dur = 18 }) => {
  const f = useCurrentFrame(); if (f < a || f >= b) return null;
  const n = Math.round(to * Math.min(1, (f - a) / dur) ** 0.6), pop = f >= a + dur && f < a + dur + 4 ? 1.15 : 1;
  return <div style={{ position: "absolute", top: 170, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
    <div style={{ ...box("#f2ead6"), transform: `scale(${pop})` }}>
      <div style={{ fontSize: 40, letterSpacing: 4 }}>{label}</div>
      <div style={{ fontSize: 150, lineHeight: "150px", color: "#ffd27a" }}>{n}<span style={{ fontSize: 80 }}> {unit}</span></div>
    </div></div>;
};
/** old newspaper front pages (bicycles, carts, the coffin): slam onto a dark desk, slow push; optional zoom on a line */
const PAGES: Record<number, { h: string; sub: string; date: string; zoom?: number }> = {
  12: { h: "MAN EATS 18 BICYCLES", sub: "Chain, spokes, saddle: \u201ceverything but the tyres\u201d", date: "No. 4,218" },
  13: { h: "15 SHOPPING CARTS DEVOURED", sub: "Supermarket staff watch in disbelief", date: "No. 4,903" },
  16: { h: "HE ATE A COFFIN", sub: "HANDLES INCLUDED", date: "No. 5,377", zoom: 65 },
};
const Paper: React.FC = () => {
  const f = useCurrentFrame(), s = shotAt(f), pg = PAGES[s.id]; if (!pg) return null;
  const q = f - s.a, slam = q < 5 ? [2.2, 1.6, 1.12, 0.96, 1.02][q] : 1 + 0.0015 * (q - 5);
  const z = pg.zoom !== undefined ? Math.min(1, Math.max(0, (f - wf(pg.zoom) + 2) / 8)) : 0, zs = 1 + 0.55 * (z * z * (3 - 2 * z));
  const rot = [-5, 4, -3][[12, 13, 16].indexOf(s.id)];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #4a3424 0%, #24170f 70%, #140c07 100%)", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 90, top: 330, width: 900, height: 1180, transform: `translate(0, ${-120 * (zs - 1)}px) scale(${slam * zs}) rotate(${rot}deg)`, transformOrigin: "50% 30%",
        background: "linear-gradient(170deg, #efe6cf 0%, #e3d6b4 60%, #d6c59c 100%)", boxShadow: "0 30px 60px rgba(0,0,0,0.6)", padding: "40px 46px", boxSizing: "border-box", fontFamily: "Georgia, 'Times New Roman', serif", color: "#1d1a16" }}>
        <div style={{ textAlign: "center", fontSize: 92, fontWeight: 900, letterSpacing: 1, borderBottom: "6px double #1d1a16", paddingBottom: 10 }}>THE DAILY CURIOUS</div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, padding: "8px 4px", borderBottom: "2px solid #1d1a16" }}><span>{pg.date}</span><span>EXTRA EDITION</span><span>PRICE 50 c.</span></div>
        <div style={{ fontSize: 112, fontWeight: 900, lineHeight: "112px", textAlign: "center", margin: "34px 0 18px", fontFamily: "'Arial Black', Impact, sans-serif", letterSpacing: -2 }}>{pg.h}</div>
        <div style={{ fontSize: pg.zoom !== undefined ? 70 : 44, fontStyle: pg.zoom !== undefined ? "normal" : "italic", fontWeight: pg.zoom !== undefined ? 900 : 400, textAlign: "center", marginBottom: 30,
          color: pg.zoom !== undefined ? "#8a1a14" : "#1d1a16", background: pg.zoom !== undefined && z > 0.5 ? "rgba(255,220,80,0.55)" : "transparent" }}>{pg.sub}</div>
        <div style={{ display: "flex", gap: 26 }}>
          {[0, 1, 2].map((c) => <div key={c} style={{ flex: 1 }}>{Array.from({ length: 16 }, (_, i) => <div key={i} style={{ height: 13, margin: "13px 0", background: "rgba(40,34,26,0.55)", width: `${70 + 30 * Math.abs(Math.sin(i * 7.3 + c * 3.1))}%` }} />)}</div>)}
        </div>
      </div>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)" }} />
    </AbsoluteFill>
  );
};
/** "Not the airplane food.": an airline meal tray slides in, a red X slams over it on "food" */
const Meal: React.FC = () => {
  const f = useCurrentFrame(), s = shotAt(f); if (s.id !== 2) return null;
  const q = f - s.a, sl = Math.min(1, q / 7), x = (1 - (1 - sl) ** 3) * 0, enter = 700 * (1 - sl) ** 3, hit = wf(9), xk = f >= hit ? (f - hit < 4 ? [1.8, 1.3, 0.95, 1.02][f - hit] : 1) : 0;
  const cell = (w: number, h: number, bg: string, extra: React.CSSProperties = {}) => <div style={{ width: w, height: h, borderRadius: 18, background: bg, boxShadow: "inset 0 -6px 0 rgba(0,0,0,0.12)", ...extra }} />;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #3a4a66 0%, #1c2436 70%, #0e1320 100%)", justifyContent: "center", alignItems: "center", overflow: "hidden" }}>
      <div style={{ transform: `translateX(${enter + x}px) rotate(-6deg) scale(${1 + 0.002 * q})`, width: 820, height: 600, borderRadius: 34, background: "#d9d4c8", boxShadow: "0 30px 60px rgba(0,0,0,0.55), inset 0 -10px 0 #bdb7a9",
        padding: 34, boxSizing: "border-box", display: "grid", gridTemplateColumns: "1.4fr 1fr", gridTemplateRows: "1fr 1fr", gap: 24 }}>
        <div style={{ gridRow: "1 / 3", borderRadius: 22, background: "#eeeae2", display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
          {cell(300, 200, "#c9853e", { position: "absolute", top: 70, left: 50, borderRadius: 60 })}
          {cell(180, 140, "#7aa04a", { position: "absolute", bottom: 60, right: 40, borderRadius: 70 })}
          {cell(160, 120, "#f1e7c8", { position: "absolute", bottom: 50, left: 50, borderRadius: 50 })}
        </div>
        <div style={{ borderRadius: 22, background: "#eeeae2", display: "flex", alignItems: "center", justifyContent: "center" }}>{cell(150, 150, "#e8c8d0", { borderRadius: 75 })}</div>
        <div style={{ borderRadius: 22, background: "#eeeae2", display: "flex", alignItems: "center", justifyContent: "space-evenly" }}>
          {cell(36, 160, "#a8adb4", { borderRadius: 18 })}{cell(36, 160, "#a8adb4", { borderRadius: 18 })}{cell(110, 140, "#cfe6f2", { borderRadius: 14 })}</div>
      </div>
      {xk > 0 && <div style={{ position: "absolute", transform: `scale(${xk})`, fontFamily: "'Arial Black', Impact, sans-serif", fontSize: 640, lineHeight: "640px", color: "#e3281e", WebkitTextStroke: "14px #5a0c08", textShadow: "0 16px 30px rgba(0,0,0,0.5)" }}>{"\u2715"}</div>}
    </AbsoluteFill>
  );
};
/** the show poster: MONSIEUR MANGETOUT */
const Poster: React.FC = () => {
  const f = useCurrentFrame(), a = wf(52) - 2, b = wf(54); if (f < a || f >= b) return null;
  const q = f - a, s = q < 5 ? [2.0, 1.4, 1.0, 0.95, 1.0][q] : 1 + 0.002 * (q - 5);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 760, height: 1060, transform: `scale(${s}) rotate(3deg)`, background: "linear-gradient(180deg, #c7362c 0%, #8f1f1a 100%)", border: "14px solid #f2e2b8", boxShadow: "0 30px 70px rgba(0,0,0,0.6)",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: "50px 30px", boxSizing: "border-box", fontFamily: "Georgia, serif", color: "#f6e7bf" }}>
        <div style={{ fontSize: 46, letterSpacing: 8 }}>CE SOIR !</div>
        <div style={{ textAlign: "center" }}><div style={{ fontSize: 120, fontWeight: 900, lineHeight: "118px", fontFamily: "'Arial Black', Impact, sans-serif" }}>MONSIEUR</div>
          <div style={{ fontSize: 112, fontWeight: 900, lineHeight: "118px", fontFamily: "'Arial Black', Impact, sans-serif", color: "#ffd86a" }}>MANGETOUT</div></div>
        <div style={{ width: 300, height: 300, borderRadius: 150, background: "#f6e7bf", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 200 }}>{"\u{1F37D}\uFE0F"}</div>
        <div style={{ fontSize: 44, letterSpacing: 3, textAlign: "center" }}>L'HOMME QUI MANGE TOUT</div>
      </div>
    </AbsoluteFill>
  );
};
/** "2 YEARS LATER": a title over the empty hangar */
const Later: React.FC = () => {
  const f = useCurrentFrame(), a = wf(106), b = wf(109); if (f < a || f >= b) return null;
  const k = Math.min(1, (f - a) / 5);
  return <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center" }}>
    <div style={{ marginTop: 300, opacity: k, transform: `translateY(${(1 - k) * 30}px)`, fontFamily: "'Inter', 'Arial Black', sans-serif", fontWeight: 900, fontSize: 110, color: "#ffffff", WebkitTextStroke: "8px #111", paintOrder: "stroke fill", letterSpacing: 2 }}>2 YEARS LATER</div>
  </AbsoluteFill>;
};

export const PlaneShort: React.FC = () => {
  const f = useCurrentFrame();
  const on = toggles();
  const whip = whipAt(f), blur = Math.round(whip * 38);
  return (
    <AbsoluteFill style={{ background: "#14161f" }}>
      <svg width="0" height="0" style={{ position: "absolute" }}><filter id="whipblur" x="-5%" y="0%" width="110%" height="100%"><feGaussianBlur stdDeviation={`${blur} 0`} /></filter></svg>
      <AbsoluteFill style={blur > 0 ? { filter: "url(#whipblur)" } : {}}>
        {shotAt(f).set === "paper" ? null : layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} alpha={l.alpha} />)}
      </AbsoluteFill>
      <Paper />
      <Meal />
      <Poster />
      <Slam a={wf(36)} b={wf(41)}><div style={{ ...box("#ff6a4a"), fontSize: 120, lineHeight: "130px" }}>2× THICKER</div></Slam>
      <Count a={wf(95)} b={wf(100)} to={900} unit="g" label="METAL PER DAY" />
      <Count a={wf(119)} b={wf(123)} to={9} unit="TONS" label="IN HIS LIFETIME" dur={14} />
      <Later />
      {on.captions && <Caption />}
      {on.audio && <Audio src={staticFile("plane/mix.wav")} />}
    </AbsoluteFill>
  );
};

