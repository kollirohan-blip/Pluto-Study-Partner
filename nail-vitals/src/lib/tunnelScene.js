import * as THREE from 'three';
import { glDpr } from './useNearViewport.js';

const R = 6;
const RING_GAP = 6.5;
const PER_RING = 6;

/**
 * Opening tunnel. Flat panels (real app screenshots + the diagnostic diagram)
 * line the walls facing the axis, tops pointing down the tunnel. Camera z is
 * bound to scroll; scroll speed and the final stretch of the scroll drive the
 * warp (wider FOV, tunnel stretched about the camera, long streaks).
 */
export class TunnelScene {
  constructor({ container, images, rings }) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    const el = this.renderer.domElement;
    el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
    el.setAttribute('aria-hidden', 'true');
    container.appendChild(el);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x000000, 10, 52);
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 140);

    this.textures = images.map((img) => {
      const t = img instanceof HTMLCanvasElement ? new THREE.CanvasTexture(img) : new THREE.Texture(img);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      t.needsUpdate = true;
      return t;
    });
    this.mats = this.textures.map((map) => new THREE.MeshBasicMaterial({ map, fog: true, side: THREE.DoubleSide }));
    // thin teal frame behind each panel
    this.frameMat = new THREE.MeshBasicMaterial({ color: 0x56b6c6, transparent: true, opacity: 0.35, fog: true });

    this.tunnel = new THREE.Group();
    this.geos = [];
    const planeCache = new Map();
    const plane = (w, h) => {
      const k = `${w.toFixed(2)}x${h.toFixed(2)}`;
      if (!planeCache.has(k)) {
        const g = new THREE.PlaneGeometry(w, h);
        planeCache.set(k, g);
        this.geos.push(g);
      }
      return planeCache.get(k);
    };

    const zAxis = new THREE.Vector3(0, 0, -1);
    let k = 0;
    for (let j = 0; j < rings; j++) {
      for (let q = 0; q < PER_RING; q++) {
        const ti = k++ % this.textures.length;
        const img = this.textures[ti].image;
        const aspect = img.width / img.height; // width / height
        const h = aspect < 1 ? RING_GAP * 0.8 : RING_GAP * 0.55; // length along the tunnel
        const w = h * aspect; // across the wall
        const a = (q / PER_RING) * Math.PI * 2 + j * 0.42;
        const rr = R - 0.02;
        const pos = new THREE.Vector3(Math.cos(a) * rr, Math.sin(a) * rr, -j * RING_GAP);
        const normal = new THREE.Vector3(-Math.cos(a), -Math.sin(a), 0); // faces the axis
        const right = new THREE.Vector3().crossVectors(zAxis, normal).normalize();
        const basis = new THREE.Matrix4().makeBasis(right, zAxis, normal);

        const m = new THREE.Mesh(plane(w, h), this.mats[ti]);
        m.position.copy(pos);
        m.quaternion.setFromRotationMatrix(basis);
        this.tunnel.add(m);
        const f = new THREE.Mesh(plane(w + 0.12, h + 0.12), this.frameMat);
        f.position.copy(pos).addScaledVector(normal, -0.02);
        f.quaternion.copy(m.quaternion);
        this.tunnel.add(f);
      }
    }

    // guide rings
    const ringGeo = new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 129 }, (_, i) => {
        const a = (i / 128) * Math.PI * 2;
        return new THREE.Vector3(Math.cos(a) * (R + 0.4), Math.sin(a) * (R + 0.4), 0);
      }),
    );
    this.geos.push(ringGeo);
    this.lineMat = new THREE.LineBasicMaterial({ color: 0x56b6c6, transparent: true, opacity: 0.25, fog: true });
    for (let j = 0; j < rings * 2 + 4; j++) {
      const l = new THREE.Line(ringGeo, this.lineMat);
      l.position.z = -j * (RING_GAP / 2) + RING_GAP;
      this.tunnel.add(l);
    }

    // warp streaks
    const N = 900;
    const sp = new Float32Array(N * 6);
    const len = rings * RING_GAP + 20;
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = R * (0.25 + Math.random() * 0.7);
      const z = -Math.random() * len + 6;
      sp.set([Math.cos(a) * r, Math.sin(a) * r, z, Math.cos(a) * r, Math.sin(a) * r, z - 0.3], i * 6);
    }
    const streakGeo = new THREE.BufferGeometry();
    streakGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.geos.push(streakGeo);
    this.streakMat = new THREE.LineBasicMaterial({ color: 0xeaf7f5, transparent: true, opacity: 0.3, fog: true });
    this.tunnel.add(new THREE.LineSegments(streakGeo, this.streakMat));
    this.scene.add(this.tunnel);

    this.startZ = 7;
    this.endZ = -(rings - 7) * RING_GAP; // panels still ahead when the jump starts
    this.progress = 0;
    this.velocity = 0;
    this.warp = 0;
    this.camZ = this.startZ;
    this.t = 0;
    this.resize();
  }

  resize() {
    const r = this.container.getBoundingClientRect();
    this.renderer.setPixelRatio(glDpr());
    this.renderer.setSize(r.width, r.height, false);
    this.camera.aspect = r.width / Math.max(1, r.height);
    this.camera.updateProjectionMatrix();
  }

  set(progress, velocity) {
    this.progress = progress;
    this.velocity = velocity;
  }

  tick(dt) {
    dt = Math.min(dt, 1 / 30);
    this.t += dt;
    // the last stretch of the scroll is the jump to warp
    const p = this.progress;
    const jump = Math.min(1, Math.max(0, (p - 0.72) / 0.28));
    const jumpE = jump * jump * (3 - 2 * jump);
    const targetZ = this.startZ + (this.endZ - this.startZ) * Math.min(1, p / 0.72) - jumpE * 30;
    this.camZ += (targetZ - this.camZ) * (1 - Math.exp(-dt * 6));

    const fromSpeed = Math.min(1, Math.abs(this.velocity) / 2800);
    const targetWarp = Math.max(fromSpeed * 0.7, jumpE);
    this.warp += (targetWarp - this.warp) * (1 - Math.exp(-dt * (targetWarp > this.warp ? 8 : 2.5)));

    const s = 1 + this.warp * 3.2;
    this.tunnel.scale.z = s;
    this.tunnel.position.z = this.camZ * (1 - s); // stretch about the camera
    this.tunnel.rotation.z = this.t * 0.03 + p * 0.8 + jumpE * 1.4;

    this.camera.position.set(Math.sin(this.t * 0.4) * 0.15 * (1 - jumpE), Math.cos(this.t * 0.3) * 0.12 * (1 - jumpE), this.camZ);
    this.camera.fov = 55 + this.warp * 60;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(0, 0, this.camZ - 10);
    this.streakMat.opacity = 0.2 + this.warp * 0.8;
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.geos.forEach((g) => g.dispose());
    this.textures.forEach((t) => t.dispose());
    this.mats.forEach((m) => m.dispose());
    this.frameMat.dispose();
    this.lineMat.dispose();
    this.streakMat.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.renderer.domElement.remove();
  }
}
