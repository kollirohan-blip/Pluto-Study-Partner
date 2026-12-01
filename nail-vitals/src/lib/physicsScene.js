import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { glDpr } from './useNearViewport.js';

// Nail Vitals app colours: accent teals, result colours, category colours
export const PALETTE = [
  { name: 'Accent teal', hex: '#56B6C6' },
  { name: 'Deep teal', hex: '#13708A' },
  { name: 'Typical green', hex: '#2FBF71' },
  { name: 'Amber', hex: '#D9A441' },
  { name: 'Burnt orange', hex: '#C8693A' },
  { name: 'Indigo', hex: '#6E70E8' },
  { name: 'Pink', hex: '#E0668F' },
  { name: 'Graphite', hex: '#3A4146' },
];

function plusGeometry() {
  const a = new RoundedBoxGeometry(1.15, 0.38, 0.38, 3, 0.12);
  const b = new RoundedBoxGeometry(0.38, 1.15, 0.38, 3, 0.12);
  const m = mergeGeometries([a, b]);
  a.dispose();
  b.dispose();
  return m;
}

/**
 * Zero-gravity cluster with a small custom rigid-body step (sphere-bound
 * collisions, linear + angular momentum, damping). ~30 bodies is far below
 * where a full engine pays for its download.
 */
export class PhysicsScene {
  constructor({ container, count, animated }) {
    this.container = container;
    this.animated = animated;
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    const el = this.renderer.domElement;
    el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
    el.setAttribute('aria-hidden', 'true');
    container.appendChild(el);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.env;
    pmrem.dispose();
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(4, 6, 8);
    this.scene.add(key);

    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    this.camera.position.set(0, 0, 18);

    this.geos = [
      { g: new THREE.CapsuleGeometry(0.34, 0.95, 8, 20), r: 0.8 }, // capsule
      { g: plusGeometry(), r: 0.66 }, // medical plus block
      { g: new THREE.CapsuleGeometry(0.26, 0.42, 8, 16), r: 0.5 }, // small pill
      { g: new RoundedBoxGeometry(0.75, 0.75, 0.75, 4, 0.22), r: 0.55 }, // rounded cube
    ];

    this.paletteShift = 0;
    this.bodies = [];
    for (let i = 0; i < count; i++) {
      const shape = i % 7 === 0 ? 3 : i % 3; // mostly capsules, pluses, pills
      const glossy = i % 2 === 0;
      const mat = glossy
        ? new THREE.MeshPhysicalMaterial({ roughness: 0.18, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 })
        : new THREE.MeshPhysicalMaterial({ roughness: 0.82, metalness: 0.0, sheen: 0.4 });
      const pIndex = i % PALETTE.length;
      mat.color.set(PALETTE[pIndex].hex);
      const mesh = new THREE.Mesh(this.geos[shape].g, mat);
      const a = Math.random() * Math.PI * 2;
      const rad = 1 + Math.random() * 4.5;
      mesh.position.set(Math.cos(a) * rad * 1.4, Math.sin(a) * rad * 0.8, (Math.random() - 0.5) * 3);
      mesh.quaternion.setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6));
      const s = 0.85 + Math.random() * 0.45;
      mesh.scale.setScalar(s);
      this.scene.add(mesh);
      this.bodies.push({
        mesh,
        mat,
        pIndex,
        r: this.geos[shape].r * s,
        m: s * s * s,
        v: new THREE.Vector3((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, 0),
        w: new THREE.Vector3((Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6),
      });
    }

    this.ray = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    this.cursor = { p: new THREE.Vector3(999, 999, 0), prev: new THREE.Vector3(999, 999, 0), v: new THREE.Vector3(), active: false, r: 1.1 };
    this._tmp = new THREE.Vector3();
    this._tmp2 = new THREE.Vector3();
    this._q = new THREE.Quaternion();
    this.acc = 0;
    this.resize();
  }

  resize() {
    const r = this.container.getBoundingClientRect();
    this.renderer.setPixelRatio(glDpr());
    this.renderer.setSize(r.width, r.height, false);
    this.camera.aspect = r.width / Math.max(1, r.height);
    this.camera.position.z = this.camera.aspect < 1 ? 18 / Math.max(0.6, this.camera.aspect) : 18;
    this.camera.updateProjectionMatrix();
    // headline clear zone in world units, from the visible frustum at z=0
    const halfH = Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.position.z;
    const halfW = halfH * this.camera.aspect;
    this.clearX = Math.min(halfW * 0.72, 7.6);
    this.clearY = halfH * 0.58;
    if (!this.animated) this.render();
  }

  toWorld(nx, ny) {
    this.ray.setFromCamera({ x: nx, y: ny }, this.camera);
    const hit = new THREE.Vector3();
    return this.ray.ray.intersectPlane(this.plane, hit) ? hit : null;
  }

  pointer(nx, ny) {
    const p = this.toWorld(nx, ny);
    if (!p) return;
    if (!this.cursor.active) this.cursor.prev.copy(p);
    this.cursor.p.copy(p);
    this.cursor.active = true;
  }

  leave() {
    this.cursor.active = false;
    this.cursor.p.set(999, 999, 0);
  }

