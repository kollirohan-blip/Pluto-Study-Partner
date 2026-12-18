import * as THREE from 'three';

/**
 * Viscous reveal field.
 *
 * Sim texture (half-res, ping-pong, half-float):
 *   R,G = velocity (uv/s, aspect-corrected)   B = density (reveal mass)
 *
 * Each step: semi-Lagrangian self-advection -> viscosity (neighbour blend) ->
 * density diffusion -> frame-rate independent decay -> capsule splat along the
 * cursor segment, with injected mass scaled by cursor speed.
 *
 * The display pass thresholds density like a metaball field (with noise on the
 * iso-level for a liquid edge), refracts the diagnostic texture by the density
 * gradient + velocity, and adds a chromatic rim at the meniscus.
 */

const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const SIM_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uPrev;
  uniform vec2 uTexel;
  uniform float uAspect;
  uniform float uDt;
  uniform vec2 uA;        // segment start (uv)
  uniform vec2 uB;        // segment end (uv)
  uniform vec2 uMouseVel; // uv/s, aspect-corrected x
  uniform float uRadius;
  uniform float uActive;  // 0 when the pointer is out

  float segDist(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
    return length(pa - ba * h);
  }

  void main() {
    float f = uDt * 60.0; // frame-rate normalisation (1.0 at 60fps)
    vec4 c = texture2D(uPrev, vUv);
    vec2 vel = c.xy;

    // Self-advection: pull state from upstream (back-trace along velocity)
    vec2 back = vUv - vec2(vel.x / uAspect, vel.y) * uDt * 0.9;
    vec4 adv = texture2D(uPrev, back);

    // Neighbourhood for viscosity + diffusion
    vec4 l = texture2D(uPrev, back - vec2(uTexel.x, 0.0));
    vec4 r = texture2D(uPrev, back + vec2(uTexel.x, 0.0));
    vec4 d = texture2D(uPrev, back - vec2(0.0, uTexel.y));
    vec4 u = texture2D(uPrev, back + vec2(0.0, uTexel.y));
    vec4 avg = (l + r + d + u) * 0.25;

    vec2 v = mix(adv.xy, avg.xy, clamp(0.35 * f, 0.0, 1.0));   // viscosity
    float m = mix(adv.z, avg.z, clamp(0.12 * f, 0.0, 1.0));    // slow spread -> blobs merge

    // Decay (velocity drains faster than mass: syrupy settle, then fade)
    v *= pow(0.95, f);
    m *= pow(0.984, f);

    // Splat along the cursor path since last frame
    vec2 p  = vec2(vUv.x * uAspect, vUv.y);
    vec2 a  = vec2(uA.x * uAspect, uA.y);
    vec2 b  = vec2(uB.x * uAspect, uB.y);
    float dist = segDist(p, a, b);
    float fall = exp(-(dist * dist) / (uRadius * uRadius)) * uActive;

    float speed = length(uMouseVel);
    float inject = clamp(speed * 0.55, 0.0, 1.0);          // velocity-based mass
    m += fall * inject * 0.32 * f;
    v += fall * uMouseVel * 0.16 * f;

    m = clamp(m, 0.0, 1.4);
    v = clamp(v, vec2(-3.0), vec2(3.0));
    gl_FragColor = vec4(v, m, 1.0);
  }
`;

const DISPLAY_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uSim;
  uniform sampler2D uScene;
  uniform vec2 uSimTexel;
  uniform float uTime;
  uniform float uAspect;

  // Ashima 2D simplex noise
  vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod(i, 289.0);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m; m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  float field(vec2 uv) { return texture2D(uSim, uv).z; }

  void main() {
    vec4 s = texture2D(uSim, vUv);
    vec2 vel = s.xy;
    float m = s.z;

    // Density gradient (surface normal of the liquid)
    float mL = field(vUv - vec2(uSimTexel.x, 0.0));
    float mR = field(vUv + vec2(uSimTexel.x, 0.0));
    float mD = field(vUv - vec2(0.0, uSimTexel.y));
    float mU = field(vUv + vec2(0.0, uSimTexel.y));
    vec2 grad = vec2(mR - mL, mU - mD);

    // Liquid edge: noise wobbles the iso-level, stronger where it's moving
    vec2 nuv = vec2(vUv.x * uAspect, vUv.y) * 5.0;
    float n = snoise(nuv + vec2(uTime * 0.12, -uTime * 0.09)) * 0.5
            + snoise(nuv * 2.3 - vec2(uTime * 0.2)) * 0.25;
    float wob = n * (0.06 + 0.1 * clamp(length(vel), 0.0, 1.0));
    float f = m + wob * smoothstep(0.02, 0.4, m);

    const float ISO = 0.30;
    float mask = smoothstep(ISO, ISO + 0.07, f);

    // Refraction: lens by gradient, smear by velocity
    vec2 off = grad * 0.07 + vec2(vel.x / uAspect, vel.y) * -0.012;
    off *= 1.0 - 0.6 * smoothstep(ISO + 0.1, 0.9, f); // calmer in the interior

    vec3 col;
    col.r = texture2D(uScene, vUv + off * 1.25).r;
    col.g = texture2D(uScene, vUv + off).g;
    col.b = texture2D(uScene, vUv + off * 0.75).b;

    // Meniscus rim: thin bright band just inside the iso-line
    float rim = smoothstep(ISO - 0.01, ISO + 0.03, f) - smoothstep(ISO + 0.04, ISO + 0.14, f);
    vec3 rimCol = vec3(0.37, 0.95, 0.87);
    col += rimCol * rim * 0.55;

    // Outer glow on the black page: a faint teal bloom just outside the liquid
    float halo = smoothstep(ISO - 0.1, ISO, f) * (1.0 - mask);

    float alpha = max(mask, halo * 0.18);
    vec3 outCol = mix(vec3(0.34, 0.71, 0.78), col, mask);
    gl_FragColor = vec4(outCol * alpha, alpha); // premultiplied
  }
`;

