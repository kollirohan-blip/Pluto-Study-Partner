import{W as d,w as f,x as p,c as x,g,a as y,C as S,N as w,y as n,z as v,H as u,J as T,K as c,U as b,X as M}from"./three.module-DLJ1cqNP.js";const m=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`,A=`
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
`,D=`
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
`;class U{constructor({container:s,sceneCanvas:e}){this.container=s,this.sceneCanvas=e,this.renderer=new d({alpha:!0,antialias:!1,premultipliedAlpha:!0,powerPreference:"high-performance",depth:!1,stencil:!1}),this.renderer.setClearColor(0,0),this.renderer.outputColorSpace=f;const t=this.renderer.domElement;t.setAttribute("aria-hidden","true"),t.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;",s.appendChild(t),this.camera=new p(-1,1,1,-1,0,1),this.quad=new x(new g(2,2)),this.scene=new y,this.scene.add(this.quad),this.sceneTex=new S(e),this.sceneTex.colorSpace=w,this.sceneTex.minFilter=n,this.sceneTex.generateMipmaps=!1,this.simMat=new v({vertexShader:m,fragmentShader:A,uniforms:{uPrev:{value:null},uTexel:{value:new u},uAspect:{value:1},uDt:{value:1/60},uA:{value:new u(-1,-1)},uB:{value:new u(-1,-1)},uMouseVel:{value:new u},uRadius:{value:.07},uActive:{value:0}},depthTest:!1,depthWrite:!1}),this.displayMat=new v({vertexShader:m,fragmentShader:D,uniforms:{uSim:{value:null},uScene:{value:this.sceneTex},uSimTexel:{value:new u},uTime:{value:0},uAspect:{value:1}},transparent:!0,depthTest:!1,depthWrite:!1}),this.target=null,this.smooth=null,this.lastSmooth=null,this.idle=0,this.time=0,this.running=!0,this.resize()}makeTarget(s,e){return new T(s,e,{type:M,format:b,minFilter:n,magFilter:n,wrapS:c,wrapT:c,depthBuffer:!1,stencilBuffer:!1})}resize(){var o,l;const s=this.container.getBoundingClientRect();this.w=Math.max(1,s.width),this.h=Math.max(1,s.height);const e=Math.min(window.devicePixelRatio||1,1.75);this.renderer.setPixelRatio(e),this.renderer.setSize(this.w,this.h,!1);const t=Math.min(.4,640/Math.max(this.w,this.h)),i=Math.max(32,Math.round(this.w*t)),a=Math.max(32,Math.round(this.h*t));(o=this.rtA)==null||o.dispose(),(l=this.rtB)==null||l.dispose(),this.rtA=this.makeTarget(i,a),this.rtB=this.makeTarget(i,a);for(const h of[this.rtA,this.rtB])this.renderer.setRenderTarget(h),this.renderer.clear();this.renderer.setRenderTarget(null);const r=this.w/this.h;this.simMat.uniforms.uTexel.value.set(1/i,1/a),this.simMat.uniforms.uAspect.value=r,this.displayMat.uniforms.uSimTexel.value.set(1/i,1/a),this.displayMat.uniforms.uAspect.value=r,this.simMat.uniforms.uRadius.value=this.w<768?.1:.075,this.idle=0}refreshScene(){this.sceneTex.needsUpdate=!0,this.idle=0}pointer(s,e){this.target={x:s,y:e},this.smooth||(this.smooth={x:s,y:e}),this.idle=0}leave(){this.target=null}setRunning(s){this.running=s}tick(s){if(!this.running)return;const e=Math.min(Math.max(s,1/240),1/20);if(this.time+=e,!this.target&&this.idle>4.5)return;this.idle+=e;const t=this.simMat.uniforms;if(this.target&&this.smooth){const i=1-Math.exp(-e*16);this.lastSmooth={...this.smooth},this.smooth.x+=(this.target.x-this.smooth.x)*i,this.smooth.y+=(this.target.y-this.smooth.y)*i;const a=this.lastSmooth.x/this.w,r=1-this.lastSmooth.y/this.h,o=this.smooth.x/this.w,l=1-this.smooth.y/this.h;t.uA.value.set(a,r),t.uB.value.set(o,l);const h=this.w/this.h;t.uMouseVel.value.set((o-a)*h/e,(l-r)/e),t.uActive.value=1,Math.hypot(o-a,l-r)>4e-4&&(this.idle=0)}else t.uActive.value=0,t.uMouseVel.value.set(0,0),this.smooth=null;t.uDt.value=e,t.uPrev.value=this.rtA.texture,this.quad.material=this.simMat,this.renderer.setRenderTarget(this.rtB),this.renderer.render(this.scene,this.camera),[this.rtA,this.rtB]=[this.rtB,this.rtA],this.displayMat.uniforms.uSim.value=this.rtA.texture,this.displayMat.uniforms.uTime.value=this.time,this.quad.material=this.displayMat,this.renderer.setRenderTarget(null),this.renderer.render(this.scene,this.camera)}dispose(){var s,e,t,i;(s=this.rtA)==null||s.dispose(),(e=this.rtB)==null||e.dispose(),this.simMat.dispose(),this.displayMat.dispose(),this.sceneTex.dispose(),this.quad.geometry.dispose(),this.renderer.dispose(),(i=(t=this.renderer).forceContextLoss)==null||i.call(t),this.renderer.domElement.remove()}}export{U as FluidReveal};