  /** Outward radial impulse from the click point + palette shift. */
  click(nx, ny, push = true) {
    const c = this.toWorld(nx, ny) || new THREE.Vector3();
    if (push) {
      for (const b of this.bodies) {
        const d = this._tmp.copy(b.mesh.position).sub(c);
        const dist = Math.max(0.3, d.length());
        const mag = (14 * Math.exp(-dist / 5)) / Math.sqrt(b.m);
        b.v.addScaledVector(d.normalize(), mag);
        b.v.z += (Math.random() - 0.5) * mag * 0.4;
        b.w.x += (Math.random() - 0.5) * mag * 1.2;
        b.w.y += (Math.random() - 0.5) * mag * 1.2;
        b.w.z += (Math.random() - 0.5) * mag * 1.2;
      }
    }
    this.paletteShift = (this.paletteShift + 1) % PALETTE.length;
    return this.bodies.map((b) => ({ mat: b.mat, hex: PALETTE[(b.pIndex + this.paletteShift) % PALETTE.length].hex }));
  }

  step(dt) {
    const B = this.bodies;
    const cur = this.cursor;
    // cursor velocity (for momentum transfer)
    cur.v.copy(cur.p).sub(cur.prev).divideScalar(dt);
    if (cur.v.length() > 80) cur.v.setLength(80);
    cur.prev.copy(cur.p);

    for (const b of B) {
      const p = b.mesh.position;
      // magnetic pull to centre, flatter in z
      const d = p.length();
      b.v.x -= p.x * (1.1 + d * 0.06) * dt;
      b.v.y -= p.y * (1.5 + d * 0.06) * dt;
      b.v.z -= p.z * 3.0 * dt;
      // soft keep-out ellipse around the headline: the cluster rings the copy
      const ex = p.x / this.clearX, ey = p.y / this.clearY;
      const e2 = ex * ex + ey * ey;
      if (e2 < 1) {
        const k = (1 - e2) * 60;
        b.v.x += (ex / Math.sqrt(e2 + 1e-4)) * k * dt;
        b.v.y += (ey / Math.sqrt(e2 + 1e-4)) * k * dt;
      }
      // damping
      const lin = Math.exp(-1.35 * dt);
      b.v.multiplyScalar(lin);
      b.w.multiplyScalar(Math.exp(-0.9 * dt));
      // ambient drift
      b.w.x += Math.sin(p.y + b.r * 10) * 0.02 * dt;
    }

    // body-body collisions (sphere bounds)
    const n = this._tmp;
    const rel = this._tmp2;
    for (let i = 0; i < B.length; i++) {
      const a = B[i];
      for (let j = i + 1; j < B.length; j++) {
        const b = B[j];
        n.copy(b.mesh.position).sub(a.mesh.position);
        const dist = n.length();
        const min = a.r + b.r;
        if (dist >= min || dist < 1e-5) continue;
        n.divideScalar(dist);
        const pen = min - dist;
        const tot = a.m + b.m;
        a.mesh.position.addScaledVector(n, -pen * (b.m / tot) * 0.8);
        b.mesh.position.addScaledVector(n, pen * (a.m / tot) * 0.8);
        rel.copy(b.v).sub(a.v);
        const vn = rel.dot(n);
        if (vn < 0) {
          const jImp = (-(1 + 0.35) * vn) / (1 / a.m + 1 / b.m);
          a.v.addScaledVector(n, -jImp / a.m);
          b.v.addScaledVector(n, jImp / b.m);
          // tangential slip -> spin
          rel.addScaledVector(n, -vn);
          const spin = new THREE.Vector3().crossVectors(n, rel).multiplyScalar(0.35);
          a.w.addScaledVector(spin, 1 / a.r);
          b.w.addScaledVector(spin, -1 / b.r);
        }
      }
    }

    // cursor collider: kinematic sphere
    if (cur.active) {
      for (const b of B) {
        n.copy(b.mesh.position).sub(cur.p);
        const dist = n.length();
        const min = b.r + cur.r;
        if (dist >= min || dist < 1e-5) continue;
        n.divideScalar(dist);
        b.mesh.position.addScaledVector(n, min - dist);
        rel.copy(cur.v).sub(b.v);
        const vn = rel.dot(n);
        if (vn > 0) {
          b.v.addScaledVector(n, vn * 1.25);
          rel.addScaledVector(n, -vn);
          b.w.addScaledVector(new THREE.Vector3().crossVectors(n, rel), 0.6 / b.r);
        }
        b.v.addScaledVector(n, 1.5);
      }
    }

    // integrate
    for (const b of B) {
      b.mesh.position.addScaledVector(b.v, dt);
      const wl = b.w.length();
      if (wl > 1e-5) {
        this._q.setFromAxisAngle(this._tmp.copy(b.w).divideScalar(wl), wl * dt);
        b.mesh.quaternion.premultiply(this._q);
      }
    }
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  tick(dt) {
    dt = Math.min(dt, 1 / 20);
    this.acc += dt;
    const h = 1 / 120;
    let steps = 0;
    while (this.acc >= h && steps < 6) {
      this.step(h);
      this.acc -= h;
      steps++;
    }
    if (steps === 6) this.acc = 0;
    this.render();
  }

  dispose() {
    this.geos.forEach(({ g }) => g.dispose());
    this.bodies.forEach((b) => b.mat.dispose());
    this.env.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.renderer.domElement.remove();
  }
}