export class FluidReveal {
  constructor({ container, sceneCanvas }) {
    this.container = container;
    this.sceneCanvas = sceneCanvas;
    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
      depth: false,
      stencil: false,
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    const el = this.renderer.domElement;
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
    container.appendChild(el);

    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.scene = new THREE.Scene();
    this.scene.add(this.quad);

    this.sceneTex = new THREE.CanvasTexture(sceneCanvas);
    this.sceneTex.colorSpace = THREE.NoColorSpace;
    this.sceneTex.minFilter = THREE.LinearFilter;
    this.sceneTex.generateMipmaps = false;

    this.simMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: SIM_FRAG,
      uniforms: {
        uPrev: { value: null },
        uTexel: { value: new THREE.Vector2() },
        uAspect: { value: 1 },
        uDt: { value: 1 / 60 },
        uA: { value: new THREE.Vector2(-1, -1) },
        uB: { value: new THREE.Vector2(-1, -1) },
        uMouseVel: { value: new THREE.Vector2() },
        uRadius: { value: 0.07 },
        uActive: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });

    this.displayMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: DISPLAY_FRAG,
      uniforms: {
        uSim: { value: null },
        uScene: { value: this.sceneTex },
        uSimTexel: { value: new THREE.Vector2() },
        uTime: { value: 0 },
        uAspect: { value: 1 },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });

    // Pointer state (CSS px, hero-local)
    this.target = null; // latest raw pointer
    this.smooth = null; // lagged pointer -> viscous feel
    this.lastSmooth = null;
    this.idle = 0; // seconds since the field last had energy
    this.time = 0;
    this.running = true;

    this.resize();
  }

  makeTarget(w, h) {
    return new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
    });
  }

  resize() {
    const r = this.container.getBoundingClientRect();
    this.w = Math.max(1, r.width);
    this.h = Math.max(1, r.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.w, this.h, false);

    // Sim at ~40% CSS res, capped, keeps the step cheap at 60fps on big screens
    const scale = Math.min(0.4, 640 / Math.max(this.w, this.h));
    const sw = Math.max(32, Math.round(this.w * scale));
    const sh = Math.max(32, Math.round(this.h * scale));
    this.rtA?.dispose();
    this.rtB?.dispose();
    this.rtA = this.makeTarget(sw, sh);
    this.rtB = this.makeTarget(sw, sh);
    for (const rt of [this.rtA, this.rtB]) {
      this.renderer.setRenderTarget(rt);
      this.renderer.clear();
    }
    this.renderer.setRenderTarget(null);

    const aspect = this.w / this.h;
    this.simMat.uniforms.uTexel.value.set(1 / sw, 1 / sh);
    this.simMat.uniforms.uAspect.value = aspect;
    this.displayMat.uniforms.uSimTexel.value.set(1 / sw, 1 / sh);
    this.displayMat.uniforms.uAspect.value = aspect;
    // Radius in uv (height-relative); a little larger on small screens
    this.simMat.uniforms.uRadius.value = this.w < 768 ? 0.1 : 0.075;
    this.idle = 0;
  }

  refreshScene() {
    this.sceneTex.needsUpdate = true;
    this.idle = 0;
  }

  pointer(x, y) {
    this.target = { x, y };
    if (!this.smooth) this.smooth = { x, y };
    this.idle = 0;
  }

  leave() {
    this.target = null;
  }

  setRunning(v) {
    this.running = v;
  }

  tick(dtRaw) {
    if (!this.running) return;
    const dt = Math.min(Math.max(dtRaw, 1 / 240), 1 / 20);
    this.time += dt;

    // Field fully drained and no input: skip the GPU entirely
    if (!this.target && this.idle > 4.5) return;
    this.idle += dt;

    const u = this.simMat.uniforms;
    if (this.target && this.smooth) {
      const k = 1 - Math.exp(-dt * 16); // pointer lag (viscosity of the trail)
      this.lastSmooth = { ...this.smooth };
      this.smooth.x += (this.target.x - this.smooth.x) * k;
      this.smooth.y += (this.target.y - this.smooth.y) * k;
      const ax = this.lastSmooth.x / this.w;
      const ay = 1 - this.lastSmooth.y / this.h;
      const bx = this.smooth.x / this.w;
      const by = 1 - this.smooth.y / this.h;
      u.uA.value.set(ax, ay);
      u.uB.value.set(bx, by);
      const aspect = this.w / this.h;
      u.uMouseVel.value.set(((bx - ax) * aspect) / dt, (by - ay) / dt);
      u.uActive.value = 1;
      if (Math.hypot(bx - ax, by - ay) > 0.0004) this.idle = 0;
    } else {
      u.uActive.value = 0;
      u.uMouseVel.value.set(0, 0);
      this.smooth = null;
    }
    u.uDt.value = dt;

    // Sim step
    u.uPrev.value = this.rtA.texture;
    this.quad.material = this.simMat;
    this.renderer.setRenderTarget(this.rtB);
    this.renderer.render(this.scene, this.camera);
    [this.rtA, this.rtB] = [this.rtB, this.rtA];

    // Display
    this.displayMat.uniforms.uSim.value = this.rtA.texture;
    this.displayMat.uniforms.uTime.value = this.time;
    this.quad.material = this.displayMat;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.rtA?.dispose();
    this.rtB?.dispose();
    this.simMat.dispose();
    this.displayMat.dispose();
    this.sceneTex.dispose();
    this.quad.geometry.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.renderer.domElement.remove();
  }
}
