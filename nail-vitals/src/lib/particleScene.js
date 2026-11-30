import * as THREE from 'three';
import { DORSAL, NAIL_TOP, TIP_AND_VENTRAL, samplePath, yAt } from './fingerGeometry.js';
import { glDpr } from './useNearViewport.js';

const NOISE = /* glsl */ `
  // Ashima 3D simplex noise
  vec4 permute(vec4 x){ return mod(((x*34.0)+1.0)*x, 289.0); }
  vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }
  float snoise(vec3 v){
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + 2.0 * C.xxx;
    vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;
    i = mod(i, 289.0);
    vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 1.0/7.0;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }
  vec3 snoise3(vec3 p){
    return vec3(snoise(p), snoise(p + vec3(31.4, -12.7, 7.3)), snoise(p + vec3(-9.1, 47.2, 19.9)));
  }
  vec3 curl(vec3 p){
    const float e = 0.1;
    vec3 dx = vec3(e, 0.0, 0.0), dy = vec3(0.0, e, 0.0), dz = vec3(0.0, 0.0, e);
    vec3 px0 = snoise3(p - dx), px1 = snoise3(p + dx);
    vec3 py0 = snoise3(p - dy), py1 = snoise3(p + dy);
    vec3 pz0 = snoise3(p - dz), pz1 = snoise3(p + dz);
    float x = py1.z - py0.z - pz1.y + pz0.y;
    float y = pz1.x - pz0.x - px1.z + px0.z;
    float z = px1.y - px0.y - py1.x + py0.x;
    return normalize(vec3(x, y, z) + 1e-5);
  }
`;

const VERT = /* glsl */ `
  attribute vec4 aRand;
  attribute float aKind;
  uniform float uTime;
  uniform float uPixel;
  uniform float uSize;
  uniform float uFocus;
  uniform vec4 uTrail[8]; // xyz world, w weight
  varying float vAlpha;
  varying float vKind;
  varying float vHeat;
  ${NOISE}
  void main(){
    vec4 world = modelMatrix * vec4(position, 1.0);
    // idle breathing drift
    world.xyz += (snoise3(world.xyz * 0.35 + uTime * 0.08) * 0.025);

    float infl = 0.0;
    vec3 push = vec3(0.0);
    for (int i = 0; i < 8; i++) {
      vec3 d = world.xyz - uTrail[i].xyz;
      float r = length(d);
      float f = smoothstep(1.6, 0.0, r) * uTrail[i].w;
      infl += f;
      push += normalize(d + 1e-4) * f;
    }
    infl = min(infl, 1.5);
    vec3 disp = vec3(0.0);
    if (infl > 0.002) {
      vec3 c = curl(world.xyz * 0.7 + vec3(0.0, uTime * 0.25, 0.0));
      disp = (push * 0.9 + c * 1.4 * (0.6 + aRand.x)) * infl * (0.55 + aRand.y * 0.9);
    }
    world.xyz += disp;
    vHeat = clamp(infl, 0.0, 1.0);

    vec4 mv = viewMatrix * world;
    gl_Position = projectionMatrix * mv;
    float depth = -mv.z;
    float blur = clamp(abs(depth - uFocus) / 4.0, 0.0, 1.0);
    float size = uSize * (0.6 + aRand.z * 0.8) * (aKind > 0.5 ? 1.25 : 1.0);
    gl_PointSize = size * uPixel * (1.0 + blur * 2.2) / depth;
    vAlpha = mix(0.9, 0.18, blur) * (aKind > 1.5 ? 1.0 : 0.75);
    vKind = aKind;
  }
`;

const FRAG = /* glsl */ `
  varying float vAlpha;
  varying float vKind;
  varying float vHeat;
  void main(){
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float a = smoothstep(0.5, 0.0, d);
    vec3 teal = vec3(0.37, 0.95, 0.87);
    vec3 white = vec3(0.92, 0.97, 0.96);
    vec3 amber = vec3(1.0, 0.71, 0.28);
    vec3 col = vKind > 1.5 ? white : (vKind > 0.5 ? mix(teal, white, 0.35) : teal);
    col = mix(col, amber, vHeat * 0.35);
    gl_FragColor = vec4(col * a * vAlpha, a * vAlpha);
  }
`;

