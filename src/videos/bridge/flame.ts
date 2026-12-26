// Real animated fire and smoke as GPU shaders on camera-facing quads (no drawn cartoon shapes):
//  - Flame: fbm noise scrolling upward, shaped into tongues that narrow and break up toward the top, coloured by
//    temperature (deep red edge -> orange -> yellow -> white-hot base), additive + HDR so the bloom makes it glow.
//    Plus embers: tiny sparks that rise, drift and fade.
//  - Smoke: soft grey fbm billows rising and spreading, fading with height and age.
import * as THREE from "three";

const NOISE = /* glsl */ `
  vec2 hash(vec2 p){ p = vec2(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3))); return -1.0 + 2.0*fract(sin(p)*43758.5453123); }
  float noise(vec2 p){ const float K1=0.366025404, K2=0.211324865; vec2 i=floor(p+(p.x+p.y)*K1); vec2 a=p-i+(i.x+i.y)*K2;
    vec2 o=(a.x>a.y)?vec2(1.0,0.0):vec2(0.0,1.0); vec2 b=a-o+K2; vec2 c=a-1.0+2.0*K2;
    vec3 h=max(0.5-vec3(dot(a,a),dot(b,b),dot(c,c)),0.0); vec3 n=h*h*h*h*vec3(dot(a,hash(i)),dot(b,hash(i+o)),dot(c,hash(i+1.0))); return dot(n,vec3(70.0)); }
  float fbm(vec2 p){ float f=0.0, a=0.5; for(int i=0;i<5;i++){ f+=a*noise(p); p*=2.03; a*=0.5; } return f; }
`;
const VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const FLAME_FRAG = /* glsl */ `
  uniform float uTime; uniform float uSeed; uniform float uBright; varying vec2 vUv;
  ${NOISE}
  void main(){
    vec2 uv = vUv; float y = uv.y, x = uv.x - 0.5;
    // turbulence: two scrolling fbm layers, the upper part licks sideways
    float n1 = fbm(vec2(uv.x*3.2 + uSeed, y*2.6 - uTime*2.4));
    float n2 = fbm(vec2(uv.x*6.0 - uSeed, y*5.0 - uTime*3.6));
    float wob = (n1*0.22 + n2*0.08) * (0.3 + y);
    float w = mix(0.27, 0.05, pow(y, 0.8)) * (0.75 + 0.25 * smoothstep(0.0, 0.25, y)); // narrow, rounded root, narrowing upward
    float body = 1.0 - smoothstep(w*0.55, w, abs(x + wob));
    float tongues = smoothstep(0.0, 0.9, 1.0 - y + n2*0.55 + n1*0.35);
    float base = smoothstep(0.0, 0.28, y + 0.12 * n1);               // the root melts into the hair, no hard edge
    float heat = clamp(body * tongues * base * (1.25 - y*0.6), 0.0, 1.0);
    if (heat < 0.02) discard;
    vec3 c = mix(vec3(0.55,0.05,0.01), vec3(1.0,0.35,0.04), smoothstep(0.05,0.35,heat));
    c = mix(c, vec3(1.0,0.78,0.25), smoothstep(0.35,0.7,heat));
    c = mix(c, vec3(1.0,0.97,0.85), smoothstep(0.72,0.98,heat));
    gl_FragColor = vec4(c * (1.2 + 2.6*heat) * uBright, heat);
  }`;
const SMOKE_FRAG = /* glsl */ `
  uniform float uTime; uniform float uSeed; uniform float uAlpha; uniform vec3 uCol; varying vec2 vUv;
  ${NOISE}
  void main(){
    vec2 uv = vUv; float y = uv.y, x = uv.x - 0.5;
    float n = fbm(vec2(uv.x*2.4 + uSeed, y*2.2 - uTime*0.55)) * 0.5 + 0.5;
    float n2 = fbm(vec2(uv.x*5.0 - uSeed*1.7, y*4.4 - uTime*0.9)) * 0.5 + 0.5;
    float w = mix(0.12, 0.48, y);                                   // the column spreads as it rises
    float col = 1.0 - smoothstep(w*0.35, w, abs(x + (n - 0.5)*0.35*y));
    float a = col * smoothstep(0.0, 0.12, y) * (1.0 - smoothstep(0.55, 1.0, y)) * smoothstep(0.35, 0.75, n*0.7 + n2*0.4);
    a *= uAlpha; if (a < 0.01) discard;
    gl_FragColor = vec4(uCol * (0.8 + 0.4*n2), a);
  }`;

