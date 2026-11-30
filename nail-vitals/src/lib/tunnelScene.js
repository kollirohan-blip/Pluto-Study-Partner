import * as THREE from 'three';
import { drawPanel } from './screens.js';
import { glDpr } from './useNearViewport.js';

const KINDS = ['screen', 'angle', 'diagnostic', 'metric', 'ratio', 'reference'];
const R = 6;
const RING_GAP = 7;

/**
 * Curved panels on the inside of a long cylinder. Camera z is bound to scroll;
 * scroll velocity widens the FOV and stretches the tunnel for the warp feel.
 */
export class TunnelScene {
  constructor({ container, rings }) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x061015, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    const el = this.renderer.domElement;
    el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
    el.setAttribute('aria-hidden', 'true');
    container.appendChild(el);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x061015, 8, 46);
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 120);

    this.textures = KINDS.map((k) => {
      const t = new THREE.CanvasTexture(drawPanel(k));
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      // seen from inside the cylinder: mirror horizontally so text reads correctly
      t.wrapS = THREE.RepeatWrapping;
      t.repeat.x = -1;
      return t;
    });
    this.mats = this.textures.map((map) => new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: true }));

    this.tunnel = new THREE.Group();
    this.geos = [];
    const thetaLen = 1.05;
    const h = RING_GAP * 0.72;
    const geo = new THREE.CylinderGeometry(R, R, h, 24, 1, true, 0, thetaLen);
    geo.rotateX(Math.PI / 2); // axis along z
    this.geos.push(geo);
    let k = 0;
    for (let j = 0; j < rings; j++) {
      for (let q = 0; q < 3; q++) {
        const m = new THREE.Mesh(geo, this.mats[k++ % this.mats.length]);
        m.position.z = -j * RING_GAP;
        // rotate around the tunnel axis; leave the floor sector open
        m.rotation.z = j * 0.55 + q * ((Math.PI * 2) / 3) + 0.2;
        this.tunnel.add(m);
      }
    }
    // guide rings
    const ringGeo = new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 97 }, (_, i) => {
        const a = (i / 96) * Math.PI * 2;
        return new THREE.Vector3(Math.cos(a) * (R + 0.05), Math.sin(a) * (R + 0.05), 0);
      }),
    );
    this.geos.push(ringGeo);
    this.lineMat = new THREE.LineBasicMaterial({ color: 0x5ef2de, transparent: true, opacity: 0.22, fog: true });
    for (let j = 0; j < rings * 2; j++) {
      const l = new THREE.Line(ringGeo, this.lineMat);
      l.position.z = -j * (RING_GAP / 2) + RING_GAP / 2;
      this.tunnel.add(l);
    }
    // warp streaks
    const N = 600;
    const sp = new Float32Array(N * 6);
    const len = rings * RING_GAP;
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = R * (0.55 + Math.random() * 0.4);
      const z = -Math.random() * len + 4;
      sp.set([Math.cos(a) * r, Math.sin(a) * r, z, Math.cos(a) * r, Math.sin(a) * r, z - 0.35], i * 6);
    }
    const streakGeo = new THREE.BufferGeometry();
    streakGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.geos.push(streakGeo);
    this.streakMat = new THREE.LineBasicMaterial({ color: 0xeaf7f5, transparent: true, opacity: 0.35, fog: true });
    this.tunnel.add(new THREE.LineSegments(streakGeo, this.streakMat));
    this.scene.add(this.tunnel);

    this.startZ = 5;
    this.endZ = -(rings - 2) * RING_GAP;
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
    const targetZ = this.startZ + (this.endZ - this.startZ) * this.progress;
    this.camZ += (targetZ - this.camZ) * (1 - Math.exp(-dt * 6));
    const targetWarp = Math.min(1, Math.abs(this.velocity) / 2800);
    this.warp += (targetWarp - this.warp) * (1 - Math.exp(-dt * (targetWarp > this.warp ? 8 : 2.5)));

    const s = 1 + this.warp * 1.6;
    this.tunnel.scale.z = s;
    this.tunnel.position.z = this.camZ * (1 - s); // stretch about the camera
    this.tunnel.rotation.z = this.t * 0.03 + this.progress * 0.6;

    this.camera.position.set(Math.sin(this.t * 0.4) * 0.15, Math.cos(this.t * 0.3) * 0.12, this.camZ);
    this.camera.fov = 55 + this.warp * 38;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(0, 0, this.camZ - 10);
    this.streakMat.opacity = 0.2 + this.warp * 0.7;
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.geos.forEach((g) => g.dispose());
    this.textures.forEach((t) => t.dispose());
    this.mats.forEach((m) => m.dispose());
    this.lineMat.dispose();
    this.streakMat.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.renderer.domElement.remove();
  }
}