function buildFinger(count) {
  const dorsal = samplePath(DORSAL, 64).concat(samplePath(NAIL_TOP, 64).slice(1));
  const ventral = samplePath({ start: [928, 396], segs: TIP_AND_VENTRAL.segs.slice(1) }, 64).reverse();
  const X0 = 40, X1 = 935;
  const profile = (x) => {
    let top = yAt(dorsal, Math.min(x, 905));
    let bot = yAt(ventral, Math.min(x, 928));
    if (x > 880) {
      // round off the fingertip
      const k = (x - 880) / (X1 - 880);
      const mid = (top + bot) / 2 + 12 * k;
      const half = ((bot - top) / 2) * Math.sqrt(Math.max(0, 1 - k * k));
      top = mid - half;
      bot = mid + half;
    }
    return [top, bot];
  };
  const pos = new Float32Array(count * 3);
  const rnd = new Float32Array(count * 4);
  const kind = new Float32Array(count);
  const S = 1 / 100;
  for (let i = 0; i < count; i++) {
    const r = Math.random();
    let x, th, k = 0;
    if (r < 0.66) {
      x = X0 + Math.random() * (X1 - X0);
      th = Math.random() * Math.PI * 2;
    } else if (r < 0.84) {
      // cross-section rings
      x = X0 + Math.round(Math.random() * 22) * ((X1 - X0) / 22);
      th = Math.random() * Math.PI * 2;
      k = 1;
    } else if (r < 0.94) {
      // longitudinal lines
      x = X0 + Math.random() * (X1 - X0);
      th = (Math.floor(Math.random() * 14) / 14) * Math.PI * 2;
      k = 1;
    } else {
      // nail plate (dorsal cap, distal third)
      x = 700 + Math.random() * 200;
      th = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      k = 2;
    }
    const [top, bot] = profile(x);
    const cy = (top + bot) / 2;
    const ry = (bot - top) / 2;
    const rz = ry * 0.86;
    const jitter = k ? 0.5 : 1.5;
    const y = cy + Math.sin(th) * ry + (Math.random() - 0.5) * jitter;
    const z = Math.cos(th) * rz + (Math.random() - 0.5) * jitter;
    pos[i * 3] = (x - 490) * S;
    pos[i * 3 + 1] = -(y - 330) * S;
    pos[i * 3 + 2] = z * S;
    rnd[i * 4] = Math.random();
    rnd[i * 4 + 1] = Math.random();
    rnd[i * 4 + 2] = Math.random();
    rnd[i * 4 + 3] = Math.random();
    kind[i] = k;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aRand', new THREE.BufferAttribute(rnd, 4));
  g.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
  return g;
}

export class ParticleScene {
  constructor({ container, count, interactive, animated }) {
    this.container = container;
    this.animated = animated;
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    const el = this.renderer.domElement;
    el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
    el.setAttribute('aria-hidden', 'true');
    container.appendChild(el);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    this.camera.position.set(0, 0.6, 15);
    this.camera.lookAt(0, 0, 0);

    this.trail = Array.from({ length: 8 }, () => new THREE.Vector4(999, 999, 999, 0));
    this.geo = buildFinger(count);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        uTime: { value: 0 },
        uPixel: { value: 1 },
        uSize: { value: 26 },
        uFocus: { value: 15 },
        uTrail: { value: this.trail },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.rotation.set(0.12, -0.45, 0.06);
    this.points.position.y = 0.5;
    this.scene.add(this.points);

    // Pedestal: glowing ring
    this.ringGeo = new THREE.RingGeometry(2.6, 4.6, 96, 1);
    this.ringMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);} ',
      fragmentShader: `
        varying vec2 vUv; uniform float uTime;
        void main(){
          float r = length(vUv - 0.5) * 2.0;           // 0 centre -> 1 edge
          float ring = exp(-pow((r - 0.78) * 22.0, 2.0)); // thin bright band
          float glow = exp(-pow((r - 0.78) * 5.0, 2.0)) * 0.35;
          float tick = step(0.92, fract(atan(vUv.y - 0.5, vUv.x - 0.5) * 30.0 / 6.2831 + uTime * 0.02)) * exp(-pow((r - 0.9) * 30.0, 2.0)) * 0.6;
          vec3 col = vec3(0.37, 0.95, 0.87);
          float a = ring + glow + tick;
          gl_FragColor = vec4(col * a, a);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.ring = new THREE.Mesh(this.ringGeo, this.ringMat);
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = -2.4;
    this.scene.add(this.ring);

    this.ray = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    this.mouse = null;
    this.lastPush = 0;
    this.t = 0;
    this.interactive = interactive;

    this.resize();
  }

  resize() {
    const r = this.container.getBoundingClientRect();
    const dpr = glDpr();
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(r.width, r.height, false);
    this.camera.aspect = r.width / Math.max(1, r.height);
    // fit the finger's width on narrow screens
    this.camera.position.z = this.camera.aspect < 1 ? 15 / Math.max(0.55, this.camera.aspect) : 15;
    this.camera.updateProjectionMatrix();
    this.mat.uniforms.uPixel.value = dpr * Math.max(0.7, r.height / 900) * 1.5; // ~2-3 css px at the focus plane
    this.mat.uniforms.uFocus.value = this.camera.position.z;
    if (!this.animated) this.render();
  }

  pointer(nx, ny) {
    if (!this.interactive) return;
    this.ray.setFromCamera({ x: nx, y: ny }, this.camera);
    const hit = new THREE.Vector3();
    if (this.ray.ray.intersectPlane(this.plane, hit)) this.mouse = hit;
  }

  leave() {
    this.mouse = null;
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  tick(dt) {
    dt = Math.min(dt, 1 / 30);
    this.t += dt;
    this.mat.uniforms.uTime.value = this.t;
    this.ringMat.uniforms.uTime.value = this.t;
    this.points.rotation.y = -0.45 + Math.sin(this.t * 0.25) * 0.18;

    // Trail of recent cursor samples; weights ease out = spring back
    if (this.mouse && this.t - this.lastPush > 0.045) {
      this.lastPush = this.t;
      this.trail.pop();
      this.trail.unshift(new THREE.Vector4(this.mouse.x, this.mouse.y, this.mouse.z, 0));
      this.mat.uniforms.uTrail.value = this.trail;
    }
    for (let i = 0; i < this.trail.length; i++) {
      const p = this.trail[i];
      const target = this.mouse && i < 6 ? 1 - i / 7 : 0;
      p.w += (target - p.w) * (1 - Math.exp(-dt * (target > p.w ? 14 : 3.2)));
    }
    this.render();
  }

  dispose() {
    this.geo.dispose();
    this.mat.dispose();
    this.ringGeo.dispose();
    this.ringMat.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.renderer.domElement.remove();
  }
}