export class Flame {
  mesh: THREE.Mesh; private mat: THREE.ShaderMaterial; private embers: THREE.Points; private emb: Float32Array;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uSeed: { value: 3.1 }, uBright: { value: 1 } }, vertexShader: VERT, fragmentShader: FLAME_FRAG,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), this.mat); this.mesh.renderOrder = 6; this.mesh.frustumCulled = false; parent.add(this.mesh);
    const n = 40; this.emb = new Float32Array(n * 3); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(this.emb, 3));
    this.embers = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(1.0, 0.55, 0.15).multiplyScalar(4), size: 0.012, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    this.embers.frustumCulled = false; parent.add(this.embers); this.hide();
  }
  hide() { this.mesh.visible = false; this.embers.visible = false; }
  /** at = the base of the flame (top of his head), w x h metres, facing the camera */
  show(at: THREE.Vector3, w: number, h: number, f: number, cam: THREE.Camera) {
    this.mesh.visible = true; this.embers.visible = true;
    this.mesh.position.copy(at); this.mesh.quaternion.copy(cam.quaternion); this.mesh.scale.set(w, h * (0.92 + 0.08 * Math.sin(f * 0.9)), 1);
    this.mat.uniforms.uTime.value = f / 30;
    const n = this.emb.length / 3;
    for (let i = 0; i < n; i++) { const life = 22 + (i % 7) * 3, q = ((f + i * 13) % life) / life, sx = Math.sin(i * 12.9898) * 0.5, sz = Math.cos(i * 78.233) * 0.5;
      this.emb[i * 3] = at.x + w * 0.35 * sx + 0.06 * Math.sin(f * 0.2 + i) * q; this.emb[i * 3 + 1] = at.y + h * (0.2 + 1.6 * q); this.emb[i * 3 + 2] = at.z + w * 0.35 * sz; }
    (this.embers.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
  }
}

export class Smoke {
  private items: { m: THREE.Mesh; mat: THREE.ShaderMaterial }[] = []; private parent: THREE.Object3D;
  constructor(parent: THREE.Object3D) { this.parent = parent; }
  /** one column per entry: base point, age (0..1 over its life), size (m), darkness (0 white steam .. 1 black) */
  set(list: { x: number; y: number; z: number; age: number; size: number; dark: number }[], f: number, cam: THREE.Camera) {
    while (this.items.length < list.length) {
      const mat = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uSeed: { value: this.items.length * 1.7 }, uAlpha: { value: 1 }, uCol: { value: new THREE.Color() } },
        vertexShader: VERT, fragmentShader: SMOKE_FRAG, transparent: true, depthWrite: false });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), mat); m.renderOrder = 4; m.frustumCulled = false; this.parent.add(m); this.items.push({ m, mat });
    }
    this.items.forEach((it, i) => { const s = list[i]; it.m.visible = !!s; if (!s) return;
      it.m.position.set(s.x, s.y, s.z); it.m.quaternion.copy(cam.quaternion); const k = 0.6 + 0.6 * s.age; it.m.scale.set(s.size * k, s.size * 1.8 * k, 1);
      it.mat.uniforms.uTime.value = f / 30; it.mat.uniforms.uAlpha.value = 0.75 * (1 - s.age) * Math.min(1, s.age * 8);
      const v = 0.82 - 0.6 * s.dark; it.mat.uniforms.uCol.value.setRGB(v, v, v * 1.03); });
  }
}
